## Bu konu neden var?

[Linear programming'de](#linear-programming) değişkenler kesirli değer alabiliyordu. Gerçek kararların çoğu ise bölünemez: bir depo ya açılır ya açılmaz, bir uçak ya o rotaya atanır ya atanmaz, 2,4 otobüs alınamaz. **Integer programming (IP)**, değişkenlerin tamamının ya da bir kısmının tam sayı olmak zorunda olduğu doğrusal optimizasyon problemleridir. Bütün değişkenler tam sayıysa saf integer programming, bir kısmı sürekli bir kısmı tam sayıysa **mixed-integer programming (MIP ya da MILP)** denir. Değişkenleri yalnızca 0 ya da 1 olabilenlere **binary değişken** denir ve evet-hayır kararlarını modellemenin dili budur.

Tam sayı koşulu küçük bir ekleme gibi görünür ama problemin doğasını değiştirir. Olurlu küme artık bir çok yüzlü değil, bir çok yüzlünün içindeki dağınık noktalardır ve konveks değildir; [konveks optimizasyonun](#convex-opt) "yerel en iyi küresel en iyidir" garantisi ortadan kalkar. Genel integer programming NP-zordur: bilinen hiçbir algoritma bütün örnekleri boyutla polinom sürede çözemez. Buna rağmen modern çözücüler (Gurobi, CPLEX, SCIP, HiGHS ve OR-Tools'un CP-SAT çözücüsü) binlerce, bazen milyonlarca değişkenli gerçek problemleri dakikalar içinde çözer. Bunun sırrı üç fikirdir: LP relaxation'dan alınan **sınırlar**, arama uzayını bölen **branch and bound** ağacı ve relaxation'ı tam sayılı noktalara yaklaştıran **cutting plane**'ler. Bu sayfa bu üç fikri elle çözülen bir örnekle kurar, formülasyonun neden bu kadar önemli olduğunu gösterir ve OR-Tools ile knapsack, facility location ve vardiya çizelgeleme örnekleri çözer.

**Kısaca:** integer programming, bölünemeyen ve evet-hayır kararlarını modeller; problem NP-zordur ama LP relaxation'dan gelen sınırlar, branch and bound ağacı ve cutting plane'ler sayesinde pratikte büyük örnekler çözülebilir.

## Evet-hayır kararlarını modellemek

İkili değişkenler, linear programming'in ifade edemediği birçok yapıyı doğrusal kısıtlarla yazmayı sağlar. En sık kullanılan kalıplar şunlardır:

- **Sabit maliyet (fixed charge):** bir makine çalıştırılırsa 500 TL kurulum maliyeti öder, üretim başına da 3 TL. Üretim miktarı $x$, makinenin açık olup olmadığı $y \in \{0, 1\}$ olsun. Maliyet $500y + 3x$ olur ve $x \le M y$ kısıtı "makine kapalıysa üretim sıfırdır" der. $M$, üretimin olabilecek en büyük değeridir (kapasite).
- **Ya biri ya diğeri (either-or):** iki kısıttan en az birinin sağlanması gerekiyorsa, $a^\top x \le b_1 + M(1 - z)$ ve $d^\top x \le b_2 + M z$ yazılır. $z = 1$ birinci kısıtı, $z = 0$ ikinciyi zorunlu kılar; diğeri büyük $M$ ile etkisizleşir.
- **Mantıksal koşullar:** "A projesi seçilirse B de seçilmeli" $y_A \le y_B$; "en fazla üç projeden ikisi" $y_1 + y_2 + y_3 \le 2$; "A ya da B ama ikisi birden değil" $y_A + y_B = 1$ ile yazılır.
- **Atama ve seçim:** her görev tam bir kişiye atanır: $\sum_i x_{ij} = 1$. Her kişi en fazla bir göreve: $\sum_j x_{ij} \le 1$.

**Terimler:**
- $y, z$: ikili karar değişkenleri; 1 "evet", 0 "hayır" demektir.
- $M$: "big M" sabiti; kısıtı devre dışı bırakacak kadar büyük ama gereğinden büyük olmayan bir sayı. Aşağıda göreceğimiz gibi gereğinden büyük $M$ relaxation'ı zayıflatır.

**Kısaca:** binary değişkenler sabit maliyetleri, "ya o ya bu" kısıtlarını, mantıksal bağıntıları ve atamaları doğrusal kısıtlarla yazmayı sağlar; big M sabitleri gerekli en küçük değerle seçilmelidir.

## Neden yuvarlamak yetmez?

Akla ilk gelen yöntem, LP relaxation'ı (tam sayı koşulunu kaldırılmış problemi) çözüp sonucu yuvarlamaktır. Bir örnekle bunun neden yetmediğini görelim. Bir belediye standart ($x_1$) ve körüklü ($x_2$) otobüs alacak. Standart otobüs günde 500, körüklü 800 yolcu taşıyor (yüzer kişi birimiyle 5 ve 8). Bütçe kısıtı $3x_1 + 5x_2 \le 19$ (milyon TL), bakım ekibinin haftalık saati $4x_1 + 3x_2 \le 17$:

$$\max\; 5x_1 + 8x_2 \quad \text{öyle ki} \quad 3x_1 + 5x_2 \le 19,\;\; 4x_1 + 3x_2 \le 17,\;\; x_1, x_2 \in \{0, 1, 2, \dots\}$$

LP relaxation'ın çözümü iki kısıtın kesişimidir: $x = (28/11;\, 25/11) \approx (2{,}55;\, 2{,}27)$, değer $340/11 \approx 30{,}91$. En yakın tam sayılı nokta $(3;\, 2)$'dir ama bakım saati $12 + 6 = 18 > 17$ olduğu için olurlu değildir. Aşağı yuvarlamak $(2;\, 2)$'yi verir: olurludur ama değeri 26'dır. Gerçek en iyi çözüm $(1;\, 3)$'tür ve değeri 29'dur; yuvarlanmış noktaların hiçbirine komşu değildir. İki değer arasındaki göreli fark, $(30{,}91 - 29)/30{,}91 \approx \%6{,}2$, bu örneğin **integrality gap**'tir.

İki değişkende bile yuvarlama yanıltıcıyken, yüzlerce binary değişkende durum çok daha kötüdür: kesirli bir çözümde 0,5 değerini alan bir "depo aç" değişkenini 0'a mı 1'e mi yuvarlayacağımız sorusu, olurluluğu ve maliyeti tamamen değiştirir. LP relaxation'ın asıl değeri yuvarlamak için bir başlangıç noktası olması değil, bir **sınır** vermesidir: tam sayılı en iyi değer, relaxation'ın değerinden daha iyi olamaz (en büyüklemede $z_{IP} \le z_{LP}$), çünkü relaxation tam sayılı bütün noktaları da içerir.

**Kısaca:** LP relaxation'ı yuvarlamak olursuz ya da kötü bir çözüm verebilir; relaxation'ın asıl işi tam sayılı en iyi değere bir üst sınır (en küçüklemede alt sınır) vermektir.

## Branch and bound

**Branch and bound**, problemin olurlu kümesini küçük parçalara bölerek (dallandırma) ve her parçada relaxation'dan gelen sınırla o parçanın umut vadedip etmediğine bakarak (sınırlama) arama yapan kesin bir algoritmadır. Land ve Doig'in 1960'ta önerdiği fikir bugün bütün MIP çözücülerinin iskeletidir.

Algoritma şöyle işler. Kök düğümde LP relaxation çözülür. Çözüm tam sayıysa iş biter. Değilse kesirli bir değişken, örneğin $x_j = 2{,}55$, seçilir ve problem ikiye bölünür: bir dalda $x_j \le 2$, diğerinde $x_j \ge 3$ eklenir. Hiçbir tam sayılı çözüm kaybolmaz, çünkü 2 ile 3 arasında tam sayı yoktur; ama kesirli çözüm iki daldan da dışlanır. Her yeni düğümde relaxation yeniden çözülür ve düğüm üç durumdan birinde **budanır**:

- **Olursuzluk:** düğümün relaxation'ı olursuzsa o dalda hiçbir çözüm yoktur.
- **Sınır:** düğümün relaxation değeri, şimdiye kadar bulunan en iyi tam sayılı çözümden (**incumbent**) daha iyi değilse, o daldan daha iyi bir çözüm çıkamaz.
- **Bütünlük:** relaxation'ın çözümü zaten tam sayıysa o dalın en iyisi bulunmuştur; incumbent'tan iyiyse onun yerini alır.

Otobüs örneğini depth-first aramayla çözelim (her adımda önce "≤" dalı):

```mermaid
flowchart TD
    N1["1: x=(2,55; 2,27), z=30,91"] -- "x1 ≤ 2" --> N2["2: x=(2; 2,6), z=30,80"]
    N1 -- "x1 ≥ 3" --> N9["9: z=28,33, budandı (sınır)"]
    N2 -- "x2 ≤ 2" --> N3["3: x=(2; 2), z=26, tam sayı"]
    N2 -- "x2 ≥ 3" --> N4["4: x=(1,33; 3), z=30,67"]
    N4 -- "x1 ≤ 1" --> N5["5: x=(1; 3,2), z=30,60"]
    N4 -- "x1 ≥ 2" --> N8["8: olursuz"]
    N5 -- "x2 ≤ 3" --> N6["6: x=(1; 3), z=29, tam sayı, en iyi"]
    N5 -- "x2 ≥ 4" --> N7["7: olursuz"]
```

Adımları izleyelim. Kökün çözümü $(2{,}55;\, 2{,}27)$'dir; $x_1$ en kesirli değişkendir ve $x_1 \le 2$ ile $x_1 \ge 3$ dallarına ayrılırız. Düğüm 2'de $x_1 = 2$'ye sabitlenince bütçe $x_2 = 13/5 = 2{,}6$'ya izin verir; $x_2$ üzerinde dallanırız. Düğüm 3 ilk tam sayılı çözümü verir: $(2;\, 2)$, değer 26. Bu artık incumbent'tır ve değeri 30,91'den küçük olduğu için arama devam eder. Düğüm 4'te $x_2 \ge 3$ olunca bütçe kısıtı $3x_1 + 15 \le 19$, yani $x_1 \le 4/3 \approx 1{,}33$ verir; bu, bakım kısıtının izin verdiği 2'den daha sıkıdır ve yeniden dallanırız. Düğüm 6, $(1;\, 3)$ çözümünü ve 29 değerini bulur ve incumbent güncellenir. Düğüm 7 ve 8 olursuzdur. Son olarak düğüm 9'un ($x_1 \ge 3$) relaxation değeri 28,33'tür; 29'dan iyi olamayacağı için budanır ve içinde ne olduğuna bakılmaz. Toplam 9 linear program çözüldü ve $(1;\, 3)$'ün en iyi olduğu **kanıtlandı**. Kanıt, ağacın her yaprağının ya olursuz ya tam sayı ya da 29'un altında bir sınırla kapanmış olmasıdır.

Çözücülerin hızını belirleyen iki seçim vardır. **Düğüm seçimi:** depth-first arama hızla tam sayılı çözümler bulur ve az bellek kullanır; **best-bound-first** arama her zaman sınırı en yüksek açık düğümü işler ve toplam düğüm sayısını en aza indirmeye çalışır. Pratik çözücüler ikisini karıştırır. **Dallanma değişkeni seçimi:** en kesirli değişkeni seçmek basittir ama kötü çalışır; **strong branching** adayların iki dalını deneme amaçlı çözerek sınırı en çok iyileştireni seçer, **pseudocost** yöntemi ise geçmişteki dallanmalardan öğrenilen ortalama iyileşmeyi kullanır.

Çözüm sürerken çözücü iki sayı raporlar: incumbent çözümün değeri ve açık düğümlerin en iyi sınırı. Aradaki göreli fark **MIP gap**'tir. Boşluk sıfıra indiğinde çözüm kanıtlanmış en iyidir; pratikte büyük problemler çoğunlukla %1 ya da %0,1 boşlukta durdurulur. Bu, sezgisel yöntemlerin veremeyeceği bir şeydir: bulunan çözümün en iyiden en fazla ne kadar uzak olduğunun garantisi.

**Kısaca:** branch and bound kesirli bir değişkeni iki dala ayırarak olurlu kümeyi böler, her düğümde relaxation'dan bir sınır alır ve olursuz, tam sayı ya da incumbent'ı geçemeyen düğümleri budar; sonunda hem en iyi çözümü hem de onun en iyi olduğunun kanıtını verir.

## Cutting plane'ler ve convex hull

Tam sayılı noktaların **convex hull**'u, bu noktaların hepsini içeren en küçük konveks kümedir. Convex hull bir çok yüzlüdür ve onun üzerinde çözülen linear program doğrudan tam sayılı en iyiyi verir, çünkü köşeleri tam sayılı noktalardır. Sorun, convex hull'u tanımlayan eşitsizlikleri bilmememiz ve sayılarının genellikle üstel olmasıdır. **Cutting plane** yöntemi bu zarfa adım adım yaklaşır: relaxation'ın kesirli çözümünü dışarıda bırakan ama hiçbir tam sayılı noktayı kesmeyen yeni bir doğrusal eşitsizlik (**valid inequality**) bulunur, probleme eklenir ve relaxation yeniden çözülür.

Ralph Gomory 1958'de bu eşitsizlikleri simpleks tablosundan sistematik olarak üretmenin yolunu gösterdi. Tablonun bir satırı $x_B + \sum_j \bar{a}_j x_j = \bar{b}$ biçimindedir ve $\bar{b}$ kesirlidir. Her sayıyı tam ve kesirli kısmına ayıralım: $\bar{a}_j = \lfloor \bar{a}_j \rfloor + f_j$, $\bar{b} = \lfloor \bar{b} \rfloor + f_0$. Tam sayılı bir çözümde sol tarafın tam kısımları bir tam sayı verir; dolayısıyla $\sum_j f_j x_j$ ifadesi $f_0$'dan, $f_0 + 1$'den, ... birine eşit olmalıdır ve en az $f_0$'dır. Böylece **Gomory cut** elde edilir:

$$\sum_j f_j\, x_j \ge f_0$$

**Terimler:**
- $f_j$: tablo satırındaki $j$. temel dışı değişkenin katsayısının kesirli kısmı ($0 \le f_j < 1$).
- $f_0$: sağ tarafın kesirli kısmı.
- Mevcut relaxation çözümünde bütün temel dışı değişkenler sıfırdır, sol taraf 0 olur ve $0 \ge f_0 > 0$ sağlanmaz: kesme bu çözümü dışarıda bırakır.

Otobüs örneğinin kök tablosunda $x_1$ satırı $x_1 - \frac{3}{11}s_1 + \frac{5}{11}s_2 = \frac{28}{11}$'dir ($s_1, s_2$ bütçe ve bakım boşlukları). Kesirli kısımlar $f_{s_1} = 8/11$ (çünkü $-3/11 = -1 + 8/11$), $f_{s_2} = 5/11$ ve $f_0 = 6/11$'dir. Kesme $\frac{8}{11}s_1 + \frac{5}{11}s_2 \ge \frac{6}{11}$, yani $8s_1 + 5s_2 \ge 6$ olur. Boşlukları yerine koyunca ($s_1 = 19 - 3x_1 - 5x_2$, $s_2 = 17 - 4x_1 - 3x_2$) kesme $44x_1 + 55x_2 \le 231$, sadeleşince $4x_1 + 5x_2 \le 21$ hâline gelir. Kök çözümünde $4 \cdot 2{,}55 + 5 \cdot 2{,}27 = 21{,}5 > 21$ olduğu için kesilir; bütün olurlu tam sayılı noktalar ise (örneğin $(1;\, 3)$: 19; $(2;\, 2)$: 18; $(4;\, 0)$: 16) kısıtı sağlar. Kesme eklenince relaxation değeri 30,91'den 30,80'e iner. Tek kesme çözümü bitirmez ama sınırı sıkılaştırır; modern çözücüler branch and bound'un her düğümünde kesmeler ekler (**branch and cut**) ve Gomory cut'larının yanında kapak (cover), akış kapağı ve karma tam sayılı yuvarlama kesmeleri gibi aileler kullanır.

**Kısaca:** tam sayılı noktaların convex hull'u üzerinde linear program tam sayılı en iyiyi verir; cutting plane'ler kesirli çözümü dışlayan valid inequality'lerle bu zarfa yaklaşır ve Gomory cut'ları simpleks tablosundaki kesirli kısımlardan elde edilir.

## Formülasyon neden bu kadar önemli?

Aynı tam sayılı problem birçok farklı doğrusal kısıt kümesiyle yazılabilir ve bu formülasyonların hepsi aynı tam sayılı noktaları kabul eder. Ama LP relaxation'ları farklıdır: relaxation'ı convex hull'a daha yakın olan formülasyon **daha güçlüdür**, daha sıkı sınır verir ve branch and bound ağacını küçültür. Integer programming'de iyi model kurmanın özü budur.

**Facility location** problemi bunu açıkça gösterir. $i$ adayında depo açmanın sabit maliyeti $f_i$, $j$ müşterisine $i$ deposundan hizmet etmenin maliyeti $c_{ij}$ olsun. $y_i \in \{0, 1\}$ depo açma kararı, $x_{ij} \in [0, 1]$ müşterinin talebinin $i$ deposundan karşılanan payıdır. Her müşterinin talebi karşılanmalıdır: $\sum_i x_{ij} = 1$. Kapalı bir depodan hizmet verilemez; bu koşul iki şekilde yazılabilir:

$$\text{zayıf: } \sum_{j=1}^{n} x_{ij} \le n\, y_i \qquad\qquad \text{güçlü: } x_{ij} \le y_i \;\; \text{her } j \text{ için}$$

**Terimler:**
- $n$: müşteri sayısı.
- Zayıf formülasyon: depo başına tek bir kısıt; $y_i = 0$ iken bütün $x_{ij}$'leri sıfırlar.
- Güçlü formülasyon: her depo-müşteri çifti için bir kısıt; tam sayılı noktalarda zayıfla aynı şeyi söyler.

İkili $y_i$ için iki formülasyon denktir. Ama relaxation'da $y_i$ kesirli olabilir ve zayıf formülasyonda $y_i = 1/n$ gibi çok küçük bir değer bir müşterinin bütün talebine yetmektedir: relaxation sabit maliyetin yalnızca $1/n$'ini öder. Güçlü formülasyonda ise $x_{ij} \le y_i$ olduğu için bir müşteriye tam hizmet vermek $y_i = 1$ gerektirir. 8 aday depo ve 30 müşterili bir örnekte (aşağıdaki kod) tam sayılı en iyi maliyet 557'dir; zayıf formülasyonun relaxation'ı 340 gibi zayıf bir sınır verirken güçlü formülasyonun relaxation'ı doğrudan 557'yi, yani tam sayılı en iyiyi verir. Güçlü formülasyonun daha fazla kısıtı vardır, ama branch and bound için daha az iş çıkarır.

Uç durumda formülasyon o kadar güçlüdür ki relaxation'ın bütün köşeleri zaten tam sayıdır. Kısıt matrisinin her kare alt matrisinin determinantı 0, +1 ya da −1 ise matris **totally unimodular**'dır ve sağ taraf tam sayıysa linear program'ın her temel çözümü tam sayıdır (Cramer kuralından gelir: $x_B = B^{-1}b$ ve $\det B = \pm 1$). Atama, ulaştırma ve en kısa yol gibi [ağ problemlerinin](#network-opt) matrisleri bu özelliğe sahiptir; bu yüzden onlar tam sayılı oldukları hâlde linear programming ile çözülür.

[Konveks optimizasyon sayfasındaki](#convex-opt) Lagrange relaxation'ı de bir sınır kaynağıdır. Zor kısıtlar amaca fiyatla taşınır, kalan kolay problem (çoğunlukla ayrışan küçük alt problemler) çözülür ve dual problem en iyi sınırı arar. Bu sınır LP relaxation'dan asla kötü değildir, bazen daha iyidir; büyük çizelgeleme ve rota problemlerinde branch and bound'un sınır kaynağı olarak kullanılır.

**Kısaca:** aynı tam sayılı problemin formülasyonları relaxation'larının sıkılığıyla ayrışır; güçlü formülasyon convex hull'a yakındır, sınırı iyileştirir ve aramayı kısaltır, totally unimodular matrislerde ise relaxation zaten tam sayılı çözüm verir.

## Constraint programming ve CP-SAT

MIP çözücüleri LP relaxation'a dayanır. **Constraint programming (CP)** ise farklı bir yoldan gider: her değişkenin olası değerler kümesini (**alanını**) tutar ve kısıtlardan çıkarımlar yaparak bu alanları daraltır (**constraint propagation**). Örneğin $x + y \le 5$ ve $x \ge 3$ biliniyorsa $y \le 2$ çıkarımı hemen yapılır. Yayılım durunca bir değişkene değer verilir ve arama devam eder; bir çelişki bulunursa geri dönülür. "Hepsi farklı (all-different)", "devre (circuit)" ve "aralıklar çakışmasın (no-overlap)" gibi **global constraint**'ler özel yayılım algoritmalarıyla çalışır ve çizelgeleme problemlerinde doğrusal modellerden çok daha güçlüdür.

OR-Tools'un **CP-SAT** çözücüsü constraint programming'i modern **SAT** (önermesel mantıkta olurluluk) çözücülerinin tekniklerini birleştirir: bir çelişki bulduğunda nedenini yeni bir kısıt (**learned clause**) olarak kaydeder ve aynı hataya bir daha düşmez. Buna LP relaxation sınırlarını, büyük komşuluk araması gibi sezgisel yöntemleri ve birden çok çekirdekte paralel arayan farklı stratejileri ekler. Sonuç, özellikle binary değişkenlerin ve mantıksal kısıtların yoğun olduğu çizelgeleme, atama ve sıralama problemlerinde çok güçlü bir çözücüdür. CP-SAT yalnızca tam sayılarla çalışır; kesirli katsayılar ölçeklenip tam sayıya çevrilmelidir.

Hangi aracın seçileceği problemin yapısına bağlıdır. Sürekli değişkenler ve doğrusal maliyet yapısı ağır basıyorsa (üretim planı, akış, karışım) MIP çözücüleri (SCIP, HiGHS, Gurobi) genellikle daha iyidir. Mantıksal ve kombinatoryal kısıtlar ağır basıyorsa (vardiya kuralları, sıralama, "şu ikisi aynı gün olamaz") CP-SAT çoğunlukla daha hızlıdır. Aynı problemi ikisiyle de denemek, özellikle büyük ölçekte, yaygın bir uygulamadır.

**Kısaca:** constraint programming alanları constraint propagation ile daraltıp arar; CP-SAT bunu SAT çözücülerinin çelişkiden öğrenme yeteneği, doğrusal sınırlar ve paralel arama ile birleştirir ve mantıksal kısıtların yoğun olduğu çizelgeleme problemlerinde özellikle güçlüdür.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| "Integrality gap" ve "MIP gap" | Bazı kaynaklar integrality gap'i relaxation ile tam sayılı en iyinin oranı ($z_{LP}/z_{IP}$), bazıları göreli farkı olarak tanımlar; çözücülerin MIP gap ise anlık en iyi sınır ile incumbent arasındaki farkı, çözücüye göre farklı paydalarla verir | Raporlanan yüzdenin paydası olarak hangi değerin kullanıldığına bak; çözücüler arasında karşılaştırırken mutlak farkı da yaz |
| Big M'nin seçimi | Giriş kitapları M'yi "yeterince büyük bir sayı" diye geçer; Wolsey ve uygulama kılavuzları M'nin relaxation'ı zayıflattığını ve sayısal sorun yarattığını vurgular | M'yi kısıtın gerçek üst sınırından hesapla; mümkünse gösterge kısıtları ya da daha güçlü formülasyonlar kullan |
| Branch and bound'da düğüm seçimi | Ders kitapları çoğunlukla depth-first ya da en iyi sınır kuralını öğretir; çözücüler en iyi tahmin (best estimate), dalış (diving) ve geri izleme karışımları kullanır | Elle çözerken basit bir kural seç; çözücüde varsayılanları değiştirmeden önce sorunun sınırda mı yoksa incumbent'ta mi olduğuna bak |
| Gomory cut'larının değeri | Eski kaynaklar Gomory cut'larını pratikte işe yaramaz sayar (yavaş yakınsama, sayısal sorunlar); 1990'lardan sonraki çalışmalar (Balas ve arkadaşları) branch and cut içinde çok etkili olduklarını gösterdi | Kesmeleri tek başına değil, branch and bound ile birlikte değerlendir |
| CP mi MIP mi? | CP topluluğu çizelgelemede CP'nin üstünlüğünü, MIP topluluğu doğrusal yapı ağır basan problemlerde MIP'in üstünlüğünü öne çıkarır | İkisi de doğru olabilir; küçük bir örnek üzerinde iki çözücüyü de dene |

**Kısaca:** kaynaklar boşluk tanımlarında, big M'ye yaklaşımda, düğüm seçiminde, kesmelerin değerinde ve CP ile MIP'in üstünlüğünde farklılaşır; ölçüleri açıkça tanımlamak ve küçük deneylerle karşılaştırmak gerekir.

## Simülasyon: branch and bound ağacı

Simülasyonda otobüs problemi çalışıyor. İki otobüs tipinin değerini, bütçeyi ve bakım saatini değiştirebilir, düğüm seçme sırasını ve dallanma değişkeni kuralını seçebilirsin. Üst grafikte her düğümün relaxation çözümü numarasıyla görünür, alt grafikte branch and bound ağacı çizilir.

<!-- sim -->

Denemeye değer birkaç şey:

- **Varsayılan ayar:** relaxation sınırı 30,91, tam sayılı en iyi $(1;\, 3)$ ve 29 değerindedir. Aşağı yuvarlanan çözüm $(2;\, 2)$ yalnızca 26 verir. Ağaçta 9 düğüm vardır ve yapısı elle çizdiğimiz ağaçla aynıdır; simülasyondaki numaralar düğümlerin oluşturulma sırasıdır.
- **Bütçeyi 18, bakım saatini 18 yap:** depth-first arama 11 linear program çözer, best-bound-first arama 7. Best-bound-first arama, iyi sınırı olan dalları önce işlediği için kötü dallara hiç girmeden onları budar.
- **Bütçeyi 12, bakım saatini 14 yap:** en iyi plan $(2;\, 1)$ ve değeri 18'dir; relaxation'ı aşağı yuvarlamak $(3;\, 0)$ ve 15 verir. Integrality gap %9,2'dir ve depth-first arama 13 düğüm açar.
- **Bütçeyi 30, bakım saatini 30 yap:** relaxation çözümü zaten tam sayıya çok yakındır, boşluk %0,2'dir ve ağaç yalnızca 3 düğümdür. Integrality gap küçüldükçe arama kolaylaşır; güçlü formülasyonun değeri de buradan gelir.
- **Değerleri $c_1 = 9$, $c_2 = 4$ yap:** standart otobüs çok daha değerli olur, en iyi plan $(4;\, 0)$ olur ve bu sefer aşağı yuvarlamak tesadüfen en iyiyi verir.

**Kısaca:** branch and bound ağacının büyüklüğü integrality gap'e ve düğüm seçme sırasına bağlıdır; best-bound-first arama genellikle daha az düğüm açar, relaxation tam sayılı en iyiye yaklaştıkça ağaç küçülür.

## Python ile

Kod beş adımdan oluşuyor. İlk adımda otobüs problemi SciPy'nin linear programming çözücüsüyle elle yazılmış bir branch and bound döngüsünde çözülüyor ve her düğüm yazdırılıyor. İkinci adımda Gomory cut'ının kök sınırını ne kadar sıkılaştırdığı ölçülüyor. Üçüncü adımda bir dronun taşıyacağı paketler (knapsack problemi) CP-SAT ile seçilip açgözlü yöntem ve LP relaxation ile karşılaştırılıyor. Dördüncü adımda facility location SCIP ile çözülüp zayıf ve güçlü formülasyonların relaxation sınırları karşılaştırılıyor. Beşinci adımda beş hemşirenin bir haftalık vardiya çizelgesi CP-SAT ile kuruluyor.

```python
import numpy as np, pandas as pd, math
from scipy.optimize import linprog
from ortools.linear_solver import pywraplp
from ortools.sat.python import cp_model

# 1) Dal ve sınır, elle: belediyenin otobüs alımı. max 5x1 + 8x2, 3x1 + 5x2 <= 19, 4x1 + 3x2 <= 17
c = np.array([5, 8.]); A = np.array([[3, 5], [4, 3.]]); b = np.array([19, 17.])
def lp(alt, ust, A=A, b=b):
    r = linprog(-c, A_ub=A, b_ub=b, bounds=list(zip(alt, ust)), method="highs")
    return (r.x, -r.fun) if r.status == 0 else (None, None)
en_iyi, yigin, dugum = (None, -np.inf), [([0, 0], [None, None], "kök")], 0
while yigin:
    alt, ust, ad = yigin.pop(); x, z = lp(alt, ust); dugum += 1
    if x is None: print(f"{ad:32s} olursuz"); continue
    if z <= en_iyi[1] + 1e-9: print(f"{ad:32s} z={z:.3f}  budandı: sınır {en_iyi[1]:.0f}'dan iyi değil"); continue
    kesir = np.abs(x - np.round(x))
    if kesir.max() < 1e-6: en_iyi = (x.round(), z); print(f"{ad:32s} x={x.round(3)} z={z:.3f}  tam sayı, yeni en iyi"); continue
    j = int(np.argmax(kesir)); v = x[j]
    print(f"{ad:32s} x={x.round(3)} z={z:.3f}  x{j+1} üzerinde dallan")
    u = list(ust); u[j] = math.floor(v); a = list(alt); a[j] = math.ceil(v)
    yigin.append((a, ust, ad + f" x{j+1}>={math.ceil(v)}")); yigin.append((alt, u, ad + f" x{j+1}<={math.floor(v)}"))
print("en iyi:", en_iyi, "çözülen LP sayısı:", dugum)

# 2) Gomory kesmesi 4x1 + 5x2 <= 21 kök gevşetmesini sıkılaştırır
x, z = lp([0, 0], [None, None], A=np.vstack([A, [4, 5]]), b=np.append(b, 21))
print(f"kesmeden sonra LP: x={x.round(3)} z={z:.3f} (kesmeden önce 30.909)")

# 3) Sırt çantası problemi CP-SAT ile: 5 kg kapasiteli dron, paketler (ağırlık 100 g cinsinden, değer)
agirlik = [12, 7, 11, 8, 9, 15, 6, 10]; deger = [24, 13, 23, 15, 16, 28, 9, 17]
m = cp_model.CpModel(); s = [m.NewBoolVar(f"p{i}") for i in range(8)]
m.Add(sum(agirlik[i]*s[i] for i in range(8)) <= 50); m.Maximize(sum(deger[i]*s[i] for i in range(8)))
cz = cp_model.CpSolver(); cz.Solve(m)
secilen = [i for i in range(8) if cz.Value(s[i])]
oran = sorted(range(8), key=lambda i: -deger[i]/agirlik[i]); kalan, ac = 50, 0
for i in oran:
    if agirlik[i] <= kalan: kalan -= agirlik[i]; ac += deger[i]
print("CP-SAT seçimi:", secilen, "değer:", cz.ObjectiveValue(), "| oran açgözlüsü:", ac,
      "| LP gevşetmesi:", round(linprog(-np.array(deger), A_ub=[agirlik], b_ub=[50], bounds=[(0, 1)]*8).fun * -1, 2))

# 4) Tesis yeri seçimi: zayıf ve güçlü formülasyonun LP sınırı
rng = np.random.default_rng(3); nT, nM = 8, 30
sabit = rng.integers(80, 160, nT); tx, mx = rng.random((nT, 2))*10, rng.random((nM, 2))*10
maliyet = np.round(np.linalg.norm(tx[:, None] - mx[None], axis=2)*4).astype(int)
def tesis(guclu, tam_sayi):
    s = pywraplp.Solver.CreateSolver("SCIP")
    y = [s.IntVar(0, 1, "") if tam_sayi else s.NumVar(0, 1, "") for _ in range(nT)]
    x = [[s.NumVar(0, 1, "") for _ in range(nM)] for _ in range(nT)]
    for j in range(nM): s.Add(sum(x[i][j] for i in range(nT)) == 1)
    for i in range(nT):
        if guclu: [s.Add(x[i][j] <= y[i]) for j in range(nM)]
        else: s.Add(sum(x[i][j] for j in range(nM)) <= nM*y[i])
    s.Minimize(sum(sabit[i]*y[i] for i in range(nT)) + sum(maliyet[i][j]*x[i][j] for i in range(nT) for j in range(nM)))
    s.Solve()
    return s.Objective().Value(), [i for i in range(nT) if y[i].solution_value() > 0.5]
deger_ip, acik = tesis(True, True)
print(f"tam sayılı en iyi: {deger_ip:.0f}, açılan tesisler: {acik}")
print(f"LP sınırı, zayıf formülasyon: {tesis(False, False)[0]:.1f}   güçlü formülasyon: {tesis(True, False)[0]:.1f}")

# 5) Vardiya çizelgeleme CP-SAT ile: 5 hemşire, 7 gün, 3 vardiya
n, gun, vardiya = 5, 7, 3
m = cp_model.CpModel()
v = {(h, g, k): m.NewBoolVar("") for h in range(n) for g in range(gun) for k in range(vardiya)}
for g in range(gun):
    for k in range(vardiya): m.AddExactlyOne(v[h, g, k] for h in range(n))          # her vardiyada bir kişi
    for h in range(n): m.AddAtMostOne(v[h, g, k] for k in range(vardiya))            # günde en çok bir vardiya
for h in range(n):
    for g in range(gun - 1): m.AddImplication(v[h, g, 2], v[h, g + 1, 0].Not())     # geceden sonra sabah yok
    top = sum(v[h, g, k] for g in range(gun) for k in range(vardiya)); m.Add(top >= 4); m.Add(top <= 5)
istek = {(0, 5, 0): 1, (0, 6, 0): 1, (1, 2, 2): 1, (3, 0, 1): 1, (4, 4, 0): 1}             # tercih edilen vardiyalar
m.Maximize(sum(w*v[key] for key, w in istek.items()))
cz = cp_model.CpSolver(); cz.parameters.random_seed = 0; durum = cz.Solve(m)
cizelge = pd.DataFrame("-", index=[f"H{h+1}" for h in range(n)], columns=["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"])
for (h, g, k), b_ in v.items():
    if cz.Value(b_): cizelge.iloc[h, g] = "SÖG"[k]
print(cizelge); print("karşılanan istek:", cz.ObjectiveValue(), "/", len(istek), "| durum:", cz.status_name(durum))
```

Çıktı:

```
kök                              x=[2.545 2.273] z=30.909  x1 üzerinde dallan
kök x1<=2                        x=[2.  2.6] z=30.800  x2 üzerinde dallan
kök x1<=2 x2<=2                  x=[2. 2.] z=26.000  tam sayı, yeni en iyi
kök x1<=2 x2>=3                  x=[1.333 3.   ] z=30.667  x1 üzerinde dallan
kök x1<=2 x2>=3 x1<=1            x=[1.  3.2] z=30.600  x2 üzerinde dallan
kök x1<=2 x2>=3 x1<=1 x2<=3      x=[1. 3.] z=29.000  tam sayı, yeni en iyi
kök x1<=2 x2>=3 x1<=1 x2>=4      olursuz
kök x1<=2 x2>=3 x1>=2            olursuz
kök x1>=3                        z=28.333  budandı: sınır 29'dan iyi değil
en iyi: (array([1., 3.]), 29.0) çözülen LP sayısı: 9
kesmeden sonra LP: x=[2.  2.6] z=30.800 (kesmeden önce 30.909)
CP-SAT seçimi: [0, 2, 3, 4, 7] değer: 95.0 | oran açgözlüsü: 90 | LP gevşetmesi: 97.43
tam sayılı en iyi: 557, açılan tesisler: [2, 4]
LP sınırı, zayıf formülasyon: 340.0   güçlü formülasyon: 557.0
   Pzt Sal Çar Per Cum Cmt Paz
H1   -   -   -   G   Ö   S   S
H2   -   -   G   -   G   Ö   G
H3   S   S   -   Ö   -   G   Ö
H4   Ö   G   Ö   S   -   -   -
H5   G   Ö   S   -   S   -   -
karşılanan istek: 5.0 / 5 | durum: OPTIMAL
```

Sonuçları okuyalım. Elle yazılmış branch and bound döngüsü, yukarıdaki ağacı aynen üretir: 9 linear program çözülür, en iyi çözüm $(1;\, 3)$ ve 29'dur, son düğüm 28,33'lük sınırıyla budanır. Gomory cut kök sınırını 30,91'den 30,80'e indirir; kesmeden sonraki relaxation çözümü $(2;\, 2{,}6)$'dır ve bu, branch and bound'daki 2. düğümün çözümüyle aynıdır. Tek bir kesme bu örnekte bir dallanma adımı kadar iş görmüştür.

Knapsack örneğinde dron 5 kg (50 birim) taşıyabiliyor. CP-SAT 0, 2, 3, 4 ve 7 numaralı paketleri seçer; toplam ağırlık tam 50, değer 95'tir. Değer/ağırlık oranına göre sıralayıp sığanı alan açgözlü yöntem 90'da kalır: en verimli paketleri alırken çantada kullanılamayan 4 birimlik boşluk bırakır. LP relaxation 97,43 verir, çünkü son paketin bir kısmını alabilir. Bu üç sayı, knapsack'te integrality gap'in ve açgözlü yaklaşımın tipik ilişkisini gösterir: açgözlü ≤ tam sayılı en iyi ≤ relaxation.

Facility location'da 8 aday depodan 2'si açılır ve toplam maliyet 557 olur. Zayıf formülasyonun relaxation'ı 340'ta kalır; gerçek değerin yaklaşık %39 altında, yani branch and bound için neredeyse işe yaramaz bir sınırdır. Güçlü formülasyonun relaxation'ı doğrudan 557'yi verir: bu örnekte relaxation tam sayılı çözümü kendiliğinden bulur ve dallanmaya gerek kalmaz.

Vardiya çizelgesinde her günün sabah (S), öğle (Ö) ve gece (G) vardiyası tam bir hemşireye atanmış, kimse günde iki vardiya almamış, kimse geceden sonraki sabah çalışmamış ve herkes haftada 4 ya da 5 vardiya almıştır. Beş tercihin beşi de karşılanmıştır ve CP-SAT çözümün en iyi olduğunu kanıtlamıştır (OPTIMAL). Bu tür kurallar doğrusal kısıtlarla da yazılabilir, ama "ima eder", "tam biri" ve "en fazla biri" gibi yapılar CP-SAT'ta doğrudan ve hızlı yayılımla çalışır.

**Kısaca:** kod, elle branch and bound'un en iyiyi kanıtladığını, bir kesmenin sınırı sıkılaştırdığını, açgözlü knapsack'in en iyiyi kaçırdığını, güçlü formülasyonun relaxation'ı tam sayılı en iyiye eşitlediğini ve CP-SAT'ın mantıksal kurallarla dolu bir çizelgeyi en iyi biçimde çözdüğünü gösterir.

## Sık görülen sorunlar ve nasıl çözülür?

**Çözücü saatlerce çalışıyor ve MIP gap kapanmıyor.** Çoğunlukla sınır zayıftır, yani formülasyon gevşektir. Big M'leri kısıtın gerçek sınırlarıyla küçült, toplu kısıtları ayrıştır (tesis örneğindeki gibi $x_{ij} \le y_i$), simetriyi kır ve problemi bilinen güçlü formülasyonlarla yeniden yaz. Pratik bir çözüm olarak boşluk hedefi (örneğin %1) ve zaman sınırı koyup bulunan çözümü kullan; boşluk sana bu çözümün en kötü durumda ne kadar uzak olduğunu söyler.

**Simetri: aynı çözümün sayısız kopyası aranıyor.** Birbirinin aynısı olan kamyonlar, makineler ya da hemşireler varsa, çözümde onların isimlerini değiştirmek yeni bir çözüm gibi görünür ve branch and bound hepsini dolaşır. "Birinci kamyon ikinciden önce kullanılır" gibi sıralama kısıtları ($y_1 \ge y_2 \ge \dots$) ekle ya da değişkenleri birleştir (kaç kamyon kullanılacağını tek bir tam sayı değişkeniyle say).

**Çözüm sayısal olarak garip: binary değişken 0,9999 ya da kısıtlar hafifçe ihlal edilmiş.** Çözücüler küçük toleranslarla çalışır ve çok big M sabitleri bu toleransları anlamsız kılar. Big M'leri küçült, katsayıları ölçekle ve sonucu okurken binary değişkenleri yuvarlayıp kısıtları kendin yeniden kontrol et.

**CP-SAT "MODEL_INVALID" veriyor ya da kesirli katsayı kabul etmiyor.** CP-SAT yalnızca tam sayı katsayılarla çalışır. Kesirli katsayıları ortak bir çarpanla (örneğin 100 ile) ölçekleyip tam sayıya çevir ve değişken alanlarını mümkün olduğunca dar tanımla; geniş alanlar yayılımı zayıflatır.

**Model olursuz çıkıyor ve hangi kuralın çeliştiği anlaşılmıyor.** Özellikle çizelgelemede kurallar birbiriyle çatışabilir. Kuralları teker teker "yumuşak" hâle getir (ihlal başına ceza alan bir gevşeklik değişkeni ekle) ve ceza toplamını en küçük yap; hangi kuralların ihlal edildiği çatışmayı gösterir. CP-SAT'ta varsayım (assumption) mekanizmasıyla olursuzluğa yol açan kısıt alt kümesi de istenebilir.

**İyi bir çözüm hızlı lazım ama kanıt şart değil.** Çözücünün ilk bulduğu çözümler çoğunlukla zaten iyidir. Zaman sınırı koy, bir sezgisel yöntemle (örneğin açgözlü ya da [yerel arama](#heuristik-temel)) bulduğun çözümü başlangıç ipucu (hint) olarak ver ve çözücünün sınırını kalite garantisi olarak raporla.

**Kısaca:** boşluk kapanmıyorsa formülasyonu güçlendir ve simetriyi kır, sayısal tuhaflıklarda big M'leri küçült, CP-SAT için katsayıları tam sayıya ölçekle, olursuzlukta kuralları cezalı gevşekliklere çevir ve hız gerektiğinde zaman sınırı ile başlangıç ipucu kullan.

## Kendini sına

<details><summary>1. Bir şirket üç projeden en fazla ikisini seçebiliyor; A seçilirse C de seçilmek zorunda. İkili değişkenlerle yaz.</summary>

$y_A + y_B + y_C \le 2$ ve $y_A \le y_C$. İkinci kısıt $y_A = 1$ iken $y_C = 1$'i zorlar, $y_A = 0$ iken $y_C$'yi serbest bırakır.
</details>

<details><summary>2. LP relaxation'ın değeri 120, bulunan en iyi tam sayılı çözüm 111 (en büyükleme). Bir düğümün relaxation değeri 110 çıktı. Ne yapılır? MIP gap ne kadardır?</summary>

Düğümün sınırı 110, incumbent olan 111'den iyi olamayacağı için düğüm budanır. Kök sınırı 120 ise ve henüz daha sıkı bir küresel sınır yoksa boşluk $(120 - 111)/111 \approx \%8{,}1$'dir (paydası incumbent alınarak). Açık düğümlerin sınırları azaldıkça küresel sınır 120'nin altına iner ve boşluk kapanır.
</details>

<details><summary>3. Sabit maliyet modelinde $x \le M y$ kısıtında $M$ çok büyük seçilirse ne olur?</summary>

Tam sayılı çözüm değişmez, ama relaxation'da $y = x / M$ gibi çok küçük kesirli bir değer kısıtı sağlar ve sabit maliyetin yalnızca çok küçük bir kısmı ödenir. Sınır zayıflar, branch and bound ağacı büyür ve sayısal toleranslar yüzünden yanlış sonuçlar da çıkabilir. $M$, $x$'in gerçekten alabileceği en büyük değer olmalıdır.
</details>

<details><summary>4. Simpleks tablosunda $x_2 + 0{,}25 s_1 - 1{,}5 s_2 = 3{,}75$ satırından Gomory cut'ını türet.</summary>

Kesirli kısımlar: $f_{s_1} = 0{,}25$, $-1{,}5 = -2 + 0{,}5$ olduğundan $f_{s_2} = 0{,}5$, $f_0 = 0{,}75$. Kesme $0{,}25 s_1 + 0{,}5 s_2 \ge 0{,}75$, yani $s_1 + 2s_2 \ge 3$'tür. Mevcut çözümde $s_1 = s_2 = 0$ olduğu için bu çözümü dışarıda bırakır.
</details>

<details><summary>5. Atama problemi tam sayılı bir problem olduğu hâlde neden linear programming ile çözülebilir?</summary>

Atama probleminin kısıt matrisi totally unimodular'dır: her kare alt matrisinin determinantı 0, +1 ya da −1'dir. Sağ taraf tam sayı olduğundan Cramer kuralıyla her temel çözümün bileşenleri tam sayı çıkar; simpleks her zaman bir köşede durduğu için bulduğu çözüm de tam sayıdır.
</details>

<details><summary>6. Depth-first ve best-bound-first düğüm seçiminin artıları ve eksileri nelerdir?</summary>

Depth-first arama hızla yapraklara iner, erken bir tam sayılı çözüm (incumbent) bulur, az bellek kullanır ve bir düğümden çocuğuna geçerken simpleksi sıcak başlatmayı kolaylaştırır; ama kötü bir dala saplanabilir. Best-bound-first arama toplam düğüm sayısını azaltma eğilimindedir ve küresel sınırı hızla iyileştirir; ama birçok açık düğümü bellekte tutar ve ilk tam sayılı çözümü geç bulabilir. Çözücüler ikisini karıştırır.
</details>

<details><summary>7. Vardiya çizelgeleme için neden CP-SAT, karışım (blending) problemi için neden bir MIP ya da LP çözücüsü daha uygun olabilir?</summary>

Vardiya problemi neredeyse tamamen binary değişkenlerden ve "tam biri", "ima eder", "en fazla k" gibi mantıksal kurallardan oluşur; CP-SAT bunları doğrudan yayılımla ve çelişkiden öğrenerek işler. Karışım problemi ise sürekli değişkenler ve doğrusal maliyetlerle tanımlıdır; LP relaxation zaten çok sıkıdır (hatta tam çözümdür) ve CP-SAT'ın kesirli değerleri tam sayıya ölçekleme zorunluluğu ek yük getirir.
</details>

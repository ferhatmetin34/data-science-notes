## Bu konu neden var?

İki mahalle arasına bir yol yapılacağını düşün. Bir yanda kırmızı evler, öbür yanda mavi evler var ve yolun iki mahalleyi birbirinden ayırması gerekiyor. Evlerin arasından geçen pek çok olası yol çizilebilir; bazıları evlerin birine neredeyse sürtünerek geçer, bazıları ise iki tarafa da eşit mesafede, geniş bir cadde gibi uzanır. Hangisini seçerdin? Çoğu insan sezgisel olarak en geniş caddeyi seçer, çünkü ileride iki mahallenin sınırına yeni bir ev yapıldığında hangi tarafa ait olduğu en az orada tartışmalı olur.

**Support Vector Machine** (destek vektör makinesi, SVM) bu sezgiyi bir sınıflandırma yöntemine dönüştürür: iki sınıfı ayıran sınırlar arasından, iki sınıfa da **en uzak** olanı, yani en geniş "yolu" bırakanı seçer. Bu basit fikir iki güçlü özellik getirir. Birincisi, sınırı yalnızca yola en yakın birkaç nokta (destek vektörleri) belirler; diğer bütün noktalar, doğru tarafta kaldıkları sürece hiçbir etki yapmaz. İkincisi, **kernel** denen bir hile sayesinde SVM, düz bir çizgiyle ayrılamayan verilerde de eğri sınırlar çizebilir. 2000'lerin başında derin öğrenme yaygınlaşmadan önce SVM, metin sınıflandırma, görüntü tanıma ve biyoinformatikte en güçlü yöntemlerden biriydi; bugün de orta büyüklükteki, çok özellikli verilerde güçlü bir seçenektir.

> **Gerçek hayatta:** bir laboratuvar, birkaç yüz hastanın binlerce genin ifade düzeyinden oluşan verisiyle hastalığın iki alt tipini ayırmak istiyor. Gözlem sayısı az, özellik sayısı çok fazla. Bu durumda pek çok model ezberlemeye düşerken, geniş bir marj arayan linear SVM iyi genelleşiyor; üstelik hangi genlerin sınırı en çok etkilediği katsayılarından okunabiliyor.

**Kısaca:** SVM, iki sınıfı birbirinden en geniş yolla ayıran sınırı arar; kernel hilesiyle eğri sınırlar da çizebilir.

## Marj: en geniş yolu bulmak

İki özellikli bir veride sınır bir doğrudur ve şöyle yazılır: $w_1 x_1 + w_2 x_2 + b = 0$, kısaca $w \cdot x + b = 0$. Bir noktanın hangi tarafta olduğunu $f(x) = w \cdot x + b$'nin işaretine bakarak anlarız: pozitifse kırmızı (+1), negatifse mavi (−1). SVM, sınıra en yakın noktalarda $|f(x)| = 1$ olacak şekilde $w$'yu ölçeklendirir. Böylece yolun iki kenarı $f(x) = +1$ ve $f(x) = -1$ doğruları olur ve yolun genişliği şu formülle hesaplanır:

$$\text{marj} = \frac{2}{\lVert w \rVert}, \qquad \text{koşul: } y_i\,(w \cdot x_i + b) \ge 1 \ \text{ her } i \text{ için}$$

**Terimler:**
- $w$: sınırın yönünü belirleyen ağırlık vektörü; sınıra diktir.
- $b$: sınırı kaydıran sabit (bias).
- $x_i$: $i$. eğitim noktası; $y_i$: onun etiketi, +1 ya da −1.
- $y_i\,(w \cdot x_i + b) \ge 1$: "her nokta kendi tarafında ve yolun dışında olsun" koşulu. Etiket ile $f(x_i)$ aynı işaretteyse çarpım pozitiftir; en az 1 olması, noktanın yol kenarının ötesinde durduğunu söyler.
- $\lVert w \rVert$: $w$'nun uzunluğu, $\sqrt{w_1^2 + w_2^2}$. Yolun genişliği bununla ters orantılıdır: geniş yol için $\lVert w \rVert$ küçük olmalı.

SVM'in yaptığı iş, bu koşulu sağlayan bütün $w$ ve $b$ değerleri arasından $\lVert w \rVert$'yu en küçük, yani marjı en büyük yapanı bulmaktır.

**Elle örnek.** Mavi noktalar (1; 1) ve (1; 3), kırmızı noktalar (3; 1), (3; 3) ve (4; 2). Gözle bakınca en geniş yolun $x_1 = 2$ dikey doğrusu etrafında olacağı belli. Bunu $w = (1; 0)$ ve $b = -2$ ile yazalım, yani $f(x) = x_1 - 2$. Koşulu kontrol edelim: (1; 1) için $y \cdot f = -1 \cdot (1 - 2) = 1$; (3; 1) için $+1 \cdot (3 - 2) = 1$; (4; 2) için $+1 \cdot (4 - 2) = 2$. Bütün noktalar koşulu sağlıyor. Dört nokta tam olarak 1 değerini veriyor, yani yolun kenarında duruyor: bunlar **destek vektörleri**. (4; 2) noktası ise 2 değerini veriyor, yani yolun dışında ve sınırın belirlenmesinde hiçbir rolü yok; onu silsen ya da biraz oynatsan sınır değişmez. Marj $2 / \lVert w \rVert = 2 / 1 = 2$, ki bu da $x_1 = 1$ ve $x_1 = 3$ doğruları arasındaki mesafenin ta kendisi. Herhangi bir eğik sınır, bu dört noktadan birine daha yakın geçmek zorunda kalacağı için daha dar bir yol bırakır.

**Kısaca:** SVM, her noktanın kendi tarafında kaldığı sınırlar arasından yolun genişliği $2/\lVert w \rVert$'yu en büyük yapanı seçer; sınırı yalnızca yolun kenarındaki destek vektörleri belirler.

## Soft margin: biraz ihlale izin vermek ve C

Gerçek veride iki sınıf neredeyse hiçbir zaman kusursuz ayrılmaz; birkaç kırmızı nokta mavilerin arasına karışır. Yukarıdaki katı koşulla hiçbir çözüm bulunamaz. Bulunsa bile, tek bir aykırı nokta yolu çok daraltıp sınırı ona göre büker. **Soft margin** SVM bunu, bazı noktaların yolun içine girmesine hatta yanlış tarafa geçmesine izin vererek ama her ihlal için bir ceza ödeterek çözer:

$$\min_{w,\,b}\ \frac{1}{2}\lVert w \rVert^2 + C \sum_{i=1}^{n} \xi_i, \qquad y_i\,(w \cdot x_i + b) \ge 1 - \xi_i,\ \ \xi_i \ge 0$$

**Terimler:**
- $\frac{1}{2}\lVert w \rVert^2$: yolu geniş tutma isteği (küçük $\lVert w \rVert$ = geniş marj).
- $\xi_i$ (ksi): $i$. noktanın ihlal miktarı (slack). Yolun dışında doğru taraftaysa 0; yolun içindeyse 0 ile 1 arası; yanlış taraftaysa 1'den büyük.
- $C$: ihlallerin ne kadar pahalı olduğunu belirleyen ayar. Büyük $C$, "ihlal istemiyorum, gerekirse yol daralsın" demektir; küçük $C$ ise "geniş bir yol isterim, birkaç ihlale göz yumarım".

Bu formül, makine öğrenmesinde çok tanıdık bir yapıya da çevrilebilir. İhlal miktarı tam olarak **hinge loss**'a eşittir: $\xi_i = \max(0,\ 1 - y_i f(x_i))$. Örneğin gerçek etiketi +1 olan üç nokta için: $f = 2$ ise kayıp 0 (rahatça doğru tarafta); $f = 0{,}5$ ise kayıp 0,5 (doğru tarafta ama yolun içinde); $f = -1$ ise kayıp 2 (yanlış tarafta). Yani soft margin SVM, "hinge loss + $\lVert w \rVert^2$ cezası" demektir. [Lojistik regresyon](#lojistik) ise aynı yapıyı log-loss ile kurar. İkisinin farkı şudur: log-loss doğru tarafta duran noktalara bile her zaman küçük bir kayıp yazar, hinge loss ise yolun dışındaki noktaları tamamen umursamaz. SVM'in yalnızca destek vektörlerine bakması buradan gelir.

$C$ seçimi bir denge işidir ve [cross-validation](#capraz-dogrulama) ile yapılır. Çok büyük $C$, gürültülü birkaç noktaya göre bükülmüş, ezberlemeye yatkın bir sınır üretir. Çok küçük $C$ ise sınırı fazla kaba bırakır.

**Kısaca:** soft margin, ihlale izin verip her ihlal için hinge loss kadar ceza öder; $C$, geniş yol ile az ihlal arasındaki dengeyi ayarlar.

## Kernel hilesi: düz çizgiyle ayrılmayanı ayırmak

Ya veri hiçbir düz çizgiyle ayrılamıyorsa? Örneğin bir sınıf ortada küçük bir daire içinde, diğer sınıf onu çevreleyen bir halkada duruyorsa? SVM'in buna cevabı zekicedir: veriyi, ayrılabilir hale geldiği **daha yüksek boyutlu bir uzaya** taşımak.

**Tek boyutlu bir örnekle başlayalım.** Sayı doğrusunda dört nokta var: −2 (kırmızı), −1 (mavi), 1 (mavi), 2 (kırmızı). Kırmızılar iki uçta, maviler ortada; tek bir eşikle (bir noktadan sağı kırmızı, solu mavi gibi) ayırmak imkânsız. Şimdi her noktaya ikinci bir özellik ekleyelim: sayının karesi. Noktalar (−2; 4), (−1; 1), (1; 1), (2; 4) olur. Artık kırmızıların ikinci koordinatı 4, mavilerinki 1; "$x^2 > 2{,}5$ ise kırmızı" diyen düz bir çizgiyle kusursuzca ayrılıyorlar. Yeni uzayda düz olan bu sınır, orijinal sayı doğrusuna geri döndüğümüzde $|x| > 1{,}58$ gibi iki parçalı bir sınıra dönüşür. Halka örneğinde de aynı şey olur: noktalara merkeze uzaklıklarının karesini ($x_1^2 + x_2^2$) üçüncü bir boyut olarak eklersen, içteki daire aşağıda, halka yukarıda kalır ve aralarından düz bir düzlem geçer.

**Hile nerede?** Yeni özellikler eklemek pahalı olabilir: 100 özellikten bütün ikili çarpımları üretmek 5.000'den fazla yeni kolon demektir. Ama SVM'in matematiğinde özelliklerin kendisine hiç ihtiyaç duyulmaz; yalnızca noktaların birbiriyle **iç çarpımları** ($x \cdot z$) kullanılır. **Kernel** fonksiyonu, iki noktanın yeni uzaydaki iç çarpımını, o uzaya hiç gitmeden, orijinal koordinatlardan doğrudan hesaplayan bir kısayoldur.

$$K_{\text{poly}}(x, z) = (x \cdot z + 1)^d \qquad K_{\text{RBF}}(x, z) = e^{-\gamma\,\lVert x - z \rVert^2}$$

**Terimler:**
- $K(x, z)$: iki nokta arasındaki "benzerlik"; yeni uzaydaki iç çarpımın kısayolu.
- $x \cdot z$: orijinal uzaydaki iç çarpım.
- $d$: polinom kernel'in derecesi; $d = 2$ bütün ikili çarpımları ve kareleri kapsayan bir uzaya karşılık gelir.
- $\lVert x - z \rVert^2$: iki nokta arasındaki Öklid mesafesinin karesi.
- $\gamma$ (gama): RBF kernel'in etki alanını ayarlar. Büyük $\gamma$, benzerliğin mesafeyle çok hızlı sönmesi demektir: her nokta yalnızca çok yakın komşularını "tanır". Küçük $\gamma$, etkinin uzaklara yayılması demektir.

**Elle kontrol: polinom kernel.** $x = (1; 2)$ ve $z = (3; 1)$ alalım. Kısayolla: $x \cdot z = 3 + 2 = 5$, $K = (5 + 1)^2 = 36$. Uzun yoldan: $d = 2$ kernel'i her noktayı altı özellikli bir uzaya taşır: $(1,\ \sqrt2\,x_1,\ \sqrt2\,x_2,\ x_1^2,\ x_2^2,\ \sqrt2\,x_1 x_2)$. $x$ için bu $(1;\ 1{,}41;\ 2{,}83;\ 1;\ 4;\ 2{,}83)$, $z$ için $(1;\ 4{,}24;\ 1{,}41;\ 9;\ 1;\ 4{,}24)$. İç çarpım $1 + 6 + 4 + 9 + 4 + 12 = 36$. Aynı sonuç, ama kısayol altı boyutlu vektörleri hiç oluşturmadı. RBF kernel'de karşılık gelen uzay sonsuz boyutludur, yani uzun yol hiç mümkün değildir; kısayol yine de tek bir üstel hesap.

**Elle kontrol: RBF.** Aynı iki nokta için $\lVert x - z \rVert^2 = (1 - 3)^2 + (2 - 1)^2 = 5$. $\gamma = 0{,}1$ ile $K = e^{-0{,}5} = 0{,}61$ (oldukça benzer), $\gamma = 0{,}5$ ile $K = e^{-2{,}5} = 0{,}08$ (neredeyse ilgisiz). Aynı mesafe, $\gamma$'ya göre "yakın" ya da "uzak" sayılıyor.

Kernel'li bir SVM'in yeni bir nokta için kararı şöyle yazılır: $f(x) = \sum_i \alpha_i\, y_i\, K(x_i, x) + b$. Burada $\alpha_i$ katsayıları yalnızca destek vektörleri için sıfırdan farklıdır. Yani karar, yeni noktanın destek vektörlerine ne kadar benzediğinin ağırlıklı bir toplamıdır; RBF kernel'de bu, her destek vektörünün etrafında bir "tepe" ya da "çukur" oluşturup bunları toplamak gibidir.

<!-- sim -->

**Kısaca:** kernel, iki noktanın daha yüksek boyutlu bir uzaydaki benzerliğini o uzaya gitmeden hesaplar; böylece SVM orada düz, burada eğri bir sınır çizer. RBF'de $\gamma$ etki alanını ayarlar.

## Pratikte SVM

**Ölçekleme şarttır.** SVM mesafeler ve iç çarpımlar üzerinden çalıştığı için, büyük sayılarla ölçülen bir özellik diğerlerini bastırır ([Ölçekleme](#olcekleme)). Ölçekleyici her zaman pipeline içinde, yalnızca eğitim verisiyle öğrenilmelidir.

**C ve γ birlikte aranır.** RBF kernel'de iki ayar birbirini etkiler ve logaritmik bir ızgarada (örneğin $C \in \{0{,}1;\ 1;\ 10;\ 100\}$, $\gamma \in \{0{,}01;\ 0{,}1;\ 1;\ 10\}$) cross-validation ile birlikte aranır. Büyük $\gamma$ ve büyük $C$ birlikte en ezberci kombinasyondur.

**Olasılık vermez.** SVM'in çıktısı $f(x)$ bir mesafe skorudur, olasılık değildir. Olasılık gerekiyorsa skor ayrıca kalibre edilir (Platt scaling: skorun üzerine bir lojistik eğri oturtmak; scikit-learn'de `probability=True` ya da `CalibratedClassifierCV`, bkz. [Kalibrasyon](#kalibrasyon)).

**Büyük veride yavaşlar.** Kernel'li SVM'in eğitim süresi gözlem sayısıyla kabaca karesel ya da daha hızlı büyür; yüz binlerce satırda pratik olmaktan çıkar. Bu durumda doğrusal bir SVM (`LinearSVC`, ya da hinge loss ile `SGDClassifier`) ya da başka bir model ailesi tercih edilir. Öte yandan çok sayıda özellik (örneğin on binlerce kelime) SVM için sorun değildir; metin sınıflandırmada linear SVM hâlâ çok güçlü bir kıyas modelidir.

**Başka kullanımlar.** Aynı fikir regresyona da uygulanır: **SVR** (support vector regression), tahminden $\varepsilon$ kadar sapmaları cezasız sayan bir "tüp" çizer. **One-class SVM** ise tek bir sınıfın verisini çevreleyen bir sınır öğrenir ve dışında kalan noktaları anomali olarak işaretler ([Doğrusal anomali yöntemleri](#anomali-dogrusal)).

**Kısaca:** ölçekle, $C$ ve $\gamma$'yı cross-validation ile birlikte seç, olasılık gerekiyorsa kalibre et; çok büyük veride doğrusal SVM'e geç.

## Python

```python
from sklearn.svm import SVC, LinearSVC, SVR, OneClassSVM
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import GridSearchCV

pipe = make_pipeline(StandardScaler(), SVC(kernel="rbf"))
grid = GridSearchCV(pipe, {
    "svc__C": [0.1, 1, 10, 100],
    "svc__gamma": [0.01, 0.1, 1, 10],
}, cv=5).fit(X_train, y_train)

best = grid.best_estimator_
svc = best.named_steps["svc"]
svc.support_vectors_.shape        # kaç destek vektörü var
best.decision_function(X_test)    # f(x): sınırdan işaretli uzaklık (olasılık değil)

# Doğrusal SVM: büyük veri ve metin için hızlı; katsayılar yorumlanabilir
lin = make_pipeline(StandardScaler(), LinearSVC(C=1.0)).fit(X_train, y_train)

# Olasılık gerekiyorsa kalibrasyon
from sklearn.calibration import CalibratedClassifierCV
cal = CalibratedClassifierCV(lin, method="sigmoid", cv=5).fit(X_train, y_train)
```

## Sık yapılan hatalar

- **Ölçeklemeden SVM kullanmak.** Mesafeye dayalı her yöntemde olduğu gibi, büyük birimli özellik kararı tek başına belirler.
- **C ve γ'yı ayrı ayrı ayarlamak.** İkisi birbirini etkiler; birlikte bir ızgarada aranmalıdır.
- **decision_function çıktısını olasılık gibi okumak.** $f(x) = 2$, "%200 emin" ya da "%88 emin" demek değildir; olasılık için kalibrasyon gerekir.
- **Çok büyük veriye kernel SVM uygulamak.** Yüz binlerce satırda eğitim saatler sürebilir; doğrusal SVM, gradient boosting ya da veri örnekleme düşün.
- **Dengesiz sınıfları gözden kaçırmak.** Nadir sınıfın ihlalleri toplam cezada az yer tuttuğu için sınır çoğunluk sınıfı lehine kayar. `class_weight="balanced"` ile nadir sınıfın ihlallerini daha pahalı yap ([Dengesiz veri](#dengesiz-veri)).

## Kendini test et

<details><summary><b>1. Bir SVM'de w = (3; 4) çıktı. Yolun genişliği nedir?</b></summary>

$\lVert w \rVert = \sqrt{9 + 16} = 5$; marj $2/5 = $ **0,4**.
</details>

<details><summary><b>2. Etiketi −1 olan bir nokta için f(x) = 0,3. Hinge loss kaçtır ve nokta nerededir?</b></summary>

$\max(0,\ 1 - (-1)(0{,}3)) = $ **1,3**. Kayıp 1'den büyük olduğu için nokta sınırın **yanlış tarafında**.
</details>

<details><summary><b>3. x = (2; 0) ve z = (1; 1) için derecesi 2 olan polinom kernel ve γ = 1 ile RBF kernel değerleri nedir?</b></summary>

$x \cdot z = 2$, polinom $(2 + 1)^2 = $ **9**. $\lVert x - z \rVert^2 = 1 + 1 = 2$, RBF $e^{-2} = $ **0,135**.
</details>

<details><summary><b>4. Eğitim doğruluğu %100, test doğruluğu %71 olan bir RBF SVM'de destek vektörü sayısı eğitim noktalarının neredeyse tamamı. Hangi ayarı değiştirirsin?</b></summary>

Bu ezberleme; büyük ihtimalle $\gamma$ çok büyük (her nokta yalnızca kendi çevresini etkiliyor ve neredeyse her nokta destek vektörü oluyor). **γ'yı küçült**, gerekirse $C$'yi de düşür; ikisini cross-validation ile birlikte ara.
</details>

<details><summary><b>5. Doğrusal ayrılabilir bir veride yolun dışında kalan bir noktayı silersen sınır değişir mi?</b></summary>

**Hayır.** Sınırı yalnızca destek vektörleri belirler; yolun dışındaki noktaların $\alpha$ katsayısı sıfırdır ve karara katkı yapmazlar.
</details>

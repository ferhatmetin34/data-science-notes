## Bu konu neden var?

Bir görüntü sınıflandırıcı bir röntgene "zatürre" dediğinde ya da bir fotoğrafa "kedi" dediğinde, tahminin doğru olması tek başına yetmez; modelin bu kararı görüntünün **hangi bölgesine bakarak** verdiğini de bilmek isteriz. **Grad-CAM (Gradient-weighted Class Activation Mapping)**, bir [CNN](#cnn)'in belirli bir sınıf için verdiği skoru görüntünün üzerine bir ısı haritası olarak geri yansıtan bir açıklama yöntemidir. Haritanın sıcak (kırmızı) bölgeleri, o sınıfın skorunu en çok artıran bölgelerdir.

Bunun pratikte üç kullanımı vardır. Birincisi **hata ayıklama**: model doğru sınıfı buluyor ama yanlış yere bakıyorsa, veri setinde bir kısayol (shortcut) vardır. Yayımlanmış bir çalışmada röntgenlerden zatürre tahmin eden bir modelin kısmen hastanelerin filme bastığı işaretlerden ve cihaz farklarından yararlandığı, bu yüzden başka hastanelerin verisinde başarısının düştüğü gösterilmiştir (Zech ve ark., 2018). İkincisi **güven**: bir uzman, modelin baktığı yerin anlamlı olup olmadığını kendi bilgisiyle karşılaştırabilir. Üçüncüsü **zayıf denetimli konumlama (weakly supervised localization)**: sadece "görüntüde ne var" etiketiyle eğitilmiş bir modelden, nesnenin nerede olduğuna dair kaba bir kutu çıkarmak.

[Yorumlanabilirlik](#yorumlanabilirlik) ve [SHAP ve LIME](#shap-lime) sayfaları tablo verisi için açıklama yöntemlerini anlatır. Grad-CAM ise CNN'in kendi iç yapısını, yani son konvolüsyon katmanının uzamsal haritalarını kullanır; bu yüzden hızlıdır (tek bir ileri ve geri geçiş yeter) ve modele özeldir.

Bu sayfa boyunca kurgusal bir örnek kullanacağız: 16×16 piksellik gürültülü görüntülerde rastgele bir yere yerleştirilmiş üç şekilden biri var: kare **halka**, **artı** ya da **çarpı**. Model şekli tanımayı öğreniyor; biz de Grad-CAM'in şeklin yerini bulup bulmadığını, ne zaman yanıldığını ve bir kısayolu yakalayıp yakalayamadığını sınayacağız.

## Önce sezgi: son conv katmanı neyi biliyor?

Bir CNN'in konvolüsyon katmanları görüntüyü bir dizi **aktivasyon haritasına (feature map)** çevirir. Her filtre görüntünün üzerinde gezer ve aradığı deseni (bir kenar, bir köşe, bir doku, daha derinde bir göz ya da tekerlek) gördüğü yerde yüksek değer üretir. Böylece filtre başına bir harita oluşur ve bu haritalar **konum bilgisini korur**: haritanın sol üstü görüntünün sol üstüne karşılık gelir.

Son katmanlara gelindiğinde iki şey olur. Haritalar küçülür (örneğin 224×224'lük bir görüntü için 7×7) ama her hücre görüntünün geniş bir bölgesini "görür". Filtreler de anlamlı parçalara duyarlı hale gelir. Ardından gelen tam bağlantılı katmanlar bu haritaları sınıf skorlarına çevirir ve konum bilgisi orada kaybolur.

Grad-CAM'in fikri şudur: son conv katmanının haritaları "nerede ne var" bilgisini taşır; sınıf skorunun bu haritalara olan duyarlılığı ise "hangi filtre bu sınıf için önemli" bilgisini taşır. İkisini birleştirince "bu sınıf için önemli olan şey nerede" sorusunun cevabı çıkar.

**Kısaca:** son conv katmanı hem konumu hem anlamı bilen son yerdir. Grad-CAM, filtre haritalarını sınıf için önemlerine göre ağırlıklandırıp toplar.

## CAM: Grad-CAM'in atası

Grad-CAM'den önce Zhou ve arkadaşları (2016) **CAM (Class Activation Mapping)** yöntemini önerdi. CAM özel bir mimari ister: son conv katmanından sonra **global average pooling (GAP)** gelir, yani her filtre haritası tek bir sayıya, ortalamasına indirgenir; ardından tek bir doğrusal katman sınıf skorunu üretir:

$$y^c = \sum_k w_k^c \cdot \frac{1}{Z}\sum_{i,j} A^k_{ij}$$

Toplamların sırası değiştirilince skor, her konumun katkısının toplamı olarak yazılabilir:

$$y^c = \frac{1}{Z}\sum_{i,j} \underbrace{\sum_k w_k^c A^k_{ij}}_{M^c_{ij}}, \qquad M^c_{ij} = \sum_k w_k^c A^k_{ij}$$

**Terimler:**
- $y^c$: $c$ sınıfının skoru (softmax'tan önceki değer, yani logit).
- $A^k_{ij}$: son conv katmanındaki $k$. filtrenin haritasında $(i, j)$ konumundaki aktivasyon.
- $Z$: haritadaki hücre sayısı (genişlik × yükseklik); GAP bunlarla ortalama alır.
- $w_k^c$: doğrusal katmanda $k$. filtrenin $c$ sınıfına giden ağırlığı. Pozitifse bu filtrenin yanması $c$ sınıfının lehinedir.
- $M^c_{ij}$: CAM haritası; $(i,j)$ konumunun $c$ sınıfının skoruna katkısı.

Yani GAP'li bir modelde sınıf skoru, harita hücrelerinin katkılarının ortalamasıdır ve $M^c$ bu katkıları doğrudan gösterir. Sorun, CAM'in sadece bu mimaride çalışmasıdır: GAP yerine düzleştirme (flatten) ve birkaç tam bağlantılı katman kullanan bir modelde $w_k^c$ diye tek bir ağırlık yoktur.

## Grad-CAM: ağırlıkları gradyandan almak

Selvaraju ve arkadaşları (2017), CAM'deki $w_k^c$ yerine gradyandan hesaplanan bir önem ağırlığı koydu. Böylece yöntem herhangi bir CNN'e uygulanabilir hale geldi:

$$\alpha_k^c = \frac{1}{Z}\sum_{i,j} \frac{\partial y^c}{\partial A^k_{ij}}$$

$$L^c_{\text{Grad-CAM}} = \text{ReLU}\Big(\sum_k \alpha_k^c A^k\Big)$$

**Terimler:**
- $\dfrac{\partial y^c}{\partial A^k_{ij}}$: $(i,j)$ konumundaki aktivasyon biraz artarsa $c$ sınıfının skorunun ne kadar değişeceği. Geri yayılım (backpropagation) ile tek geçişte hesaplanır.
- $\alpha_k^c$: $k$. filtrenin $c$ sınıfı için **önem ağırlığı**; gradyanların harita üzerindeki ortalaması. Pozitifse bu filtrenin genel olarak yanması skoru artırır, negatifse azaltır.
- $\sum_k \alpha_k^c A^k$: filtre haritalarının önemleriyle ağırlıklı toplamı; son conv katmanıyla aynı boyutta (örneğin 7×7) bir harita.
- $\text{ReLU}(x) = \max(0, x)$: negatif değerleri sıfırlar. Grad-CAM sadece sınıfın **lehine** olan bölgeleri göstermek ister; negatif bölgeler büyük olasılıkla başka sınıflara ait nesnelerdir.
- $L^c_{\text{Grad-CAM}}$: sonuç haritası. Kaba çözünürlüklüdür; görüntünün boyutuna büyütülür (bilinear interpolation) ve görüntünün üzerine yarı saydam bindirilir.

Neden son conv katmanı? Daha önceki katmanlar daha ince çözünürlüklüdür ama filtreleri kenar ve doku gibi sınıfa özgü olmayan desenlere bakar; harita sınıflar arasında ayrım yapmaz. Son katman sınıfa özgüdür ama kabadır. Grad-CAM bu dengede son katmanı seçer. Katman seçimi bir hiperparametredir ve sonucu değiştirir.

### GAP'li modelde Grad-CAM ile CAM aynıdır

GAP'li bir modelde $y^c = \sum_k w_k^c \frac{1}{Z}\sum_{i,j} A^k_{ij}$ olduğu için her hücrenin gradyanı aynıdır: $\partial y^c / \partial A^k_{ij} = w_k^c / Z$. Ortalaması da $\alpha_k^c = w_k^c / Z$ olur. Yerine koyunca:

$$\sum_k \alpha_k^c A^k = \frac{1}{Z}\sum_k w_k^c A^k = \frac{1}{Z} M^c$$

Yani Grad-CAM, CAM'in sabit bir sayıya bölünmüş halidir; harita görselleştirilirken zaten 0–1 aralığına ölçeklendiği için ikisi aynı görünür. Aşağıdaki deneyde 16×16'lık bir haritada ($Z = 256$) oran tam olarak $1/256 = 0{,}0039$ çıkar ve iki harita arasındaki en büyük göreli fark $8 \times 10^{-15}$'tir, yani sayısal yuvarlama düzeyindedir.

**Kısaca:** Grad-CAM, CAM'in sınıf ağırlıklarını gradyan ortalamasıyla değiştirerek her CNN'e genelleştirir; GAP'li modelde ikisi aynı haritayı verir.

## Elle bir örnek

Son conv katmanında üç filtre ve 3×3 haritalar olsun. Birinci filtre ortadaki şekle, ikinci filtre sol üst köşedeki bir işarete, üçüncü filtre arka plana her yerde eşit tepki versin:

| Hücre | $A^1$ (şekil) | $A^2$ (köşe) | $A^3$ (arka plan) |
|---|---|---|---|
| Üst satır | 0 1 0 | 2 0 0 | 1 1 1 |
| Orta satır | 1 2 1 | 0 0 0 | 1 1 1 |
| Alt satır | 0 1 0 | 0 0 0 | 1 1 1 |

**Adım 1: Gradyanlar.** Geri yayılım her filtre için 3×3'lük bir gradyan haritası verir. Birinci filtrenin gradyanları konuma göre değişsin, diğer ikisininki sabit olsun:

| Filtre | $\partial y^c / \partial A^k$ (satır satır) | Ortalama $= \alpha_k$ |
|---|---|---|
| 1 (şekil) | 0,2 0,6 0,4 / 0,6 0,8 0,6 / 0,2 0,4 0,7 | $4{,}5 / 9 = 0{,}5$ |
| 2 (köşe) | her hücrede 0,1 | 0,1 |
| 3 (arka plan) | her hücrede −0,2 | −0,2 |

Burada $\alpha_3$'ün negatif olması, arka plan filtresi ne kadar yanarsa sınıf skorunun o kadar düştüğü anlamına gelir.

**Adım 2: Ağırlıklı toplam** $0{,}5\,A^1 + 0{,}1\,A^2 - 0{,}2\,A^3$, hücre hücre:

| Hücre | $0{,}5 A^1$ | $0{,}1 A^2$ | $-0{,}2 A^3$ | Toplam | ReLU |
|---|---|---|---|---|---|
| Sol üst | 0 | 0,2 | −0,2 | 0,0 | 0,0 |
| Üst orta | 0,5 | 0 | −0,2 | 0,3 | 0,3 |
| Sağ üst | 0 | 0 | −0,2 | −0,2 | 0 |
| Orta sol | 0,5 | 0 | −0,2 | 0,3 | 0,3 |
| **Merkez** | **1,0** | 0 | −0,2 | **0,8** | **0,8** |
| Orta sağ | 0,5 | 0 | −0,2 | 0,3 | 0,3 |
| Sol alt | 0 | 0 | −0,2 | −0,2 | 0 |
| Alt orta | 0,5 | 0 | −0,2 | 0,3 | 0,3 |
| Sağ alt | 0 | 0 | −0,2 | −0,2 | 0 |

**Adım 3: Okuma.** Sonuç haritası bir artı şeklindedir ve en sıcak hücre merkezdir (0,8). Köşe işareti küçük ve pozitif bir ağırlık aldığı için sol üstte sadece arka planın negatif katkısını sıfırlayabildi (0,0); işaretin ağırlığı 0,1 yerine 0,5 olsaydı sol üst hücre 0,8 olurdu ve harita bize "model köşeye de bakıyor" derdi. Köşelerdeki −0,2 değerleri ReLU ile silindi.

Bu örnek iki şeyi gösterir. Birincisi, harita **filtre düzeyinde** ağırlıklandırılır: birinci filtrenin gradyanı merkezde 0,8 iken köşede 0,2 idi, ama Grad-CAM bu farkı ortalamayla siler ve bütün haritaya aynı $\alpha_1 = 0{,}5$'i uygular. Grad-CAM++ gibi varyantlar bu kaybı azaltmaya çalışır. İkincisi, harita "model neye bakıyor" sorusuna göreli bir cevap verir: 0,8 ile 0,3 arasındaki fark anlamlıdır, mutlak değer değildir.

## Deney: harita gerçekten şeklin üstünde mi?

Kurgusal veride 3.000 görüntüyle iki küçük CNN eğitildi. İkisinde de 12 filtreli 5×5'lik tek bir conv katmanı var; fark sınıflandırma başında:

- **GAP modeli:** conv → ReLU → global average pooling → doğrusal katman. CAM'in istediği mimari.
- **Konumu koruyan model:** conv → ReLU → 2×2 ortalama havuzlama → düzleştirme → doğrusal katman. Doğrusal katman her konum için ayrı ağırlık öğrenebilir.

Haritanın şekli bulup bulmadığını **pointing game** ile ölçtük: haritanın en sıcak pikseli şeklin çevresindeki 7×7'lik kutuya düşüyorsa isabet sayılır. Rastgele bir nokta seçilseydi isabet oranı yaklaşık $49/256 \approx \%19$ olurdu.

| Model | Test doğruluğu | Pointing game isabeti |
|---|---|---|
| GAP | 0,897 | 0,108 |
| Konumu koruyan | 0,985 | 0,991 |

![Üç sınıftan birer test görüntüsü, konumu koruyan modelin Grad-CAM haritası ve GAP modelinin haritası](gorseller/gcam_ornek_tr.png)

Konumu koruyan modelde harita neredeyse her görüntüde şeklin üstündedir (yüzde 99). GAP modelinde ise harita dağınıktır ve isabet oranı rastgele bir noktanın bile altında kalır. Bunun nedeni Grad-CAM'de değil, modeldedir. Tek ve küçük bir conv katmanından sonra GAP, bütün konumların ortalamasını alır; modelin "artı" kararı büyük olasılıkla şekli tanımaktan çok, görüntünün geneline yayılmış zayıf ipuçlarından gelir (örneğin halka ve çarpı filtrelerinin hiçbir yerde güçlü yanmaması). Grad-CAM bu dağınık dayanağı dürüstçe gösterir. Modelin doğruluğunun da daha düşük (0,897) olması bununla tutarlıdır.

Buradan çıkan ders: **Grad-CAM nesnenin nerede olduğunu değil, modelin kararını neye dayandırdığını gösterir.** Zayıf ya da kısayol öğrenmiş bir modelin haritası nesnenin üstünde olmayabilir; bu, yöntemin hatası değil, modelin bir sorunu olduğuna dair bir işarettir.

## Harita modele sadık mı? Sanity check

Bir açıklama yöntemi modelin öğrendiği şeyi yansıtmalıdır; model değişince harita da değişmelidir. Adebayo ve arkadaşları (2018) bunu **sanity check** olarak önerdi: modelin ağırlıklarını rastgeleleştir ve haritaya bak. Harita aynı kalıyorsa yöntem modeli değil, görüntünün kendisini (kenarları, parlak bölgeleri) gösteriyordur. Bu testte bazı yöntemler (örneğin guided backpropagation) başarısız olmuş, Grad-CAM ise geçmiştir.

Deneyde konumu koruyan modelin conv katmanını rastgele ağırlıklarla değiştirip haritaları eğitilmiş modelinkilerle Spearman sıra korelasyonuyla karşılaştırdık. Referans olarak, aynı modelde görüntüye hafif gürültü eklenince haritanın ne kadar değiştiğine de baktık:

| Karşılaştırma | Ortanca sıra korelasyonu |
|---|---|
| Aynı model, görüntüye hafif gürültü | 0,973 |
| Conv katmanı rastgele | 0,024 |

Gürültüye karşı harita kararlıdır (0,97), ağırlıklar rastgeleleşince ise ilişkisi tamamen kaybolur (0,02). Yani harita modelin öğrendiğine bağlıdır.

## Kısayol testi: Grad-CAM her şeyi yakalar mı?

Şimdi veriye bir kısayol koyalım. Eğitim verisinde artı işaretli görüntülerin %95'inin, diğer sınıfların ise sadece %5'inin sol üst köşesine parlak bir işaret eklendi. Model şekli öğrenmek yerine işarete bakarak da "artı" diyebilir. Aynı mimariyle iki model karşılaştırıldı: biri temiz veriyle, biri işaretli veriyle eğitildi. Sonra iki test yapıldı: eğitimdekiyle aynı dağılımdan bir test ve işaretin yer değiştirdiği bir test (halkalarda işaret var, artılarda yok).

| Model | Aynı dağılımda doğruluk | İşaret yer değiştirince doğruluk | Grad-CAM'in köşedeki payı (ortanca) |
|---|---|---|---|
| Temiz veriyle eğitilen | 0,987 | 0,980 | 0,073 |
| İşaretli veriyle eğitilen | 0,987 | 0,884 | 0,043 |

![Üstte sanity check: eğitilmiş model ile conv katmanı rastgele modelin haritaları. Altta kısayol testi: işaretli bir artı, haritası ve iki modelin doğrulukları](gorseller/gcam_test_tr.png)

Tablo iki farklı şey söyler. Doğruluk açısından kısayol nettir: işaretli veriyle eğitilen model işaret yer değiştirince 10 puan kaybeder, temiz model neredeyse hiç kaybetmez. Ama Grad-CAM haritalarına ortalama olarak bakınca bu görünmez: köşenin haritadaki payı işaretli modelde temiz modelden bile düşüktür. Bazı tek tek görüntülerde (şekildeki örnek gibi) köşe yanar, ama bu düzenli bir sinyal değildir.

Olası bir neden şudur: model işaret varken şekle de bakmaya devam eder ve işaret skora sadece ek bir itiş verir; Grad-CAM ise filtre haritalarını **ortalama gradyanla** ağırlıklandırdığı için birkaç piksellik küçük ama etkili bir bölgeyi, büyük bir şeklin yanında küçük gösterebilir. Bu yüzden haritanın "köşeye bakmıyor" demesi, modelin köşeyi kullanmadığını kanıtlamaz.

**Kısaca:** Grad-CAM bir kısayolu bazen gösterir, ama göstermemesi kısayol olmadığı anlamına gelmez. Kısayol şüphesini asıl doğrulayan, şüpheli özelliği değiştirip tahminin değişip değişmediğine bakan **karşı-olgusal (counterfactual) testtir**.

## Varyantlar

| Yöntem | Fikir | Ne zaman tercih edilir? |
|---|---|---|
| **CAM** (Zhou ve ark., 2016) | Sınıf ağırlıklarıyla filtre haritalarını topla | Model zaten GAP + doğrusal katmanla bitiyorsa |
| **Grad-CAM** (Selvaraju ve ark., 2017) | Ağırlık = gradyanın uzamsal ortalaması | Varsayılan seçim; her CNN'de çalışır |
| **Guided Grad-CAM** | Grad-CAM'i piksel düzeyindeki guided backpropagation ile çarp | İnce ayrıntı (doku, kenar) görmek istenince; ama guided backprop sanity check'ten geçemediği için dikkatli |
| **Grad-CAM++** (Chattopadhay ve ark., 2018) | Gradyanları pozitif bölgelere göre ağırlıklı ortala | Görüntüde aynı sınıftan birden fazla nesne varsa; daha bütün nesne kaplaması |
| **Score-CAM** (Wang ve ark., 2020) | Gradyan kullanma; her filtre haritasıyla görüntüyü maskele ve skordaki değişimi ağırlık yap | Gradyanlar gürültülü ya da doymuş (saturated) ise; daha yavaş |
| **Layer-CAM, Eigen-CAM** | Konum başına gradyan ağırlığı / haritaların ilk temel bileşeni | Daha ince çözünürlük ya da sınıftan bağımsız hızlı bir harita |

Vision transformer modellerinde conv haritası yoktur; benzer fikir token haritalarına uygulanır ya da attention rollout gibi yöntemler kullanılır.

## Bir haritayı nasıl yorumlamalı?

Bir Grad-CAM haritasını okurken şu soruları sırayla sormak işe yarar:

1. **Hangi sınıfın haritası?** Harita her zaman bir sınıfa göredir. Genelde tahmin edilen sınıfa bakılır, ama yanlış sınıflandırılan bir örnekte hem tahmin edilen hem gerçek sınıfın haritasına bakmak, modelin neyi neyle karıştırdığını gösterir.
2. **Sıcak bölge nesnenin üstünde mi?** Üstündeyse iyi bir işarettir ama kanıt değildir. Arka planda, kenarda, bir yazıda ya da işarette ise bir kısayol şüphesi vardır.
3. **Harita ne kadar yaygın?** Bütün görüntüye yayılmış bir harita, modelin belirgin bir bölgeye dayanmadığını ya da hedef katmanın yanlış seçildiğini gösterebilir.
4. **Tek örnek mi, örüntü mü?** Bir iki görüntüye bakıp karar verilmez. Farklı sınıflardan, doğru ve yanlış tahminlerden onlarca örneğe bakılır; şüpheli bir örüntü görülünce sayısal olarak (örneğin haritanın belirli bir bölgedeki payıyla) ölçülür.
5. **Doğrulandı mı?** Şüpheli bölge silinince, bulanıklaştırılınca ya da başka bir görüntüye taşınınca tahmin değişiyor mu? Değişiyorsa model o bölgeyi gerçekten kullanıyordur.

Renk ölçeği her harita için ayrı ayrı 0–1'e ölçeklendiği için iki görüntünün haritasındaki "kırmızılığı" karşılaştırmak anlamlı değildir; harita sadece aynı görüntü içinde hangi bölgenin daha önemli olduğunu söyler.

## Fayda, zarar ve kullanım alanları

**Faydaları:**
- Hızlıdır: bir ileri ve bir geri geçiş yeter; LIME veya occlusion gibi yüzlerce kez modeli çalıştıran yöntemlerden çok daha ucuzdur.
- Mimariyi değiştirmeyi gerektirmez; eğitilmiş herhangi bir CNN'e uygulanır (sınıflandırma, altyazı üretme, görsel soru cevaplama).
- Sınıfa özgüdür: aynı görüntüde "kedi" ve "köpek" için farklı bölgeleri gösterir.
- Sanity check'ten geçer; harita modelin öğrendiğine bağlıdır.

**Zararları ve riskleri:**
- Çözünürlüğü kabadır (son katman genelde 7×7 ya da 14×14); küçük nesneler ve ince ayrıntılar kaybolur.
- Sadece pozitif katkıyı gösterir; skoru düşüren bölgeler ReLU ile silinir.
- Gradyan ortalaması küçük ama etkili bölgeleri küçük gösterebilir; deneydeki kısayol örneğinde olduğu gibi bir kısayolu kaçırabilir.
- Nedensel değildir: "model buraya baktı" demek, "bu bölge olmasa karar değişirdi" demek değildir.
- İkna edici görünür; insanlar güzel bir ısı haritasını modele fazla güvenmek için kullanabilir.

**Kullanım alanları:**
- Tıbbi görüntülemede modelin lezyona mı yoksa cihaz yazısına, cetvele, işarete mi baktığını kontrol etmek.
- Kalite kontrolde (üretim hattındaki kusur tespiti) modelin kusurun kendisine baktığını doğrulamak ve kusurun yerini kabaca işaretlemek.
- Otonom sürüş ve uydu görüntülerinde modelin dayandığı bölgeleri incelemek.
- Veri seti denetimi: etiket sızıntısı, filigran, arka plan önyargısı (örneğin "kurt" sınıfının hep karlı arka planla gelmesi) gibi sorunları bulmak.
- Zayıf denetimli konumlama: haritayı eşikleyip nesne için kaba bir kutu çıkarmak.

## Sık görülen sorunlar ve nasıl çözülür?

| Sorun | Belirti | Nasıl çözülür? |
|---|---|---|
| Harita çok kaba, küçük nesne görünmüyor | Bütün nesneyi kaplayan bulanık bir leke | Daha önceki bir katmanı dene ya da Layer-CAM kullan; çok ölçekli (farklı katmanların ortalaması) harita üret; ayrıntı için Guided Grad-CAM'e bak ama sanity check sonucunu unutma |
| Harita boş ya da her yerde aynı | ReLU sonrası sıfır, ya da düz bir renk | Doğru sınıfa ve doğru katmana baktığını kontrol et; softmax sonrası olasılık yerine logit kullan (softmax doyunca gradyan sıfıra yaklaşır) |
| Aynı sınıftan birden çok nesne var, sadece biri yanıyor | Harita tek nesneye odaklı | Grad-CAM++ ya da Score-CAM dene |
| Harita nesnenin üstünde değil | Arka plan, yazı, kenar yanıyor | Önce modeli şüphelen: karşı-olgusal test yap (bölgeyi sil, taşı), veri setindeki kısayolu temizle, veri artırma ile işareti rastgele hale getir |
| Harita nesnenin üstünde ama model yine de dışarıda başarısız | Haritalar iyi görünüyor, başka hastanede/fabrikada doğruluk düşüyor | Grad-CAM'e güvenme; dış veriyle test et, şüpheli özellikler için karşı-olgusal test yap (deneydeki kısayol bunu gösteriyor) |
| Haritalar insanlara fazla ikna edici geliyor | Harita "açıklama" olarak raporlanıyor | Sadece birkaç örnek gösterme; sayısal ölçüler ekle (pointing game, silme testi, sanity check) |

**Silme testi (deletion):** haritanın en sıcak piksellerini sırayla silip sınıf olasılığının ne kadar hızlı düştüğüne bakılır (Petsiuk ve ark., 2018). Harita modele sadıksa olasılık rastgele bir sırayla silmekten daha hızlı düşmelidir. Bu test de dikkat ister: silinen piksellerin yerine ne konduğu (sıfır, ortalama, bulanık hali) sonucu değiştirir; silinmiş görüntü modelin eğitimde hiç görmediği bir dağılımdan gelir.

## Simülasyon

<!-- sim -->

Kaydırıcılarla üç filtrenin önem ağırlığını değiştir. Arka plan filtresinin ağırlığını pozitife çekince haritanın her yere yayıldığını, köşe filtresinin ağırlığını büyütünce haritanın köşeye kaydığını gör. Bütün ağırlıkları negatif yap: harita tamamen boşalır.

## Python ile

Kod, numpy ile yazılmış küçük bir CNN'i (5×5 conv, 12 filtre) iki farklı başlıkla eğitir, Grad-CAM'i gradyanları elle hesaplayarak uygular ve dört şeyi sınar: GAP'li modelde Grad-CAM ile CAM'in orantılı olması, iki modelin pointing game isabeti, kısayol testi ve sanity check. Gerçek projelerde PyTorch için `pytorch-grad-cam` kütüphanesi ya da Captum'daki `LayerGradCam` kullanılır; aynı formülü uygular.

```python
import numpy as np, pandas as pd
from scipy.stats import spearmanr
pd.set_option("display.width", 130)
rng = np.random.default_rng(0)
H = 16; P = 5; K = 12                      # görüntü boyu, filtre boyu, filtre sayısı

# 1) Kurgusal 16x16 görüntüler: kare halka, artı ya da çarpı; şeklin yeri her görüntüde rastgele
ARTI = np.zeros((5, 5)); ARTI[2, :] = ARTI[:, 2] = 1
HALKA = np.ones((5, 5)); HALKA[1:4, 1:4] = 0
CARPI = np.eye(5) + np.fliplr(np.eye(5)); CARPI[2, 2] = 1
SEKIL = [HALKA, ARTI, CARPI]; C = 3                       # sınıf 0 = halka, 1 = artı, 2 = çarpı
def goruntu_uret(n, rng, isaret_olasiligi=(0.0, 0.0)):
    X = rng.normal(0, 0.3, (n, H, H)); y = rng.integers(0, C, n); kutu = np.zeros((n, 2), int)
    for i in range(n):
        r, c = rng.integers(3, H - 5, 2); X[i, r:r + 5, c:c + 5] += SEKIL[y[i]]; kutu[i] = r, c
        if rng.random() < isaret_olasiligi[min(y[i], 1)]: X[i, 0:2, 0:2] += 1.5     # sol üst köşede parlak bir işaret
    return X, y, kutu

def yamalar(X):                             # im2col: her pikselin çevresindeki 5x5 yama
    Xp = np.pad(X, ((0, 0), (2, 2), (2, 2)))
    return np.stack([Xp[:, i:i + H, j:j + H] for i in range(P) for j in range(P)], -1).reshape(len(X), H * H, P * P)

class CNN:
    """conv 5x5 (K filtre) -> ReLU -> [GAP | 2x2 ortalama havuzlama + düzleştirme] -> doğrusal katman (3 sınıf)"""
    def __init__(self, bas, rng):
        self.bas = bas; self.Wc = rng.normal(0, 0.3, (P * P, K)); self.bc = np.zeros(K)
        d = K if bas == "gap" else (H // 2) ** 2 * K
        self.Wd = rng.normal(0, 0.1, (d, C)); self.bd = np.zeros(C)
    def ileri(self, X):
        self.pt = yamalar(X); self.Z = self.pt @ self.Wc + self.bc; self.A = np.maximum(self.Z, 0)   # (N, 256, K)
        if self.bas == "gap": self.g = self.A.mean(1)
        else: self.g = self.A.reshape(-1, H // 2, 2, H // 2, 2, K).mean((2, 4)).reshape(len(X), -1)
        return self.g @ self.Wd + self.bd
    def dA(self, dlog):                     # logit gradyanını öznitelik haritasına geri taşı: d(logit)/dA
        dg = dlog @ self.Wd.T
        if self.bas == "gap": return np.repeat(dg[:, None, :] / (H * H), H * H, 1)
        d = dg.reshape(-1, H // 2, 1, H // 2, 1, K) / 4
        return np.broadcast_to(d, (len(dg), H // 2, 2, H // 2, 2, K)).reshape(len(dg), H * H, K)
    def egit(self, X, y, epok=30, lr=0.3, rng=rng):
        for _ in range(epok):
            for b in np.array_split(rng.permutation(len(X)), len(X) // 64):
                lo = self.ileri(X[b]); p = np.exp(lo - lo.max(1, keepdims=True)); p /= p.sum(1, keepdims=True)
                dlog = p.copy(); dlog[np.arange(len(b)), y[b]] -= 1; dlog /= len(b)
                dZ = self.dA(dlog) * (self.Z > 0)
                self.Wd -= lr * self.g.T @ dlog; self.bd -= lr * dlog.sum(0)
                self.Wc -= lr * self.pt.reshape(-1, P * P).T @ dZ.reshape(-1, K); self.bc -= lr * dZ.sum((0, 1))
        return self
    def olasilik(self, X):
        lo = self.ileri(X); p = np.exp(lo - lo.max(1, keepdims=True)); return p / p.sum(1, keepdims=True)

def grad_cam(m, X, c):
    m.ileri(X); dlog = np.zeros((len(X), C)); dlog[:, c] = 1
    G = m.dA(dlog)                                   # d y^c / d A^k_ij
    alfa = G.mean(1)                                 # (N, K): her filtrenin önemi = gradyanların uzamsal ortalaması
    harita = np.maximum((alfa[:, None, :] * m.A).sum(-1), 0)
    return harita.reshape(-1, H, H), alfa

Xtr, ytr, _ = goruntu_uret(3_000, rng); Xte, yte, kte = goruntu_uret(1_000, np.random.default_rng(1))
sonuc = []; modeller = {}
for bas in ["gap", "flatten"]:
    m = CNN(bas, np.random.default_rng(2)).egit(Xtr, ytr)
    modeller[bas] = m
    acc = (m.olasilik(Xte).argmax(1) == yte).mean()
    hc, _ = grad_cam(m, Xte, 1)
    hit = [kte[i, 0] - 1 <= np.unravel_index(hc[i].argmax(), (H, H))[0] <= kte[i, 0] + 5 and kte[i, 1] - 1 <= np.unravel_index(hc[i].argmax(), (H, H))[1] <= kte[i, 1] + 5 for i in range(len(Xte)) if yte[i] == 1]
    sonuc.append(dict(mimari=bas, test_dogrulugu=acc, isaret_oyunu=np.mean(hit)))
    if bas == "gap":
        cam = np.maximum((m.A * m.Wd[:, 1]).sum(-1), 0).reshape(-1, H, H)       # klasik CAM: sınıf ağırlıklarıyla toplam
        print("GAP modelinde Grad-CAM / CAM oranı (sabit olmalı, 1/256 = 0.0039):", np.round(np.nanmedian(hc[cam > 1e-6] / cam[cam > 1e-6]), 5),
              "| en büyük göreli fark:", f"{np.max(np.abs(hc * 256 - cam)) / cam.max():.2e}")
print(pd.DataFrame(sonuc).round(3).to_string(index=False))
fm = modeller["flatten"]                     # bundan sonraki deneyler: konumu koruyan model

# 2) Kısayol (shortcut) testi: eğitimde artıların %95'inde sol üst köşede parlak bir işaret var, diğer sınıfların %5'inde
Xb, yb, _ = goruntu_uret(3_000, np.random.default_rng(3), (0.05, 0.95))
mb = CNN("flatten", np.random.default_rng(2)).egit(Xb, yb)
Xt2, yt2, _ = goruntu_uret(1_000, np.random.default_rng(4), (0.05, 0.95))
Xt3 = Xte.copy(); Xt3[yte == 0, 0:2, 0:2] += 1.5                             # test: halkalara işaret koy, artılara koyma
for ad, mm in [("temiz veriyle eğitilen", fm), ("işaretli veriyle eğitilen", mb)]:
    hk, _ = grad_cam(mm, Xt2, 1)
    kose = hk[:, 0:3, 0:3].sum((1, 2)) / (hk.sum((1, 2)) + 1e-12)
    print(f"{ad:26s}: işaretli testte doğruluk {(mm.olasilik(Xt2).argmax(1) == yt2).mean():.3f} | "
          f"işaretin yer değiştirdiği testte {(mm.olasilik(Xt3).argmax(1) == yte).mean():.3f} | "
          f"Grad-CAM kütlesinin köşedeki payı {np.median(kose):.3f}")

# 3) Sanity check: ağırlıkları rastgeleleştirince harita değişmeli
h_once, _ = grad_cam(fm, Xte[:200], 1)
rnd = CNN("flatten", np.random.default_rng(9)); rnd.Wd = fm.Wd.copy(); rnd.bd = fm.bd.copy()   # conv katmanı rastgele
h_rnd, _ = grad_cam(rnd, Xte[:200], 1)
rho = [spearmanr(a.ravel(), b.ravel())[0] for a, b in zip(h_once, h_rnd)]
rho_ayni = [spearmanr(a.ravel(), b.ravel())[0] for a, b in zip(h_once[:100], grad_cam(fm, Xte[:100] + rng.normal(0, 0.05, Xte[:100].shape), 1)[0])]
print(f"\nSıra korelasyonu: aynı model, hafif gürültü {np.nanmedian(rho_ayni):.3f} | conv katmanı rastgele {np.nanmedian(rho):.3f}")

np.savez("/tmp/gcam.npz", X=Xte[:12], y=yte[:12], h=np.stack([grad_cam(fm, Xte[:12], c)[0] for c in range(C)]),
         hr=h_rnd[:12], ho=h_once[:12], Xr=Xte[:12], Xb=Xt2[:12], yb=yt2[:12], hb=grad_cam(mb, Xt2[:12], 1)[0], hgap=grad_cam(modeller["gap"], Xte[:12], 1)[0])
```

```text
GAP modelinde Grad-CAM / CAM oranı (sabit olmalı, 1/256 = 0.0039): 0.00391 | en büyük göreli fark: 8.04e-15
 mimari  test_dogrulugu  isaret_oyunu
    gap           0.897         0.108
flatten           0.985         0.991
temiz veriyle eğitilen    : işaretli testte doğruluk 0.987 | işaretin yer değiştirdiği testte 0.980 | Grad-CAM kütlesinin köşedeki payı 0.073
işaretli veriyle eğitilen : işaretli testte doğruluk 0.987 | işaretin yer değiştirdiği testte 0.884 | Grad-CAM kütlesinin köşedeki payı 0.043

Sıra korelasyonu: aynı model, hafif gürültü 0.973 | conv katmanı rastgele 0.024
```

Çıktının ilk satırı teoriyi doğrular: GAP'li modelde Grad-CAM, CAM'in tam olarak $1/256$'sıdır. Tablo, doğruluğu yüksek ve konumu koruyan modelin haritalarının neredeyse her zaman şeklin üstünde olduğunu, GAP modelinin haritalarının ise şekli bulmadığını gösterir. Kısayol satırlarında işaretli modelin doğruluğu işaret yer değiştirince 0,987'den 0,884'e düşer, ama haritanın köşedeki payı bunu yansıtmaz. Son satırda harita gürültüye karşı kararlıdır, ağırlıklar rastgeleleşince ise eğitilmiş modelinkiyle ilişkisi kalmaz.

## Kendini sına

<details><summary>1. Grad-CAM'deki α ağırlığı nedir ve neden negatif olabilir?</summary>

$\alpha_k^c$, sınıf skorunun $k$. filtrenin haritasına göre gradyanlarının uzamsal ortalamasıdır; o filtrenin genel olarak yanmasının sınıf skorunu ne kadar artırdığını gösterir. Filtre başka bir sınıfa ait desenlere (örneğin "kedi" sınıfı için köpek kulağına) tepki veriyorsa, yanması skoru düşürür ve α negatif olur.
</details>

<details><summary>2. Neden sonuç haritasına ReLU uygulanır?</summary>

Grad-CAM sınıfın lehine olan bölgeleri göstermek ister. Ağırlıklı toplamın negatif olduğu yerler skoru düşüren, büyük olasılıkla başka sınıflara ait bölgelerdir. ReLU olmadan bu bölgeler haritaya karışır ve yerelleştirme bozulur. Bunun bedeli, skoru düşüren bölgelerin hiç görünmemesidir.
</details>

<details><summary>3. Model GAP ve tek bir doğrusal katmanla bitiyor. Grad-CAM ile CAM arasında ne fark vardır?</summary>

Haritalar açısından fark yoktur. GAP'li modelde her hücrenin gradyanı $w_k^c / Z$'dir, ortalaması da aynıdır; Grad-CAM haritası CAM haritasının $1/Z$ katıdır ve 0–1'e ölçeklendikten sonra aynı görünür. Deneyde oran tam olarak 1/256 çıktı.
</details>

<details><summary>4. Bir röntgen modelinin Grad-CAM haritası çoğu görüntüde akciğerin üstünde. Model kısayol öğrenmemiş diyebilir misin?</summary>

Hayır. Harita bir kısayolu küçük gösterebilir; deneyde işaretli model işaret yer değiştirince 10 puan doğruluk kaybetti ama haritanın köşedeki payı temiz modelden bile düşüktü. Şüpheli özellikler (hastane işareti, cihaz yazısı) için karşı-olgusal test yapmak ve modeli başka bir hastanenin verisinde sınamak gerekir.
</details>

<details><summary>5. Grad-CAM haritası 7×7 ve küçük bir nesneyi kapsamıyor. Ne yaparsın?</summary>

Daha önceki ve daha ince çözünürlüklü bir katmanı hedef al ya da Layer-CAM gibi konum başına ağırlık kullanan bir varyant dene; farklı katmanların haritalarını birleştir. Piksel düzeyinde ayrıntı için Guided Grad-CAM kullanılabilir, ama guided backpropagation sanity check'ten geçemediği için ayrıntının modele değil görüntüye ait olabileceğini unutma.
</details>

<details><summary>6. Sanity check'te ağırlıklar rastgeleleştirildiğinde harita hiç değişmiyorsa ne anlarsın?</summary>

Yöntem modelin öğrendiği şeyi değil, görüntünün kendi yapısını (kenarlar, parlak bölgeler) gösteriyordur; bu durumda harita modeli açıklamak için kullanılamaz. Grad-CAM bu testten geçer: deneyde sıra korelasyonu 0,97'den 0,02'ye düştü.
</details>

## Kaynaklar

- Zhou, B., Khosla, A., Lapedriza, A., Oliva, A., Torralba, A. (2016). *Learning Deep Features for Discriminative Localization.* CVPR.
- Selvaraju, R. R. ve ark. (2017). *Grad-CAM: Visual Explanations from Deep Networks via Gradient-based Localization.* ICCV.
- Chattopadhay, A. ve ark. (2018). *Grad-CAM++: Generalized Gradient-Based Visual Explanations for Deep Convolutional Networks.* WACV.
- Wang, H. ve ark. (2020). *Score-CAM: Score-Weighted Visual Explanations for Convolutional Neural Networks.* CVPR Workshops.
- Adebayo, J. ve ark. (2018). *Sanity Checks for Saliency Maps.* NeurIPS.
- Petsiuk, V., Das, A., Saenko, K. (2018). *RISE: Randomized Input Sampling for Explanation of Black-box Models.* BMVC.
- Zech, J. R. ve ark. (2018). *Variable generalization performance of a deep learning model to detect pneumonia in chest radiographs.* PLOS Medicine.
- Geirhos, R. ve ark. (2020). *Shortcut learning in deep neural networks.* Nature Machine Intelligence.
- Molnar, C. *Interpretable Machine Learning*, "Pixel Attribution (Saliency Maps)" bölümü.

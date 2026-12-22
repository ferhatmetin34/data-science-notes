## Bu konu neden var?

Modeller sayılarla çalışır; ama veride "İstanbul", "Gold kart", "market", "2026-12-21 23:40" gibi değerler var. Bunları sayıya çevirmenin bir sürü yolu var ve seçtiğin yol modelin ne öğrenebileceğini belirler. Yanlış bir kodlama ya modelin olmayan bir şey öğrenmesine (şehirler arasında sıra) ya da modelin ezberlemesine (target encoding sızıntısı) yol açar.

İkinci yarı **feature engineering**: ham kolonlardan modelin işini kolaylaştıran yeni değişkenler türetmek. Bir müşterinin işlem tablosunda 300 satır var; model bunları doğrudan kullanamaz, ama "son işlemden bu yana geçen gün", "son 3 aydaki işlem sayısı", "gece işlemlerinin oranı" gibi özetleri kullanabilir. Tabular veride iyi feature'lar, model seçiminden çoğu zaman daha fazla fark yaratır.

> **Gerçek hayatta:** Kredi skorlamada lojistik regression onlarca yıldır standart; sektörde yaygın yaklaşım her değişkeni aralıklara bölüp her aralığı **WoE** (weight of evidence) değeriyle kodlamaktır. Bu, hem doğrusal olmayan ilişkileri lojistik regression'a taşır hem de modeli denetçilere ve regülatörlere açıklanabilir kılar: "26-40 yaş grubu, risk skoruna şu kadar puan ekliyor."

## Kategorik değişken türleri

| Tür | Anlamı | Örnek |
|---|---|---|
| **Nominal** | Kategoriler arasında sıra yok | Şehir, ürün tipi, işyeri kategorisi |
| **Ordinal** | Doğal bir sıra var | Eğitim seviyesi, kart tipi (Classic < Gold < Platinum), memnuniyet (1-5) |
| **Yüksek kardinaliteli** | Çok sayıda farklı değer | İşyeri ID (100.000), posta kodu, ürün kodu |

## Ordinal (label) encoding

Her kategoriye bir tam sayı: Classic = 1, Gold = 2, Platinum = 3.

- **Ordinal değişkenlerde doğru:** sıra gerçekten var, model bunu kullanabilir.
- **Nominal değişkenlerde lineer modeller için yanlış:** İstanbul = 1, Ankara = 2, İzmir = 3 yazarsan lineer model "İzmir, İstanbul'un 3 katı" ya da "Ankara, İstanbul ile İzmir'in ortası" gibi anlamsız bir şey öğrenir.
- **Ağaç modellerinde nominal değişkende bile çoğu zaman iş görür:** ağaç "şehir ≤ 1,5" gibi split'lerle kategorileri ayırabilir, ama sıralama rastgele olduğu için daha çok split gerekir.

## One-hot encoding

Her kategori için bir 0/1 kolon:

| Şehir | şehir_İstanbul | şehir_Ankara | şehir_İzmir |
|---|---|---|---|
| İstanbul | 1 | 0 | 0 |
| İzmir | 0 | 0 | 1 |
| Ankara | 0 | 1 | 0 |

- **Dummy variable trap:** Lineer regression'da intercept varken üç kolonun toplamı her satırda 1'dir; intercept kolonuyla birebir aynı bilgi (mükemmel multicollinearity). Bir kolonu düşür (`drop="first"`): düşen kategori referans olur, diğer katsayılar ona göre farkı gösterir. Regularization'lı modellerde ve ağaçlarda genelde gerekmez.
- **Canlıda yeni kategori:** train'de olmayan "Bursa" gelirse ne olacak? `handle_unknown="ignore"` ile bütün kolonlar 0 olur.
- **Yüksek kardinalite sorunu:** 100.000 işyeri ID'si 100.000 kolon demek. Çoğu çok seyrek (bir iki işlem), model her biri için ayrı katsayı öğrenmeye çalışır ve overfit eder. Çözümler: nadir kategorileri "Diğer" altında topla (`min_frequency`), ya da aşağıdaki yöntemlerden birini kullan.

## Frequency (count) encoding

Her kategoriyi, train setinde kaç kez geçtiğiyle değiştir: büyük zincir market 50.000, mahalle bakkalı 12. Tek kolon, sızıntı riski yok. Kategorinin "büyüklüğü" hedefle ilişkiliyse (yeni ve küçük işyerlerinde fraud daha sık) işe yarar; iki farklı kategori aynı sayıya sahipse birbirinden ayrılamaz.

## Target encoding

Her kategoriyi, train setinde o kategorideki **hedefin ortalamasıyla** değiştir: işyerinin fraud oranı, şehrin ortalama harcaması. Tek kolon, ve doğrudan hedefle ilgili bilgi taşıyor. Ama iki ciddi sorunu var.

### Sorun 1: küçük kategoriler gürültülü

- İşyeri A: 2 işlem, 1 fraud. Ham oran **%50**.
- İşyeri B: 1.000 işlem, 50 fraud. Ham oran **%5**.

A'nın oranı tamamen şans olabilir; 2 işlemden bir şey çıkmaz. **Smoothing**, küçük kategorileri global ortalamaya doğru çeker:

$$\text{enc}(c) = \frac{n_c \cdot \bar y_c + m \cdot \bar y_{\text{global}}}{n_c + m}$$

- $c$: kategori (ör. bir şehir); $\text{enc}(c)$: o kategoriye verilen sayı.
- $n_c$: kategorideki gözlem sayısı; $\bar y_c$: kategorideki hedef ortalaması (ör. fraud oranı).
- $\bar y_{\text{global}}$: bütün verideki hedef ortalaması; $m$: smoothing gücü (aşağıda).

$m$, "global ortalamaya kaç sanal işlem kadar güveniyorum" demek. Global fraud oranı %2 ve $m = 20$ ise:

- A: $(2 \times 0{,}5 + 20 \times 0{,}02)/(2 + 20) = 1{,}4/22 = $ **%6,4** (ham %50'den çok aşağı çekildi)
- B: $(1.000 \times 0{,}05 + 20 \times 0{,}02)/(1.000 + 20) = 50{,}4/1.020 = $ **%4,9** (neredeyse hiç değişmedi)

Bu, bir Bayesian ortalamadır: az veride prior'a (global orana), çok veride veriye güvenilir.

### Sorun 2: sızıntı

Encoding'i hesaplarken satırın **kendi etiketini** kullanıyorsun. Tek işlemli bir işyerinde o işlem fraud ise encoding %100, değilse %0: encoding, hedefin kendisi oldu. Model train setinde bu kolona çok güvenmeyi öğrenir ve testte çöker.

**Çözüm: out-of-fold encoding.** Train setini $K$ parçaya böl; her parçadaki satırların encoding'ini **diğer** $K-1$ parçadan hesapla. Böylece hiçbir satırın encoding'i kendi etiketini içermez. Test ve canlı veri için encoding bütün train setinden hesaplanır. (CatBoost bunu "ordered target statistics" ile, satırları rastgele bir sıraya koyup her satırı sadece **kendinden öncekilerle** kodlayarak yapar.)

### Simülasyon

300 işyeri. Smoothing'i 0'da ve in-sample bırak: train AUC'nin testten ne kadar iyimser olduğuna bak. Sonra smoothing'i artır ve out-of-fold'a geç.

<!-- sim -->

## WoE (weight of evidence)

İkili bir hedefte (iyi / kötü, örneğin kredi geri ödendi / ödenmedi) her kategori ya da aralık için:

$$\text{WoE} = \ln\left(\frac{\%\,\text{iyi}}{\%\,\text{kötü}}\right), \qquad \text{IV} = \sum (\%\,\text{iyi} - \%\,\text{kötü}) \cdot \text{WoE}$$

Burada "%iyi", bütün iyilerin yüzde kaçının bu grupta olduğu.

**Çözümlü örnek:** yaş aralıklarına göre kredi sonuçları.

| Yaş | İyi | Kötü | %İyi | %Kötü | WoE | IV katkısı |
|---|---|---|---|---|---|---|
| 18-25 | 100 | 20 | 16,7% | 40% | $\ln(0{,}167/0{,}40) = $ **−0,88** | 0,204 |
| 26-40 | 300 | 20 | 50% | 40% | $\ln(0{,}50/0{,}40) = $ **0,22** | 0,022 |
| 41+ | 200 | 10 | 33,3% | 20% | $\ln(0{,}333/0{,}20) = $ **0,51** | 0,068 |
| **Toplam** | 600 | 50 | | | | **IV = 0,29** |

- Negatif WoE: bu grupta kötüler, genel ortalamaya göre fazla (riskli grup). Pozitif: güvenli grup.
- WoE, lojistik regression'ın log-odds ölçeğinde: WoE ile kodlanmış bir feature'ın katsayısı 1'e yakın çıkar ve doğrudan "puan" olarak okunabilir.
- **IV** (information value) değişkenin ayırma gücünün özetidir. Kaba bir kural: < 0,02 işe yaramaz, 0,02-0,1 zayıf, 0,1-0,3 orta, > 0,3 güçlü. Buradaki 0,29 orta-güçlü.
- Aralıklar (binning), her aralıkta yeterli kötü olacak ve WoE monoton (yaşla sürekli artan ya da azalan) olacak şekilde seçilir. WoE de bir target encoding türüdür; aynı sızıntı uyarısı geçerlidir.

## Diğer yöntemler

- **Hashing trick:** kategori ismini bir hash fonksiyonuyla sabit sayıda kolondan birine (örneğin 1.024) gönder. Yeni kategoriler sorun olmaz, bellek sabittir; bedeli, bazı kategorilerin aynı kolona düşmesidir (collision). Çok büyük ölçekli reklam ve metin modellerinde yaygın.
- **Embedding:** sinir ağlarında her kategori öğrenilen yoğun bir vektöre (örneğin 16 boyut) eşlenir. Benzer işyerleri benzer vektörler alır. Bkz. [Text preprocessing ve embeddings](#metin).
- **Native kategorik destek:** LightGBM, CatBoost ve sklearn'in HistGradientBoosting'i kategorik kolonları doğrudan alabilir; kategorileri hedefe göre sıralayıp en iyi bölmeyi kendileri bulur.

## Daha fazla kodlama yöntemi: hepsi aynı küçük veriyle

Yukarıdaki yöntemler en sık kullanılanlar. Ama pratikte, özellikle kütüphanelerin (örneğin `category_encoders`) seçenek listesinde, karşına çok daha fazlası çıkar: binary, leave-one-out, M-estimate, James-Stein, sum, Helmert, polynomial... Bu bölümde hepsini aynı iki küçük veri üzerinde elle hesaplayacağız. Böylece her birinin ne yaptığını, birbirinden nasıl ayrıldığını ve ne zaman işe yaradığını yan yana görebileceksin.

**Veri 1: şehir ve churn.** On müşteri, dört şehir. Hedef: müşteri ayrıldı mı (churn = 1) ayrılmadı mı (0).

| Şehir | Müşteri sayısı $n_c$ | Churn değerleri | Ortalama $\bar y_c$ |
|---|---|---|---|
| İstanbul | 4 | 1, 0, 0, 0 | 0,25 |
| Ankara | 3 | 0, 0, 1 | 0,33 |
| İzmir | 2 | 1, 1 | 1,00 |
| Bursa | 1 | 0 | 0,00 |
| **Toplam** | 10 | 4 churn | **global ortalama 0,40** |

Bu tablonun bir sorunu hemen göze çarpıyor: İzmir ve Bursa'nın oranları %100 ve %0, ama ikisi de bir ya da iki müşteriye dayanıyor. Aşağıdaki yöntemlerin bir kısmı tam olarak bu sorunla, yani az veriye dayanan kategorilerle başa çıkmanın farklı yollarıdır.

**Veri 2: kart tipi ve harcama.** Sıralı bir değişken: Classic < Gold < Platinum. Her grubun ortalama aylık harcaması (bin TL): Classic **2**, Gold **4**, Platinum **9**. Bu veriyi, lineer regresyonda katsayıların neyi ölçeceğini belirleyen contrast kodlamaları için kullanacağız.

### Binary ve base-N encoding: one-hot'un sıkıştırılmış hali

One-hot encoding 5 şehir için 5 kolon açar; 1.000 kategori için 1.000 kolon. Binary encoding bu sayıyı ciddi biçimde azaltır. Önce her kategoriye bir sıra numarası verilir, sonra bu numara ikilik tabanda (0 ve 1'lerle) yazılır ve her basamak ayrı bir kolon olur. Veri 1'e beşinci şehir olarak Antalya'yı da ekleyelim:

| Şehir | Sıra no | İkilik | kol_1 | kol_2 | kol_3 |
|---|---|---|---|---|---|
| İstanbul | 1 | 001 | 0 | 0 | 1 |
| Ankara | 2 | 010 | 0 | 1 | 0 |
| İzmir | 3 | 011 | 0 | 1 | 1 |
| Bursa | 4 | 100 | 1 | 0 | 0 |
| Antalya | 5 | 101 | 1 | 0 | 1 |

5 kategori için one-hot'un 5 kolonu yerine 3 kolon yetiyor. Genel olarak $k$ kategori için yaklaşık $\log_2 k$ kolon gerekir: 1.000 kategori için yalnızca 10 kolon. **Base-N encoding** aynı fikrin genellemesidir; taban 2 yerine örneğin 3 seçilirse basamaklar 0, 1, 2 olur ve kolon sayısı daha da azalır ($\log_3 1000 \approx 7$). İki uç durum da öğreticidir: taban 1 seçilirse one-hot encoding'in kendisi, taban kategori sayısı kadar büyük seçilirse tek kolonlu ordinal encoding elde edilir. Binary ve base-N, bu ikisinin arasında bir yerde durur.

Bedeli şudur: basamaklar kategoriler arasında **sahte benzerlikler** yaratır. İstanbul (001) ile İzmir (011) son kolonu, Ankara (010) ile İzmir ortadaki kolonu paylaşıyor; ama bu şehirlerin bu anlamda gerçekten ortak bir yanı yok, numaralar tamamen rastgele verildi. Ağaç modelleri bu karışıklığı birkaç ek bölmeyle aşabilir; lineer modellerde ise yanıltıcı olabilir. Binary encoding, çok sayıda kategori olduğu ve one-hot'un bellek ya da hız sorununa yol açtığı durumlarda, özellikle ağaç modelleriyle kullanılır.

### Leave-one-out (LOO) target encoding

Target encoding'deki sızıntı sorununu hatırla: bir satırın encoding'ini hesaplarken o satırın kendi etiketi de ortalamaya giriyor. Leave-one-out encoding bunu en doğrudan yoldan çözmeye çalışır: her satır için, kategorinin ortalaması **o satır hariç** hesaplanır.

$$\text{enc}_i = \frac{\left(\sum_{j \in c} y_j\right) - y_i}{n_c - 1}$$

**Terimler:**
- $i$: kodladığımız satır; $c$: bu satırın kategorisi (örneğin İstanbul).
- $\sum_{j \in c} y_j$: kategorideki bütün hedef değerlerinin toplamı (İstanbul için 1).
- $y_i$: satırın kendi hedef değeri; toplamdan çıkarılıyor.
- $n_c - 1$: kendisi hariç kategorideki satır sayısı.

İstanbul için hesaplayalım. Toplam churn 1 ve kategoride 4 müşteri var. Churn etmiş müşterinin encoding'i $(1 - 1)/3 = 0$, churn etmemiş üç müşterinin her birinin encoding'i $(1 - 0)/3 = 0{,}33$. Ankara'da churn etmiş müşterinin encoding'i $(1 - 1)/2 = 0$, diğer ikisininki $(1 - 0)/2 = 0{,}5$. İzmir'in iki müşterisi de $(2 - 1)/1 = 1$ alır. Bursa'da tek müşteri olduğu için kendisi çıkarılınca hiç veri kalmaz; böyle durumlarda global ortalama (0,40) kullanılır.

Şimdi dikkatli bak: İstanbul'un içinde churn eden müşterinin encoding'i 0, churn etmeyenlerinki 0,33. Yani **aynı şehrin içinde, encoding değeri düşük olan müşteri churn etmiş**. Bir ağaç modeli bunu hemen fark eder ve "İstanbul'da encoding 0,1'den küçükse churn" gibi bir kural öğrenir. Bu kural eğitim verisinde kusursuz çalışır ama tamamen sahtedir: sızıntı kaybolmadı, sadece ters yönden geri geldi. Bu yüzden LOO encoding tek başına kullanılmaz; ya encoding'e küçük bir rastgele gürültü eklenir ya da (daha güvenli olan) yukarıda anlatılan out-of-fold encoding tercih edilir. Test ve canlı veride ise LOO'ya gerek yoktur; kategorinin bütün eğitim verisindeki ortalaması kullanılır.

### M-estimate encoding

Aslında M-estimate'i yukarıda, target encoding'in "küçük kategoriler gürültülü" sorununu çözerken zaten kullandık. Kütüphanelerde bu adla geçer:

$$\text{enc}(c) = \frac{n_c\,\bar y_c + m\,\bar y_{\text{global}}}{n_c + m}$$

**Terimler:**
- $n_c$: kategorideki satır sayısı; $\bar y_c$: kategorinin hedef ortalaması.
- $\bar y_{\text{global}}$: bütün verinin hedef ortalaması (burada 0,40). Bilgi az olduğunda başvurulan "varsayılan tahmin" (prior).
- $m$: global ortalamaya kaç "sanal gözlem" kadar ağırlık verdiğimiz. $m = 0$ ham ortalamayı, çok büyük $m$ ise her kategoriye global ortalamayı verir.

$m = 2$ ile Veri 1: İstanbul $(4 \cdot 0{,}25 + 2 \cdot 0{,}4)/(4 + 2) = 1{,}8/6 = $ **0,30**; Ankara $(1 + 0{,}8)/5 = $ **0,36**; İzmir $(2 + 0{,}8)/4 = $ **0,70**; Bursa $(0 + 0{,}8)/3 = $ **0,27**. İzmir'in %100'ü 0,70'e, Bursa'nın %0'ı 0,27'ye çekildi; çok müşterili İstanbul ise ham değerine (0,25) yakın kaldı. Bunu, her kategorinin sonucuna iki tane "ortalama müşteri" eklemek gibi düşünebilirsin: iki müşterili İzmir için bu ekleme sonucu çok değiştirir, yüz müşterili bir şehir için neredeyse hiç değiştirmez. $m$, cross-validation ile seçilen bir hiperparametredir.

### James-Stein encoding

M-estimate'te $m$'yi biz seçiyoruz ve her kategori için aynı. James-Stein encoding ise "bir kategorinin ortalamasına ne kadar güvenmeli?" sorusunu veriden cevaplar. Mantığı iki belirsizliği karşılaştırmaktır. Bir yanda kategorinin kendi ortalamasındaki **gürültü** vardır: iki müşteriden hesaplanan bir oran çok oynaktır. Öbür yanda kategoriler arasındaki **gerçek farkların büyüklüğü** vardır: şehirler gerçekten birbirinden çok farklıysa, gürültülü olsa bile kategorinin kendi ortalaması değerlidir. Kategori ortalaması, gürültüsü ne kadar büyükse global ortalamaya o kadar çok çekilir:

$$\text{enc}(c) = (1 - B_c)\,\bar y_c + B_c\,\bar y_{\text{global}}, \qquad B_c = \frac{\sigma^2 / n_c}{\sigma^2 / n_c + \tau^2}$$

**Terimler:**
- $B_c$: kategorinin global ortalamaya ne kadar çekileceği (shrinkage oranı), 0 ile 1 arasında. 0: kendi ortalamasını kullan; 1: tamamen global ortalamayı kullan.
- $\sigma^2$: tek bir gözlemin varyansı. 0/1 hedefte $\bar y_{\text{global}}(1 - \bar y_{\text{global}}) = 0{,}4 \cdot 0{,}6 = 0{,}24$.
- $\sigma^2 / n_c$: kategori ortalamasındaki gürültünün varyansı. Müşteri sayısı arttıkça küçülür.
- $\tau^2$ (tau kare): kategorilerin **gerçek** ortalamalarının birbirinden ne kadar farklı olduğunun ölçüsü (kategoriler arası varyans).

$\tau^2$'yi veriden şöyle tahmin ederiz. Dört şehrin gözlenen ortalamaları (0,25; 0,33; 1,00; 0,00) arasındaki varyans 0,182. Ama bu varyansın bir kısmı gerçek fark değil, gürültüdür; ortalama gürültü $0{,}24 \times$ ($1/n_c$'lerin ortalaması $= 0{,}52$) $= 0{,}125$. Gözlenen farklardan gürültüyü çıkarınca gerçek farklar için $\tau^2 \approx 0{,}182 - 0{,}125 = 0{,}057$ kalır.

Şimdi İzmir'i hesaplayalım: gürültü $0{,}24/2 = 0{,}12$, $B = 0{,}12/(0{,}12 + 0{,}057) = 0{,}68$, encoding $0{,}32 \cdot 1 + 0{,}68 \cdot 0{,}40 = $ **0,59**. Aynı işlemle İstanbul $B = 0{,}51$ ve **0,33**; Ankara $B = 0{,}58$ ve **0,37**; tek müşterili Bursa $B = 0{,}81$ ve **0,32**. Bursa'nın tek gözlemine çok az güvenilip neredeyse global ortalamaya çekildiğine, dört müşterili İstanbul'un ise yarı yarıya kendi değerini koruduğuna dikkat et. Bu fikir, [mixed models](#mixed-models) sayfasındaki "partial pooling" ile aynıdır. Uyarı da aynı: James-Stein de bir target encoding türüdür, eğitimde out-of-fold kullanılmalıdır.

### Rare label gruplama

Bazen en iyi çözüm en basitidir: çok az görülen kategorileri tek bir **"Diğer"** kategorisinde toplamak. Bir eşik seçersin, örneğin "eğitim verisinde 3'ten az görülen kategoriler"; Veri 1'de İzmir (2 müşteri) ve Bursa (1 müşteri) "Diğer" altında birleşir. "Diğer"in churn oranı $(2 + 0)/3 = 0{,}67$ olur; artık tek bir müşteriye değil, üç müşteriye dayanıyor.

Bunun üç faydası var. Birincisi, gürültülü küçük kategoriler daha güvenilir bir grupta birleşir. İkincisi, one-hot encoding'de kolon sayısı azalır. Üçüncüsü, canlı sistemde eğitimde hiç görülmemiş yeni bir şehir geldiğinde ne yapılacağı bellidir: o da "Diğer"e gider. Eşik, sızıntı olmaması için **yalnızca eğitim verisine bakılarak** belirlenmelidir; ayrıca birleştirdiğin kategorilerin gerçekten benzer davranıp davranmadığını kontrol etmek iyi bir alışkanlıktır. Sklearn'de `OneHotEncoder(min_frequency=...)` bunu doğrudan yapar.

### Contrast kodlamaları: lineer modelde katsayı neyi ölçsün?

Şimdiye kadarki yöntemler kategoriyi modele **nasıl sığdıracağımızla** ilgiliydi. Contrast kodlamaları ise başka bir soruyu cevaplar: lineer regresyonda kategorinin katsayıları **neyi karşılaştırsın?** Modelin tahminleri hangi contrast'ı seçersen seç aynıdır; değişen yalnızca katsayıların anlamıdır. Bu yüzden contrast seçimi tahmin başarısı için değil, **yorum** için yapılır. Veri 2'yi kullanacağız: Classic 2, Gold 4, Platinum 9.

**Treatment (dummy) coding.** One-hot'tan bir kolonu düşürmek demektir (yukarıdaki `drop="first"`). Düşen kategori referans olur. Classic referans seçilirse intercept $= 2$ (Classic'in ortalaması), Gold katsayısı $= 4 - 2 = $ **2**, Platinum katsayısı $= 9 - 2 = $ **7** olur. Okunuşu: "Gold, Classic'ten 2 bin TL fazla harcıyor". Bir kontrol grubuyla karşılaştırma yapılan deneylerde en doğal seçimdir.

**Sum (deviation) coding.** Referans olarak tek bir kategori yerine **bütün kategorilerin ortalaması** kullanılır. Kodlama matrisinde son kategori (Platinum) bütün kolonlarda $-1$ alır:

| Kart | kol_1 | kol_2 |
|---|---|---|
| Classic | 1 | 0 |
| Gold | 0 | 1 |
| Platinum | −1 | −1 |

Bu durumda intercept, grup ortalamalarının ortalaması olur: $(2 + 4 + 9)/3 = $ **5**. Katsayılar her grubun bu genel ortalamadan sapmasıdır: Classic $2 - 5 = $ **−3**, Gold $4 - 5 = $ **−1**. Platinum'un sapması doğrudan katsayı olarak görünmez ama diğerlerinden çıkar: sapmaların toplamı 0 olduğu için $9 - 5 = +4$. "Hiçbir grubu ayrıcalıklı referans yapmak istemiyorum, her grubu ortalamayla karşılaştırmak istiyorum" dediğinde, örneğin ANOVA tarzı analizlerde kullanılır.

**Helmert coding.** Her kategori, **kendinden önceki kategorilerin ortalamasıyla** karşılaştırılır. Sıralı değişkenlerde "bir üst seviyeye çıkmak, şimdiye kadarkilere göre ne kadar fark yaratıyor?" sorusunu cevaplar. Karşılaştırmalar: Gold, Classic'e göre $4 - 2 = 2$ fark ediyor; Platinum, Classic ile Gold'un ortalamasına göre $9 - 3 = 6$ fark ediyor. Yaygın kodlama matrisinde (Classic $[-1, -1]$, Gold $[1, -1]$, Platinum $[0, 2]$) katsayılar bu farkların ölçeklenmiş hali çıkar: $2/2 = $ **1** ve $6/3 = $ **2**; intercept yine grup ortalamalarının ortalaması, **5**. Ölçek kodlama matrisine bağlıdır, ama katsayıların işaretleri ve neyi karşılaştırdıkları değişmez.

**Polynomial coding.** Yalnızca eşit aralıklı olduğu düşünülen sıralı değişkenler için anlamlıdır. Katsayılar, seviyeler boyunca bir **eğilimi** ölçer: lineer bileşen "seviye arttıkça harcama düzenli olarak artıyor mu?", kuadratik bileşen "bu artış hızlanıyor mu, yavaşlıyor mu?" sorusunu cevaplar. Üç seviye için standart (ortogonal) kodlama lineer kolonda $(-0{,}71;\ 0;\ 0{,}71)$, kuadratik kolonda $(0{,}41;\ -0{,}82;\ 0{,}41)$ değerlerini kullanır. (Bu sayılar $\pm 1/\sqrt 2$ ve $1/\sqrt 6$, $-2/\sqrt 6$'nın yuvarlanmış halleridir.) Veri 2 için lineer katsayı $(9 - 2)/\sqrt 2 = $ **4,95** (güçlü bir artış), kuadratik katsayı $(2 - 2 \cdot 4 + 9)/\sqrt 6 = 3/2{,}45 = $ **1,22** çıkar. Kuadratik katsayının pozitif olması artışın **hızlandığını** söyler: Classic'ten Gold'a 2 bin, Gold'dan Platinum'a 5 bin TL artış var. Bu kodlama, eğitim seviyesi ya da yaş grubu gibi değişkenlerde "etki doğrusal mı, yoksa bir yerden sonra mı sıçrıyor?" sorusunu tek bir modelle test etmeye yarar.

### Hepsi bir arada: karşılaştırma

| Yöntem | Kolon sayısı ($k$ kategori) | Sızıntı riski | Ne zaman kullanılır |
|---|---|---|---|
| Ordinal | 1 | Yok | Gerçekten sıralı değişkenler; ağaç modelleri |
| One-hot | $k$ (ya da $k - 1$) | Yok | Lineer modeller, az kategori |
| Binary / base-N | $\approx \log_2 k$ | Yok | Çok kategori, bellek sorunu; ağaç modelleri |
| Frequency | 1 | Yok | Kategorinin büyüklüğü bilgi taşıyorsa |
| Target (smoothing'li) / M-estimate | 1 | **Var**, out-of-fold şart | Yüksek kardinalite; $m$ CV ile seçilir |
| Leave-one-out | 1 | **Var**, kendi başına sızdırır | Gürültü eklenerek ya da OOF ile; tek başına önerilmez |
| James-Stein | 1 | **Var**, out-of-fold şart | Kategori büyüklükleri çok farklıysa; shrinkage'ı veri belirler |
| WoE | 1 | **Var**, out-of-fold şart | İkili hedef, lojistik regresyon, kredi skorlama |
| Rare label gruplama | Azaltır | Yok (eşik yalnızca train'den) | Her yöntemden önce; canlıda yeni kategorilere hazırlık |
| Hashing | Sabit | Yok | Çok büyük ölçek, sürekli gelen yeni kategoriler |
| Embedding | Sabit | Yok | Sinir ağları |
| Treatment / sum / Helmert / polynomial | $k - 1$ | Yok | Lineer modelde katsayı yorumu; tahmin başarısını değiştirmez |

**Kısaca:** binary encoding one-hot'u sıkıştırır; LOO, M-estimate ve James-Stein, target encoding'in küçük kategori ve sızıntı sorunlarına farklı cevaplardır; rare label gruplama gürültüyü ve yeni kategorileri yönetir; contrast kodlamaları ise tahmini değil, katsayıların anlamını değiştirir.

## Feature engineering

### Tarih ve saat

Bir tarih kolonu doğrudan kullanılamaz, ama içinden çok şey çıkar: yıl, ay, haftanın günü, saat, hafta sonu mu, ay başı mı (maaş günü), resmi tatil mi, ve en önemlisi **olaylar arası süreler**: hesap açılışından bu yana gün, son işlemden bu yana gün.

**Döngüsel değişkenler:** saat 23 ile saat 0 arasında sadece 1 saat var, ama sayısal fark 23. Saati bir çember üzerine yerleştir:

$$\text{saat}_{\sin} = \sin\left(\frac{2\pi \cdot \text{saat}}{24}\right), \qquad \text{saat}_{\cos} = \cos\left(\frac{2\pi \cdot \text{saat}}{24}\right)$$

- $\text{saat}$: 0 ile 23 arasında saat; 24: bir turun uzunluğu. $2\pi \cdot \text{saat} / 24$, saati çember üzerinde bir açıya çevirir (saat 6 = çeyrek tur).
- $\sin$ ve $\cos$ bu açının çember üzerindeki dikey ve yatay konumunu verir; ikisi birlikte saati tek bir noktayla gösterir.

- Saat 0: (0, 1). Saat 23: (−0,26, 0,97). Aralarındaki mesafe **0,26**.
- Saat 12: (0, −1). Saat 0'a mesafesi **2** (çemberin karşı tarafı).

Aynı şey haftanın günü (7), ay (12) ve yılın günü (365) için yapılır. Ağaç modelleri için genelde gerekmez; lineer modeller ve mesafe tabanlı modeller için önemlidir.

### Agregasyonlar: işlem tablosundan müşteri tablosuna

Müşteri başına bir satırlık bir tablo lazım, ama ham veri işlem başına bir satır. Klasik bir özet **RFM**:

- **Recency:** son işlemden bu yana geçen gün
- **Frequency:** belirli bir dönemdeki işlem sayısı
- **Monetary:** o dönemdeki toplam (ya da ortalama) tutar

**Çözümlü örnek:** referans tarihi 31 Aralık, son 90 gün. Bir müşterinin işlemleri: 10 Kasım 300 TL, 3 Aralık 200 TL, 15 Aralık 450 TL, 28 Aralık 120 TL.

- Recency = 31 − 28 = **3 gün**
- Frequency = **4 işlem**
- Monetary = 300 + 200 + 450 + 120 = **1.070 TL**, ortalama **267,5 TL**

Bunların ötesinde: farklı pencereler (son 7, 30, 90 gün), trend (son 30 günün harcaması / önceki 30 günün), kategori payları (market harcamasının toplama oranı), değişkenlik (tutarların standart sapması), gece işlemlerinin oranı.

**Kritik kural:** agregasyon penceresi tahmin anında **bilinebilecek** verilerle sınırlı olmalı. 1 Ocak'ta yapılacak bir tahmin için, 1 Ocak'tan sonraki işlemleri içeren bir "toplam harcama" sızıntıdır (bkz. [Data leakage](#leakage)).

### Oranlar, farklar, etkileşimler

- **Oranlar:** borç / gelir, limit kullanım oranı (bakiye / limit), harcama / gelir. Oranlar çoğu zaman tek tek değişkenlerden daha güçlüdür: 50.000 TL borç, 20.000 TL gelirli biri için ağır, 500.000 TL gelirli biri için hafiftir.
- **Farklar:** bu ayın harcaması − geçen ayınki.
- **Etkileşimler:** yaş × gelir, ya da "genç ve yüksek limitli" gibi kombinasyonlar. Ağaçlar etkileşimleri kendileri bulur; lineer modellere açıkça vermek gerekir.

### Binning

Sürekli bir değişkeni aralıklara bölmek: yaş → 18-25, 26-40, 41+. Lineer modellerde doğrusal olmayan ilişkileri yakalamaya ve aykırı değerlerin etkisini sınırlamaya yarar; bedeli, aralık içindeki farkları kaybetmektir. WoE ile birlikte kredi skorlamada standarttır.

### Metin ve diğer kaynaklar

- **Basit metin feature'ları:** uzunluk, kelime sayısı, büyük harf oranı, belirli kelimelerin varlığı ("acil", "iade"). Daha fazlası: TF-IDF ve embeddings ([Text preprocessing](#metin)).
- **Konum:** iki nokta arası mesafe, en yakın şubeye uzaklık, bölgenin ortalama geliri ([Geospatial analiz](#geo-temel)).

## Problemler ve çözümleri

| Problem | Belirti | Çözüm |
|---|---|---|
| Nominal değişkende ordinal encoding (lineer model) | Anlamsız katsayılar | One-hot ya da target encoding |
| One-hot ile binlerce kolon | Bellek, yavaşlık, overfit | Nadirleri "Diğer"e topla, target/frequency encoding, hashing |
| Target encoding'de sızıntı | Train skoru testten çok iyi | Out-of-fold encoding, smoothing |
| Canlıda yeni kategori | Hata ya da NaN | `handle_unknown`, global ortalamaya düşen encoding |
| Dummy trap | Lineer regression'da tekil matris, kararsız katsayılar | `drop="first"` ya da regularization |
| Gelecekten bilgi içeren agregasyon | Canlıda skor çöküyor | Pencereyi tahmin anına göre kes |
| Döngüsel değişken düz sayı olarak | 23 ile 0 uzak görünüyor | sin / cos kodlama |

## ML'de nerede karşına çıkar

- **Kredi skorlama:** binning + WoE + lojistik regression; scorecard.
- **Fraud:** işyeri, cihaz, IP gibi yüksek kardinaliteli kategoriler için frequency ve target encoding; zaman pencereli agregasyonlar (son 1 saatteki işlem sayısı).
- **Churn ve CRM:** RFM, trend feature'ları, ürün sahipliği.
- **Öneri ve reklam:** milyonlarca kategori için hashing ve embedding.
- **Talep tahmini:** tarih feature'ları, tatiller, döngüsel kodlama, lag feature'lar.

## Python

```python
import numpy as np
import pandas as pd
from sklearn.preprocessing import OneHotEncoder, OrdinalEncoder, TargetEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LogisticRegression

# Ordinal: sırayı açıkça ver
OrdinalEncoder(categories=[["Classic", "Gold", "Platinum"]]).fit_transform(df[["kart_tipi"]])

# One-hot: nadir kategoriler tek kolonda, canlıdaki yeni kategoriler sıfır
ohe = OneHotEncoder(handle_unknown="infrequent_if_exist", min_frequency=50, drop=None)

# Target encoding: sklearn >= 1.3, fit_transform kendi içinde cross-fitting (OOF) yapar
te = TargetEncoder(smooth="auto", cv=5, target_type="binary")
pre = ColumnTransformer([
    ("ohe", ohe, ["sehir", "kanal"]),
    ("te", te, ["isyeri_id"]),
], remainder="passthrough")
model = Pipeline([("pre", pre), ("clf", LogisticRegression(max_iter=1000))]).fit(X_train, y_train)

# Elle smoothing'li target encoding (anlamak için)
glob, m = y_train.mean(), 20
stats = pd.DataFrame({"y": y_train, "c": X_train["isyeri_id"]}).groupby("c")["y"].agg(["sum", "count"])
enc = (stats["sum"] + m * glob) / (stats["count"] + m)
X_test["isyeri_te"] = X_test["isyeri_id"].map(enc).fillna(glob)

# Frequency encoding
freq = X_train["isyeri_id"].value_counts()
X_test["isyeri_freq"] = X_test["isyeri_id"].map(freq).fillna(0)

# WoE ve IV
def woe_iv(x_binned, y):            # y: 1 = kötü
    t = pd.crosstab(x_binned, y)
    good, bad = t[0] / t[0].sum(), t[1] / t[1].sum()
    woe = np.log(good / bad)
    return woe, ((good - bad) * woe).sum()
woe, iv = woe_iv(pd.cut(df["yas"], [17, 25, 40, 120]), df["temerrut"])

# Tarih: döngüsel kodlama ve RFM
tx["saat_sin"] = np.sin(2 * np.pi * tx["tarih"].dt.hour / 24)
tx["saat_cos"] = np.cos(2 * np.pi * tx["tarih"].dt.hour / 24)
ref = pd.Timestamp("2026-12-31")
w = tx[(tx["tarih"] <= ref) & (tx["tarih"] > ref - pd.Timedelta(days=90))]   # sadece tahmin anına kadar
rfm = w.groupby("musteri_id").agg(
    recency=("tarih", lambda s: (ref - s.max()).days),
    frequency=("tutar", "size"),
    monetary=("tutar", "sum"),
)

# category_encoders: binary, LOO, M-estimate, James-Stein, contrast kodlamaları
import category_encoders as ce
ce.BinaryEncoder(cols=["sehir"]).fit_transform(X_train)              # ~log2(k) kolon
ce.MEstimateEncoder(cols=["sehir"], m=2.0).fit_transform(X_train, y_train)
ce.JamesSteinEncoder(cols=["sehir"]).fit_transform(X_train, y_train)
ce.LeaveOneOutEncoder(cols=["sehir"], sigma=0.05).fit_transform(X_train, y_train)  # sigma: eklenen gürültü
ce.SumEncoder(cols=["kart"]).fit_transform(X_train)                  # sum (deviation) coding
ce.HelmertEncoder(cols=["kart"]).fit_transform(X_train)
ce.PolynomialEncoder(cols=["kart"]).fit_transform(X_train)

# Rare label gruplama: train'de 3'ten az görülenler ve yeni gelenler "infrequent" kolonunda
from sklearn.preprocessing import OneHotEncoder
OneHotEncoder(min_frequency=3, handle_unknown="infrequent_if_exist")
```

## Sık yapılan hatalar

- **Nominal değişkeni ordinal kodlayıp lineer modele vermek.**
- **Target encoding'i bütün train setinde hesaplayıp aynı satırlarda kullanmak:** sızıntı. OOF kullan.
- **Encoding'i split'ten önce bütün veride hesaplamak:** test hedefleri encoding'e sızar.
- **Canlıda yeni kategorileri unutmak:** pipeline hata verir ya da sessizce NaN üretir.
- **Agregasyon penceresini tahmin anından sonraya taşımak.**
- **Bir sürü feature üretip seçmemek:** her yeni feature overfit riskini artırır; bkz. [Feature selection](#ozellik-secimi).

## Kendini test et

<details><summary><b>1. Global fraud oranı %1, m = 50. Bir işyerinde 10 işlem, 3 fraud var. Ham ve smoothing'li target encoding nedir?</b></summary>

Ham: $3/10 = $ **%30**. Smoothing'li: $(3 + 50 \times 0{,}01)/(10 + 50) = 3{,}5/60 = $ **%5,8**. On işlem çok az; encoding global orana doğru güçlü bir şekilde çekildi.
</details>

<details><summary><b>2. Bir lineer regression'a "şehir" kolonu one-hot ile 81 kolon olarak verildi, intercept de var. Model katsayıları kararsız ve çok büyük çıkıyor. Neden?</b></summary>

**Dummy variable trap:** 81 kolonun toplamı her satırda 1, intercept kolonuyla aynı. Matris tekil (mükemmel multicollinearity), katsayılar tek bir şekilde belirlenemiyor. Bir şehri referans olarak düşür (`drop="first"`) ya da regularization (Ridge) kullan.
</details>

<details><summary><b>3. Bir müşterinin son işlemi 9 Aralık'ta, referans tarihi 31 Aralık. Son 30 günde 6 işlem yapmış, toplam 1.800 TL. RFM değerleri nedir?</b></summary>

Recency = 31 − 9 = **22 gün**. Frequency = **6**. Monetary = **1.800 TL** (ortalama 300 TL).
</details>

<details><summary><b>4. Bir grubun %iyi'si %10, %kötü'sü %25. WoE ve bu grubun IV katkısı nedir? Grup riskli mi?</b></summary>

WoE $= \ln(0{,}10/0{,}25) = \ln(0{,}4) = $ **−0,92**. IV katkısı $(0{,}10 - 0{,}25) \times (-0{,}92) = $ **0,137**. Negatif WoE: bu grupta kötüler, iyilere göre orantısız fazla, yani **riskli** bir grup.
</details>

<details><summary><b>5. Haftanın günü 0 (Pazartesi) ile 6 (Pazar) arasında kodlanmış ve bir kNN modeline verilmiş. Pazar ile Pazartesi arasındaki mesafe ne kadar? Nasıl düzeltirsin?</b></summary>

Sayısal fark **6**, ama iki gün art arda. Döngüsel kodla: $\sin(2\pi d/7)$, $\cos(2\pi d/7)$. Pazartesi (0): (0, 1). Pazar (6): $(\sin(12\pi/7), \cos(12\pi/7)) = (-0{,}78, 0{,}62)$. Mesafe $\sqrt{0{,}78^2 + 0{,}38^2} \approx $ **0,87**: komşu günler arası mesafeyle aynı. Alternatif: haftanın günü için one-hot ve ayrıca "hafta sonu" 0/1 kolonu.
</details>

<details><summary><b>6. 2.000 farklı ürün kodu var. One-hot ve binary encoding kaç kolon açar?</b></summary>

One-hot **2.000** kolon. Binary encoding'de $2^{10} = 1.024 < 2.000 \le 2^{11} = 2.048$ olduğu için **11** kolon yeter.
</details>

<details><summary><b>7. Bir kategoride 5 müşteri var ve 2'si churn etmiş. Churn etmiş bir müşterinin ve etmemiş bir müşterinin leave-one-out encoding'i kaç? Bunun neden sorun olduğunu açıkla.</b></summary>

Churn etmiş: $(2 - 1)/4 = $ **0,25**. Etmemiş: $(2 - 0)/4 = $ **0,50**. Aynı kategori içinde encoding'i düşük olanlar churn etmiş; model bu ters ilişkiyi ezberleyerek eğitimde etiketi neredeyse kusursuz bilir ama bu bilgi yeni veride yoktur. Bu, sızıntının ters yönden geri gelmesidir.
</details>

<details><summary><b>8. Global churn oranı 0,40, bir kategoride 3 müşterinin 3'ü de churn etmiş. M-estimate encoding m = 3 ile kaç?</b></summary>

$(3 \cdot 1 + 3 \cdot 0{,}4)/(3 + 3) = 4{,}2/6 = $ **0,70**.
</details>

## Bu konu neden var?

**Seyrek veri (sparse data)**, değerlerinin çok büyük çoğunluğu sıfır olan veridir. Bir matrisin **yoğunluğu (density)** sıfırdan farklı değerlerin bütün hücrelere oranıdır; **seyrekliği (sparsity)** ise $1 - \text{yoğunluk}$'tur. Sıfırdan farklı değerlerin sayısı genellikle **nnz** (number of non-zeros) diye kısaltılır.

Seyreklik gerçek veride istisna değil, kuraldır. Bir market zincirinin müşteri × ürün matrisinde her müşteri on binlerce üründen birkaç düzinesini alır. Bir metin koleksiyonunu kelime sayılarına çevirdiğinde her belge sözlüğün binde birinden azını kullanır. Kategorik bir değişkeni one-hot kodladığında her satırda tek bir 1 vardır. Bir sosyal ağda herkes herkesi tanımaz. Bu verilerin hepsinde hücrelerin %99'undan fazlası sıfırdır.

Seyrek veri üç ayrı soru doğurur ve bu sayfa onları sırayla ele alır:

- **Nasıl saklanır?** Bir milyon müşteri ve 50 bin ürünlük bir matrisi her hücresiyle saklamak 400 GB tutar; sadece sıfırdan farklı değerleri saklamak 124 MB.
- **Hangi ön işlemler seyrekliği bozar?** Ortalamayı çıkarmak gibi masum görünen bir adım bütün sıfırları sıfırdan farklı yapar ve 124 MB'lık matrisi yeniden 400 GB'a çıkarır.
- **Hangi modeller seyrek veride iyi çalışır, neden?** Lineer modeller ve Naive Bayes seyrek veride çok iyidir; Öklid uzaklığına dayanan kNN ise yanıltıcı komşular bulur.

[Norms ve condition number](#norm-kosul) sayfasındaki seyrek matris bölümü bu konuya kısa bir giriş yapar; bu sayfa ayrıntıya ve teoriye iner.

**Kısaca:** seyrek veri çoğunlukla sıfırlardan oluşur; doğru saklanırsa bellek ve zaman binlerce kat azalır, ama yanlış bir ön işleme bu kazancı bir anda yok edebilir ve bazı modellerin varsayımları seyrek veride çöker.

## Seyrekliğin türleri: sıfır her zaman sıfır değildir

Bir hücredeki sıfır iki çok farklı şey anlatabilir. **Yapısal sıfır (structural zero)**, gerçekten sıfır olan bir değerdir: müşteri o ürünü bu ay hiç almamıştır, belgede o kelime hiç geçmemiştir. **Gözlenmemiş değer (missing value)** ise bilinmeyen bir değerdir: bir film sitesinde kullanıcının puan vermediği filmler "0 puan" değil, "puanı bilinmeyen" filmlerdir. İkisi bellekte aynı görünür, ama modellenme biçimleri tamamen farklıdır.

Bu ayrım önemlidir, çünkü gözlenmemiş değerleri sıfır kabul etmek modeli sistematik olarak yanıltır. Kullanıcıların filmlerin %1'ine puan verdiği bir sitede puan matrisini sıfırlarla doldurup bir model eğitirsen, model "bu kullanıcı bu filmi ne kadar beğenir" sorusunu değil, "bu kullanıcı bu filmi izlemiş mi" sorusunu öğrenir ve tahmin edilen bütün puanlar sıfıra doğru çekilir. Bu yüzden açık geri bildirimde (explicit feedback, yani puanlarda) [öneri sistemlerinin](#recsys) matris ayrıştırması kaybı sadece gözlenen hücreler üzerinden hesaplar. Örtük geri bildirimde (implicit feedback, yani tıklama ve satın almada) ise sıfırlar "muhtemelen ilgilenmiyor" anlamında düşük güvenle kullanılır: Hu, Koren ve Volinsky (2008) her hücreye $c_{ui} = 1 + \alpha\, r_{ui}$ gibi bir güven ağırlığı verir, böylece sıfır hücreler de modele girer ama az ağırlıkla.

Seyrek verinin tipik kaynakları şunlardır:

| Kaynak | Bir satır | Bir sütun | Sıfırın anlamı |
|---|---|---|---|
| One-hot encoding | bir gözlem | kategorinin bir seviyesi | yapısal: o seviye değil |
| Kelime sayıları, TF-IDF | bir belge | bir kelime | yapısal: kelime geçmiyor |
| İşlem ve kategori sayıları | bir müşteri | bir ürün ya da harcama kategorisi | yapısal: bu dönemde almadı |
| Kullanıcı-ürün puanları | bir kullanıcı | bir ürün | gözlenmemiş: puan bilinmiyor |
| Graf komşuluk matrisi | bir düğüm | bir düğüm | yapısal: bağlantı yok |

Bu sayfada küçük bir market örneğiyle ilerleyeceğiz. Beş müşterinin bir haftada aldığı ürün adetleri şöyle olsun:

| | Süt | Ekmek | Kahve | Çay | Mama | Deterjan |
|---|---|---|---|---|---|---|
| Ayşe | 2 | 1 | 0 | 0 | 0 | 0 |
| Burak | 0 | 0 | 1 | 0 | 0 | 3 |
| Cem | 0 | 1 | 0 | 0 | 0 | 0 |
| Deniz | 1 | 0 | 0 | 2 | 0 | 1 |
| Ece | 0 | 0 | 1 | 0 | 0 | 0 |

30 hücrenin 9'u sıfırdan farklı, yani yoğunluk 0,30. Gerçek bir marketin matrisinde yoğunluk binde birin altındadır; burada formatları elle izleyebilmek için küçük bir örnek seçtik.

**Kısaca:** yapısal sıfır gerçek bir sıfırdır, gözlenmemiş değer ise bilinmeyen bir değerdir. Puan matrislerinde boş hücreleri sıfır kabul etmek modeli yanıltır; bu yüzden kayıp sadece gözlenen hücrelerde hesaplanır ya da sıfırlara düşük güven verilir.

## Saklama: COO, CSR ve CSC

Seyrek saklamanın fikri basittir: sıfırları saklama; sıfırdan farklı her değer için değerin kendisini ve yerini sakla. Üç temel format bu "yeri" farklı biçimde kaydeder.

**COO (coordinate)** formatı her sıfırdan farklı değeri (satır, sütun, değer) üçlüsü olarak saklar. Market örneğinde satırlar [0, 0, 1, 1, 2, 3, 3, 3, 4], sütunlar [0, 1, 2, 5, 1, 0, 3, 5, 2] ve değerler [2, 1, 1, 3, 1, 1, 2, 1, 1] olur. COO matrisi kurmak için idealdir, çünkü yeni bir değer eklemek listenin sonuna bir üçlü eklemekten ibarettir. Ama "Deniz'in satırını ver" demek bütün listeyi taramayı gerektirir.

**CSR (Compressed Sparse Row)** formatı, COO'daki satır numaralarını sıkıştırır. Değerler satır satır sıralanır ve üç dizi saklanır:

- `data` = [2, 1, 1, 3, 1, 1, 2, 1, 1]: sıfırdan farklı değerler, satır sırasıyla.
- `indices` = [0, 1, 2, 5, 1, 0, 3, 5, 2]: her değerin sütun numarası.
- `indptr` = [0, 2, 4, 5, 8, 9]: her satırın `data` içinde nerede başladığı. $i$. satırın değerleri `data[indptr[i]:indptr[i+1]]` aralığındadır.

Deniz'in satırı (numarası 3) `indptr[3] = 5` ile `indptr[4] = 8` arasındadır: değerler [1, 2, 1], sütunlar [0, 3, 5], yani 1 süt, 2 çay ve 1 deterjan. Bir satırı okumak, satırdaki değer sayısı kadar zaman alır.

**CSC (Compressed Sparse Column)** aynı fikrin sütun versiyonudur: `data` = [2, 1, 1, 1, 1, 1, 2, 3, 1], `indices` (bu kez satır numaraları) = [0, 3, 0, 2, 1, 4, 3, 1, 3], `indptr` = [0, 2, 4, 6, 7, 7, 9]. Mama sütununda (numarası 4) `indptr[4] = indptr[5] = 7` olduğu için hiç değer yoktur. CSC sütun işlemleri için hızlıdır; karar ağaçları bir değişkenin bütün değerlerini sırayla gezdiği için scikit-learn ağaçları eğitimde CSC kullanır.

### Bellek hesabı

$n$ satır, $p$ sütun ve $\text{nnz}$ sıfırdan farklı değer için üç formatın kapladığı bellek şudur:

$$M_{\text{yoğun}} = n\,p\,s_v, \qquad M_{\text{CSR}} = \text{nnz}\,(s_v + s_i) + (n + 1)\,s_i, \qquad M_{\text{COO}} = \text{nnz}\,(s_v + 2\,s_i)$$

**Terimler:**
- $s_v$: bir değerin bayt cinsinden boyutu; float64 için 8, float32 için 4.
- $s_i$: bir indeksin boyutu; int32 için 4, int64 için 8. Yaklaşık 2 milyardan fazla sıfırdan farklı değer varsa int64 gerekir.
- $\text{nnz}\,(s_v + s_i)$: CSR'de her değer için değerin kendisi ve sütun numarası.
- $(n + 1)\,s_i$: `indptr` dizisi; satır sayısına bağlıdır, değer sayısına değil.

Bir milyon müşteri, 50 bin ürün ve müşteri başına ortalama 10 ürünle yoğun matris $10^6 \times 5 \times 10^4 \times 8 = 400$ GB tutar. CSR ise $10^7 \times 12 + (10^6 + 1) \times 4 \approx 124$ MB tutar; yaklaşık 3.200 kat daha az. `indptr`'yi ihmal edersek CSR'nin yoğun matrisle aynı yeri kapladığı yoğunluk $s_v / (s_v + s_i)$'dir; float64 ve int32 için bu $8/12 = 0{,}67$'dir. Yani bellek açısından seyrek saklama, yoğunluk %67'nin altında olduğu sürece kazandırır. Pratikte eşik çok daha düşüktür (genellikle %10 civarı), çünkü seyrek işlemlerde her değere dolaylı erişilir (önce indeks, sonra değer) ve işlemcinin önbelleği iyi kullanılamaz.

### İşlem maliyeti

Seyrek saklamanın asıl kazancı hızdır. Bir matris-vektör çarpımı $Xv$, yoğun matriste $n\,p$ çarpma gerektirir; CSR'de ise sadece $\text{nnz}$ çarpma gerekir, çünkü her satırda sadece sıfırdan farklı değerler vektörün ilgili elemanlarıyla çarpılır. Lineer modellerin eğitimi büyük ölçüde bu çarpımlardan oluşur: lojistik regresyonun gradyanı $X^\top(\hat{p} - y)$ de $O(\text{nnz})$ zamanda hesaplanır. Python bölümündeki 5.000 × 5.000'lik matriste (yoğunluk 0,0005) seyrek çarpım yoğun çarpımdan yaklaşık 100 kat hızlıdır.

Formatın bir bedeli de vardır: CSR ve CSC'nin yapısını değiştirmek, yani araya yeni bir sıfırdan farklı değer eklemek, bütün dizilerin kaydırılmasını gerektirir. Bu yüzden matris COO ya da LIL (list of lists) formatında kurulur ve bir kez CSR'ye çevrilir.

**Kısaca:** COO matrisi kurmak için; CSR satır işlemleri ve matris-vektör çarpımı için; CSC sütun işlemleri için uygundur. Seyrek saklama belleği ve işlem zamanını yoğunlukla orantılı olarak azaltır; 400 GB'lık bir matris 124 MB'a iner.

## Seyrekliği bozmayan ön işleme

Seyrekliğin korunması için basit bir kural vardır: her hücreye ayrı ayrı uygulanan bir dönüşüm $f$, ancak $f(0) = 0$ ise seyrekliği korur. Sıfırlar sıfır kalırsa saklanmalarına gerek yoktur; sıfır olmayan bir değere dönüşürlerse her hücre saklanmak zorundadır.

### Ortalamayı çıkarmak neden seyrekliği bozar?

Standartlaştırma her sütundan ortalamasını çıkarır ve standart sapmasına böler: $z = (x - \mu)/\sigma$. Sıfır olan bir hücre $-\mu/\sigma$ olur ve bu sıfır değildir. Market örneğinde süt sütununun ortalaması $(2 + 0 + 0 + 1 + 0)/5 = 0{,}6$'dır ve Burak, Cem ve Ece'nin süt hücreleri $-0{,}6$ olur. Bir milyon satırlık matriste bu, her sütunun bütün sıfırlarının sıfırdan farklı olması demektir. Python bölümünde 100.000 × 20.000'lik bir matristen ortalamalar çıkarıldığında sıfırdan farklı hücrelerin oranı 0,0005'ten 1,0'a çıkar. scikit-learn bu yüzden `StandardScaler`'ı seyrek bir matrise ortalama çıkararak uygulamayı reddeder ve hata verir.

Seyrekliği koruyan seçenekler şunlardır:

- **`StandardScaler(with_mean=False)`:** sadece standart sapmaya böler, ortalamayı çıkarmaz: $f(x) = x/\sigma$ ve $f(0) = 0$.
- **`MaxAbsScaler`:** her sütunu en büyük mutlak değerine böler: $f(x) = x / \max|x|$. Değerler $[-1, 1]$ aralığına gelir ve sıfırlar sıfır kalır. Market örneğinde süt sütunu [1; 0; 0; 0,5; 0] olur.
- **`Normalizer`:** her satırı (sütunu değil) kendi normuna böler. Metin verisinde her belgeyi birim uzunluğa getirmek, uzun ve kısa belgeleri karşılaştırılabilir yapar.
- **`log1p`:** $\log(1 + x)$ dönüşümü $\log 1 = 0$ olduğu için seyrekliği korur ve sayıların çarpıklığını azaltır. Düz $\log x$ ise sıfırda tanımsızdır.
- **TF-IDF:** kelime sayısını, kelimenin kaç belgede geçtiğine göre ağırlıklandırır; sıfır sayı sıfır kalır.

### Merkezlemeye gerçekten ihtiyaç varsa

Bazı yöntemlerin merkezlenmiş veriye teorik olarak ihtiyacı vardır; PCA bunların başında gelir. Burada güzel bir matematiksel çıkış yolu vardır: merkezlenmiş matrisi hiç oluşturmadan onunla çarpım yapılabilir. $\tilde{X} = X - \mathbf{1}\mu^\top$ ise:

$$\tilde{X} v = X v - \mathbf{1}\,(\mu^\top v)$$

**Terimler:**
- $\tilde{X}$: merkezlenmiş matris; yoğundur ve oluşturulmak istenmez.
- $X$: seyrek orijinal matris.
- $\mathbf{1}$: bütün elemanları 1 olan $n$ uzunluğunda vektör; $\mathbf{1}\mu^\top$, her satırı sütun ortalamalarından oluşan matristir.
- $\mu^\top v$: tek bir sayı; her satırdan aynı miktar çıkarılır.

Sağ taraf, seyrek bir çarpım ve sabit bir düzeltmeden ibarettir. Lanczos ya da ARPACK gibi yinelemeli özdeğer yöntemleri matrise sadece bu tür çarpımlarla eriştiği için, merkezlenmiş PCA seyrek veride yoğun matris oluşturmadan hesaplanabilir. scikit-learn'ün güncel sürümlerinde `PCA` seyrek girdiyi `svd_solver="arpack"` ile bu yolla kabul eder; eski sürümler reddeder, bu yüzden kaynaklar ve forum cevapları burada ayrışır.

### Nadir sütunlar

Seyrek verinin çoğu sütunu çok az sayıda sıfırdan farklı değer içerir: bir kelime sadece iki belgede, bir ürün sadece üç müşteride geçer. Böyle bir sütunun katsayısı çok değişkendir, çünkü iki gözlemden öğrenilmiştir; model bu sütunlar üzerinden eğitim verisini ezberleyebilir. Çözüm üç yönlüdür: sütunu en az $k$ satırda geçme şartıyla elemek (`CountVectorizer(min_df=5)` gibi), L2 düzenlileştirmeyle bu katsayıları sıfıra doğru çekmek ya da L1 ile tamamen sıfırlamak.

**Kısaca:** $f(0) = 0$ olan dönüşümler seyrekliği korur. Ortalama çıkarmak seyrekliği yok eder; yerine `with_mean=False`, `MaxAbsScaler`, `log1p` ya da satır normalleştirme kullanılır. Merkezleme gerçekten gerekiyorsa, matris oluşturulmadan çarpımlar içinde örtük olarak yapılabilir.

## Modeller seyrek veride nasıl davranır?

### Lineer modeller ve düzenlileştirme

Lineer modeller seyrek veride çok iyi çalışır. Birinci neden hesaplamadır: tahmin $w^\top x$ sadece $x$'in sıfırdan farklı elemanları üzerinden toplanır ve eğitimin her adımı $O(\text{nnz})$ zaman alır. İkinci neden teoriktir. Metin gibi verilerde sütun sayısı satır sayısından çok büyüktür ($p \gg n$) ve böyle bir veride iki sınıfı ayıran bir hiperdüzlem neredeyse her zaman vardır. Bu durumda genelleme hatası boyut sayısına değil, sınıflar arasındaki **paya (margin)** bağlıdır: büyük payla ayrılan bir problemde hata sınırı $R^2\,\|w\|^2 / n$ mertebesindedir ($R$ verilerin normu, $\|w\|$ ağırlıkların normu). Boyut sayısının bu sınırda görünmemesi, yüz binlerce sütunlu metin verisinde lineer SVM'in ve lojistik regresyonun neden güçlü temel modeller olduğunu açıklar (Joachims, 1998). Aynı nedenle düzenlileştirme zorunludur: sınıfları tam ayıran bir hiperdüzlem varsa, düzenlileştirmesiz lojistik regresyonun katsayıları sonsuza gider.

L2 düzenlileştirme bütün katsayıları küçültür; L1 ise çoğunu tam sıfıra indirir ve bir **seyrek model** üretir. Python bölümündeki 5.000 kelimelik deneyde L2'li lojistik regresyon 2.223 sıfırdan farklı katsayı kullanırken, L1'li model 605 katsayıyla neredeyse aynı doğruluğa ulaşır (0,955'e karşı 0,953). Verinin seyrekliği ile modelin seyrekliği farklı kavramlardır, ama birbirini tamamlar: seyrek bir model, hangi kelimelerin önemli olduğunu doğrudan gösterir.

### Naive Bayes

Multinomial Naive Bayes, sayı verisi için tasarlanmış bir modeldir: her sınıf için her kelimenin olasılığını, kelime sayılarını toplayarak tahmin eder ([Naive Bayes](#naive-bayes)). Eğitimi tek geçişte, $O(\text{nnz})$ zamanda biter. Deneyde en yüksek doğruluğu (0,982) Naive Bayes verir. Bunun bir nedenini dürüstçe söylemek gerekir: deneydeki belgeler tam olarak Naive Bayes'in varsaydığı gibi, sınıfa göre değişen bir kelime dağılımından bağımsız çekilişlerle üretildi. Gerçek metinlerde kelimeler birbirine bağlıdır ve bu üstünlük genellikle küçülür. Yine de Naive Bayes, az veride ve çok sınıflı metin problemlerinde güçlü ve çok hızlı bir başlangıçtır.

### Ağaçlar ve boosting

Bir karar ağacı her bölmede tek bir sütuna bakar. Seyrek bir sütunda bölme çoğunlukla "sıfır mı, değil mi" sorusuna dönüşür ve sıfırdan farklı değerler az olduğu için her bölme verinin çok küçük bir kısmını ayırır. Binlerce zayıf sütunun bilgisini birleştirmek için çok sayıda bölme gerekir; random forest'ın sütun örneklemesi de çoğunlukla bilgisiz, nadir sütunları seçer. Deneyde random forest 0,922 doğrulukla lineer modellerin gerisinde kalır ve çok daha yavaştır.

Gradient boosting kütüphaneleri seyrekliği iki akıllı fikirle kullanır. **XGBoost'un seyrekliğe duyarlı bölme araması (sparsity-aware split finding)**, her bölme için sıfır ya da eksik değerlerin gideceği varsayılan bir yön öğrenir ve sadece sıfırdan farklı değerleri tarar; böylece maliyet satır sayısıyla değil nnz ile orantılı olur (Chen ve Guestrin, 2016). **LightGBM'in Exclusive Feature Bundling (EFB)** yöntemi ise birbirini dışlayan sütunları birleştirir (Ke ve diğerleri, 2017). İki sütun hiçbir satırda aynı anda sıfırdan farklı değilse, ikisi tek bir sütunda kayıpsız saklanabilir: birinci sütunun değerleri olduğu gibi, ikincisinin değerleri ise sabit bir kaydırmayla eklenir. One-hot kodlanmış bir il değişkeninin 81 sütunu tam bu durumdadır ve tek bir sütuna indirilebilir. Hangi sütunların birleştirileceği bir graf boyama problemidir: aynı satırda birlikte dolu olan sütunlar komşudur ve aynı renk aynı paket demektir. En iyi çözümü bulmak NP-zordur; LightGBM açgözlü bir yaklaşım kullanır ve az sayıda çakışmaya izin verir. Python bölümündeki küçük uygulamada 50 sütunlu one-hot bir değişken tek bir pakete iner; buna %30'u dolu beş bağımsız sütun eklendiğinde paket sayısı 6 olur, çünkü bu sütunlar hem birbiriyle hem de one-hot sütunlarla çakışır.

### kNN ve uzaklıklar

Öklid uzaklığının karesi şöyle açılır:

$$\|a - b\|^2 = \|a\|^2 + \|b\|^2 - 2\,a^\top b$$

**Terimler:**
- $\|a\|^2$, $\|b\|^2$: iki vektörün uzunluklarının karesi; müşteri örneğinde aldığı ürün adetlerinin karelerinin toplamı.
- $a^\top b$: iç çarpım; sadece iki müşterinin ortak ürünlerinden katkı alır.

Seyrek veride iki vektörün ortak sıfırdan farklı elemanı çoğu zaman yoktur, yani $a^\top b = 0$'dır. O zaman uzaklık sadece iki vektörün uzunluğuna bağlıdır ve **en yakın komşular zevki benzeyenler değil, vektörü kısa olanlar olur**. Market örneğinde Cem sadece bir ekmek almış. Öklid uzaklıkları Ayşe'ye 2, Burak'a 3,32, Deniz'e 2,65 ve Ece'ye 1,41'dir. Cem'in en yakın komşusu, onunla hiçbir ortak ürünü olmayan ve sadece bir kahve alan Ece'dir; ekmeği ortak olan Ayşe ise sepeti daha büyük olduğu için daha uzakta kalır.

Çözüm, uzunluğu karşılaştırmadan çıkaran ölçülerdir. **Kosinüs benzerliği**, iki vektör arasındaki açının kosinüsüdür: $\cos(a, b) = a^\top b / (\|a\|\,\|b\|)$. Cem ile Ayşe arasında $1 / (1 \times \sqrt{5}) = 0{,}447$, Cem ile Ece arasında 0'dır ve doğru komşu bulunur. **Jaccard benzerliği**, ikili veride ortak elemanların birleşime oranıdır: $|A \cap B| / |A \cup B|$. Simülasyonun komşuluk görünümünde fark çarpıcıdır: sepet büyüklükleri değişken olduğunda Öklid komşularının ancak %45'i aynı zevktedir, kosinüs ve Jaccard'da bu oran %75'tir. Bütün müşterilerin sepeti aynı büyüklükte olduğunda fark neredeyse kaybolur (%84'e karşı %86).

Yüksek boyutta bir sorun daha vardır: **uzaklıkların yoğunlaşması (concentration of distances)**. Boyut arttıkça bir noktanın en yakın ve en uzak komşusuna olan uzaklıklarının oranı 1'e yaklaşır ve "en yakın" kavramı anlamını yitirir (Beyer ve diğerleri, 1999; ayrıntılar [kNN](#knn) sayfasında). Bu yüzden yüksek boyutlu seyrek veride kNN genellikle zayıftır: deneyde Öklid ile 0,535, kosinüs ile 0,591, TF-IDF ve kosinüs ile 0,647 doğruluk verir ve hepsi lineer modellerin çok gerisindedir. Önerilen yol, önce boyutu indirgemek (aşağıda), sonra kosinüs benzerliği kullanmaktır.

### Sinir ağları

Bir sinir ağında one-hot bir girdi ile ağırlık matrisinin çarpımı $x^\top W$, $W$'nin tek bir satırını seçmekten ibarettir. **Embedding katmanı** tam olarak budur: binlerce sütunlu one-hot vektörü hiç oluşturmadan, kategorinin numarasıyla $W$'nin ilgili satırını okur. Yani derin öğrenme, seyrek kategorik veriyi seyrek bir çarpımın en verimli biçimiyle işler.

**Kısaca:** lineer modeller seyrek veride hem hızlı hem de teorik olarak uygundur, çünkü genelleme boyuta değil paya bağlıdır; L1 ayrıca modeli de seyrekleştirir. Naive Bayes sayı verisinde hızlıdır. Ağaçlar seyrek sütunlarda zayıftır, ama XGBoost ve LightGBM seyrekliği özel algoritmalarla kullanır. Öklid uzaklığı seyrek veride kısa vektörleri komşu seçer; kosinüs ve Jaccard bu sorunu çözer.

## Boyut indirgeme

### TruncatedSVD (LSA)

**TruncatedSVD**, matrisi ortalamasını çıkarmadan, tekil değer ayrıştırmasıyla (SVD) en büyük $k$ bileşene indirgeyen yöntemdir:

$$X \approx U_k\,\Sigma_k\,V_k^\top$$

**Terimler:**
- $U_k$: $n \times k$ matris; $\Sigma_k$ ile çarpıldığında her satırın $k$ boyutlu yeni temsilini verir.
- $\Sigma_k$: en büyük $k$ tekil değeri içeren köşegen matris; her bileşenin verideki ağırlığı.
- $V_k$: $p \times k$ matris; her bileşenin hangi sütunlardan oluştuğu (metinde bir "konu").

Merkezleme yapılmadığı için seyreklik korunur ve yöntem büyük metin koleksiyonlarında çalışır. Metin verisinde bu yönteme **LSA (Latent Semantic Analysis)** denir (Deerwester ve diğerleri, 1990). [PCA](#pca) ile farkı teoriktir: PCA kovaryans matrisini $\Sigma = \frac{1}{n}\tilde{X}^\top\tilde{X}$ ayrıştırır; TruncatedSVD ise merkezlenmemiş ikinci moment matrisini ayrıştırır ve bu matris $\frac{1}{n}X^\top X = \Sigma + \mu\mu^\top$'dir. Ortalama vektörü $\mu$ büyükse ilk bileşen büyük ölçüde ortalamanın yönünü yakalar; sonraki bileşenler PCA'nınkilere benzer. Deneyde 100 bileşen varyansın sadece %27'sini açıklasa da, bu 100 sayıyla eğitilen lojistik regresyon 0,936 doğruluğa ulaşır (5.000 sütunla 0,955).

### Feature hashing

**Feature hashing (hashing trick)**, her sütun adını bir hash fonksiyonuyla sabit sayıda $m$ kovadan birine atayarak boyutu, sözlük oluşturmadan sınırlayan yöntemdir (Weinberger ve diğerleri, 2009). $i$. özelliğin kova hash'i $h(i) \in \{0, \dots, m-1\}$ ve ayrı bir işaret hash'i $\xi(i) \in \{-1, +1\}$ olmak üzere, yeni vektörün $j$. elemanı ve iç çarpımın beklenen değeri şunlardır:

$$\phi_j(x) = \sum_{i:\; h(i) = j} \xi(i)\, x_i, \qquad E\big[\phi(x)^\top \phi(y)\big] = x^\top y$$

**Terimler:**
- $h(i)$: özelliğin hangi kovaya düştüğü; aynı kovaya düşen özellikler toplanır (çakışma).
- $\xi(i)$: rastgele işaret; çakışan özelliklerin ortalamada birbirini götürmesini sağlar.
- Beklenen değer eşitliği: işaret hash'i sayesinde hash'lenmiş vektörlerin iç çarpımı, orijinal iç çarpımın yansız bir tahminidir. Çakışmalar sadece varyansı artırır.

Hashing'in iki büyük avantajı vardır: sözlük saklamak gerekmez, yani bellekte milyonlarca kelimeyi tutmaya gerek kalmaz; ve modelin hiç görmediği yeni bir kategori de bir kovaya düşer. Bedeli çakışmalardır. $u$ farklı özellik $m$ kovaya rastgele dağıtılırsa, bir özelliğin kovasını başka bir özellikle paylaşma olasılığı yaklaşık $1 - e^{-(u-1)/m}$'dir. Deneyde $m = 4.096$ için bu oran 0,420 ölçülür (teori 0,432) ve doğruluk 0,945'tir; $m = 65.536$'da çakışma oranı 0,041'e iner ve doğruluk sözlüklü modelinkiyle aynıdır (0,957). Çakışmaların bu kadar az zarar vermesinin nedeni, çakışan kelimelerin çoğunun zaten nadir ve bilgisiz olmasıdır. scikit-learn'ün `FeatureHasher` sınıfında işaret hash'i varsayılan olarak açıktır (`alternate_sign=True`).

### Random projection

**Random projection**, veriyi rastgele bir matrisle çarparak daha az boyuta indiren ve noktalar arası uzaklıkları yaklaşık olarak koruyan yöntemdir. Dayanağı Johnson–Lindenstrauss lemmasıdır: $n$ noktayı, bütün uzaklıkları $(1 \pm \varepsilon)$ oranında koruyarak $k$ boyuta indirmek için şu kadar boyut yeterlidir (Dasgupta ve Gupta, 2003):

$$k \ge \frac{4 \ln n}{\varepsilon^2/2 - \varepsilon^3/3}$$

**Terimler:**
- $n$: nokta sayısı. Gereken boyut, orijinal boyut sayısına değil, nokta sayısının logaritmasına bağlıdır.
- $\varepsilon$: izin verilen göreli uzaklık hatası; 0,1, uzaklıkların %10'dan fazla bozulmaması demektir.
- $k$: yeni boyut sayısı.

1.000 nokta için $\varepsilon = 0{,}1$'de 5.920, $\varepsilon = 0{,}3$'te 767 boyut yeter. Lemmanın şaşırtıcı yanı, orijinal boyutun 5.000 ya da 5 milyon olmasının önemsiz olmasıdır. **Seyrek random projection**, rastgele matrisin elemanlarının çoğunu sıfır seçer (Achlioptas, 2003; Li, Hastie ve Church, 2006): her eleman $1/(2s)$ olasılıkla $+\sqrt{s/k}$, aynı olasılıkla $-\sqrt{s/k}$ ve geri kalan olasılıkla 0'dır. $s = \sqrt{p}$ seçildiğinde çarpım çok hızlanır ve uzaklık koruma garantisi neredeyse aynı kalır. Deneyde 5.000 boyutlu TF-IDF vektörleri 700 boyuta indirildiğinde uzaklık oranlarının ortalaması 1,001'dir ve %98'i 0,924 ile 1,077 arasında kalır.

### Sparse PCA

Buradaki yöntemler verinin seyrekliğini koruyarak boyut indirger. Bileşenlerin kendisinin seyrek olması, yani her bileşenin az sayıda orijinal sütundan oluşması isteniyorsa [PCA sayfasındaki](#pca) sparse PCA kullanılır; bu yorumlanabilirlik için yapılır, bellek için değil.

**Kısaca:** TruncatedSVD merkezlemeden ayrıştırır ve ilk bileşeni ortalamaya kayabilir; feature hashing sözlüksüz çalışır ve iç çarpımın yansız bir tahminini verir, bedeli çakışmalardır; random projection uzaklıkları JL lemmasıyla korur ve gereken boyut nokta sayısının logaritmasına bağlıdır.

## Öneri sistemlerinde seyreklik ve soğuk başlangıç

Bir kullanıcı-ürün matrisinde seyreklik en uç noktasına ulaşır: milyonlarca kullanıcı ve ürün varken her kullanıcının etkileşimi birkaç düzineyle sınırlıdır. İşbirlikçi filtreleme (collaborative filtering), kullanıcının geçmişinden benzer kullanıcıları ya da ürünleri bulur ve iki sorunla karşılaşır. Birincisi, iki kullanıcının ortak ürünü çok azdır; bu yüzden doğrudan kullanıcı benzerliği güvenilmezdir ve her kullanıcıyı ve ürünü düşük boyutlu bir vektörle temsil eden matris ayrıştırması gibi yöntemler tercih edilir. İkincisi **soğuk başlangıç (cold start)** sorunudur: yeni bir kullanıcının satırı tamamen sıfırdır ve geçmişe dayalı hiçbir yöntem ona öneri yapamaz. Çözüm, geçmiş yerine başka bilgileri kullanmaktır: yeni kullanıcıya önce popüler ürünler önerilir, kayıt sırasında birkaç tercih sorulur ya da ürünlerin ve kullanıcıların özelliklerini (kategori, yaş grubu) kullanan hibrit modeller kurulur. Ayrıntılar [öneri sistemleri](#recsys) sayfasındadır.

## Simülasyon

Simülasyonun iki görünümü var. Bellek görünümünde satır sayısını, sütun sayısını ve satır başına sıfırdan farklı değer sayısını değiştirerek yoğun ve seyrek biçimlerin kapladığı yeri karşılaştırabilirsin. Komşuluk görünümünde 240 müşterinin her biri dört alışveriş zevkinden birine sahiptir ve her müşterinin en yakın 10 komşusunun kaçının aynı zevkte olduğu üç farklı ölçüyle hesaplanır.

<!-- sim -->

Denemeye değer birkaç şey (komşuluk sayıları 10 farklı verinin ortalamasıdır):

- **Bellek:** varsayılan ayarda (1 milyon satır, yaklaşık 31.600 sütun, satır başına 10 değer) yoğun matris 253 GB, CSR 124 MB tutar. Satır sayısını 10 milyona, sütun sayısını 100 bine çıkar: yoğun matris 8 TB olur, CSR 1,2 GB'ta kalır.
- **Sepet büyüklüğü farkı:** fark 0 iken (herkesin sepeti aynı büyüklükte) Öklid, kosinüs ve Jaccard neredeyse aynı saflığı verir (%84, %86, %86). Farkı 1'e çıkar: Öklid %45'e düşer, kosinüs %75'te kalır. Öklid komşularının ortalama sepeti 1,9 üründür, genel ortalama ise 8'dir: Öklid komşuları zevke göre değil, sepetin küçüklüğüne göre seçmektedir. Grafikte bu, soldaki küçük sepetli müşterilerin düşük saflıkla altta toplanmasıyla görülür: ortak ürünü olmayan bu müşteriler için Öklid uzaklığı neredeyse sadece sepet büyüklüğüne bağlıdır.
- **Daha dolu sepetler:** ortalama sepeti 20'ye çıkarınca kosinüs %93'e, Öklid ise sadece %56'ya çıkar. Daha çok ortak ürün iki ölçüye de yardım eder, ama Öklid'in uzunluk sorunu sürer.

## Python ile

Kod, market örneğinin CSR ve CSC dizilerini ve Cem'e uzaklıkları hesaplar; bellek hesabını ve merkezlemenin seyrekliği nasıl bozduğunu gösterir; metne benzeyen 6.000 belgelik bir veride modelleri karşılaştırır; TruncatedSVD, feature hashing ve random projection'ı dener ve son olarak açgözlü bir EFB paketlemesi uygular. scikit-learn 1.10'da `LogisticRegression` düzenlileştirme gücünü `C` yerine `alpha` ile, L1 cezasını da `l1_ratio=1` ile alır.

```python
import numpy as np, pandas as pd, scipy.sparse as sp, time, warnings
from sklearn.preprocessing import StandardScaler, MaxAbsScaler
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction import FeatureHasher
from sklearn.random_projection import johnson_lindenstrauss_min_dim, SparseRandomProjection
from sklearn.naive_bayes import MultinomialNB
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.ensemble import RandomForestClassifier
from sklearn.neighbors import KNeighborsClassifier
from sklearn.feature_extraction.text import TfidfTransformer
from sklearn.model_selection import train_test_split
from sklearn.utils import murmurhash3_32
warnings.filterwarnings("ignore")

# 1) Elle çözülen örnek: 5 müşteri x 6 ürün (süt, ekmek, kahve, çay, mama, deterjan)
X = np.array([[2, 1, 0, 0, 0, 0], [0, 0, 1, 0, 0, 3], [0, 1, 0, 0, 0, 0], [1, 0, 0, 2, 0, 1], [0, 0, 1, 0, 0, 0]])
A = sp.csr_matrix(X)
print("yoğunluk:", A.nnz / np.prod(A.shape))
print("CSR data   :", A.data); print("CSR indices:", A.indices); print("CSR indptr :", A.indptr)
C = A.tocsc(); print("CSC data   :", C.data); print("CSC indices:", C.indices); print("CSC indptr :", C.indptr)
from sklearn.metrics.pairwise import euclidean_distances, cosine_similarity
print("Cem'e Öklid uzaklığı:", np.round(euclidean_distances(X[[2]], X)[0], 2))
print("Cem'e kosinüs benzerliği:", np.round(cosine_similarity(X[[2]], X)[0], 3))

# 2) Bellek: 1 milyon müşteri x 50 bin ürün, müşteri başına ortalama 10 ürün
n, p, nnz = 1_000_000, 50_000, 10_000_000
print(f"\nyoğun float64: {n * p * 8 / 1e9:.0f} GB | CSR (float64 + int32 indeks): {(nnz * (8 + 4) + (n + 1) * 4) / 1e6:.0f} MB")
g = np.random.default_rng(0); k = 1_000_000
R = sp.csr_matrix((g.random(k), (g.integers(0, 100_000, k), g.integers(0, 20_000, k))), shape=(100_000, 20_000)); R.sum_duplicates()
print("rastgele 100.000 x 20.000, yoğunluk 0,0005: CSR baytı", R.data.nbytes + R.indices.nbytes + R.indptr.nbytes, "| yoğun baytı", 100_000 * 20_000 * 8)
try:
    StandardScaler().fit(R)
except Exception as e:
    print("StandardScaler(with_mean=True) hatası:", str(e)[:80], "...")
S = StandardScaler(with_mean=False).fit_transform(R); M = MaxAbsScaler().fit_transform(R)
print("with_mean=False sonrası nnz:", S.nnz, "| MaxAbsScaler sonrası nnz:", M.nnz, "| orijinal nnz:", R.nnz)
sub = R[:500]; dense_centered = sub.toarray() - np.asarray(R.mean(axis=0)).ravel()
print("ilk 500 satır ortalama çıkarılınca sıfır olmayan oranı:", round(np.mean(dense_centered != 0), 4))
R5 = R[:5000, :5000].tocsr(); v = np.random.default_rng(1).normal(size=5000); D = R5.toarray()
t = time.perf_counter(); [R5 @ v for _ in range(20)]; ts = (time.perf_counter() - t) / 20
t = time.perf_counter(); [D @ v for _ in range(20)]; td = (time.perf_counter() - t) / 20
print(f"matris x vektör (5.000 x 5.000): seyrek {ts*1000:.2f} ms, yoğun {td*1000:.1f} ms")

# 3) Metin benzeri veri: iki sınıf, 5000 kelimelik sözlük, belge başına ~60 kelime
rng = np.random.default_rng(7); V, N = 5000, 6000
base = rng.dirichlet(np.full(V, 0.05)); shift = rng.dirichlet(np.full(V, 0.05))
y = rng.integers(0, 2, N); rows = []
for i in range(N):
    w = 0.85 * base + 0.15 * (shift if y[i] else base)
    L = max(5, int(rng.lognormal(np.log(60), 0.8)))
    rows.append(sp.csr_matrix(rng.multinomial(L, w / w.sum())))
Xc = sp.vstack(rows).tocsr(); print(f"\nbelge-kelime matrisi {Xc.shape}, yoğunluk {Xc.nnz / np.prod(Xc.shape):.4f}")
Xtr, Xte, ytr, yte = train_test_split(Xc, y, test_size=0.3, random_state=0)
tf = TfidfTransformer().fit(Xtr); Ttr, Tte = tf.transform(Xtr), tf.transform(Xte)
models = {"Multinomial NB (sayılar)": (MultinomialNB(), Xtr, Xte), "Lojistik L2 (TF-IDF)": (LogisticRegression(alpha=0.1, max_iter=2000), Ttr, Tte),
          "Lojistik L1 (TF-IDF)": (LogisticRegression(alpha=0.1, l1_ratio=1.0, solver="saga", max_iter=5000), Ttr, Tte), "Linear SVM (TF-IDF)": (LinearSVC(C=1), Ttr, Tte),
          "Random forest (TF-IDF)": (RandomForestClassifier(300, n_jobs=-1, random_state=0), Ttr, Tte),
          "kNN k=15 Öklid (sayılar)": (KNeighborsClassifier(15), Xtr, Xte), "kNN k=15 kosinüs (sayılar)": (KNeighborsClassifier(15, metric="cosine"), Xtr, Xte),
          "kNN k=15 kosinüs (TF-IDF)": (KNeighborsClassifier(15, metric="cosine"), Ttr, Tte)}
out = []
for k, (m, a, b) in models.items():
    t = time.perf_counter(); m.fit(a, ytr); acc = (m.predict(b) == yte).mean()
    extra = int((m.coef_ != 0).sum()) if hasattr(m, "coef_") else None
    out.append({"model": k, "doğruluk": round(acc, 3), "süre (s)": round(time.perf_counter() - t, 2), "sıfır olmayan katsayı": extra})
print(pd.DataFrame(out).to_string(index=False))

# 4) Boyut indirgeme: TruncatedSVD (merkezlemez), hashing, random projection
svd = TruncatedSVD(100, random_state=0).fit(Ttr)
print("\nTruncatedSVD 100 bileşen açıklanan varyans:", round(svd.explained_variance_ratio_.sum(), 3))
Z = svd.transform(Ttr); lr = LogisticRegression(max_iter=2000).fit(Z, ytr); print("SVD-100 + lojistik doğruluk:", round(lr.score(svd.transform(Tte), yte), 3))
words = [{f"w{j}": int(c) for j, c in zip(r.indices, r.data)} for r in Xc]
for m in [2 ** 8, 2 ** 10, 2 ** 12, 2 ** 16]:
    H = FeatureHasher(m, input_type="dict").transform(words).tocsr(); Htr, Hte = H[: len(ytr)], H[len(ytr):]
    Htr, Hte, ytr2, yte2 = train_test_split(H, y, test_size=0.3, random_state=0)
    t2 = TfidfTransformer().fit(Htr); acc = LogisticRegression(alpha=0.1, max_iter=2000).fit(t2.transform(Htr), ytr2).score(t2.transform(Hte), yte2)
    used = np.unique(Xc.indices); b = np.array([murmurhash3_32(f"w{j}", positive=True) % m for j in used])
    shared = np.mean(np.bincount(b, minlength=m)[b] > 1)
    print(f"hashing m={m:6d}: doğruluk {acc:.3f}, başka kelimeyle kova paylaşan kelime oranı {shared:.3f} (teori {1 - np.exp(-(len(used) - 1) / m):.3f})")
print("JL en az boyut (n=1000 nokta): eps=0,1 ->", johnson_lindenstrauss_min_dim(1000, eps=0.1), "| eps=0,3 ->", johnson_lindenstrauss_min_dim(1000, eps=0.3))
P = SparseRandomProjection(700, random_state=0).fit(Ttr[:1000]); Q = P.transform(Ttr[:1000])
d0 = euclidean_distances(Ttr[:200]); d1 = euclidean_distances(Q[:200]); mask = d0 > 0
r = d1[mask] / d0[mask]; print(f"seyrek rastgele izdüşüm 5000 -> 700: uzaklık oranı ortalama {r.mean():.3f}, %1-%99 aralığı {np.quantile(r, .01):.3f}-{np.quantile(r, .99):.3f}")

# 5) EFB fikri: birlikte hiç sıfırdan farklı olmayan sütunları tek sütunda topla (açgözlü)
cities = rng.integers(0, 50, 2000); onehot = sp.csr_matrix((np.ones(2000), (np.arange(2000), cities)), shape=(2000, 50)).tocsc()
def greedy_bundles(Xcsc, max_conflict=0):
    nz = [set(Xcsc.indices[Xcsc.indptr[j]:Xcsc.indptr[j + 1]]) for j in range(Xcsc.shape[1])]; bundles = []
    for j in np.argsort([-len(s) for s in nz]):
        for b in bundles:
            if len(b["rows"] & nz[j]) <= max_conflict: b["rows"] |= nz[j]; b["cols"].append(j); break
        else: bundles.append({"rows": set(nz[j]), "cols": [j]})
    return bundles
print("\n50 sütunlu one-hot il değişkeni -> paket sayısı:", len(greedy_bundles(onehot)))
mix = sp.hstack([onehot, sp.csr_matrix((rng.random((2000, 5)) < 0.3).astype(float))]).tocsc()
print("aynı veri + 5 bağımsız seyrek sütun (%30 dolu) -> paket sayısı:", len(greedy_bundles(mix)))
```

Çıktı:

```
yoğunluk: 0.3
CSR data   : [2 1 1 3 1 1 2 1 1]
CSR indices: [0 1 2 5 1 0 3 5 2]
CSR indptr : [0 2 4 5 8 9]
CSC data   : [2 1 1 1 1 1 2 3 1]
CSC indices: [0 3 0 2 1 4 3 1 3]
CSC indptr : [0 2 4 6 7 7 9]
Cem'e Öklid uzaklığı: [2.   3.32 0.   2.65 1.41]
Cem'e kosinüs benzerliği: [0.447 0.    1.    0.    0.   ]

yoğun float64: 400 GB | CSR (float64 + int32 indeks): 124 MB
rastgele 100.000 x 20.000, yoğunluk 0,0005: CSR baytı 12397040 | yoğun baytı 16000000000
StandardScaler(with_mean=True) hatası: Cannot center sparse matrices: pass `with_mean=False` instead. See docstring for ...
with_mean=False sonrası nnz: 999753 | MaxAbsScaler sonrası nnz: 999753 | orijinal nnz: 999753
ilk 500 satır ortalama çıkarılınca sıfır olmayan oranı: 1.0
matris x vektör (5.000 x 5.000): seyrek 0.04 ms, yoğun 4.4 ms

belge-kelime matrisi (6000, 5000), yoğunluk 0.0136
                     model  doğruluk  süre (s)  sıfır olmayan katsayı
  Multinomial NB (sayılar)     0.982      0.00                    NaN
      Lojistik L2 (TF-IDF)     0.955      0.03                 2223.0
      Lojistik L1 (TF-IDF)     0.953      6.07                  605.0
       Linear SVM (TF-IDF)     0.957      0.02                 1962.0
    Random forest (TF-IDF)     0.922      1.86                    NaN
  kNN k=15 Öklid (sayılar)     0.535      0.20                    NaN
kNN k=15 kosinüs (sayılar)     0.591      0.18                    NaN
 kNN k=15 kosinüs (TF-IDF)     0.647      0.18                    NaN

TruncatedSVD 100 bileşen açıklanan varyans: 0.272
SVD-100 + lojistik doğruluk: 0.936
hashing m=   256: doğruluk 0.768, başka kelimeyle kova paylaşan kelime oranı 1.000 (teori 1.000)
hashing m=  1024: doğruluk 0.905, başka kelimeyle kova paylaşan kelime oranı 0.902 (teori 0.896)
hashing m=  4096: doğruluk 0.945, başka kelimeyle kova paylaşan kelime oranı 0.420 (teori 0.432)
hashing m= 65536: doğruluk 0.957, başka kelimeyle kova paylaşan kelime oranı 0.041 (teori 0.035)
JL en az boyut (n=1000 nokta): eps=0,1 -> 5920 | eps=0,3 -> 767
seyrek rastgele izdüşüm 5000 -> 700: uzaklık oranı ortalama 1.001, %1-%99 aralığı 0.924-1.077

50 sütunlu one-hot il değişkeni -> paket sayısı: 1
aynı veri + 5 bağımsız seyrek sütun (%30 dolu) -> paket sayısı: 6
```

Sonuçlar teorik beklentilerle örtüşür. Merkezleme sıfırdan farklı hücrelerin oranını 1'e çıkarır ve scikit-learn bunu reddeder; `with_mean=False` ve `MaxAbsScaler` sıfırdan farklı değer sayısını hiç değiştirmez. Naive Bayes, L2'li lojistik regresyon ve lineer SVM saniyenin onda birinden kısa sürede eğitilir ve en yüksek doğruluğu verir; L1'li lojistik regresyon, kullandığı saga çözücüsü yüzünden birkaç saniye sürer; random forest daha yavaştır ve geride kalır; kNN'de kosinüs Öklid'den iyidir, ama yüksek boyutta ikisi de zayıftır. Hashing'de ölçülen çakışma oranı $1 - e^{-(u-1)/m}$ formülünü tutturur.

**Kısaca:** seyrek veride lineer modeller ve Naive Bayes hem en hızlı hem de en doğru seçeneklerdir; seyrekliği koruyan ölçekleme ve kosinüs benzerliği kullanılmalı, boyut indirgeme için merkezlemeyen yöntemler seçilmelidir.

## Sık görülen sorunlar ve nasıl çözülür?

- **Bellek bir anda patlıyor.** Genellikle bir adım matrisi sessizce yoğunlaştırmıştır: `.toarray()`, ortalama çıkarma, `X + 1` gibi bir işlem ya da seyrek girdiyi kabul etmeyip yoğun matrise çeviren bir model. *Çözüm:* her adımdan sonra `scipy.sparse.issparse(X)` ve `X.nnz` değerlerini kontrol et, $f(0) = 0$ olmayan dönüşümlerden kaçın ve seyrek girdiyi destekleyen modelleri seç.
- **Gözlenmemiş değerleri sıfır saymak.** Puan matrisinde boş hücreler sıfır kabul edilirse tahminler sıfıra çekilir. *Çözüm:* kaybı sadece gözlenen hücrelerde hesapla; örtük geri bildirimde sıfırlara düşük güven ağırlığı ver.
- **Çok fazla nadir sütun.** Model az geçen kelimeleri ya da ürünleri ezberler. *Çözüm:* `min_df` gibi bir eşikle nadir sütunları ele, L2 ya da L1 düzenlileştirme kullan ya da sütun sayısını hashing ile sınırla.
- **Öklid uzaklığı anlamsız komşular buluyor.** Seyrek veride en yakın komşular kısa vektörler olur. *Çözüm:* kosinüs ya da Jaccard benzerliği kullan, satırları normalleştir veya önce TruncatedSVD ile boyutu indirge.
- **Ağaç modelleri yavaş ve zayıf.** Binlerce seyrek sütun ağaçlar için verimsizdir. *Çözüm:* lineer bir model dene; boosting gerekiyorsa seyrekliği destekleyen XGBoost ya da LightGBM kullan (EFB one-hot sütunları paketler); kategorik değişkenleri one-hot yerine kütüphanenin kendi kategorik desteğiyle ver.
- **CSR'ye tek tek değer eklemek çok yavaş.** Her ekleme dizileri kaydırır. *Çözüm:* matrisi COO ya da LIL formatında kur, sonra bir kez `tocsr()` ile dönüştür; satır işlemleri için CSR, sütun işlemleri için CSC seç.
- **Hashing'de açıklanamayan özellikler.** Bir kovanın hangi kelimelerden geldiği bilinmez. *Çözüm:* yorumlanabilirlik önemliyse sözlüklü vektörleştirme kullan; hashing gerekiyorsa $m$'yi büyük seç ve kova ile kelime eşleşmesini bir örneklemde kaydet.
- **Yeni kullanıcı ve ürünler (soğuk başlangıç).** Satırı boş olan birine geçmişe dayalı öneri yapılamaz. *Çözüm:* popülerliği, kayıt sırasında sorulan tercihleri ve içerik özelliklerini kullanan hibrit modeller kur.

## Kendini sına

<details><summary>1. Bir matrisin 10.000 satırı, 2.000 sütunu ve 60.000 sıfırdan farklı değeri var. Yoğunluk nedir? float64 ve int32 ile CSR kaç bayt tutar, yoğun matris kaç bayt?</summary>

Yoğunluk $60.000 / (10.000 \times 2.000) = 0{,}003$. CSR: $60.000 \times 12 + 10.001 \times 4 = 720.000 + 40.004 = 760.004$ bayt, yani yaklaşık 0,76 MB. Yoğun matris: $10.000 \times 2.000 \times 8 = 160.000.000$ bayt, yani 160 MB. CSR yaklaşık 210 kat küçüktür.
</details>

<details><summary>2. CSR dizileri data = [5, 1, 4], indices = [2, 0, 2], indptr = [0, 1, 1, 3]. Üç sütunlu matrisi yaz.</summary>

İlk satır `data[0:1]` = [5], sütunu 2: [0, 0, 5]. İkinci satırda `indptr[1] = indptr[2] = 1` olduğu için satır boştur: [0, 0, 0]. Üçüncü satır `data[1:3]` = [1, 4], sütunları 0 ve 2: [1, 0, 4].
</details>

<details><summary>3. Seyrek bir matrise log1p, kare alma, x + 1 ve ortalama çıkararak standartlaştırma uygulanacak. Hangileri seyrekliği korur?</summary>

$\log(1 + 0) = 0$ ve $0^2 = 0$ olduğu için log1p ve kare alma seyrekliği korur. $0 + 1 = 1$ ve $(0 - \mu)/\sigma \ne 0$ olduğu için x + 1 ve ortalama çıkararak standartlaştırma seyrekliği bozar.
</details>

<details><summary>4. Bir müşterinin vektör uzunluğu 1. Onunla hiç ortak ürünü olmayan ikinci bir müşterinin uzunluğu da 1. Onunla bir ürünü paylaşan (iç çarpım 1) üçüncü müşterinin uzunluğu ise 3. Öklid uzaklığına göre ilk müşterinin komşusu hangisidir?</summary>

İkinci müşteriye uzaklık $\sqrt{1 + 1 - 0} = 1{,}41$, üçüncüye $\sqrt{1 + 9 - 2} = 2{,}83$'tür. Öklid, hiç ortak ürünü olmayan ikinci müşteriyi seçer. Kosinüs benzerliği ise ikinciye 0, üçüncüye $1/3 = 0{,}33$ verir ve ortak ürünü olan müşteriyi seçer.
</details>

<details><summary>5. TruncatedSVD'nin ilk bileşeninde neden çoğu zaman bütün sütunların ağırlığı aynı işaretlidir?</summary>

TruncatedSVD merkezlemez ve $\frac{1}{n}X^\top X = \Sigma + \mu\mu^\top$ matrisini ayrıştırır. Sayı ya da TF-IDF verisinde bütün değerler pozitiftir ve ortalama vektörü $\mu$ büyüktür; bu yüzden en büyük yön çoğunlukla $\mu$'nün yönüdür. Bu bileşen "genel etkinlik düzeyi" gibi okunur; asıl yapı sonraki bileşenlerdedir.
</details>

<details><summary>6. 20.000 farklı kelimeyi $m = 2^{14} = 16.384$ kovaya hash'lersen, bir kelimenin başka bir kelimeyle kova paylaşma olasılığı yaklaşık nedir?</summary>

$1 - e^{-(20.000 - 1)/16.384} = 1 - e^{-1{,}22} \approx 0{,}70$. Kelimelerin yaklaşık %70'i başka bir kelimeyle kova paylaşır. Buna rağmen doğruluk çoğu zaman az etkilenir, çünkü çakışan kelimelerin çoğu nadirdir ve işaret hash'i çakışmaların etkisini ortalamada sıfırlar.
</details>

<details><summary>7. One-hot kodlanmış 81 il sütunu LightGBM'in EFB yöntemiyle kaç pakete indirilebilir? Neden?</summary>

Tek bir pakete. Her satırda sadece bir il sütunu 1'dir, yani hiçbir iki sütun aynı satırda birlikte sıfırdan farklı değildir. Böyle birbirini dışlayan sütunlar, değerleri farklı aralıklara kaydırılarak tek bir sütunda kayıpsız saklanabilir.
</details>

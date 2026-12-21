## Bu konu neden var?

**Karışım modeli (mixture model)**, verinin birkaç farklı alt gruptan geldiğini ve her alt grubun kendi olasılık dağılımına sahip olduğunu varsayan bir olasılık modelidir. Verideki her örneğin hangi alt gruptan geldiği bilinmez; model, alt grupların dağılımlarını ve her örneğin hangi gruptan gelmiş olabileceğini birlikte tahmin eder.

**Gaussian karışım modeli (Gaussian Mixture Model, GMM)**, her alt grubun bir normal (Gaussian) dağılımla temsil edildiği karışım modelidir. Her **bileşen (component)** üç şeyle tanımlanır: bir ortalama (grubun merkezi), bir kovaryans matrisi (grubun ne kadar yayıldığı ve hangi yöne uzandığı) ve bir ağırlık (verinin ne kadarının bu gruptan geldiği). GMM, kümelemede kullanıldığında her örneğe tek bir küme yerine her kümeye ait olma **olasılığını** verir; buna **yumuşak atama (soft assignment)** denir.

[K-Means](#kmeans) ile karşılaştırınca GMM'in iki üstünlüğü vardır. Birincisi, K-Means bütün kümeleri aynı büyüklükte daireler gibi görür; GMM ise her bileşen için ayrı bir kovaryans öğrendiği için eğik, uzamış ve farklı büyüklükteki kümeleri de modelleyebilir. İkincisi, K-Means her örneği kesin olarak bir kümeye koyar; GMM ise iki kümenin arasındaki bir örnek için "%60 birinci, %40 ikinci küme" diyebilir. Bu belirsizlik bilgisi karar verirken çoğu zaman en az kümenin kendisi kadar değerlidir.

GMM kümelemenin yanında bir **yoğunluk tahmini** yöntemidir: verinin olasılık dağılımını öğrendiği için her yeni örneğin ne kadar olağan olduğunu söyleyebilir. Bu yüzden bir bankada olağan dışı işlemleri işaretlemek gibi [anomali tespiti](#anomali-istatistik) görevlerinde, ses işlemede konuşmacı tanımada ve görüntü işlemede sabit arka planı hareketli nesnelerden ayırmada kullanılır.

**Kısaca:** GMM veriyi birkaç normal dağılımın karışımı olarak modeller; K-Means'ten farklı olarak eğik ve farklı büyüklükteki kümeleri yakalar ve her örnek için kümelere ait olma olasılıkları verir.

## Model: birkaç normal dağılımın toplamı

Önce tek boyutlu bir örnekle başlayalım. Bir kurye uygulamasında teslim sürelerinin histogramına baktığımızda iki tepe görüyoruz: biri 25 dakika civarında, diğeri 50 dakika civarında. Bunun nedeni muhtemelen iki tür siparişin karışmasıdır: aynı semtteki teslimatlar ve semtler arası teslimatlar. Hiçbir siparişte türü yazmıyor, ama verinin dağılımı iki normal dağılımın toplamına çok benziyor. GMM tam olarak bu toplamı tahmin eder:

$$p(x) = \sum_{k=1}^{K} \pi_k\,\mathcal{N}(x \mid \mu_k, \Sigma_k)$$

**Terimler:**
- $p(x)$: modelin $x$ noktası için verdiği olasılık yoğunluğu; $x$ ne kadar olağan bir değerse o kadar büyüktür.
- $K$: bileşen sayısı.
- $\pi_k$: $k$. bileşenin ağırlığı (karışım oranı); verinin hangi oranda bu bileşenden geldiği. Ağırlıklar sıfırdan büyüktür ve toplamları 1'dir.
- $\mathcal{N}(x \mid \mu_k, \Sigma_k)$: ortalaması $\mu_k$, kovaryansı $\Sigma_k$ olan normal dağılımın $x$'teki yoğunluğu.
- $\mu_k$: $k$. bileşenin ortalaması, yani merkezi.
- $\Sigma_k$: $k$. bileşenin kovaryans matrisi. Tek boyutta bu sadece varyanstır ($\sigma_k^2$); iki ve daha fazla boyutta, bileşenin hangi yöne ne kadar uzandığını gösteren bir elipsi tanımlar.

Tek boyutta normal dağılımın yoğunluğu şudur:

$$\mathcal{N}(x \mid \mu, \sigma) = \frac{1}{\sigma\sqrt{2\pi}}\exp\!\left(-\frac{(x-\mu)^2}{2\sigma^2}\right)$$

**Terimler:**
- $\mu$: dağılımın ortalaması; yoğunluk en büyük değerini burada alır.
- $\sigma$: standart sapma; dağılımın genişliği. Değerlerin yaklaşık %68'i $\mu \pm \sigma$, %95'i $\mu \pm 2\sigma$ aralığındadır.
- $\exp(\cdot)$: $e$ sayısının üssü; $x$ ortalamadan uzaklaştıkça hızla küçülür.

**Kısaca:** GMM, verinin yoğunluğunu ağırlıklı normal dağılımların toplamı olarak yazar; her bileşenin bir merkezi, bir yayılımı ve bir ağırlığı vardır.

## Sorumluluk: bir noktanın her bileşene ait olma olasılığı

Model kurulduktan sonra bir noktanın hangi bileşenden gelmiş olabileceği Bayes kuralıyla hesaplanır. Bu olasılığa **sorumluluk (responsibility)** denir: $k$. bileşenin $i$. noktayı "açıklamaktan ne kadar sorumlu" olduğunu gösterir.

$$\gamma_{ik} = \frac{\pi_k\,\mathcal{N}(x_i \mid \mu_k, \Sigma_k)}{\sum_{j=1}^{K} \pi_j\,\mathcal{N}(x_i \mid \mu_j, \Sigma_j)}$$

**Terimler:**
- $\gamma_{ik}$: $i$. noktanın $k$. bileşenden gelmiş olma olasılığı. Her nokta için bütün bileşenler üzerinden toplamı 1'dir.
- Pay: $k$. bileşenin ağırlığı ile o bileşenin noktadaki yoğunluğunun çarpımı; bu bileşenin noktayı ne kadar iyi açıkladığı.
- Payda: aynı çarpımın bütün bileşenler üzerinden toplamı; olasılıkların toplamını 1 yapan bölendir.

Teslim süresi örneğinde 27 dakikalık bir sipariş, 25 dakika civarındaki dar bileşene çok yakın olduğu için büyük olasılıkla aynı semt teslimatıdır; 38 dakikalık bir sipariş ise iki bileşenin arasında kalır ve iki bileşene de anlamlı bir olasılık verilir. K-Means bu ikinci siparişi de kesin olarak bir kümeye koyardı.

**Kısaca:** sorumluluk, bir noktanın her bileşene ait olma olasılığıdır; bileşenin ağırlığı ile o noktadaki yoğunluğunun çarpımının, aynı çarpımların toplamına oranıdır.

## EM algoritması: tavuk mu yumurta mı?

GMM'i eğitmenin zorluğu şudur: noktaların hangi bileşenden geldiğini bilseydik her bileşenin ortalamasını ve varyansını kolayca hesaplardık; bileşenleri bilseydik de noktaların sorumluluklarını hesaplardık. İkisini de bilmiyoruz. **EM (Expectation-Maximization) algoritması**, gözlenmeyen (gizli) değişkenler içeren modellerde bu döngüyü kıran genel bir tahmin yöntemidir: bilinmeyenlerden birini tahmin edip diğerini ona göre günceller ve bunu sırayla tekrarlar (Dempster, Laird ve Rubin, 1977).

GMM için EM iki adımı tekrarlar:

**E adımı (expectation):** mevcut bileşenlerle her noktanın sorumluluklarını $\gamma_{ik}$ yukarıdaki formülle hesaplar.

**M adımı (maximization):** her bileşeni, noktaların sorumluluklarla ağırlıklandırılmış ortalaması olarak yeniden hesaplar:

$$N_k = \sum_{i=1}^{n}\gamma_{ik}, \qquad \pi_k = \frac{N_k}{n}, \qquad \mu_k = \frac{1}{N_k}\sum_{i=1}^{n}\gamma_{ik}\,x_i, \qquad \Sigma_k = \frac{1}{N_k}\sum_{i=1}^{n}\gamma_{ik}\,(x_i-\mu_k)(x_i-\mu_k)^{\top}$$

**Terimler:**
- $N_k$: $k$. bileşene düşen "etkin nokta sayısı"; sorumlulukların toplamı. Kesirli olabilir.
- $n$: toplam nokta sayısı.
- $\pi_k$: yeni ağırlık; bileşenin payı.
- $\mu_k$: yeni ortalama; her nokta bu bileşene ait olma olasılığı kadar katkı yapar.
- $\Sigma_k$: yeni kovaryans; noktaların yeni ortalamadan sapmalarının yine sorumluluklarla ağırlıklandırılmış ortalaması. Tek boyutta $\sigma_k^2 = \frac{1}{N_k}\sum_i \gamma_{ik}(x_i-\mu_k)^2$'dir.
- $(\cdot)^{\top}$: transpoz; bir sütun vektörü satır vektörüne çevirir. Bir sütun ile bir satırın çarpımı bir matris verir.

K-Means'teki iki adımla benzerlik açıktır. K-Means'in atama adımı E adımına, merkez güncelleme adımı M adımına karşılık gelir. Fark, K-Means'in her noktayı tek bir kümeye tamamen (1 ya da 0 ağırlıkla) vermesi, EM'in ise her noktayı bileşenler arasında olasılıklarına göre paylaştırmasıdır.

EM'in önemli bir özelliği, her adımda verinin **log-olabilirliğini** ($\sum_i \log p(x_i)$, modelin veriyi ne kadar iyi açıkladığının ölçüsü) hiç düşürmemesidir. Bu yüzden algoritma her zaman bir yere yakınsar; ama K-Means gibi bulduğu nokta bir yerel optimumdur ve başlangıca bağlıdır.

**Kısaca:** EM, sorumlulukları hesaplama (E) ve bileşenleri bu sorumluluklarla ağırlıklı ortalamalar olarak güncelleme (M) adımlarını tekrarlar; log-olabilirlik her adımda artar ya da aynı kalır ve algoritma bir yerel optimumda durur.

## EM neden bu formülleri verir? Türetme

Bu bölüm, EM adımlarının nereden geldiğini ve neden log-olabilirliği hiç düşürmediğini adım adım gösterir. Sezgiyi yukarıda verdik; burada aynı sonuca matematikle ulaşıyoruz.

### 1. Amaç: en çok olabilirlik ve neden doğrudan çözülemiyor?

GMM'in parametrelerini ($\theta = \{\pi_k, \mu_k, \Sigma_k\}$) **en çok olabilirlik (maximum likelihood)** ilkesiyle tahmin ederiz: verinin gözlenme olasılığını en büyük yapan parametreleri ararız. Örnekler bağımsız kabul edildiği için log-olabilirlik her örneğin log-yoğunluğunun toplamıdır:

$$\ell(\theta) = \sum_{i=1}^{n} \log \sum_{k=1}^{K} \pi_k\,\mathcal{N}(x_i \mid \mu_k, \Sigma_k)$$

**Terimler:**
- $\ell(\theta)$: log-olabilirlik; parametreler veriyi ne kadar iyi açıklıyorsa o kadar büyüktür.
- $\theta$: modelin bütün parametreleri.
- İçteki toplam: bir örneğin karışım yoğunluğu $p(x_i)$.

Tek bir normal dağılımda logaritma üssü yok eder ve türevi sıfıra eşitleyince ortalama ve varyans için kapalı formüller çıkar. Burada ise logaritmanın içinde bir **toplam** vardır; $\log$ toplamın içine giremez ve türev sıfıra eşitlenince her parametre diğer bütün parametrelere bağlı karmaşık denklemler oluşur. Kapalı bir çözüm yoktur.

### 2. Gizli değişkeni eklemek problemi kolaylaştırır

Her örneğin hangi bileşenden geldiğini gösteren bir **gizli değişken** $z_i$ düşünelim: $z_{ik} = 1$ ise $i$. örnek $k$. bileşenden gelmiştir, diğer bileşenler için $z_{ij} = 0$'dır. $z$ bilinseydi **tam veri log-olabilirliği** şöyle olurdu:

$$\ell_c(\theta) = \sum_{i=1}^{n}\sum_{k=1}^{K} z_{ik}\Big[\log \pi_k + \log \mathcal{N}(x_i \mid \mu_k, \Sigma_k)\Big]$$

**Terimler:**
- $\ell_c(\theta)$: hem $x$'in hem de $z$'nin bilindiği durumdaki log-olabilirlik.
- $z_{ik}$: $i$. örnek $k$. bileşenden geliyorsa 1, gelmiyorsa 0.

Bu ifadede logaritma artık toplamın dışında değil, her terimin içindedir. Her bileşen yalnızca kendi örnekleriyle ilgilenir; bu yüzden her bileşenin ortalaması kendi örneklerinin ortalaması, kovaryansı kendi örneklerinin kovaryansı, ağırlığı da kendi örneklerinin oranı olur. Sorun, $z$'yi bilmememizdir.

### 3. Jensen eşitsizliği ile bir alt sınır

Bilinmeyen $z$ yerine, her örnek için bileşenler üzerinde herhangi bir olasılık dağılımı $q_{ik}$ seçelim ($q_{ik} \ge 0$, $\sum_k q_{ik} = 1$). Logaritmanın içini $q_{ik}$ ile çarpıp bölersek ve logaritmanın içbükey (concave) olmasından gelen **Jensen eşitsizliğini** ($\log \sum_k q_k a_k \ge \sum_k q_k \log a_k$) uygularsak:

$$\log \sum_{k} \pi_k\,\mathcal{N}(x_i \mid \mu_k, \Sigma_k) = \log \sum_{k} q_{ik}\,\frac{\pi_k\,\mathcal{N}(x_i \mid \mu_k, \Sigma_k)}{q_{ik}} \;\ge\; \sum_{k} q_{ik}\,\log \frac{\pi_k\,\mathcal{N}(x_i \mid \mu_k, \Sigma_k)}{q_{ik}}$$

**Terimler:**
- $q_{ik}$: $i$. örneğin $k$. bileşenden geldiğine dair seçtiğimiz bir olasılık; henüz serbesttir.
- Sağ taraf: log-olabilirliğin bir **alt sınırıdır**; her $q$ seçimi için geçerlidir. Bütün örnekler üzerinden toplamına $\mathcal{B}(q, \theta)$ diyelim.

Jensen eşitsizliğinde eşitlik, logaritmanın içindeki oran bütün $k$'lar için aynı olduğunda sağlanır. Bu da $q_{ik}$'nın $\pi_k\,\mathcal{N}(x_i \mid \mu_k, \Sigma_k)$ ile orantılı olması, yani tam olarak **sorumluluk** $\gamma_{ik}$'ya eşit olması demektir. Demek ki E adımı keyfi bir sezgi değildir: mevcut parametrelerde alt sınırı log-olabilirliğe **dokunduran** tek $q$ seçimidir.

### 4. M adımı: alt sınırı parametrelere göre en büyük yapmak

$q = \gamma$ sabitlendiğinde alt sınırın parametrelere bağlı kısmı şudur:

$$\mathcal{Q}(\theta) = \sum_{i=1}^{n}\sum_{k=1}^{K} \gamma_{ik}\Big[\log \pi_k + \log \mathcal{N}(x_i \mid \mu_k, \Sigma_k)\Big]$$

Bu, tam veri log-olabilirliğinde bilinmeyen $z_{ik}$'nın yerine onun beklenen değeri $\gamma_{ik}$'nın konmuş halidir (adındaki "expectation" buradan gelir). Logaritma yine terimlerin içindedir ve her parametre ayrı ayrı en büyük yapılabilir:

- **Ortalama:** $\log \mathcal{N}$'nin $\mu_k$'ya göre türevi $\Sigma_k^{-1}(x_i - \mu_k)$'dir. $\sum_i \gamma_{ik}\,\Sigma_k^{-1}(x_i - \mu_k) = 0$ denklemi $\mu_k = \sum_i \gamma_{ik} x_i / N_k$ verir: sorumluluklarla ağırlıklı ortalama.
- **Kovaryans:** aynı işlem $\Sigma_k$'ya göre yapıldığında $\Sigma_k = \frac{1}{N_k}\sum_i \gamma_{ik}(x_i-\mu_k)(x_i-\mu_k)^{\top}$ çıkar: ağırlıklı kovaryans.
- **Ağırlıklar:** $\pi_k$'lar toplamı 1 olacak şekilde kısıtlıdır. [Lagrange çarpanıyla](#kisitli-opt) $\sum_k N_k \log \pi_k + \lambda(1 - \sum_k \pi_k)$ ifadesinin türevi sıfıra eşitlenince $N_k / \pi_k = \lambda$ bulunur; kısıttan $\lambda = n$ ve $\pi_k = N_k / n$ çıkar.

Bunlar, yukarıda verdiğimiz M adımı formüllerinin tam olarak kendisidir.

### 5. Log-olabilirlik neden hiç düşmez?

Eski parametreler $\theta^{\text{eski}}$ ve yeni parametreler $\theta^{\text{yeni}}$ olsun. Üç adımlı bir zincir kurulur:

$$\ell(\theta^{\text{yeni}}) \;\ge\; \mathcal{B}(\gamma, \theta^{\text{yeni}}) \;\ge\; \mathcal{B}(\gamma, \theta^{\text{eski}}) \;=\; \ell(\theta^{\text{eski}})$$

İlk eşitsizlik, $\mathcal{B}$'nin her $q$ için bir alt sınır olmasından gelir. İkincisi, M adımının $\mathcal{B}$'yi $\theta$'ya göre en büyük yapmasından gelir. Son eşitlik ise E adımının alt sınırı eski parametrelerde log-olabilirliğe dokundurmasından gelir. Bu yüzden EM her turda log-olabilirliği artırır ya da aynı bırakır. Ancak bu zincir sadece yerel bir iyileşme garantisi verir; EM'in en iyi (global) çözümü bulacağını söylemez.

### 6. En çok olabilirliğin bir tuzağı: tek noktaya çöken bileşen

GMM'de en çok olabilirlik probleminin aslında sonlu bir en büyük değeri yoktur. Bir bileşenin ortalaması tam bir veri noktasının üzerine gelir ve varyansı sıfıra giderse, o noktadaki yoğunluk $1/(\sigma\sqrt{2\pi})$ sonsuza gider ve log-olabilirlik de sınırsız büyür (Bishop, 2006, bölüm 9.2.1). Bu tür bir çözüm veriyi açıklamaz, sadece tek bir noktayı ezberler. Pratikte bu durum, kovaryansın köşegenine küçük bir değer eklenerek (scikit-learn'de `reg_covar`) ya da parametrelere önsel dağılım koyan Bayesian yaklaşımla engellenir.

Bir diğer teorik ayrıntı **etiket değişimidir (label switching)**: bileşenlerin numaraları yer değiştirse de model aynıdır. Bu yüzden aynı veride iki farklı çalıştırmanın "1. bileşen"i farklı gruplar olabilir; bileşenleri numarayla değil, ortalamalarıyla eşleştirmek gerekir.

**Kısaca:** log içindeki toplam yüzünden GMM'in en çok olabilirlik çözümü kapalı formda bulunamaz. EM, Jensen eşitsizliğiyle bir alt sınır kurar; E adımı bu sınırı log-olabilirliğe dokundurur (sorumlulukları hesaplar), M adımı sınırı parametrelere göre en büyük yapar (ağırlıklı ortalamalar). Bu yapı log-olabilirliğin hiç düşmemesini garanti eder, ama global optimumu garanti etmez.

## Çözümlü örnek: altı teslim süresi, bir EM turu

Altı siparişin teslim süreleri 22, 25, 28, 45, 50 ve 53 dakika. İki bileşenle başlıyoruz ve bilerek kötü bir başlangıç seçiyoruz: $\mu_1 = 20$, $\mu_2 = 40$, iki bileşenin de standart sapması $\sigma = 10$, ağırlıkları $\pi_1 = \pi_2 = 0{,}5$.

**E adımı.** Her sipariş için iki bileşenin ağırlıklı yoğunluğunu ve sorumluluklarını hesaplıyoruz. Örneğin 22 dakika için birinci bileşenin yoğunluğu $\frac{1}{10\sqrt{2\pi}}\exp\!\left(-\frac{(22-20)^2}{200}\right) = 0{,}0399 \times 0{,}980 = 0{,}0391$'dir; ağırlıkla çarpılınca $0{,}0196$ olur. İkinci bileşen için aynı hesap $0{,}0040$ verir. Sorumluluk $\gamma_{11} = 0{,}0196 / (0{,}0196 + 0{,}0040) = 0{,}83$'tür.

| Süre (dk) | $\pi_1\,\mathcal{N}(x \mid 20, 10)$ | $\pi_2\,\mathcal{N}(x \mid 40, 10)$ | $\gamma_{i1}$ | $\gamma_{i2}$ |
|---|---|---|---|---|
| 22 | 0,01955 | 0,00395 | 0,832 | 0,168 |
| 25 | 0,01760 | 0,00648 | 0,731 | 0,269 |
| 28 | 0,01448 | 0,00971 | 0,599 | 0,401 |
| 45 | 0,00088 | 0,01760 | 0,047 | 0,953 |
| 50 | 0,00022 | 0,01210 | 0,018 | 0,982 |
| 53 | 0,00009 | 0,00857 | 0,010 | 0,990 |

28 dakikalık sipariş henüz kararsızdır: ikinci bileşenin merkezi 40'ta olduğu için ona da %40 olasılık verilir.

**M adımı.** Birinci bileşenin etkin nokta sayısı $N_1 = 0{,}832 + 0{,}731 + 0{,}599 + 0{,}047 + 0{,}018 + 0{,}010 = 2{,}237$, ikincisininki $N_2 = 6 - 2{,}237 = 3{,}763$'tür. Yeni ağırlıklar $\pi_1 = 2{,}237/6 = 0{,}373$ ve $\pi_2 = 0{,}627$'dir. Yeni ortalama, süreleri sorumluluklarla ağırlıklandırarak bulunur:

$$\mu_1 = \frac{0{,}832 \cdot 22 + 0{,}731 \cdot 25 + 0{,}599 \cdot 28 + 0{,}047 \cdot 45 + 0{,}018 \cdot 50 + 0{,}010 \cdot 53}{2{,}237} = \frac{56{,}9}{2{,}237} = 25{,}44$$

Aynı hesapla $\mu_2 = 44{,}14$, $\sigma_1 = 4{,}75$ ve $\sigma_2 = 10{,}28$ çıkar. Birinci bileşen sola, kısa teslimatların ortasına kaydı ve daraldı; ikinci bileşen sağa kaydı. Log-olabilirlik $-24{,}34$'ten $-22{,}03$'e yükseldi.

**Sonraki turlar.** İkinci turda 28 dakikalık siparişin birinci bileşene ait olma olasılığı 0,79'a, üçüncü turda 0,93'e çıkar. Algoritma yakınsadığında bileşenler $\mu_1 = 25$, $\sigma_1 = 2{,}45$ ve $\mu_2 = 49{,}33$, $\sigma_2 = 3{,}30$ olur; ağırlıklar 0,5 ve 0,5, log-olabilirlik $-18{,}94$'tür. Bu örnekte iki grup birbirinden çok ayrık olduğu için son durumda bütün sorumluluklar 0 ya da 1'e yakındır ve sonuç K-Means ile aynıdır. Gruplar üst üste binseydi sorumluluklar ara değerlerde kalırdı.

**Kısaca:** tek bir EM turunda kötü başlangıç noktaları verinin iki grubuna doğru kaydı; birkaç turda bileşenler iki teslimat türünü ayrı ayrı yakaladı.

## Kovaryans türleri

İki ve daha fazla boyutta her bileşenin kovaryans matrisi bir elipsi tanımlar. Matrisin ne kadar serbest olduğu, hem modelin esnekliğini hem de tahmin edilmesi gereken parametre sayısını belirler. scikit-learn dört seçenek sunar:

| Tür | Bileşenin şekli | Bileşen başına kovaryans parametresi ($d$ boyutta) | $d = 2$ | $d = 50$ |
|---|---|---|---|---|
| `full` | Her bileşen kendi eğik ve uzamış elipsi | $d(d+1)/2$ | 3 | 1275 |
| `tied` | Bütün bileşenler aynı elipsi paylaşır | $d(d+1)/2$ (bir kez, toplamda) | 3 | 1275 |
| `diag` | Eksenlere paralel elips | $d$ | 2 | 50 |
| `spherical` | Daire (her yönde aynı yayılım) | 1 | 1 | 1 |

`full` en esnek seçenektir ama boyut arttıkça parametre sayısı boyutun karesiyle büyür; 50 boyutlu veride tek bir bileşen için 1275 kovaryans değeri tahmin etmek gerekir ve az veriyle bu tahmin güvenilmez olur. Böyle durumlarda `diag` ya da önce [PCA](#pca) ile boyut indirgemek daha sağlamdır. `tied`, kümelerin aynı şekle sahip olduğu ama farklı yerlerde durduğu durumlarda hem esnek hem tasarrufludur.

**GMM ve K-Means'in ilişkisi.** Bütün bileşenlerin aynı ve küçük bir varyansla `spherical` olduğu, ağırlıklarının da eşit olduğu bir GMM düşünelim. Varyans sıfıra yaklaştıkça bir noktanın en yakın merkeze ait olma olasılığı 1'e, diğerlerine ait olma olasılığı 0'a gider; sorumluluklar kesin atamalara dönüşür ve EM, K-Means'in ta kendisi olur (Bishop, 2006, bölüm 9.3.2). Bu yüzden K-Means, GMM'in en kısıtlı ve "sert" bir sınır durumu olarak görülebilir.

**Kısaca:** kovaryans türü bileşenlerin şeklini belirler; `full` en esnek ama en çok parametreli, `spherical` en kısıtlı seçenektir. Eşit ve sıfıra yaklaşan varyanslı `spherical` bir GMM, K-Means'e dönüşür.

## Bileşen sayısı nasıl seçilir?

Bileşen sayısı arttıkça log-olabilirlik neredeyse her zaman artar, çünkü daha fazla bileşen veriye daha yakın uyar. Bu yüzden log-olabilirliğin kendisiyle $K$ seçilemez; modelin karmaşıklığını cezalandıran bir ölçüt gerekir. En yaygın iki ölçüt BIC ve AIC'dir:

$$\text{BIC} = -2\,\log \hat{L} + p\,\log n, \qquad \text{AIC} = -2\,\log \hat{L} + 2p$$

**Terimler:**
- $\log \hat{L}$: modelin eğitim verisindeki en yüksek log-olabilirliği.
- $p$: modeldeki serbest parametre sayısı (ortalamalar, kovaryans değerleri ve $K-1$ ağırlık).
- $n$: örnek sayısı.
- $\log n$: BIC'in parametre başına cezası. $n > 7$ olduğunda $\log n > 2$ olduğu için BIC, AIC'den daha ağır ceza verir ve genellikle daha az bileşen seçer.

İki ölçütte de en küçük değeri veren $K$ seçilir. BIC, gerçek model adaylar arasındaysa örnek sayısı arttıkça doğru $K$'yı bulmaya yönelir; AIC ise tahmin başarısını öne çıkarır ve biraz fazla bileşen seçmeye yatkındır.

İkinci bir yol **Bayesian GMM**'dir: bileşen ağırlıklarına bir önsel (prior) dağılım koyarak başta gereğinden fazla bileşenle başlar ve veriyi açıklamaya katkı yapmayan bileşenlerin ağırlıklarını sıfıra yaklaştırır. scikit-learn'de `BayesianGaussianMixture` olarak bulunur. Önselin gücü (`weight_concentration_prior`) küçüldükçe daha az bileşen aktif kalır.

**Kısaca:** $K$'yı log-olabilirlikle değil, karmaşıklığı cezalandıran BIC ya da AIC ile seç; BIC daha az, AIC daha çok bileşen seçmeye yatkındır. Bayesian GMM gereksiz bileşenleri kendiliğinden söndürür.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| BIC'in işareti | scikit-learn ve çoğu ders kitabı BIC'i $-2\log\hat{L} + p\log n$ olarak tanımlar ve **küçük** değer iyidir. R'nin yaygın `mclust` paketi ise $2\log\hat{L} - p\log n$ kullanır ve **büyük** değer iyidir | Hangi kütüphaneden geldiğine bakarak yönü kontrol et; sıralama aynıdır, sadece işaret terstir |
| K-Means ile ilişki | Bazı anlatımlar "spherical GMM, K-Means'tir" der | Bu sadece eşit ağırlıklar ve sıfıra giden ortak varyans sınırında doğrudur; sıradan bir spherical GMM yumuşak atama yapar ve her bileşen kendi varyansını öğrenir |
| Başlangıç | scikit-learn başlangıç sorumluluklarını K-Means ile verir (`init_params="kmeans"`); birçok ders anlatımı rastgele ortalamalarla başlar | Rastgele başlangıç daha çok yerel optimuma takılır; `n_init` ile birkaç başlangıç dene |
| Kovaryans düzenlemesi | scikit-learn kovaryansın köşegenine küçük bir değer ekler (`reg_covar = 1e-6`); ders kitaplarındaki saf EM bunu yapmaz | Bu ekleme bir bileşenin tek noktaya çökmesini engeller; çökme sorunu yaşanırsa değeri büyüt |

**Kısaca:** BIC'in yönü kütüphaneden kütüphaneye değişir ve "spherical GMM = K-Means" sadece bir sınır durumunda doğrudur; scikit-learn ayrıca K-Means başlangıcı ve küçük bir kovaryans düzenlemesi kullanır.

## Simülasyon: EM adım adım

Simülasyonda dört farklı veri üzerinde EM'i adım adım çalıştırabilirsin. "1 EM adımı" bir E ve bir M adımı yapar; "Yakınsayana kadar" log-olabilirlik artık artmayana kadar çalıştırır; "Yeni başlangıç" aynı veride başka başlangıç merkezleri seçer. Kovaryans türünü değiştirince elipslerin şeklinin nasıl kısıtlandığını görebilirsin.

<!-- sim -->

Denemeye değer birkaç şey (sayılar her ayar için 10 farklı veri üzerinden ortalamadır):

- **Eğik ve uzamış kümeler, $k = 3$:** `full` kovaryansla ARI ortalama 0,84'tür ve BIC 10 verinin hepsinde $k = 3$'ü seçer. `diag` ile ARI 0,46'ya, `spherical` ile 0,50'ye düşer; elipsler eğilemediği için uzun kümeleri bölerler ve BIC de bunu telafi etmek için 4 ya da 5 bileşen ister. `full` ile en kötü sonuç 0,46'dır: bazı başlangıçlar yerel bir optimumda kalır, "Yeni başlangıç" bunu genellikle düzeltir.
- **Boyutları farklı kümeler:** `full` ile ARI 0,95; büyük kümenin kenarındaki noktalar küçük kümelere verilmez, çünkü her bileşen kendi yayılımını öğrenir. Kararsız nokta sayısı ortalama 1'in altındadır.
- **Üst üste binen iki küme, $k = 2$:** ARI 0,57'de kalır, çünkü iki grup gerçekten iç içedir. 200 noktanın ortalama 40'ı kararsızdır (en yüksek olasılığı 0,8'in altında); GMM bu noktaların hangi gruptan geldiğini bilmediğini açıkça söyler.
- **Üç yuvarlak küme, `spherical`:** ARI 1,00 ve ortalama 5,5 EM adımı yeterlidir. Bu durumda GMM ile K-Means aynı sonucu verir.

**Kısaca:** kovaryans türü veri şekline uymadığında hem kümeler hem de BIC'in seçtiği bileşen sayısı bozulur; üst üste binen gruplarda GMM'in en değerli çıktısı kararsız noktaları göstermesidir.

## Python ile

Üç deney yaptık. Birincisinde 20 farklı yapay veride kümeleri doğrusal bir dönüşümle eğip uzattık ve K-Means'i dört kovaryans türüyle karşılaştırdık. İkincisinde gerçekte 4 bileşenden oluşan veride BIC ve AIC'nin hangi $k$'yı seçtiğine baktık ve aynı veride 10 bileşenle başlayan Bayesian GMM'i çalıştırdık. Üçüncüsünde, üst üste binen iki kümede GMM'in verdiği olasılıkların gerçek doğrulukla ne kadar örtüştüğünü ölçtük.

```python
import numpy as np, pandas as pd, warnings
from sklearn.datasets import make_blobs
from sklearn.cluster import KMeans
from sklearn.mixture import GaussianMixture, BayesianGaussianMixture
from sklearn.metrics import adjusted_rand_score as ari
warnings.filterwarnings("ignore")

# 1) Eğik ve uzamış kümeler: K-Means ile dört kovaryans türü (20 farklı veri)
sonuc = {"K-Means": [], "GMM full": [], "GMM tied": [], "GMM diag": [], "GMM spherical": []}
for s in range(20):
    X, y = make_blobs(600, centers=3, random_state=s)
    X = X @ np.array([[0.6, -0.64], [-0.41, 0.85]])          # kümeleri eğip uzatan doğrusal dönüşüm
    sonuc["K-Means"].append(ari(y, KMeans(3, n_init=10, random_state=0).fit_predict(X)))
    for cv in ["full", "tied", "diag", "spherical"]:
        g = GaussianMixture(3, covariance_type=cv, n_init=5, random_state=0).fit(X)
        sonuc[f"GMM {cv}"].append(ari(y, g.predict(X)))
print("eğik kümelerde ARI (20 verinin ortalaması / en kötüsü):")
print(pd.DataFrame({k: [np.mean(v), np.min(v)] for k, v in sonuc.items()}, index=["ortalama", "en kötü"]).round(2).to_string())

# 2) Bileşen sayısını seçmek: gerçekte 4 bileşen var, BIC ve AIC hangi k'yı seçiyor?
X, y = make_blobs([300, 300, 150, 80], centers=[[0, 0], [5, 1], [2, 5], [7, 6]], cluster_std=[1.2, 0.8, 1.0, 0.5], random_state=4)
tablo = []
for k in range(1, 9):
    g = GaussianMixture(k, covariance_type="full", n_init=5, random_state=0).fit(X)
    tablo.append({"k": k, "log-olabilirlik": round(g.score(X) * len(X), 1), "AIC": round(g.aic(X), 1), "BIC": round(g.bic(X), 1)})
tablo = pd.DataFrame(tablo).set_index("k")
print("\n", tablo.to_string(), sep="")
print("BIC'in seçtiği k:", tablo["BIC"].idxmin(), "| AIC'nin seçtiği k:", tablo["AIC"].idxmin())

# 3) Bayesian GMM: 10 bileşenle başlar, gereksizlerin ağırlığını sıfıra yaklaştırır
bg = BayesianGaussianMixture(n_components=10, weight_concentration_prior=0.01, max_iter=1000, random_state=0).fit(X)
print("Bayesian GMM ağırlıkları:", np.round(np.sort(bg.weights_)[::-1], 3), "| ağırlığı 0,01'den büyük bileşen:", int((bg.weights_ > 0.01).sum()))

# 4) Olasılıklar ne kadar güvenilir? Üst üste binen iki küme
X, y = make_blobs(4000, centers=[[0, 0], [2.2, 0]], cluster_std=1.0, random_state=7)
g = GaussianMixture(2, n_init=5, random_state=0).fit(X)
p = g.predict_proba(X); tahmin = p.argmax(1)
if ari(y, tahmin) < 0 or np.mean(tahmin == y) < 0.5: tahmin = 1 - tahmin      # bileşen numarası ile sınıf numarasını eşle
guven = p.max(1)
aralik = pd.cut(guven, [0.5, 0.6, 0.7, 0.8, 0.9, 0.99, 1.0])
print("\n", pd.DataFrame({"nokta sayısı": pd.Series(aralik).value_counts().sort_index(),
                          "ortalama güven": pd.Series(guven).groupby(aralik, observed=False).mean().round(3),
                          "gerçek doğruluk": pd.Series(tahmin == y).groupby(aralik, observed=False).mean().round(3)}).to_string(), sep="")
```

Çıktı:

```
eğik kümelerde ARI (20 verinin ortalaması / en kötüsü):
          K-Means  GMM full  GMM tied  GMM diag  GMM spherical
ortalama     0.77      0.86      0.94      0.72           0.75
en kötü      0.40      0.45      0.55      0.34           0.38

   log-olabilirlik     AIC     BIC
k                                 
1          -3858.7  7727.3  7750.9
2          -3611.4  7244.7  7296.7
3          -3362.8  6759.7  6839.9
4          -3200.6  6447.3  6555.9
5          -3197.3  6452.6  6589.5
6          -3197.4  6464.8  6630.0
7          -3193.1  6468.2  6661.8
8          -3193.9  6481.8  6703.7
BIC'in seçtiği k: 4 | AIC'nin seçtiği k: 4
Bayesian GMM ağırlıkları: [0.366 0.357 0.179 0.096 0.001 0.    0.    0.    0.    0.   ] | ağırlığı 0,01'den büyük bileşen: 4

             nokta sayısı  ortalama güven  gerçek doğruluk
(0.5, 0.6]            281           0.551            0.562
(0.6, 0.7]            302           0.650            0.639
(0.7, 0.8]            330           0.751            0.736
(0.8, 0.9]            583           0.855            0.834
(0.9, 0.99]          1532           0.959            0.935
(0.99, 1.0]           972           0.996            0.990
```

Sonuçları şöyle okuyabiliriz:

1. **Kovaryans türü verinin gerçek yapısına uyduğunda en iyi sonuç geliyor.** Bu veride üç kümenin hepsi aynı dönüşümle eğildiği için gerçek model `tied`'dır: bütün kümeler aynı elipsi paylaşır. `tied` 0,94 ile en iyi sonucu verdi. `full` da bu yapıyı ifade edebilir ama her bileşen için ayrı kovaryans tahmin ettiğinden daha çok parametreyle daha fazla yerel optimuma takıldı (ortalama 0,86, en kötü 0,45). Eksenlere paralel elips kullanan `diag` (0,72) ve daire kullanan `spherical` (0,75), K-Means'ten (0,77) bile kötü kaldı; eğik kümeleri bu şekillerle ifade etmek mümkün değildir.
2. **BIC ve AIC bu veride gerçek bileşen sayısını buldu.** İkisi de $k = 4$'te en küçük değerini aldı. Log-olabilirlik ise $k = 4$'ten sonra neredeyse hiç artmadı ($-3200{,}6$'dan $-3193{,}1$'e); bu küçük artış, ek parametrelerin cezasını karşılamadı. Dikkat çekici bir ayrıntı: $k = 6$'nın log-olabilirliği $k = 5$'inkinden biraz düşük. Teoride daha çok bileşen hiçbir zaman daha kötü olamaz; bu fark EM'in $k = 6$'da daha kötü bir yerel optimumda kaldığını gösterir.
3. **Bayesian GMM gereksiz bileşenleri söndürdü.** 10 bileşenle başlayan model, 4 bileşene anlamlı ağırlık verdi (0,366; 0,357; 0,179 ve 0,096); diğer 6 bileşenin ağırlığı 0,001'in altına indi. Gerçek ağırlıklar (300, 300, 150 ve 80 örnek için 0,36; 0,36; 0,18 ve 0,10) ile çok yakın.
4. **GMM'in olasılıkları güvenilir.** Üst üste binen iki kümede model bir noktaya %55 olasılık verdiğinde tahmin %56 oranında doğru, %75 verdiğinde %74 oranında doğru, %99'un üstünde verdiğinde %99 oranında doğru çıktı. Bu, olasılıkların [kalibre](#kalibrasyon) olduğunu gösterir. Bu verinin gerçekten iki normal dağılımdan üretilmiş olmasının sonucudur; veri normal dağılmıyorsa olasılıklar bu kadar güvenilir olmaz.

**Kısaca:** kovaryans türünü verinin şekline göre seç, bileşen sayısını BIC ile ya da Bayesian GMM ile belirle ve birden fazla başlangıç kullan. Model varsayımları tuttuğunda GMM'in verdiği olasılıklar gerçek belirsizliği iyi yansıtır.

## Sık görülen sorunlar ve nasıl çözülür?

**Log-olabilirlik çok büyük ya da sonsuz çıkıyor, bir bileşen tek noktaya çöküyor.** Bu, yukarıda anlatılan tekillik sorunudur. `reg_covar` değerini büyüt (örneğin `1e-6`'dan `1e-3`'e), özellikleri ölçekle, bileşen sayısını azalt ya da `BayesianGaussianMixture` kullan. Veride çok sayıda tekrarlanan değer varsa (örneğin hep 0 olan bir sütun) bu sütun da çökmeye yol açar; önce böyle sütunları ayıkla.

**Sonuçlar her çalıştırmada farklı.** EM yerel optimuma takılır. `n_init` değerini artır (örneğin 5–10); scikit-learn en yüksek log-olabilirliği veren çalıştırmayı tutar. Bileşen numaralarının çalıştırmalar arasında değişmesi (etiket değişimi) bir hata değildir; bileşenleri ortalamalarına göre eşleştir.

**Yüksek boyutta model yavaş ya da kararsız.** `full` kovaryansta parametre sayısı boyutun karesiyle büyür ve az veriyle tahmin edilemez. `diag` kullan, önce [PCA](#pca) ile boyutu indir ya da bileşenler aynı şekle sahipse `tied` seç.

**Kümeler normal dağılmıyor (hilal, halka, çok çarpık dağılım).** GMM bu şekilleri birkaç normal bileşenle yaklaşık olarak ifade etmeye çalışır ve tek bir küme için birden fazla bileşen kullanır. Amaç kümeleme ise [DBSCAN ya da spektral kümeleme](#hiyerarsik) daha uygundur; amaç yoğunluk tahmini ise fazla bileşen kullanmak sorun değildir. Çarpık sayısal özelliklere önce log dönüşümü uygulamak da yardımcı olur.

**BIC ve AIC farklı $k$ seçiyor.** Bu sık görülür, çünkü AIC'nin cezası daha hafiftir. Amaç verinin gerçek yapısını bulmaksa BIC'i, yeni veriler için iyi bir yoğunluk tahmini yapmaksa AIC'yi ya da ayrı bir doğrulama kümesindeki log-olabilirliği tercih et. İkisinin de belirgin bir minimumu yoksa verinin net bir küme yapısı olmayabilir.

**Kısaca:** çöken bileşenler için düzenleme, yerel optimumlar için birden fazla başlangıç, yüksek boyut için daha kısıtlı kovaryans, normal olmayan kümeler için başka bir kümeleme yöntemi kullan.

## Kendini sına

<details><summary>1. Bir noktanın iki bileşen için ağırlıklı yoğunlukları 0,03 ve 0,01. Sorumluluklar nedir?</summary>

$\gamma_1 = 0{,}03 / (0{,}03 + 0{,}01) = 0{,}75$ ve $\gamma_2 = 0{,}25$. Nokta %75 olasılıkla birinci bileşene aittir.
</details>

<details><summary>2. Üç noktanın bir bileşene sorumlulukları 1, 0,5 ve 0; noktalar 10, 20 ve 30. M adımında bu bileşenin ortalaması ve ağırlığı ne olur?</summary>

$N_k = 1 + 0{,}5 + 0 = 1{,}5$. Ortalama $\mu_k = (1 \times 10 + 0{,}5 \times 20 + 0 \times 30) / 1{,}5 = 20 / 1{,}5 = 13{,}33$. Ağırlık $\pi_k = 1{,}5 / 3 = 0{,}5$.
</details>

<details><summary>3. EM neden log-olabilirliği hiçbir adımda düşürmez?</summary>

E adımı, log-olabilirliğin Jensen eşitsizliğinden gelen alt sınırını mevcut parametrelerde log-olabilirliğe eşitler. M adımı bu alt sınırı parametrelere göre artırır. Alt sınır her zaman log-olabilirliğin altında kaldığı için yeni log-olabilirlik en az eski değer kadar olur.
</details>

<details><summary>4. 20 boyutlu bir veride 5 bileşenli full kovaryanslı GMM'in kaç parametresi vardır?</summary>

Her bileşen için 20 ortalama ve $20 \times 21 / 2 = 210$ kovaryans değeri vardır, yani 230. Beş bileşen için 1150, artı 4 bağımsız ağırlık: toplam 1154. `diag` ile bu sayı $5 \times (20 + 20) + 4 = 204$'e iner.
</details>

<details><summary>5. Bir GMM'in log-olabilirliği eğitimde aniden çok büyüdü ve bir bileşenin varyansı neredeyse sıfır oldu. Ne oldu ve ne yapmalı?</summary>

Bir bileşen tek bir veri noktasına (ya da aynı değere sahip birkaç noktaya) çöktü. O noktadaki yoğunluk sonsuza gittiği için log-olabilirlik anlamsızca büyür. `reg_covar` değerini artırmak, tekrarlanan değerleri incelemek ya da bileşen sayısını azaltmak gerekir.
</details>

<details><summary>6. Bir bankada müşterilerin harcama verisine GMM uyguladın. Bir müşterinin bütün bileşenlerdeki yoğunluğu çok düşük. Bu ne anlama gelir?</summary>

Müşteri hiçbir segmente benzemiyor; modelin öğrendiği dağılıma göre olağan dışı bir profil. GMM'in yoğunluk tahmini bu yüzden anomali tespitinde kullanılır: $p(x)$ belirli bir eşiğin altında kalan örnekler incelenmek üzere işaretlenir.
</details>

## Bu konu neden var?

**Yakınlık tabanlı anomali tespiti**, bir gözlemin aykırı olup olmadığını verinin bütününe uydurulan bir modelle değil, o gözlemin komşularıyla karşılaştırarak belirleyen yöntemlerin genel adıdır. Temel fikir basittir: normal gözlemler birbirine yakın durur ve kalabalık bölgeler oluşturur; aykırı gözlemler ise ya bütün gruplardan uzaktadır ya da çevresindeki noktalara göre belirgin biçimde yalnız kalır. Bu yöntemler veri için bir dağılım varsaymaz; bu yüzden [istatistiksel](#anomali-istatistik) ve [doğrusal](#anomali-dogrusal) yöntemlerin zorlandığı çok gruplu ve düzensiz biçimli verilerde iyi çalışır.

Yakınlığı ölçmenin üç yolu vardır ve bu sayfa üçünü sırayla ele alır. **Uzaklığa dayalı** yöntemler bir noktanın en yakın komşularına olan uzaklığına bakar. **Kümelemeye dayalı** yöntemler önce veriyi kümelere ayırır, sonra hiçbir kümeye iyi uymayan noktaları arar. **Yoğunluğa dayalı** yöntemler ise bir noktanın çevresindeki yoğunluğu, komşularının çevresindeki yoğunlukla karşılaştırır; bu yaklaşımın en bilinen örneği **LOF (local outlier factor)** yöntemidir.

**Kısaca:** yakınlık tabanlı yöntemler aykırılığı komşulukla tanımlar ve dağılım varsaymaz; uzaklık, kümeleme ve yerel yoğunluk bu fikrin üç biçimidir.

## Uzaklığa dayalı aykırılık: kNN uzaklığı

**kNN uzaklığı**, bir noktanın k. en yakın komşusuna olan uzaklığını aykırılık skoru olarak kullanan yöntemdir. Kalabalık bir bölgedeki noktanın k. komşusu yakındadır, yalnız kalmış bir noktanınki uzaktadır. Ramaswamy ve arkadaşlarının (2000) tanımında bu skora göre en yüksek $n$ nokta aykırı sayılır; Angiulli ve Pizzuti (2002) ise k. komşu yerine ilk k komşuya olan uzaklıkların toplamını ya da ortalamasını önerir:

$$s_k(x) = d\big(x, x_{(k)}\big), \qquad \bar s_k(x) = \frac{1}{k}\sum_{j=1}^{k} d\big(x, x_{(j)}\big)$$

**Terimler:**
- $x_{(j)}$: $x$'e en yakın $j$. nokta ($x$'in kendisi hariç).
- $d$: uzaklık ölçüsü; genellikle standartlaştırılmış veride Öklid uzaklığı.
- $s_k$: k. komşuya uzaklık; tek bir komşuya bağlı olduğu için daha keskindir.
- $\bar s_k$: ilk k komşuya ortalama uzaklık; daha düzgündür ama küçük aykırı grupları ortalamayla yumuşatabilir.

Daha eski bir tanım Knorr ve Ng'nin (1998) **DB(p, D) aykırılığıdır**: verinin en az $p$ oranı bir noktaya $D$'den uzaktaysa o nokta aykırıdır. Bu tanım yalnızca evet-hayır cevabı verir ve iki parametre ister; kNN skoru ise noktaları sıralar ve tek parametresi k'dır. Knorr ve Ng, $p$ ve $D$'nin belirli seçimlerinde istatistiksel testlerdeki aykırı tanımlarının (örneğin ortalamadan üç standart sapma uzaklık) DB aykırılığının özel durumları olduğunu gösterir.

kNN uzaklığının temel zayıflığı, bütün veri için **tek bir uzaklık ölçeği** kullanmasıdır. Verinin bir kısmı çok yoğun, bir kısmı seyrekse, seyrek bölgedeki sıradan noktalar yoğun bölgenin hemen yanındaki gerçekten aykırı noktalardan daha yüksek skor alır. Bu sorun aşağıdaki LOF bölümünün çıkış noktasıdır.

**Kısaca:** kNN uzaklığı bir noktanın k. komşusuna ne kadar uzak olduğunu ölçer, basit ve dağılımdan bağımsızdır; ama tek bir ölçek kullandığı için yoğunluğu farklı bölgeleri olan veride yanılır.

## Kümelemeye dayalı aykırılık

**Kümelemeye dayalı anomali tespiti**, veriyi önce bir kümeleme yöntemiyle gruplara ayırıp sonra hiçbir kümeye iyi uymayan noktaları aykırı sayan yaklaşımdır. En basit skor, noktanın kendi küme merkezine olan uzaklığıdır. Bu skor da tek bir ölçek kullanır: geniş bir kümenin bütün noktaları kendi merkezinden uzak olduğu için yüksek skor alır. Çözüm, uzaklığı kümenin kendi ortalama uzaklığına bölmektir; bu **göreli uzaklık** her kümenin kendi yayılımını hesaba katar. Daha da ileri giden bir seçenek, her kümenin kovaryansını kullanıp Mahalanobis uzaklığı hesaplamaktır.

Kümelemenin aykırılıkla ilgili ikinci bir bilgisi daha vardır: **küçük kümeler**. Birkaç noktadan oluşan ve diğer kümelerden uzak bir grup, tek tek noktalara bakan yöntemlerde birbirini maskeleyebilir ama kümeleme onu ayrı bir küme olarak gösterir. He ve arkadaşlarının (2003) CBLOF yöntemi kümeleri büyük ve küçük diye ayırır; küçük kümedeki noktalara en yakın büyük kümeye uzaklıklarıyla skor verir. [DBSCAN](#hiyerarsik) ise hiçbir yoğun bölgeye bağlanamayan noktaları doğrudan "gürültü" olarak etiketler ve bu etiket bir aykırılık işareti olarak kullanılabilir.

Kümelemeye dayalı yöntemler aykırı değerleri bir yan ürün olarak bulur ve kümeleme yönteminin varsayımlarını devralır. K-means yuvarlak ve benzer büyüklükte kümeler varsayar, küme sayısı yanlış seçilirse aykırı bir grup kendi başına bir küme olup "normal" görünebilir. Ayrıca aykırı değerler küme merkezlerini kendilerine doğru çekebilir.

**Kısaca:** kümelemeye dayalı yöntemler noktanın kümesine ne kadar uyduğuna bakar; ham merkez uzaklığı yerine göreli uzaklık kullanılmalı, küçük kümeler ayrıca incelenmeli ve kümeleme yönteminin varsayımları akılda tutulmalıdır.

## Yerel yoğunluk: LOF

**LOF (local outlier factor)**, Breunig ve arkadaşlarının (2000) önerdiği, bir noktanın çevresindeki yoğunluğu komşularının çevresindeki yoğunlukla karşılaştıran bir aykırılık skorudur. Soru "bu nokta komşularından uzak mı?" değil, "bu nokta komşularına göre daha seyrek bir yerde mi?" sorusudur. Bu yüzden yoğun bir kümenin hemen yanındaki bir nokta, seyrek bir kümenin içindeki bir noktayla aynı uzaklıkta olsa bile yüksek skor alır.

LOF dört adımda tanımlanır. Her adım bir öncekine dayanır:

$$\text{k-uzaklık}(o) = d\big(o, o_{(k)}\big), \qquad \text{reach-dist}_k(p, o) = \max\{\text{k-uzaklık}(o),\ d(p, o)\}$$

$$\text{lrd}_k(p) = \left(\frac{1}{|N_k(p)|}\sum_{o \in N_k(p)} \text{reach-dist}_k(p, o)\right)^{-1}, \qquad \text{LOF}_k(p) = \frac{1}{|N_k(p)|}\sum_{o \in N_k(p)} \frac{\text{lrd}_k(o)}{\text{lrd}_k(p)}$$

**Terimler:**
- $N_k(p)$: $p$'nin k en yakın komşusu (eşit uzaklıkta olanlar dahil).
- $\text{k-uzaklık}(o)$: $o$'nun k. komşusuna uzaklığı; $o$'nun çevresinin ne kadar geniş olduğunu gösterir.
- $\text{reach-dist}_k(p, o)$: **erişilebilirlik uzaklığı**. $p$, $o$'nun yakın çevresi içindeyse gerçek uzaklık yerine $o$'nun k-uzaklığı kullanılır. Bu, yoğun bir kümenin içindeki küçük uzaklık farklarının skoru dalgalandırmasını önleyen bir yumuşatmadır.
- $\text{lrd}_k(p)$: **yerel erişilebilirlik yoğunluğu**; $p$'nin komşularına ortalama erişilebilirlik uzaklığının tersi. Komşular yakınsa büyük, uzaksa küçüktür.
- $\text{LOF}_k(p)$: komşuların yoğunluklarının ortalamasının $p$'nin yoğunluğuna oranı.

LOF'un yorumu oran olmasından gelir. Bir kümenin içindeki nokta, komşularıyla aşağı yukarı aynı yoğunluktadır ve LOF'u 1'e yakın çıkar; bu, kümenin yoğun ya da seyrek olmasından bağımsızdır. Yoğunluğu komşularınınkinin üçte biri olan bir noktanın LOF'u yaklaşık 3'tür. Breunig ve arkadaşları küme içindeki noktalar için LOF'un 1 civarında dar bir aralıkta kaldığını kanıtlar. LOF'un sabit bir eşiği yoktur: bazı verilerde 1,5 belirgin bir aykırılıktır, bazılarında 3 bile sıradandır. Bu yüzden LOF çoğunlukla bir sıralama olarak kullanılır.

### Çözümlü örnek

Tek boyutta dokuz nokta olsun: yoğun bir grup 0, 1, 2, 3; seyrek bir grup 20, 26, 32, 38 ve aralarında 8. k = 2 alalım.

**kNN uzaklığı:** yoğun gruptaki noktaların ikinci komşusu 1 ya da 2 birim uzaktadır. Seyrek grubun iç noktaları (26 ve 32) için bu uzaklık 6, uç noktaları (20 ve 38) için 12'dir. 8 noktasının iki komşusu 3 ve 2'dir, ikinci komşusuna uzaklığı 6'dır. kNN uzaklığına göre 8, seyrek grubun uç noktalarından daha az aykırıdır ve iç noktalarıyla eşittir.

**LOF:** 8'in komşuları 3 ve 2'dir. 3'ün k-uzaklığı 2, 8'e uzaklığı 5'tir, erişilebilirlik uzaklığı 5 olur. 2'nin k-uzaklığı 1, 8'e uzaklığı 6'dır, erişilebilirlik uzaklığı 6 olur. Ortalama 5,5'tir, yani $\text{lrd}(8) = 1/5{,}5 = 0{,}18$. 2 ve 3'ün yerel yoğunluğu ise 0,67'dir (ortalama erişilebilirlik uzaklıkları 1,5). Buradan $\text{LOF}(8) = 0{,}67/0{,}18 = 3{,}67$ çıkar. Seyrek gruptaki noktaların yoğunluğu 0,11 ile düşüktür ama komşuları da aynı yoğunlukta olduğu için LOF'ları 1,00'dir; yoğun gruptakiler de 1,00'dir. LOF, 8'i tek aykırı nokta olarak açıkça ayırır.

**Kısaca:** LOF bir noktanın yerel yoğunluğunu komşularınınkiyle karşılaştırır; küme içindeki noktalar küme ne kadar seyrek olursa olsun 1 civarında, yoğun bir bölgenin yanında yalnız kalan noktalar 1'in çok üstünde skor alır.

## k seçimi

LOF'un ve kNN uzaklığının tek parametresi k'dır ve sonucu güçlü biçimde etkiler. Breunig ve arkadaşları iki sınır önerir. **Alt sınır** en az 10 civarındadır: çok küçük k'da yerel yoğunluk birkaç noktaya dayanır ve istatistiksel dalgalanma büyür; küme içindeki noktaların LOF'u bile 1'den belirgin biçimde sapabilir. **Üst sınır** ise "aykırı sayılmasını istediğimiz en büyük grubun boyu" ile ilgilidir. k, aykırı bir mikro kümedeki nokta sayısından küçükse, mikro kümenin her noktasının bütün komşuları yine mikro kümededir; yoğunlukları birbirine eşittir ve LOF'ları 1'e yakın çıkar. Grup kendi kendini maskeler.

Bu yüzden önerilen yol, tek bir k seçmek yerine bir aralıktaki (örneğin 10 ile 50 arası) bütün k değerleri için LOF hesaplayıp her noktanın en büyük skorunu almaktır. Birden fazla dedektörün skorunu birleştirmek, Aggarwal'ın (2017) üzerinde durduğu **topluluk (ensemble)** fikrinin basit bir biçimidir.

scikit-learn'deki `LocalOutlierFactor` iki biçimde kullanılır. Varsayılan biçimde `fit_predict` eğitim verisinin kendisini skorlar ve skor `negative_outlier_factor_` özniteliğinde eksi işaretle saklanır. `novelty=True` ile model yalnızca temiz veriyle eğitilip yeni gelen gözlemleri `score_samples` ya da `predict` ile değerlendirir; bu kullanım [one-class SVM](#anomali-dogrusal) gibi bir yenilik tespitidir. `contamination` parametresi yalnızca etiket üretirken kullanılacak eşiği belirler, skorları değiştirmez.

**Kısaca:** k'yı istatistiksel kararlılık için 10'un altına indirme, aykırı mikro kümeleri yakalamak için onların boyundan büyük seç; en sağlamı bir k aralığında en büyük skoru almaktır.

## LOF'un türevleri: COF, LoOP ve INFLO

LOF'un üç yaygın türevi, onun belirli bir zayıflığını giderir.

**COF (connectivity-based outlier factor)**, Tang ve arkadaşlarının (2002) yöntemidir. LOF yoğunluğu küresel bir komşulukla ölçer; normal veri bir çizgi ya da ince bir şerit boyunca diziliyse, çizginin hemen yanındaki bir nokta ile çizgi üzerindeki bir nokta benzer yoğunlukta görünebilir. COF komşulara en kısa zincirle (her adımda zincire en yakın noktayı ekleyerek) ulaşır ve **zincir uzaklığı** ile çalışır; böylece çizgi biçimli örüntüleri izleyebilir.

**LoOP (local outlier probability)**, Kriegel ve arkadaşlarının (2009) yöntemidir ve LOF'un yorumlanması zor oranını 0 ile 1 arasında bir olasılığa çevirir:

$$\text{pdist}(o, S) = \lambda\sqrt{\frac{\sum_{s \in S} d(o, s)^2}{|S|}}, \quad \text{PLOF}(o) = \frac{\text{pdist}(o, S(o))}{\mathbb{E}_{s \in S(o)}\big[\text{pdist}(s, S(s))\big]} - 1, \quad \text{LoOP}(o) = \max\left\{0,\ \operatorname{erf}\left(\frac{\text{PLOF}(o)}{\text{nPLOF}\sqrt 2}\right)\right\}$$

**Terimler:**
- $S(o)$: $o$'nun k komşusundan oluşan bağlam kümesi.
- $\text{pdist}$: olasılıksal küme uzaklığı; komşulara uzaklıkların kareler ortalamasının kökü, $\lambda$ ile ölçeklenmiş. $\lambda = 3$ yaygındır ve uzaklıkların yarı-normal dağıldığı varsayımında yaklaşık %99,7'lik bir sınıra karşılık gelir.
- $\text{PLOF}$: noktanın olasılıksal uzaklığının komşularınınkine oranından 1 çıkarılmış hâli; LOF'un karşılığıdır ve küme içinde 0 civarındadır.
- $\text{nPLOF} = \lambda\sqrt{\mathbb{E}[\text{PLOF}^2]}$: bütün veride PLOF'un ölçeği; skoru veriye göre normalleştirir.
- $\operatorname{erf}$: hata fonksiyonu; normalleştirilmiş PLOF'u 0–1 arasına taşır.

LoOP'un avantajı farklı verilerde aynı anlamı taşıyan bir skor vermesidir: 0,9'luk bir LoOP her veride "büyük olasılıkla aykırı" demektir.

**INFLO (influenced outlierness)**, Jin ve arkadaşlarının (2006) yöntemidir. Yoğunluğu farklı iki küme birbirine çok yakınsa, seyrek kümenin kenarındaki bir noktanın k komşusu yoğun kümeden gelebilir ve LOF onu yanlışlıkla aykırı sayar. INFLO komşuluğu genişletir: noktanın k komşularına, onu kendi k komşusu arasında sayan noktaları (**ters k komşular**) da ekler. Böylece nokta, gerçekten ait olduğu kümenin yoğunluğuyla karşılaştırılır.

**Kısaca:** COF zincir uzaklığıyla çizgi biçimli verilere, LoOP olasılıksal bir ölçekle yorumlanabilir skorlara, INFLO ters komşularla birbirine yakın farklı yoğunluktaki kümelere uyarlanmış LOF türevleridir.

## Hesaplama maliyeti ve ölçek

Bütün yakınlık tabanlı yöntemler komşu aramaya dayanır. Kaba kuvvetle her nokta için bütün noktalara uzaklık hesaplamak $O(n^2)$ işlem gerektirir. Düşük boyutlarda kd-ağacı ve ball-ağacı gibi indeks yapıları bunu büyük ölçüde hızlandırır; yüksek boyutlarda bu yapılar etkisini yitirir ve yaklaşık en yakın komşu yöntemleri kullanılır. Yalnızca en yüksek skorlu $n$ noktayı bulmak gerekiyorsa, bir noktanın skoru o ana kadarki $n$. en büyük skorun altına düştüğü anda hesap kesilebilir (Bay ve Schwabacher, 2003); bu budama pratikte maliyeti neredeyse doğrusala indirir.

Uzaklık tabanlı her yöntem gibi bu yöntemler de **ölçeğe duyarlıdır**. Bir değişken saniye, diğeri kilometre cinsindense uzaklığı tamamen saniye belirler ve diğer değişkenin taşıdığı aykırılık görünmez olur. Değişkenler standartlaştırılmalı ya da değişkenler aynı birimdeyse ölçekler bilinçli olarak korunmalıdır. Boyut sayısı arttıkça bütün uzaklıkların birbirine yaklaştığı **boyut laneti** ise bu yöntemlerin en büyük sınırıdır; bu konu [yüksek boyutlu veride anomali tespiti](#anomali-yuksek-boyut) sayfasında ele alınıyor.

**Kısaca:** komşu araması kaba kuvvetle $O(n^2)$'dir, indeksler ve budama bunu hızlandırır; değişkenler ölçeklenmezse skoru tek bir değişken belirler.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| kNN skoru | Ramaswamy ve arkadaşları k. komşuya uzaklığı, Angiulli ve Pizzuti ilk k komşuya uzaklıkların toplamını kullanır | k. komşu küçük grupları daha iyi gösterir; ortalama daha düzgündür. İkisini de dene |
| LOF'ta k sayımı | scikit-learn noktanın kendisini komşu saymaz; bazı uygulamalar sayar ve aynı k farklı sonuç verir | Kullandığın kütüphanenin tanımını kontrol et |
| LOF eşiği | Bazı kaynaklar 1,5 ya da 2 gibi sabit eşikler verir | LOF'u sıralama olarak kullan; eşiği beklenen aykırı oranından ya da etiketli küçük bir örnekten seç |
| k aralığı | Breunig ve arkadaşları 10–20 arası alt sınır önerir, scikit-learn'ün varsayılanı 20'dir; bazı kaynaklar k = 5 gibi küçük değerler kullanır | 10'un altına inme ve birkaç k değerinde sonucu karşılaştır |
| Kümeleme ile aykırılık | Bazı kaynaklar kümelemeyi yalnızca ön işlem sayar, bazıları (CBLOF) küçük kümeleri doğrudan aykırı kabul eder | Küçük kümeleri ayrı incele; bir grup gerçek bir alt nüfus olabilir |
| LoOP ölçeği | $\lambda$ için 2 ya da 3 kullanılır | $\lambda = 3$ ile başla; daha az nokta işaretlemek istersen büyüt |

**Kısaca:** kNN skorunun tanımı, k'nın sayılma biçimi, LOF eşiği ve k aralığı kaynaktan kaynağa değişir; LOF'u eşikli bir test değil, sıralama olarak kullanmak en güvenlisidir.

## Simülasyon: yoğun küme, seyrek küme ve yerel aykırılar

Simülasyonda biri yoğun, biri seyrek iki küme ve iki tür aykırı nokta var: yoğun kümenin hemen yanındaki yerel aykırılar ya da sıkı bir mikro küme, ve her iki durumda iki küresel aykırı nokta. Skoru en yüksek m nokta işaretleniyor ve AUC skor sıralamasının kalitesini gösteriyor.

<!-- sim -->

Denemeye değer birkaç şey:

- **LOF ile kNN uzaklığı (k = 10, 6 nokta işaretli):** LOF 6 aykırı noktanın 5–6'sını işaretler ve AUC 0,99–1,00'dır. kNN uzaklığı yalnızca 2'sini işaretler; diğer 4 işaret seyrek kümenin kenarındaki sıradan noktalara gider ve AUC 0,82–0,87'ye düşer.
- **Seyrek kümenin yayılımını 0,4'e indir:** iki küme benzer yoğunluğa yaklaşınca kNN uzaklığı 2–5 aykırı noktayı yakalar ve AUC 0,96–1,00'a çıkar. Tek ölçeğin sorunu, yoğunluk farkından kaynaklanır.
- **Merkeze ham ve göreli uzaklık:** ham uzaklık kNN gibi seyrek kümeye takılır (6'da 2). Uzaklığı kümenin kendi ortalamasına bölünce sonuç LOF düzeyine çıkar (6'da 5–6).
- **Mikro küme ve k:** 6 noktalık sıkı grupta LOF k = 4'te 8 aykırı noktanın yalnızca 2'sini işaretler ve AUC 0,5 civarındadır, yani skor sıralaması rastgeleden iyi değildir. k = 10'da bile 8 aykırı noktanın yalnızca 1–3'ü işaretlenir, çünkü mikro küme komşusu olan seyrek küme noktalarından daha yoğundur. k = 30'da 7–8'i işaretlenir. Aynı veride kNN uzaklığı k = 10'da 7–8'ini bulur.

**Kısaca:** yoğunluğu farklı bölgelerde yerel yöntemler (LOF, göreli uzaklık) küresel yöntemlerden açıkça iyidir; ama sıkı bir aykırı grup karşısında LOF'un k'sı grubun boyundan rahatça büyük seçilmelidir.

## Python ile

Dört deney yaptık: elle çözülen tek boyutlu örneğin doğrulanması; yoğun şehir içi ve seyrek havalimanı yolculuklarından oluşan bir taksi verisinde yerel ve küresel aykırıları bulmak; sıkı bir aykırı mikro kümede k'nın etkisi; aynı verinin farklı birimlerle ölçülmesinin etkisi.

```python
import numpy as np, pandas as pd
from sklearn.neighbors import NearestNeighbors, LocalOutlierFactor
from sklearn.cluster import KMeans, DBSCAN
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import roc_auc_score

# 1) Elle çözülen örnek: tek boyutta yoğun ve seyrek iki grup, arada bir nokta (k = 2)
x = np.array([0, 1, 2, 3, 20, 26, 32, 38, 8.])
lof = -LocalOutlierFactor(n_neighbors=2).fit(x[:, None]).negative_outlier_factor_
knn = NearestNeighbors(n_neighbors=3).fit(x[:, None]).kneighbors(x[:, None])[0][:, -1]
print("1) Tek boyutlu örnek (k = 2)")
print(pd.DataFrame({"x": x, "kNN uzaklığı": knn, "LOF": lof.round(2)}).to_string(index=False))

# 2) Taksi yolculukları: yoğun şehir içi grup, seyrek havalimanı grubu, yerel ve küresel aykırılar
r = np.random.default_rng(3)
sehir = np.c_[r.normal(4, 1.0, 900), r.normal(14, 2.5, 900)]          # mesafe (km), süre (dk)
havalimani = np.c_[r.normal(42, 6, 100), r.normal(55, 12, 100)]
yerel = np.c_[r.normal(4, 0.6, 10), r.normal(32, 2, 10)]              # kısa mesafe ama uzun süre
kuresel = np.c_[r.uniform(15, 30, 10), r.uniform(5, 10, 10)]          # orta mesafe, imkânsız kısa süre
X = np.r_[sehir, havalimani, yerel, kuresel]; y = np.r_[np.zeros(1000), np.ones(20)]
Xs = StandardScaler().fit_transform(X)

def knn_skor(Z, k, ort=False):
    d = NearestNeighbors(n_neighbors=k + 1).fit(Z).kneighbors(Z)[0][:, 1:]
    return d.mean(1) if ort else d[:, -1]
def lof_skor(Z, k): return -LocalOutlierFactor(n_neighbors=k).fit(Z).negative_outlier_factor_
def kume_skor(Z, goreli):
    km = KMeans(2, n_init=10, random_state=0).fit(Z); d = np.linalg.norm(Z - km.cluster_centers_[km.labels_], axis=1)
    if goreli:   # kümenin kendi ortalama uzaklığına böl
        d = d / np.array([d[km.labels_ == c].mean() for c in range(2)])[km.labels_]
    return d
def ust20(s): o = np.argsort(-s)[:20]; return int(y[o[:20]].sum())
def ayri(s):  # yerel ve küresel aykırılardan kaç tanesi ilk 20'de
    o = set(np.argsort(-s)[:20]); return sum(i in o for i in range(1000, 1010)), sum(i in o for i in range(1010, 1020))

db = DBSCAN(eps=0.3, min_samples=10).fit(Xs).labels_ == -1
satir = []
for ad, s in [("kNN uzaklığı (k=10)", knn_skor(Xs, 10)), ("kNN ortalama uzaklık (k=10)", knn_skor(Xs, 10, True)),
              ("LOF (k=20)", lof_skor(Xs, 20)), ("merkeze uzaklık (k-means)", kume_skor(Xs, False)),
              ("merkeze göreli uzaklık", kume_skor(Xs, True))]:
    yr, kr = ayri(s); satir.append([ad, f"{roc_auc_score(y, s):.3f}", ust20(s), yr, kr])
satir.append(["DBSCAN gürültüsü (eps=0,3)", "–", f"{int((db & (y == 1)).sum())} (+{int((db & (y == 0)).sum())} normal)",
              int(db[1000:1010].sum()), int(db[1010:1020].sum())])
print("\n2) Taksi verisi: 1000 normal, 10 yerel ve 10 küresel aykırı")
print(pd.DataFrame(satir, columns=["yöntem", "AUC", "ilk 20'de aykırı", "yerel", "küresel"]).to_string(index=False))

# 3) k seçimi: 8 noktalık sıkı bir aykırı grup (mikro küme)
mikro = np.c_[r.normal(25, 0.3, 8), r.normal(20, 0.6, 8)]
X3 = np.r_[sehir, havalimani, mikro]; y3 = np.r_[np.zeros(1000), np.ones(8)]
X3s = StandardScaler().fit_transform(X3)
satir = []
for k in [3, 5, 7, 10, 20, 50]:
    s = lof_skor(X3s, k); satir.append([k, f"{roc_auc_score(y3, s):.3f}", f"{s[1000:].mean():.2f}"])
print("\n3) Mikro küme ve k: LOF")
print(pd.DataFrame(satir, columns=["k", "AUC", "mikro kümenin ortalama LOF'u"]).to_string(index=False))

# 4) Ölçekleme: aynı veride dakika yerine saniye kullanılırsa
Xsn = X * np.array([1, 60])
satir = []
for ad, Z in [("standartlaştırılmış", Xs), ("ham (km, dk)", X), ("ham (km, sn)", Xsn)]:
    s = lof_skor(Z, 20); yr, kr = ayri(s); satir.append([ad, f"{roc_auc_score(y, s):.3f}", yr, kr])
print("\n4) Ölçeğin etkisi (LOF, k=20)")
print(pd.DataFrame(satir, columns=["veri", "AUC", "yerel (ilk 20)", "küresel (ilk 20)"]).to_string(index=False))
```

Çıktı:

```
1) Tek boyutlu örnek (k = 2)
   x  kNN uzaklığı  LOF
 0.0           2.0 1.00
 1.0           1.0 1.00
 2.0           1.0 1.00
 3.0           2.0 1.00
20.0          12.0 1.00
26.0           6.0 1.00
32.0           6.0 1.00
38.0          12.0 1.00
 8.0           6.0 3.67

2) Taksi verisi: 1000 normal, 10 yerel ve 10 küresel aykırı
                     yöntem   AUC ilk 20'de aykırı  yerel  küresel
        kNN uzaklığı (k=10) 0.991               14      4       10
kNN ortalama uzaklık (k=10) 0.960               10      0       10
                 LOF (k=20) 1.000               20     10       10
  merkeze uzaklık (k-means) 0.984                7      1        6
     merkeze göreli uzaklık 1.000               20     10       10
 DBSCAN gürültüsü (eps=0,3)     –  20 (+75 normal)     10       10

3) Mikro küme ve k: LOF
 k   AUC mikro kümenin ortalama LOF'u
 3 0.585                         1.29
 5 0.421                         1.06
 7 0.324                         1.00
10 0.904                         1.47
20 1.000                         8.95
50 1.000                        14.23

4) Ölçeğin etkisi (LOF, k=20)
               veri   AUC  yerel (ilk 20)  küresel (ilk 20)
standartlaştırılmış 1.000              10                10
       ham (km, dk) 1.000              10                10
       ham (km, sn) 0.927               1                 6
```

Sonuçlardan çıkanlar:

- **Elle çözülen örnek:** kütüphanenin sonucu elle hesapladığımızla aynıdır: 8 noktasının LOF'u 3,67, diğer bütün noktalarınki 1,00'dir. kNN uzaklığında ise 8'in skoru (6) seyrek grubun iç noktalarına eşit, uç noktalarının (12) altındadır.
- **Taksi verisi:** LOF (k = 20) ve kümeye göreli uzaklık ilk 20 sırada 20 aykırının hepsini bulur. kNN uzaklığı (k = 10) 10 küresel aykırının hepsini ama 10 yerel aykırının yalnızca 4'ünü bulur; ilk 10 komşuya ortalama uzaklık yerel aykırıların hiçbirini ilk 20'ye sokmaz. Merkeze ham uzaklık ilk 20'de yalnızca 7 aykırı bulur, çünkü havalimanı yolculukları kendi merkezlerinden doğal olarak uzaktır. DBSCAN 20 aykırının hepsini gürültü sayar ama 100 havalimanı yolculuğundan 75'ini de gürültü olarak etiketler; tek bir eps seyrek grubun yoğunluğuna uymaz.
- **Mikro küme:** k = 3, 5 ve 7'de LOF'un AUC'si 0,32 ile 0,59 arasındadır; mikro kümenin ortalama LOF'u 1,0–1,3'tür ve grup kendi kendini maskeler. k = 10'da AUC 0,90'a, k = 20'de 1,00'e çıkar ve grubun ortalama LOF'u 8,95 olur.
- **Ölçek:** standartlaştırılmış veride ve km–dakika biriminde sonuç kusursuzdur. Süreyi saniyeyle ölçünce uzaklığı neredeyse yalnızca süre belirler: AUC 0,93'e düşer, ilk 20'de 10 yerel aykırıdan yalnızca 1'i ve 10 küresel aykırıdan 6'sı kalır.

**Kısaca:** yoğunluğu farklı gruplarda yerel yöntemler küresel uzaklıktan açıkça iyidir; LOF'un k'sı aykırı grupların boyundan büyük olmalı ve değişkenler aynı ölçeğe getirilmelidir.

## Sık görülen sorunlar ve nasıl çözülür?

**Seyrek bir kümenin sıradan noktaları en aykırı noktalar olarak çıkıyor.** Tek bir uzaklık ölçeği kullanan bir yöntem (kNN uzaklığı, merkeze ham uzaklık) yoğunluk farkına takılmıştır. LOF ya da kümeye göreli uzaklık gibi yerel bir skora geç.

**Birbirine yakın birkaç aykırı nokta hiç işaretlenmiyor.** Bunlar birbirini maskeleyen bir mikro kümedir. LOF'ta k'yı grubun boyundan rahatça büyük seç ya da bir k aralığında en büyük skoru al; kümeleme yapıp küçük kümeleri ayrıca incele.

**LOF küme içindeki noktalara bile 1,5–2 skor veriyor.** k çok küçüktür ve yerel yoğunluk birkaç noktaya dayanıyordur. k'yı en az 10'a çıkar. Veride çok sayıda yinelenen nokta varsa erişilebilirlik uzaklığı sıfıra düşer ve yoğunluk sonsuz olur; yinelenen kayıtları birleştir ya da sayılarını ağırlık olarak tut.

**Sonuç bir değişkene tamamen bağlı.** Değişkenler farklı birimlerde ve ölçeklenmemiştir. Standartlaştır ya da çarpık değişkenlerde sağlam ölçekleme (medyan ve IQR) kullan.

**LOF skorunu hangi eşikle keseceğini bilmiyorsun.** LOF'un evrensel bir eşiği yoktur. Beklenen aykırı oranına göre en yüksek skorlu noktaları al, etiketli küçük bir örnekle eşiği ayarla ya da 0–1 arasında olasılık veren LoOP'u kullan.

**Veri büyük ve hesap çok yavaş.** Komşu aramasını kd-ağacı ya da ball-ağacıyla yap, yüksek boyutta yaklaşık en yakın komşu kütüphanelerine geç, yalnızca en aykırı noktalar gerekiyorsa budamalı algoritmaları kullan ya da veriyi örnekleyip yeni noktaları `novelty=True` ile skorla.

**Kısaca:** yoğunluk farkında yerel skor kullan, mikro kümeler için k'yı büyüt, en az 10 komşuyla çalış, değişkenleri ölçekle ve LOF'u eşik yerine sıralama olarak yorumla.

## Kendini sına

<details><summary>1. Bir noktanın 5 komşusunun hepsi onunla aynı yerel yoğunluğa sahip. LOF'u kaçtır? Bu noktanın seyrek bir kümede olması sonucu değiştirir mi?</summary>

LOF 1'dir, çünkü komşuların yoğunluklarının ortalaması noktanın kendi yoğunluğuna eşittir. Kümenin seyrek olması sonucu değiştirmez; LOF mutlak yoğunluğa değil, yoğunluğun komşulara oranına bakar.
</details>

<details><summary>2. $p$'nin komşusu $o$'nun k-uzaklığı 4, $p$ ile $o$ arasındaki uzaklık 1,5'tir. Erişilebilirlik uzaklığı kaçtır? Bu tanım neden kullanılır?</summary>

$\max\{4;\ 1{,}5\} = 4$. $p$, $o$'nun yakın çevresinin içinde olduğu için gerçek uzaklık yerine $o$'nun k-uzaklığı kullanılır. Bu, yoğun bölgelerdeki küçük uzaklık farklarının yerel yoğunluğu ve dolayısıyla LOF'u dalgalandırmasını önler.
</details>

<details><summary>3. Yoğun bir kümenin hemen yanındaki bir nokta ile seyrek bir kümenin içindeki bir noktanın 10. komşusuna uzaklıkları eşit. kNN uzaklığı ve LOF bu iki noktayı nasıl sıralar?</summary>

kNN uzaklığı ikisine aynı skoru verir. LOF ise yoğun kümenin yanındaki noktaya çok daha yüksek skor verir, çünkü onun komşuları (yoğun kümenin noktaları) ondan çok daha yoğundur; seyrek kümedeki noktanın komşuları ise onunla benzer yoğunluktadır ve LOF'u 1 civarında kalır.
</details>

<details><summary>4. Verinde 12 noktalık sıkı bir dolandırıcılık grubu olabileceğini düşünüyorsun. LOF için k = 5 uygun mu?</summary>

Hayır. k grubun boyundan küçükse grubun her noktasının bütün komşuları yine gruptandır, yoğunlukları birbirine eşittir ve LOF 1'e yakın çıkar. k'yı 12'den rahatça büyük seç (örneğin 20–40) ya da bir k aralığında en büyük LOF'u kullan.
</details>

<details><summary>5. Kümeye ham uzaklık ile göreli uzaklık arasındaki fark nedir? Hangisi hangi durumda yanılır?</summary>

Ham uzaklık noktanın kendi küme merkezine uzaklığıdır ve geniş bir kümenin bütün noktalarına yüksek skor verir. Göreli uzaklık bu uzaklığı kümenin ortalama uzaklığına böler ve her kümenin yayılımını hesaba katar. İkisi de kümelemenin varsayımlarını devralır: kümeler yuvarlak değilse ya da küme sayısı yanlışsa ikisi de yanılabilir.
</details>

<details><summary>6. LoOP, LOF'a göre hangi sorunu çözer?</summary>

LOF'un ölçeği veriden veriye değişir ve evrensel bir eşiği yoktur. LoOP skoru, verideki bütün noktaların PLOF dağılımına göre normalleştirip hata fonksiyonuyla 0–1 arasına taşır; böylece 0,9 gibi bir değer her veride "büyük olasılıkla aykırı" anlamına gelir.
</details>

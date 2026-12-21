## Bu konu neden var?

**Undersampling (alt örnekleme)**, dengesiz bir veri setinde çoğunluk sınıfının örneklerinin bir kısmını eğitim verisinden çıkarma işlemidir. Çıkarmanın iki farklı amacı olabilir ve yöntemler bu amaca göre iki aileye ayrılır:

- **Dengeleme (balancing):** çoğunluğu azınlık kadar ya da belirli bir orana kadar küçültmek. Rastgele undersampling, NearMiss ve cluster centroids bu ailedendir. Çoğunluğun büyük kısmı atılır.
- **Temizleme (cleaning):** sadece sınıf sınırında ya da azınlığın içinde kalan, sınıflandırıcıyı yanıltan çoğunluk örneklerini atmak. Tomek links, ENN, RENN ve one-sided selection bu ailedendir. Çoğunluğun büyük kısmı yerinde kalır.

[Imbalanced data](#dengesiz-veri) sayfası rastgele undersampling'i ve olasılık düzeltmesini kısaca anlatır; [Oversampling](#oversampling) sayfası ise azınlığı büyüten yöntemlerin teorisini türetir. Bu sayfa undersampling ailesini tek tek ele alır, iki aileyi birleştiren hibrit yöntemlerle bitirir ve hepsini aynı veride karşılaştırır.

Bu sayfa boyunca bir ağ güvenliği örneği kullanacağız. Bir şirketin ağındaki bağlantıların süresi ve paket sayısı ölçülüyor; bağlantıların küçük bir kısmı saldırı (azınlık), geri kalanı normal (çoğunluk). Elle çözülen örnekte 4 saldırı ve 10 normal bağlantı var (değerler ölçeklenmiştir):

| Saldırı | Süre | Paket | | Normal | Süre | Paket |
|---|---|---|---|---|---|---|
| S1 | 1,0 | 1,0 | | N1 | 2,0 | 2,5 |
| S2 | 1,5 | 2,0 | | N2 | 3,5 | 3,4 |
| S3 | 2,5 | 1,5 | | N3 | 4,0 | 2,0 |
| S4 | 3,2 | 3,0 | | N4 | 5,0 | 4,0 |
| | | | | N5 | 5,5 | 5,5 |
| | | | | N6 | 6,0 | 3,0 |
| | | | | N7 | 4,5 | 6,0 |
| | | | | N8 | 7,0 | 5,0 |
| | | | | N9 | 6,5 | 6,5 |
| | | | | N10 | 3,0 | 5,0 |

N1 saldırıların tam ortasındadır; N2 ve N3 sınırdadır; N4–N9 normal bağlantıların kendi bölgesindedir.

**Kısaca:** undersampling çoğunluk örneklerini atar. Dengeleme yöntemleri çoğunluğun çoğunu atarak sınıfları eşitler; temizleme yöntemleri sadece sınırı bulandıran örnekleri atar. İkisinin hem amacı hem sonucu farklıdır.

## Rastgele undersampling ve teorisi

**Rastgele undersampling (random undersampling, RUS)**, çoğunluk sınıfının her örneğini bağımsız olarak belirli bir $\beta$ olasılığıyla tutan (ya da çoğunluktan rastgele belirli sayıda örnek seçen) ve azınlığın tamamını tutan yöntemdir.

### Case-control örnekleme: eğimler değişmez, sabit terim kayar

Rastgele undersampling istatistikte yeni bir fikir değildir. Epidemiyolojide nadir hastalıkları incelemek için kullanılan **case-control (vaka-kontrol) çalışmaları** tam olarak bunu yapar: bütün hastalar (vakalar) ve sağlıklı insanların küçük bir örneklemi (kontroller) incelenir. Prentice ve Pyke (1979), böyle bir örneklemde lojistik regresyonun eğim katsayılarının doğru tahmin edildiğini, sadece sabit terimin kaydığını göstermiştir. Bunun nedeni Bayes kuralından görülür. Çoğunluğu $\beta$ olasılığıyla tuttuğumuzda, örneklemdeki olasılık $p_s$ ile gerçek olasılık $p$ arasında şu bağ vardır:

$$p_s = \frac{p}{p + \beta\,(1 - p)} \quad\Longleftrightarrow\quad \operatorname{logit}(p_s) = \operatorname{logit}(p) - \ln\beta$$

**Terimler:**
- $\beta$: çoğunluk örneklerinin tutulma oranı; $0 < \beta \le 1$. Örneğin 0,1, normal bağlantıların onda birinin tutulduğu demektir.
- $p$: gerçek dağılımda bir örneğin saldırı olma olasılığı.
- $p_s$: alt örneklenmiş veride aynı örneğin saldırı olma olasılığı. Payda, çoğunluk olasılığının $\beta$ ile küçüldüğünü gösterir.
- $\operatorname{logit}(p) = \ln\frac{p}{1-p}$: log-odds.

Sağdaki eşitlik şunu söyler: gerçek model $\operatorname{logit}(p) = b_0 + w^\top x$ ise, alt örneklenmiş verideki model $\operatorname{logit}(p_s) = (b_0 - \ln\beta) + w^\top x$'tir. Eğimler $w$ aynıdır; sadece sabit terim $-\ln\beta$ kadar artar ($\beta = 0{,}1$ için $+2{,}303$). Python bölümünde 400.000 gözlemlik, gerçekten lojistik bir modelden üretilmiş veride tam veri eğimleri (1,012; −0,508; 0,811; 0,006), alt örneklenmiş veride (1,012; −0,492; 0,813; −0,002) çıkar ve sabit terim farkı 2,307'dir. Ama bu sonuç sadece model doğru belirlenmişse geçerlidir: lojistik olmayan bir veride (make_classification) eğimler de değişir (0,916'dan 0,624'e gibi). King ve Zeng (2001) bu düzeltmeyi nadir olaylar için sosyal bilimlere taşımıştır.

Gerçek olasılığa geri dönmek için eşitlik tersine çevrilir:

$$p = \frac{\beta\, p_s}{\beta\, p_s - p_s + 1}$$

Python bölümünde alt örneklenmiş veride eğitilen lojistik regresyonun ortalama tahmini 0,370'tir; bu formülle düzeltilince 0,057'ye iner (gerçek oran 0,058) ve Brier skoru 0,174'ten 0,047'ye düşer.

### Bedel: varyans

Undersampling'in bedeli bilgi kaybıdır. Eğimler yansız kalsa da tahmin daha az veriyle yapılır ve varyansı artar. Fisher bilgisi açısından bakınca, nadir olay probleminde bilginin çoğu azınlık örneklerinden gelir; çoğunluğun bir kısmını atmak bu yüzden ilk başta az kayba yol açar, ama $\beta$ çok küçüldükçe (örneğin tam 1:1 dengeye inince) kayıp hızla büyür. Bu, undersampling'in neden büyük veride hız için mantıklı (çoğunluğun %90'ını atıp eğitimi 10 kat hızlandırmak), küçük veride ise zararlı olduğunu açıklar.

Kaybı telafi etmenin en iyi yolu **toplulaştırmadır**. **EasyEnsemble** (Liu, Wu ve Zhou, 2009) çoğunluktan farklı rastgele alt örneklemler alır, her biriyle ayrı bir model eğitir ve tahminlerin ortalamasını alır; böylece çoğunluğun tamamı kullanılmış olur. **Balanced random forest** (Chen, Liaw ve Breiman, 2004) aynı fikri her ağaç için ayrı bir dengeli bootstrap örneklemiyle uygular. Ortalama almak, [bagging](#bagging) sayfasında türetildiği gibi, tek modelin varyansını düşürür.

**Kısaca:** rastgele undersampling case-control örneklemedir: doğru belirlenmiş bir lojistik modelde eğimleri değiştirmez, sabit terimi $-\ln\beta$ kadar kaydırır. Bedeli varyanstır; toplulaştırma (EasyEnsemble, balanced random forest) bu bedeli azaltır.

## Temizleme yöntemleri

Temizleme yöntemlerinin kökeni sınıflandırmadan çok **en yakın komşu kuralının düzenlenmesidir (editing)**. Cover ve Hart (1967), 1-NN kuralının asimptotik hatasının Bayes hatasının en fazla iki katı olduğunu göstermiştir. Sorun, sınıfların iç içe geçtiği bölgelerdeki örneklerdir: bu bölgede rastgele duran bir örnek, kendi çevresine yanlış sınıfı yayar. Wilson (1972), komşularının çoğunluğuyla uyuşmayan örnekleri silerek "düzenlenmiş" veride 1-NN'in hatasının Bayes hatasına çok daha yaklaştığını göstermiştir. Dengesiz veride bu fikir sadece çoğunluk örneklerine uygulanır: azınlığın örnekleri değerli olduğu için hiçbiri silinmez.

### Tomek links

**Tomek bağı (Tomek link)**, farklı sınıflardan iki örneğin birbirinin en yakın komşusu olduğu çifttir (Tomek, 1976). Böyle bir çift ya sınıf sınırının tam üzerindedir ya da örneklerden biri gürültüdür. Tomek links yöntemi bu çiftlerdeki çoğunluk örneklerini siler (ya da isteğe bağlı olarak iki örneği de).

**Örnek.** Her örneğin en yakın komşusuna bakalım. S2'nin en yakın komşusu N1'dir (0,71) ve N1'in en yakın komşusu da S2'dir: bu bir Tomek bağıdır. S4 ile N2 de birbirinin en yakın komşusudur (0,50). Başka Tomek bağı yoktur; örneğin S1'in en yakın komşusu S2'dir ve aynı sınıftandır. Yöntem N1 ve N2'yi siler; 8 normal bağlantı kalır. Tomek links çok az örnek siler: Python bölümündeki 4.708 çoğunluk örneğinden sadece 47'sini.

### ENN, RENN ve AllKNN

**ENN (Edited Nearest Neighbours)**, her çoğunluk örneğinin $k$ en yakın komşusuna bakan ve komşuları tarafından "yanlış sınıflandırılan" çoğunluk örneklerini silen yöntemdir (Wilson, 1972). "Yanlış sınıflandırma"nın iki tanımı vardır ve kaynaklar burada ayrışır: Wilson'ın orijinal kuralında komşuların çoğunluk oyu kullanılır (`kind_sel="mode"`); imbalanced-learn'ün varsayılanı ise daha katıdır ve komşuların hepsinin çoğunluk sınıfından olmasını ister (`kind_sel="all"`), yani tek bir azınlık komşusu bile silinmeye yeter.

**Örnek ($k = 3$).** N1'in komşuları S2, S3 ve S4'tür: üçü de saldırı, N1 silinir. N3'ün komşuları S4, N2 ve S3'tür: ikisi saldırı, çoğunluk oyuyla silinir. N2'nin komşuları S4, N3 ve N4'tür, N10'unkiler N2, N7 ve S4'tür: birer saldırı komşuları vardır. Çoğunluk oyuyla N2 ve N10 kalır (8 normal bağlantı kalır); "hepsi" kuralıyla onlar da silinir ve sadece N4–N9 kalır (6 normal bağlantı).

**RENN (Repeated ENN)**, ENN'i hiçbir örnek silinmeyene kadar tekrar eder; her silme yeni sınır noktaları ortaya çıkarabildiği için temizlik derinleşir. Örnekte RENN ("hepsi" kuralıyla) sadece N5, N7, N8 ve N9'u bırakır. **AllKNN** (Tomek, 1976) ENN'i $k = 1, 2, \dots, K$ için sırayla uygular; küçük $k$ yerel gürültüyü, büyük $k$ daha geniş sınır bölgelerini temizler.

### Neighbourhood cleaning rule

**Neighbourhood cleaning rule (NCR)** (Laurikkala, 2001), ENN'i iki adımda uygular: önce ENN ile çoğunluk gürültüsünü siler, sonra azınlık örneklerinin komşuluğunda bulunan ve azınlığı yanlış sınıflandırmaya yol açan çoğunluk örneklerini de siler. Amaç, azınlığın çevresini daha agresif ama yine de yerel olarak temizlemektir.

**Kısaca:** temizleme yöntemleri sınıf sınırını bulandıran çoğunluk örneklerini siler. Tomek links sadece karşılıklı en yakın komşu çiftlerini, ENN komşuları tarafından yanlış sınıflandırılanları siler; RENN ve AllKNN bu temizliği derinleştirir. Çoğunluğun büyük kısmı yerinde kaldığı için olasılıklar fazla bozulmaz.

## Dengeleme yöntemleri: NearMiss ve cluster centroids

### NearMiss 1, 2 ve 3

**NearMiss**, çoğunluk örneklerini azınlığa olan uzaklıklarına göre seçen ve azınlık sayısı kadar çoğunluk örneği tutan yöntemler ailesidir (Mani ve Zhang, 2003):

- **NearMiss-1:** en yakın 3 azınlık örneğine ortalama uzaklığı en küçük olan çoğunluk örneklerini tutar.
- **NearMiss-2:** en uzak 3 azınlık örneğine ortalama uzaklığı en küçük olanları tutar; yani bütün azınlığa genel olarak yakın olanları.
- **NearMiss-3:** önce her azınlık örneği için ona en yakın $M$ çoğunluk örneğini aday olarak işaretler; sonra adaylar arasından azınlığa ortalama uzaklığı en büyük olanları seçer. Böylece her azınlık örneğinin çevresinde çoğunluk temsilcisi bulunur.

**Örnek.** Her normal bağlantının en yakın 3 saldırıya ortalama uzaklığı N1 için 1,042, N2 için 1,696, N3 için 1,787, N10 için 2,967'dir; diğerleri daha uzaktadır. NearMiss-1 bu dört bağlantıyı tutar (N1, N2, N3, N10). En uzak 3 saldırıya ortalama uzaklıklar N1 için 1,407, N3 için 2,414, N2 için 2,685 ve N10 için 3,787'dir; NearMiss-2 de aynı dördünü seçer. NearMiss-3'te her saldırının en yakın 3 normal komşusunun birleşimi sadece N1, N2 ve N3'tür; yöntem dört değil üç örnek tutabilir ve imbalanced-learn bunun için uyarı verir.

NearMiss'in teorik sorunu açıktır: çoğunluğu azınlığa en çok benzeyen örneklerle temsil eder. Model, çoğunluğun tipik örneklerini hiç görmez ve normal bağlantıların nasıl göründüğünü öğrenemez; çoğunluğun gerçek dağılımı ağır biçimde çarpıtılır. Örnekte N4–N9'un hepsi atılmıştır. Python bölümündeki deneyde NearMiss-1 histogram tabanlı boosting'in PR-AUC'sini 0,617'den 0,109'a, ROC-AUC'sini 0,862'den 0,663'e düşürür. Literatürde de NearMiss'in, özellikle NearMiss-1 ve 2'nin, genellikle en kötü sonuç veren yöntemler arasında olduğu bildirilir.

### Cluster centroids

**Cluster centroids**, çoğunluk sınıfını K-Means ile azınlık sayısı kadar kümeye ayıran ve çoğunluğu bu kümelerin merkezleriyle temsil eden yöntemdir (Yen ve Lee, 2009). Merkezler gerçek örnekler değildir; istenirse her merkeze en yakın gerçek örnek kullanılabilir (imbalanced-learn'de `voting="hard"`). NearMiss'ten farklı olarak cluster centroids çoğunluğun bütün bölgelerini temsil etmeye çalışır: her merkez çoğunluğun bir parçasının özetidir.

**Örnek.** Dört kümenin merkezleri (3,17; 2,63), (5,50; 3,50), (3,75; 5,50) ve (6,33; 5,67) çıkar. İlk merkez N1, N2 ve N3'ün, ikincisi N4 ve N6'nın, üçüncüsü N7 ve N10'un, dördüncüsü N5, N8 ve N9'un ortalamasıdır. İlk merkezin saldırılara yakın olduğuna dikkat et: N1'in saldırıların içinde olması merkezi saldırılara doğru çeker.

Kümelemenin bir bedeli vardır: merkezler sınıf sınırını yumuşatır ve çoğunluğun yoğunluğunu kaybeder (yoğun bir bölge de seyrek bir bölge de tek bir merkezle temsil edilir). Merkezlerin ağırlıklarını küme büyüklüğüyle orantılı tutmak bu sorunu azaltır.

**Kısaca:** NearMiss çoğunluğu azınlığa en yakın örneklerle temsil eder ve dağılımı çarpıtır; cluster centroids ise çoğunluğu kümelerin merkezleriyle özetler ve bütün bölgeleri temsil eder, ama yoğunluk bilgisini kaybeder.

## CNN ve one-sided selection

**CNN (Condensed Nearest Neighbour)**, 1-NN kuralıyla bütün eğitim verisini doğru sınıflandıran en küçük alt kümelerden birini arayan yöntemdir (Hart, 1968). Bütün azınlık örnekleri ve rastgele tek bir çoğunluk örneğiyle başlanır. Çoğunluk örnekleri sırayla gezilir; alt kümedeki 1-NN bir örneği yanlış sınıflandırıyorsa, o örnek alt kümeye eklenir. Hiçbir ekleme yapılmayana kadar tekrar edilir. Sonuçta çoğunluğun iç bölgesindeki örnekler atılır, çünkü onları komşuları zaten doğru sınıflandırır; sadece sınıra yakın örnekler kalır. Örnekte CNN, rastgele başlangıç olarak N6'yı seçer ve N1, N2 ve N3'ü ekler.

CNN'in iki zayıflığı vardır. Birincisi, sınırdaki gürültülü örnekleri tutar, çünkü onlar yanlış sınıflandırılan örneklerdir. İkincisi, sonucu örneklerin gezilme sırasına bağlıdır. Ayrıca yavaştır: Python bölümünde diğer yöntemler saniyenin altında çalışırken CNN 13 saniye sürer.

**One-sided selection (OSS)** (Kubat ve Matwin, 1997), CNN'in bu iki sorununu iki adımla çözmeye çalışır: önce CNN benzeri tek bir geçişle çoğunluğun gereksiz iç örneklerini atar, sonra kalan veride Tomek bağlarındaki çoğunluk örneklerini (sınırdaki gürültüyü) siler. İsmi, sadece bir sınıfa (çoğunluğa) dokunduğu için "tek taraflı"dır.

## Hibrit yöntemler: SMOTE + Tomek ve SMOTE + ENN

Oversampling ve temizleme birbirini tamamlar: SMOTE azınlığı büyütürken sentetik örnekleri bazen çoğunluğun içine koyar; temizleme yöntemleri ise sınırda çakışan örnekleri siler. Batista ve diğerleri (2003, 2004), bu ikisini birleştirmeyi önermiştir:

- **SMOTE + Tomek:** önce SMOTE uygulanır, sonra Tomek bağları (iki sınıftan da) silinir. Sınırda üst üste binen sentetik ve gerçek örnekler temizlenir.
- **SMOTE + ENN:** önce SMOTE, sonra ENN uygulanır. ENN daha çok örnek sildiği için temizlik daha agresiftir.

Bu yöntemler hem azınlığı hem çoğunluğu değiştirdiği için oversampling'in olasılıkları şişirme sorununu da taşır.

## Kaynaklar nerede ayrışıyor?

İki ayrışma noktası vardır. Birincisi tanımlardadır: ENN'in "yanlış sınıflandırma" ölçütü Wilson'ın makalesinde çoğunluk oyudur, imbalanced-learn'ün varsayılanı ise bütün komşuların uyuşmasıdır; aynı ismin iki uygulaması farklı sayıda örnek siler (örnekte 2'ye karşı 4). NearMiss-3'ün açıklaması da kaynaklara göre değişir; bazı kaynaklar onu tek adımlı bir yöntem olarak anlatır, imbalanced-learn iki adımlı uygular. İkincisi değerlendirmededir: Batista ve diğerleri (2004) hibrit yöntemlerin AUC'yi artırdığını bildirir; ama aynı çalışmalarda karşılaştırma çoğu zaman eşik 0,5'te ya da az sayıda veri setinde yapılır. Olasılık kalitesine bakan çalışmalar (van den Goorbergh ve diğerleri, 2022) dengeleme yöntemlerinin kalibrasyonu ciddi biçimde bozduğunu gösterir. Bu sayfadaki deney ikisinin arasında bir tablo çizer: temizleme yöntemleri ne kazandırır ne kaybettirir, dengeleme yöntemleri ise PR-AUC'yi ve olasılıkları bozar.

## Simülasyon

Simülasyonda üç farklı veri üzerinde on yöntemi karşılaştırabilirsin. Sınıflandırıcı, kalan veriyle eğitilen bir kNN'dir (k = 15).

<!-- sim -->

Denemeye değer birkaç şey (sayılar 8 farklı örneklemin ortalamasıdır, azınlık oranı %10):

- **Etiket gürültüsü, temizleme:** azınlığın bölgesine birkaç çoğunluk örneği karışmış. RENN bunların çoğunu siler ve 453 çoğunluk örneğinden 434'ünü tutar; recall %85'ten %92'ye çıkar, precision %71'de kalır ve PR-AUC 0,730'dan 0,739'a yükselir. Ortalama tahmin %10'dan sadece %13'e çıkar.
- **Aynı veri, dengeleme:** RUS çoğunluğu 47 örneğe indirir; recall %100'e çıkar, ama precision %60'a düşer ve ortalama tahmin %17'ye şişer. OSS ve CNN çoğunluğu 15 ve 25 örneğe indirir; precision %32 ve %57'ye düşer ve ortalama tahmin %40–53'e çıkar.
- **Halka biçimli çoğunluk, NearMiss-1 ve cluster centroids:** azınlık çoğunluğun ortasında bir küme. NearMiss-1, tuttuğu 55 çoğunluk örneğini azınlığın hemen çevresinden seçer; dış bölgeler hiç temsil edilmez ve precision %100'den %36'ya düşer. Cluster centroids aynı sayıda merkezle bütün halkayı kapsar ve PR-AUC'yi korur (0,986).

## Python ile

Kod elle çözülen örneği imbalanced-learn ile tekrarlar (ENN'in iki kuralı dahil); case-control teorisini doğru belirlenmiş ve yanlış belirlenmiş iki lojistik modelde sınar; 13 örnekleme yöntemini üç modelle ve iki topluluk yöntemini %5 azınlıklı bir veride, 2 tekrar ve 5 katlı çapraz doğrulamayla karşılaştırır; her yöntemin kaç çoğunluk örneği bıraktığını sayar ve son olarak rastgele undersampling'in olasılık düzeltmesini uygular. scikit-learn 1.10 ve imbalanced-learn 0.14 kullanıldı.

```python
import numpy as np, pandas as pd, time, warnings
from sklearn.datasets import make_classification
from sklearn.model_selection import StratifiedKFold, cross_val_predict
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.neighbors import KNeighborsClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import MiniBatchKMeans
from sklearn.metrics import average_precision_score, roc_auc_score, brier_score_loss
from imblearn.pipeline import make_pipeline
from imblearn.under_sampling import (RandomUnderSampler, TomekLinks, EditedNearestNeighbours, RepeatedEditedNearestNeighbours, AllKNN, NearMiss,
                                     ClusterCentroids, CondensedNearestNeighbour, OneSidedSelection, NeighbourhoodCleaningRule)
from imblearn.combine import SMOTETomek, SMOTEENN
from imblearn.ensemble import EasyEnsembleClassifier, BalancedRandomForestClassifier
warnings.filterwarnings("ignore")

# 1) Elle çözülen örnek: 4 saldırı (S1-S4), 10 normal bağlantı (N1-N10); özellikler ölçeklenmiş süre ve paket sayısı
P = np.array([[1.0, 1.0], [1.5, 2.0], [2.5, 1.5], [3.2, 3.0]])
Nn = np.array([[2.0, 2.5], [3.5, 3.4], [4, 2], [5, 4], [5.5, 5.5], [6, 3], [4.5, 6], [7, 5], [6.5, 6.5], [3, 5]])
X = np.vstack([P, Nn]); y = np.r_[np.ones(4, int), np.zeros(10, int)]; ad = [f"S{i+1}" for i in range(4)] + [f"N{i+1}" for i in range(10)]
for s in [TomekLinks(), EditedNearestNeighbours(n_neighbors=3, kind_sel="mode"), EditedNearestNeighbours(n_neighbors=3, kind_sel="all"), RepeatedEditedNearestNeighbours(n_neighbors=3),
          NearMiss(version=1, n_neighbors=3), NearMiss(version=2, n_neighbors=3), CondensedNearestNeighbour(random_state=0)]:
    s.fit_resample(X, y); ad_ = type(s).__name__ + (f"-{s.version}" if hasattr(s, "version") else "") + (f" ({s.kind_sel})" if hasattr(s, "kind_sel") and type(s).__name__ == "EditedNearestNeighbours" else "")
    print(f"{ad_:38s} kalan normaller:", [ad[i] for i in s.sample_indices_ if y[i] == 0])
from sklearn.cluster import KMeans
Xr, yr = ClusterCentroids(estimator=KMeans(4, n_init=10, random_state=0), random_state=0).fit_resample(X, y); print("ClusterCentroids merkezleri:", np.round(Xr[yr == 0], 2).tolist())

# 2) Undersampling ve lojistik regresyon: model doğruysa eğimler değişmez, sabit terim ln(beta) kadar kayar (case-control teorisi)
g = np.random.default_rng(1); Xb = g.normal(size=(400_000, 4)); w = np.array([1.0, -0.5, 0.8, 0.0])
yb = (g.random(len(Xb)) < 1 / (1 + np.exp(-(-4.5 + Xb @ w)))).astype(int)
beta = 0.1; keep = (yb == 1) | (g.random(len(yb)) < beta)
full = LogisticRegression(max_iter=3000).fit(Xb, yb); rus = LogisticRegression(max_iter=3000).fit(Xb[keep], yb[keep])
print(f"\nolay oranı {yb.mean():.4f} | gerçek eğimler {w} | gerçek sabit -4.5")
print("tam veri katsayıları :", np.round(full.coef_[0], 3), "sabit:", round(full.intercept_[0], 3))
print("RUS (beta=0,1) katsayı:", np.round(rus.coef_[0], 3), "sabit:", round(rus.intercept_[0], 3), "| sabit farkı:", round(rus.intercept_[0] - full.intercept_[0], 3), "| -ln(beta):", round(-np.log(beta), 3))
Xm, ym = make_classification(400_000, n_features=4, n_informative=4, n_redundant=0, weights=[0.98], class_sep=1.0, flip_y=0, random_state=1)
keep = (ym == 1) | (g.random(len(ym)) < beta)
f2 = LogisticRegression(max_iter=3000).fit(Xm, ym); r2 = LogisticRegression(max_iter=3000).fit(Xm[keep], ym[keep])
print("model yanlışsa (make_classification): tam", np.round(f2.coef_[0], 3), "| RUS", np.round(r2.coef_[0], 3))

# 3) Karşılaştırma: %5 azınlık, 6 özellik, 2 tekrar x 5 kat; örnekleme sadece eğitim katlarında
samplers = {"yok": None, "RUS": RandomUnderSampler(random_state=0), "Tomek": TomekLinks(), "ENN": EditedNearestNeighbours(), "RENN": RepeatedEditedNearestNeighbours(),
            "AllKNN": AllKNN(), "NearMiss-1": NearMiss(version=1), "NearMiss-3": NearMiss(version=3), "ClusterCentroids": ClusterCentroids(estimator=MiniBatchKMeans(n_init=3, random_state=0), random_state=0),
            "CNN": CondensedNearestNeighbour(random_state=0), "OSS": OneSidedSelection(random_state=0), "NCR": NeighbourhoodCleaningRule(),
            "SMOTE+Tomek": SMOTETomek(random_state=0), "SMOTE+ENN": SMOTEENN(random_state=0)}
models = {"lojistik": lambda: make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000)), "HGB": lambda: HistGradientBoostingClassifier(random_state=0),
          "kNN k=15": lambda: make_pipeline(StandardScaler(), KNeighborsClassifier(15))}
rows = []
for seed in range(2):
    Xs, ys = make_classification(5000, n_features=6, n_informative=4, n_redundant=1, weights=[0.95], class_sep=0.8, flip_y=0.02, random_state=10 + seed)
    cv = StratifiedKFold(5, shuffle=True, random_state=seed)
    for mn, mk in models.items():
        for sn, s in samplers.items():
            t = time.perf_counter(); pipe = make_pipeline(s, mk()) if s is not None else mk()
            p = cross_val_predict(pipe, Xs, ys, cv=cv, method="predict_proba")[:, 1]
            rows.append({"model": mn, "örnekleme": sn, "PR-AUC": average_precision_score(ys, p), "ROC-AUC": roc_auc_score(ys, p), "Brier": brier_score_loss(ys, p), "ort. olasılık": p.mean(), "süre (s)": time.perf_counter() - t})
    for mn, m in {"EasyEnsemble (10 x RUS + AdaBoost)": EasyEnsembleClassifier(10, random_state=0), "BalancedRandomForest": BalancedRandomForestClassifier(300, sampling_strategy="all", replacement=True, bootstrap=False, n_jobs=-1, random_state=0)}.items():
        t = time.perf_counter(); p = cross_val_predict(m, Xs, ys, cv=cv, method="predict_proba")[:, 1]
        rows.append({"model": mn, "örnekleme": "(içinde)", "PR-AUC": average_precision_score(ys, p), "ROC-AUC": roc_auc_score(ys, p), "Brier": brier_score_loss(ys, p), "ort. olasılık": p.mean(), "süre (s)": time.perf_counter() - t})
R = pd.DataFrame(rows).groupby(["model", "örnekleme"], sort=False).mean().round(3); print("\ngerçek oran ~", round(ys.mean(), 3)); print(R.to_string())

# 4) Kalan çoğunluk sayıları (ilk verinin tamamında)
Xs, ys = make_classification(5000, n_features=6, n_informative=4, n_redundant=1, weights=[0.95], class_sep=0.8, flip_y=0.02, random_state=10)
print("\nçoğunluk sayısı, öncesi:", int((ys == 0).sum()), "| sonrası:", {k: int((s.fit_resample(Xs, ys)[1] == 0).sum()) for k, s in samplers.items() if s is not None and "SMOTE" not in k})

# 5) RUS olasılığını düzeltmek: p = beta * p_s / (beta * p_s - p_s + 1)
cv = StratifiedKFold(5, shuffle=True, random_state=0); b = (ys == 1).sum() / (ys == 0).sum()
p_s = cross_val_predict(make_pipeline(RandomUnderSampler(random_state=0), StandardScaler(), LogisticRegression(max_iter=2000)), Xs, ys, cv=cv, method="predict_proba")[:, 1]
p_c = b * p_s / (b * p_s - p_s + 1)
print(f"beta = {b:.4f} | gerçek oran {ys.mean():.4f} | RUS ort. olasılık {p_s.mean():.4f}, Brier {brier_score_loss(ys, p_s):.4f} | düzeltilmiş {p_c.mean():.4f}, Brier {brier_score_loss(ys, p_c):.4f}")
```

Çıktı:

```
TomekLinks                             kalan normaller: ['N3', 'N4', 'N5', 'N6', 'N7', 'N8', 'N9', 'N10']
EditedNearestNeighbours (mode)         kalan normaller: ['N2', 'N4', 'N5', 'N6', 'N7', 'N8', 'N9', 'N10']
EditedNearestNeighbours (all)          kalan normaller: ['N4', 'N5', 'N6', 'N7', 'N8', 'N9']
RepeatedEditedNearestNeighbours        kalan normaller: ['N5', 'N7', 'N8', 'N9']
NearMiss-1                             kalan normaller: ['N1', 'N2', 'N3', 'N10']
NearMiss-2                             kalan normaller: ['N1', 'N3', 'N2', 'N10']
CondensedNearestNeighbour              kalan normaller: ['N6', 'N1', 'N2', 'N3']
ClusterCentroids merkezleri: [[3.75, 5.5], [6.33, 5.67], [5.5, 3.5], [3.17, 2.63]]

olay oranı 0.0254 | gerçek eğimler [ 1.  -0.5  0.8  0. ] | gerçek sabit -4.5
tam veri katsayıları : [ 1.012 -0.508  0.811  0.006] sabit: -4.511
RUS (beta=0,1) katsayı: [ 1.012 -0.492  0.813 -0.002] sabit: -2.204 | sabit farkı: 2.307 | -ln(beta): 2.303
model yanlışsa (make_classification): tam [-0.173 -0.382  0.916  0.537] | RUS [-0.218 -0.492  0.624  0.319]

gerçek oran ~ 0.059
                                                     PR-AUC  ROC-AUC  Brier  ort. olasılık  süre (s)
model                              örnekleme                                                        
lojistik                           yok                0.345    0.768  0.046          0.059     0.051
                                   RUS                0.274    0.777  0.187          0.394     0.031
                                   Tomek              0.346    0.768  0.046          0.060     0.079
                                   ENN                0.346    0.767  0.046          0.066     0.090
                                   RENN               0.343    0.767  0.047          0.069     0.482
                                   AllKNN             0.345    0.767  0.047          0.067     0.269
                                   NearMiss-1         0.231    0.767  0.172          0.382     0.104
                                   NearMiss-3         0.307    0.741  0.186          0.418     0.086
                                   ClusterCentroids   0.301    0.776  0.183          0.397     0.730
                                   CNN                0.311    0.776  0.091          0.252    13.213
                                   OSS                0.342    0.768  0.047          0.060     0.102
                                   NCR                0.345    0.767  0.047          0.066     0.114
                                   SMOTE+Tomek        0.292    0.777  0.180          0.381     0.132
                                   SMOTE+ENN          0.290    0.777  0.200          0.399     0.158
HGB                                yok                0.617    0.862  0.033          0.042     0.849
                                   RUS                0.488    0.851  0.141          0.274     0.283
                                   Tomek              0.615    0.862  0.033          0.044     0.806
                                   ENN                0.602    0.864  0.034          0.052     0.812
                                   RENN               0.584    0.865  0.036          0.056     1.088
                                   AllKNN             0.597    0.863  0.034          0.054     0.846
                                   NearMiss-1         0.109    0.663  0.516          0.643     0.307
                                   NearMiss-3         0.328    0.761  0.215          0.385     0.295
                                   ClusterCentroids   0.540    0.862  0.120          0.250     0.559
                                   CNN                0.569    0.838  0.046          0.118    13.711
                                   OSS                0.610    0.858  0.033          0.045     0.793
                                   NCR                0.615    0.860  0.033          0.052     0.820
                                   SMOTE+Tomek        0.612    0.858  0.060          0.147     0.923
                                   SMOTE+ENN          0.578    0.861  0.075          0.154     0.922
kNN k=15                           yok                0.555    0.835  0.036          0.042     0.051
                                   RUS                0.502    0.854  0.120          0.309     0.041
                                   Tomek              0.555    0.835  0.036          0.043     0.097
                                   ENN                0.548    0.836  0.035          0.048     0.109
                                   RENN               0.541    0.841  0.036          0.051     0.406
                                   AllKNN             0.547    0.839  0.035          0.050     0.213
                                   NearMiss-1         0.331    0.759  0.150          0.338     0.070
                                   NearMiss-3         0.317    0.769  0.180          0.401     0.061
                                   ClusterCentroids   0.533    0.864  0.120          0.317     0.328
                                   CNN                0.572    0.861  0.052          0.178    14.213
                                   OSS                0.557    0.835  0.036          0.043     0.133
                                   NCR                0.551    0.840  0.035          0.049     0.146
                                   SMOTE+Tomek        0.490    0.845  0.102          0.197     0.170
                                   SMOTE+ENN          0.396    0.842  0.125          0.218     0.197
EasyEnsemble (10 x RUS + AdaBoost) (içinde)           0.318    0.800  0.212          0.461     3.350
BalancedRandomForest               (içinde)           0.563    0.870  0.090          0.257     5.928

çoğunluk sayısı, öncesi: 4708 | sonrası: {'RUS': 292, 'Tomek': 4661, 'ENN': 4413, 'RENN': 4312, 'AllKNN': 4369, 'NearMiss-1': 292, 'NearMiss-3': 292, 'ClusterCentroids': 292, 'CNN': 571, 'OSS': 4649, 'NCR': 4306}
beta = 0.0620 | gerçek oran 0.0584 | RUS ort. olasılık 0.3703, Brier 0.1744 | düzeltilmiş 0.0572, Brier 0.0472
```

Tablo iki aileyi net biçimde ayırır. Temizleme yöntemleri (Tomek, ENN, RENN, AllKNN, OSS, NCR) çoğunluğun %91–99'unu tutar; üç modelde de PR-AUC yöntemsiz modelle hemen hemen aynıdır ve olasılıklar neredeyse kalibre kalır (lojistikte ortalama olasılık 0,059–0,069, gerçek oran 0,059). Dengeleme yöntemleri (RUS, NearMiss, cluster centroids) çoğunluğu 4.708'den 292'ye indirir ve hepsi PR-AUC'yi düşürür; en ağır kayıp NearMiss-1'de görülür (boosting'de 0,617'den 0,109'a). Olasılıklar da bozulur: lojistikte ortalama tahmin 0,38–0,42'ye çıkar ve Brier skoru dört katına yükselir. Topluluk yöntemlerinden balanced random forest en yüksek ROC-AUC'yi (0,870) verir, ama PR-AUC'de dengelenmemiş boosting'in gerisinde kalır (0,563'e karşı 0,617). CNN kNN'de PR-AUC'yi az da olsa artıran tek dengeleme yöntemidir (0,555'ten 0,572'ye), ama diğerlerinden yüz kat yavaştır.

**Kısaca:** temizleme yöntemleri güvenlidir ama çoğu zaman az kazandırır; dengeleme yöntemleri bilgi atar, PR-AUC'yi ve olasılıkları bozar. Undersampling'in en güçlü gerekçesi hızdır; o zaman da olasılıklar düzeltilmeli ve tercihen toplulaştırma kullanılmalıdır.

## Ne zaman hangisi?

- **Veri çok büyük ve eğitim pahalıysa:** rastgele undersampling ile çoğunluğu küçült, ama tam 1:1'e değil (1:5 ya da 1:10 gibi). Olasılıkları $p = \beta p_s / (\beta p_s - p_s + 1)$ formülüyle düzelt ya da lojistik regresyonda sabit terime $\ln\beta$ ekle. Varyans kaybını azaltmak için birkaç farklı alt örneklemle eğitilmiş modellerin ortalamasını al (EasyEnsemble mantığı).
- **Sınırda etiket gürültüsü varsa:** ENN, RENN ya da Tomek links ile temizle; bunlar özellikle kNN gibi yerel modellerde faydalıdır. Temizliğin ne kadar örnek sildiğini kontrol et.
- **Azınlığın çevresi çoğunlukla doluysa ve SMOTE kullanılacaksa:** SMOTE + Tomek ya da SMOTE + ENN ile sentetik örneklerin çakışmasını azalt.
- **NearMiss'ten genellikle kaçın.** Çoğunluğu azınlığa en çok benzeyen örneklerle temsil etmek dağılımı çarpıtır. Az sayıda temsilci gerekiyorsa cluster centroids daha güvenlidir.
- **Her durumda:** örneklemeyi sadece eğitim katlarına uygula ([Data leakage](#leakage)), PR-AUC gibi eşikten bağımsız bir metrik ve dokunulmamış bir test setiyle değerlendir, eşiği maliyete göre seç ([Cost-sensitive learning](#cost-sensitive)) ve olasılık gerekiyorsa [kalibre et](#kalibrasyon).

## Sık görülen sorunlar ve nasıl çözülür?

- **Şişmiş olasılıklar.** Dengelenmiş veride eğitilen model gerçek riskten çok yüksek olasılıklar verir. *Çözüm:* $\beta$ ile olasılık düzeltmesi; lojistik regresyonda sabit terimi $\ln\beta$ kadar düzelt; ya da dokunulmamış bir sette kalibrasyon.
- **Bilgi kaybı ve kararsız modeller.** Çoğunluğun %95'ini atmak modelin varyansını artırır; farklı rastgele tohumlarla çok farklı modeller çıkar. *Çözüm:* daha az agresif bir oran seç, birden çok alt örneklemle eğitilmiş modellerin ortalamasını al (EasyEnsemble, balanced random forest) ya da undersampling yerine class weight kullan.
- **Çarpıtılmış çoğunluk dağılımı.** NearMiss çoğunluğu sadece sınır örnekleriyle temsil eder. *Çözüm:* cluster centroids ya da rastgele undersampling; bölgeleri temsil eden bir örnekleme.
- **Aşırı temizlik.** RENN ve AllKNN sınıflar çok iç içeyse çoğunluğun önemli bir kısmını silebilir ve sınırı azınlık lehine fazla kaydırır. *Çözüm:* silinen örnek sayısını izle, $k$'yı ve kuralı ("mode" ya da "all") çapraz doğrulamayla seç.
- **Yavaş yöntemler.** CNN ve RENN büyük veride çok yavaştır. *Çözüm:* önce rastgele undersampling ile veriyi küçült, sonra temizleme uygula; ya da sadece Tomek links gibi tek geçişli yöntemleri kullan.
- **Örneklemeyi bölmeden önce yapmak.** Temizleme yöntemleri bile test örneklerinin komşuluk bilgisini eğitime taşır. *Çözüm:* imbalanced-learn `Pipeline`'ı; test ve doğrulama setleri asla yeniden örneklenmez.
- **Grup ve zaman yapısı.** Aynı kullanıcının bağlantılarının bir kısmını atmak, bir kısmını tutmak sızıntıya ve yanlı örneklemeye yol açabilir. *Çözüm:* grup ya da zaman bazında örnekle ve gruplu çapraz doğrulama kullan.

## Kendini sına

<details><summary>1. Çoğunluğun %5'ini tutarak eğitilen bir model bir örnek için 0,6 diyor. Gerçek olasılık nedir?</summary>

$p = \beta p_s / (\beta p_s - p_s + 1) = 0{,}05 \times 0{,}6 / (0{,}03 - 0{,}6 + 1) = 0{,}03 / 0{,}43 = 0{,}070$. Model %60 dese de gerçek risk yaklaşık %7'dir.
</details>

<details><summary>2. Doğru belirlenmiş bir lojistik regresyon tam veride sabit terim −5,0 ve yaş katsayısı 0,03 veriyor. Çoğunluğun %10'u tutularak eğitilseydi hangi değerler beklenirdi?</summary>

Yaş katsayısı yine yaklaşık 0,03 olur; eğimler değişmez. Sabit terim $-5{,}0 - \ln 0{,}1 = -5{,}0 + 2{,}303 = -2{,}70$ olur.
</details>

<details><summary>3. A bir azınlık, B bir çoğunluk örneği. A'nın en yakın komşusu B, ama B'nin en yakın komşusu başka bir çoğunluk örneği C. A ve B bir Tomek bağı mıdır?</summary>

Hayır. Tomek bağı için iki örneğin karşılıklı olarak birbirinin en yakın komşusu olması gerekir. B'nin en yakın komşusu C olduğu için bağ yoktur ve Tomek links B'yi silmez.
</details>

<details><summary>4. Bir çoğunluk örneğinin 3 komşusundan biri azınlık. ENN onu siler mi?</summary>

Kurala bağlıdır. Wilson'ın çoğunluk oyu kuralında (mode) 3 komşunun 2'si çoğunluk olduğu için örnek tutulur. imbalanced-learn'ün varsayılan "all" kuralında bütün komşuların çoğunluk olması gerektiği için örnek silinir.
</details>

<details><summary>5. NearMiss-1 neden çoğu zaman kötü sonuç verir?</summary>

Çoğunluktan sadece azınlığa en yakın örnekleri tutar. Model çoğunluğun tipik örneklerini hiç görmez ve çoğunluğun dağılımı ağır biçimde çarpıtılır; uzak bölgelerdeki çoğunluk örneklerinin nasıl sınıflandırılacağını öğrenemez. Deneyde boosting'in PR-AUC'si 0,617'den 0,109'a düşer.
</details>

<details><summary>6. CNN neden gürültüye duyarlıdır ve OSS bunu nasıl düzeltir?</summary>

CNN, alt kümedeki 1-NN'in yanlış sınıflandırdığı örnekleri ekler; sınırdaki gürültülü örnekler tam olarak yanlış sınıflandırılan örnekler olduğu için tutulur. OSS, CNN benzeri adımdan sonra Tomek bağlarındaki çoğunluk örneklerini silerek bu sınır gürültüsünü temizler.
</details>

<details><summary>7. 10 milyon satırlık bir veride %0,5 olay var ve model eğitimi saatler sürüyor. Hangi yaklaşımı önerirsin?</summary>

Çoğunluğu rastgele undersampling ile örneğin %10'una indir (sınıf oranı 1:199'dan yaklaşık 1:20'ye iner), eğitimi hızlandır ve olasılıkları $\beta = 0{,}1$ ile düzelt. Varyans kaybını azaltmak için birkaç farklı alt örneklemle eğitilmiş modelin ortalamasını al. NearMiss gibi dağılımı çarpıtan yöntemlerden ve tam 1:1 dengeden kaçın; değerlendirmeyi dokunulmamış bir test setinde PR-AUC ile yap.
</details>

## Bu konu neden var?

[Kalman filtresi](#kalman) sayfasında gözlenemeyen ama sürekli bir durumu (konum, düzey) gürültülü ölçümlerden tahmin ettik. Bazı problemlerde gizli durum sürekli bir büyüklük değil, birkaç kategoriden biridir: bir makine "normal" ya da "aşınmış" çalışır, piyasa "sakin" ya da "çalkantılı" bir dönemdedir, bir konuşmacı belirli bir anda belirli bir sesi çıkarır, bir DNA parçası gen bölgesinde ya da dışındadır. Durumu doğrudan göremeyiz; yalnızca durumdan etkilenen gözlemleri görürüz.

**Gizli Markov modeli** (hidden Markov model, HMM), bu tür problemlerin standart olasılık modelidir. Model 1960'larda Leonard Baum ve arkadaşları tarafından geliştirildi, 1970'lerden itibaren konuşma tanımanın temeli oldu; bugün biyoinformatikte, finansta rejim analizinde ve davranış verisinde kullanılır. HMM üç soruyu yanıtlamamızı sağlar: gözlem dizisinin olasılığı nedir (**ileri algoritma**), gözlemleri en iyi açıklayan gizli durum dizisi hangisidir (**Viterbi**) ve modelin parametreleri yalnızca gözlemlerden nasıl öğrenilir (**Baum-Welch**).

**Kısaca:** HMM, ayrık ve gözlenemeyen bir durumun Markov zinciriyle değiştiği, gözlemlerin ise o anki duruma bağlı olarak üretildiği bir modeldir; Kalman filtresinin ayrık durumlu karşılığıdır.

## Model: gizli durumlar ve emisyonlar

Gizli durum $z_t$, $N$ değerden birini alır. Her dönemde bir gözlem $o_t$ üretilir. Model üç parametre kümesiyle tanımlanır:

$$\pi_i = P(z_1 = i), \qquad a_{ij} = P(z_t = j \mid z_{t-1} = i), \qquad b_j(o) = P(o_t = o \mid z_t = j)$$

**Terimler:**
- $\pi_i$: **başlangıç olasılığı**; ilk dönemde $i$ durumunda olma olasılığı.
- $a_{ij}$: **geçiş olasılığı**; bir dönemde $i$ durumundayken sonraki dönemde $j$ durumuna geçme olasılığı. $A$ matrisinin her satırının toplamı 1'dir.
- $b_j(o)$: **emisyon olasılığı**; $j$ durumundayken $o$ gözleminin üretilme olasılığı. Gözlem sürekliyse (örneğin getiri) bu bir yoğunluktur, genellikle normal: $b_j(o) = \mathcal N(o;\, \mu_j, \sigma_j^2)$.

Model iki koşullu bağımsızlık varsayımına dayanır. **Markov varsayımı**: bugünkü durum, yalnızca dünkü duruma bağlıdır; daha eski durumlar ek bilgi taşımaz. **Emisyon varsayımı**: bugünkü gözlem, yalnızca bugünkü duruma bağlıdır; durum bilindiğinde diğer gözlemlerden bağımsızdır. Bu iki varsayım sayesinde bir durum yolu $Z = (z_1, \dots, z_T)$ ile gözlem dizisi $O$'nun birlikte olasılığı bir çarpım olarak yazılır:

$$P(O, Z) = \pi_{z_1}\, b_{z_1}(o_1)\prod_{t=2}^{T} a_{z_{t-1}z_t}\, b_{z_t}(o_t)$$

**Terimler:**
- $\pi_{z_1} b_{z_1}(o_1)$: ilk durumu seçmenin ve ilk gözlemi üretmenin olasılığı.
- $a_{z_{t-1}z_t} b_{z_t}(o_t)$: her adımda bir duruma geçmenin ve o durumdan gözlem üretmenin olasılığı.

Bir sonucu: bir durumda kalma süresi geometrik dağılıma uyar ve ortalama süre $1/(1 - a_{ii})$'dir. Kalma olasılığı 0,98 olan bir rejim ortalama 50 gün sürer.

HMM, [karışım modellerinin](#gmm) zamana yayılmış halidir: her gözlem bir bileşenden (duruma) gelir, ama bileşen bağımsız seçilmez, bir önceki bileşene bağlıdır. Geçiş olasılıkları sıfırlanıp bütün satırlar aynı yapılırsa HMM, sıradan bir karışım modeline indirgenir.

**Kısaca:** HMM; başlangıç, geçiş ve emisyon olasılıklarıyla tanımlanır ve Markov ile emisyon varsayımları sayesinde bir durum yolunun ve gözlemlerin birlikte olasılığı basit bir çarpımdır.

## İleri algoritma: gözlem dizisinin olasılığı

Gözlem dizisinin olasılığı $P(O)$, bütün durum yolları üzerinden toplamdır: $P(O) = \sum_Z P(O, Z)$. Ama $N$ durum ve $T$ dönemle $N^T$ yol vardır; 2 durum ve 100 günle bu $10^{30}$ eder. **İleri algoritma** aynı toplamı $N^2T$ işlemle hesaplar. Fikir, her dönem için "şimdiye kadarki gözlemlerle birlikte, şu an $j$ durumunda olma olasılığını" tutmaktır:

$$\alpha_t(j) = P(o_1, \dots, o_t,\; z_t = j), \qquad \alpha_1(j) = \pi_j\, b_j(o_1), \qquad \alpha_t(j) = b_j(o_t)\sum_{i=1}^{N}\alpha_{t-1}(i)\,a_{ij}$$

**Terimler:**
- $\alpha_t(j)$: **ileri değişken**; ilk $t$ gözlemin ve $t$ anında $j$ durumunda olmanın birlikte olasılığı.
- $\sum_i \alpha_{t-1}(i) a_{ij}$: dünkü bütün olası durumlardan bugün $j$ durumuna gelmenin toplam olasılığı.
- $b_j(o_t)$: bugünkü gözlemin $j$ durumundan gelme olasılığı.
- Sonuç: $P(O) = \sum_j \alpha_T(j)$.

Yinelemenin doğru olmasının nedeni Markov varsayımıdır: bugün $j$ durumuna nasıl gelindiği önemli değildir, yalnızca dün hangi durumda olunduğu önemlidir. Bu yüzden dünkü her durumun bütün geçmişini tek bir sayıda ($\alpha_{t-1}(i)$) özetleyebiliriz.

$\alpha_t(j)$'yi $\sum_j \alpha_t(j)$'ye bölünce **süzülmüş olasılık** $P(z_t = j \mid o_1, \dots, o_t)$ elde edilir: yalnızca bugüne kadarki gözlemlerle bugünkü durumun olasılığı. Bu, Kalman filtresinin tahmin ve güncelleme adımlarının ayrık karşılığıdır: $\sum_i \alpha_{t-1}(i) a_{ij}$ tahmin adımı, $b_j(o_t)$ ile çarpmak güncelleme adımıdır.

**Çözümlü örnek.** Bir fabrikadaki makine iki durumdan birindedir: normal (N) ya da aşınmış (A). Her gün bir ürün kontrol edilir: iyi ya da kusurlu. Parametreler:

$$\pi = (0{,}8;\; 0{,}2), \qquad A = \begin{pmatrix} 0{,}9 & 0{,}1 \\ 0{,}2 & 0{,}8 \end{pmatrix}, \qquad P(\text{kusurlu} \mid N) = 0{,}05,\quad P(\text{kusurlu} \mid A) = 0{,}4$$

**Terimler:**
- $a_{NA} = 0{,}1$: normal makinenin ertesi gün aşınmış duruma geçme olasılığı; $a_{AN} = 0{,}2$ ise bakım yapılıp normale dönme olasılığı.
- Emisyonlar: normal makine %5, aşınmış makine %40 oranında kusurlu ürün üretir.

Üç günde gözlemler: iyi, kusurlu, kusurlu.

- 1. gün (iyi): $\alpha_1(N) = 0{,}8 \times 0{,}95 = 0{,}76$; $\alpha_1(A) = 0{,}2 \times 0{,}6 = 0{,}12$.
- 2. gün (kusurlu): $\alpha_2(N) = (0{,}76 \times 0{,}9 + 0{,}12 \times 0{,}2) \times 0{,}05 = 0{,}0354$; $\alpha_2(A) = (0{,}76 \times 0{,}1 + 0{,}12 \times 0{,}8) \times 0{,}4 = 0{,}0688$.
- 3. gün (kusurlu): $\alpha_3(N) = (0{,}0354 \times 0{,}9 + 0{,}0688 \times 0{,}2) \times 0{,}05 = 0{,}00228$; $\alpha_3(A) = (0{,}0354 \times 0{,}1 + 0{,}0688 \times 0{,}8) \times 0{,}4 = 0{,}02343$.

Dizinin olasılığı $P(O) = 0{,}00228 + 0{,}02343 = 0{,}02571$'dir; sekiz yolun olasılıklarını tek tek toplamak aynı sonucu verir. Üçüncü günün sonunda makinenin aşınmış olma olasılığı $0{,}02343/0{,}02571 = 0{,}911$'dir.

**Kısaca:** İleri algoritma, her dönem için dünkü durumların olasılıklarını geçiş matrisiyle taşıyıp bugünkü emisyonla çarpar; $N^T$ yerine $N^2T$ işlemle gözlem dizisinin olasılığını ve süzülmüş durum olasılıklarını verir.

## Geri algoritma ve düzleştirme

Geçmiş bir günün durumunu, sonraki gözlemleri de kullanarak tahmin etmek için **geri değişken** tanımlanır:

$$\beta_t(i) = P(o_{t+1}, \dots, o_T \mid z_t = i), \qquad \beta_T(i) = 1, \qquad \beta_t(i) = \sum_{j=1}^{N} a_{ij}\, b_j(o_{t+1})\,\beta_{t+1}(j)$$

**Terimler:**
- $\beta_t(i)$: $t$ anında $i$ durumundayken, sonraki gözlemlerin gelme olasılığı.
- Yineleme sondan başa doğru çalışır.

İleri ve geri değişkenler birleşince her dönemin **düzleştirilmiş olasılığı** bulunur:

$$\gamma_t(i) = P(z_t = i \mid O) = \frac{\alpha_t(i)\,\beta_t(i)}{P(O)}$$

**Terimler:**
- $\gamma_t(i)$: bütün gözlemler bilindiğinde $t$ anında $i$ durumunda olma olasılığı.
- $\alpha_t(i)\beta_t(i)$: geçmiş ve gelecek gözlemlerin, $t$ anında $i$ durumunda olmakla birlikte olasılığı.

Makine örneğinde 1. gün için süzülmüş olasılık (yalnızca "iyi" gözlemiyle) aşınmışlık için $0{,}12/0{,}88 = 0{,}136$'dır; ama sonraki iki günün kusurlu ürünleri öğrenilince düzleştirilmiş olasılık $P(z_1 = A \mid O) = 0{,}497$'ye çıkar. Bu, Kalman sayfasındaki RTS düzleştiricisinin ayrık karşılığıdır.

**Kısaca:** Geri algoritma gelecekteki gözlemlerin olasılığını sondan başa taşır; ileri ve geri değişkenlerin çarpımı, her dönemin bütün veriye dayanan durum olasılığını verir.

## Viterbi: en olası durum dizisi

Bazen her günün ayrı ayrı olasılığı yerine **tek bir tutarlı yol** isteriz: "makine hangi günlerden itibaren aşınmıştı?" sorusunun yanıtı bir yoldur. **Viterbi algoritması** $P(O, Z)$'yi en büyükleyen yolu bulur. İleri algoritmadaki toplamın yerine en büyük değer alınır:

$$\delta_t(j) = \max_{z_1, \dots, z_{t-1}} P(o_1, \dots, o_t,\, z_1, \dots, z_{t-1},\, z_t = j) = b_j(o_t)\max_{i}\bigl[\delta_{t-1}(i)\,a_{ij}\bigr]$$

**Terimler:**
- $\delta_t(j)$: $t$ anında $j$ durumunda biten en olası yolun olasılığı.
- $\psi_t(j) = \arg\max_i \delta_{t-1}(i)a_{ij}$: bu yolda dünkü durum; **geri işaretçi** olarak saklanır.
- Sonda $\arg\max_j \delta_T(j)$ seçilir ve geri işaretçiler izlenerek yol geriye doğru kurulur.

Bu bir **dinamik programlama** algoritmasıdır ve Bellman'ın optimallik ilkesine dayanır: en iyi yolun her parçası da kendi başına en iyidir. Bu yüzden her durumda biten en iyi yolu saklamak yeterlidir.

Makine örneğinde: 2. gün $\delta_2(N) = \max(0{,}76 \times 0{,}9;\ 0{,}12 \times 0{,}2) \times 0{,}05 = 0{,}0342$ (N'den gelir), $\delta_2(A) = \max(0{,}76 \times 0{,}1;\ 0{,}12 \times 0{,}8) \times 0{,}4 = 0{,}0384$ (A'dan gelir). 3. gün $\delta_3(N) = 0{,}00154$, $\delta_3(A) = \max(0{,}0342 \times 0{,}1;\ 0{,}0384 \times 0{,}8) \times 0{,}4 = 0{,}01229$ (A'dan gelir). Geri işaretçiler izlenince en olası yol **A, A, A** çıkar.

Burada önemli bir incelik var. Her günü ayrı ayrı en olası durumuyla etiketlersek (düzleştirilmiş olasılıkların en büyüğü) **N, A, A** elde ederiz, çünkü 1. gün için $P(A \mid O) = 0{,}497 < 0{,}5$'tir. Ama N, A, A yolunun olasılığı 0,00973'tür; A, A, A'nınki 0,01229'dur. İki yöntem farklı soruları yanıtlar: düzleştirme her günün ayrı ayrı doğru etiketlenme sayısını, Viterbi ise bütün yolun birden doğru olma olasılığını en büyükler. Günlük etiketlerin birleşimi geçerli bir yol olmayabilir de; örneğin geçiş olasılığı sıfır olan iki durumu art arda içerebilir.

**Kısaca:** Viterbi, ileri algoritmadaki toplamı en büyük değerle değiştiren bir dinamik programlamadır; tek ve tutarlı bir durum yolu verir ve bu yol, günlerin ayrı ayrı en olası durumlarından farklı olabilir.

## Sayısal sorun: olasılıkların küçülmesi

$\alpha_t$ değerleri her adımda birden küçük sayılarla çarpıldığı için üstel hızla küçülür. Python deneyinde 1000 günlük getirinin yoğunluklarının çarpımı bilgisayarda tam 0 çıkıyor; logaritmalarının toplamı ise $-2164{,}6$'dır. İki çözüm vardır. İleri-geri algoritmasında her adımda $\alpha_t$ toplamına bölünür (ölçekleme); bölünen sayılar $c_t$ saklanır ve log-olabilirlik $\ln P(O) = \sum_t \ln c_t$ olarak bulunur. Viterbi'de ise toplama değil en büyük değer alındığı için doğrudan logaritmalarla çalışılır: çarpımlar toplama dönüşür.

**Kısaca:** Uzun dizilerde olasılıklar sıfıra yuvarlanır; ileri-geri algoritması her adımda ölçeklenir, Viterbi logaritmalarla çalışır.

## Baum-Welch: parametreleri öğrenmek

Gerçek problemlerde $\pi$, $A$ ve $B$ bilinmez ve yalnızca gözlemlerden öğrenilmeleri gerekir. Durumlar gözlenseydi iş kolay olurdu: geçiş olasılığı, $i$'den $j$'ye geçişlerin sayısının $i$'den çıkan bütün geçişlere oranı olurdu. Durumlar gözlenmediği için **beklenti-en büyükleme** (EM) algoritması kullanılır; HMM için özel adı **Baum-Welch algoritmasıdır**.

**E adımı:** mevcut parametrelerle ileri-geri algoritması çalıştırılır ve her dönem için durum olasılıkları $\gamma_t(i)$ ile ardışık iki dönemin birlikte durum olasılıkları hesaplanır:

$$\xi_t(i, j) = P(z_t = i,\; z_{t+1} = j \mid O) = \frac{\alpha_t(i)\,a_{ij}\,b_j(o_{t+1})\,\beta_{t+1}(j)}{P(O)}$$

**Terimler:**
- $\xi_t(i, j)$: $t$ anında $i$, $t+1$ anında $j$ durumunda olma olasılığı; "beklenen geçiş sayısının" bir dönemlik payı.

**M adımı:** sayılar yerine beklenen sayılar kullanılarak parametreler yeniden tahmin edilir:

$$\hat a_{ij} = \frac{\sum_{t=1}^{T-1}\xi_t(i, j)}{\sum_{t=1}^{T-1}\gamma_t(i)}, \qquad \hat\mu_j = \frac{\sum_t \gamma_t(j)\, o_t}{\sum_t \gamma_t(j)}, \qquad \hat\sigma_j^2 = \frac{\sum_t \gamma_t(j)\,(o_t - \hat\mu_j)^2}{\sum_t \gamma_t(j)}$$

**Terimler:**
- $\hat a_{ij}$: $i$'den $j$'ye beklenen geçiş sayısının, $i$'den beklenen çıkış sayısına oranı.
- $\hat\mu_j$, $\hat\sigma_j^2$: normal emisyonlar için ağırlıklı ortalama ve varyans; her gözlem $j$ durumunda olma olasılığıyla ağırlıklandırılır.

EM'in genel teorisinden gelen garanti şudur: her yinelemede log-olabilirlik azalmaz. Ama yöntem yalnızca **yerel** bir en büyüğe yakınsar; sonuç başlangıç değerlerine bağlı olabilir. Bu yüzden farklı başlangıçlardan birkaç kez çalıştırılıp en yüksek olabilirliği veren sonuç seçilir. İkinci bir incelik **etiket değişimidir** (label switching): durumların numaraları anlam taşımaz ve farklı çalışmalarda "durum 0" bir kez sakin, bir kez çalkantılı rejim olabilir. Durumlar, tahmin edilen parametrelere göre (örneğin varyansa göre) sıralanarak adlandırılmalıdır.

Durum sayısı $N$ da veriden seçilmelidir. Olabilirlik $N$ ile her zaman artar; bu yüzden BIC gibi bir ceza gerekir. $N$ durumlu, tek boyutlu normal emisyonlu bir HMM'nin parametre sayısı $N(N-1) + (N-1) + 2N$'dir.

**Kısaca:** Baum-Welch, durumlar bilinmediği için gerçek sayılar yerine ileri-geri algoritmasından gelen beklenen sayıları kullanan EM algoritmasıdır; olabilirliği her adımda artırır ama yerel optimuma takılabilir, bu yüzden birkaç başlangıç denenir.

## Sınırlamalar ve nasıl çözülür?

- **Geometrik süre varsayımı.** Bir durumda kalma süresinin geometrik olması, en olası sürenin her zaman 1 dönem olduğu anlamına gelir; birçok gerçek rejim (bir hastalığın evresi, bir makinenin bakım döngüsü) böyle davranmaz. *Nasıl çözülür:* Süre dağılımını ayrıca modelleyen **gizli yarı-Markov modelleri** (HSMM) kullanmak ya da bir durumu art arda birkaç alt duruma bölmek.
- **Birinci dereceden Markov varsayımı.** Bugünkü durum yalnızca dünküne bağlıdır. *Nasıl çözülür:* Durum uzayını genişletmek (iki günü birlikte durum saymak) ya da daha esnek dizi modellerine (CRF, tekrarlayan sinir ağları) geçmek.
- **Gözlemlerin durum verildiğinde bağımsız olması.** Getiriler aynı rejim içinde de otokorelasyonlu olabilir. *Nasıl çözülür:* Emisyonu bir AR modeli yapmak (Markov geçişli otoregresyon, Hamilton 1989).
- **Yerel optimum ve etiket değişimi.** *Nasıl çözülür:* Birden fazla başlangıç, makul başlangıç değerleri (örneğin K-ortalamalar ile), durumları parametreye göre sıralamak.
- **Durum sayısının seçimi.** *Nasıl çözülür:* BIC ile seçmek ve durumların yorumlanabilir olup olmadığını kontrol etmek; çok sayıda küçük durum genellikle aşırı uyumdur.

## Kaynaklar nerede ayrışıyor?

| Konu | Konuşma tanıma klasikleri | Makine öğrenmesi kitapları | Finans literatürü (rejim modelleri) | Konuşma ve biyoinformatik uygulamaları |
|---|---|---|---|---|
| Çerçeve | Üç temel problem: olasılık hesabı, kod çözme, öğrenme | Grafiksel model; HMM'yi durum uzayı modelleriyle aynı bölümde, ayrık ve sürekli durum karşılığı olarak sunar | Markov geçişli regresyon; durumlar ekonomik rejimler | Durumlar sesbirimleri ya da gen bölgeleri; yapı genellikle alan bilgisiyle sabitlenir |
| Kod çözme | Viterbi'yi ve tek tek en olası durumları ayrı ölçütler olarak tanımlar | Viterbi'nin MAP yolu, düzleştirmenin ise günlük doğruluğu en büyüklediğini vurgular | Süzülmüş ve düzleştirilmiş rejim olasılıklarını raporlar | Viterbi ağırlıklıdır, çünkü tutarlı bir dizi gerekir |
| Öğrenme | Baum-Welch ve ölçekleme ayrıntılı | EM'in yanında Bayesçi yöntemler ve spektral yöntemler | En çok olabilirlik ve EM | Etiketli veri varsa doğrudan sayma; yoksa Baum-Welch |
| Süre | Geometrik süreyi bir sınırlama olarak not eder | Yarı-Markov modellerini önerir | Kalma olasılıklarından beklenen rejim süresini hesaplar | Süre modelleri sık kullanılır |

## Simülasyon: piyasa rejimleri

<!-- sim -->

Denemeye değer birkaç şey:

- Varsayılan ayarlarda (kalma olasılıkları 0,98 ve 0,95, oynaklık oranı 3) süzme günlerin %91,2'sini, düzleştirme ve Viterbi ise %99,6'sını doğru etiketler. Süzmenin gerisinde kalması, rejim değişimini ancak birkaç büyük getiri gördükten sonra fark etmesinden gelir.
- Oynaklık oranını 1,2'ye indir: iki rejim birbirine çok benzer ve doğruluk %52-55'e, yani yazı tura düzeyine düşer. Hiçbir algoritma verinin taşımadığı bilgiyi çıkaramaz.
- Kalma olasılıklarını 0,7'ye indir: rejimler ortalama 3,3 gün sürer. Viterbi'nin doğruluğu (%72,4) düzleştirmenin (%77,6) altına iner, çünkü kısa rejimleri tek bir tutarlı yola sığdırmak her geçişte olasılık kaybettirir.

## Python ile

Üç deney yaptık: makine örneğinin ileri algoritma, sekiz yolun tek tek sayılması, Viterbi ve düzleştirme ile doğrulanması; bilinen parametrelerle üretilmiş 2000 günlük bir getiri serisinde Baum-Welch ile parametrelerin geri bulunması ve rejimlerin Viterbi, düzleştirme, süzme ve basit bir oynaklık eşiğiyle tespit edilmesi; son olarak durum sayısının BIC ile seçilmesi. Baum-Welch için `hmmlearn` kütüphanesini kullandık.

```python
import warnings, itertools
import numpy as np, pandas as pd
from scipy.stats import norm
from hmmlearn.hmm import GaussianHMM
warnings.filterwarnings("ignore")
pd.set_option("display.width", 120)

# 1) Elle çözülen örnek: makine durumu (N: normal, A: aşınmış), gözlem: ürün iyi (0) ya da kusurlu (1)
pi = np.array([0.8, 0.2]); A = np.array([[0.9, 0.1], [0.2, 0.8]]); B = np.array([[0.95, 0.05], [0.6, 0.4]])
o = [0, 1, 1]
al = [pi * B[:, o[0]]]
for t in o[1:]: al.append((al[-1] @ A) * B[:, t])
print("1) İleri değişkenler α_t (N, A):", [a.round(5).tolist() for a in al], "  P(O) =", round(al[-1].sum(), 6))
print("   süzülmüş olasılık P(durum | ilk 3 gözlem):", (al[-1] / al[-1].sum()).round(4))
yol = {s: pi[s[0]] * B[s[0], o[0]] * np.prod([A[s[k - 1], s[k]] * B[s[k], o[k]] for k in (1, 2)])
       for s in itertools.product([0, 1], repeat=3)}
print("   8 yolun olasılıkları:", {"".join("NA"[i] for i in s): round(p, 6) for s, p in yol.items()})
print("   toplam:", round(sum(yol.values()), 6), "  en olası yol:", "".join("NA"[i] for i in max(yol, key=yol.get)))
d = pi * B[:, o[0]]; geri = []
for t in o[1:]:
    c = d[:, None] * A; geri.append(c.argmax(0)); d = c.max(0) * B[:, t]
v = [int(d.argmax())]
for g in reversed(geri): v.insert(0, int(g[v[0]]))
print("   Viterbi: δ_3 =", d.round(6), " yol:", "".join("NA"[i] for i in v))
be = [np.ones(2)]
for t in reversed(o[1:]): be.insert(0, A @ (B[:, t] * be[0]))
gam = np.array([a * b for a, b in zip(al, be)]) / al[-1].sum()
print("   düzleştirilmiş P(A) her gün:", gam[:, 1].round(4), " → tek tek en olası durumlar:", "".join("NA"[i] for i in gam.argmax(1)))

# 2) Borsa rejimleri: sakin (σ = 0,8) ve çalkantılı (σ = 2,5) günlük getiriler, 2000 gün
rng = np.random.default_rng(9); T = 2000
At = np.array([[0.98, 0.02], [0.05, 0.95]]); mu = np.array([0.05, -0.10]); sd = np.array([0.8, 2.5])
s = np.zeros(T, int)
for t in range(1, T): s[t] = rng.choice(2, p=At[s[t - 1]])
x = rng.normal(mu[s], sd[s]); X = x[:, None]
print("\n2) Ham olasılık çarpımı (1000 gün):", np.prod(norm.pdf(x[:1000], 0.05, 0.8)), "  logaritmasının toplamı:", round(np.log(norm.pdf(x[:1000], 0.05, 0.8)).sum(), 1))
mods = [GaussianHMM(2, "diag", n_iter=200, random_state=k).fit(X) for k in range(6)]
print("   6 farklı başlangıçtan Baum-Welch log-olabilirlikleri:", [round(m.score(X), 2) for m in mods])
m = max(mods, key=lambda mm: mm.score(X)); o2 = np.argsort(m.covars_.ravel()); lab = np.argsort(o2)
print(pd.DataFrame({"gerçek μ": mu, "tahmin μ": m.means_.ravel()[o2].round(3), "gerçek σ": sd,
                    "tahmin σ": np.sqrt(m.covars_.ravel()[o2]).round(3)}, index=["sakin", "çalkantılı"]).to_string())
At_hat = m.transmat_[np.ix_(o2, o2)]
print("   tahmin edilen geçiş matrisi:", At_hat.round(3).tolist(), "  beklenen süreler (gün):", (1 / (1 - np.diag(At_hat))).round(1), " gerçek: [50. 20.]")
# Kod çözme: Viterbi, düzleştirme, süzme (yalnız geçmiş) ve 20 günlük oynaklık eşiği
em = norm.pdf(x[:, None], m.means_.ravel(), np.sqrt(m.covars_.ravel())); f = np.zeros((T, 2)); a = m.startprob_ * em[0]; f[0] = a / a.sum()
for t in range(1, T): a = (f[t - 1] @ m.transmat_) * em[t]; f[t] = a / a.sum()
yontem = {"Viterbi": lab[m.predict(X)], "düzleştirme": lab[m.predict_proba(X).argmax(1)], "süzme": lab[f.argmax(1)],
          "20 günlük σ > 1,6": (pd.Series(x).rolling(20).std().fillna(0) > 1.6).astype(int).values}
gec = [t for t in range(1, T) if s[t] == 1 and s[t - 1] == 0]
satir = []
for ad, k in yontem.items():
    lag = [next((j for j in range(60) if t + j < T and k[t + j] == 1), 60) for t in gec]
    satir.append([ad, round((k[20:] == s[20:]).mean(), 3), int(np.median(lag)), int(((k == 1) & (s == 0)).sum())])
print(pd.DataFrame(satir, columns=["yöntem", "doğruluk", "geçişi yakalama gecikmesi (medyan gün)", "yanlış alarm günü"]).to_string(index=False))

# 3) Durum sayısının seçimi: BIC
bic = []
for n in range(1, 5):
    b = max((GaussianHMM(n, "diag", n_iter=200, random_state=k).fit(X) for k in range(4)), key=lambda mm: mm.score(X))
    p = n * (n - 1) + (n - 1) + 2 * n          # geçiş + başlangıç + ortalama + varyans
    bic.append([n, p, round(b.score(X), 1), round(-2 * b.score(X) + p * np.log(T), 1)])
print("\n3) Durum sayısı seçimi")
print(pd.DataFrame(bic, columns=["durum sayısı", "parametre", "log-olabilirlik", "BIC"]).to_string(index=False))
```

Çıktı:

```
1) İleri değişkenler α_t (N, A): [[0.76, 0.12], [0.0354, 0.0688], [0.00228, 0.02343]]   P(O) = 0.025713
   süzülmüş olasılık P(durum | ilk 3 gözlem): [0.0887 0.9113]
   8 yolun olasılıkları: {'NNN': np.float64(0.001539), 'NNA': np.float64(0.001368), 'NAN': np.float64(0.000304), 'NAA': np.float64(0.009728), 'ANN': np.float64(5.4e-05), 'ANA': np.float64(4.8e-05), 'AAN': np.float64(0.000384), 'AAA': np.float64(0.012288)}
   toplam: 0.025713   en olası yol: AAA
   Viterbi: δ_3 = [0.001539 0.012288]  yol: AAA
   düzleştirilmiş P(A) her gün: [0.4968 0.883  0.9113]  → tek tek en olası durumlar: NAA

2) Ham olasılık çarpımı (1000 gün): 0.0   logaritmasının toplamı: -2164.6
   6 farklı başlangıçtan Baum-Welch log-olabilirlikleri: [-3244.86, -3244.86, -3244.86, -3244.86, -3244.86, -3244.86]
            gerçek μ  tahmin μ  gerçek σ  tahmin σ
sakin           0.05     0.035       0.8     0.846
çalkantılı     -0.10    -0.057       2.5     2.376
   tahmin edilen geçiş matrisi: [[0.982, 0.018], [0.041, 0.959]]   beklenen süreler (gün): [55.4 24.2]  gerçek: [50. 20.]
           yöntem  doğruluk  geçişi yakalama gecikmesi (medyan gün)  yanlış alarm günü
          Viterbi     0.952                                       1                 25
      düzleştirme     0.962                                       0                 19
            süzme     0.934                                       1                 62
20 günlük σ > 1,6     0.832                                       8                180

3) Durum sayısı seçimi
 durum sayısı  parametre  log-olabilirlik    BIC
            1          2          -3617.2 7249.7
            2          7          -3244.9 6542.9
            3         14          -3244.0 6594.4
            4         23          -3237.7 6650.2
```

Sonuçlardan çıkanlar:

- **Elle yapılan hesaplar doğrulanıyor ve iki kod çözme yöntemi ayrışıyor.** İleri algoritma $P(O) = 0{,}025713$ veriyor; sekiz yolun olasılıklarının toplamı da aynı. Viterbi yolu A, A, A (olasılık 0,012288); günleri tek tek etiketlemek ise N, A, A veriyor (olasılık 0,009728).
- **Olasılık çarpımı sıfıra yuvarlanıyor.** 1000 günlük yoğunlukların çarpımı 0 çıkıyor; logaritmalarla hesap sorunsuz.
- **Baum-Welch gerçek parametrelere yakın sonuç veriyor.** Altı başlangıcın hepsi aynı olabilirliğe ($-3244{,}86$) yakınsıyor. Tahmin edilen oynaklıklar 0,846 ve 2,376 (gerçek 0,8 ve 2,5); beklenen rejim süreleri 55,4 ve 24,2 gün (gerçek 50 ve 20). Ortalamalar daha zayıf tahmin ediliyor, çünkü günlük getirinin ortalaması oynaklığına göre çok küçüktür.
- **Model, basit eşik kuralından çok daha iyi.** Düzleştirmenin doğruluğu 0,962, Viterbi'ninki 0,952; yalnızca geçmişi kullanan süzme bile 0,934 ve geçişleri medyan 1 günde yakalıyor. 20 günlük oynaklık eşiği ise 0,832 doğruluk, 8 günlük gecikme ve 180 yanlış alarm günü veriyor.
- **BIC doğru durum sayısını seçiyor.** İki durum en küçük BIC'yi veriyor (6542,9). Üç durumda olabilirlik neredeyse hiç artmıyor ($-3244{,}0$), dört durumda 7 birim artıyor ama 16 ek parametre gerektiriyor.

## Sık görülen sorunlar ve nasıl çözülür?

**Durumların anlamı çalışmadan çalışmaya değişiyor.** EM durumları rastgele numaralandırır (etiket değişimi). *Nasıl çözülür:* Durumları tahmin edilen ortalama ya da varyansa göre sıralayıp adlandırmak; sonuçları raporlarken numara değil anlam kullanmak.

**Farklı başlangıçlar farklı sonuçlar veriyor.** Baum-Welch yerel optimuma yakınsar. *Nasıl çözülür:* Birkaç rastgele başlangıç deneyip en yüksek log-olabilirliği seçmek; başlangıç değerlerini K-ortalamalar gibi basit bir kümelemeyle vermek.

**Model çok kısa, titrek rejimler buluyor.** Emisyonlar iyi ayrışmıyorsa ya da durum sayısı fazlaysa model gürültüyü rejim sanar. *Nasıl çözülür:* Durum sayısını BIC ile seçmek; geçiş matrisine kalma olasılığını büyük tutan bir önsel koymak ya da düzleştirilmiş olasılıklara bir eşik uygulamak.

**Geçmiş rejimler sonradan değişiyor.** Düzleştirilmiş olasılıklar ve Viterbi yolu, yeni veri geldikçe geçmişe dönük değişir. *Nasıl çözülür:* Gerçek zamanlı karar ve geriye dönük testte yalnızca süzülmüş olasılıkları kullanmak; düzleştirmeyi tarihsel analize ayırmak. Aksi halde gelecekteki bilgi sızar.

**Log-olabilirlik NaN ya da sonsuz çıkıyor.** Olasılıklar sıfıra yuvarlanmıştır ya da bir durumun varyansı sıfıra çökmüştür. *Nasıl çözülür:* Ölçeklenmiş ileri-geri algoritması ya da log uzayında hesap; varyanslara bir alt sınır koymak.

## Kendini sına

<details><summary>1. 3 durumlu bir HMM'de 50 gözlem var. Olası durum yolu sayısı ile ileri algoritmanın işlem sayısını karşılaştır.</summary>

Yol sayısı $3^{50} \approx 7 \times 10^{23}$'tür. İleri algoritma her dönemde her durum için $N$ toplama yaptığından yaklaşık $N^2 T = 9 \times 50 = 450$ çarpma-toplama işlemi gerektirir. Bu fark, Markov varsayımı sayesinde geçmişin her durum için tek bir sayıda ($\alpha_t(j)$) özetlenebilmesinden gelir.
</details>

<details><summary>2. Viterbi yolu ile her günün tek tek en olası durumu neden farklı olabilir?</summary>

Viterbi bütün yolun birlikte olasılığını en büyükler; tek tek etiketleme ise her günün marjinal olasılığını ayrı ayrı en büyükler. Makine örneğinde 1. gün için $P(A \mid O) = 0{,}497$ olduğundan tek tek etiketleme N der, ama N, A, A yolunun olasılığı (0,00973) A, A, A yolununkinden (0,01229) küçüktür. Tek tek etiketler birleştirilince geçiş olasılığı sıfır olan, hiç oluşamayacak bir yol bile çıkabilir.
</details>

<details><summary>3. Bir rejimde kalma olasılığı 0,95 ise rejim ortalama ne kadar sürer?</summary>

Kalma süresi geometrik dağılıma uyar ve ortalaması $1/(1 - a_{ii}) = 1/0{,}05 = 20$ dönemdir. Aynı model, en olası sürenin 1 dönem olduğunu da söyler; gerçek süreler böyle değilse gizli yarı-Markov modeli gerekir.
</details>

<details><summary>4. Baum-Welch'in E adımında hesaplanan ξ ve γ neyin yerine geçer?</summary>

Durumlar gözlenseydi, geçiş olasılıklarını $i$'den $j$'ye geçiş sayısı ile $i$'de bulunma sayısının oranıyla tahmin ederdik. Durumlar gözlenmediği için bu sayıların beklenen değerleri kullanılır: $\sum_t \xi_t(i,j)$ beklenen geçiş sayısı, $\sum_t \gamma_t(i)$ ise $i$ durumunda beklenen bulunma sayısıdır.
</details>

<details><summary>5. Bir yatırım stratejisinin geriye dönük testinde rejimleri düzleştirilmiş olasılıklarla belirlemek neden hatalıdır?</summary>

Düzleştirilmiş olasılık $\gamma_t$, $t$ anından sonraki gözlemleri de kullanır. O gün işlem yapan biri bu bilgiye sahip olamazdı; test, gelecekteki bilgiyle yapılmış olur ve başarı abartılır. Gerçek zamanlı kararlarda yalnızca süzülmüş olasılıklar ($\alpha_t$'nin normalleştirilmiş hali) kullanılmalıdır.
</details>

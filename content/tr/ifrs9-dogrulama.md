## Bu konu neden var?

Kredi riski bölümünün önceki sayfaları PD, LGD ve EAD'nin nasıl tahmin edildiğini ve Basel sermayesine nasıl girdiğini anlattı. Bu sayfa iki kalan soruyu cevaplar. Birincisi muhasebedir: banka gelecekteki kredi kayıpları için bugün ne kadar **karşılık** ayırmalıdır? 2018'den beri bunu **IFRS 9** standardı (Türkiye'de TFRS 9) belirler ve cevabı **beklenen kredi zararı** (expected credit loss, ECL) modelidir. İkincisi doğrulamadır: kurulan bir modelin hâlâ iyi çalıştığı nasıl anlaşılır? Bu soru hem sermaye hem karşılık modelleri için geçerlidir.

İki konu aynı sayfada, çünkü birbirine bağlıdır. IFRS 9 modelleri PD'yi bugünkü ve gelecekteki ekonomik koşullara göre ister; bu, [PD modelleme](#pd-scorecard) sayfasındaki PIT ile TTC ayrımının pratikteki karşılığıdır. Doğrulama ise bu PD'lerin hem sıralama gücünü (ayırt edicilik) hem seviyesini (kalibrasyon) hem de zaman içindeki kararlılığını sınar. Sayfa önce ECL'yi ve aşama yapısını, sonra senaryo ağırlıklandırmayı, en sonda doğrulama ölçülerini ve testlerini türetir. Örnekler kurgusaldır.

**Kısaca:** IFRS 9 karşılığı, geleceğe dönük ve senaryo ağırlıklı bir beklenen kayıptır. Doğrulama, modelin sıralamasının, seviyesinin ve girdi dağılımının hâlâ geçerli olup olmadığını ölçer.

## IFRS 9 beklenen kredi zararı

### Neden yeni bir model?

IFRS 9'dan önceki IAS 39 standardı **gerçekleşmiş zarar** (incurred loss) modelini kullanıyordu: karşılık ancak bir kayıp olayının gerçekleştiğine dair kanıt olduğunda ayrılıyordu. 2008 krizinde bu yaklaşımın karşılıkları "çok az, çok geç" ayırdığı görüldü; kayıplar bilançoya kriz derinleştikten sonra yansıdı. IFRS 9 bunun yerine **beklenen zarar** modelini getirdi: karşılık, kredinin verildiği andan itibaren, gelecekte beklenen kayıplara göre ayrılır.

### ECL formülü

Bir kredinin beklenen kredi zararı, kalan ömrü boyunca her dönem için beklenen kaybın bugüne iskonto edilmiş toplamıdır:

$$\text{ECL} = \sum_{t=1}^{T} \text{PD}^{\text{marj}}_t \times \text{LGD}_t \times \text{EAD}_t \times (1 + \text{EIR})^{-t}$$

Terimler:

- **$\text{PD}^{\text{marj}}_t$:** **marjinal PD**; bugünden bakınca borçlunun tam olarak $t$'inci dönemde temerrüde düşme olasılığı. Önceki dönemlerde temerrüde düşmemiş olmayı da içerir.
- **$\text{LGD}_t$, $\text{EAD}_t$:** $t$'inci dönemde temerrüt olursa kayıp oranı ve risk tutarı. Taksitli kredide EAD zamanla azalır.
- **EIR:** kredinin efektif faiz oranı; IFRS 9 iskontoyu bu oranla yapmayı ister.
- **$T$:** hesaplama ufku; aşamaya göre 12 ay ya da kredinin kalan ömrü.

Marjinal PD, her dönemin **koşullu PD**'sinden (o döneme temerrütsüz girildiyse o dönemde temerrüt olasılığı, $h_t$) şöyle çıkar:

$$\text{PD}^{\text{marj}}_t = h_t \prod_{s<t} (1 - h_s), \qquad \text{ömür boyu PD} = \sum_{t=1}^{T} \text{PD}^{\text{marj}}_t = 1 - \prod_{t=1}^{T}(1 - h_t)$$

Bu, [sağkalım analizindeki](#survival) hazard ile olay olasılığı arasındaki ilişkinin aynısıdır: $\prod_{s<t}(1-h_s)$, $t$'inci döneme kadar temerrütsüz kalma olasılığıdır.

### Elle çözülen örnek

Yılda bir taksit ödenen, kalan vadesi 3 yıl olan bir kredi düşünelim. Koşullu PD'ler sırasıyla %2, %3 ve %4; EAD 300.000, 200.000 ve 100.000 TL; LGD %40; efektif faiz %20.

| Yıl | Koşullu PD | Marjinal PD | EAD | İskonto | ECL katkısı |
|---|---|---|---|---|---|
| 1 | 0,02 | 0,02 | 300.000 | 1/1,20 = 0,833 | 0,02 × 0,40 × 300.000 × 0,833 = 2.000 |
| 2 | 0,03 | 0,98 × 0,03 = 0,0294 | 200.000 | 0,694 | 1.633 |
| 3 | 0,04 | 0,98 × 0,97 × 0,04 = 0,0380 | 100.000 | 0,579 | 880 |

12 aylık ECL 2.000 TL, ömür boyu ECL $2.000 + 1.633 + 880 = 4.514$ TL'dir. Ömür boyu PD %8,74'tür. Kredi Aşama 1'den Aşama 2'ye geçerse, borçlunun durumu hiç değişmese bile karşılık iki katından fazlasına çıkar. Aşamalar arası geçişin karşılıkta yarattığı bu sıçramaya **uçurum etkisi** (cliff effect) denir.

### Üç aşama

IFRS 9 kredileri, kredi riskinin verildikleri günden bu yana nasıl değiştiğine göre üç aşamaya ayırır:

- **Aşama 1:** kredi riski başlangıçtan beri önemli ölçüde artmamış kredilerdir; sadece **12 aylık ECL** ayrılır.
- **Aşama 2:** kredi riskinde **önemli artış** (significant increase in credit risk, SICR) olmuş ama henüz temerrüde düşmemiş kredilerdir; **ömür boyu ECL** ayrılır.
- **Aşama 3:** temerrüde düşmüş (değer düşüklüğüne uğramış) kredilerdir; ömür boyu ECL ayrılır ve faiz geliri, brüt değer üzerinden değil, karşılık düşülmüş net değer üzerinden hesaplanır.

### Önemli artış (SICR) nasıl tespit edilir?

Standart SICR için kesin bir formül vermez; bankanın her raporlama tarihinde kredinin **bugünkü ömür boyu temerrüt riskini başlangıçtakiyle** karşılaştırmasını ister. Bu karşılaştırmanın göreli olması önemlidir: başlangıçta riskli olarak fiyatlanmış bir kredi, sadece riskli olduğu için Aşama 2'ye geçmez. Uygulamada üç ölçüt birlikte kullanılır:

- **Göreli eşik:** bugünkü ömür boyu PD, başlangıçtakinin belirli bir katını aşarsa (örneğin 2 ya da 3 katı).
- **Mutlak eşik:** göreli eşiğin çok düşük PD'lerde aşırı hassas olmasını önlemek için PD artışının belirli bir puanı da aşması istenebilir.
- **Gecikme desteği:** standart, 30 günden fazla gecikmeyi aksi kanıtlanamayan bir SICR göstergesi kabul eder (aynı şekilde 90 gün de temerrüt için aksi kanıtlanabilir bir varsayımdır).

Örnek (5 yıllık ömür boyu PD, göreli eşik 3 kat, gecikme desteği 30 gün):

| Müşteri | Başlangıç yıllık PD | Bugünkü yıllık PD | Gecikme | Ömür boyu PD oranı | Aşama |
|---|---|---|---|---|---|
| A | %0,5 | %1,2 | 0 gün | 2,37 | 1 |
| B | %0,5 | %2,0 | 0 gün | 3,88 | 2 |
| C | %8,0 | %12,0 | 10 gün | 1,39 | 1 |
| D | %2,0 | %1,5 | 45 gün | 0,76 | 2 |

C'nin bugünkü PD'si B'ninkinin altı katıdır ama Aşama 1'de kalır, çünkü başlangıçta zaten yüksek riskle verilmiştir ve riski göreli olarak çok artmamıştır. D'nin PD'si düşmüştür ama 45 gün gecikme desteği onu Aşama 2'ye taşır. Göreli kuralın bir zayıflığı da buradan görülür: C gibi yüksek riskli kredilerde PD'nin 4 puan artması önemli bir bozulma olabilir; bu yüzden göreli ve mutlak eşikler çoğu zaman birlikte kullanılır.

**Kısaca:** ECL, marjinal PD, LGD, EAD ve iskonto faktörünün çarpımlarının toplamıdır. Aşama 1'de 12 aylık, Aşama 2 ve 3'te ömür boyu ECL ayrılır; aşamayı başlangıca göre göreli risk artışı belirler.

## Geleceğe dönük bilgi ve senaryo ağırlıklandırma

IFRS 9, ECL'nin "makul ve desteklenebilir" geleceğe dönük bilgiyi yansıtmasını ve **olasılık ağırlıklı** olmasını ister. Uygulamada bankalar birkaç makroekonomik senaryo (iyimser, baz, kötümser) tanımlar, her senaryoda PD, LGD ve EAD'yi hesaplar ve ECL'leri senaryo olasılıklarıyla ağırlıklandırır. Bunun için TTC ya da geçmiş dönem PD'leri, makro değişkenlere bağlanarak PIT PD'lere çevrilir; [PD modelleme](#pd-scorecard) sayfasındaki Vasicek bağlantısı bunun en basit biçimidir.

Burada önemli bir matematiksel nokta vardır: PD makro değişkenlerin **doğrusal olmayan** bir fonksiyonudur. Bu yüzden ECL'leri senaryolar üzerinden ağırlıklandırmak, senaryoları ağırlıklandırıp tek bir "ortalama senaryo"da ECL hesaplamakla aynı şey değildir:

$$\sum_s w_s\, \text{PD}(z_s) \;\neq\; \text{PD}\Big(\sum_s w_s z_s\Big)$$

Terimler: $w_s$ senaryo $s$'nin olasılığı, $z_s$ o senaryodaki ekonomik durum, $\text{PD}(z)$ ekonomi $z$ iken PD'dir. PD fonksiyonu kötü yönde dışbükey olduğu için (kötü senaryoda çok hızlı artar), Jensen eşitsizliğine göre sol taraf daha büyüktür. Örnek: TTC PD'si %2 ($\rho = 0{,}12$) olan bir portföyde iyimser ($z = 1$, ağırlık %30), baz ($z = 0$, %50) ve kötümser ($z = -2$, %20) senaryoların PD'leri %0,53, %1,43 ve %7,34'tür. Ağırlıklı PD %2,34; ağırlıklı ortalama senaryoda ($z = -0{,}1$) hesaplanan PD ise %1,57'dir. Tek senaryo kullanmak karşılığı üçte bir eksik gösterirdi. Standardın birden çok senaryo istemesinin teknik nedeni budur.

**Kısaca:** ECL, birden çok makro senaryoda hesaplanıp olasılıklarla ağırlıklandırılır. PD ekonomiye doğrusal olmayan biçimde bağlı olduğu için tek bir ortalama senaryo kötü senaryoların ağırlığını kaybeder ve karşılığı küçümser.

## Model doğrulama

Doğrulama, bir modelin amacına uygun çalışıp çalışmadığının bağımsız olarak sınanmasıdır. Kredi risk modellerinde üç soru sorulur: model iyileri kötülerden ayırıyor mu (ayırt edicilik), tahmin ettiği olasılıklar gerçekleşenlerle uyumlu mu (kalibrasyon), ve model kurulduğundan bu yana müşteri kitlesi değişti mi (kararlılık)?

### Ayırt edicilik: AUC, Gini ve KS

**AUC** (ROC eğrisinin altındaki alan), rastgele seçilen bir kötü müşterinin rastgele seçilen bir iyi müşteriden daha riskli puan alma olasılığıdır. 0,5 rastgele sıralama, 1 mükemmel sıralama demektir. Kredi riskinde daha çok **Gini** katsayısı kullanılır:

$$\text{Gini} = 2\,\text{AUC} - 1$$

Gini, kümülatif doğruluk profili (CAP) eğrisinden hesaplanan **doğruluk oranı** (accuracy ratio, AR) ile aynı sayıdır; iki ölçünün eşitliği, CAP ile ROC eğrisinin alanları arasındaki doğrusal ilişkiden gelir. Gini 0 ile 1 arasında yorumlanır: 0 rastgele, 1 mükemmel.

**KS** (Kolmogorov–Smirnov) istatistiği, iyilerin ve kötülerin puan dağılımlarının birikimli fonksiyonları arasındaki en büyük farktır:

$$\text{KS} = \max_s \big| F_{\text{kötü}}(s) - F_{\text{iyi}}(s) \big|$$

Terimler: $F_{\text{kötü}}(s)$ ve $F_{\text{iyi}}(s)$, puanı $s$'den riskli olan kötülerin ve iyilerin payıdır. KS, tek bir eşikte en iyi ayrımı ölçer; Gini ise bütün eşikleri özetler.

Bu ölçülerin kendi örneklem belirsizliği vardır ve kötü sayısı az olduğunda büyüktür. Python bölümündeki 5.000 gözlemlik ve 419 kötülü örneklemde Gini 0,523, %95 bootstrap aralığı ise 0,476–0,574'tür: yaklaşık ±5 puan. İki dönem arasında Gini'nin 3 puan düşmesi bu yüzden tek başına bozulma kanıtı değildir. *Nasıl çözülür?* Gini'yi her zaman güven aralığıyla raporla; iki modelin Gini'sini aynı örneklemde karşılaştırırken eşleştirilmiş bir test (DeLong testi) kullan.

### Kararlılık: PSI ve CSI

**PSI** (Population Stability Index), modelin geliştirildiği dönemdeki puan dağılımı ile bugünkü dağılımı karşılaştırır. Puan aralıklara bölünür ve

$$\text{PSI} = \sum_{i} (b_i - a_i)\,\ln\frac{b_i}{a_i}$$

hesaplanır. Terimler: $a_i$ geliştirme döneminde $i$'inci aralığa düşen müşterilerin payı, $b_i$ bugün aynı aralığa düşenlerin payıdır. Formül [IV](#pd-scorecard) ile tamamen aynıdır; iki dağılım arasındaki simetrik KL ıraksamasıdır (Jeffreys ıraksaması): $\text{PSI} = D_{KL}(b\,\|\,a) + D_{KL}(a\,\|\,b)$. Yaygın kullanılan eşikler: 0,1'in altı kararlı, 0,1–0,25 izlenmeli, 0,25'in üstü önemli bir kayma. Bu eşikler teorik değil, sektör alışkanlığıdır. Python deneyinde ortalaması 50 standart sapmalı bir puan dağılımında 10 puanlık bir kayma 0,046, 25 puanlık bir kayma 0,240 PSI verir; yani "önemli kayma" eşiği kabaca yarım standart sapmalık bir kaymaya karşılık gelir.

**CSI** (Characteristic Stability Index) aynı hesabı her değişken için ayrı yapar ve puan dağılımındaki kaymanın hangi değişkenden geldiğini gösterir. PSI'nin bir sınırı önemlidir: sadece girdi dağılımını ölçer, modelin doğruluğunu değil. Müşteri kitlesi değişmeden ekonomi kötüleşirse PSI sıfıra yakın kalır ama gerçekleşen temerrütler artar. Bu yüzden PSI kalibrasyon testlerinin yerini tutmaz.

### Kalibrasyon: binom testi ve korelasyon sorunu

Bir derecenin PD'si %2 ve derecede 2.000 borçlu varsa model yılda ortalama 40 temerrüt bekler. **Binom testi**, temerrütlerin bağımsız olduğu varsayımıyla gözlenen temerrüt sayısının bu beklentiyle uyumlu olup olmadığını sınar: temerrüt sayısı $\text{Binom}(N, \text{PD})$ dağılımının üst %99 kuantilini (burada 55) aşarsa PD'nin fazla düşük olduğu sonucuna varılır.

Sorun, temerrütlerin bağımsız olmamasıdır. [Kredi riskinin temelleri](#kredi-risk-temel) sayfasında gördüğümüz gibi borçlular aynı ekonomik faktörü paylaşır; kötü yıllarda temerrütler birlikte artar. Binom testi bu ortak dalgalanmayı modelin hatası sanır. Python deneyinde PD'si tam doğru bir modeli ($\rho = 0{,}12$) 20.000 farklı yılda test ettiğimizde binom testi yılların %23,4'ünde modeli reddeder; hedeflenen hata oranı %1'dir. Korelasyonu hesaba katan üst sınır (Vasicek dağılımından) ise 183 temerrüttür ve yanlış reddetme oranı %1,1'dir.

Ama bu düzeltmenin bir bedeli vardır: korelasyonlu testin **gücü** çok düşüktür. Gerçek PD %3 iken (model PD'yi üçte bir eksik tahmin ediyor) korelasyonlu test tek bir yılda modeli ancak %3,4 olasılıkla reddeder. Kötü bir yıl ile kötü bir model, tek bir yılın verisinde birbirinden neredeyse ayırt edilemez. *Nasıl çözülür?* Kalibrasyonu birden çok yılın verisiyle değerlendir (yıllık temerrüt oranlarının uzun dönem ortalamasını PD ile karşılaştır); binom testini korelasyon düzeltmeli sınırlarla ya da Tasche'nin (2008) önerdiği trafik ışığı yaklaşımıyla (yeşil, sarı, kırmızı bölgeler) yorumla; tek yıllık bir reddi tek başına model değişikliği gerekçesi sayma. Avrupa Merkez Bankası'nın doğrulama raporlarında PD kalibrasyonu için Jeffreys testi (binom oranı için Bayesçi bir güven aralığı) kullanılır; o da temerrütleri bağımsız kabul eder ve aynı sınırlamayı taşır.

### Hosmer–Lemeshow testi

**Hosmer–Lemeshow testi**, kalibrasyonu bütün PD aralığında birden sınar. Borçlular tahmin edilen PD'ye göre $g$ gruba (genellikle onda birlik dilimlere) ayrılır ve her grupta gözlenen ile beklenen temerrüt sayısı karşılaştırılır:

$$\text{HL} = \sum_{k=1}^{g} \frac{(O_k - E_k)^2}{E_k (1 - E_k / n_k)} \;\sim\; \chi^2_{g-2}$$

Terimler: $O_k$ $k$'inci gruptaki gözlenen temerrüt sayısı, $E_k$ o gruptaki PD'lerin toplamı (beklenen temerrüt), $n_k$ gruptaki borçlu sayısıdır. Her terim, gözlenen ile beklenen arasındaki farkın binom varyansına göre standartlaştırılmış karesidir. Model kalibreyse toplam yaklaşık $g-2$ serbestlik dereceli ki-kare dağılır.

Testin iki zayıflığı vardır. Birincisi binom testiyle aynıdır: temerrütleri bağımsız sayar. İkincisi örneklem büyüklüğüne duyarlılığıdır: büyük portföylerde önemsiz sapmalar bile istatistiksel olarak anlamlı çıkar, küçüklerde büyük sapmalar fark edilmez. Python deneyinde PD'leri %15 eksik tahmin eden bir model 2.000 borçluda $p = 0{,}015$, 50.000 borçluda $p < 0{,}0001$ verir; aynı sapma, örneklem büyüdükçe "çok daha anlamlı" görünür. *Nasıl çözülür?* p-değeriyle birlikte sapmanın büyüklüğünü (gözlenen / beklenen oranı, grup bazında kalibrasyon grafiği) raporla; büyük portföylerde istatistiksel anlamlılık yerine iş açısından önemli bir eşik belirle.

**Kısaca:** ayırt edicilik Gini ve KS ile, kararlılık PSI ve CSI ile, kalibrasyon binom ve Hosmer–Lemeshow testleriyle ölçülür. Temerrüt korelasyonu yüzünden bağımsızlık varsayan testler doğru modeli kötü yıllarda reddeder; korelasyonu hesaba katmak bunu düzeltir ama tek yıllık testin gücünü çok düşürür.

## Kaynaklar nerede ayrışıyor?

Üç nokta öne çıkar. Birincisi SICR eşikleridir: standart bir sayı vermez; bazı bankalar göreli PD artışını, bazıları not düşüşünü, bazıları ikisinin birleşimini kullanır ve eşikler kurumdan kuruma değişir. İkincisi PSI eşikleridir: 0,1 ve 0,25 yaygın bir sektör alışkanlığıdır, ama bir dayanağı yoktur ve aralık sayısına, örneklem büyüklüğüne bağlıdır; Yurdakul (2018) PSI'nin örnekleme dağılımını türeterek eşiklerin örneklem büyüklüğüne göre seçilmesini önerir. Üçüncüsü kalibrasyon testleridir: Basel Komitesi'nin doğrulama çalışması (BCBS 2005) ve Tasche (2008) bağımsızlık varsayan testlerin korelasyon altında aşırı tutucu olduğunu vurgular; düzenleyici raporlama ise basitliği nedeniyle bağımsızlık varsayan testleri (binom, Jeffreys) kullanmaya devam eder. Uygulamada iki yaklaşım birlikte okunur.

## Simülasyon

Simülasyonda bir derecenin yıllık temerrüt sayısını binlerce yıl için üreterek binom testinin ve korelasyonu hesaba katan testin ne zaman doğru, ne zaman yanlış karar verdiğini görebilirsin.

<!-- sim -->

Denemeye değer birkaç şey (2.000 borçlu, PD %2, %99 güven):

- **Korelasyon sıfırken** iki test aynı sınırı verir (55) ve doğru modeli yılların yaklaşık %1'inde reddeder; binom testi bu dünyada doğrudur.
- **Korelasyon 0,12 iken** binom testi doğru modeli yılların %24'ünde reddeder; korelasyonlu sınır 190'a çıkar ve hata oranı %1'de kalır.
- **Gerçek PD'yi model PD'sinin 1,5 katı yap:** korelasyon sıfırken iki test de yılların yaklaşık %75'inde hatayı yakalar. Korelasyon 0,12 iken korelasyonlu test sadece %3'ünde yakalar. Tek yıllık veriyle kalibrasyon hatası görmek, korelasyonlu bir dünyada çok zordur.

## Python ile

Kod elle çözülen ECL örneğini ve senaryo ağırlıklandırmayı hesaplar, dört müşteride aşama kararını verir, Gini, KS ve bootstrap güven aralığını, üç farklı kaymada PSI'yi hesaplar ve son olarak binom testini ve Hosmer–Lemeshow testini simülasyonla sınar.

```python
import numpy as np, pandas as pd
from scipy.stats import norm, binom, chi2
from sklearn.metrics import roc_auc_score
pd.set_option("display.width", 130)
rng = np.random.default_rng(5)

# 1) Elle çözülen örnek: 3 yıllık, yılda bir taksit ödenen kredi
pd_kos = np.array([0.02, 0.03, 0.04])                 # o yıla sağ girildiyse o yıl temerrüt olasılığı
hayatta = np.r_[1, np.cumprod(1 - pd_kos)[:-1]]
pd_marj = hayatta * pd_kos                            # bugünden bakınca t. yılda temerrüt olasılığı
ead, lgd, eir = np.array([300_000, 200_000, 100_000]), 0.40, 0.20
iskonto = (1 + eir) ** -np.arange(1, 4)
katki = pd_marj * lgd * ead * iskonto
print(pd.DataFrame(dict(yil=[1, 2, 3], kosullu_PD=pd_kos, marjinal_PD=pd_marj, EAD=ead, iskonto=iskonto, ECL_katkisi=katki)).round(5).to_string(index=False))
print(f"12 aylık ECL (Aşama 1) = {katki[0]:,.0f} TL | ömür boyu ECL (Aşama 2) = {katki.sum():,.0f} TL | ömür boyu PD = {pd_marj.sum():.4f}")

# 2) Senaryo ağırlıklandırma: PD makro faktörün doğrusal olmayan fonksiyonu
def pit(pd_ttc, z, rho=0.12): return norm.cdf((norm.ppf(pd_ttc) - np.sqrt(rho) * z) / np.sqrt(1 - rho))
sen = pd.DataFrame(dict(senaryo=["iyimser", "baz", "kötümser"], agirlik=[0.3, 0.5, 0.2], z=[1.0, 0.0, -2.0]))
sen["PD"] = pit(0.02, sen.z)
print("\n", sen.round(4).to_string(index=False))
print(f"Ağırlıklı PD = {np.sum(sen.agirlik * sen.PD):.4f} | ağırlıklı senaryodaki (z = {np.sum(sen.agirlik*sen.z):.1f}) PD = {pit(0.02, np.sum(sen.agirlik*sen.z)):.4f}")

# 3) SICR: başlangıçtaki ve bugünkü ömür boyu PD
def omur_pd(p, yil=5): return 1 - (1 - p) ** yil
ornek = pd.DataFrame(dict(musteri=["A", "B", "C", "D"], pd_baslangic=[0.005, 0.005, 0.08, 0.02], pd_bugun=[0.012, 0.020, 0.12, 0.015], gecikme_gun=[0, 0, 10, 45]))
ornek["omur_bas"] = omur_pd(ornek.pd_baslangic); ornek["omur_bugun"] = omur_pd(ornek.pd_bugun)
ornek["oran"] = ornek.omur_bugun / ornek.omur_bas
ornek["asama"] = np.where((ornek.oran >= 3) | (ornek.gecikme_gun > 30), 2, 1)
print("\n", ornek.round(4).to_string(index=False))

# 4) Ayırt edicilik: Gini, KS ve bootstrap güven aralığı
n = 5_000; s = rng.standard_normal(n); y = (rng.random(n) < 1 / (1 + np.exp(-(-3 + 1.2 * s)))).astype(int)
auc = roc_auc_score(y, s); srt = np.argsort(-s); cb = np.cumsum(y[srt]) / y.sum(); cg = np.cumsum(1 - y[srt]) / (1 - y).sum()
print(f"\nAUC {auc:.4f}, Gini {2*auc-1:.4f}, KS {np.max(np.abs(cb - cg)):.4f}, kötü sayısı {y.sum()}")
gb = [2 * roc_auc_score(y[i], s[i]) - 1 for i in (rng.integers(0, n, n) for _ in range(500))]
print(f"Gini %95 bootstrap aralığı: {np.percentile(gb, [2.5, 97.5]).round(4)}")

# 5) PSI: geliştirme ve bugünkü puan dağılımı (10 eşit frekanslı kutu)
def psi(a, b, kenar):
    pa = np.histogram(a, kenar)[0] / len(a); pb = np.histogram(b, kenar)[0] / len(b)
    return np.sum((pb - pa) * np.log(pb / pa))
dev = rng.normal(600, 50, 20_000); kenar = np.r_[-np.inf, np.quantile(dev, np.linspace(0.1, 0.9, 9)), np.inf]
for kayma, ad in [(0, "aynı dağılım (yeni örneklem)"), (10, "ortalama 10 puan kaydı"), (25, "ortalama 25 puan kaydı")]:
    print(f"PSI, {ad}: {psi(dev, rng.normal(600 - kayma, 50, 20_000), kenar):.4f}")

# 6) Geriye dönük test: binom testi korelasyonu yok sayar
N, pd_dogru, rho, yil = 2_000, 0.02, 0.12, 20_000
Z = rng.standard_normal(yil); D = rng.binomial(N, pit(pd_dogru, Z, rho))     # doğru PD'li bir modelin 20.000 yılı
ust_binom = binom.ppf(0.99, N, pd_dogru)
ust_vas = N * pit(pd_dogru, norm.ppf(0.01), rho)                              # Vasicek %99 üst sınırı (büyük portföy)
print(f"\nBinom %99 üst sınır {ust_binom:.0f} temerrüt; Vasicek %99 üst sınır {ust_vas:.0f}")
print(f"Doğru model reddedilme oranı: binom {np.mean(D > ust_binom):.3f} | Vasicek {np.mean(D > ust_vas):.3f} (hedef 0,01)")
D2 = rng.binomial(N, pit(0.03, Z, rho))                                       # gerçek PD %3, model %2 diyor
print(f"Model PD'yi %2 derken gerçek %3 ise reddetme gücü: binom {np.mean(D2 > ust_binom):.3f} | Vasicek {np.mean(D2 > ust_vas):.3f}")

# Hosmer-Lemeshow: kalibre model ile %15 eksik tahmin eden model, küçük ve büyük örneklem
def hl(p, y, g=10):
    q = pd.qcut(p, g, labels=False, duplicates="drop"); t = pd.DataFrame(dict(p=p, y=y, q=q)).groupby("q").agg(n=("y", "size"), O=("y", "sum"), E=("p", "sum"))
    st = np.sum((t.O - t.E) ** 2 / (t.E * (1 - t.E / t.n))); return st, 1 - chi2.cdf(st, len(t) - 2)
for nn in [2_000, 50_000]:
    x = rng.standard_normal(nn); p_gercek = 1 / (1 + np.exp(-(-3 + x))); yy = (rng.random(nn) < p_gercek).astype(int)
    print(f"n = {nn}: HL kalibre model p-değeri {hl(p_gercek, yy)[1]:.3f} | %15 eksik tahmin p-değeri {hl(0.85 * p_gercek, yy)[1]:.4f}")
```

Çıktı:

```text
 yil  kosullu_PD  marjinal_PD    EAD  iskonto  ECL_katkisi
   1        0.02      0.02000 300000  0.83333   2000.00000
   2        0.03      0.02940 200000  0.69444   1633.33333
   3        0.04      0.03802 100000  0.57870    880.18519
12 aylık ECL (Aşama 1) = 2,000 TL | ömür boyu ECL (Aşama 2) = 4,514 TL | ömür boyu PD = 0.0874

  senaryo  agirlik    z     PD
 iyimser      0.3  1.0 0.0053
     baz      0.5  0.0 0.0143
kötümser      0.2 -2.0 0.0734
Ağırlıklı PD = 0.0234 | ağırlıklı senaryodaki (z = -0.1) PD = 0.0157

 musteri  pd_baslangic  pd_bugun  gecikme_gun  omur_bas  omur_bugun   oran  asama
      A         0.005     0.012            0    0.0248      0.0586 2.3666      1
      B         0.005     0.020            0    0.0248      0.0961 3.8818      2
      C         0.080     0.120           10    0.3409      0.4723 1.3853      1
      D         0.020     0.015           45    0.0961      0.0728 0.7575      2

AUC 0.7613, Gini 0.5226, KS 0.3856, kötü sayısı 419
Gini %95 bootstrap aralığı: [0.4761 0.5737]
PSI, aynı dağılım (yeni örneklem): 0.0005
PSI, ortalama 10 puan kaydı: 0.0461
PSI, ortalama 25 puan kaydı: 0.2395

Binom %99 üst sınır 55 temerrüt; Vasicek %99 üst sınır 183
Doğru model reddedilme oranı: binom 0.234 | Vasicek 0.011 (hedef 0,01)
Model PD'yi %2 derken gerçek %3 ise reddetme gücü: binom 0.405 | Vasicek 0.034
n = 2000: HL kalibre model p-değeri 0.280 | %15 eksik tahmin p-değeri 0.0153
n = 50000: HL kalibre model p-değeri 0.353 | %15 eksik tahmin p-değeri 0.0000
```

## Sık görülen sorunlar ve nasıl çözülür?

- **TTC PD'lerini doğrudan ECL'de kullanmak.** Karşılık bugünkü ve gelecekteki koşulları yansıtmaz. *Çözüm:* PD'leri makro değişkenlere bağlayıp senaryolar altında PIT PD'lere çevir.
- **Tek senaryo.** PD'nin doğrusal olmaması yüzünden karşılık küçümsenir. *Çözüm:* en az üç senaryo ve ECL'lerin (PD'lerin değil, senaryo ECL'lerinin) olasılık ağırlıklı ortalaması.
- **SICR'yi mutlak PD ile belirlemek.** Başlangıçta riskli verilen krediler yanlışlıkla Aşama 2'ye geçer. *Çözüm:* başlangıca göre göreli artış, yanında mutlak eşik ve 30 gün gecikme desteği.
- **Gini'yi güven aralığı olmadan karşılaştırmak.** Küçük düşüşler örneklem gürültüsü olabilir. *Çözüm:* bootstrap aralığı ve eşleştirilmiş testler.
- **PSI'yi tek doğrulama ölçüsü saymak.** Ekonomi değişip kitle değişmediğinde PSI sorun göstermez. *Çözüm:* PSI ile birlikte kalibrasyon ve ayırt edicilik testleri.
- **Binom testinin tek yıllık reddine göre modeli değiştirmek.** Korelasyon yüzünden doğru model kötü yıllarda reddedilir. *Çözüm:* korelasyon düzeltmeli sınırlar, trafik ışığı yaklaşımı ve çok yıllı değerlendirme.
- **Büyük portföyde Hosmer–Lemeshow'un küçük p-değerine takılmak.** *Çözüm:* sapmanın büyüklüğünü ve iş açısından önemini raporla.

## Kendini sına

<details><summary>1. Koşullu PD'leri her yıl %5 olan 2 yıllık bir kredinin ömür boyu PD'si nedir?</summary>

$1 - (1 - 0{,}05)^2 = 1 - 0{,}9025 = \%9{,}75$. İkinci yılın marjinal PD'si $0{,}95 \times 0{,}05 = 0{,}0475$'tir; toplam $0{,}05 + 0{,}0475 = 0{,}0975$.
</details>

<details><summary>2. Başlangıçta yıllık PD'si %10 olan bir kredinin PD'si %14'e çıktı; başlangıçta %0,4 olan başka bir kredininki %1,2'ye. Göreli eşik 2 kat ise hangisi Aşama 2'ye geçer?</summary>

Sadece ikincisi: PD'si üç katına çıkmıştır. Birincisinin PD'si 4 puan artmış ama göreli olarak 1,4 katına çıkmıştır. İlk kredideki artışın önemli olup olmadığına karar vermek için mutlak bir eşik de kullanılabilir.
</details>

<details><summary>3. Bir analist üç senaryonun makro değişkenlerinin ağırlıklı ortalamasını alıp tek bir ECL hesaplıyor. Sonuç neden yanlıdır?</summary>

PD, makro değişkenlerin doğrusal olmayan ve kötü yönde dışbükey bir fonksiyonudur. Jensen eşitsizliğine göre PD'lerin ağırlıklı ortalaması, ortalama senaryodaki PD'den büyüktür. Tek bir ortalama senaryo kötü senaryonun ağırlığını kaybeder ve karşılığı küçümser.
</details>

<details><summary>4. Bir modelin AUC'si 0,78'dir. Gini katsayısı nedir?</summary>

$\text{Gini} = 2 \times 0{,}78 - 1 = 0{,}56$.
</details>

<details><summary>5. Puan dağılımı dört aralıkta geliştirme döneminde %25, %25, %25, %25; bugün %20, %25, %25, %30. PSI nedir?</summary>

$(0{,}20 - 0{,}25)\ln(0{,}20/0{,}25) + 0 + 0 + (0{,}30 - 0{,}25)\ln(0{,}30/0{,}25) = (-0{,}05)(-0{,}223) + (0{,}05)(0{,}182) = 0{,}0112 + 0{,}0091 = 0{,}020$. Kararlı kabul edilir.
</details>

<details><summary>6. Bir derecede PD %1, 5.000 borçlu var ve bir kriz yılında 120 temerrüt gözlendi (beklenen 50). Binom testi modeli kesin olarak reddeder. Model yanlış mı?</summary>

Bu tek yıla bakarak söylenemez. Temerrütler ortak ekonomik faktör yüzünden korelasyonludur; kötü bir yılda doğru bir modelin derecesinde bile temerrüt sayısı beklentinin iki katını aşabilir. Korelasyonu hesaba katan bir sınırla, birden çok yılın verisiyle ve döngü boyu ortalamayla değerlendirmek gerekir.
</details>

<details><summary>7. PSI 0,02, ama son yılın gerçekleşen temerrüt oranı model PD'sinin iki katı. Bu nasıl mümkün olur?</summary>

PSI sadece puan dağılımının değişip değişmediğini ölçer. Müşteri kitlesi aynı kalırken ekonomi kötüleştiyse, puanlar aynı dağılımda kalır ama her puandaki temerrüt olasılığı artar. Bu bir kalibrasyon sorunudur ve PSI'yle değil, kalibrasyon testleriyle görülür.
</details>

## Kaynaklar

- IASB (2014), *IFRS 9 Financial Instruments*, özellikle Bölüm 5.5 (Impairment) ve Ek B5.5.
- Basel Committee on Banking Supervision (2005), *Studies on the Validation of Internal Rating Systems*, Working Paper No. 14.
- Basel Committee on Banking Supervision (2015), *Guidance on credit risk and accounting for expected credit losses*.
- Tasche, D. (2008), "Validation of internal rating systems and PD estimates", *The Analytics of Risk Model Validation* içinde, Academic Press.
- Hosmer, D. W. ve Lemeshow, S. (1980), "Goodness of fit tests for the multiple logistic regression model", *Communications in Statistics*.
- DeLong, E. R., DeLong, D. M. ve Clarke-Pearson, D. L. (1988), "Comparing the areas under two or more correlated receiver operating characteristic curves", *Biometrics*.
- Engelmann, B., Hayden, E. ve Tasche, D. (2003), "Testing rating accuracy", *Risk* (CAP doğruluk oranı ile AUC ilişkisi).
- Yurdakul, B. (2018), *Statistical Properties of Population Stability Index*, doktora tezi, Western Michigan University.
- ECB (2019), *Instructions for reporting the validation results of internal models* (Jeffreys testi).
- Bellini, T. (2019), *IFRS 9 and CECL Credit Risk Modelling and Validation*, Academic Press.
- Baesens, B., Rösch, D. ve Scheule, H. (2016), *Credit Risk Analytics*, Wiley.

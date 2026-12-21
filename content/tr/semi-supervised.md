## Bu konu neden var?

Gözetimli öğrenme her örnek için doğru cevabın, yani etiketin bilinmesini ister. Pratikte etiket çoğu zaman pahalıdır: bir röntgeni etiketlemek için radyolog, bir sözleşmeyi etiketlemek için avukat, bir konuşma kaydını yazıya dökmek için saatler gerekir. Etiketsiz veri ise genellikle bol ve ucuzdur. Bu konu, az etiket ve çok etiketsiz veri olduğunda kullanılan iki yaklaşımı anlatır:

- **Yarı gözetimli öğrenme (semi-supervised learning)**, modeli az sayıdaki etiketli örnekle birlikte çok sayıdaki etiketsiz örnekle de eğitme yaklaşımıdır. Etiketsiz örneklerin sınıfı bilinmez, ama örneklerin nerede yoğunlaştığı ve birbirine ne kadar yakın olduğu bilinir. Bu bilgi, sınıflar arasındaki sınırın nereden geçmesi gerektiği konusunda ipucu verir.
- **Aktif öğrenme (active learning)**, etiketleme bütçesi kısıtlıyken modelin en çok fayda göreceği örnekleri seçip yalnızca onları etiketletme yaklaşımıdır. Etiketlenecek örnekler rastgele değil, modelin o anki bilgisine göre seçilir.

Bu sayfadaki örnek bir bağdan geliyor. Bağ, her üzüm partisinin şaraplık mı sofralık mı satılacağına karar vermek istiyor. Her partinin şeker ve asit değerini ölçmek ucuz ve hızlı. Ama bir partinin hangi sınıfa ait olduğunu kesin olarak söylemek için uzmanların onu tatması gerekiyor ve uzmanlar günde ancak birkaç parti tadabiliyor. Sonuçta binlerce ölçüm var ama sadece birkaç etiket var. Yarı gözetimli öğrenme etiketsiz binlerce ölçümü de kullanır; aktif öğrenme ise uzmanların hangi partileri tatması gerektiğini seçer.

Bir benzetme: yeni bir şehrin haritasında sadece iki mahallenin adı yazıyor, ama yolları ve bina kümelerini görebiliyorsun. Bu iki adın çevresindeki yoğun yapılaşmış bölgelerin o mahallelere ait olduğunu, aradaki boş arazinin de sınır olduğunu düşünmek yarı gözetimli öğrenmeye benzer. Bir yerliye sadece üç soru sorabiliyorsan, adı zaten belli olan bir sokağı değil, hangi mahalleye ait olduğunu hiç kestiremediğin bölgeyi sormak aktif öğrenmeye benzer.

**Kısaca:** etiket pahalı, etiketsiz veri ucuz olduğunda yarı gözetimli öğrenme etiketsiz örneklerin yapısından yararlanır, aktif öğrenme ise etiketleme bütçesini en bilgilendirici örneklere harcar.

## Yarı gözetimli öğrenmenin varsayımları

Etiketsiz örnekler sınıflar hakkında doğrudan bilgi taşımaz. Bir işe yaramaları için veri ile sınıflar arasında bir ilişki varsaymamız gerekir. Chapelle, Schölkopf ve Zien'in (2006) kitabı bu varsayımları üç başlıkta toplar:

- **Pürüzsüzlük (smoothness):** birbirine çok yakın iki örnek muhtemelen aynı sınıftandır. Şekeri ve asidi neredeyse aynı olan iki parti büyük olasılıkla aynı tür üründür.
- **Küme varsayımı (cluster assumption):** örnekler kümeler oluşturuyorsa, aynı kümedeki örnekler aynı sınıftandır. Buna denk bir söyleyişle, sınıflar arasındaki sınır örneklerin seyrek olduğu, **düşük yoğunluklu** bölgelerden geçer.
- **Manifold varsayımı:** yüksek boyutlu veri aslında daha düşük boyutlu bir yüzey (manifold) üzerinde durur. Örneğin 64 pikselli rakam görüntüleri 64 boyutlu uzayın her yerine dağılmaz; aynı rakamın farklı yazılışları dar bir yüzey boyunca sıralanır. Uzaklıklar bu yüzey boyunca ölçüldüğünde daha anlamlıdır.

Bu varsayımlar sağlanmazsa etiketsiz veri hiçbir şey kazandırmaz, hatta zarar verebilir. İki sınıf aynı bölgeye iç içe dağılmışsa (yoğunlukta bir boşluk yoksa), etiketsiz örneklerin şekli sınır hakkında bir şey söylemez. Oliver ve arkadaşları (2018), derin öğrenmedeki yarı gözetimli yöntemleri gerçekçi koşullarda yeniden değerlendirdi. Etiketsiz verinin, etiketli veride olmayan sınıflardan örnekler içerdiği durumlarda performansın düşebildiğini, iyi ayarlanmış bir gözetimli modelin ya da başka bir veri kümesinden aktarılan bir modelin farkı çoğu zaman beklenenden çok kapattığını gösterdiler.

**Kısaca:** yarı gözetimli öğrenme, yakın örneklerin aynı sınıftan olduğu ve sınırın seyrek bölgelerden geçtiği varsayımına dayanır; bu varsayım yoksa etiketsiz veri işe yaramaz ya da zarar verir.

## Etiket yayılımı: etiketler graf boyunca akar

**Etiket yayılımı (label propagation)**, örnekleri benzerliklerine göre bir grafla birbirine bağlayıp bilinen etiketleri bu graf üzerinden komşu örneklere yayan bir yarı gözetimli öğrenme yöntemidir. Graftaki her düğüm bir örnektir; birbirine yakın örnekler, yakınlıkları ölçüsünde güçlü kenarlarla bağlanır. Etiketli düğümlerin değeri sabit kalır. Etiketsiz bir düğümün değeri ise komşularının değerlerinin ağırlıklı ortalamasına eşit olacak şekilde hesaplanır:

$$f(u) = \frac{\sum_{v} w_{uv}\, f(v)}{\sum_{v} w_{uv}}$$

**Terimler:**
- $u$: etiketsiz bir düğüm (örnek); $v$ onun komşuları.
- $w_{uv}$: $u$ ile $v$ arasındaki kenarın ağırlığı; örnekler birbirine yakınsa büyük, uzaksa küçüktür (genellikle $e^{-d^2/2\sigma^2}$ gibi bir çekirdekle hesaplanır).
- $f(u)$: düğümün değeri; burada 1 "şaraplık", 0 "sofralık" demektir ve aradaki değerler modelin ne kadar emin olduğunu gösterir. 0,5'in üstü şaraplık tahminidir.

Bu koşulu sağlayan çözüme **harmonik fonksiyon** denir (Zhu, Ghahramani ve Lafferty, 2003). Isı benzetmesi en iyi sezgiyi verir: bir metal çubuğun bir ucunu sıcak (1), diğer ucunu soğuk (0) tutarsan, bir süre sonra her nokta komşularının ortalaması sıcaklığa ulaşır. Isı, kalın ve iyi ileten bölümlerden kolayca geçer, ince bir boğazda ise takılır.

**El örneği.** Altı üzüm partisi bir zincir gibi sıralanmış: A–B–C–D–E–F. Uzmanlar A'nın şaraplık ($f = 1$), F'nin sofralık ($f = 0$) olduğunu belirledi. B, C, D ve E etiketsiz. Komşu partiler birbirine benziyor (kenar ağırlığı 1), ama C ile D arasında ölçümlerde belirgin bir boşluk var (kenar ağırlığı 0,2). Başlangıçta etiketsiz düğümlere 0,5 verip her turda komşu ortalamasını alırsak:

| Tur | B | C | D | E |
|---|---|---|---|---|
| 0 | 0,500 | 0,500 | 0,500 | 0,500 |
| 1 | 0,750 | 0,500 | 0,500 | 0,250 |
| 2 | 0,750 | 0,708 | 0,292 | 0,250 |
| 3 | 0,854 | 0,674 | 0,326 | 0,146 |
| Sonunda (harmonik) | 0,889 | 0,778 | 0,222 | 0,111 |

Örneğin ikinci turda C'nin değeri $(1 \times 0{,}75 + 0{,}2 \times 0{,}5)/(1 + 0{,}2) = 0{,}708$'dir. Sonuçta C güçlü bir şekilde şaraplık (0,78), D güçlü bir şekilde sofralık (0,22) tarafına düşer: sınır, örneklerin seyrek olduğu C–D boşluğundan geçer. Bütün kenarlar eşit ağırlıkta olsaydı değerler sadece uzaklığa göre doğrusal dağılırdı (B 0,8, C 0,6, D 0,4, E 0,2) ve C ile D sınıflarına çok daha az emin atanırdı. Etiketsiz örneklerin dağılımı, yani boşluğun nerede olduğu, sınırı belirledi.

Pratikte graf her örneği en yakın $k$ komşusuna bağlayarak kurulur. scikit-learn'deki `LabelSpreading` bunun bir çeşididir: etiketli düğümleri tam sabitlemek yerine, $\alpha$ katsayısı kadar değişmelerine izin verir. Böylece etiketlerden biri yanlışsa graf onu biraz düzeltebilir.

**Kısaca:** etiket yayılımı örnekleri bir grafla bağlar ve her etiketsiz örneğin değerini komşularının ortalaması yapar; etiketler sık bağlantılı bölgelerde yayılır, seyrek boşluklarda durur ve sınır böylece düşük yoğunluklu bölgeye yerleşir.

## Self-training: modelin kendi tahminleriyle öğrenmesi

**Self-training (kendi kendine eğitim)**, modelin etiketsiz örnekler için yaptığı ve emin olduğu tahminleri etiket gibi kullanarak kendini tekrar tekrar eğitmesine dayanan yöntemdir. Yarı gözetimli öğrenmenin en eski ve en basit yöntemidir. Bu şekilde etiket olarak kabul edilen tahminlere **sözde etiket (pseudo-label)** denir. Adımlar şöyledir: model önce sadece etiketli örneklerle eğitilir; sonra etiketsiz örneklerde tahmin yapar ve olasılığı bir eşiği geçen tahminleri sözde etiket olarak ekler; ardından bu örneklerle birlikte yeniden eğitilir. Döngü, eklenecek yeni sözde etiket kalmayana kadar sürer.

Yöntemin bilinen bir tuzağı vardır: **doğrulama yanlılığı (confirmation bias)**, yani modelin kendi hatalı tahminlerini doğru kabul edip pekiştirmesi. Model bir örnekte yanılır ve bunu sözde etiket olarak eklerse, sonraki turlarda o yanlışı gerçek bir etiket gibi kullanır ve benzer örneklerde de aynı hatayı daha emin bir şekilde yapar. Hata kendini büyütür.

Python bölümündeki deney bunun çarpıcı bir örneğini gösteriyor. El yazısı rakamlarda 50 etiketli örnekle başlayıp güven eşiğini 0,9 yaptığımızda self-training 102 sözde etiket ekledi ve **hepsi 7 rakamıydı**. Çünkü 50 örnekle eğitilen model sadece en çok etiketi olan sınıfta (7, sekiz etiket) 0,9'u geçecek kadar emin olabiliyordu. Sözde etiketlerin sadece 4'ü yanlıştı, ama model artık 7'ye doğru çarpılmıştı. Ortalama test doğruluğu, sadece etiketlileri kullanan modelin altına düştü (%72,5'e karşı %79,1). Eşik 0,5'e indirilince sözde etiketler sınıflara dengeli dağıldı ve %11 kadarı yanlış olmasına rağmen doğruluk biraz arttı.

Nasıl önlenir?

- **Sınıf dengeli seçim:** her turda her sınıftan en emin olunan sabit sayıda örnek eklemek.
- **Sınıfa özel eşikler** ya da eşiği kalibre edilmiş olasılıklara göre seçmek ([kalibrasyon](#kalibrasyon)).
- **Birden fazla model:** **co-training** (Blum ve Mitchell, 1998) verinin iki farklı "görünümü" (örneğin bir web sayfasının metni ve ona gelen bağlantıların metni) üzerinde iki model eğitir; her model, diğerinin emin olduğu örneklerle öğrenir ve böylece kendi hatasını doğrudan pekiştirmez.
- **Tutarlılık düzenlemesi (consistency regularization):** derin öğrenmedeki modern yöntemlerin temelidir. FixMatch (Sohn ve arkadaşları, 2020) bir görüntünün hafif değiştirilmiş halinden sözde etiket üretir (eşik 0,95) ve modelden aynı görüntünün çok bozulmuş haline de aynı cevabı vermesini ister. Model, küçük değişikliklere karşı kararlı olmaya zorlanır.

**Kısaca:** self-training modelin emin olduğu tahminleri sözde etiket olarak ekler; ama model kendi hatalarını pekiştirebilir ve sözde etiketler tek bir sınıfa yığılabilir. Dengeli seçim, kalibre edilmiş eşikler, birden fazla model ve tutarlılık düzenlemesi bu riski azaltır.

## Simülasyon: üzüm partileri

<!-- sim -->

**Grafik nasıl okunur?** Siyah kenarlı büyük noktalar uzmanların etiketlediği partilerdir. Küçük noktaların rengi modelin tahminidir; renk ne kadar soluksa model o kadar kararsızdır. Kırmızı çarpı yanlış tahmin, kesikli kenarlı noktalar self-training'in eklediği sözde etiketlerdir. Arka plan modelin haritanın her yerindeki tahminini gösterir. Aktif öğrenme görevinde altta bir öğrenme eğrisi çıkar: gri kesikli çizgi rastgele seçimin, mavi çizgi seçilen stratejinin 12 farklı veri kümesindeki ortalama doğruluğudur.

Varsayılan ayarlarla (her sınıftan 2 etiketli parti, gürültü 0,12) 30 farklı tohumda yöntemleri sonuna kadar çalıştırdık ve etiketsiz partilerdeki doğruluğa baktık:

- **Sadece etiketliler:** ortalama %82,3. Dört etiketle model iç içe geçmiş iki hilalin şeklini göremiyor.
- **Self-training (eşik 0,9):** ortalama %83,0, neredeyse hiç kazanç yok. Sözde etiketlerin ortalama %14'ü yanlıştı; model hatalarını da çoğalttı.
- **Etiket yayılımı:** ortalama %94,6 (ortanca %99). Etiketler her hilalin içinden akıp ilerledi ve iki hilalin arasındaki boşlukta durdu. Aynı yöntem her sınıftan 5 etiketle %98,7'ye ulaştı; sadece etiketlileri kullanan model 5 etiketle %93,6'da kaldı.
- **Gürültü 0,25 olunca** hilaller birbirine karışıyor ve aradaki boşluk kayboluyor. Etiket yayılımı %82,4'e indi (sadece etiketliler %77,3). Küme varsayımı zayıfladıkça yarı gözetimli öğrenmenin avantajı küçülür.
- **Graftaki komşu sayısı:** $k = 3$ ile doğruluk %87,6'ya düştü, çünkü graf kopuk parçalara ayrıldı ve bazı parçalara hiç etiket ulaşamadı. $k = 20$ ile %95,5 oldu.

Aktif öğrenme görevinde, her sınıftan 2 etiketle başlayıp 10 soru sorduğumuzda belirsizlik stratejisi 12 veri kümesinin ortalamasında %99, rastgele seçim %91 doğruluğa ulaştı. Gürültü 0,25 iken bu sayılar %90 ve %84 oldu. Belirsizlik × yoğunluk stratejisi burada düz belirsizlikten biraz geride kaldı (%98 ve %88), çünkü bu veride tek başına duran tuhaf örnekler yok; yoğunluk ağırlığı, aykırı örneklerin çok olduğu verilerde işe yarar.

**Kısaca:** sınıflar arasında belirgin bir boşluk varken etiket yayılımı birkaç etiketle neredeyse tam doğruluğa ulaşır, self-training ise kendi hatalarını çoğaltabilir; aktif öğrenme de aynı etiket bütçesiyle rastgele seçimden belirgin şekilde iyi sonuç verir.

## Aktif öğrenme: hangi örneği etiketletmeli?

Aktif öğrenmenin en yaygın biçimi **havuz tabanlı (pool-based) aktif öğrenmedir**: büyük bir etiketsiz örnek havuzundan, her turda etiketlenecek örneklerin seçildiği bir döngü. Döngü şöyle işler: model mevcut etiketlerle eğitilir, havuzdaki her örnek için bir "bilgi değeri" hesaplanır, en değerli örnek (ya da örnekler) uzmana gönderilir, gelen etiket eklenir ve model yeniden eğitilir. Settles'ın (2009) derlemesi bu alandaki yöntemleri sistemli olarak özetler.

En yaygın seçim ölçütü **belirsizlik örneklemesidir (uncertainty sampling)**: modelin tahmininde en kararsız olduğu örneği etiketletmek. Arkasındaki düşünce şudur: model bir örnek hakkında zaten eminse o örneğin etiketi ona yeni bir şey öğretmez, kararsızsa öğretir. Belirsizliği ölçmenin üç yaygın yolu vardır:

**En düşük güven:**

$$1 - \hat{p}(\hat{y}_1 \mid x)$$

**Marj:**

$$\hat{p}(\hat{y}_1 \mid x) - \hat{p}(\hat{y}_2 \mid x)$$

**Entropi:**

$$-\sum_{c} \hat{p}(c \mid x) \log \hat{p}(c \mid x)$$

**Terimler:**
- $\hat{p}(c \mid x)$: modelin $x$ örneği için $c$ sınıfına verdiği olasılık.
- $\hat{y}_1$, $\hat{y}_2$: modelin en olası ve ikinci en olası bulduğu sınıflar.
- **En düşük güven (least confidence):** en olası sınıfa verilen olasılık ne kadar düşükse o kadar belirsiz; bu değeri en büyük olan örnek seçilir.
- **Marj (margin):** ilk iki sınıf arasındaki fark ne kadar küçükse o kadar belirsiz; bu değeri en küçük olan örnek seçilir.
- **Entropi:** olasılıklar sınıflara ne kadar eşit dağılmışsa o kadar belirsiz; en büyük entropili örnek seçilir. Logaritmanın tabanı sıralamayı değiştirmez.

İki sınıflı problemlerde üçü de aynı örneği seçer: olasılığı 0,5'e en yakın olanı. Üç ve daha fazla sınıfta farklılaşabilirler. Bir el yazısı tanıma sisteminin iki karakter için verdiği olasılıklara bakalım:

| Örnek | p(a) | p(o) | p(e) | En düşük güven | Marj | Entropi (bit) |
|---|---|---|---|---|---|---|
| Birinci karakter | 0,50 | 0,49 | 0,01 | 0,50 | 0,01 | 1,07 |
| İkinci karakter | 0,40 | 0,30 | 0,30 | 0,60 | 0,10 | 1,57 |

En düşük güven ve entropi ikinci karakteri seçer, çünkü üç sınıf arasında genel bir kararsızlık var. Marj ise birinci karakteri seçer, çünkü model iki sınıf ("a" mı "o" mu) arasında tam ortada kalmış; bu karakterin etiketi o iki sınıfı ayıran sınırı doğrudan düzeltir. Python deneyinde marjın diğer ikisinden belirgin şekilde iyi çıkması bu yüzden şaşırtıcı değil: çok sınıflı problemlerde sınırları netleştiren örnekler genellikle iki sınıf arasında kalanlardır.

Başka stratejiler de vardır:

- **Komiteyle sorgulama (query by committee):** birkaç farklı model eğitilir ve en çok anlaşamadıkları örnek sorulur.
- **Yoğunluk ağırlıklı belirsizlik** (Settles ve Craven, 2008): belirsizlik, örneğin bulunduğu bölgenin kalabalıklığıyla çarpılır. Böylece kimseye benzemeyen tek bir aykırı örnek yerine, birçok örneği temsil eden bir bölgedeki kararsız örnek seçilir.
- **Çeşitlilik (diversity) tabanlı seçim:** aynı anda birden fazla örnek sorulacaksa, birbirine benzemeyen örnekleri seçmek (örneğin önce kümeleyip her kümeden bir örnek almak).

Aktif öğrenmenin dört bilinen sorunu vardır:

1. **Soğuk başlangıç:** çok az etiketle eğitilen model kötüdür ve belirsizlik tahminleri de kötüdür. İlk etiketler rastgele ya da kümelere dengeli dağıtılarak seçilmelidir.
2. **Örnekleme yanlılığı:** seçilen örnekler verinin genelini temsil etmez, hep sınırdaki zor örneklerdir. Bu yüzden aktif öğrenmeyle toplanan etiketler test kümesi olarak kullanılamaz; değerlendirme için ayrıca rastgele seçilmiş bir test kümesi gerekir.
3. **Toplu seçimde tekrar:** her turda en belirsiz 10 örneği birden seçmek, birbirinin neredeyse aynısı olan 10 örnek seçmek demek olabilir. Python deneyinde tur başına 10 örnek seçildiğinde en düşük güven ve entropi ilk turlarda rastgele seçimin bile gerisinde kaldı; tur başına 2 örnekle ise rastgele seçimi geçtiler.
4. **Ne zaman durmalı?** Etiketleme bütçesi bitince ya da doğruluk eğrisi düzleşince. Ayrı bir doğrulama kümesinde öğrenme eğrisini izlemek en güvenilir yoldur.

**Kısaca:** aktif öğrenme etiket bütçesini modelin en kararsız olduğu örneklere harcar; çok sınıflı problemlerde marj genellikle en iyi ölçüdür. Soğuk başlangıç, örnekleme yanlılığı ve toplu seçimdeki tekrar dikkat edilmesi gereken sorunlardır.

## İkisi birlikte

Aktif öğrenme ile yarı gözetimli öğrenme birbirini tamamlar. Aktif öğrenme modelin **en emin olmadığı** örnekleri uzmana gönderir; yarı gözetimli öğrenme ise modelin **en emin olduğu** örneklere etiketi kendisi yayar. İkisi aynı döngüde kullanılabilir: her turda en belirsiz örnekler etiketletilir, ardından etiket yayılımı bu yeni etiketleri graf boyunca dağıtır. Böylece uzmanın zamanı sadece gerçekten zor örneklere harcanır.

Yöntemleri seçerken kaynakların farklı vurgularını akılda tutmak gerekir. Klasik yarı gözetimli literatür (Chapelle ve arkadaşları, Zhu) graf ve küme yöntemlerine odaklanır ve küçük, tablo verilerde iyi çalışır. Derin öğrenme literatürü (FixMatch gibi) veri artırmaya dayanan tutarlılık yöntemlerini öne çıkarır, ama bunlar görüntü ve metin gibi anlamlı artırma yapılabilen verilerde güçlüdür. Oliver ve arkadaşlarının (2018) uyarısı ise ikisinden de önce gelir: büyük bir hazır modelden [transfer öğrenme](#transfer) çoğu zaman yarı gözetimli bir yöntemden daha ucuz ve güçlü bir başlangıçtır, bu yüzden karşılaştırmaya mutlaka dahil edilmelidir.

**Kısaca:** zor örnekleri uzmana, kolay örnekleri etiket yayılımına bırakmak etiket bütçesini en verimli kullanmanın yoludur; ama yarı gözetimli bir yöntemi her zaman iyi ayarlanmış bir gözetimli model ve transfer öğrenmeyle karşılaştırmak gerekir.

## Python ile

El yazısı rakamlar veri kümesinin %70'ini etiketsiz bir havuz, %30'unu test kümesi yaptık. Birinci bölümde havuzun sadece 20, 50 ya da 100 örneğinin etiketini bildiğimizi varsayıp dört yaklaşımı karşılaştırdık (5 farklı rastgele seçimin ortalaması). İkinci bölümde 10 etiketle başlayıp aktif öğrenme stratejileriyle 200 etikete kadar çıktık; her turda 10 ya da 2 örnek seçtik.

```python
import numpy as np, pandas as pd, warnings
warnings.filterwarnings("ignore")
from sklearn.datasets import load_digits
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.semi_supervised import SelfTrainingClassifier, LabelSpreading

X, y = load_digits(return_X_y=True); X = X / 16       # 1797 rakam, pikseller 0-1 arasına
Xp, Xte, yp, yte = train_test_split(X, y, test_size=0.3, stratify=y, random_state=0)
lr = lambda: LogisticRegression(max_iter=3000)

# 1) Yarı gözetimli: havuzun sadece birkaç örneğinin etiketi biliniyor, -1 = etiketsiz
rows = []
for nl in [20, 50, 100]:
    for s in range(5):
        idx = np.random.default_rng(s).choice(len(yp), nl, replace=False)
        yl = np.full(len(yp), -1); yl[idx] = yp[idx]
        acc = {"sadece etiketliler": lr().fit(Xp[idx], yp[idx]).score(Xte, yte),
               "self-training, eşik 0.9": SelfTrainingClassifier(lr(), threshold=0.9).fit(Xp, yl).score(Xte, yte),
               "self-training, eşik 0.5": SelfTrainingClassifier(lr(), threshold=0.5).fit(Xp, yl).score(Xte, yte),
               "label spreading (k=7)": LabelSpreading(kernel="knn", n_neighbors=7, alpha=0.2, max_iter=200).fit(Xp, yl).score(Xte, yte)}
        rows += [[nl, k, v] for k, v in acc.items()]
t = pd.DataFrame(rows, columns=["etiket", "yöntem", "doğruluk"]).pivot_table(index="yöntem", columns="etiket", values="doğruluk")
print(t.round(3)); print("tüm havuz etiketliyken:", round(lr().fit(Xp, yp).score(Xte, yte), 3))

# Self-training neden kötüleşti? 50 etiketle sözde etiketlerin sınıflara dağılımı
idx = np.random.default_rng(0).choice(len(yp), 50, replace=False); yl = np.full(len(yp), -1); yl[idx] = yp[idx]
for th in [0.9, 0.5]:
    st = SelfTrainingClassifier(lr(), threshold=th).fit(Xp, yl); new = st.labeled_iter_ > 0
    print(f"eşik {th}: {new.sum()} sözde etiket, {(st.transduction_[new] != yp[new]).sum()} yanlış, "
          f"sınıflara dağılım {np.bincount(st.transduction_[new], minlength=10).tolist()}")

# 2) Aktif öğrenme: 10 etiketle başla, her turda en belirsiz örnekleri etiketlet
def uncertainty(P, how):
    s = np.sort(P, 1)
    if how == "en düşük güven": return 1 - s[:, -1]
    if how == "marj": return -(s[:, -1] - s[:, -2])
    return -(P * np.log(P + 1e-12)).sum(1)                # entropi
def run(how, seed, batch, start=10, end=200):
    r = np.random.default_rng(seed); lab = list(r.choice(len(yp), start, replace=False)); curve = {}
    while True:
        m = lr().fit(Xp[lab], yp[lab]); curve[len(lab)] = m.score(Xte, yte)
        if len(lab) >= end: return curve
        pool = np.setdiff1d(np.arange(len(yp)), lab)
        new = r.choice(pool, batch, replace=False) if how == "rastgele" else pool[np.argsort(-uncertainty(m.predict_proba(Xp[pool]), how))[:batch]]
        lab += list(new)
rows = []
for batch in [10, 2]:
    for how in ["rastgele", "en düşük güven", "marj", "entropi"]:
        cs = [run(how, s, batch) for s in range(5)]
        avg = {k: np.mean([c[k] for c in cs]) for k in cs[0]}
        need = next((k for k, v in avg.items() if v >= 0.95), None)
        rows.append([batch, how, avg[50], avg[100], avg[200], need if need else "200'de ulaşmadı"])
print(pd.DataFrame(rows, columns=["tur başına", "strateji", "50 etiket", "100", "200", "%95 için"]).round(3).to_string(index=False))
```

Çıktı:

```
etiket                     20     50     100
yöntem                                      
label spreading (k=7)    0.697  0.917  0.956
sadece etiketliler       0.550  0.791  0.889
self-training, eşik 0.5  0.505  0.796  0.918
self-training, eşik 0.9  0.407  0.725  0.858
tüm havuz etiketliyken: 0.97
eşik 0.9: 102 sözde etiket, 4 yanlış, sınıflara dağılım [0, 0, 0, 0, 0, 0, 0, 102, 0, 0]
eşik 0.5: 1175 sözde etiket, 132 yanlış, sınıflara dağılım [121, 91, 130, 101, 93, 129, 121, 127, 132, 130]
 tur başına       strateji  50 etiket   100   200        %95 için
         10       rastgele      0.780 0.881 0.934 200'de ulaşmadı
         10 en düşük güven      0.731 0.886 0.950             200
         10           marj      0.854 0.924 0.964             140
         10        entropi      0.722 0.864 0.947 200'de ulaşmadı
          2       rastgele      0.784 0.881 0.922 200'de ulaşmadı
          2 en düşük güven      0.840 0.909 0.961             158
          2           marj      0.847 0.936 0.965             144
          2        entropi      0.758 0.892 0.948             186
```

Sonuçları şöyle okuyabiliriz:

1. **Etiket yayılımı en büyük kazancı verdi.** 50 etiketle %91,7'ye ulaştı; sadece etiketlileri kullanan model %79,1'de kaldı. 100 etiketle %95,6 oldu, yani tüm havuz etiketliyken ulaşılan %97'ye çok yaklaştı. Rakam görüntüleri küme varsayımına iyi uyuyor: aynı rakamın yazılışları birbirine yakın kümeler oluşturuyor.
2. **Self-training eşiğe çok duyarlı.** Eşik 0,9 iken her etiket sayısında sadece etiketlilerin gerisinde kaldı. Nedenini sözde etiketlerin dağılımı gösteriyor: 102 sözde etiketin hepsi 7 rakamıydı. Eşik 0,5 iken sözde etiketler dengeli dağıldı ve 50 ile 100 etikette küçük bir kazanç sağladı, ama 20 etikette yine kötüleştirdi.
3. **Aktif öğrenmede marj açık ara en iyisi.** Tur başına 10 örnekle %95 doğruluğa 140 etiketle ulaştı; rastgele seçim 200 etiketle bile ulaşamadı (%93,4). En düşük güven ve entropi ise 10'arlı turlarda 50 etiketteyken rastgele seçimin gerisindeydi; birbirine benzeyen belirsiz örnekleri topluca seçtiler. Tur başına 2 örneğe inince en düşük güven 50 etikette %84'e çıktı ve rastgele seçimi geçti. Toplu seçimde çeşitliliği gözetmek bu yüzden önemlidir.

## Sık görülen sorunlar ve nasıl çözülür?

**Yarı gözetimli yöntem, sadece etiketlileri kullanan modelden kötü çıkıyor.** Küme varsayımı sağlanmıyor olabilir (sınıflar iç içe) ya da etiketsiz veride, etiketlilerde olmayan sınıflar vardır. *Çözüm:* her zaman sadece etiketlileri kullanan modeli karşılaştırma olarak tutmak, etiketsiz veriyi etiketlilerle aynı kaynaktan almak, alakasız örnekleri önce [anomali tespitiyle](#anomali-yakinlik) ayıklamak.

**Self-training sözde etiketleri tek bir sınıfa yığıyor.** Model sadece bazı sınıflarda yeterince emin olabiliyor. *Çözüm:* her sınıftan eşit sayıda sözde etiket eklemek, sınıfa özel eşikler kullanmak, olasılıkları kalibre etmek, sözde etiketlerin sınıf dağılımını her turda izlemek.

**Etiket yayılımı bazı bölgelere hiç ulaşmıyor.** Graf kopuk parçalara ayrılmıştır ($k$ çok küçük) ya da özellikler farklı ölçeklerdedir ve uzaklıklar anlamsızdır. *Çözüm:* özellikleri [ölçeklemek](#olcekleme), $k$'yi artırmak, grafın bağlı olup olmadığını kontrol etmek. Tersine, $k$ çok büyükse sınıflar arasındaki boşluğun üzerinden de kenar kurulur; doğrulama kümesiyle ayarlamak gerekir.

**Etiket yayılımı çok yavaş ya da bellek yetmiyor.** Tam bir benzerlik matrisi $n^2$ büyür. *Çözüm:* `kernel="knn"` ile seyrek graf kullanmak, yaklaşık en yakın komşu kütüphaneleri, ya da önce etiketsiz veriden bir alt örneklem almak.

**Aktif öğrenmede ilk turlar rastgele seçimden kötü.** Model çok az etiketle eğitildiği için belirsizlik tahminleri güvenilmez (soğuk başlangıç). *Çözüm:* ilk etiketleri rastgele ya da kümelere dengeli seçmek, ilk birkaç turda rastgele seçimle karıştırmak.

**Toplu seçimde aynı tür örnekler seçiliyor.** En belirsiz örnekler genellikle birbirine benzer. *Çözüm:* tur başına daha az örnek seçmek, ya da önce adayları kümeleyip her kümeden en belirsiz olanı almak.

**Aktif öğrenmeyle toplanan etiketlerle model değerlendirildi ve sonuç çok kötü (ya da çok iyi) çıktı.** Bu örnekler rastgele değil, kasıtlı olarak zor örneklerdir. *Çözüm:* değerlendirme için baştan rastgele seçilmiş ayrı bir test kümesi ayırmak ([çapraz doğrulama](#capraz-dogrulama)).

## Kendini sına

<details><summary>1. Bir zincirde A = 1 ve C = 0 etiketli, B ikisinin arasında ve kenar ağırlıkları A–B için 3, B–C için 1. Harmonik çözümde B'nin değeri nedir?</summary>

$f(B) = (3 \times 1 + 1 \times 0)/(3 + 1) = 0{,}75$. B, ağırlığı büyük olan A'ya daha çok benzediği için şaraplık tarafına yakındır.
</details>

<details><summary>2. Üç sınıflı bir problemde iki örneğin olasılıkları (0,6; 0,38; 0,02) ve (0,45; 0,30; 0,25). Marj ve en düşük güven hangisini seçer?</summary>

Marjlar $0{,}6 - 0{,}38 = 0{,}22$ ve $0{,}45 - 0{,}30 = 0{,}15$; marj en küçük olanı, yani ikinci örneği seçer. En düşük güven değerleri $0{,}40$ ve $0{,}55$; o da ikinci örneği seçer. Bu kez iki ölçüt aynı örneği seçiyor.
</details>

<details><summary>3. Self-training'de sözde etiketlerin %95'i doğru ama model kötüleşti. Bu nasıl olabilir?</summary>

Sözde etiketler doğru olsa bile sınıflara dengesiz dağılmış olabilir (örneğin hepsi en kolay sınıftan). Model o sınıfa doğru kayar ve diğer sınıflarda daha çok hata yapar. Sözde etiketlerin sınıf dağılımı izlenmeli ve her sınıftan dengeli eklenmelidir.
</details>

<details><summary>4. İki sınıfın örnekleri aynı bölgeye tamamen iç içe dağılmış, arada hiçbir yoğunluk boşluğu yok. Etiket yayılımından ne beklersin?</summary>

Belirgin bir kazanç beklememek gerekir. Küme varsayımı sağlanmadığı için etiketsiz örneklerin dağılımı sınırın nereden geçeceği hakkında bilgi vermez; etiketler graf boyunca iki sınıfa da eşit akar. Sadece etiketlileri kullanan modelle karşılaştırmak gerekir.
</details>

<details><summary>5. Aktif öğrenmeyle 300 etiket topladın ve bunların 60'ını test kümesi olarak ayırdın. Bu test kümesi neden yanıltıcıdır?</summary>

Aktif öğrenme kasıtlı olarak modelin kararsız olduğu, sınırdaki zor örnekleri seçer. Bu örnekler verinin genelini temsil etmez, bu yüzden doğruluk gerçekte olduğundan düşük çıkar. Test kümesi baştan rastgele seçilmeli ve aktif öğrenme döngüsünün dışında tutulmalıdır.
</details>

<details><summary>6. Her turda en belirsiz 50 örneği etiketletiyorsun ve sonuçlar rastgele seçimden kötü. İlk denenecek iki değişiklik nedir?</summary>

Tur başına daha az örnek seçmek ve seçimde çeşitliliği gözetmek (örneğin adayları kümeleyip her kümeden en belirsizini almak). En belirsiz 50 örnek büyük olasılıkla birbirine çok benzer ve neredeyse aynı bilgiyi taşır.
</details>

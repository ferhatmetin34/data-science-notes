## Bu konu neden var?

**Birliktelik kuralı madenciliği (association rule mining)**, çok sayıda işlemden (alışveriş sepeti, izlenen film listesi, tek bir hasta ziyaretinde yazılan ilaçlar gibi) hangi öğelerin beklenenden sık birlikte göründüğünü bulan ve bunu "X varsa Y de olma eğilimindedir" biçiminde kurallarla ifade eden bir denetimsiz öğrenme yöntemidir. Hedef değişken yoktur; yöntem yalnızca birlikte görülme sıklıklarına bakar. En bilinen uygulaması **pazar sepeti analizidir (market basket analysis)**: bir marketin kasa kayıtlarından hangi ürünlerin birlikte alındığını çıkarmak.

Bu kurallar çapraz satış önerilerinde, ürünlerin raf ve sayfa yerleşiminde, kampanya paketlerinin tasarımında ve öneri sistemlerinin basit bir başlangıç modeli olarak kullanılır. Aynı fikir web sitelerinde birlikte ziyaret edilen sayfalara, bankacılıkta birlikte kullanılan ürünlere, tıpta birlikte görülen tanılara ve yazılımda birlikte değişen dosyalara da uygulanır.

Yöntemin iki zorluğu vardır. Birincisi hesapsaldır: $n$ ürünlü bir mağazada $2^n - 1$ farklı ürün kümesi vardır ve hepsini saymak imkânsızdır. Apriori ve FP-growth algoritmaları bu aramayı akıllıca budar. İkincisi yorumsaldır: binlerce kural çıkar ve çoğu ya zaten çok satılan bir ürünü öngördüğü için yanıltıcıdır ya da rastlantı eseridir. Bu yüzden ölçütlerin ne anlama geldiğini ve hangi durumda yanıldığını bilmek, algoritmayı bilmek kadar önemlidir.

**Kısaca:** birliktelik kuralları, işlemlerde birlikte görülen öğeleri "X ise Y" biçiminde özetler; asıl iş hem aramayı verimli yapmak hem de çıkan kuralların gerçekten ilginç olup olmadığını doğru ölçmektir.

## Temel kavramlar

Bir **işlem (transaction)**, tek bir alışverişte birlikte alınan öğelerin kümesidir. Bir **öğe kümesi (itemset)** ise öğelerden oluşan herhangi bir kümedir; $k$ öğe içeriyorsa **$k$-öğe kümesi** denir. Bir öğe kümesinin **destek sayısı** $\sigma(X)$, $X$'in bütün öğelerini içeren işlem sayısıdır. Destek sayısı belirli bir eşiğin üstünde olan kümelere **sık öğe kümesi (frequent itemset)** denir.

Bir **birliktelik kuralı** $X \to Y$ biçimindedir; $X$ ve $Y$ ortak öğesi olmayan iki öğe kümesidir. $X$'e **öncül (antecedent)**, $Y$'ye **ardıl (consequent)** denir. Kural "X'i içeren işlemler Y'yi de içerme eğilimindedir" der. Bir nedensellik iddiası değildir; yalnızca birlikte görülmeyi özetler.

Bütün ölçütler olasılık diliyle yazılabilir. $N$ toplam işlem sayısı olmak üzere $P(X) = \sigma(X)/N$, rastgele seçilen bir işlemin $X$'in bütün öğelerini içerme olasılığıdır. Bu bakış açısı ölçütlerin anlamını ve birbirleriyle ilişkisini açıklar.

**Kısaca:** işlem bir sepet, öğe kümesi ürünlerden oluşan bir küme, destek de o kümeyi içeren sepetlerin oranıdır; kural $X \to Y$, X'i içeren sepetlerin Y'yi de içerme eğilimini özetler.

## Ölçütler ve ne anlama geldikleri

### Destek, güven ve lift

$$\text{support}(X \to Y) = P(X \cup Y) = \frac{\sigma(X \cup Y)}{N}, \qquad \text{confidence}(X \to Y) = P(Y \mid X) = \frac{\sigma(X \cup Y)}{\sigma(X)}$$

$$\text{lift}(X \to Y) = \frac{P(Y \mid X)}{P(Y)} = \frac{P(X \cup Y)}{P(X)\,P(Y)}$$

**Terimler:**
- $\sigma(X \cup Y)$: hem $X$'in hem $Y$'nin bütün öğelerini içeren işlem sayısı. Burada $X \cup Y$ "öğelerin birleşimi" anlamındadır; olasılık dilinde "X ve Y birlikte" olayına karşılık gelir.
- $N$: toplam işlem sayısı.
- **Destek (support):** kuralın veride ne kadar yaygın olduğu; düşükse kural az sayıda işleme dayanır.
- **Güven (confidence):** X alındığında Y'nin de alınma koşullu olasılığı; kuralın "isabet oranı".
- **Lift:** güvenin, Y'nin genel alınma olasılığına oranı.

Lift'in anlamı ikinci yazılışından görülür: paydaki $P(X \cup Y)$ gözlenen birlikte görülme olasılığıdır, paydadaki $P(X)P(Y)$ ise X ile Y **bağımsız olsaydı** beklenecek olasılıktır. Lift 1 ise ürünler bağımsızdır; 1'den büyükse beklenenden sık, 1'den küçükse beklenenden seyrek birlikte alınırlar. Lift 1'in altındaysa iki ürün birbirinin yerine geçiyor (ikame) olabilir. Lift simetriktir: $\text{lift}(X \to Y) = \text{lift}(Y \to X)$. Bu yüzden lift bir yön bildirmez; yön bilgisini güven taşır.

Güvenin tek başına yanıltıcı olmasının nedeni şudur: Y zaten çok yaygınsa, X ile hiçbir ilişkisi olmasa bile $P(Y \mid X)$ yüksek çıkar. Ekmeğin sepetlerin %80'inde olduğu bir markette "herhangi bir şey → ekmek" kuralının güveni %80 civarında olur. Lift bu tabanı bölerek ortadan kaldırır.

### Leverage, conviction ve null-invariant ölçütler

**Leverage** (Piatetsky-Shapiro ölçütü), birlikte görülme olasılığı ile bağımsızlık altında beklenen olasılık arasındaki **farktır**: $\text{leverage} = P(X \cup Y) - P(X)P(Y)$. Lift bir oran, leverage bir farktır. Leverage sıfırsa öğeler bağımsızdır. Lift çok nadir öğelerde aşırı büyük çıkabilirken leverage nadir öğelerde küçük kalır, bu yüzden hem güçlü hem yaygın birliktelikleri öne çıkarır.

**Conviction** kuralın yönünü de hesaba katar ve şu soruya cevap verir: X ile Y bağımsız olsaydı kural ne sıklıkla yanılırdı, gerçekte ne sıklıkla yanılıyor?

$$\text{conviction}(X \to Y) = \frac{P(X)\,P(\neg Y)}{P(X \cup \neg Y)} = \frac{1 - \text{support}(Y)}{1 - \text{confidence}(X \to Y)}$$

**Terimler:**
- $P(X \cup \neg Y)$: X'in olduğu ama Y'nin olmadığı işlemlerin oranı; kuralın yanıldığı durumlar.
- $P(X)P(\neg Y)$: bağımsızlık altında beklenen yanılma oranı.
- Değer 1 ise bağımsızlık; büyükse kural beklenenden az yanılıyor; güven 1 olduğunda payda sıfırdır ve conviction sonsuzdur.

İkinci yazılış birincinin paydasını $P(X)$'e bölmekle elde edilir: $P(X \cup \neg Y)/P(X) = 1 - P(Y \mid X)$.

Lift, leverage ve conviction'ın ortak bir zayıflığı vardır: X'i de Y'yi de içermeyen **boş işlemlerin (null transactions)** sayısına bağlıdırlar. Bu sayı veri kümesinin nasıl tanımlandığına göre keyfi olarak değişir: aynı mağazanın verisine bütün şubelerin bütün kasa kayıtlarını eklemek, iki ürün arasındaki ilişkiyi değiştirmediği hâlde lift'i büyütür. Tan, Kumar ve Srivastava (2004) ile Han ve arkadaşlarının ders kitabı bu yüzden **null-invariant** ölçütleri önerir. Bunlar yalnızca X'i ya da Y'yi içeren işlemlere bakar:

| Ölçüt | Formül | Anlamı |
|---|---|---|
| All-confidence | $\dfrac{P(Z)}{\max_{z \in Z} P(z)}$ | Kümeden türetilebilecek en zayıf kuralın güveni |
| Kulczynski | $\tfrac{1}{2}\big(P(Y \mid X) + P(X \mid Y)\big)$ | İki yönlü güvenin ortalaması |
| Kosinüs | $\dfrac{P(X \cup Y)}{\sqrt{P(X)P(Y)}}$ | İki öğenin geçtiği işlem kümelerinin benzerliği |
| Jaccard | $\dfrac{P(X \cup Y)}{P(X) + P(Y) - P(X \cup Y)}$ | Ortak işlemlerin, öğelerden en az birini içeren işlemlere oranı |

Bir dizi platformunda 200 aktif kullanıcıdan 150'si A dizisini, 120'si B dizisini, 100'ü ikisini de izlemiş olsun. Bu 200 kullanıcıyla lift 1,11'dir. Veri kümesine iki diziden hiçbirini izlememiş 1000 kullanıcı eklenince lift 6,67'ye, 100 000 kullanıcı eklenince 556,67'ye çıkar. Oysa iki dizinin izleyicileri arasındaki ilişki hiç değişmemiştir. Kulczynski bütün durumlarda 0,75, kosinüs 0,745'te kalır.

### Çözümlü örnek

Ders notlarındaki beş sepeti kullanalım:

| No | Sepet |
|---|---|
| 1 | Ekmek, süt |
| 2 | Ekmek, çay, kahve, yumurta |
| 3 | Süt, çay, kahve, kola |
| 4 | Ekmek, süt, çay, kahve |
| 5 | Ekmek, süt, çay, kola |

Tekli destekler ekmek, süt ve çay için 0,8, kahve için 0,6'dır. Üç kuralı karşılaştıralım:

- **{süt, çay} → kahve:** üç öğe birlikte 3. ve 4. sepette geçer, destek $2/5 = 0{,}4$. {süt, çay} üç sepette geçtiği için güven $2/3 = 0{,}67$. Lift $0{,}67 / 0{,}6 = 1{,}11$, leverage $0{,}4 - 0{,}6 \times 0{,}6 = 0{,}04$, conviction $(1 - 0{,}6)/(1 - 0{,}67) = 1{,}2$. Zayıf ama pozitif bir ilişki.
- **kahve → çay:** kahve içeren üç sepetin hepsinde çay var; güven 1, lift $1/0{,}8 = 1{,}25$, conviction sonsuz. Kural bu veride hiç yanılmıyor.
- **ekmek → süt:** güven $3/4 = 0{,}75$ ile oldukça yüksek görünür. Ama sütün genel oranı zaten 0,8'dir; lift $0{,}75/0{,}8 = 0{,}94$ çıkar ve leverage negatiftir ($-0{,}04$). Ekmek alan müşteri süt almaya ortalamadan biraz **daha az** eğilimlidir. Güvene bakarak bu kuralı önermek yanlış olurdu.

{süt, çay, kahve} kümesinin all-confidence değeri $0{,}4 / \max(0{,}8;\ 0{,}8;\ 0{,}6) = 0{,}5$'tir: bu kümeden çıkarılabilecek en zayıf kural (süt → çay, kahve) ancak %50 güvenle çalışır.

**Kısaca:** destek yaygınlığı, güven isabeti, lift ve leverage bağımsızlığa göre sapmayı, conviction yönlü sapmayı ölçer; güven yaygın ürünlerde yanıltır, lift ve leverage boş işlem sayısına bağlıdır, Kulczynski ve kosinüs gibi ölçütler buna karşı dayanıklıdır.

## Problemin büyüklüğü ve iki adımlı çözüm

$d$ farklı öğe varsa olası öğe kümesi sayısı $2^d - 1$'dir: 20 üründe bir milyondan fazla, 100 üründe $10^{30}$ mertebesinde küme vardır. Olası kural sayısı daha da büyüktür. Her öğe bir kuralda ya öncülde, ya ardılda ya da hiç yer almaz; bu $3^d$ seçenek verir. Öncülün ya da ardılın boş olduğu durumlar çıkarılınca kural sayısı şudur:

$$R = 3^d - 2^{d+1} + 1$$

**Terimler:**
- $3^d$: her öğe için üç seçenek (öncül, ardıl, kuralda yok).
- $2^{d+1}$: öncülün boş olduğu ($2^d$) ve ardılın boş olduğu ($2^d$) durumlar; ikisinin birden boş olduğu tek durum iki kez çıkarıldığı için sonda 1 eklenir.

Yalnızca 6 öğede bile $729 - 128 + 1 = 602$ kural vardır. Bu yüzden problem iki adıma ayrılır. Önce desteği eşiği geçen **sık öğe kümeleri** bulunur. Sonra her sık kümeden, kümeyi öncül ve ardıl olarak ikiye bölen kurallar üretilir ve güven eşiğini geçenler tutulur. Bir kuralın desteği yalnızca $X \cup Y$ kümesine bağlı olduğu için, aynı kümeden türeyen bütün kuralların desteği aynıdır. Asıl hesap yükü birinci adımdadır.

**Kısaca:** öğe kümesi sayısı $2^d - 1$, kural sayısı $3^d - 2^{d+1} + 1$ ile büyür; bu yüzden önce sık kümeler bulunur, kurallar yalnızca bu kümelerden türetilir.

## Apriori algoritması

### Apriori ilkesi

**Apriori ilkesi**, bir öğe kümesi sık değilse onu içeren hiçbir büyük kümenin sık olamayacağını söyler. Kanıtı tek satırdır: $X \subseteq Y$ ise Y'nin bütün öğelerini içeren her işlem X'in öğelerini de içerir, dolayısıyla $\sigma(Y) \le \sigma(X)$. Desteğin bu özelliğine **anti-monotonluk** denir: küme büyüdükçe destek artamaz. Yani {ekmek, kahve} sık değilse {ekmek, kahve, süt} ve {ekmek, kahve, çay} kümelerinin desteğini saymaya hiç gerek yoktur.

### Adımlar

Agrawal ve Srikant'ın (1994) algoritması kümeleri boyutlarına göre düzey düzey arar:

1. **Tekli kümeler:** veri bir kez taranır, her öğenin desteği sayılır ve eşiği geçenler $F_1$ kümesini oluşturur.
2. **Aday üretme:** $F_{k-1}$'deki kümeler sıralı tutulur ve ilk $k-2$ öğesi aynı olan iki küme birleştirilerek $k$ öğeli adaylar üretilir. Örneğin {çay, ekmek} ile {çay, süt} birleşir ve {çay, ekmek, süt} adayı çıkar.
3. **Budama:** her adayın $k-1$ öğeli alt kümelerinin hepsi $F_{k-1}$'de mi diye bakılır; biri bile eksikse aday Apriori ilkesine göre sık olamaz ve sayılmadan atılır.
4. **Sayma:** veri bir kez daha taranır ve kalan adayların desteği sayılır; eşiği geçenler $F_k$'yı oluşturur.
5. Yeni sık küme kalmayana kadar 2–4 tekrarlanır.

Algoritma en uzun sık kümenin boyutundan bir fazla kez veriyi tarar. Adayların desteğini hızlı saymak için hash ağaçları ya da öğe başına işlem listeleri kullanılır.

### Notlardaki örneğin izlenmesi

Minimum destek %60, yani beş sepetin en az üçüdür.

1. **Tekliler:** ekmek 4, süt 4, çay 4, kahve 3 sepette geçer ve sık sayılır. Kola (2) ve yumurta (1) elenir.
2. **İkililer:** dört sık öğeden 6 aday üretilir. Sayımda ekmek-süt, ekmek-çay, süt-çay ve çay-kahve 3'er sepette geçer ve sık sayılır. Ekmek-kahve (2) ve süt-kahve (2) elenir.
3. **Üçlüler:** sık ikililerin birleşiminden üç aday çıkar: {ekmek, süt, çay}, {ekmek, çay, kahve} ve {süt, çay, kahve}. Son ikisi budanır, çünkü alt kümeleri {ekmek, kahve} ve {süt, kahve} sık değildir; bu iki adayın desteği hiç sayılmaz. {ekmek, süt, çay} sayılır, yalnızca 4. ve 5. sepette geçer (2) ve elenir. Yeni sık küme kalmadığı için algoritma durur.

Altı öğenin $2^6 - 1 = 63$ olası kümesinden yalnızca 13'ünün (6 tekli, 6 ikili, 1 üçlü) desteği sayılmıştır; büyük veride bu oran çok daha çarpıcıdır.

### Kural üretme ve güvenin budanması

Her sık küme $Z$ için öncül $X \subset Z$ ve ardıl $Y = Z \setminus X$ olan kurallar denenir. Burada da bir budama kuralı vardır: aynı kümeden türeyen kurallarda, öncülden ardıla öğe taşındıkça güven azalır ya da aynı kalır. Nedeni güvenin formülünden görülür: pay $\sigma(Z)$ hep aynıdır, payda $\sigma(X)$ ise X küçüldükçe ancak büyüyebilir. Örneğin $\text{conf}(\{a, b, c\} \to d) \ge \text{conf}(\{a, b\} \to \{c, d\}) \ge \text{conf}(a \to \{b, c, d\})$. Bir kural güven eşiğini geçemiyorsa, ardılı onun ardılını kapsayan kuralların hiçbiri geçemez ve hesaplanmadan atılır.

**Kısaca:** Apriori, desteğin küme büyüdükçe azalmasından yararlanarak sık olmayan kümelerin üst kümelerini hiç saymaz; aynı fikir güven için de geçerlidir ve kural üretimini budar.

## FP-growth: aday üretmeden sık kümeler

Apriori'nin iki maliyeti vardır: her düzeyde veriyi yeniden tarar ve çok sayıda aday üretir. Han, Pei ve Yin (2000) tarafından önerilen **FP-growth**, veriyi bir kez **FP-tree (frequent pattern tree)** adlı sıkıştırılmış bir ağaca dönüştüren ve sık kümeleri aday üretmeden, bu ağacın parçaları üzerinde özyinelemeli olarak bulan bir algoritmadır.

### FP-tree'nin kurulması

1. Veri bir kez taranır ve öğelerin desteği sayılır. Sık olmayan öğeler atılır, kalanlar desteğe göre azalan sırada dizilir.
2. Veri ikinci kez taranır. Her işlemin sık öğeleri bu sıraya göre dizilir ve kökten başlayan bir yol olarak ağaca eklenir. Ortak öneki olan işlemler aynı yolu paylaşır ve yol üzerindeki düğümlerin sayaçları artırılır.
3. Bir **başlık tablosu (header table)** her öğe için ağaçtaki bütün düğümlerine bağlantılar tutar.

Beş sepette sık öğeleri ekmek, süt, çay, kahve sırasıyla dizelim. Sepetler şu yollara dönüşür: (ekmek, süt), (ekmek, çay, kahve), (süt, çay, kahve), (ekmek, süt, çay, kahve) ve (ekmek, süt, çay). Ağaçta kökten "ekmek:4" düğümü çıkar. Onun altında "süt:3 → çay:2 → kahve:1" ve "çay:1 → kahve:1" dalları vardır. Kökten ayrıca "süt:1 → çay:1 → kahve:1" dalı çıkar. Beş sepet, ortak önekleri paylaşan dokuz düğümle temsil edilir. Yaygın öğeler köke yakın olduğu için paylaşım en fazla olur.

### Ağaçtan sık kümelerin çıkarılması

Madencilik en seyrek öğeden başlar. Bir öğenin **koşullu örüntü tabanı (conditional pattern base)**, ağaçta o öğeye giden yolların önekleri ve o öğenin bu yollardaki sayaçlarıdır. Kahve için üç önek vardır: {ekmek, süt, çay}:1, {ekmek, çay}:1 ve {süt, çay}:1. Bu önekler içinde çay 3, ekmek 2, süt 2 kez geçer. Eşik 3 olduğu için yalnızca çay kalır ve {çay, kahve} sık kümesi (destek 3) bulunur.

Çay için önekler {ekmek, süt}:2, {ekmek}:1 ve {süt}:1'dir. Ekmek 3, süt 3 kez geçer; {ekmek, çay} ve {süt, çay} sıktır. Bu öneklerden kurulan **koşullu FP-tree** üzerinde aynı işlem tekrarlanır: {ekmek, süt} birlikte yalnızca 2 kez geçtiği için {ekmek, süt, çay} sık değildir. Süt için önek {ekmek}:3 olduğundan {ekmek, süt} bulunur. Sonuç, Apriori'nin bulduğu sekiz sık kümeyle aynıdır.

### Neden daha hızlıdır?

FP-growth veriyi yalnızca iki kez tarar ve aday üretmez: her adımda yalnızca veride gerçekten birlikte geçen öğe kombinasyonlarına bakar. Ağaç, ortak önekleri paylaştığı için çoğu zaman veriden çok daha küçüktür. Buna karşın veri çok seyrek ve işlemler birbirine benzemiyorsa ağaç neredeyse veri kadar büyür ve bellek sorunu çıkabilir; özyinelemeli koşullu ağaçlar da bellek kullanır.

Üçüncü bir yaklaşım olan **Eclat**, veriyi dikey biçimde tutar: her öğe için onu içeren işlem numaralarının listesi (tidset). Bir kümenin desteği, öğelerinin listelerinin kesişiminin büyüklüğüdür. Örnekte süt {1, 3, 4, 5}, çay {2, 3, 4, 5} sepetlerinde geçer; kesişim {3, 4, 5} olduğu için {süt, çay} kümesinin desteği 3'tür. Eclat derinlik öncelikli arar ve veriyi yeniden taramaz.

### Kapalı ve maksimal sık kümeler

Sık küme sayısı da çok büyüyebilir, çünkü sık bir kümenin bütün alt kümeleri de sıktır. Bunu özetlemek için iki kavram kullanılır. **Maksimal sık küme**, hiçbir üst kümesi sık olmayan sık kümedir. **Kapalı küme** ise hiçbir üst kümesi aynı desteğe sahip olmayan kümedir. Maksimal kümeler hangi kümelerin sık olduğunu kayıpsız özetler ama desteklerini kaybeder. Kapalı sık kümeler ise bütün sık kümelerin desteğini kayıpsız saklar. Beş sepet örneğinde dört maksimal küme vardır: {ekmek, süt}, {ekmek, çay}, {süt, çay} ve {çay, kahve}. {kahve} kapalı değildir, çünkü üst kümesi {çay, kahve} de aynı desteğe (3) sahiptir; kahve alan herkes çay da almıştır.

**Kısaca:** FP-growth veriyi ortak önekleri paylaşan bir ağaca sıkıştırır ve sık kümeleri koşullu örüntü tabanlarından aday üretmeden bulur; Eclat aynı işi işlem listelerini keserek yapar; kapalı ve maksimal kümeler sonucu özetler.

## İstatistiksel bakış: kural mı, rastlantı mı?

Her kural aslında iki ürünün bağımsız olup olmadığına dair bir hipotez testidir. X ve Y için dört hücreli bir çapraz tablo kurulur (ikisi birden, yalnızca X, yalnızca Y, hiçbiri) ve [ki-kare testi](#ki-kare) ya da Fisher'in kesin testi uygulanır. Lift 1'den büyük ama destek küçükse bu fark rastlantıdan kaynaklanabilir.

Sorun, binlerce kuralın aynı anda test edilmesidir. Yüzlerce ürünlü bir veride hiçbir gerçek ilişki olmasa bile yüzlerce kural, rastlantıyla lift > 1,5 ve p < 0,05 sonucunu verir. Bu bir [çoklu karşılaştırma](#coklu-test) sorunudur. Webb (2007), kuralları ya Bonferroni gibi düzeltmelerle test etmeyi ya da verinin bir kısmında bulup ayrılmış bir **tutma (holdout)** kümesinde doğrulamayı önerir. Aşağıdaki Python deneyinde tamamen bağımsız ürünlerden oluşan bir veride 368 kural lift ≥ 1,5 verir; Bonferroni düzeltmesinden sonra hiçbiri anlamlı kalmaz.

İki uyarı daha vardır. Birincisi **Simpson paradoksudur**: iki ürün bütün veride birlikte alınıyor görünürken her müşteri segmentinde bağımsız olabilir; ortak bir neden (örneğin hafta sonu alışverişi ya da aile büyüklüğü) ikisini birden artırır. İkincisi **nedensellik** yoktur: "makarna → salça" kuralı makarnanın salça satışını artırdığını göstermez. Bir kampanyanın etkisi ancak [deneyle](#ab-testi) ölçülebilir.

**Kısaca:** her kural bir bağımsızlık testidir; çok sayıda kural aynı anda arandığı için çoklu karşılaştırma düzeltmesi ya da tutma kümesinde doğrulama gerekir, ve kurallar nedensellik göstermez.

## Pazar sepeti analizi uygulamada

Bir perakendecinin kuralları kullanma biçimleri şunlardır: birlikte alınan ürünleri çapraz satış önerisi olarak sunmak, rafta ya da web sitesinde yan yana koymak, paket kampanyalar tasarlamak ve lift'i 1'in altında kalan ikame ürünleri aynı kampanyada indirime sokmamak. Bankacılıkta aynı yaklaşım hangi ürünlerin birlikte kullanıldığını (örneğin vadesiz hesap ve kredi kartı) gösterir; öneri sistemlerinde ise basit ve açıklanabilir bir "bunu alanlar şunu da aldı" modeli verir.

Kuralları okurken şunlara dikkat edilmelidir:

- **Ardıl çok yaygınsa güven yanıltır.** Lift'e ya da leverage'a bak.
- **Destek çok düşükse lift patlar.** Birkaç işleme dayanan kurallar istatistiksel olarak güvenilmezdir; minimum destek ve anlamlılık testi kullan.
- **Gereksiz kurallar listeyi kalabalıklaştırır.** Aşağıdaki deneyde çıkan {kola, kuruyemiş} → {cips, u00} gibi kurallar, daha genel bir kurala ilgisiz ve çok satılan bir öğenin eklenmesiyle oluşur; aynı lift'i veren daha kısa bir kural varsa uzun olanı at.
- **Ürün hiyerarşisini kullan.** Tek tek ürünlerde destek düşük kalıyorsa kuralları kategori düzeyinde (süt ürünleri, atıştırmalık) ara; buna çok düzeyli birliktelik kuralları denir.
- **Zaman sırası önemliyse** sıralı örüntü madenciliği (sequential pattern mining, örneğin GSP ve PrefixSpan) kullan: "telefon aldıktan sonra kılıf alır" bir sepet kuralı değil, bir sıra kuralıdır.

**Kısaca:** kurallar çapraz satış, yerleşim ve paket tasarımında kullanılır; ama yaygın ardıllar, düşük destek, gereksiz uzun kurallar ve nedensellik yanılgısı her zaman kontrol edilmelidir.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Kuralın desteği | Çoğu kaynak $P(X \cup Y)$ kullanır; bazı eski metinler ve araçlar kuralın desteği olarak öncülün desteğini, $P(X)$'i verir (notlardaki "coverage") | Bir aracın çıktısında `support` sütununun hangi tanımı kullandığına bak |
| $X \cup Y$ gösterimi | Veri madenciliği kitapları "öğelerin birleşimi" der; olasılıkta bu "X ve Y birlikte" olayıdır ve kesişim ($X \cap Y$) ile yazılır | Gösterimi bağlamına göre oku; anlam her ikisinde de "ikisini birden içeren işlemler"dir |
| Lift'in adı | Bazı kaynaklar "interest" ya da "observed/expected ratio" der | Formüle bak: $P(X,Y)/(P(X)P(Y))$ |
| Conviction'ın yorumu | Brin ve arkadaşları (1997) "beklenen hata / gözlenen hata" diye tanımlar; bazı anlatımlar onu güvenin bir dönüşümü olarak verir | İkisi aynı formüle çıkar; 1 bağımsızlık, sonsuz kesin kural demektir |
| All-confidence'ın tanımı | Han ve arkadaşları kümenin desteğini en büyük tekli desteğe böler; bazı kaynaklar iki öğeli durum için $\min(P(Y \mid X), P(X \mid Y))$ biçiminde yazar | İki öğede ikisi aynı sonucu verir |
| Minimum destek | Bazı araçlar oran (0,6), bazıları sayı (3) ister; Apriori'nin özgün makalesi oran kullanır | Parametrenin birimini kontrol et |

**Kısaca:** desteğin hangi kümeye göre hesaplandığı, ölçütlerin adları ve minimum desteğin birimi kaynaktan kaynağa değişir; formüle bakmak karışıklığı önler.

## Simülasyon: sık kümelerden kurallara

Simülasyonda 12 ürünlük bir reyondan rastgele sepetler üretiliyor ve içine üç gerçek birliktelik yerleştirilmiş: kahvaltı alışverişinde peynir, zeytin ve ekmek; makarna ile salça; cips ile kola. Grafik Apriori'nin her düzeyde ürettiği, budadığı ve sık bulduğu küme sayılarını, tablo ise seçilen ölçüte göre ilk sekiz kuralı gösteriyor.

<!-- sim -->

Denemeye değer birkaç şey:

- **Varsayılan ayar (1000 sepet, destek %5, güven %50):** 4095 olası kümeden yalnızca 115'inin desteği sayılır ve 49 sık küme bulunur. Üçlüler düzeyinde 79 aday üretilir ama 44'ü alt kümelerinden biri sık olmadığı için sayılmadan budanır. Lift'e göre sıralanınca en üstte salça ile makarna (lift yaklaşık 5,7) çıkar.
- **Güvene göre sırala ve minimum güveni %10'a indir:** 124 kural çıkar ve bunların 27'sinin lift'i 1'in altındadır. Bu kurallar güven tablosunda üst sıralara yerleşebilir, oysa sol taraf sağ tarafın alınma olasılığını azaltmaktadır.
- **Minimum desteği %2'ye indir:** sayılan aday 115'ten 231'e, sık küme 49'dan 120'ye çıkar ve dört öğeli düzeyde 110 aday üretilir. Destek eşiği hem hesap yükünü hem de rastlantısal kuralların sayısını belirler.
- **Minimum desteği %15'e çıkar:** yalnızca 14 sık küme kalır; çok satılan kahvaltı üçlüsü dışındaki birliktelikler kaybolur. Eşik çok yüksekse nadir ama değerli birliktelikler (makarna ile salça) görünmez olur.
- **10 000 boş sepet ekle:** güven ve Kulczynski değerleri hiç değişmez, salça ile makarnanın lift'i ise yaklaşık 5,7'den 62,8'e çıkar. Lift'in boş işlemlere bağlı olduğu burada doğrudan görülür.
- **Sepet sayısını 200'e indir:** gerçek birliktelikler hâlâ üstte çıkar ama aynı tohumla ikinci denemede bambaşka kurallar da listeye girer; az veride kurallar kararsızdır.

**Kısaca:** budama sayılan aday sayısını olası kümelerin küçük bir kesrine indirir; destek eşiği hem hesap yükünü hem kural kalitesini belirler; lift boş işlemlerle şişer, Kulczynski etkilenmez.

## Python ile

Beş deney yaptık: notlardaki beş sepette sık kümeler ve kuralların bütün ölçütleri, 20 000 sepetlik sentetik bir markette Apriori'nin her düzeyde saydığı aday sayısı ile FP-growth'un aynı sonucu bulduğunun kontrolü, desteğe ve lift'e göre ilk kuralların karşılaştırılması, hiçbir gerçek ilişkinin olmadığı veride "ilginç" görünen kuralların anlamlılık testi ve boş işlem sayısının lift ile Kulczynski'ye etkisi. Kod `mlxtend` paketini kullanır.

```python
import numpy as np, pandas as pd, warnings, time
from itertools import combinations
from mlxtend.preprocessing import TransactionEncoder
from mlxtend.frequent_patterns import apriori, fpgrowth, association_rules
from scipy.stats import fisher_exact
warnings.filterwarnings("ignore")
pd.set_option("display.width", 200)

def tablo(sepetler):
    te = TransactionEncoder()
    return pd.DataFrame(te.fit(sepetler).transform(sepetler), columns=te.columns_)

# 1) Ders notlarındaki 5 sepet, minimum destek %60
sepetler = [["ekmek", "süt"], ["ekmek", "çay", "kahve", "yumurta"],
            ["süt", "çay", "kahve", "kola"], ["ekmek", "süt", "çay", "kahve"],
            ["ekmek", "süt", "çay", "kola"]]
D = tablo(sepetler)
sik = apriori(D, min_support=0.6, use_colnames=True)
sik["küme"] = sik["itemsets"].apply(lambda s: ", ".join(sorted(s)))
print("1) Sık kümeler (destek ≥ 0,6)")
print(sik[["küme", "support"]].to_string(index=False))
k = association_rules(sik, metric="confidence", min_threshold=0.0)
k["kural"] = k["antecedents"].apply(lambda s: ", ".join(sorted(s))) + " → " + k["consequents"].apply(lambda s: ", ".join(sorted(s)))
print(k[["kural", "support", "confidence", "lift", "leverage", "conviction"]].round(3).to_string(index=False))

# 2) Sentetik market: 20 000 sepet, 40 ürün, üç gizli birliktelik
rng = np.random.default_rng(7)
urunler = [f"u{i:02d}" for i in range(40)]
pop = 0.6 / (np.arange(1, 41) ** 0.8)               # birkaç ürün çok popüler
sepetler = []
for _ in range(20000):
    s = {u for u, p in zip(urunler, pop) if rng.random() < p}
    if rng.random() < 0.10: s |= {"makarna", "salça"}      # birlikte alınan çift
    elif rng.random() < 0.05: s |= {"makarna"}
    if rng.random() < 0.06: s |= {"cips", "kola", "kuruyemiş"}  # parti üçlüsü
    if rng.random() < 0.08: s |= {"kola"}
    if rng.random() < 0.03: s |= {"bebek bezi", "ıslak mendil"}
    sepetler.append(sorted(s) or ["u00"])
D = tablo(sepetler)

# Apriori'nin her düzeyde ürettiği aday ve sık küme sayıları (kendi uygulamamız)
X = D.values; ad = np.array(D.columns); minsup = 0.03 * len(D)
F = [frozenset([i]) for i in range(X.shape[1]) if X[:, i].sum() >= minsup]
satir = [[1, X.shape[1], len(F)]]
k_ = 2
while F:
    Fset = set(F)
    aday = {a | b for a in F for b in F if len(a | b) == k_}
    budanmis = [c for c in aday if all(frozenset(s) in Fset for s in combinations(c, k_ - 1))]
    F = [c for c in budanmis if X[:, list(c)].all(axis=1).sum() >= minsup]
    satir.append([k_, len(budanmis), len(F)]); k_ += 1
print("\n2) Apriori düzeyleri (destek ≥ 0,03, 20 000 sepet)")
print(pd.DataFrame(satir, columns=["küme boyu k", "sayılan aday", "sık küme"]).to_string(index=False))

t0 = time.perf_counter(); a1 = apriori(D, min_support=0.03, use_colnames=True); t1 = time.perf_counter()
a2 = fpgrowth(D, min_support=0.03, use_colnames=True); t2 = time.perf_counter()
print("Apriori ve FP-growth aynı kümeleri buldu:", set(a1["itemsets"]) == set(a2["itemsets"]), "| küme sayısı:", len(a1))

# 3) Güvene göre ve lift'e göre ilk kurallar
k = association_rules(a2, metric="confidence", min_threshold=0.3)
k["kural"] = k["antecedents"].apply(lambda s: ", ".join(sorted(s))) + " → " + k["consequents"].apply(lambda s: ", ".join(sorted(s)))
k["kulczynski"] = k["kulczynski"] if "kulczynski" in k else 0.5 * (k["support"] / k["antecedent support"] + k["support"] / k["consequent support"])
sut = ["kural", "support", "confidence", "lift", "kulczynski"]
print("\n3a) Desteğe göre ilk 5 kural")
print(k.sort_values("support", ascending=False)[sut].head(5).round(3).to_string(index=False))
yuksek = k[k["confidence"] >= 0.5]
print("güveni ≥ 0,5 olan kural:", len(yuksek), "| bunlardan lift'i 0,9–1,1 arasında olan:", int(yuksek["lift"].between(0.9, 1.1).sum()))
print("3b) Lift'e göre ilk 5 kural")
print(k.sort_values("lift", ascending=False)[sut].head(5).round(3).to_string(index=False))

# 4) Hiçbir ilişkinin olmadığı veride "ilginç" kurallar
rng = np.random.default_rng(1)
R = pd.DataFrame(rng.random((2000, 60)) < 0.05, columns=[f"p{i}" for i in range(60)])
ikili = apriori(R, min_support=0.004, use_colnames=True, max_len=2)
kr = association_rules(ikili, metric="lift", min_threshold=1.5)
kr = kr[kr["antecedents"].apply(len) == 1]
def p_degeri(r):
    a, b = list(r["antecedents"])[0], list(r["consequents"])[0]
    t = pd.crosstab(R[a], R[b]).values
    return fisher_exact(t, alternative="greater")[1]
kr["p"] = kr.apply(p_degeri, axis=1)
testler = 60 * 59
print("\n4) Bağımsız 60 ürün, 2000 sepet")
print("lift ≥ 1,5 olan kural:", len(kr), "| en büyük lift:", round(kr["lift"].max(), 2),
      "| p < 0,05:", int((kr["p"] < 0.05).sum()), "| Bonferroni (p < 0,05/%d):" % testler, int((kr["p"] < 0.05 / testler).sum()))

# 5) Boş işlemler: lift değişir, Kulczynski değişmez
satir = []
for bos in [0, 1000, 10000, 100000]:
    n = 200 + bos; a, b, ab = 150, 120, 100
    lift = (ab / n) / ((a / n) * (b / n)); kulc = 0.5 * (ab / a + ab / b)
    satir.append([bos, round(lift, 2), round(kulc, 3), round(ab / np.sqrt(a * b), 3)])
print("\n5) Boş işlem sayısı ve ölçütler (A:150, B:120, ikisi:100)")
print(pd.DataFrame(satir, columns=["boş işlem", "lift", "Kulczynski", "kosinüs"]).to_string(index=False))
```

Çıktı:

```
1) Sık kümeler (destek ≥ 0,6)
      küme  support
     ekmek      0.8
     kahve      0.6
       süt      0.8
       çay      0.8
ekmek, süt      0.6
ekmek, çay      0.6
kahve, çay      0.6
  süt, çay      0.6
      kural  support  confidence  lift  leverage  conviction
ekmek → süt      0.6        0.75 0.937     -0.04         0.8
süt → ekmek      0.6        0.75 0.937     -0.04         0.8
ekmek → çay      0.6        0.75 0.937     -0.04         0.8
çay → ekmek      0.6        0.75 0.937     -0.04         0.8
çay → kahve      0.6        0.75 1.250      0.12         1.6
kahve → çay      0.6        1.00 1.250      0.12         inf
  süt → çay      0.6        0.75 0.937     -0.04         0.8
  çay → süt      0.6        0.75 0.937     -0.04         0.8

2) Apriori düzeyleri (destek ≥ 0,03, 20 000 sepet)
 küme boyu k  sayılan aday  sık küme
           1            47        47
           2          1081        50
           3            33        11
           4             1         1
           5             0         0
Apriori ve FP-growth aynı kümeleri buldu: True | küme sayısı: 109

3a) Desteğe göre ilk 5 kural
    kural  support  confidence  lift  kulczynski
u01 → u00    0.206       0.600 0.967       0.466
u00 → u01    0.206       0.331 0.967       0.466
u02 → u00    0.151       0.612 0.987       0.428
u03 → u00    0.121       0.609 0.982       0.402
u04 → u00    0.101       0.598 0.963       0.380
güveni ≥ 0,5 olan kural: 72 | bunlardan lift'i 0,9–1,1 arasında olan: 36
3b) Lift'e göre ilk 5 kural
                      kural  support  confidence   lift  kulczynski
  bebek bezi → ıslak mendil    0.030         1.0 33.003         1.0
  ıslak mendil → bebek bezi    0.030         1.0 33.003         1.0
kola, kuruyemiş → cips, u00    0.034         0.6 17.715         0.8
cips, kola → kuruyemiş, u00    0.034         0.6 17.715         0.8
     kola, kuruyemiş → cips    0.056         1.0 17.715         1.0

4) Bağımsız 60 ürün, 2000 sepet
lift ≥ 1,5 olan kural: 368 | en büyük lift: 3.07 | p < 0,05: 116 | Bonferroni (p < 0,05/3540): 0

5) Boş işlem sayısı ve ölçütler (A:150, B:120, ikisi:100)
 boş işlem   lift  Kulczynski  kosinüs
         0   1.11        0.75    0.745
      1000   6.67        0.75    0.745
     10000  56.67        0.75    0.745
    100000 556.67        0.75    0.745
```

Sonuçlardan çıkanlar:

- **Notlardaki örnek:** sık kümeler ve kurallar elle bulduklarımızla aynıdır. Sekiz kuraldan altısının güveni 0,75 olduğu hâlde lift'i 0,94'tür; yalnızca çay ile kahve arasındaki kurallar (lift 1,25) gerçekten pozitif bir ilişki gösterir. Kahve → çay kuralının conviction değeri sonsuzdur, çünkü bu veride hiç yanılmaz.
- **Apriori düzeyleri:** 47 ürünün $2^{47}$ civarındaki olası kümesi yerine toplam 1162 adayın desteği sayıldı ve 109 sık küme bulundu. İkililer düzeyinde 1081 aday sayıldı ama yalnızca 50'si sıktı; üçlüler düzeyinde budama sayesinde yalnızca 33 aday sayıldı. FP-growth aynı 109 kümeyi aday üretmeden buldu.
- **Desteğe göre ve lift'e göre sıralama:** desteği en yüksek kurallar en popüler ürünleri (u00, u01) birbirine bağlar ve lift'leri 1'e yakındır (0,96–0,99); bunlar ilişki değil, yalnızca popülerlik gösterir. Güveni 0,5'in üzerindeki 72 kuralın 36'sının lift'i 0,9 ile 1,1 arasındadır. Lift'e göre sıralayınca ilk beş kural veriye gömülen iki birlikteliğe aittir: bebek bezi ile ıslak mendil (lift 33) ve cips, kola, kuruyemiş üçlüsü (lift 17,7). Üçüncü gerçek birliktelik olan makarna ile salça da lift 6,9 ile listenin üst kısmındadır. Aynı lift'i tekrarlayan uzun kurallar ({kola, kuruyemiş} → {cips, u00} gibi) gereksiz kural örnekleridir.
- **Rastlantısal kurallar:** birbirinden tamamen bağımsız 60 üründe 368 kural lift ≥ 1,5 verdi, en büyük lift 3,07 oldu ve 116 kural tek başına p < 0,05 düzeyinde anlamlı göründü. 3540 karşılaştırma için Bonferroni düzeltmesi uygulanınca hiçbiri anlamlı kalmadı.
- **Boş işlemler:** iki dizinin izleyicileri arasındaki ilişki aynı kaldığı hâlde lift 1,11'den 556,67'ye çıktı; Kulczynski 0,75'te, kosinüs 0,745'te sabit kaldı.

**Kısaca:** budama aday sayısını olası kümelerin çok küçük bir kesrine indirir; destek ve güven popülerliği ilişkiden ayıramaz, lift ayırır ama boş işlemlere duyarlıdır; çok sayıda kural arandığında anlamlılık düzeltmesi şarttır.

## Sık görülen sorunlar ve nasıl çözülür?

**Binlerce kural çıkıyor ve hangisinin önemli olduğu anlaşılmıyor.** Minimum desteği ve güveni yükselt, kuralları lift ya da leverage ile sırala, ardılı tek öğeyle sınırla ve gereksiz kuralları (aynı lift'i veren daha kısa bir kuralın uzantılarını) ele. Kapalı ya da maksimal sık kümelerle çalışmak da listeyi küçültür.

**Hiç kural çıkmıyor ya da yalnızca bariz kurallar çıkıyor.** Minimum destek muhtemelen çok yüksektir ve nadir ama ilginç birliktelikler eleniyordur. Desteği düşür, ürünleri kategori düzeyinde birleştir ya da farklı ürünler için farklı eşikler kullanan yöntemlere (multiple minimum support) bak.

**Algoritma çok yavaş ya da bellek yetmiyor.** Apriori yerine FP-growth ya da Eclat kullan, en uzun küme boyunu sınırla (`max_len`), çok seyrek ürünleri önceden at ve veriyi seyrek matris olarak tut. Çok büyük veride Spark'ın dağıtık FP-growth uygulaması kullanılabilir.

**Kurallar yeni veride tutmuyor.** Düşük destekli kurallar rastlantı olabilir. Kuralları verinin bir kısmında bul, ayrılmış bir dönemde doğrula, çoklu karşılaştırma düzeltmesi yap ve mevsimsel etkiler için kuralları dönem dönem yeniden hesapla.

**Güvenilir görünen bir kural yanlış öneri üretiyor.** Ardıl zaten çok satılıyorsa güven yüksek çıkar ama öneri bir şey katmaz. Lift'e ve leverage'a bak; önerinin etkisini bir [A/B testiyle](#ab-testi) ölç.

**Lift değerleri veri kümesine göre çok değişiyor.** Lift boş işlemlere duyarlıdır. Farklı kapsamdaki veri kümelerini karşılaştırırken Kulczynski, kosinüs ya da all-confidence gibi null-invariant ölçütler kullan.

**Kısaca:** eşikleri ve ölçütü amaca göre seç, gereksiz kuralları ele, büyük veride FP-growth kullan, kuralları ayrı veride doğrula ve etkiyi deneyle ölç.

## Kendini sına

<details><summary>1. 1000 sepetin 200'ünde çay, 100'ünde bisküvi, 60'ında ikisi birden var. Çay → bisküvi kuralının destek, güven ve lift değerleri nedir?</summary>

Destek $60/1000 = 0{,}06$; güven $60/200 = 0{,}3$; lift $0{,}3 / 0{,}1 = 3$. Çay alanların bisküvi alma olasılığı genel orandan üç kat yüksektir.
</details>

<details><summary>2. Aynı veride bisküvi → çay kuralının güveni ve lift'i nedir? Neden lift aynı çıkar?</summary>

Güven $60/100 = 0{,}6$, lift $0{,}6/0{,}2 = 3$. Lift $P(X \cup Y)/(P(X)P(Y))$ biçiminde yazılabildiği için X ile Y'nin yer değiştirmesinden etkilenmez; güven ise yönlüdür.
</details>

<details><summary>3. {a, b} sık değilse {a, b, c} kümesinin desteğini saymaya neden gerek yoktur?</summary>

{a, b, c} kümesini içeren her işlem {a, b} kümesini de içerir; bu yüzden $\sigma(\{a, b, c\}) \le \sigma(\{a, b\})$'dir. {a, b} eşiğin altındaysa {a, b, c} de eşiğin altındadır. Bu Apriori ilkesidir.
</details>

<details><summary>4. 5 öğeli bir veride kaç farklı birliktelik kuralı yazılabilir?</summary>

$3^5 - 2^6 + 1 = 243 - 64 + 1 = 180$.
</details>

<details><summary>5. Bir kuralın güveni 0,8, ardılın desteği 0,6'dır. Conviction kaçtır ve ne anlama gelir?</summary>

$(1 - 0{,}6)/(1 - 0{,}8) = 0{,}4/0{,}2 = 2$. Kural, X ile Y bağımsız olsaydı yanılacağından iki kat daha seyrek yanılmaktadır.
</details>

<details><summary>6. Bir web sitesinde A ve B sayfalarının ziyaretçileri arasındaki ilişkiyi iki ayrı dönemde karşılaştırıyorsun; ikinci dönemde siteye bu sayfalara hiç uğramayan çok sayıda yeni ziyaretçi gelmiş. Hangi ölçütü kullanmalısın?</summary>

Lift ve leverage, A'yı da B'yi de ziyaret etmeyen kullanıcıların sayısına bağlıdır ve iki dönemi haksız biçimde farklı gösterir. Kulczynski, kosinüs ya da all-confidence gibi null-invariant bir ölçüt kullanılmalıdır.
</details>

<details><summary>7. Sepetler (a, b), (a, c), (a, b, c) ve (b, c) olsun ve sık öğe sırası a, b, c olsun. FP-tree'de kaç düğüm oluşur ve c'nin koşullu örüntü tabanı nedir?</summary>

Yollar (a, b), (a, c), (a, b, c) ve (b, c)'dir. Ağaçta a:3 düğümü, altında b:2 → c:1 ve c:1, kökte ayrıca b:1 → c:1 vardır; kök hariç 6 düğüm. c'nin koşullu örüntü tabanı {a}:1, {a, b}:1 ve {b}:1'dir.
</details>

## Bu konu neden var?

**Kredi riski**, borç verilen paranın sözleşmede yazdığı gibi geri ödenmemesi riskidir. Bir banka, bir leasing şirketi ya da taksitli satış yapan bir mağaza kredi verdiğinde aslında bir olasılık hesabına girer: müşterilerin çoğu borcunu öder, bir kısmı ödeyemez ve ödenmeyen kısmın bir bölümü teminat ya da tahsilat yoluyla geri alınır. Kredi riski modellemesi bu belirsizliği sayılara çevirir.

Bu sayılar üç farklı soruya cevap verir. Birincisi **fiyatlamadır**: bir krediye hangi faiz uygulanmalı ki ortalama kayıplar karşılansın? İkincisi **karşılıktır** (provision): muhasebede, gelecekte beklenen kayıplar için bugünden ne kadar ayrılmalı? Üçüncüsü **sermayedir**: kötü bir yılda ortalamanın çok üstüne çıkan kayıplara dayanmak için bankanın kendi parasından ne kadar tampon tutması gerekir? İlk ikisi *beklenen kayıpla*, üçüncüsü *beklenmeyen kayıpla* ilgilidir; bu sayfanın ana fikri bu ayrımdır.

Bu sayfa kredi riski bölümünün temelini kurar. Önce kaybı üç parçaya ayıran PD, EAD ve LGD kavramlarını tanımlar, beklenen kayıp formülünü türetir ve elle bir portföyde hesaplar. Sonra kayıpların neden bazı yıllar ortalamadan çok sapabildiğini, yani korelasyonu ele alır; bunu Vasicek'in tek faktörlü modeliyle matematiğe döker ve Basel düzenlemelerindeki sermaye formülünün bu modelden nasıl çıktığını parça parça açıklar. PD'nin nasıl tahmin edildiği [PD modelleme ve scorecard](#pd-scorecard), LGD ve EAD'nin nasıl tahmin edildiği [LGD ve EAD modelleme](#lgd-ead), muhasebedeki karşılık hesabı ve modellerin doğrulanması [IFRS 9 ve model doğrulama](#ifrs9-dogrulama) sayfalarındadır.

Sayfadaki bütün örnekler kurgusaldır; isimler, oranlar ve tutarlar gerçek bir kuruma ait değildir.

**Kısaca:** kredi riski "ne kadar kaybedebiliriz?" sorusudur. Ortalama kayıp fiyata ve karşılığa, ortalamanın üstündeki kötü senaryo kaybı sermayeye yansır.

## Temel kavramlar: temerrüt, PD, EAD ve LGD

Bir kredinin kaybını üç bağımsız soruya ayırmak hem tahmini hem yorumu kolaylaştırır: borçlu ödemeyi bırakacak mı, bıraktığı anda ne kadar borcu olacak ve bu borcun ne kadarı geri alınamayacak?

### Temerrüt nedir?

**Temerrüt** (default), borçlunun yükümlülüğünü yerine getiremediğinin kabul edildiği olaydır. Tanım modelin hedef değişkenini belirlediği için her şeyden önce gelir. Basel çerçevesinde bir borçlu iki durumdan biri gerçekleştiğinde temerrütte sayılır: önemli bir borcunu 90 günden fazla geciktirmişse ya da banka, teminata başvurmadan borcun tamamen ödenmesinin olası olmadığına karar vermişse (iflas başvurusu, borcun yeniden yapılandırılması gibi "ödeyememe olasılığı" işaretleri). Avrupa'da EBA'nın 2016 tarihli rehberi bu tanımı gecikmenin "önemli" sayılacağı tutar eşikleriyle ayrıntılandırmıştır.

Tanım değişirse bütün sayılar değişir. 60 gün gecikmeyi temerrüt sayan bir tanım daha çok temerrüt yakalar, dolayısıyla PD'yi yükseltir; ama bu borçluların bir kısmı sonradan ödemeye döneceği için LGD düşer. Bu yüzden PD, LGD ve EAD her zaman aynı temerrüt tanımıyla tahmin edilmelidir.

### PD: temerrüt olasılığı

**PD** (probability of default), bir borçlunun belirli bir süre içinde, genellikle önümüzdeki 12 ay içinde, temerrüde düşme olasılığıdır. Bir olasılık olduğu için tek bir borçlu için gözlenemez: borçlu ya temerrüde düşer ya düşmez. PD ancak benzer borçlulardan oluşan bir grubun temerrüt oranıyla dolaylı olarak ölçülebilir. "Bu derecedeki müşterilerin PD'si %2" demek, bu dereceye benzeyen 1.000 müşteriden bir yıl içinde ortalama 20'sinin temerrüde düşmesini beklemek demektir.

PD'nin hangi bilgilere dayandığı da önemlidir. Bugünkü ekonomik koşulları yansıtan PD'ye *anlık* (point-in-time, PIT), bir ekonomik döngünün tamamına yayılmış ortalama PD'ye *döngü boyu* (through-the-cycle, TTC) denir. Basel sermaye formülü uzun dönem ortalama PD'yi, IFRS 9 karşılık hesabı ise anlık ve geleceğe dönük PD'yi ister. Bu ayrım [PD modelleme](#pd-scorecard) sayfasında ayrıntılı ele alınır.

### EAD: temerrüt anındaki risk tutarı

**EAD** (exposure at default), borçlu temerrüde düştüğü anda bankanın ondan alacaklı olacağı tutardır. Taksitli bir krediyde bu kabaca kalan anapara ile birikmiş faizdir ve bugünden oldukça iyi tahmin edilir. Kredi kartı ya da şirketlerin kullandığı rotatif kredi hattı gibi *limitli* ürünlerde ise borçlu, zorluğa düştükçe limitinin kullanılmamış kısmını da çekme eğilimindedir. Bu yüzden EAD bugünkü bakiyeden büyüktür ve şöyle tahmin edilir:

$$\text{EAD} = \text{kullanılan} + \text{CCF} \times (\text{limit} - \text{kullanılan})$$

Terimler:

- **kullanılan:** bugün kullanılmış olan tutar (kartın bugünkü borcu, hattın çekilmiş kısmı).
- **limit − kullanılan:** henüz çekilmemiş, ama borçlunun istediği an çekebileceği tutar.
- **CCF** (credit conversion factor, kredi dönüşüm oranı): kullanılmamış limitin temerrüde kadar ne kadarının çekileceğinin oranı; 0 ile 1 arasında bir sayıdır. CCF = 0,5, boş limitin yarısının temerrüde kadar kullanılacağı anlamına gelir.

Örneğin limiti 50.000 TL olan, bugün 20.000 TL borcu bulunan bir kredi kartında CCF %50 ise EAD = 20.000 + 0,5 × 30.000 = 35.000 TL'dir. Bugünkü bakiyeyi EAD olarak almak bu kartın riskini %43 eksik gösterirdi. CCF'nin tahmini [LGD ve EAD](#lgd-ead) sayfasındadır.

### LGD: temerrüt halinde kayıp oranı

**LGD** (loss given default), temerrüt anındaki alacağın, bütün tahsilatlar ve masraflar hesaba katıldıktan sonra geri alınamayan oranıdır. Geri alınan orana **geri kazanım oranı** (recovery rate, RR) denir ve LGD = 1 − RR'dir. Tahsilatlar aylar, hatta yıllar sürebildiği için geri alınan tutarlar temerrüt tarihine iskonto edilir ve hukuk, icra, satış gibi masraflar düşülür:

$$\text{LGD} = 1 - \frac{\sum_t \text{tahsilat}_t/(1+i)^{t} - \sum_t \text{masraf}_t/(1+i)^{t}}{\text{EAD}}$$

Terimler:

- **tahsilat$_t$:** temerrütten $t$ zaman sonra borçludan ya da teminatın satışından gelen ödeme.
- **masraf$_t$:** aynı süreçte yapılan avukat, icra, ekspertiz ve satış giderleri.
- **$i$:** iskonto oranı; paranın zaman değerini ve tahsilat sürecinin riskini yansıtır.
- **EAD:** temerrüt anındaki alacak.

Teminat LGD'yi en çok belirleyen etkendir. Bir taşıt kredisinde temerrüt sonrası araç alınıp ikinci el piyasada satıldığında alacağın büyük kısmı geri gelir; teminatsız bir ihtiyaç kredisinde ise tahsilat sadece borçlunun gelecekteki ödemelerine bağlıdır. Konut kredilerinin LGD'si bu yüzden düşük (%10–20 gibi), kredi kartlarınınki yüksektir (%70–90 gibi).

**Kısaca:** PD "ödemeyi bırakır mı?", EAD "bıraktığında ne kadar borcu olur?", LGD "o borcun ne kadarını kaybederiz?" sorusunun cevabıdır. Üçü aynı temerrüt tanımıyla tahmin edilmelidir.

## Beklenen kayıp: EL = PD × LGD × EAD

**Beklenen kayıp** (expected loss, EL), bir kredinin ya da portföyün belirli bir dönemde ortalama olarak getireceği kayıptır. "Ortalama" burada aynı krediyi çok sayıda olası gelecekte düşündüğümüzde kayıpların ortalaması anlamındadır.

### Formül nereden çıkar?

Tek bir kredinin bir yıllık kaybını rastgele bir değişken olarak yazalım:

$$L = D \times \text{LGD} \times \text{EAD}$$

Terimler:

- **$L$:** kredinin yıl içindeki kaybı (TL); rastgele bir değişkendir.
- **$D$:** temerrüt göstergesi; borçlu temerrüde düşerse 1, düşmezse 0. $P(D = 1) = \text{PD}$ olduğu için $D$ bir Bernoulli değişkenidir ve beklenen değeri $E[D] = \text{PD}$'dir.
- **LGD, EAD:** yukarıda tanımlanan kayıp oranı ve risk tutarı; genel durumda bunlar da rastgeledir.

Beklenen değeri alırsak $E[L] = E[D \cdot \text{LGD} \cdot \text{EAD}]$ olur. Üç rastgele değişkenin çarpımının beklenen değeri ancak bu değişkenler birbirinden bağımsızsa beklenen değerlerin çarpımına eşittir. Bu varsayımla:

$$\text{EL} = E[L] = \text{PD} \times E[\text{LGD}] \times E[\text{EAD}]$$

Formül bu kadar basit görünse de içinde önemli bir varsayım saklıdır: **temerrüt ile LGD ve EAD bağımsız** kabul edilmiştir. Gerçekte bu varsayım çoğu zaman bozulur. Ekonominin kötüye gittiği yıllarda hem temerrütler artar hem teminatların (ev, araç, makine) değeri düşer; yani LGD tam da temerrüdün çok olduğu yıllarda yüksektir. Benzer şekilde zora düşen borçlu limitini çektiği için EAD de temerrütle birlikte yükselir. Bağımlılık varsa doğru formül $E[L] = \text{PD} \times E[\text{LGD} \mid D = 1] \times \dots$ biçimindedir: kullanılması gereken LGD, *temerrüde düşen* kredilerin ortalama LGD'sidir. Python bölümündeki deneyde bu farkı yok saymak beklenen kaybı yaklaşık %28 eksik gösteriyor.

*Nasıl çözülür?* LGD ve CCF, bütün kredilerin değil temerrüde düşmüş kredilerin verisiyle tahmin edilir (bu zaten tanımın gereğidir); temerrüt sayısıyla ağırlıklandırılmış ortalama kullanılır; sermaye hesabında ise kötü yılları yansıtan **downturn LGD** kullanılır ([LGD ve EAD](#lgd-ead)).

Bir portföyün beklenen kaybı, kredilerin beklenen kayıplarının toplamıdır. Bunun için bağımsızlık gerekmez, çünkü beklenen değer her zaman toplanabilir:

$$\text{EL}_{\text{portföy}} = \sum_{i=1}^{n} \text{PD}_i \times \text{LGD}_i \times \text{EAD}_i$$

Terimler: $i$ portföydeki kredinin sırası, $n$ kredi sayısıdır; diğer harfler $i$'inci kredinin parametreleridir. Beklenen kaybın toplam EAD'ye bölünmesine **EL oranı** denir ve portföyün ortalama kayıp maliyetini yüzde olarak verir.

### Elle çözülen örnek

Kurgusal bir bankanın dört kredisini ele alalım. Kredi kartının EAD'si yukarıda hesapladığımız 35.000 TL'dir.

| Ürün | PD | LGD | EAD (TL) | EL = PD × LGD × EAD (TL) | EL oranı |
|---|---|---|---|---|---|
| İhtiyaç kredisi | %4,0 | %60 | 100.000 | 0,04 × 0,60 × 100.000 = 2.400 | %2,40 |
| Kredi kartı | %6,0 | %80 | 35.000 | 0,06 × 0,80 × 35.000 = 1.680 | %4,80 |
| KOBİ kredisi | %2,5 | %40 | 1.500.000 | 0,025 × 0,40 × 1.500.000 = 15.000 | %1,00 |
| Konut kredisi | %0,8 | %15 | 2.000.000 | 0,008 × 0,15 × 2.000.000 = 2.400 | %0,12 |
| **Toplam** | | | **3.635.000** | **21.480** | **%0,59** |

Tablo üç şey gösterir. Birincisi, en yüksek PD'ye sahip kredi kartı portföyün beklenen kaybının sadece %8'ini oluşturur; kaybın %70'i PD'si daha düşük ama tutarı çok büyük olan KOBİ kredisinden gelir. Riski PD'ye bakarak sıralamak yanıltıcıdır. İkincisi, konut kredisi EAD'si en büyük kredidir ama teminatı güçlü olduğu için (LGD %15) beklenen kaybı ihtiyaç kredisininkiyle aynıdır. Üçüncüsü, EL oranı ürünler arasında 40 kat değişir (%0,12 ile %4,80); bu oran ürünün faizine eklenmesi gereken en düşük risk primidir.

### Beklenen kayıp fiyata nasıl girer?

Beklenen kayıp bir *maliyettir*: bankanın bu işi yaptığı sürece her yıl ortalama olarak katlanacağı kayıptır ve tıpkı fonlama maliyeti gibi faize yansıtılmalıdır. Bunun en basit hali bir başabaş hesabıdır.

Banka bir yıllık bir krediye 1 TL verip yıl sonunda $1+r$ geri almayı beklesin. Borçlu temerrüde düşmezse (olasılık $1-\text{PD}$) banka $1+r$ alır; düşerse (olasılık PD) alacağın $1-\text{LGD}$ kadarını kurtarır, yani $(1-\text{LGD})(1+r)$ alır. Beklenen geri dönüş

$$(1-\text{PD})(1+r) + \text{PD}(1-\text{LGD})(1+r) = (1+r)(1 - \text{PD} \cdot \text{LGD})$$

olur. Banka bu parayı risksiz bir yere $r_f$ faizle yatırabileceğine göre, kredinin ortalamada en az o kadar getirmesi gerekir. Beklenen geri dönüşü $1+r_f$'ye eşitleyip $r$'yi çözersek:

$$r = \frac{1 + r_f}{1 - \text{PD} \cdot \text{LGD}} - 1 \;\approx\; r_f + \text{PD} \cdot \text{LGD} \cdot (1 + r_f)$$

Terimler:

- **$r$:** kredinin başabaş faiz oranı; bu faizle banka ortalamada ne kazanır ne kaybeder.
- **$r_f$:** bankanın aynı parayı risksiz kullanma getirisi ya da fonlama maliyeti.
- **PD · LGD:** bir yıllık beklenen kayıp oranı (EL oranı).

Örnek: fonlama maliyeti %40, ihtiyaç kredisinin PD'si %4, LGD'si %60 ise $r = 1{,}40/(1 - 0{,}024) - 1 = 1{,}40/0{,}976 - 1 = \%43{,}44$ olur. Risk primi 3,44 puandır; yaklaşık formül $0{,}024 \times 1{,}40 = 3{,}36$ puan verir. Yüksek faiz ortamında primin EL oranından (2,4 puan) belirgin büyük çıkması, kayıpların faiziyle birlikte gerçekleşmesinden kaynaklanır.

Bu hesap iki şeyi dışarıda bırakır: işletme giderleri ve bankanın tutması gereken sermayenin maliyeti. Pratikte fiyatlama, beklenen kaybın yanında beklenmeyen kayıp için tutulan sermayeye de bir getiri ister; bu yaklaşıma riske göre düzeltilmiş getiri (RAROC) denir. Sermayenin ne kadar olacağı ise bir sonraki bölümün konusudur.

**Kısaca:** beklenen kayıp, temerrüt göstergesinin beklenen değerinden gelir ve kredilerin beklenen kayıplarının toplamıdır. Bağımsızlık varsayımı LGD için çoğu zaman bozulur; bu yüzden temerrüde düşmüş kredilerin LGD'si kullanılır. EL bir maliyettir ve faize eklenir.

## Beklenen ve beklenmeyen kayıp

Beklenen kayıp ortalamadır; ama hiçbir yıl tam ortalama kadar kayıp yaşanmaz. Bir yıl kayıplar ortalamanın altında kalır, bir başka yıl kat kat üstüne çıkar. **Beklenmeyen kayıp** (unexpected loss, UL), kayıpların beklenen kaybın üzerine çıkabileceği miktardır. Beklenen kayıp fiyata ve karşılığa yansıtılabilir, ama beklenmeyen kayıp yansıtılamaz: onu karşılamak için bankanın kendi kaynağı, yani **sermaye** gerekir.

### Sigorta benzetmesi: neden bazı kayıplar birbirine bağlıdır?

Bir sigorta şirketinin iki portföyünü düşünelim. Birincisinde ülkenin her yerine dağılmış 100.000 araç kasko poliçesi var. Bir aracın kaza yapması diğerinin kaza yapma olasılığını pek etkilemez; bu yüzden şirket her yıl yaklaşık aynı sayıda hasar öder ve toplam ödeme ortalamaya çok yakın çıkar. İkincisinde aynı şehirde 100.000 deprem poliçesi var. Ya hiçbir ev hasar görmez ya da bir deprem olur ve binlerce ev aynı anda hasar görür. Ortalama hasar iki portföyde aynı olabilir, ama ikincisinin kötü yılı birincisinin kötü yılından kat kat kötüdür.

Kredi portföyleri ikisinin arasındadır. Borçluların temerrüdünün bir kısmı kişiye özgü nedenlerden (işini kaybetmek, hastalık, şirketin kötü yönetimi) gelir; bu kısım kasko gibidir ve çok sayıda borçlu arasında birbirini dengeler. Bir kısmı ise herkesi aynı anda etkileyen ortak nedenlerden gelir: faizlerin yükselmesi, işsizliğin artması, bir sektörün daralması. Bir bölgedeki 1.000 çiftçiye kredi veren bir kooperatif bankası düşünelim: kuraklık olan yıl çiftçilerin çoğu aynı anda zorlanır. Bu ortak bileşene **sistematik risk**, kişiye özgü bileşene **idiyosenkratik risk** denir. Beklenmeyen kaybın büyüklüğünü belirleyen sistematik risktir.

### Bağımsız temerrütler: büyük sayılar yasası

Önce sistematik risk olmasaydı ne olurdu, onu görelim. Her biri aynı büyüklükte (EAD = 1), aynı PD'ye ve sabit bir LGD'ye sahip $n$ krediden oluşan bir portföy düşünelim. Portföyün **kayıp oranı**, toplam kaybın toplam EAD'ye bölümüdür:

$$\ell = \frac{\text{LGD}}{n} \sum_{i=1}^{n} D_i$$

Terimler: $\ell$ portföyün kayıp oranı, $D_i$ $i$'inci kredinin temerrüt göstergesi (0 ya da 1), $n$ kredi sayısıdır. $\frac{1}{n}\sum D_i$ temerrüde düşen kredilerin oranıdır.

Temerrütler bağımsızsa her $D_i$'nin varyansı $\text{PD}(1-\text{PD})$'dir ve bağımsız değişkenlerin toplamının varyansı varyansların toplamıdır. Buradan

$$\text{Var}(\ell) = \frac{\text{LGD}^2}{n^2} \cdot n \cdot \text{PD}(1-\text{PD}) = \frac{\text{LGD}^2\, \text{PD}(1-\text{PD})}{n}$$

çıkar. Kredi sayısı arttıkça varyans $1/n$ hızında sıfıra gider; kayıp oranı neredeyse kesin olarak EL oranına eşit olur. Bu, [büyük sayılar yasasıdır](#merkezi-limit). PD = %2, LGD = %45 ve $n = 1.000$ için kayıp oranının standart sapması $0{,}45 \times \sqrt{0{,}02 \times 0{,}98/1.000} = \%0{,}20$'dir; $n = 10.000$'de $\%0{,}06$'ya iner. Bu dünyada sermayeye neredeyse hiç gerek kalmazdı.

### Korelasyon: çeşitlendirmenin sınırı

Temerrütler birbirine bağlıysa toplamın varyansına çapraz terimler eklenir. İki farklı kredinin temerrüt göstergeleri arasındaki korelasyona **temerrüt korelasyonu** $\rho_D$ diyelim. Bu durumda $\text{Cov}(D_i, D_j) = \rho_D\, \text{PD}(1-\text{PD})$ olur ve $n(n-1)$ tane farklı çift vardır:

$$\text{Var}(\ell) = \frac{\text{LGD}^2}{n^2}\Big[n\, \text{PD}(1-\text{PD}) + n(n-1)\, \rho_D\, \text{PD}(1-\text{PD})\Big] = \text{LGD}^2\, \text{PD}(1-\text{PD}) \left[\rho_D + \frac{1-\rho_D}{n}\right]$$

Terimler:

- **$\rho_D$:** iki farklı kredinin temerrüt göstergeleri arasındaki korelasyon; aynı anda temerrüde düşme eğiliminin ölçüsü.
- **$\text{PD}(1-\text{PD})$:** tek bir temerrüt göstergesinin varyansı.
- **$(1-\rho_D)/n$:** çeşitlendirmeyle yok edilebilen, kredi sayısı arttıkça küçülen kısım.
- **$\rho_D$ (köşeli parantez içindeki ilk terim):** kredi sayısı ne olursa olsun kalan kısım.

Formülün mesajı nettir: $n$ sonsuza gitse bile varyans $\text{LGD}^2\, \text{PD}(1-\text{PD})\, \rho_D$'nin altına inmez. Çeşitlendirme sadece idiyosenkratik riski yok eder; sistematik risk kalır. Üstelik çok küçük bir temerrüt korelasyonu bile büyük fark yaratır. Python bölümünde $\rho_D = 0{,}024$ gibi küçük bir değer, 1.000 kredilik portföyde standart sapmayı %0,20'den %1,00'e, yani beş katına çıkarıyor.

### Beklenmeyen kayıp nasıl ölçülür?

Beklenmeyen kayıp için kaynaklarda iki tanım kullanılır. Eski risk yönetimi kitaplarında ve bazı portföy modellerinde UL, kayıp dağılımının **standart sapmasıdır**. Basel çerçevesi ve ekonomik sermaye uygulamaları ise UL'yi bir **kuantil** ile tanımlar: yüksek bir güven düzeyindeki kayıp ile beklenen kayıp arasındaki fark.

$$\text{UL}_q = \text{VaR}_q(L) - \text{EL}$$

Terimler:

- **$\text{VaR}_q(L)$:** kayıp dağılımının $q$ kuantili (value at risk); kayıpların $q$ olasılıkla aşmadığı değer. $q = 0{,}999$ ise "bin yılda bir görülecek kadar kötü yıl"ın kaybıdır.
- **EL:** beklenen kayıp; zaten fiyata ve karşılığa yansıtıldığı için sermayeden düşülür.
- **$\text{UL}_q$:** bankanın $q$ olasılıkla ayakta kalması için tutması gereken sermaye.

Kredi kayıpları sağa çarpık bir dağılıma sahip olduğu için iki tanım çok farklı sayılar verebilir: standart sapmanın birkaç katı uzaklıkta hâlâ dikkate değer olasılık vardır. Bu yüzden normal dağılım varsayarak "üç standart sapma" ile sermaye hesaplamak kuyruğu eksik gösterir. Kuantilin hesaplanması ise kayıp dağılımının tamamını bilmeyi gerektirir; bunun için bir model lazımdır.

**Kısaca:** beklenen kayıp maliyettir, beklenmeyen kayıp sermayedir. Bağımsız temerrütlerde beklenmeyen kayıp çeşitlendirmeyle yok olur; ortak ekonomik faktörlerden gelen korelasyon ise çeşitlendirmenin indiremeyeceği bir taban bırakır. Beklenmeyen kayıp kayıp dağılımının yüksek bir kuantilinden beklenen kaybın çıkarılmasıyla ölçülür.

## Vasicek tek faktör modeli

Kuantili hesaplamak için temerrütlerin birbirine nasıl bağlandığını anlatan bir model gerekir. Oldrich Vasicek'in 1987'de yazdığı ve 2002'de yayımladığı model, Basel sermaye formülünün temelidir. Model bu kadar yaygın kullanılır, çünkü tek bir parametreyle (korelasyon) kayıp dağılımının tamamını kapalı formda verir.

### Merton fikri: borçlu ne zaman temerrüde düşer?

Model, Robert Merton'ın 1974'teki şirket değerlemesi fikrine dayanır: bir şirket, varlıklarının değeri borçlarının altına düştüğünde temerrüde düşer. Bir bireysel müşteri için "varlık değeri" yerine "ödeme gücü" diye düşünebiliriz: gelirinden, birikiminden ve harcamalarından oluşan, borcunu ödeyebilme kapasitesi. Bu güç bir eşiğin altına düşerse temerrüt olur.

Modelde her borçlunun ödeme gücündeki bir yıllık değişim, standartlaştırılmış (ortalaması 0, varyansı 1) bir normal değişken $A_i$ ile temsil edilir. Borçlu, $A_i$ bir $c$ eşiğinin altına düşerse temerrüde düşer. Temerrüt olasılığının PD olması için eşik

$$P(A_i < c) = \Phi(c) = \text{PD} \quad \Longrightarrow \quad c = \Phi^{-1}(\text{PD})$$

olmalıdır. Terimler: $\Phi$ standart normal dağılımın birikimli dağılım fonksiyonu, $\Phi^{-1}$ onun tersidir (normal dağılımın kuantil fonksiyonu). PD = %2 ise $c = \Phi^{-1}(0{,}02) = -2{,}054$ olur: borçlunun ödeme gücü ortalamanın 2,05 standart sapma altına düşerse temerrüt gerçekleşir.

### Tek faktör: ortak ekonomi ve kişisel şans

Ödeme gücündeki değişimi iki parçaya ayırırız: herkesin ortak olarak maruz kaldığı ekonomi ve borçluya özgü şans.

$$A_i = \sqrt{\rho}\; Z + \sqrt{1-\rho}\; \varepsilon_i$$

Terimler:

- **$Z$:** sistematik faktör; o yılki ekonominin durumu. Bütün borçlular için aynıdır ve standart normaldir. $Z$'nin düşük olması kötü bir yıl demektir.
- **$\varepsilon_i$:** borçluya özgü (idiyosenkratik) şok; standart normaldir, $Z$'den ve diğer borçlularınkinden bağımsızdır.
- **$\rho$:** **varlık korelasyonu** (asset correlation), 0 ile 1 arasında. Ödeme gücündeki değişimin ne kadarının ortak ekonomiden geldiğini ölçer.
- **$\sqrt{\rho}$ ve $\sqrt{1-\rho}$ katsayıları:** $A_i$'nin varyansı $\rho + (1-\rho) = 1$ olsun diye bu şekilde seçilmiştir.

İki borçlunun ödeme gücü arasındaki korelasyon $\text{Cov}(A_i, A_j) = \rho\, \text{Var}(Z) = \rho$ olur; korelasyonun tamamı ortak $Z$'den gelir. Modelin adındaki "tek faktör" budur: bütün bağımlılık tek bir ortak değişkenden kaynaklanır.

### Ekonomi belliyken temerrüt olasılığı

Model en güçlü sonucunu şu soruya cevap verirken üretir: o yılın ekonomisi $Z = z$ olarak belli olsaydı bir borçlunun temerrüt olasılığı ne olurdu? $Z$ sabitlenince belirsizlik sadece $\varepsilon_i$'de kalır:

$$p(z) = P(A_i < c \mid Z = z) = P\!\left(\varepsilon_i < \frac{c - \sqrt{\rho}\, z}{\sqrt{1-\rho}}\right) = \Phi\!\left(\frac{\Phi^{-1}(\text{PD}) - \sqrt{\rho}\, z}{\sqrt{1-\rho}}\right)$$

Terimler: $p(z)$ **koşullu PD**, yani ekonomi $z$ iken temerrüt olasılığıdır. Paydaki $-\sqrt{\rho}\, z$ terimi kötü bir yılda ($z < 0$) eşiği yukarı kaydırır ve temerrütü kolaylaştırır; paydadaki $\sqrt{1-\rho}$ ise kalan belirsizliğin, yani idiyosenkratik şokun standart sapmasıdır.

Koşullu PD'nin ortalaması $E[p(Z)] = \text{PD}$'dir; iyi yıllarda PD'nin altına, kötü yıllarda üstüne çıkar. Örneğin PD = %2 ve $\rho = 0{,}15$ iken orta bir yılda ($z = 0$) koşullu PD $\Phi(-2{,}054/0{,}922) = \%1{,}3$'tür; ortalamadan bile düşüktür, çünkü ortalamayı kötü yılların yüksek temerrüt oranları yukarı çeker.

### Sonsuz büyük portföy ve kayıp dağılımı

$Z$ belliyken borçlular birbirinden bağımsızdır, çünkü geriye sadece bağımsız $\varepsilon_i$'ler kalır. O halde koşullu olarak büyük sayılar yasası çalışır: çok sayıda küçük krediden oluşan bir portföyde, o yılın temerrüt oranı neredeyse kesin olarak $p(Z)$'ye eşittir. Böylece portföyün bütün belirsizliği tek bir değişkene, $Z$'ye iner. Kayıp oranı

$$\ell = \text{LGD} \cdot p(Z)$$

olur. $p(z)$, $z$ azaldıkça artan bir fonksiyondur; bu yüzden kayıpların $q$ kuantili, ekonominin $1-q$ kuantiline, yani $Z = \Phi^{-1}(1-q) = -\Phi^{-1}(q)$ değerine karşılık gelir. Bunu $p(z)$'de yerine koyarsak **Vasicek kuantil formülü** çıkar:

$$\text{VaR}_q(\ell) = \text{LGD} \cdot \Phi\!\left(\frac{\Phi^{-1}(\text{PD}) + \sqrt{\rho}\; \Phi^{-1}(q)}{\sqrt{1-\rho}}\right)$$

Terimler: $q$ güven düzeyidir (örneğin 0,999); $\Phi^{-1}(q)$, standart normal dağılımın $q$ kuantilidir ($\Phi^{-1}(0{,}999) = 3{,}090$). Formülün parantez içi, "bin yılda bir görülecek kadar kötü ekonomide" koşullu PD'dir.

Aynı mantıkla temerrüt oranının bütün dağılımı da yazılabilir. Temerrüt oranı $X = p(Z)$ ise $X \le x$ olayı $Z \ge (\Phi^{-1}(\text{PD}) - \sqrt{1-\rho}\,\Phi^{-1}(x))/\sqrt{\rho}$ olayına denktir; buradan

$$P(X \le x) = \Phi\!\left(\frac{\sqrt{1-\rho}\; \Phi^{-1}(x) - \Phi^{-1}(\text{PD})}{\sqrt{\rho}}\right)$$

bulunur. Bu, **Vasicek dağılımıdır**. Simülasyondaki mor eğri bu dağılımın yoğunluğudur.

### Elle hesap

PD = %2, LGD = %45, $\rho = 0{,}15$ olan çok sayıda kredi için %99,9 kayıp:

1. $\Phi^{-1}(0{,}02) = -2{,}054$ ve $\Phi^{-1}(0{,}999) = 3{,}090$.
2. Pay: $-2{,}054 + \sqrt{0{,}15} \times 3{,}090 = -2{,}054 + 0{,}387 \times 3{,}090 = -2{,}054 + 1{,}197 = -0{,}857$.
3. Payda: $\sqrt{1 - 0{,}15} = 0{,}922$; oran $-0{,}857 / 0{,}922 = -0{,}929$.
4. Koşullu PD: $\Phi(-0{,}929) = 0{,}176$. Bin yılda bir görülen kötü yılda borçluların %17,6'sı temerrüde düşer; ortalama yılda bu oran %2'dir.
5. Kayıp oranı: $0{,}45 \times 0{,}176 = \%7{,}93$. Beklenen kayıp $0{,}02 \times 0{,}45 = \%0{,}90$ olduğuna göre beklenmeyen kayıp $\%7{,}93 - \%0{,}90 = \%7{,}03$'tür.

Yani bu portföyü taşıyan banka, ortalama kaybın neredeyse sekiz katına hazırlıklı olmalıdır.

### Varlık korelasyonu ve temerrüt korelasyonu

Modeldeki $\rho$, temerrüt göstergeleri arasındaki korelasyon $\rho_D$ ile aynı şey değildir ve çok daha büyüktür. İki borçlunun birlikte temerrüde düşme olasılığı, ekonominin her durumunda ikisinin de düşme olasılığının ortalamasıdır: $P(D_i = 1, D_j = 1) = E[p(Z)^2]$. Buradan

$$\rho_D = \frac{E[p(Z)^2] - \text{PD}^2}{\text{PD}(1-\text{PD})}$$

bulunur. Terimler: $E[p(Z)^2]$ ortak temerrüt olasılığı, $\text{PD}^2$ ise bağımsızlık altında olacak ortak temerrüt olasılığıdır; pay ikisinin farkı, yani kovaryanstır. PD = %2 ve $\rho = 0{,}15$ için ortak temerrüt olasılığı 0,000877'dir (bağımsız olsaydı 0,0004 olurdu) ve $\rho_D = 0{,}024$ çıkar. Varlık korelasyonu %15 iken temerrüt korelasyonu %2,4'tür. Bu fark iki pratik sonuç doğurur: tarihsel temerrüt verisinden korelasyon tahmini çok gürültülüdür (küçük bir sayıyı tahmin etmeye çalışırız), ve "temerrüt korelasyonu düşük, ihmal edilebilir" demek yanlıştır; az önce gördüğümüz gibi %2,4 bile standart sapmayı beşe katlar.

**Kısaca:** Vasicek modeli bütün borçlulara ortak tek bir ekonomik faktör koyar. Ekonomi belliyken borçlular bağımsızdır; çok büyük bir portföyün kaybı sadece ekonominin durumuna bağlı kalır ve kayıp kuantili kapalı bir formülle hesaplanır. %99,9 kuantil, "bin yılda bir görülecek kötü ekonomide" koşullu PD'dir.

## Basel IRB sermaye formülü

Basel Komitesi'nin bankalar için koyduğu sermaye kurallarında kredi riskine iki yol vardır. **Standart yaklaşımda** her krediye düzenleyicinin tablosundan (borçlunun dış derecelendirme notuna ya da ürün türüne göre) bir risk ağırlığı verilir. **İçsel derecelendirmeye dayalı yaklaşımda** (internal ratings-based, IRB; Türkiye'deki mevzuatta İDD) ise risk ağırlığı, bankanın kendi tahmin ettiği risk parametrelerinden bir formülle hesaplanır. Temel IRB'de (F-IRB) banka sadece PD'yi tahmin eder ve LGD ile EAD için düzenleyicinin değerlerini kullanır; ileri IRB'de (A-IRB) üçünü de kendisi tahmin eder. Bireysel krediler için tek bir IRB yolu vardır ve banka üç parametreyi de kendisi tahmin eder. IRB kullanmak için denetim otoritesinin izni gerekir; Türkiye'de BDDK İDD yaklaşımlarına ilişkin tebliğini 2014'te yayımlamıştır.

### Formül

Kurumsal krediler için bir kredinin EAD'si başına sermaye gereksinimi:

$$K = \left[\text{LGD} \cdot \Phi\!\left(\frac{\Phi^{-1}(\text{PD}) + \sqrt{R}\; \Phi^{-1}(0{,}999)}{\sqrt{1-R}}\right) - \text{PD} \cdot \text{LGD}\right] \times \frac{1 + (M - 2{,}5)\, b}{1 - 1{,}5\, b}$$

$$\text{RWA} = 12{,}5 \times K \times \text{EAD}, \qquad \text{Sermaye} = \%8 \times \text{RWA} = K \times \text{EAD}$$

Terimler:

- **$K$:** EAD'nin yüzdesi olarak sermaye gereksinimi.
- **PD, LGD, EAD:** bankanın tahmin ettiği risk parametreleri; PD uzun dönem ortalaması, LGD kötü dönemi yansıtan downturn LGD'dir.
- **$R$:** düzenleyicinin belirlediği varlık korelasyonu; Vasicek modelindeki $\rho$'dur.
- **$\Phi^{-1}(0{,}999)$:** %99,9 güven düzeyi.
- **$M$:** kredinin efektif vadesi (yıl); $b$ vade düzeltmesinin eğimidir.
- **RWA:** risk ağırlıklı varlık (risk-weighted assets). $12{,}5 = 1/0{,}08$ olduğu için, asgari %8 sermaye oranı uygulandığında gereken sermaye tam olarak $K \times \text{EAD}$ olur. $12{,}5 \times K$'ye **risk ağırlığı** denir.

Köşeli parantezin içi tam olarak az önce elle hesapladığımız şeydir: Vasicek %99,9 kayıp kuantilinden beklenen kayıp çıkarılır. PD = %2, LGD = %45 ve $R = 0{,}15$ için $K = \%7{,}03$ bulmuştuk; vade düzeltmesi olmasaydı risk ağırlığı $12{,}5 \times 7{,}03 = \%87{,}9$ olurdu.

### Her parçanın mantığı

**Neden %99,9 ve bir yıl?** Bu bir teori sonucu değil, düzenleyicinin tercihidir: banka, bir yılda bin yılda bir görülecek kadar kötü bir sonuca dayanacak sermaye tutmalıdır. Komite'nin açıklama notuna göre bu yüksek düzey, modelin yakalayamadığı tahmin ve model hatalarına karşı da bir pay içerir.

**Neden beklenen kayıp çıkarılıyor?** 2004'teki Basel II çerçevesiyle sermaye sadece beklenmeyen kaybı karşılayacak şekilde tasarlandı; beklenen kaybın fiyata ve karşılıklara yansıtıldığı varsayılır. Bankanın ayırdığı karşılıklar beklenen kaybın altında kalırsa aradaki fark sermayeden düşülür; böylece EL bir yerde mutlaka karşılanmış olur.

**Korelasyon fonksiyonları.** $R$ banka tarafından tahmin edilmez, düzenleyici tarafından ürün türüne göre verilir:

- **Kurumsal:** $R = 0{,}12\, w + 0{,}24\, (1-w)$, $w = (1 - e^{-50\, \text{PD}})/(1 - e^{-50})$. PD çok düşükken $R \approx 0{,}24$, PD yükseldikçe $0{,}12$'ye iner.
- **KOBİ:** kurumsal formülden $0{,}04 \times (1 - (S-5)/45)$ düşülür; $S$, milyon avro cinsinden yıllık satışlardır (5 ile 50 arasında sınırlanır). Küçük şirketlere daha düşük korelasyon verilir.
- **Konut kredisi:** $R = 0{,}15$ sabit.
- **Kredi kartı gibi nitelikli döner bireysel krediler (QRRE):** $R = 0{,}04$ sabit.
- **Diğer bireysel krediler:** $R = 0{,}03\, w + 0{,}16\, (1-w)$, $w = (1 - e^{-35\, \text{PD}})/(1 - e^{-35})$.

Korelasyonun PD arttıkça azalmasının gerekçesi ampiriktir: riskli şirketlerin temerrüdü daha çok kendi sorunlarından, sağlam şirketlerin temerrüdü ise ancak bütün ekonomiyi vuran bir şoktan kaynaklanır. Lopez'in (2004) çalışması da korelasyonun PD ile azaldığını ve şirket büyüklüğü ile arttığını bulmuştu. Bireysel krediler daha düşük korelasyon alır, çünkü bireylerin temerrüdünde kişisel olaylar (iş kaybı, sağlık, boşanma) daha belirleyicidir. Konut kredisinin 0,15 ile yüksek tutulması, konut fiyatlarının bütün borçluları aynı anda etkileyen döngüleri yüzündendir.

**Vade düzeltmesi.** $b = (0{,}11852 - 0{,}05478 \ln \text{PD})^2$. Formüldeki temel ifade bir yıllık bir krediye karşılık gelir: $M = 1$ iken düzeltme çarpanı tam 1 olur. Vade uzadıkça krediye sadece temerrüt değil, notunun düşmesi ve piyasa değerinin azalması riski de eklenir; çarpan bu yüzden $M$ ile artar. $b$ PD arttıkça küçülür, çünkü yüksek PD'li bir kredinin riskinin çoğu zaten ilk yılda temerrüt olarak gerçekleşir. PD = %2 için $b = 0{,}111$ olur; çarpan $M = 2{,}5$'te 1,20, $M = 5$'te 1,53'tür. Bireysel kredilerde vade düzeltmesi yoktur.

**1,06 çarpanı.** Basel II, toplam sermaye seviyesini önceki rejimle uyumlu tutmak için IRB risk ağırlıklarını 1,06 ile çarpıyordu. Komite'nin 2017'de tamamladığı Basel III düzenlemesi bu çarpanı kaldırdı. Eski ders kitaplarındaki risk ağırlıklarının bu sayfadakilerden %6 yüksek olmasının nedeni budur.

**Basel III'ün son düzenlemesi.** 2017 reformu modellere ek sınırlar getirdi: PD için %0,05'lik taban (kredi kartlarında borcunu döndüren müşteriler için %0,10), teminatsız kurumsal kredilerde %25, kredi kartlarında %50 gibi LGD tabanları, bankalara ve gelir eşiğinin üstündeki büyük şirketlere A-IRB yasağı ve IRB ile hesaplanan toplam RWA'nın standart yaklaşımla hesaplanacak RWA'nın %72,5'inin altına inmemesini isteyen bir çıktı tabanı (output floor).

### Formül neyi varsayıyor ve sınırları nasıl aşılır?

Basel formülü Vasicek modelinin bir genellemesine, Gordy'nin (2003) **asimptotik tek risk faktörü** (ASRF) modeline dayanır. Gordy, bir kredinin sermaye katkısının portföydeki diğer kredilere bağlı olmaması, yani her krediye kendi formülüyle sermaye hesaplanabilmesi için iki koşulun gerektiğini gösterdi: portföy sonsuz sayıda küçük krediden oluşmalı ve tek bir sistematik faktör olmalı. Bu sadelik formülün gücüdür, ama sınırları da buradan gelir:

- **Yoğunlaşma riski yok sayılır.** Az sayıda büyük krediye sahip bir portföyde idiyosenkratik risk de çeşitlendirilemez. Simülasyonda 20 eşit kredili bir portföyde %99,9 kayıp %11,9 çıkıyor; formül %7,9 diyor. *Nasıl çözülür?* Basel'in ikinci yapısal bloğu (Pillar 2) kapsamında isim yoğunlaşması için ek sermaye (granülerlik düzeltmesi; Gordy ve Lütkebohmert 2013), büyük risk limitleri ve portföyün kendi kredileriyle yapılan simülasyon.
- **Tek bir faktör vardır.** Formül, aynı sektöre ya da bölgeye yığılmış bir portföyle her yere dağılmış bir portföyü aynı görür. *Nasıl çözülür?* Sektör ve bölge faktörleri içeren çok faktörlü portföy modelleri (CreditMetrics, KMV türü modeller) ile ekonomik sermaye hesaplamak; sektör yoğunlaşması için Pillar 2 sermayesi.
- **Normal dağılım ve kuyruk bağımlılığı.** Gauss modelinde aşırı kötü yıllarda borçlular arasındaki bağımlılık güçlenmez; gerçek krizlerde güçlenir. *Nasıl çözülür?* t dağılımlı (t-copula) modeller ve stres testleri.
- **LGD sabittir ve temerrütten bağımsızdır.** Formülde sadece koşullu PD kötü yıla göre yükselir, LGD değişmez. *Nasıl çözülür?* Formüle ortalama değil downturn LGD girilir. Python deneyinde LGD'nin ekonomiyle birlikte kötüleşmesine izin verince %99,9 kayıp, sabit LGD'li formülün iki katından fazla çıkıyor.
- **Korelasyon bankanın portföyünden tahmin edilmez.** Düzenleyicinin $R$'si birçok ülkenin verisine göre kalibre edilmiş ortalama bir değerdir. *Nasıl çözülür?* İçsel sermaye değerlendirmesinde (ICAAP) bankanın kendi verisiyle tahmin edilen korelasyonlar ve senaryo analizleri.

**Kısaca:** Basel IRB formülü, Vasicek %99,9 kuantilinden beklenen kaybın çıkarılmasıdır; korelasyonu düzenleyici verir, vade düzeltmesi not düşme riskini ekler. Formülün sadeliği sonsuz küçük kredi ve tek faktör varsayımından gelir; yoğunlaşma, sektör riski ve PD-LGD bağımlılığı ek sermaye, çok faktörlü modeller ve downturn LGD ile ele alınır.

## Kaynaklar nerede ayrışıyor?

Üç nokta öne çıkar. Birincisi beklenmeyen kaybın tanımıdır: Ong (1999) gibi eski risk yönetimi kitapları ve KMV'nin portföy yaklaşımı UL'yi kayıp dağılımının standart sapması olarak verir; Basel çerçevesi, Bluhm, Overbeck ve Wagner (2010) ve Baesens, Rösch ve Scheule (2016) ise yüksek bir kuantil ile beklenen kayıp arasındaki farkı kullanır. Sağa çarpık kredi kayıplarında bu iki tanım çok farklı sermaye verir; bir kaynağı okurken hangisinin kastedildiğine bakmak gerekir.

İkincisi beklenen kayıp formülündeki LGD'dir. Birçok giriş kaynağı EL = PD × LGD × EAD'yi bağımsızlık varsayımını belirtmeden yazar. Schuermann (2004) ve Altman, Resti ve Sironi (2005) temerrüt oranları ile geri kazanım oranları arasında güçlü bir negatif ilişki bulmuştur; Basel de bu yüzden LGD'nin temerrüt sayısıyla ağırlıklandırılmış ortalama ve kötü dönem değeri olmasını ister.

Üçüncüsü risk ağırlıklarının kendisidir. Basel II dönemine ait tablolar ve ders kitapları 1,06 çarpanını içerir; 2017 sonrası Basel III kuralları içermez. Basel Komitesi'nin örnek risk ağırlığı tablosu (CRE99) ise çarpansızdır: Python bölümünde formülümüzün bu tablodaki değerleri (PD %1, LGD %40, vade 2,5 yıl için %82,06; 5 milyon avro cirolu KOBİ için %64,35) kuruşu kuruşuna verdiğini kontrol ediyoruz.

## Simülasyon

Simülasyonda PD, LGD, kredi sayısı ve korelasyonu değiştirerek kayıp dağılımının biçimini, beklenen ve beklenmeyen kaybı ve Vasicek formülünün ne zaman doğru, ne zaman yanlış olduğunu görebilirsin.

<!-- sim -->

Denemeye değer birkaç şey (sayılar 10 farklı simülasyonun ortalamasıdır; PD %2, LGD %45, $\rho = 0{,}15$, güven düzeyi %99,9):

- **Kredi sayısı:** 20 kredide %99,9 kayıp ortalama %11,9, 50 kredide %9,5, 1.000 kredide %8,0, 5.000 kredide %7,9'dur. Vasicek formülü %7,9 verir. Kredi sayısı arttıkça simülasyon formüle yaklaşır ve orada durur; aradaki fark yoğunlaşma riskidir.
- **Korelasyon:** 5.000 kredide korelasyon 0 iken %99,9 kayıp %1,2'dir ve dağılım EL'nin çevresinde dar bir tepedir. Korelasyonu sadece 0,05'e çıkarınca %99,9 kayıp %3,6'ya çıkar, yani üç katına. EL hiç değişmez.
- **Ürün türü:** "Basel kredi kartı (QRRE)" seçeneğinde PD'yi %5, LGD'yi %80 yap. EL %4,0'tür, ama korelasyon 0,04 olduğu için beklenmeyen kayıp (%7,9) EL'nin iki katından azdır. Kurumsal bir portföyde ise beklenmeyen kayıp EL'nin yaklaşık sekiz katıdır. Kart portföyünün maliyeti çoğunlukla fiyata, kurumsal portföyün maliyeti çoğunlukla sermayeye yansır.
- **Formül ile simülasyonun standart sapması** her ayarda birbirine çok yakındır; bu, varyans formülümüzün doğruluğunun bir kontrolüdür. %99,9 kuantil ise sadece en kötü 10 senaryoya dayandığı için simülasyondan simülasyona birkaç onda bir puan oynar.

## Python ile

Kod, elle çözülen dört kredilik portföyü ve başabaş faizi hesaplar; tek faktörlü modelle 200.000 senaryo üretip bağımsız ve korelasyonlu temerrütlerde kayıp dağılımını üç farklı portföy büyüklüğünde karşılaştırır ve varyans formülünü kontrol eder; Basel IRB fonksiyonunu yazıp Basel Komitesi'nin örnek tablosuyla doğrular; son olarak LGD'nin ekonomiyle birlikte kötüleştiği bir portföyde EL formülünün ne kadar yanıldığını ölçer.

```python
import numpy as np, pandas as pd
from scipy.stats import norm
from scipy import integrate
pd.set_option("display.width", 120)
rng = np.random.default_rng(42)

# 1) Elle çözülen örnek: dört kredilik kurgusal bir portföyde beklenen kayıp
limit, kullanilan, ccf = 50_000, 20_000, 0.50
port = pd.DataFrame({
    "urun": ["İhtiyaç kredisi", "Kredi kartı", "KOBİ kredisi", "Konut kredisi"],
    "PD":   [0.040, 0.060, 0.025, 0.008],
    "LGD":  [0.60, 0.80, 0.40, 0.15],
    "EAD":  [100_000, kullanilan + ccf * (limit - kullanilan), 1_500_000, 2_000_000]})
port["EL"] = port.PD * port.LGD * port.EAD
port["EL_orani"] = port.EL / port.EAD
print(port.round(4).to_string(index=False))
print(f"Portföy EL = {port.EL.sum():,.0f} TL | toplam EAD = {port.EAD.sum():,.0f} TL | EL oranı = {port.EL.sum()/port.EAD.sum():.4%}")

# 2) Başabaş faiz: risksiz getiri rf, kayıp beklentisi PD x LGD
rf, PD, LGD = 0.40, 0.04, 0.60
r = (1 + rf) / (1 - PD * LGD) - 1
print(f"\nBaşabaş faiz = {r:.4f} | risk primi = {r - rf:.4f} | yaklaşık PD*LGD*(1+rf) = {PD*LGD*(1+rf):.4f}")

# 3) Kayıp dağılımı: tek faktörlü model, homojen portföy (her kredi EAD = 1, LGD = %45, PD = %2)
def sim_kayip(n, pd_, rho, lgd=0.45, S=200_000):
    Z = rng.standard_normal(S)
    p = norm.cdf((norm.ppf(pd_) - np.sqrt(rho) * Z) / np.sqrt(1 - rho))
    return lgd * rng.binomial(n, p) / n          # senaryo başına kayıp oranı

def vasicek_q(pd_, rho, q, lgd=0.45):
    return lgd * norm.cdf((norm.ppf(pd_) + np.sqrt(rho) * norm.ppf(q)) / np.sqrt(1 - rho))

def temerrut_korelasyonu(pd_, rho):
    f = lambda z: norm.cdf((norm.ppf(pd_) - np.sqrt(rho) * z) / np.sqrt(1 - rho))**2 * norm.pdf(z)
    ortak = integrate.quad(f, -12, 12)[0]          # P(iki kredi birlikte temerrüde düşer)
    return ortak, (ortak - pd_**2) / (pd_ * (1 - pd_))

sat = []
for n in [50, 1000, 10_000]:
    for rho in [0.0, 0.15]:
        L = sim_kayip(n, 0.02, rho)
        _, rD = temerrut_korelasyonu(0.02, rho) if rho > 0 else (0, 0.0)
        sd_formul = 0.45 * np.sqrt(0.02 * 0.98 * (rD + (1 - rD) / n))
        sat.append(dict(n=n, rho=rho, EL=L.mean(), std_sim=L.std(), std_formul=sd_formul,
                        VaR999=np.quantile(L, 0.999), UL999=np.quantile(L, 0.999) - L.mean(),
                        vasicek_VaR999=vasicek_q(0.02, rho, 0.999)))
print("\n", pd.DataFrame(sat).round(5).to_string(index=False))
ortak, rD = temerrut_korelasyonu(0.02, 0.15)
print(f"Varlık korelasyonu 0,15 -> ortak temerrüt olasılığı {ortak:.6f} (bağımsız olsaydı {0.02**2:.6f}), temerrüt korelasyonu {rD:.4f}")

# 4) Basel IRB sermaye fonksiyonu (CRE31, 1,06 çarpanı olmadan)
def R_kurumsal(pd_, S=None):
    w = (1 - np.exp(-50 * pd_)) / (1 - np.exp(-50))
    R = 0.12 * w + 0.24 * (1 - w)
    if S is not None:                                 # KOBİ firma büyüklüğü düzeltmesi, S milyon avro
        R -= 0.04 * (1 - (min(max(S, 5), 50) - 5) / 45)
    return R
def R_diger_bireysel(pd_):
    w = (1 - np.exp(-35 * pd_)) / (1 - np.exp(-35))
    return 0.03 * w + 0.16 * (1 - w)
def K(pd_, lgd, R, M=None):
    k = lgd * (norm.cdf((norm.ppf(pd_) + np.sqrt(R) * norm.ppf(0.999)) / np.sqrt(1 - R)) - pd_)
    if M is not None:
        b = (0.11852 - 0.05478 * np.log(pd_))**2
        k *= (1 + (M - 2.5) * b) / (1 - 1.5 * b)
    return k

print(f"\nKontrol, kurumsal PD %1, LGD %40, M 2,5: RW = {12.5*K(0.01,0.40,R_kurumsal(0.01),2.5):.2%} (BCBS CRE99 tablosu: %82,06)")
print(f"Kontrol, KOBİ (ciro 5 milyon avro), aynı parametreler: RW = {12.5*K(0.01,0.40,R_kurumsal(0.01,5),2.5):.2%} (tablo: %64,35)")
tab = []
for p in [0.0005, 0.002, 0.01, 0.03, 0.10, 0.20]:
    kk = K(p, 0.45, R_kurumsal(p), 2.5); kk2 = K(p, 0.45, 0.15); kk3 = K(p, 0.45, 0.04); kk4 = K(p, 0.45, R_diger_bireysel(p))
    tab.append(dict(PD=p, R_kurum=R_kurumsal(p), K_kurum=kk, RW_kurum=12.5*kk, K_konut=kk2, K_QRRE=kk3, K_diger=kk4,
                    EL=p*0.45, K_bolu_EL=kk/(p*0.45)))
print(pd.DataFrame(tab).round(4).to_string(index=False))

# 5) Temerrüt ile LGD birlikte hareket ederse EL = PD x LGD x EAD formülü ne kadar yanılır?
S, n = 20_000, 2_000
Z = rng.standard_normal(S)
p_z = norm.cdf((norm.ppf(0.03) - np.sqrt(0.15) * Z) / np.sqrt(1 - 0.15))
lgd_z = norm.cdf(norm.ppf(0.40) - 0.5 * Z)         # kötü ekonomide (Z düşük) LGD yükselir
kayip = rng.binomial(n, p_z) / n * lgd_z
print(f"\nPD = {p_z.mean():.4f}, ort. LGD (kredi başına) = {lgd_z.mean():.4f}, PD x ort. LGD = {p_z.mean()*lgd_z.mean():.5f}")
print(f"Gerçek EL = {kayip.mean():.5f} | temerrüde düşenlerin ort. LGD'si = {(p_z*lgd_z).mean()/p_z.mean():.4f}")
print(f"Korelasyonu yok sayan %99,9 kayıp = {vasicek_q(0.03,0.15,0.999,lgd_z.mean()):.4f} | simülasyon %99,9 = {np.quantile(kayip,0.999):.4f}")
```

Çıktı:

```text
           urun    PD  LGD       EAD      EL  EL_orani
İhtiyaç kredisi 0.040 0.60  100000.0  2400.0    0.0240
    Kredi kartı 0.060 0.80   35000.0  1680.0    0.0480
   KOBİ kredisi 0.025 0.40 1500000.0 15000.0    0.0100
  Konut kredisi 0.008 0.15 2000000.0  2400.0    0.0012
Portföy EL = 21,480 TL | toplam EAD = 3,635,000 TL | EL oranı = 0.5909%

Başabaş faiz = 0.4344 | risk primi = 0.0344 | yaklaşık PD*LGD*(1+rf) = 0.0336

     n  rho      EL  std_sim  std_formul  VaR999   UL999  vasicek_VaR999
   50 0.00 0.00899  0.00888     0.00891 0.04500 0.03601         0.00900
   50 0.15 0.00906  0.01321     0.01319 0.09900 0.08994         0.07935
 1000 0.00 0.00900  0.00199     0.00199 0.01575 0.00675         0.00900
 1000 0.15 0.00896  0.00998     0.01002 0.07875 0.06979         0.07935
10000 0.00 0.00900  0.00063     0.00063 0.01098 0.00198         0.00900
10000 0.15 0.00900  0.00979     0.00985 0.07803 0.06903         0.07935
Varlık korelasyonu 0,15 -> ortak temerrüt olasılığı 0.000877 (bağımsız olsaydı 0.000400), temerrüt korelasyonu 0.0243

Kontrol, kurumsal PD %1, LGD %40, M 2,5: RW = 82.06% (BCBS CRE99 tablosu: %82,06)
Kontrol, KOBİ (ciro 5 milyon avro), aynı parametreler: RW = 64.35% (tablo: %64,35)
    PD  R_kurum  K_kurum  RW_kurum  K_konut  K_QRRE  K_diger     EL  K_bolu_EL
0.0005   0.2370   0.0157    0.1965   0.0050  0.0012   0.0053 0.0002    69.8708
0.0020   0.2286   0.0351    0.4389   0.0144  0.0038   0.0146 0.0009    39.0173
0.0100   0.1928   0.0739    0.9232   0.0451  0.0138   0.0366 0.0045    16.4119
0.0300   0.1468   0.1028    1.2844   0.0896  0.0309   0.0502 0.0135     7.6111
0.1000   0.1208   0.1545    1.9309   0.1635  0.0671   0.0604 0.0450     3.4327
0.2000   0.1200   0.1906    2.3823   0.2025  0.0944   0.0802 0.0900     2.1176

PD = 0.0301, ort. LGD (kredi başına) = 0.4109, PD x ort. LGD = 0.01236
Gerçek EL = 0.01706 | temerrüde düşenlerin ort. LGD'si = 0.5672
Korelasyonu yok sayan %99,9 kayıp = 0.0941 | simülasyon %99,9 = 0.2133
```

Tablolardan çıkan sonuçlar şunlar. Korelasyonsuz portföyde kredi sayısı 50'den 10.000'e çıkınca %99,9 kayıp %4,5'ten %1,1'e iner; çeşitlendirme çalışır. $\rho = 0{,}15$ iken aynı artış %99,9 kaybı sadece %9,9'dan %7,8'e indirir ve Vasicek değeri olan %7,9'un altına inemez. Simüle edilen standart sapmalar formülle üçüncü ondalığa kadar uyuşur.

Basel tablosunda iki desen göze çarpar. Sermaye PD ile artar ama giderek yavaşlar: PD 400 kat artarken (%0,05'ten %20'ye) kurumsal $K$ sadece 12 kat artar. Sermayenin beklenen kayba oranı ise PD %0,05'te 70, PD %20'de 2'dir. Düşük riskli bir kredinin maliyeti neredeyse tamamen sermaye maliyetidir; yüksek riskli bir kredininki ise beklenen kayıptır. Fiyatlamada sadece EL'ye bakmak, düşük riskli kredileri pahalı sanmaya, yüksek riskli kredileri ise ucuz sanmaya yol açar.

Son deneyde LGD kötü yıllarda yükseliyor. Kredi başına ortalama LGD %41, ama temerrüde düşen kredilerin ortalama LGD'si %57'dir, çünkü temerrütler tam da LGD'nin yüksek olduğu yıllarda yoğunlaşır. PD × ortalama LGD %1,24 verirken gerçek beklenen kayıp %1,71'dir; formül EL'yi %28 eksik gösterir. %99,9 kayıpta fark daha büyüktür: sabit LGD'li Vasicek %9,4, simülasyon %21,3 verir. Downturn LGD'nin neden zorunlu olduğu buradan görülür.

**Kısaca:** korelasyon çeşitlendirmenin sınırını belirler, Basel formülü düzenleyicinin örnek tablosunu birebir verir ve PD ile LGD birlikte hareket ettiğinde hem beklenen hem beklenmeyen kayıp formülün söylediğinden büyüktür.

## Sık görülen sorunlar ve nasıl çözülür?

- **Riski PD'ye bakarak sıralamak.** En yüksek PD'li ürün çoğu zaman kaybın en büyük kaynağı değildir; tutar ve teminat sıralamayı değiştirir. *Çözüm:* ürünleri ve müşterileri EL tutarına ve sermaye tüketimine göre karşılaştır.
- **Limitli ürünlerde bugünkü bakiyeyi EAD saymak.** Zora düşen müşteri limitini çeker; EAD bakiyeden büyüktür. *Çözüm:* CCF ile kullanılmamış limiti EAD'ye ekle; CCF'yi temerrüde düşmüş hesapların verisinden tahmin et.
- **PD, LGD ve EAD'yi farklı temerrüt tanımlarıyla tahmin etmek.** 60 günle tahmin edilmiş bir PD ile 90 günle tahmin edilmiş bir LGD'yi çarpmak tutarsız bir EL verir. *Çözüm:* tek bir temerrüt tanımı belirle ve bütün modellerde aynı tanımı kullan.
- **Bütün kredilerin ortalama LGD'sini kullanmak.** Temerrüt ile LGD birlikte hareket ettiği için EL ve kuyruk kaybı eksik çıkar. *Çözüm:* temerrüde düşmüş kredilerden tahmin edilen, temerrüt sayısıyla ağırlıklandırılmış LGD; sermaye için downturn LGD.
- **Beklenmeyen kaybı normal dağılımla ölçmek.** Kredi kayıpları sağa çarpıktır; "ortalama + 3 standart sapma" kuyruğu küçümser. *Çözüm:* Vasicek kuantili ya da simülasyonla elde edilen kayıp dağılımının kuantili.
- **Küçük portföylerde Basel formülüne güvenmek.** Formül sonsuz küçük kredi varsayar; az sayıda büyük kredisi olan bir portföyde sermayeyi eksik gösterir. *Çözüm:* portföyün kendi kredileriyle Monte Carlo simülasyonu, granülerlik düzeltmesi ve büyük risk limitleri.
- **Eski kaynaklardaki risk ağırlıklarını güncel sanmak.** Basel II tablolarında 1,06 çarpanı vardır ve PD tabanı %0,03'tür. *Çözüm:* güncel Basel III (CRE31) formülleri ve yerel düzenleyicinin kuralları.
- **Temerrüt korelasyonunu küçük diye ihmal etmek.** %2–3'lük bir temerrüt korelasyonu bile kayıp dağılımının kuyruğunu birkaç kat uzatır. *Çözüm:* korelasyonu varlık korelasyonu üzerinden modelle, sonucunu senaryolarla ve stres testleriyle kontrol et.

## Kendini sına

<details><summary>1. Limiti 200.000 TL olan bir şirket kredi hattının 120.000 TL'si kullanılmış. CCF %60, PD %3, LGD %50. EAD ve beklenen kayıp nedir?</summary>

EAD = 120.000 + 0,60 × (200.000 − 120.000) = 120.000 + 48.000 = 168.000 TL. EL = 0,03 × 0,50 × 168.000 = 2.520 TL. Bugünkü bakiyeyle hesaplansaydı EL 1.800 TL çıkardı.
</details>

<details><summary>2. İki portföyün beklenen kaybı aynı: biri 10 büyük kredi, diğeri aynı toplam tutarda 10.000 küçük kredi. Hangisi daha çok sermaye gerektirir?</summary>

10 büyük krediden oluşan portföy. Beklenen kayıp aynıdır, ama az sayıda kredide idiyosenkratik risk çeşitlendirilemez; tek bir büyük temerrüt kaybı sıçratır ve kayıp dağılımının kuyruğu uzar. Basel formülü bu farkı görmez, çünkü sonsuz küçük kredi varsayar; fark Pillar 2'de yoğunlaşma sermayesiyle karşılanır.
</details>

<details><summary>3. Basel formülünde neden Vasicek kuantilinden PD × LGD çıkarılır?</summary>

PD × LGD beklenen kayıptır ve fiyata ve karşılıklara yansıtıldığı varsayılır. Sermaye sadece beklenmeyen kaybı, yani kötü bir yılda kaybın beklenen kaybı aşan kısmını karşılamak içindir. Karşılıklar EL'nin altında kalırsa aradaki fark sermayeden düşülür.
</details>

<details><summary>4. Varlık korelasyonu sıfır olsaydı Basel formülü ne kadar sermaye verirdi? Bu doğru mudur?</summary>

$\rho = 0$ iken koşullu PD $\Phi(\Phi^{-1}(\text{PD})) = \text{PD}$ olur ve $K = \text{LGD} \cdot \text{PD} - \text{PD} \cdot \text{LGD} = 0$ çıkar. Sonsuz büyük ve bağımsız temerrütlü bir portföy için bu doğrudur, çünkü kayıp kesin olarak EL'ye eşittir. Gerçek portföyler ne sonsuz büyüktür ne de bağımsızdır; bu yüzden sıfır korelasyon hiçbir ürün sınıfında kullanılmaz.
</details>

<details><summary>5. PD = %1 ve ρ = 0,12 ise %99,9 güven düzeyindeki koşullu PD yaklaşık kaçtır?</summary>

$\Phi^{-1}(0{,}01) = -2{,}326$; $\sqrt{0{,}12} \times 3{,}090 = 1{,}070$; pay $-1{,}256$; payda $\sqrt{0{,}88} = 0{,}938$; oran $-1{,}339$; $\Phi(-1{,}339) \approx 0{,}090$. Bin yılda bir görülen kötü yılda borçluların yaklaşık %9'u temerrüde düşer, normal bir yılın dokuz katı.
</details>

<details><summary>6. Bir bankanın modeli bütün kredilerin ortalama LGD'sini kullanıyor. Kriz yıllarında teminat değerleri düşüyorsa beklenen kayıp tahmini hangi yönde yanlıdır?</summary>

Aşağı yönde. Temerrütler teminat değerlerinin düştüğü kötü yıllarda yoğunlaştığı için temerrüde düşen kredilerin LGD'si bütün kredilerin ortalamasından yüksektir. Doğru EL, temerrüde düşen kredilerin LGD'siyle hesaplanır; sermaye için downturn LGD kullanılır.
</details>

<details><summary>7. Fonlama maliyetinin %40 olduğu bir ortamda bir banka PD'si %4, LGD'si %60 olan ihtiyaç kredilerini %41 faizle veriyor. Ortalamada kâr eder mi?</summary>

Hayır. Başabaş faiz $1{,}40/(1 - 0{,}04 \times 0{,}60) - 1 = \%43{,}4$'tür. %41 faiz beklenen kaybı karşılamaz; üstelik bu hesaba işletme giderleri ve sermaye maliyeti henüz eklenmemiştir.
</details>

<details><summary>8. Vade düzeltmesi neden vade ile artar ve neden düşük PD'li kredilerde daha güçlüdür?</summary>

Uzun vadeli bir kredide bir yıl içinde temerrüt olmasa bile borçlunun notu düşebilir ve kredinin değeri azalır; vade uzadıkça bu risk büyür. Düşük PD'li bir kredinin riskinin çoğu bu not düşmesinden gelir, çünkü bir yıl içinde temerrüt olasılığı çok küçüktür; yüksek PD'li bir kredinin riski ise büyük ölçüde zaten ilk yıl temerrüt olarak gerçekleşir. Bu yüzden $b$ PD arttıkça küçülür.
</details>

## Kaynaklar

- Basel Committee on Banking Supervision (2005), *An Explanatory Note on the Basel II IRB Risk Weight Functions*; Basel Framework CRE31 (risk ağırlığı fonksiyonları) ve CRE99 (örnek risk ağırlıkları).
- Basel Committee on Banking Supervision (2017), *Basel III: Finalising post-crisis reforms*.
- Vasicek, O. (2002), "The distribution of loan portfolio value", *Risk*, 15(12).
- Merton, R. C. (1974), "On the pricing of corporate debt: the risk structure of interest rates", *Journal of Finance*.
- Gordy, M. B. (2003), "A risk-factor model foundation for ratings-based bank capital rules", *Journal of Financial Intermediation*.
- Gordy, M. B. ve Lütkebohmert, E. (2013), "Granularity adjustment for regulatory capital assessment", *International Journal of Central Banking*.
- Lopez, J. A. (2004), "The empirical relationship between average asset correlation, firm probability of default, and asset size", *Journal of Financial Intermediation*.
- Schuermann, T. (2004), "What do we know about loss given default?", Wharton Financial Institutions Center.
- Altman, E., Resti, A. ve Sironi, A. (2005), *Recovery Risk*, Risk Books.
- Bluhm, C., Overbeck, L. ve Wagner, C. (2010), *Introduction to Credit Risk Modeling*, 2. baskı, CRC Press.
- Baesens, B., Rösch, D. ve Scheule, H. (2016), *Credit Risk Analytics*, Wiley.
- Ong, M. K. (1999), *Internal Credit Risk Models*, Risk Books.
- EBA (2016), *Guidelines on the application of the definition of default* (EBA/GL/2016/07).

## Bu konu neden var?

Bir deprem bölgesine yardım uçağı kalkacak. Uçak en fazla 28 kg taşıyabiliyor ve depoda 16 çeşit malzeme var: su bidonu, çadır, ilaç, jeneratör, aşı soğutucusu... Her malzemenin bir ağırlığı ve sahadaki ekibin verdiği bir önem puanı var. Hangi malzemeleri yüklersek toplam önem en yüksek olur?

16 malzemenin her biri ya yüklenir ya yüklenmez, yani $2^{16} = 65.536$ farklı yükleme planı vardır. Bilgisayar bunların hepsini bir saniyenin altında dener. Ama malzeme sayısı 40 olsaydı plan sayısı yaklaşık 1,1 trilyon olurdu. 80 malzemede ise $10^{24}$'ü aşar: saniyede bir milyar plan deneyen bir bilgisayar bile bunları bitirmek için yaklaşık 38 milyon yıl çalışmak zorunda kalırdı. Bu tür problemlere **kombinatoryal optimizasyon** problemleri denir ve birçoğunda en iyi çözümü garanti eden hızlı bir yöntem bilinmez ([sezgisel aramanın temelleri](#heuristik-temel)).

**Genetik algoritma (GA)**, burada doğadan bir fikir ödünç alır. Bir canlı türü, milyonlarca olası gen kombinasyonunu tek tek denemez. Her nesilde ortama daha iyi uyum sağlayan bireyler daha çok yavru bırakır, yavrular iki ebeveynin genlerini karıştırır ve arada bir küçük kopyalama hataları (mutasyonlar) olur. Nesiller boyunca bu üç basit mekanizma, türü ortama uyumlu hale getirir. GA aynı şeyi çözümlere uygular: bir çözüm **popülasyonu** tutar, iyi çözümleri **seçer**, onları **çaprazlayarak** yeni çözümler üretir ve küçük **mutasyonlar** ekler.

> **Gerçek hayatta:** NASA'nın 2006'da fırlattığı ST5 uydularının anteni insanlar tarafından değil, evrimsel bir algoritma tarafından tasarlandı. Mühendisler antenin uyması gereken koşulları (frekans, yayılım deseni, boyut) yazdı, algoritma binlerce garip görünümlü tel şeklini nesiller boyunca evriltti ve sonunda elle tasarlanandan daha iyi çalışan, kıvrık bir ataç gibi görünen bir anten buldu. Üniversitelerde sınav takvimi hazırlamak, fabrikalarda iş sıralaması yapmak ve ağ tasarımı da GA'nın sık kullanıldığı yerlerdir.

**Kısaca:** genetik algoritma, deneme sayısının astronomik olduğu problemlerde, bir çözüm popülasyonunu seçim, çaprazlama ve mutasyonla nesiller boyunca iyileştirerek "yeterince iyi" (çoğu zaman en iyi) çözümü arar.

## Temel kavramlar: biyolojiden optimizasyona

GA'nın sözlüğü biyolojiden gelir. Her terimi yardım uçağı örneğiyle karşılayalım:

| Biyoloji | GA'daki anlamı | Yardım uçağında |
|---|---|---|
| Birey | Bir aday çözüm | Bir yükleme planı |
| Kromozom | Çözümün kodlanmış hali | 16 haneli bir 0/1 dizisi |
| Gen | Kromozomun bir hanesi | "3. malzeme yüklensin mi?" (1 = evet) |
| Popülasyon | Aynı anda tutulan çözümler | Örneğin 12 farklı plan |
| Uygunluk (fitness) | Çözümün ne kadar iyi olduğu | Yüklenen malzemelerin toplam önem puanı |
| Nesil | Algoritmanın bir turu | Seçim, çaprazlama, mutasyon, yeni popülasyon |

**Kodlama (encoding)** en önemli tasarım kararıdır, çünkü çaprazlama ve mutasyonun ne anlama geldiğini o belirler. "Bu malzeme yüklensin mi?" gibi evet/hayır kararları için 0/1 dizisi doğaldır. Bir şehir turunun sırası gibi problemlerde kromozom bir permütasyon olur (örneğin 3-1-4-2), sürekli parametreler için gerçek sayılar dizisi kullanılır. Kötü bir kodlama, çaprazlamanın iki iyi çözümü birleştirdiğinde anlamsız bir çocuk üretmesine yol açar.

**Uygunluk fonksiyonu** algoritmaya neyi istediğimizi söyleyen tek yerdir. GA problemin ne olduğunu bilmez; sadece iki çözümden hangisinin daha yüksek puan aldığını bilir. Bu yüzden uygunluk fonksiyonu yanlış yazılırsa algoritma yanlış şeyi çok iyi optimize eder.

**Kısaca:** her aday çözüm bir kromozomla kodlanır; uygunluk fonksiyonu her kromozoma bir puan verir ve algoritmanın bildiği tek şey bu puandır.

## Bir nesil, adım adım: festival standı örneği

Önce çok küçük bir örnekle bir nesli elle yürütelim. Bir festivalde limonata standı açıyorsun ve bardak fiyatını 0 ile 31 TL arasında bir tam sayı olarak seçeceksin. Geçen yıllardan şunu biliyorsun: fiyat $x$ TL olduğunda yaklaşık $31 - x$ kişi (yüzlerce kişi) limonata alıyor. Gelir $x \cdot (31 - x)$ olur. Fiyat çok düşükse çok satarsın ama az kazanırsın, çok yüksekse kimse almaz. (Bu problemi türevle hemen çözebiliriz, cevap 15 ya da 16 TL'dir; ama örnek, adımları görmek için seçildi.)

Fiyatı 5 bitlik bir ikili sayıyla kodlayalım: 01101 = 13, 11000 = 24. Rastgele 4 bireylik bir popülasyonla başlayalım:

| Kromozom | Fiyat | Gelir $x(31-x)$ | Rulet payı |
|---|---|---|---|
| 01101 | 13 | 234 | 0,287 |
| 11000 | 24 | 168 | 0,206 |
| 01000 | 8 | 184 | 0,226 |
| 10011 | 19 | 228 | 0,280 |

Ortalama gelir 203,5 ve en iyisi 234.

**1. Değerlendirme.** Her bireyin uygunluğu hesaplandı (tablodaki gelir sütunu).

**2. Seçim.** Ebeveynleri seçmenin iki yaygın yolu vardır. **Rulet tekerleği (fitness-proportional) seçiminde** her bireye uygunluğuyla orantılı bir dilim verilir ve tekerlek her ebeveyn için bir kez çevrilir:

$$p_i = \frac{f_i}{\sum_{j=1}^{N} f_j}$$

**Terimler:**
- $p_i$: $i$. bireyin bir çevirmede seçilme olasılığı.
- $f_i$: $i$. bireyin uygunluğu (burada geliri); negatif olmamalıdır.
- $N$: popülasyondaki birey sayısı; payda tüm uygunlukların toplamıdır (burada 814).

01101'in payı $234/814 = 0{,}287$'dir; 4 çevirmede ortalama $4 \times 0{,}287 = 1{,}15$ kez seçilir, 11000 ise $4 \times 0{,}206 = 0{,}82$ kez. Dikkat edersen en iyi ile en kötü arasındaki fark küçük: uygunluklar birbirine yakın olduğunda rulet neredeyse rastgele seçim yapar. Tersine, bir birey ötekilerden çok iyiyse tekerleğin çoğunu o kaplar ve popülasyonu hızla ele geçirir.

**Turnuva seçiminde** rastgele $k$ birey çekilir ve aralarındaki en iyi ebeveyn olur. $k = 2$ yumuşak, $k = 4$ ya da daha büyüğü sert bir seçimdir. Turnuva sadece sıralamaya baktığı için uygunluğun ölçeğinden etkilenmez; bu yüzden pratikte rulete göre daha çok kullanılır.

**3. Çaprazlama (crossover).** Seçilen iki ebeveyn 01101 (13) ve 10011 (19) olsun. Tek noktalı çaprazlamada rastgele bir kesim noktası seçilir, diyelim 3. genden sonra. Birinci çocuk birinci ebeveynin ilk üç genini ve ikinci ebeveynin son iki genini alır:

- 011|01 ve 100|11 → çocuklar **011|11** = 15 TL (gelir 240) ve **100|01** = 17 TL (gelir 238).

İki ebeveynden hiçbiri 15 TL'yi bilmiyordu, ama birinin "başı" ile diğerinin "sonu" birleşince en iyi fiyat ortaya çıktı. Çaprazlamanın gücü budur: iki iyi çözümün iyi parçalarını bir araya getirmek. İki noktalı çaprazlamada iki kesim noktası arasındaki parça değiş tokuş edilir; **uniform** çaprazlamada her gen için yazı tura atılır. Çaprazlama genellikle %60 ile %90 arasında bir olasılıkla uygulanır; uygulanmazsa çocuk ebeveynin kopyası olur.

**4. Mutasyon.** Her gen küçük bir olasılıkla ($p_m$) tersine çevrilir. Diyelim 01000 (8 TL) kopyalanırken 4. geni çevrildi: **01010** = 10 TL, gelir 210. Mutasyon kötüleştirebilir de: aynı bireyin 1. geni çevrilseydi 11000 = 24 TL ve gelir 168 olurdu. Mutasyonun asıl görevi iyileştirmek değil, **popülasyonda hiç olmayan bir genin ortaya çıkabilmesini** sağlamaktır. Bütün popülasyonda bir genin değeri 0'a sabitlendiyse, çaprazlama ne kadar karıştırırsa karıştırsın o geni bir daha 1 yapamaz; bunu sadece mutasyon yapabilir.

Bir kromozomda ortalama kaç gen değişir? Uzunluk $L$ ve gen başına olasılık $p_m$ ise beklenen sayı $L \cdot p_m$'dir. Yaygın bir başlangıç kuralı $p_m = 1/L$'dir, yani çocuk başına ortalama bir gen. Yardım uçağında $L = 16$ ve $p_m = 0{,}05$ ile çocuk başına ortalama 0,8 gen değişir.

**5. Yeni nesil ve elitizm.** Çocuklar yeni popülasyonu oluşturur. **Elitizmde** bir önceki neslin en iyi bir iki bireyi hiç değiştirilmeden yeni nesle aktarılır; böylece en iyi çözüm şans eseri kaybolmaz. Örnekte en iyi birey 01101 (234) elit olarak kalırsa yeni popülasyon {01111: 240, 10001: 238, 01010: 210, 01101: 234} olur. Ortalama gelir tek nesilde 203,5'ten 230,5'e çıktı ve en iyi fiyat (15 TL) bulundu.

**Kısaca:** bir nesil dört adımdır: uygunluğu hesapla, iyileri daha sık ebeveyn olarak seç, ebeveynlerin genlerini çaprazla, genleri küçük bir olasılıkla mutasyona uğrat; elitizm en iyiyi korur.

## Simülasyon: yardım uçağı

<!-- sim -->

**Grafik nasıl okunur?** Tablodaki her satır bir yükleme planıdır. 16 kutucuk 16 malzemedir (numaraları tablonun altındaki listede); koyu kutu "yükleniyor", açık kutu "yüklenmiyor" demektir. Satırın sonunda planın ağırlığı (28 kg'ı aşıyorsa kırmızı) ve yeşil bir çubukla uygunluğu yazar. Seçim aşamasında "×2" o planın iki kez ebeveyn seçildiğini gösterir, hiç seçilmeyen planlar soluklaşır. Çaprazlama aşamasında çocukların mavi genleri birinci ebeveynden, turuncu genleri ikinci ebeveynden gelir; siyah çizgi kesim noktasıdır. Mutasyon aşamasında tersine çevrilen genler kırmızı çerçevelidir. Alttaki grafikte yeşil çizgi her neslin en iyi planı, mavi çizgi popülasyonun ortalaması, mor kesikli çizgi genetik çeşitlilik ve gri kesikli çizgi mümkün olan en iyi puandır (81).

Bu problemin en iyi çözümü 28 kg'ın tamamını kullanan ve 81 puan getiren tek bir plandır. Puan başına kilo oranına göre en verimli malzemeden başlayıp sığdıkça yükleyen **açgözlü (greedy)** kural 76 puanda kalır: konserveyi alır, sonra 8 kg'lık güneş paneli artık sığmaz ve 4 kg boş kalır. GA'nın denediği plan sayısı (göstergelerden takip edebilirsin) tipik olarak birkaç yüz ile birkaç bindir; 65.536 planın tamamına bakmaz.

Simülasyonun varsayılan ayarlarıyla, 30 farklı tohumda 80'er nesil çalıştırdığımızda şunları gördük:

- **Varsayılan (ceza, turnuva 2, mutasyon %5, 1 elit):** 30 çalıştırmanın 16'sı 81'i buldu (ortanca 51. nesilde); bulamayanların çoğu 79 ya da 80'de kaldı.
- **Kısıt yöntemi onarım:** 30'un 25'i buldu ve ortanca nesil 17'ye indi. Nedenini bir sonraki bölümde anlatıyoruz.
- **Mutasyon sıfır:** hiçbir çalıştırma bulamadı. Çeşitlilik 10. nesilde %3'e indi ve ortalama en iyi puan 64,4'te kaldı. Turnuvayı da 4'e çıkarınca çeşitlilik 10. nesilde tamamen sıfırlandı.
- **Rastgele seçim:** popülasyonun ortalama puanı 34'ten sadece 50'ye çıktı (varsayılanda 69).
- **Popülasyon 24:** 30'un 20'si buldu.

**Kısaca:** simülasyonda seçimin ortalamayı yükselttiğini, mutasyonun çeşitliliği koruduğunu ve kısıtın nasıl ele alındığının sonucu ciddi biçimde değiştirdiğini görebilirsin.

## Kısıtlar: ceza mı, onarım mı?

GA'nın doğal hali kısıtsız arama yapar: çaprazlama ve mutasyon 28 kg'ı aşan bir plan üretebilir. Bu durumda iki yol vardır.

**Ceza (penalty).** Kısıtı ihlal eden çözümü atmak yerine puanını düşürürüz:

$$f(x) = \begin{cases} \text{değer}(x) & \text{ağırlık}(x) \le C \\ \max\big(0,\ \text{değer}(x) - \lambda\,(\text{ağırlık}(x) - C)\big) & \text{aksi halde} \end{cases}$$

**Terimler:**
- $x$: bir yükleme planı (kromozom); değer($x$) yüklenen malzemelerin önem puanı toplamı, ağırlık($x$) kg toplamı.
- $C$: kapasite, burada 28 kg.
- $\lambda$: aşılan her kg için düşülen puan (simülasyonda 3).
- $\max(0, \cdot)$: uygunluğun negatif olmamasını sağlar, çünkü rulet seçimi negatif uygunlukla çalışmaz.

Örneğin 32 kg ve 90 puanlık bir plan $90 - 3 \times 4 = 78$ puan alır. $\lambda$ küçük seçilirse algoritma ağır ama "kârlı" görünen planlara takılır ve en iyi plan kapasiteyi aşan bir plan çıkabilir; büyük seçilirse sınırdaki iyi planlara giden yolu kapatır. Ceza yaklaşımının avantajı, algoritmanın kısıtın iki tarafında da dolaşıp sınıra yaklaşabilmesidir.

**Onarım (repair).** Kısıtı aşan her plan, puan/kg oranı en düşük malzemeler tek tek çıkarılarak kapasiteye indirilir. Böylece popülasyonda hiç geçersiz plan kalmaz ve probleme özgü bilgi (hangi malzeme verimsiz) aramaya eklenmiş olur. Yardım uçağında bu, bulma oranını belirgin şekilde artırdı. Dezavantajı, her problem için ayrı bir onarım kuralı yazmak gerektiği ve kuralın kendisinin aramayı belli bir yöne itmesidir.

Üçüncü bir yol, **kodlamayı kısıtı otomatik sağlayacak şekilde** seçmektir. Örneğin bir şehir turu problemi permütasyonla kodlanır ve sıralama çaprazlaması (order crossover) gibi özel operatörler kullanılırsa her çocuk geçerli bir tur olur; hiçbir şehir iki kez ziyaret edilmez.

**Kısaca:** kısıtlar ceza fonksiyonuyla, onarım kuralıyla ya da kısıtı her zaman sağlayan bir kodlamayla ele alınır; doğru seçim, GA'nın başarısını çoğu zaman parametrelerden daha çok etkiler.

## Keşif ve sömürü: erken yakınsama

Her arama algoritması iki ihtiyaç arasında denge kurar. **Sömürü (exploitation)**, bilinen iyi çözümlerin etrafında daha iyisini aramaktır; **keşif (exploration)** ise hiç bakılmamış bölgelere gitmektir. GA'da seçim sömürüyü, mutasyon ve popülasyon çeşitliliği keşfi temsil eder. Bir dağcı benzetmesiyle: sadece sömüren bir dağcı bulunduğu tepenin zirvesine çıkar ama oranın en yüksek tepe olup olmadığını bilmez; sadece keşfeden bir dağcı ise her yeri dolaşır ama hiçbir zirveye tırmanmaz.

**Seçim baskısı** çok yüksekse (büyük turnuva, küçük popülasyon, mutasyon yok) en iyi birkaç birey birkaç nesil içinde popülasyonu ele geçirir. Herkes birbirinin kopyası olur, çaprazlama aynı şeyi aynı şeyle karıştırır ve arama durur. Buna **erken yakınsama (premature convergence)** denir. Simülasyonda mutasyon sıfır ve turnuva 4 iken çeşitlilik 10 nesilde sıfıra iniyor ve en iyi puan ortalama 60,7'de kalıyordu.

Nasıl önlenir?

- **Mutasyon olasılığını artırmak ya da uyarlamak:** çeşitlilik düştükçe mutasyonu artırmak. Ama çok yüksek mutasyon (simülasyonda %20) GA'yı rastgele aramaya çevirir: 30 çalıştırmanın sadece 7'si en iyiyi buldu.
- **Daha büyük popülasyon:** daha çok çeşitlilik, ama nesil başına daha çok uygunluk hesabı.
- **Daha yumuşak seçim:** turnuva büyüklüğünü 2'de tutmak, rulet yerine sıra (rank) tabanlı seçim.
- **Niş oluşturma (niching) ve fitness sharing:** birbirine çok benzeyen bireylerin uygunluğunu paylaştırıp düşürerek popülasyonun farklı tepelere dağılmasını sağlamak.
- **Yeniden başlatma:** çeşitlilik belli bir eşiğin altına inince en iyiler hariç popülasyonu rastgele yenilemek, ya da algoritmayı farklı tohumlarla birkaç kez çalıştırmak.
- **Ada modeli:** popülasyonu ayrı "adalara" bölüp ara sıra birey göçü yapmak.

**Kısaca:** seçim sömürür, mutasyon keşfeder; seçim baskısı çeşitliliği öldürürse arama erken durur ve bunu mutasyon, popülasyon büyüklüğü, yumuşak seçim, niş oluşturma ya da yeniden başlatmayla önleriz.

## GA neden çalışır, neyi garanti etmez?

John Holland'ın (1975) **şema teoremi** ve Goldberg'in (1989) **yapı taşı hipotezi** GA'nın neden işe yaradığını şöyle açıklar: kromozomun kısa ve birbirine yakın gen grupları ("yapı taşları", örneğin "ilaç ve aşı soğutucusu birlikte yüklü") iyi uygunlukla ilişkiliyse, seçim bu grupları taşıyan bireyleri çoğaltır ve çaprazlama farklı bireylerdeki iyi yapı taşlarını birleştirir. Bu açıklama sezgi verir ama tartışmalıdır: kesim noktası yapı taşlarını bölebilir ve gerçek problemlerde genler arasındaki etkileşim bu kadar düzenli değildir.

Kaynaklar burada farklı tonlarda konuşur. GA ve tavlama benzetimi (simulated annealing) üzerine yazılmış bazı tanıtım metinleri bu yöntemlerin "global optimumu bulduğunu" söyler. Murphy (Machine Learning: A Probabilistic Perspective, 11.3.2. bölüm) bunun sadece gerçekçi olmayan varsayımlar altında (sonsuz uzun çalıştırma gibi) doğru olduğunu hatırlatır; pratikte bu yöntemler iyi bir çözüm bulur ama en iyisi olduğunu kanıtlayamaz. Wolpert ve Macready'nin (1997) **bedava öğle yemeği yok (no free lunch)** teoremi de şunu söyler: tüm olası problemler üzerinden ortalama alındığında hiçbir arama algoritması diğerinden iyi değildir. Bir GA'nın başarısı, kodlama, operatörler ve uygunluk fonksiyonu aracılığıyla probleme ne kadar bilgi taşıdığına bağlıdır.

Bu yüzden önemli bir pratik kural: **problem için kesin bir yöntem varsa önce onu kullan.** Yardım uçağı problemi (0/1 sırt çantası problemi) [dinamik programlama](#dynamic-programming) ya da [tam sayılı programlama](#integer-programming) ile kesin ve çok hızlı çözülür. Doğrusal bir problem [doğrusal programlama](#linear-programming) ile, türevi alınabilen ve dışbükey bir problem [gradyan yöntemleriyle](#optimizasyon) çözülür. GA'nın yeri; uygunluğun bir kara kutu (simülasyon, başka bir programın çıktısı) olduğu, türev alınamadığı, kısıtların karmaşık olduğu ya da kesin çözücülerin ölçeklenmediği problemlerdir.

**Kısaca:** GA iyi yapı taşlarını birleştirerek çalışır ama en iyi çözümü garanti etmez; kesin bir yöntem varsa önce o denenmeli, GA kara kutu ve düzensiz problemler için saklanmalıdır.

## Evrimsel hesaplama ailesi

GA, **evrimsel hesaplama** adlı geniş bir ailenin en bilinen üyesidir. Diğerleri aynı popülasyon fikrini farklı biçimlerde kullanır:

**Diferansiyel evrim (DE, Storn ve Price, 1997).** Sürekli parametreler için çok etkili ve basit bir yöntemdir. Her birey için popülasyondan rastgele üç farklı birey seçilir ve bir "mutant" oluşturulur:

$$v = x_{r_1} + F \cdot (x_{r_2} - x_{r_3})$$

**Terimler:**
- $x_{r_1}, x_{r_2}, x_{r_3}$: popülasyondan rastgele seçilmiş üç farklı bireyin parametre vektörleri.
- $x_{r_2} - x_{r_3}$: iki bireyin farkı; popülasyon dağınıkken büyük, toplanınca küçük olur, böylece adım boyu kendiliğinden ayarlanır.
- $F$: ölçek katsayısı, tipik olarak 0,5 ile 1 arası.
- $v$: mutant vektör; sonra mevcut bireyle her parametre için $CR$ olasılığıyla çaprazlanır ve ortaya çıkan deneme bireyi mevcut bireyden iyiyse onun yerini alır.

Sayısal örnek: $x_{r_1} = (2, 1)$, $x_{r_2} = (3, 4)$, $x_{r_3} = (1, 3)$ ve $F = 0{,}8$ ise $v = (2, 1) + 0{,}8 \cdot (2, 1) = (3{,}6;\ 1{,}8)$.

Python bölümündeki deneyde, binlerce yerel minimumu olan 5 boyutlu Rastrigin fonksiyonunda (en iyi değer 0), türev kullanan L-BFGS-B yöntemi 20 rastgele başlangıçtan en iyi 10,94 bulurken (ortanca 48,75), SciPy'ın `differential_evolution` fonksiyonu 20 tohumun 19'unda tam 0'ı buldu. Yerel yöntem bulunduğu çukurun dibine iner ve orada kalır; popülasyon temelli DE ise çukurlar arasında atlayabilir.

**CMA-ES (Hansen).** Popülasyonu çok değişkenli bir normal dağılımdan örnekler ve iyi bireylere bakarak dağılımın ortalamasını ve kovaryans matrisini günceller; zamanla arama yönlerini "öğrenir". Sürekli ve kötü koşullu problemlerde en güçlü kara kutu yöntemlerinden biridir.

**Genetik programlama (GP, Koza).** Kromozom bir program ya da formül ağacıdır; örneğin veriden $x^2 + \sin(x)$ gibi bir formülü bulmaya çalışan sembolik regresyon.

**Evrim stratejileri (ES).** Gerçek sayılı vektörler ve normal dağılımlı mutasyonlar kullanır; mutasyon adım boyunun kendisi de evrilir. CMA-ES bu ailenin gelişmiş halidir.

**Kısaca:** ikili kararlar için GA, sürekli parametreler için DE ve CMA-ES, formül ya da program aramak için genetik programlama kullanılır; hepsi popülasyon, seçim ve değişim fikrini paylaşır.

## Makine öğrenmesinde GA

**Özellik seçimi.** Kromozom, her özelliğin modele girip girmediğini gösteren bir 0/1 dizisidir ve uygunluk çapraz doğrulama skorudur. 50 özellikte $2^{50}$ alt küme olduğu için hepsini denemek mümkün değildir ve GA ileri ya da geri adımlı seçime ([özellik seçimi](#ozellik-secimi)) bir alternatif sunar. Ama bir tuzak vardır: GA binlerce alt kümeyi aynı çapraz doğrulama skoruna göre yarıştırdığı için skor iyimser hale gelir, yani seçim sürecinin kendisi aşırı öğrenir. Çözüm, seçimi iç içe çapraz doğrulamanın içinde yapmak ya da seçimden hiç etkilenmemiş bir test kümesinde son ölçümü almaktır.

**Hiperparametre arama.** Kromozom hiperparametrelerin bir listesidir ([hiperparametre optimizasyonu](#hiperparametre)). Optuna'nın `NSGAIISampler`'ı (çok amaçlı bir GA) ve TPOT kütüphanesi bu fikri kullanır. Ancak her uygunluk hesabı bir model eğitimi demek olduğu için, bütçe kısıtlıyken Bayesçi optimizasyon ([bayesian-opt](#bayesian-opt)) genellikle daha az deneme ile iyi sonuç verir.

**Sinir ağı mimarisi arama ve nöroevrim.** Ağın yapısını ya da ağırlıklarını evriltmek (NEAT gibi). Pekiştirmeli öğrenme problemlerinde evrim stratejileri gradyan tabanlı yöntemlere rakip olabildiği için yeniden ilgi görmüştür.

**Çok amaçlı optimizasyon.** Yardım uçağında hem önemi en yüksek hem ağırlığı en düşük planı istiyorsak tek bir "en iyi" yoktur, bir **Pareto cephesi** vardır. NSGA-II gibi çok amaçlı GA'lar tek çalıştırmada bu cephedeki birçok çözümü bulur; karar verici aralarından seçer.

**Kısaca:** ML'de GA özellik seçimi, hiperparametre arama, mimari arama ve çok amaçlı problemlerde kullanılır; özellik seçiminde seçim sürecinin aşırı öğrenmesine karşı iç içe doğrulama şarttır.

## Python ile

```python
import numpy as np, pandas as pd, itertools
from scipy.optimize import differential_evolution, minimize

# 1) El örneği: festival standı bilet fiyatı x (0-31 TL, 5 bit), gelen kişi 31 - x, gelir x(31 - x)
rev = lambda x: x * (31 - x)
pop = ['01101', '11000', '01000', '10011']
f = np.array([rev(int(b, 2)) for b in pop])
print(pd.DataFrame({'chromosome': pop, 'price': [int(b, 2) for b in pop], 'revenue': f, 'roulette share': (f / f.sum()).round(3)}))
kids = ['01101'[:3] + '10011'[3:], '10011'[:3] + '01101'[3:], '01010']   # 3. gen sonrasından kesim; 01000 -> 01010 mutasyon
print('children:', [(k, int(k, 2), rev(int(k, 2))) for k in kids])

# 2) Yardım uçağı: 16 malzeme, en fazla 28 kg
names = ['water drum', 'tent', 'first aid kit', 'blankets', 'generator', 'canned food', 'radio', 'water purifier', 'baby food',
         'torches', 'heater', 'medicine', 'portable toilet', 'water pump', 'solar panel', 'vaccine cooler']
w = np.array([5, 8, 2, 3, 12, 4, 1, 3, 2, 1, 6, 1, 9, 9, 8, 2]); v = np.array([10, 9, 9, 5, 14, 6, 7, 8, 6, 4, 8, 8, 5, 7, 11, 13]); CAP = 28
B = np.array(list(itertools.product([0, 1], repeat=16)), dtype=np.int8)       # 65.536 plan
ok = B @ w <= CAP
V = np.where(ok, B @ v, -1); best_plan = B[V.argmax()]
print('feasible plans:', ok.sum(), '| best value:', V.max(), '| plans within 2 points of it:', (V >= V.max() - 2).sum())
print('best plan:', [names[j] for j in np.flatnonzero(best_plan)], best_plan @ w, 'kg')
order = np.argsort(-v / w); load = np.zeros(16, int)
for j in order:
    if (load @ w) + w[j] <= CAP: load[j] = 1
print('greedy by value per kg:', load @ v, 'points,', load @ w, 'kg | differs from best: takes', [names[j] for j in np.flatnonzero(load > best_plan)],
      'instead of', [names[j] for j in np.flatnonzero(best_plan > load)])

def ga(rng, n=12, gens=80, pc=0.8, pm=0.05, elite=1, k=2, repair=False):
    ratio_order = np.argsort(v / w)                                            # onarımda önce çıkarılacaklar
    def fix(b):
        b = b.copy()
        for j in ratio_order:
            if b @ w <= CAP: break
            b[j] = 0
        return b
    def fitness(P):
        W, V = P @ w, P @ v
        return np.where(W <= CAP, V, np.maximum(0, V - 3 * (W - CAP)))
    P = (rng.random((n, 16)) < 0.35).astype(int)
    if repair: P = np.array([fix(b) for b in P])
    best, found_at = 0, None
    for g in range(gens):
        F = fitness(P); idx = np.argsort(-F); P, F = P[idx], F[idx]
        if F[0] > best: best = F[0]
        if best == 81 and found_at is None: found_at = g
        def pick():                                                             # k bireylik turnuva
            c = rng.integers(0, n, k); return P[c[np.argmax(F[c])]]
        kids = []
        while len(kids) < n - elite:
            a, b = pick(), pick()
            if rng.random() < pc:
                cut = rng.integers(1, 16); a, b = np.r_[a[:cut], b[cut:]], np.r_[b[:cut], a[cut:]]
            kids += [a, b]
        kids = np.array(kids[:n - elite])
        kids = np.where(rng.random(kids.shape) < pm, 1 - kids, kids)            # bit çevirme mutasyonu
        if repair: kids = np.array([fix(b) for b in kids])
        P = np.vstack([P[:elite], kids])
    return best, found_at

rows = []
for name, kw in [('penalty', {}), ('repair', {'repair': True}), ('penalty, no mutation', {'pm': 0}),
                 ('penalty, no elitism', {'elite': 0}), ('penalty, population 24', {'n': 24})]:
    res = [ga(np.random.default_rng(s), **kw) for s in range(100)]
    hits = [g for b, g in res if g is not None]
    rows.append([name, sum(b == 81 for b, _ in res), np.median(hits) if hits else None, np.mean([b for b, _ in res])])
pd.set_option('display.width', 120); pd.set_option('display.max_columns', 10)
print(pd.DataFrame(rows, columns=['setting', 'runs reaching 81 (of 100)', 'median generation', 'mean best']).round(1))

# 3) Sürekli problem: 5 boyutlu Rastrigin (çok sayıda yerel minimum, en iyisi 0)
rastrigin = lambda x: 10 * len(x) + np.sum(x ** 2 - 10 * np.cos(2 * np.pi * x))
rng = np.random.default_rng(0)
local = [minimize(rastrigin, rng.uniform(-5.12, 5.12, 5), method='L-BFGS-B').fun for _ in range(20)]
de = [differential_evolution(rastrigin, [(-5.12, 5.12)] * 5, seed=s, tol=1e-8).fun for s in range(20)]
print(f'L-BFGS-B from 20 random starts: best {min(local):.2f}, median {np.median(local):.2f}')
print(f'differential evolution, 20 seeds: best {min(de):.2f}, median {np.median(de):.2f}, reached 0 in {sum(d < 1e-6 for d in de)} of 20')
```

Çıktı:

```
  chromosome  price  revenue  roulette share
0      01101     13      234           0.287
1      11000     24      168           0.206
2      01000      8      184           0.226
3      10011     19      228           0.280
children: [('01111', 15, 240), ('10001', 17, 238), ('01010', 10, 210)]
feasible plans: 14090 | best value: 81 | plans within 2 points of it: 3
best plan: ['water drum', 'first aid kit', 'blankets', 'radio', 'water purifier', 'baby food', 'torches', 'medicine', 'solar panel', 'vaccine cooler'] 28 kg
greedy by value per kg: 76 points, 24 kg | differs from best: takes ['canned food'] instead of ['solar panel']
                  setting  runs reaching 81 (of 100)  median generation  mean best
0                 penalty                         56               38.0       80.0
1                  repair                         73               19.0       80.4
2    penalty, no mutation                          0                NaN       64.0
3     penalty, no elitism                         55               45.0       80.0
4  penalty, population 24                         90               21.5       80.8
L-BFGS-B from 20 random starts: best 10.94, median 48.75
differential evolution, 20 seeds: best 0.00, median 0.00, reached 0 in 19 of 20
```

Kodun önemli noktaları: el örneği sadece bir neslin sayılarını doğrular. Yardım uçağı bölümü önce 65.536 planın hepsine bakarak en iyi değeri (81) ve açgözlü kuralın 76 puanda neden kaldığını bulur, sonra sıfırdan yazılmış bir GA'yı beş farklı ayarla 100'er kez çalıştırır. Sonuçlar simülasyondakine benzer ama birebir aynı değildir, çünkü rastgele sayı üreteçleri ve 100'e karşı 30 çalıştırma farklıdır: onarım ve büyük popülasyon bulma oranını artırıyor, mutasyonsuz GA hiçbir zaman 81'e ulaşamıyor. Son bölüm, yerel bir yöntem ile diferansiyel evrimi çok tepeli bir fonksiyonda karşılaştırır. Gerçek projelerde GA'yı sıfırdan yazmak yerine DEAP, PyGAD ya da pymoo gibi kütüphaneler kullanılır; ama yukarıdaki 30 satır algoritmanın içinde gizli bir şey olmadığını gösterir.

## Sık görülen sorunlar ve nasıl çözülür?

**Erken yakınsama: popülasyon birkaç nesilde birbirinin kopyası oluyor.** Genetik çeşitliliği izle. *Çözüm:* mutasyonu artırmak ya da çeşitlilik düşünce uyarlamak, popülasyonu büyütmek, turnuvayı küçültmek, niş oluşturma ya da yeniden başlatma.

**GA rastgele arama gibi davranıyor, ortalama yükselmiyor.** Seçim baskısı çok düşük ya da mutasyon çok yüksek. *Çözüm:* turnuva seçimi kullanmak, mutasyonu $1/L$ civarına indirmek, elitizmi açmak.

**En iyi çözüm kısıtı ihlal ediyor.** Ceza katsayısı çok küçük. *Çözüm:* cezayı büyütmek, onarım operatörü yazmak ya da kısıtı her zaman sağlayan bir kodlama seçmek.

**Çaprazlama anlamsız çocuklar üretiyor.** Örneğin permütasyon kodlamasında tek noktalı çaprazlama aynı şehri iki kez içeren turlar üretir. *Çözüm:* kodlamaya uygun operatör (sıralama çaprazlaması, kısmi eşleştirmeli çaprazlama, takas mutasyonu).

**Uygunluk hesabı çok pahalı.** Her birey bir model eğitimi ya da uzun bir simülasyonsa GA binlerce hesap ister. *Çözüm:* daha önce görülen kromozomları önbellekte tutmak, uygunluğu paralel hesaplamak, ucuz bir vekil model (surrogate) kullanmak ya da bütçe kısıtlıysa Bayesçi optimizasyona geçmek.

**Sonuçlar çalıştırmadan çalıştırmaya çok değişiyor.** GA rastgele bir yöntemdir. *Çözüm:* birden çok tohumla çalıştırıp en iyi, ortanca ve en kötü sonucu raporlamak; yöntemleri karşılaştırırken aynı tohumları ve aynı değerlendirme bütçesini kullanmak ([metaheuristikleri karşılaştırmak](#metaheuristik-uygulama)).

**Kesin bir yöntem varken GA kullanmak.** Sırt çantası, atama ya da doğrusal problemler için kesin çözücüler hem daha hızlı hem garantilidir. *Çözüm:* önce problemi tanımak; dinamik programlama, tam sayılı programlama ya da OR-Tools gibi bir çözücü işe yarıyorsa onu kullanmak.

**Kısaca:** GA'nın tipik sorunları erken yakınsama, zayıf seçim baskısı, kısıt ihlali, koda uymayan operatörler, pahalı uygunluk ve değişken sonuçlardır; her birinin bilinen bir çaresi vardır.

## Kendini sına

<details><summary>1. Uygunlukları 10, 20, 30 ve 40 olan dört bireyde rulet seçimiyle 40'lık bireyin bir çevirmede seçilme olasılığı nedir? 4 çevirmede ortalama kaç kez seçilir?</summary>

$40/100 = 0{,}4$. Dört çevirmede ortalama $4 \times 0{,}4 = 1{,}6$ kez.
</details>

<details><summary>2. Ebeveynler 110010 ve 001101, kesim noktası 2. genden sonra. Tek noktalı çaprazlamanın iki çocuğu nedir?</summary>

11|0010 ve 00|1101 → çocuklar **11**1101 ve **00**0010, yani 111101 ve 000010.
</details>

<details><summary>3. Kromozom uzunluğu 50 ve gen başına mutasyon olasılığı 0,02. Bir çocukta ortalama kaç gen değişir? Hiç gen değişmeme olasılığı nedir?</summary>

Ortalama $50 \times 0{,}02 = 1$ gen. Hiç değişmeme olasılığı $0{,}98^{50} \approx 0{,}364$.
</details>

<details><summary>4. Popülasyondaki her bireyin 5. geni 0. Mutasyon olasılığı sıfırsa 5. gen hiç 1 olabilir mi? Neden?</summary>

Olamaz. Çaprazlama sadece ebeveynlerde var olan genleri karıştırır; bütün ebeveynlerde 5. gen 0 olduğu için hiçbir çocukta 1 olamaz. Bunu sadece mutasyon değiştirebilir.
</details>

<details><summary>5. Ceza katsayısı λ = 1 olan bir sırt çantası GA'sı, kapasiteyi 3 kg aşan ve 95 puan getiren bir planı en iyi çözüm olarak döndürüyor. Kapasite içindeki en iyi plan 90 puan. Ne oldu, ne yapmalı?</summary>

Cezalı uygunluk $95 - 1 \times 3 = 92$ ve bu, 90 puanlık geçerli plandan yüksek; ceza kısıtı ihlal etmeyi kârlı bırakıyor. λ'yı büyütmek (örneğin aşılan kg başına en yüksek puan/kg oranından fazla), onarım operatörü eklemek ya da sonuç olarak sadece geçerli planlar arasındaki en iyiyi döndürmek gerekir.
</details>

<details><summary>6. Problemin türevi alınabilen dışbükey bir fonksiyon. GA mı kullanmalı, gradyan inişi mi?</summary>

Gradyan inişi (ya da başka bir dışbükey optimizasyon yöntemi). Dışbükey bir fonksiyonda yerel minimum global minimumdur ve gradyan yöntemleri onu çok daha az fonksiyon hesabıyla, garantili olarak bulur. GA burada gereksiz yere yavaştır.
</details>

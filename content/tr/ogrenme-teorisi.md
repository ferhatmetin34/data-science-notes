## Bu konu neden var?

Bir modeli 1.000 örnekle eğittin ve test setinde %3 hata yaptı. Yarın gelecek yeni müşterilerde de aşağı yukarı %3 hata yapacağına neden inanıyoruz? Aslında bu hiç de kendiliğinden belli bir şey değil. Elimizde sonlu sayıda örnek var ve bunlardan, henüz hiç görmediğimiz bir dünya hakkında hüküm veriyoruz. Bu konu, bu hükmün **ne zaman ve ne kadar** güvenilir olduğunu anlamaya çalışan alanın, yani **istatistiksel öğrenme teorisinin** temel fikirlerini anlatıyor.

Bu fikirleri anlamak için bir öğrenciyi düşünelim. Öğrenci 20 deneme sınavı çözmüş ve hepsinde yüksek not almış. Gerçek sınavda da başarılı olacak mı? Bunun cevabı üç şeye bağlı. Birincisi, kaç deneme çözdüğüne: 2 denemedeki başarı şans olabilir, 200 denemedeki başarı pek şans olamaz. İkincisi, denemelerin gerçek sınava benzeyip benzemediğine. Üçüncüsü ve en ilginci, öğrencinin konuyu **anlayarak mı, ezberleyerek mi** çalıştığına: soruların cevaplarını ezberleyen bir öğrenci aynı denemelerde kusursuz görünür ama yeni sorularda çuvallar. Öğrenme teorisi bu üç sezgiyi sayılara döker: veri miktarı, eğitim ve test verisinin aynı kaynaktan gelmesi ve modelin "ezberleme kapasitesi".

Bu sayfadaki sonuçların çoğu kaba üst sınırlardır ve pratikte doğrudan hesap makinesine girilecek sayılar olarak kullanılmaz. Ama verdikleri sezgiler her gün işe yarar: aynı validation setinde 1.000 model denemenin neden tehlikeli olduğunu, karmaşık modellerin neden daha çok veri istediğini ve test setinin neden yalnızca bir kez kullanılması gerektiğini bu sayfanın sonunda net biçimde göreceksin.

> **Gerçek hayatta:** Kaggle yarışmalarında katılımcılar herkese açık sıralama tablosuna (public leaderboard) bakarak yüzlerce deneme yapar. Yarışma bitip sonuçlar gizli test setinde hesaplandığında sıralamanın büyük ölçüde değiştiği, tabloda zirvede olanların gerilere düştüğü çok sık görülür; buna "leaderboard shake-up" denir. Sebebi bu sayfanın ana konusudur: aynı veri üzerinde çok sayıda model denemek, o veride şans eseri iyi görünen modeli seçmek demektir.

**Kısaca:** öğrenme teorisi, "eğitimde ya da testte gördüğüm başarı yeni veride de geçerli olacak mı?" sorusuna veri miktarı ve model esnekliği üzerinden cevap arar.

## Önce iki kavram: gerçek hata ve gözlenen hata

Bu sayfada iki hata kavramını sürekli ayırmamız gerekecek. **Gerçek hata** ($R$), modelin dünyadaki bütün olası örneklerde, yani bugün ve gelecekte karşılaşacağı tüm müşterilerde yapacağı hata oranıdır. Bunu hiçbir zaman tam olarak bilemeyiz, çünkü bütün dünyayı göremeyiz. **Gözlenen hata** ($\hat R$, "R şapka") ise elimizdeki $n$ örnekte saydığımız hata oranıdır: 1.000 test örneğinden 30'unu yanlış bildiyse $\hat R = 0{,}03$. Gözlenen hata, gerçek hatanın bir tahminidir; tıpkı 1.000 kişilik bir anketin, bütün ülkenin fikrinin bir tahmini olması gibi.

İkisi arasındaki farka **generalization gap** (genelleme açığı) denir. Bu sayfanın bütün sonuçları, bu açığın ne kadar büyük olabileceğiyle ilgilidir.

**Kısaca:** gerçek hata bilmek istediğimiz, gözlenen hata ise ölçebildiğimiz şeydir; aradaki fark genelleme açığıdır.

## Tek bir model için: Hoeffding eşitsizliği

Önce en kolay durumdan başlayalım. Elimizde **önceden seçilmiş tek bir model** var ve onu, eğitimde hiç kullanılmamış $n$ test örneğinde ölçüyoruz. Gözlenen hata gerçek hatadan ne kadar sapabilir?

Bunu bir anket gibi düşünebilirsin. Seçmenlerin gerçekte %40'ı bir partiyi destekliyorsa, rastgele 10 kişiye sorduğunda %20 ya da %60 bulman pek şaşırtıcı olmaz. 1.000 kişiye sorduğunda ise %35'in altına ya da %45'in üstüne çıkman çok zordur. Örnek büyüdükçe gözlenen oran gerçeğe yaklaşır. Hoeffding eşitsizliği bunun **ne kadar hızlı** olduğunu söyler: büyük bir sapma görme olasılığı, örnek sayısı arttıkça üstel olarak, yani çok hızlı biçimde küçülür.

$$P\big(|R - \hat R| > \varepsilon\big) \le 2\, e^{-2 n \varepsilon^2}$$

**Terimler:**
- $R$: modelin gerçek hata oranı (bilinmiyor).
- $\hat R$: $n$ test örneğinde gözlenen hata oranı.
- $|R - \hat R|$: ikisi arasındaki fark, yani ölçümümüzün ne kadar yanıldığı.
- $\varepsilon$ (epsilon): kabul edebileceğimiz sapma payı, örneğin 0,05 yani 5 puan.
- $P(\ldots)$: sapmanın bu paydan büyük çıkma olasılığı. Eşitsizlik bu olasılık için bir **üst sınır** verir: "en fazla şu kadar".
- $n$: test örneği sayısı. Üsteki $-2n\varepsilon^2$ terimi, $n$ büyüdükçe sınırın hızla küçüldüğünü gösterir.
- $e$: doğal logaritmanın tabanı (yaklaşık 2,718). $e^{-x}$, $x$ büyüdükçe 0'a hızla yaklaşan bir sayıdır.

**Elle örnek.** $n = 1.000$ test örneği ve $\varepsilon = 0{,}05$ alalım. Üs: $2 \cdot 1000 \cdot 0{,}05^2 = 5$. Sınır: $2 e^{-5} = 2 \cdot 0{,}0067 = 0{,}013$. Yani gözlenen hatanın gerçek hatadan 5 puandan fazla sapma olasılığı en fazla %1,3; başka bir deyişle en az %98,7 olasılıkla 5 puandan daha yakınız.

Formülü tersine de kullanabiliriz: "$\pm\varepsilon$ hassasiyet ve $1 - \delta$ güven için kaç test örneği gerekir?" Sınırı $\delta$'ya eşitleyip $n$'yi çekersek:

$$n \ge \frac{\ln(2/\delta)}{2\varepsilon^2}$$

Burada $\delta$ (delta) kabul ettiğimiz şanssızlık riskidir; $\delta = 0{,}05$, "%5 ihtimalle şanssız bir test seti gelebilir, bunu kabul ediyorum" demektir. $\ln$ doğal logaritmadır. Örneğin $\pm 2$ puan hassasiyet ($\varepsilon = 0{,}02$) ve %95 güven ($\delta = 0{,}05$) için: $\ln 40 = 3{,}69$, $2 \cdot 0{,}02^2 = 0{,}0008$, $n \ge 3{,}69 / 0{,}0008 \approx$ **4.612** test örneği. Hassasiyeti iki katına çıkarmak ($\varepsilon$'yi yarıya indirmek) gereken örnek sayısını dört katına çıkarır, çünkü $\varepsilon$ formülde karesiyle yer alıyor.

Bu sınırın çok önemli bir şartı var: model, test verisine bakılmadan **önceden seçilmiş** olmalı. Sorun, modeli aynı veriye bakarak seçtiğimiz anda başlıyor.

**Kısaca:** önceden seçilmiş tek bir model için, test örneği çoğaldıkça gözlenen hata gerçek hataya hızla yaklaşır; $\pm 2$ puanlık hassasiyet için birkaç bin örnek gerekir.

## Çok sayıda model: şanslı modelin tuzağı ve union bound

Şimdi gerçek hayata dönelim. Genellikle tek bir model değil, onlarca hiperparametre kombinasyonu deneriz ve validation setinde en iyi görüneni seçeriz. Bunun neden tehlikeli olduğunu bir yazı-tura deneyiyle görebiliriz. Bir salona 1.000 kişi topla ve her birine 10 kez yazı-tura attır. Hiç kimsenin özel bir yeteneği olmasa bile, 10 atışın 10'unda da tura gelme olasılığı $1/1024$ olduğu için, salondaki birinin bunu başarması beklenir. O kişiyi "tura atma şampiyonu" ilan edip bir daha attırırsan, büyük ihtimalle ortalama bir sonuç alırsın. Çok sayıda model denediğinde en iyi görünen model de çoğu zaman o şanslı kişidir.

Sayılarla: gerçek doğrulukları hepsi %50 olan (yani yazı-turadan farksız) 200 modeli 1.000 örneklik aynı validation setinde ölçersen, en iyisi şans eseri yaklaşık %54–55 doğruluk gösterir. Validation skoru, seçtiğimiz modelin gerçek başarısını 4–5 puan abartıyor; üstelik bu modelin hiçbir gerçek başarısı yok.

Bunun ne kadar büyük olabileceğini hesaplamak için **union bound** denen çok basit bir kuraldan yararlanırız: birkaç kötü olaydan **en az birinin** gerçekleşme olasılığı, her birinin olasılıklarının toplamından büyük olamaz. Bir piyango çekilişinde 1.000 bilet alırsan, en az birinin kazanma olasılığı tek bir biletinkinin 1.000 katını geçemez. Burada "kötü olay", bir modelin validation skorunun gerçeğinden $\varepsilon$'dan fazla sapmasıdır. $|\mathcal H|$ tane modelin her biri için bu olasılık en fazla $2e^{-2n\varepsilon^2}$ olduğuna göre:

$$P\big(\text{en az bir modelde } |R(h) - \hat R(h)| > \varepsilon\big) \le 2|\mathcal H|\, e^{-2n\varepsilon^2} \quad\Rightarrow\quad \varepsilon = \sqrt{\frac{\ln|\mathcal H| + \ln(2/\delta)}{2n}}$$

**Terimler:**
- $\mathcal H$: denediğimiz bütün modellerin kümesi (hypothesis class, "aday modeller ailesi"); $h$ bu kümeden bir model.
- $|\mathcal H|$: kümedeki model sayısı, örneğin 1.000 hiperparametre kombinasyonu.
- $R(h)$, $\hat R(h)$: $h$ modelinin gerçek ve gözlenen hatası.
- $2|\mathcal H| e^{-2n\varepsilon^2}$: tek modeldeki sınırın model sayısıyla çarpılmış hali (union bound).
- Sağdaki $\varepsilon$: bu olasılığı $\delta$'ya eşitleyip çözünce elde ettiğimiz, **bütün modeller için aynı anda** geçerli hassasiyet.

$n = 1.000$ ve $\delta = 0{,}05$ için garanti edilen hassasiyet:

| Denenen model sayısı $\lvert\mathcal H\rvert$ | 1 | 1.000 | 1.000.000 |
|---|---|---|---|
| $\varepsilon$ | ±4,3 puan | ±7,3 puan | ±9,4 puan |

İlk sütunu hesaplayalım: $\ln 1 = 0$, $\ln 40 = 3{,}69$; $\sqrt{3{,}69 / 2000} = 0{,}043$. İkinci sütunda $\ln 1000 = 6{,}91$ eklenir: $\sqrt{10{,}60/2000} = 0{,}073$.

Tabloda iki ders var. Kötü haber: aynı validation setinde 1.000 kombinasyon denediysen, en iyisinin skoru gerçek performansını 4,3 değil 7,3 puana kadar abartıyor olabilir. Bu, istatistikteki [çoklu test](#coklu-test) problemiyle aynı şeydir. İyi haber: model sayısı formüle logaritmasıyla giriyor. Model sayısını 1.000 katına çıkarmak, hassasiyeti 1.000 kat değil, sadece biraz kötüleştiriyor. Pratik sonuç şudur: hiperparametreleri validation setinde seç, son performansı ise **hiç dokunulmamış** bir test setinde yalnızca bir kez ölç ([Cross-validation](#capraz-dogrulama)).

Aşağıdaki simulation'da bunu kendin deneyebilirsin. Modellerin hepsini yazı-turadan farksız yapıp model sayısını artır ve en iyi görünenin nasıl yükseldiğini izle. Sonra bir modelin gerçekten biraz daha iyi olduğu ayarı seç ve onun kalabalığın içinde ne kadar sık kaybolduğunu gör.

<!-- sim:luckylab -->

**Kısaca:** çok sayıda model denediğinde en iyi görünen model kısmen şanslı olandır; union bound bu şansın en fazla ne kadar olabileceğini söyler ve model sayısının etkisi logaritmiktir.

## PAC öğrenme: "büyük ihtimalle, yaklaşık doğru"

Şimdiye kadar elimizdeki bir modelin başarısını ölçmekle ilgilendik. PAC öğrenme ise bir adım geri çekilip daha temel bir soru sorar: **bir öğrenme yöntemine kaç örnek verirsem iyi bir model bulacağından emin olabilirim?**

İsim, cevabın şeklini anlatır: **Probably Approximately Correct**, yani "büyük ihtimalle, yaklaşık doğru". Kelimelerin her biri, neden "kesinlikle doğru" diyemediğimizi açıklıyor. "Approximately correct" (yaklaşık doğru) kısmı, bulduğumuz modelin hatasının sıfır olmak zorunda olmadığını, en fazla $\varepsilon$ olmasının yeteceğini söyler. Sonlu veriyle mükemmel modeli bulmayı bekleyemeyiz, çünkü çok nadir görülen durumları örneklerimizde hiç görmemiş olabiliriz. "Probably" (büyük ihtimalle) kısmı ise bunu her zaman değil, en az $1 - \delta$ olasılıkla garanti ettiğimizi söyler. Çok küçük bir ihtimalle elimize tamamen yanıltıcı bir örnek gelebilir; örneğin bütün örnekler tesadüfen aynı tipte müşterilerden çıkabilir. Bu riski $\delta$ ile sınırlarız.

Bir yöntem, yeterince örnek verildiğinde bu iki şartı sağlayan bir model bulabiliyorsa, ona **PAC öğrenebilir** deriz. Bunu bir restoran müfettişine benzetebiliriz. Müfettiş mutfaktaki bütün yemekleri tadamaz, ama yeterince tabak tadarsa "bu mutfağın yemeklerinin en fazla %5'i kötüdür" yargısına, yanılma payı küçük olacak şekilde varabilir. Kaç tabak tatması gerektiğini PAC sınırı söyler.

**Neden işe yarıyor? Kötü kuralların elenmesi.** En basit durumu düşünelim: aday kurallar arasında hiç hata yapmayan bir kural var ve biz, eğitim örneklerinin hepsini doğru bilen herhangi bir kuralı seçiyoruz. Gerçek hatası $\varepsilon$'dan büyük olan "kötü" bir kuralın şans eseri bütün örnekleri doğru bilme ihtimali nedir? Kötü bir kural her örnekte en az $\varepsilon$ olasılıkla yanılır, yani bir örneği doğru bilme olasılığı en fazla $1 - \varepsilon$'dur. $n$ örneğin **hepsini** doğru bilme olasılığı da en fazla $(1 - \varepsilon)^n$ olur. Örneğin %10 hatalı bir kuralın 30 örneğin hepsini şans eseri doğru bilmesinin olasılığı $0{,}9^{30} = 0{,}042$'dir; yani 30 örnek bu kuralı %96 ihtimalle eler. Bütün kötü kuralların elenmesini istediğimiz için union bound'u tekrar kullanırız ve şu sonuca varırız:

$$n \ge \frac{1}{\varepsilon}\left(\ln|\mathcal H| + \ln\frac{1}{\delta}\right)$$

**Terimler:**
- $n$: gereken eğitim örneği sayısı (sample complexity).
- $\varepsilon$: kabul ettiğimiz en büyük hata. Formülde $1/\varepsilon$ var: hata payını yarıya indirirsen iki kat örnek gerekir, çünkü nadir hataları yakalamak için onları görebilecek kadar çok örneğe ihtiyacın var.
- $|\mathcal H|$: aday kural sayısı. Logaritmasıyla giriyor: aday sayısını iki katına çıkarmak sadece $\ln 2 \approx 0{,}7$ birim, yani $0{,}7/\varepsilon$ ek örnek ister. Bu, "20 soru" oyununa benzer: her evet/hayır sorusu ihtimalleri yarıya indirdiği için bir milyon nesneyi bile 20 soruda bulabilirsin.
- $\delta$: kabul ettiğimiz şanssızlık riski; $\ln(1/\delta)$, riski azalttıkça gereken ek örneği gösterir.

**Elle örnek 1.** 1.000 aday kural, $\varepsilon = 0{,}1$, $\delta = 0{,}05$: $\ln 1000 = 6{,}91$, $\ln 20 = 3{,}00$; $n \ge (6{,}91 + 3{,}00) / 0{,}1 = 99{,}1$, yani yaklaşık **100** örnek. Sağlamasını da yapalım: kötü bir kuralın 100 örneğin hepsinden sağ çıkma olasılığı en fazla $e^{-0{,}1 \cdot 100} = 0{,}000045$; 1.000 kötü kural olsa bile toplamı $0{,}045 < 0{,}05$.

**Elle örnek 2.** 10 tane evet/hayır özelliğin "VE" ile bağlandığı kuralları düşünelim: her özellik için kural "1 olmalı", "0 olmalı" ya da "önemsiz" diyebilir, toplam $3^{10} = 59.049$ aday kural. $\varepsilon = 0{,}05$, $\delta = 0{,}05$: $n \ge (\ln 59049 + \ln 20)/0{,}05 = (10{,}99 + 3{,}00)/0{,}05 \approx$ **280** örnek. 59 bin aday kuralın arasından iyisini sadece 280 örnekle güvenle bulabiliyoruz; bunu mümkün kılan, aday sayısının formüle logaritmasıyla girmesidir.

**Kısaca:** PAC öğrenme, "kaç örnekle, yüksek olasılıkla ve küçük bir hata payıyla iyi bir model bulurum?" sorusunun cevabıdır; gereken örnek sayısı hata payıyla ters orantılı, aday sayısının ise yalnızca logaritmasıyla büyür.

## Sonsuz aileler: VC boyutu

Buraya kadar aday modelleri sayabildik: 1.000 kural, 59.049 kural. Ama gerçek modellerin çoğunda aday sayısı sonsuzdur. Düzlemde bir doğru çizmek için iki sayı seçersin (eğim ve kesişim) ve bunların sonsuz sayıda olası değeri vardır. $\ln|\mathcal H|$ sonsuz olacağı için yukarıdaki formüller işe yaramaz. Esnekliği başka bir yolla ölçmemiz gerekir.

**Sezgi: her şeyi açıklayabilen hiçbir şey açıklamaz.** Her olayı açıklayabilen bir falcı düşün. Yarın yağmur yağarsa "söylemiştim" diyor, yağmazsa "o da bir işaretti". Bu falcı geçmişte hiç yanılmamış gibi görünür, ama geleceği tahmin etmekte hiçbir değeri yoktur. Bir model ailesi de, verdiğin her türlü etiketlemeyi hatasız açıklayabiliyorsa, eğitimdeki başarısı bize hiçbir şey öğretmez; çünkü veri tamamen rastgele olsaydı da aynı başarıyı gösterecekti. **VC boyutu** (Vapnik ve Chervonenkis'in adlarından), bir ailenin bu "her şeyi açıklama" gücünün sınırını ölçer.

**Parçalamak (shatter).** $m$ tane noktayı + ve − olarak etiketlemenin $2^m$ farklı yolu vardır; 3 nokta için 8 yol. Bir model ailesi, bu etiketlemelerin **hepsini** hatasız ayıran bir model bulabiliyorsa, bu noktaları **parçalar** deriz. Ailenin parçalayabildiği en büyük nokta kümesinin büyüklüğüne de onun **VC boyutu** denir. Kabaca söylersek, VC boyutu ailenin "ezberleyebildiği" en fazla nokta sayısıdır.

**Elle kontrol: düzlemde doğrular ve 3 nokta.** Bir üçgenin köşelerine yerleşmiş 3 nokta alalım. Hepsi + ya da hepsi − olan iki etiketleme için, doğruyu bütün noktaların bir tarafına çizmek yeter. Geriye kalan altı etiketlemede bir nokta diğer ikisinden farklı etikete sahiptir ve o noktayı diğer ikisinden ayıran bir doğru her zaman çizilebilir. 8 etiketlemenin 8'i de ayrılabildiği için doğrular bu 3 noktayı parçalar. Şimdi bir karenin köşelerindeki 4 noktayı düşünelim ve çapraz köşelere aynı etiketi verelim: sol üst ve sağ alt +, diğer ikisi −. Tek bir doğruyla + ları bir tarafa, − leri öbür tarafa ayırmak mümkün değildir; bu, [MLP](#mlp) sayfasındaki ünlü XOR problemidir. Aslında düzlemdeki hiçbir 4 nokta doğrularla parçalanamaz, bu yüzden düzlemde doğruların VC boyutu 3'tür.

| Model ailesi | VC boyutu | Neden? |
|---|---|---|
| Sayı doğrusu üzerinde eşik ($x \ge t$ ise +) | 1 | İki noktada "solda +, sağda −" yapılamaz |
| Sayı doğrusu üzerinde aralık | 2 | Üç noktada "+ − +" yapılamaz |
| Düzlemde doğrular | 3 | Üçgendeki 3 noktayı parçalar, 4 noktada XOR yapılamaz |
| $d$ özellikli doğrusal sınıflandırıcı | $d + 1$ | Kabaca parametre sayısı kadar |
| Eksenlere paralel dikdörtgenler | 4 | Elmas biçimindeki 4 noktayı parçalar, 5 noktayı parçalayamaz |

Aşağıdaki simulation'da bir model ailesi ve bir nokta düzeni seçip bütün etiketlemeleri tek tek görebilirsin.

<!-- sim -->

**VC genelleme sınırı.** VC boyutu $d$ olan bir aileden seçilen her model için, $1 - \delta$ olasılıkla şu geçerlidir:

$$R(h) \le \hat R(h) + \sqrt{\frac{d\left(\ln\frac{2n}{d} + 1\right) + \ln\frac{4}{\delta}}{n}}$$

**Terimler:**
- $R(h)$: modelin gerçek hatası; $\hat R(h)$: eğitim verisindeki hatası.
- Karekökün içindeki terim: eğitim hatasının üzerine eklenmesi gereken "güvenlik payı", yani genelleme açığının üst sınırı.
- $d$: ailenin VC boyutu, yani esnekliği. Paydaki bu terim büyüdükçe pay büyür: daha esnek aile, daha büyük açık.
- $n$: eğitim örneği sayısı. Paydada durduğu için büyüdükçe pay küçülür: daha çok veri, daha küçük açık.
- $\ln\frac{2n}{d}$: $n$ ile çok yavaş büyüyen bir düzeltme; sonucu fazla değiştirmez.
- $\delta$: güven seviyesini belirleyen risk payı.

**Örnek.** 10 özellikli doğrusal bir sınıflandırıcı ($d = 11$), $\delta = 0{,}05$:

| Eğitim örneği $n$ | 1.000 | 10.000 | 100.000 |
|---|---|---|---|
| Güvenlik payı | 0,27 | 0,10 | 0,035 |

1.000 örnekle eğitim hatası %5 olsa bile, bu sınır gerçek hatanın %32'ye kadar çıkabileceğini söylüyor; çok kaba bir garanti. 100.000 örnekte pay 3,5 puana iniyor. Akılda kalacak sezgi şudur: açık, kabaca $\sqrt{d/n}$ gibi küçülür. Buradan çıkan kaba bir pratik kural da örnek sayısının VC boyutunun **en az 10 katı** olmasıdır.

**Kısaca:** VC boyutu, bir model ailesinin hatasız açıklayabildiği en fazla nokta sayısıdır; aile ne kadar esnekse eğitim başarısına o kadar az güvenebilir ve aynı güven için o kadar çok veri gerekir.

## Teorinin sınırları

Bu sınırlar matematiksel olarak doğrudur ama çoğu zaman **çok kabadır**: gerçek genelleme açığı genellikle sınırın söylediğinin çok altında kalır. Bu yüzden sınırları "şu kadar hata yapacaksın" diye değil, "hangi şeyler açığı büyütür, hangileri küçültür" diye okumak daha doğrudur.

Teorinin bugün hâlâ tam açıklayamadığı ünlü bir durum da derin sinir ağlarıdır. Milyonlarca parametresi olan bir ağın VC boyutu, eğitim örneği sayısından çok daha büyüktür; nitekim bu ağlar tamamen rastgele etiketleri bile ezberleyebilir. VC sınırına göre böyle bir modelin eğitim başarısı hiçbir şey ifade etmemeli, ama aynı ağlar gerçek veride çok iyi genelleşir. Bunu açıklamaya çalışan daha yeni fikirler arasında margin tabanlı sınırlar, Rademacher karmaşıklığı, PAC-Bayes yaklaşımı, SGD'nin kendiliğinden bir tür regularization yapması ve [double descent](#bias-varyans) olgusu var.

Son olarak **no free lunch** teoremi şunu söyler: bütün olası problemler üzerinden ortalama alındığında hiçbir öğrenme algoritması diğerinden daha iyi değildir. Bu, "algoritma seçmek boşuna" demek değildir. Gerçek dünyadaki problemler rastgele değildir; pürüzsüzlük, yakın şeylerin birbirine benzemesi ve hiyerarşik yapı gibi düzenlilikleri vardır. Bir algoritmanın başarısı, yaptığı varsayımların (buna **inductive bias**, yani "öğrenme önyargısı" denir) problemin gerçek yapısına uymasından gelir. Bu yüzden "her zaman en iyi model" yoktur; probleme uyan model vardır.

**Kısaca:** sınırlar kaba ama yön gösterici; derin ağlar klasik teorinin tam açıklayamadığı bir durumdur ve hiçbir algoritma her problemde en iyi değildir.

## Pratikte ne kalır?

Bu sayfadan günlük işe dört ders kalır. Birincisi, **test seti kutsaldır**: önceden seçilmiş tek bir model için test skoru güvenilir bir tahmindir, ama test setine bakarak bir karar verdiğin anda bu garanti kaybolur. İkincisi, **çok deneme çok iyimserlik demektir**: aynı veride ne kadar çok modeli karşılaştırırsan, en iyisinin skoru o kadar abartılı olur. Üçüncüsü, **esneklik veri ister**: daha esnek bir model ailesi aynı güvenilirlik için daha çok veriye ihtiyaç duyar; regularization ise modelin etkili esnekliğini azaltarak bu ihtiyacı küçültür ([Regularization](#regularization)). Dördüncüsü, **hassasiyet de veri ister**: test hatasını ±1 puan hassasiyetle bilmek için binlerce örnek gerekir; 500 örneklik bir test setinde iki model arasındaki 0,5 puanlık fark büyük ihtimalle gürültüdür.

## Python

```python
import numpy as np

# Hoeffding: tek model için gereken test örneği
eps, delta = 0.02, 0.05
np.ceil(np.log(2 / delta) / (2 * eps ** 2))           # 4612

# Çok model: n = 1000'de garanti edilen hassasiyet
n = 1000
for H in [1, 1_000, 1_000_000]:
    print(H, np.sqrt((np.log(H) + np.log(2 / delta)) / (2 * n)).round(3))   # 0.043, 0.073, 0.094

# PAC: 1000 aday kural, eps = 0.1, delta = 0.05
(np.log(1000) + np.log(1 / 0.05)) / 0.1                # 99.04

# VC sınırının güvenlik payı
def vc_term(d, n, delta=0.05):
    return np.sqrt((d * (np.log(2 * n / d) + 1) + np.log(4 / delta)) / n)
[round(vc_term(11, n), 3) for n in [1_000, 10_000, 100_000]]      # 0.269, 0.099, 0.035

# Şanslı model: 200 model, hepsi gerçekte %50 doğru, 1000 validation örneği
rng = np.random.default_rng(0)
val_acc = rng.binomial(1000, 0.5, size=200) / 1000
val_acc.max()          # ≈ 0.54–0.55: şans eseri 4–5 puan "iyi"
```

## Sık yapılan hatalar

- **Hiperparametre seçimini ve son raporlamayı aynı veride yapmak.** Seçim sırasında şanslı olan model öne çıkar ve raporlanan skor iyimser olur. Seçimi validation setinde yap, son skoru dokunulmamış test setinde bir kez ölç.
- **Küçük test setinde küçük farklara güvenmek.** 500 örnekte %85 ile %86 arasındaki fark, Hoeffding'in ±6 puanlık payı düşünüldüğünde büyük ihtimalle gürültüdür.
- **"Teoriye göre milyon parametreli ağ genelleşmez" demek.** Klasik sınırlar kabadır ve modern ağların davranışını açıklamak için başka araçlar gerekir; sınırın bir şey söylememesi, modelin kötü olduğu anlamına gelmez.
- **Esnek bir modeli az veriyle eğitip validation'a bakmadan güvenmek.** VC sezgisi tam olarak bunun tehlikeli olduğunu söyler: esnek model az veriyi kolayca ezberler.

## Kendini test et

<details><summary><b>1. 400 örneklik bir test setinde hata %10. Hoeffding'e göre gerçek hatanın %5 ile %15 arasında olma olasılığı en az kaçtır?</b></summary>

$\varepsilon = 0{,}05$, $n = 400$: üs $2 \cdot 400 \cdot 0{,}0025 = 2$, sınır $2 e^{-2} = 0{,}27$. Olasılık en az **%73**. (Binom dağılımıyla hesaplanan güven aralığı çok daha dardır; Hoeffding her dağılım için geçerli olduğu için kabadır.)
</details>

<details><summary><b>2. %20 hatalı bir kuralın 20 eğitim örneğinin hepsini şans eseri doğru bilme olasılığı en fazla kaçtır?</b></summary>

$0{,}8^{20} = $ **0,012**. 20 örnek bu kötü kuralı yaklaşık %99 ihtimalle eler.
</details>

<details><summary><b>3. Düzlemde doğruların VC boyutu 3. Bu, her 3 noktalık kümenin parçalanabileceği anlamına mı gelir?</b></summary>

**Hayır.** Bir doğru üzerine dizilmiş 3 nokta parçalanamaz ("+ − +" yapılamaz). VC boyutunun 3 olması, parçalanabilen **en az bir** 3 noktalık küme olduğunu ve **hiçbir** 4 noktalık kümenin parçalanamadığını söyler.
</details>

<details><summary><b>4. Aynı validation setinde 10 model yerine 10.000 model denemeye karar verdin (n = 2.000, δ = 0,05). Garanti edilen hassasiyet nasıl değişir?</b></summary>

$\varepsilon = \sqrt{(\ln|\mathcal H| + \ln 40)/4000}$. 10 model için $\sqrt{(2{,}30 + 3{,}69)/4000} = $ **0,039**; 10.000 model için $\sqrt{(9{,}21 + 3{,}69)/4000} = $ **0,057**. Bin kat daha çok model hassasiyeti yalnızca yaklaşık 1,5 kat kötüleştiriyor, ama en iyi görünen modelin skorunu abartma riski yine de artıyor.
</details>

<details><summary><b>5. 50 özellikli doğrusal bir sınıflandırıcı için kaba kurala göre en az kaç eğitim örneği gerekir?</b></summary>

VC boyutu $d + 1 = 51$; kaba kurala göre en az **yaklaşık 510** örnek. Etkileşimler, polinom terimleri ya da derin ağaçlar gibi daha esnek modeller daha fazlasını ister.
</details>

<details><summary><b>6. No free lunch teoremi "algoritma seçmek boşuna" demek mi?</b></summary>

**Hayır.** Teorem, bütün olası problemler üzerinden ortalama alındığında hiçbir algoritmanın üstün olmadığını söyler. Gerçek dünya problemleri ise rastgele değildir ve belirli yapılara sahiptir; bu yapılara uyan varsayımları yapan algoritma o problemde daha iyi çalışır. Yani algoritma **probleme göre** seçilmelidir.
</details>

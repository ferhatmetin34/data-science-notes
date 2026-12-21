## Bu konu neden var?

**PD modeli**, bir borçlunun belirli bir süre içinde (genellikle 12 ay) temerrüde düşme olasılığını tahmin eden modeldir. [Kredi riskinin temelleri](#kredi-risk-temel) sayfasında PD'yi beklenen kaybın ve sermayenin ilk parçası olarak kullandık; bu sayfa PD'nin nasıl tahmin edildiğini anlatır.

Bireysel kredilerde ve KOBİ kredilerinde PD modelinin en yaygın biçimi **scorecard**'dır (puan kartı). Scorecard, her müşteri özelliğinin her aralığına bir puan veren bir tablodur: müşterinin puanı, özelliklerinin puanlarının toplamıdır ve puan ne kadar yüksekse risk o kadar düşüktür. Arkasında genellikle WoE ile kodlanmış değişkenlerle kurulmuş bir lojistik regresyon vardır. Daha güçlü algoritmalar dururken scorecard'ın hâlâ standart olmasının nedenleri modelin kendisinden çok kullanıldığı ortamdadır: her puanın kaynağı açıktır, reddedilen müşteriye ret gerekçesi söylenebilir, denetçi modeli satır satır inceleyebilir ve yıllarca kararlı çalışır.

Sayfa bir scorecard'ın kuruluşunu baştan sona izler: hedef değişkenin ve örneklemin tasarımı, kutulama ve WoE, WoE ile lojistik regresyonun teorik bağı, değişken seçimi, katsayıların PDO ve taban puanla puana çevrilmesi, sadece kabul edilmiş müşterilerle model kurmanın yarattığı seçilim sorunu (reject inference) ve son olarak PD'lerin kalibrasyonu: ana ölçek ve TTC ile PIT ayrımı. Kutulamanın kendisi [Discretization](#discretization) sayfasında, ayırt edicilik ve kalibrasyon testleri [IFRS 9 ve model doğrulama](#ifrs9-dogrulama) sayfasındadır.

Örnekler dijital tüketici kredisi veren kurgusal bir finans şirketine aittir; sayılar gerçek bir kuruma ait değildir.

**Kısaca:** scorecard, lojistik regresyonun puan tablosu biçiminde yazılmış halidir. Gücü yorumlanabilirliğinden, zorluğu ise verinin nasıl oluştuğundan (kim kabul edildi, ne zaman gözlendi) gelir.

## Hedef ve örneklem tasarımı

Model kurulmadan önce üç tasarım kararı verilir ve modelin ne öğreneceğini bu kararlar belirler.

**Gözlem noktası ve performans penceresi.** Gözlem noktası, müşterinin özelliklerinin ölçüldüğü andır (başvuru modelinde başvuru tarihi, davranış modelinde ay sonu). Performans penceresi, bu noktadan sonra temerrüdün izlendiği süredir; PD tanımı 12 aylık olduğu için genellikle 12 aydır. Pencere çok kısa tutulursa ileride temerrüde düşecek müşteriler "iyi" etiketi alır. Pencerenin yeterli olup olmadığına **vintage analizi** ile karar verilir: aynı ayda açılan kredilerin birikimli kötü oranı aylara göre çizilir ve eğrinin düzleştiği nokta, kötülerin çoğunun ortaya çıktığı süreyi gösterir.

**İyi, kötü ve belirsiz.** Kötü tanımı genellikle temerrüt tanımıdır (performans penceresi içinde 90 gün gecikme ya da ödeyememe olasılığı işaretleri). Bazı müşteriler ne açıkça iyi ne açıkça kötüdür; örneğin 30–60 gün gecikip ödemeye dönenler. Bunlara **belirsiz** (indeterminate) denir ve çoğu zaman geliştirme örnekleminden çıkarılır. Bu, iyi ile kötüyü daha net ayırmaya yardım eder, ama model uygulamada belirsiz müşterilere de puan verir; bu yüzden çıkarılan grubun büyüklüğü raporlanmalıdır.

**Örneklem.** Model sadece geçmişte kabul edilmiş müşterilerle kurulabilir, çünkü reddedilenlerin ödeyip ödemeyeceği hiç gözlenmez. Ama model uygulamada bütün başvurulara (through-the-door) puan verecektir. Bu boşluk aşağıda ret çıkarımı başlığında ele alınır. Ayrıca modelin performansı, geliştirme döneminden sonraki bir dönemin verisiyle (zaman dışı, out-of-time) ölçülmelidir; rastgele bölünmüş bir test seti zamanla değişen koşulları göstermez.

## Kutulama, WoE ve IV

Scorecard'da sürekli değişkenler kutulanır ve her kutu **WoE** (Weight of Evidence) değeriyle kodlanır. Bu sitede iyi = ödeyen, kötü = temerrüde düşen müşteri ve

$$\text{WoE}_i = \ln\frac{g_i / G}{b_i / B}, \qquad \text{IV} = \sum_i \left(\frac{g_i}{G} - \frac{b_i}{B}\right)\text{WoE}_i$$

tanımı kullanılır. Terimler:

- **$g_i$, $b_i$:** $i$'inci kutudaki iyi ve kötü müşteri sayısı.
- **$G$, $B$:** toplam iyi ve kötü sayısı; $g_i/G$ iyilerin, $b_i/B$ kötülerin bu kutuya düşen payıdır.
- **$\text{WoE}_i$:** kutunun log-odds ölçeğinde ortalamadan sapması. Pozitifse kutu ortalamadan güvenli, negatifse risklidir.
- **IV** (Information Value): değişkenin iyileri kötülerden ne kadar ayırdığının özetidir; iyilerin ve kötülerin kutulara dağılımı arasındaki simetrik KL ıraksamasıdır.

Kutulamanın yöntemleri, monotonluk kısıtı ve kutu sayısının teorisi [Discretization](#discretization) sayfasındadır. Burada üç kural yeterlidir: kutular yeterince büyük olmalı (genellikle her kutuda örneklemin en az %5'i), kötü oranı kutular boyunca iş mantığıyla uyumlu (çoğu zaman monoton) olmalı ve eksik değerler kendi kutusunu almalıdır. Sıfır kötülü bir kutunun WoE'si sonsuz olacağı için sayılara küçük bir sabit (örneğin 0,5) eklenir.

### Elle çözülen örnek

Şirketin geçmiş 10.000 müşterisinden 9.000'i iyi, 1.000'i kötü olsun. Üç değişkenin kutuları:

| Değişken | Kutu | İyi | Kötü | İyi payı | Kötü payı | WoE |
|---|---|---|---|---|---|---|
| Son 12 ayda gecikme | gecikme yok | 7.200 | 450 | 0,80 | 0,45 | ln(0,80/0,45) = 0,575 |
| | 1–29 gün | 1.350 | 300 | 0,15 | 0,30 | ln(0,15/0,30) = −0,693 |
| | 30 gün ve üstü | 450 | 250 | 0,05 | 0,25 | ln(0,05/0,25) = −1,609 |
| Kart limit kullanımı | %30'un altı | 4.500 | 200 | 0,50 | 0,20 | 0,916 |
| | %30–80 | 3.150 | 350 | 0,35 | 0,35 | 0,000 |
| | %80'in üstü | 1.350 | 450 | 0,15 | 0,45 | −1,099 |
| Yaş | 25'in altı | 900 | 200 | 0,10 | 0,20 | −0,693 |
| | 25–45 | 5.400 | 550 | 0,60 | 0,55 | 0,087 |
| | 45 ve üstü | 2.700 | 250 | 0,30 | 0,25 | 0,182 |

Gecikmenin IV'si $(0{,}80 - 0{,}45)(0{,}575) + (0{,}15 - 0{,}30)(-0{,}693) + (0{,}05 - 0{,}25)(-1{,}609) = 0{,}201 + 0{,}104 + 0{,}322 = 0{,}627$'dir. Aynı hesapla limit kullanımının IV'si 0,604, yaşınki 0,083 çıkar. Siddiqi'nin (2017) yaygın kullanılan eşiklerine göre 0,02'nin altı işe yaramaz, 0,02–0,1 zayıf, 0,1–0,3 orta, 0,3'ün üstü güçlüdür; 0,5'in üstü ise "fazla iyi" sayılır ve hedefle iç içe geçmiş bir değişkene (sızıntıya) işaret edebilir. Gecikme ve kullanım burada gerçekten çok güçlü değişkenlerdir, ama böyle bir IV görüldüğünde değişkenin gözlem noktasından önce ölçüldüğü mutlaka kontrol edilmelidir.

## WoE ile lojistik regresyon: teorik bağ

### Lojistik regresyon neyi modeller?

[Lojistik regresyon](#lojistik), iyi olma olasılığının log-odds'unu değişkenlerin doğrusal bir fonksiyonu olarak yazar:

$$\ln\frac{P(\text{iyi} \mid x)}{P(\text{kötü} \mid x)} = \alpha + \sum_{j=1}^{k} \beta_j x_j$$

Terimler: $x_j$ müşterinin $j$'inci değişkeni (scorecard'da o değişkenin bulunduğu kutunun WoE'si), $\beta_j$ katsayısı, $\alpha$ sabit terim, $k$ değişken sayısıdır. Sol taraf **log-odds**'tur: iyi olma olasılığının kötü olma olasılığına oranının logaritması. Katsayılar en çok olabilirlik yöntemiyle, yani gözlenen etiketlerin olasılığını en büyükleyen değerler olarak tahmin edilir.

### WoE log-odds'a eklenen kanıttır

Bayes kuralından, bir müşterinin $i$'inci kutuda olduğu bilindiğinde log-odds şöyle ayrışır:

$$\ln\frac{P(\text{iyi} \mid i)}{P(\text{kötü} \mid i)} = \underbrace{\ln\frac{G}{B}}_{\text{önsel log-odds}} + \underbrace{\ln\frac{g_i/G}{b_i/B}}_{\text{WoE}_i}$$

İlk terim hiçbir şey bilinmeden önceki log-odds, ikincisi kutunun getirdiği kanıttır (olabilirlik oranının logaritması). Buradan iki sonuç çıkar.

**Tek değişkenli modelde $\beta = 1$ ve $\alpha = \ln(G/B)$ olur.** WoE ile kodlanmış tek bir değişkenle kurulan lojistik regresyon her kutu için ayrı bir log-odds tahmin edebilecek kadar esnektir ve en çok olabilirlik tahmini, gözlenen log-odds'u tam olarak üretir. Gözlenen log-odds yukarıdaki ayrışıma göre $\ln(G/B) + \text{WoE}_i$ olduğu için katsayı 1, sabit $\ln(G/B)$ çıkar. Örnekte $\ln(9.000/1.000) = \ln 9 = 2{,}197$'dir; Python bölümü bunu kesin olarak doğrular.

**Çok değişkenli modelde katsayılar Naive Bayes'ten sapmayı ölçer.** Değişkenler iyiler içinde ve kötüler içinde birbirinden bağımsız olsaydı (Naive Bayes varsayımı), kanıtlar toplanırdı ve bütün katsayılar 1 olurdu. Gerçekte iki etki katsayıları 1'den uzaklaştırır:

- **İlişkili değişkenler aynı kanıtı iki kez sayar.** Gecikmesi olan müşterinin limit kullanımı da genellikle yüksektir. Model bu ortak kanıtı bölüştürür ve iki değişkenin katsayısı 1'in altına iner. Python bölümünde WoE'leri arasındaki korelasyon 0,46 olan gecikme ve kullanımın katsayıları 0,79 ve 0,62'dir.
- **Bağımsız değişkenlerin katsayısı 1'in üstüne çıkabilir.** Bu, lojistik regresyonun bilinen bir özelliğinden, odds oranının **daraltılamazlığından** (non-collapsibility) gelir: bir değişkenin tek başına ölçülen (marjinal) etkisi, diğer risk faktörleri modele eklendiğinde ölçülen (koşullu) etkisinden küçüktür, çünkü diğer faktörlerin yarattığı heterojenlik marjinal etkiyi sıfıra doğru seyreltir. WoE marjinal bir ölçü olduğu için, diğer değişkenlerden bağımsız olan yaşın katsayısı 1,24 çıkar.

Negatif bir katsayı ise bir uyarıdır: değişkenin model içindeki etkisi kendi WoE'sinin tersine dönmüştür. Bu genellikle güçlü bir çoklu doğrusallığın ya da bastırıcı (suppressor) etkinin işaretidir ve puan tablosunda "gecikme arttıkça puan artıyor" gibi savunulamaz sonuçlar üretir. *Nasıl çözülür?* İlişkili değişkenlerden birini çıkar, kutulamayı yeniden gözden geçir ya da işaret kısıtlı bir tahmin kullan.

### Neden WoE? Kukla değişkenlere ve ham değişkenlere göre

WoE kodlamasının üç avantajı vardır: değişkenle log-odds arasındaki doğrusal olmayan ilişkiyi kutular yoluyla yakalar, aykırı değerleri ve eksik değerleri kendi kutusunda zararsız hale getirir ve her değişken için tek bir parametre tahmin eder. Aynı kutulama kukla (dummy) değişkenlerle de kodlanabilir; o zaman her kutu kendi katsayısını alır. WoE kodlaması, kukla modelin "kutu katsayıları WoE değerleriyle orantılı olsun" kısıtıyla sınırlanmış halidir: daha az parametre, daha az varyans, ama biraz daha az esneklik. Bedeli de vardır: kutu içindeki bilgi kaybolur ve WoE'ler hedefle hesaplandığı için kutulama modelin bir parçasıdır; serbestlik derecesi saklanmış olur ve standart hatalar iyimser çıkar.

Kaynaklar bu tercihte ayrışır. Siddiqi (2017) WoE'yi yorumlanabilirlik ve kararlılık için önerir; Thomas, Edelman ve Crook (2017) kukla kodlamayı da eşit derecede meşru sayar; birçok karşılaştırma iki yaklaşımın tahmin gücünün çok yakın olduğunu bulur. Python bölümündeki zaman dışı örneklemde WoE modeli 5 parametreyle 0,682, kukla model 22 parametreyle 0,684 Gini verir. Gerçek ilişki düzgün (kutusuz) olduğu için ham değişkenlerle kurulan model 0,692 ile biraz daha iyidir: kutulama burada yaklaşık bir Gini puanı kaybettirir. Bu kayıp, yorumlanabilirlik ve kararlılık için ödenen bilinçli bir bedeldir; ilişkiler karmaşıklaştıkça artar.

**Kısaca:** WoE, Bayes kuralında log-odds'a eklenen kanıttır. Tek değişkende katsayı tam 1 olur; çok değişkende ilişkili değişkenlerin katsayıları 1'in altına iner, bağımsız değişkenlerinki daraltılamazlık yüzünden 1'in üstüne çıkabilir. Negatif katsayı bir sorun işaretidir.

## Değişken seçimi

Değişken seçimi istatistik ile iş mantığının birlikte işlediği bir süreçtir. Tipik bir akış şöyledir: IV'si çok düşük (0,02'nin altı) değişkenler elenir; IV'si şüpheli derecede yüksek olanlar sızıntı açısından incelenir; birbirine çok benzeyen değişkenlerden (WoE korelasyonu 0,7–0,8'in üstü ya da VIF yüksek) biri tutulur; kalanlarla adım adım (stepwise) ya da cezalı bir lojistik regresyon kurulur; son olarak her katsayının işareti ve büyüklüğü iş mantığıyla karşılaştırılır. Modelde genellikle 8–15 değişken kalır. Değişkenin kararlılığı da bir seçim ölçütüdür: dağılımı dönemden döneme çok değişen bir değişken (CSI'si yüksek) iyi bir IV'ye sahip olsa bile modelin ömrünü kısaltır ([IFRS 9 ve model doğrulama](#ifrs9-dogrulama)).

## Puana dönüştürme: PDO ve taban puan

Lojistik regresyonun çıktısı log-odds'tur. Scorecard bunu, insanların okuyabileceği tam sayılı bir ölçeğe doğrusal olarak çevirir:

$$\text{Puan} = \text{Offset} + \text{Factor} \cdot \ln(\text{odds})$$

Ölçek iki tercihle sabitlenir: belirli bir oranda hangi puanın verileceği (taban puan $S_0$, taban oran $O_0$) ve oranın ikiye katlanması için kaç puan gerektiği (**PDO**, points to double the odds). Oran ikiye katlandığında puan PDO kadar artmalıdır:

$$\text{Puan}(2O) - \text{Puan}(O) = \text{Factor} \cdot \ln 2 = \text{PDO} \quad\Longrightarrow\quad \text{Factor} = \frac{\text{PDO}}{\ln 2}, \qquad \text{Offset} = S_0 - \text{Factor} \cdot \ln O_0$$

Terimler:

- **odds:** iyi olma olasılığının kötü olma olasılığına oranı; $\text{odds} = (1-\text{PD})/\text{PD}$.
- **$S_0$, $O_0$:** ölçeği sabitleyen nokta; örneğin "50:1 oranında 600 puan".
- **PDO:** oranı iki katına çıkaran puan farkı; örneğin 20.
- **Factor:** log-odds'taki bir birimlik artışın puan karşılığı; **Offset:** log-odds sıfırken (odds 1:1, PD %50) verilen puan.

Lojistik modelde $\ln(\text{odds}) = \alpha + \sum_j \beta_j \text{WoE}_{j}$ olduğu için puan değişkenlere bölünebilir. Sabit terim ve Offset $k$ değişkene eşit dağıtılırsa $j$'inci değişkenin $i$'inci kutusunun puanı

$$\text{puan}_{ji} = \text{Factor} \cdot \beta_j \cdot \text{WoE}_{ji} + \frac{\text{Offset} + \text{Factor} \cdot \alpha}{k}$$

olur ve müşterinin puanı, bulunduğu kutuların puanlarının toplamıdır. Ters yönde, bir puanın PD'si $\text{PD} = 1/(1 + e^{(\text{Puan} - \text{Offset})/\text{Factor}})$ formülüyle bulunur.

### Elle hesap

PDO = 20, 50:1 oranında 600 puan olsun. $\text{Factor} = 20/\ln 2 = 28{,}854$; $\text{Offset} = 600 - 28{,}854 \times \ln 50 = 600 - 28{,}854 \times 3{,}912 = 487{,}12$. Lojistik regresyonun $\alpha = 2{,}20$, $\beta_{\text{gecikme}} = 0{,}9$, $\beta_{\text{kullanım}} = 0{,}8$, $\beta_{\text{yaş}} = 1{,}0$ verdiğini varsayalım. Her kutuya eklenecek pay $(487{,}12 + 28{,}854 \times 2{,}20)/3 = 183{,}53$'tür.

| Değişken | Kutu | Factor × β × WoE | Puan |
|---|---|---|---|
| Gecikme | yok | 28,854 × 0,9 × 0,575 = 14,9 | 198,5 |
| | 1–29 gün | 28,854 × 0,9 × (−0,693) = −18,0 | 165,5 |
| | 30+ gün | 28,854 × 0,9 × (−1,609) = −41,8 | 141,8 |
| Limit kullanımı | <%30 | 21,1 | 204,7 |
| | %30–80 | 0,0 | 183,5 |
| | >%80 | −25,4 | 158,2 |
| Yaş | <25 | −20,0 | 163,5 |
| | 25–45 | 2,5 | 186,0 |
| | 45+ | 5,3 | 188,8 |

Gecikmesi olmayan, limitinin %50'sini kullanan 32 yaşında bir müşterinin puanı $198{,}5 + 183{,}5 + 186{,}0 = 568{,}0$'dir. Doğrudan modelden: $\ln(\text{odds}) = 2{,}20 + 0{,}9 \times 0{,}575 + 0 + 1{,}0 \times 0{,}087 = 2{,}805$, oran 16,5:1, PD %5,7 ve puan $487{,}12 + 28{,}854 \times 2{,}805 = 568{,}0$. İki yol aynı sonucu verir. Puan 600'ün 32 puan altında olduğu için oran 50:1'in $2^{32/20} = 3{,}0$ katı kadar kötüdür: $50/3{,}0 \approx 16{,}5$.

Ölçeklemenin modelle ilgili hiçbir şeyi değiştirmediğini vurgulamak gerekir: PDO ya da taban puan değişince bütün puanlar aynı doğrusal dönüşümle kayar ve gerilir, müşterilerin sıralaması aynı kalır. Ölçek tercihi kurum içi bir alışkanlıktır; önemli olan, bir kez seçildikten sonra modeller arasında sabit tutulmasıdır, çünkü onay eşikleri ve raporlar puan üzerinden konuşur. Pratikte puanlar tam sayıya yuvarlanır; bu, toplam puanda birkaç puanlık bir hata ve aynı puanı alan müşteri grupları yaratır.

**Kısaca:** puan, log-odds'un doğrusal bir dönüşümüdür; Factor = PDO / ln 2 ve Offset taban noktadan gelir. Lojistik modelin toplamsal yapısı sayesinde puan kutulara bölünür ve tablo halinde okunabilir.

## Ret çıkarımı (reject inference)

Scorecard geçmişte onaylanmış müşterilerle kurulur, çünkü sadece onların ödeme davranışı gözlenir. Ama model bütün başvurulara uygulanacaktır. Reddedilen başvurular genellikle daha risklidir ve verinin bu bölgesi modelde hiç temsil edilmez. Buna **seçilim yanlılığı** denir ve **ret çıkarımı** (reject inference), reddedilenlerin ödeme davranışını tahmin ederek bu yanlılığı azaltmaya çalışan yöntemlerin adıdır.

### Teorik çerçeve: hangi durumda gerçekten sorun var?

Soruna [eksik veri](#eksik-veri) teorisinin diliyle bakmak, kaynaklardaki pek çok tartışmayı netleştirir (Hand ve Henley 1993; Banasik ve Crook 2007). Reddedilenlerin etiketi eksiktir ve eksikliğin nedeni kabul kararıdır.

- **Kabul kararı sadece modeldeki değişkenlere bağlıysa (MAR):** eski scorecard'ın kullandığı bilgiler yeni modelde de varsa, $x$ verildiğinde kabul edilmek kötü olmayla ilişkisizdir. O zaman $P(\text{kötü} \mid x)$ kabul edilenlerde ve reddedilenlerde aynıdır ve **doğru biçimde belirlenmiş** bir model sadece kabul edilenlerle bile tutarlı tahmin edilir. Sorun, model yanlış belirlenmişse ortaya çıkar: kabul edilenlerin bölgesinde iyi çalışan bir doğrusal model, hiç veri görmediği riskli bölgeye kötü uzanır.
- **Kabul kararı modelde olmayan bilgiye de bağlıysa (MNAR):** örneğin kredi uzmanı görüşmede edindiği izlenimle bazı başvuruları reddetmişse, aynı $x$'e sahip kabul edilenler reddedilenlerden daha iyidir. Bu durumda sadece $x$'i kullanan hiçbir yöntem yanlılığı düzeltemez; dışarıdan bilgi gerekir.

### Yöntemler ve sınırları

- **Sert kesim (hard cutoff):** reddedilenler kabul edilenlerle kurulan modelle puanlanır, belirli bir eşiğin altındakiler "kötü", üstündekiler "iyi" sayılır ve model birleşik veriyle yeniden kurulur. Eşik keyfidir ve etiketler modelin kendi tahminlerinden üretildiği için ayrımı yapay olarak keskinleştirir.
- **Parselleme (parceling):** reddedilenler puan aralıklarına ayrılır ve her aralıkta kabul edilenlerin kötü oranına göre (çoğu zaman bir ihtiyat çarpanıyla artırılarak) rastgele iyi ya da kötü etiketi alır. Artırma çarpanı yine bir varsayımdır.
- **Bulanık artırma (fuzzy augmentation):** her reddedilen iki kez veriye eklenir; bir kez "kötü" etiketiyle tahmini PD ağırlığında, bir kez "iyi" etiketiyle $1 - \text{PD}$ ağırlığında. Yöntem zarif görünür, ama aynı model biçimiyle yeniden kurulduğunda **hiçbir şey değiştirmez**. Lojistik regresyonun en çok olabilirlik denklemi $\sum (y - \hat p)\,x = 0$'dır; reddedilenlerin katkısı $(\text{PD} - \hat p)\,x$ olur ve eski katsayılarda $\hat p = \text{PD}$ olduğu için sıfırdır. Eski çözüm yeni denklemi de sağlar. Python bölümünde üç senaryonun üçünde de bulanık artırma, sadece kabul edilenlerle kurulan modelle aynı katsayıları verir.
- **Yeniden ağırlıklandırma (ters olasılık ağırlığı, IPW):** her kabul edilen, kabul edilme olasılığının tersiyle ağırlıklandırılır; böylece reddedilenlere benzeyen kabul edilenler daha çok temsil edilir. MAR varsayımı altında, model yanlış belirlenmiş olsa bile, bütün başvuru kitlesine uyan modele yaklaşır. MNAR'da işe yaramaz.
- **Heckman tipi seçilim modelleri:** kabul ve temerrüt denklemlerini birlikte tahmin eder (iki değişkenli probit). MNAR'ı modelleyebilir, ama güçlü dağılım varsayımlarına ve kabul kararını etkileyip temerrüdü etkilemeyen bir değişkene ihtiyaç duyar.
- **Dış bilgi ve deney:** reddedilen başvuruların başka kurumlardaki ödeme davranışı kredi bürosundan alınabilir ya da eşiğin altındaki başvuruların küçük, rastgele bir kısmı bilerek onaylanır. Bunlar MNAR durumunda bile işe yarayan tek yollardır; bedeli veri maliyeti ve deneyin kaybıdır.

Python deneyinde 200.000 başvurunun %60'ı eski bir skorla kabul ediliyor. Kabul kararı sadece gözlenen değişkenlere bağlı ve model doğru biçimdeyse, sadece kabul edilenlerle kurulan model reddedilenlerin kötü oranını %24,9 tahmin ediyor (gerçek %25,7). Gerçek ilişki doğrusal değilse aynı yaklaşım %19,7 diyor (gerçek %36,5); IPW bunu %32,4'e çekiyor. Kabul kararı gizli bir bilgiye de bağlıysa her yöntem başarısız oluyor: kabul edilenlerle kurulan model %12,9, IPW %12,4 diyor, gerçek oran %30,7. Sert kesim ise her senaryoda katsayıları neredeyse üçe katlıyor.

*Nasıl çözülür?* Önce soruyu doğru sor: eski kabul kararını hangi bilgiler belirledi? Hepsi veride varsa esnek bir model biçimi (doğru kutulama, etkileşimler) ve gerekirse IPW yeterlidir. Veride olmayan bir yargı da kullanıldıysa büro verisi ya da kontrollü bir onay deneyi gerekir. Sert kesim ve bulanık artırma gibi modelin kendi tahminlerini etiket yapan yöntemler bilgi eklemez.

**Kısaca:** ret çıkarımı bir eksik veri problemidir. Seçilim sadece gözlenen değişkenlere bağlıysa sorun model biçimindedir ve ağırlıklandırma yardım eder; gözlenmeyen bilgiye bağlıysa sadece dış veri ya da deney çözer. Bulanık artırma aynı modelle hiçbir şeyi değiştirmez.

## Kalibrasyon: ana ölçek, TTC ve PIT

Bir scorecard iki ayrı şeyi iyi yapmalıdır. **Ayırt edicilik** (discrimination), iyileri kötülerden ayırma, yani sıralama gücüdür ve Gini, KS gibi ölçülerle ölçülür. **Kalibrasyon**, tahmin edilen PD'lerin gerçekleşen temerrüt oranlarına eşit olmasıdır. Sıralaması mükemmel bir model bütün PD'leri iki katı tahmin ediyorsa karşılık ve sermaye hesabı için işe yaramaz. Bu ayrımın genel teorisi [Calibration](#kalibrasyon) sayfasındadır.

### Merkezi eğilime kalibrasyon

Model, geliştirme döneminin kötü oranını öğrenir. O dönem ekonomik olarak kötü bir yıla denk geldiyse PD'ler uzun dönem ortalamasının üstünde çıkar. Sıralamayı bozmadan seviyeyi düzeltmenin yolu, log-odds'a sabit bir kayma eklemektir. [Undersampling](#undersampling) sayfasındaki case-control sonucu bunun teorik gerekçesidir: örneklemdeki sınıf oranı değiştiğinde doğru belirlenmiş bir lojistik modelde sadece sabit terim değişir. Kaba bir kayma $\ln\frac{\bar p_{\text{hedef}}}{1 - \bar p_{\text{hedef}}} - \ln\frac{\bar p}{1 - \bar p}$ olarak hesaplanabilir; ama log-odds'a sabit eklemek ortalama PD'yi tam olarak hedefe taşımaz (logit dönüşümü doğrusal değildir). Python bölümünde geliştirme dönemi kötü oranı %8,6, hedef uzun dönem ortalaması %4 iken kaba kayma ($-0{,}816$) ortalamayı %4,6'ya getiriyor; ortalamayı tam %4 yapan kayma sayısal çözümle $-0{,}985$ bulunuyor. Her iki durumda Gini değişmez.

### Ana ölçek (master scale)

**Ana ölçek**, PD'yi sınırlı sayıda derecelendirme notuna (derece) eşleyen kurum çapında bir tablodur. Bankanın bütün modelleri (bireysel, KOBİ, kurumsal) aynı ölçeğe bağlanır; böylece farklı portföylerdeki "4. derece" aynı riski ifade eder. Derece sınırları genellikle **geometrik** seçilir: her sınır bir öncekinin sabit bir katıdır (örneğin iki katı). Bunun nedeni riskin göreli algılanmasıdır: %0,1 ile %0,2 arasındaki fark, %10 ile %10,1 arasındaki farktan çok daha önemlidir; log ölçeğinde eşit aralıklar bu göreli farkları eşit temsil eder. Basel IRB kurallarına göre kurumsal borçlular için temerrütte olmayan en az yedi, temerrüt için en az bir derece bulunmalıdır. Python bölümündeki 8 dereceli ana ölçekte her derecede ortalama tahmin ile gözlenen oran birbirine yakındır (örneğin 4. derecede %2,85 ile %2,92).

### TTC ve PIT

**PIT** (point-in-time) bir PD, borçlunun bugünkü koşullardaki gelecek 12 aylık temerrüt olasılığıdır; ekonomi kötüleştikçe yükselir. **TTC** (through-the-cycle) bir PD ise ekonomik döngünün ortalamasında beklenen olasılıktır ve döngü boyunca neredeyse sabit kalır. [Kredi riskinin temelleri](#kredi-risk-temel) sayfasındaki Vasicek modeli ikisini birbirine bağlar:

$$\text{PD}_{\text{PIT}}(z) = \Phi\!\left(\frac{\Phi^{-1}(\text{PD}_{\text{TTC}}) - \sqrt{\rho}\, z}{\sqrt{1-\rho}}\right)$$

Terimler: $z$ o yılki ekonominin durumu (standart normal; negatif değerler kötü yıl), $\rho$ varlık korelasyonu, $\Phi$ standart normal dağılım fonksiyonudur. TTC PD'si %2 olan bir borçlunun PIT PD'si $\rho = 0{,}12$ iken orta bir yılda ($z = 0$) %1,4, kötü bir yılda ($z = -2$) %7,3, iyi bir yılda ($z = 2$) %0,17'dir.

Derecelendirme sistemleri bu iki uç arasında bir yerde durur ve davranışları farklıdır:

- **PIT sistemde** ekonomi kötüleşince müşteriler daha kötü derecelere göç eder; her derecenin gerçekleşen temerrüt oranı kabaca sabit kalır. Karşılık hesabı (IFRS 9) bunu ister, ama sermaye ihtiyacı döngüyle birlikte dalgalanır ve kötü yılda kredi arzını daraltır (prosiklikalite).
- **TTC sistemde** müşterilerin derecesi döngü boyunca kararlıdır; ama her derecenin gerçekleşen temerrüt oranı kötü yıllarda yükselir, iyi yıllarda düşer. Basel sermayesi uzun dönem ortalaması PD ister ve bu özellikle sermayenin dalgalanmasını azaltmak içindir.

Pratikte çoğu banka modeli melezdir: başvuru scorecard'ları çoğu zaman güncel bilgiye dayanır ve PIT'e yakındır; sonra uzun dönem ortalamasına kalibre edilerek sermaye için kullanılır, ekonomik senaryolarla PIT'e çevrilerek IFRS 9 için kullanılır. Bu yüzden bir PD'yi değerlendirmeden önce hangi felsefeyle üretildiğini bilmek gerekir: TTC bir modelin kriz yılında temerrütleri "eksik tahmin etmesi" bir hata değil, tasarımının sonucudur.

**Kısaca:** ayırt edicilik ve kalibrasyon ayrı özelliklerdir; seviye, sıralamayı bozmadan sabit terim kaydırılarak düzeltilir. Ana ölçek PD'leri geometrik sınırlı derecelere eşler. PIT PD ekonomiyle dalgalanır, TTC PD sabit kalır; Vasicek formülü ikisini birbirine çevirir.

## Kaynaklar nerede ayrışıyor?

Dört nokta öne çıkar. Birincisi WoE'nin işaretidir: Siddiqi ve bu site $\ln(\%\text{iyi}/\%\text{kötü})$ kullanır; bazı kütüphaneler ve makaleler tersini kullanır. O zaman WoE'lerin ve katsayıların işareti değişir, IV aynı kalır. İkincisi WoE ile kukla kodlama tercihidir (yukarıda). Üçüncüsü ret çıkarımının değeridir: uygulama kitapları (Siddiqi 2017) parselleme ve artırma gibi yöntemleri standart adımlar olarak anlatır; akademik çalışmalar (Hand ve Henley 1993; Crook ve Banasik 2004; Banasik ve Crook 2007) bu yöntemlerin çoğunun ancak güçlü varsayımlar altında fayda sağladığını, bazılarının ise hiçbir bilgi eklemediğini gösterir. Dördüncüsü TTC ile PIT'in tanımıdır: bazı kaynaklar bunları derecelendirme sisteminin, bazıları PD tahmininin özelliği olarak tanımlar; Basel dokümanları "uzun dönem ortalaması PD" ifadesini kullanır ve TTC kelimesini tanımlamaz.

## Simülasyon

Simülasyonda bir scorecard'ı baştan kurabilir, değişken ekleyip çıkararak ayırt ediciliğin nasıl değiştiğini, PDO ve taban puanla ölçeğin nasıl değiştiğini ve onay eşiğinin onay oranı ile kötü oranı arasındaki dengeyi nasıl kurduğunu görebilirsin.

<!-- sim -->

Denemeye değer birkaç şey (sayılar 10 farklı örneklemin ortalamasıdır, başvuruların alt %35'i reddedilir):

- **Değişken eklemek:** sadece gecikmeyle Gini 0,617'dir ve onaylananlarda kötü oranı %3,4'tür. Limit kullanımını eklemek Gini'yi 0,687'ye çıkarır, başvuru sayısı 0,695'e, yaş 0,700'e. İlk eklenen ilişkili değişken en büyük katkıyı yapar; sonrakiler azalan katkı yapar. Tek değişkenli modelde katsayı tam 1'dir.
- **Ölçeği değiştirmek:** PDO'yu 20'den 40'a çıkarınca puanlar iki kat yayılır, taban puanı değiştirince bütün dağılım kayar; Gini, KS ve sağ grafikteki noktaların doğruya uyumu aynı kalır.
- **Eşik:** sadece gecikme kullanıldığında çok sayıda müşteri aynı puanı aldığı için eşik bu grupları bölemez; onay oranı istenen %65 yerine %77'ye çıkar. Daha çok değişken, daha ince bir sıralama demektir.

## Python ile

Kod elle çözülen WoE ve puan tablosunu hesaplar ve tek değişkenli modelde katsayının 1 olduğunu doğrular; 60.000 başvuruluk kurgusal bir veride monoton kutulama, WoE modeli, kukla model ve ham değişkenli modeli zaman dışı örneklemde karşılaştırır; ret çıkarımı yöntemlerini üç seçilim senaryosunda sınar; kalibrasyon kaymasını, ana ölçeği ve TTC-PIT dönüşümünü gösterir.

```python
import numpy as np, pandas as pd, warnings
import statsmodels.api as sm
from scipy.stats import norm
from sklearn.metrics import roc_auc_score
warnings.filterwarnings("ignore")
pd.set_option("display.width", 130)
rng = np.random.default_rng(7)

# 1) Elle çözülen örnek: WoE ve IV (iyi = ödeyen, kötü = 12 ayda 90+ gün gecikmeye düşen)
def woe_tablosu(g, b):
    g, b = np.asarray(g, float), np.asarray(b, float)
    w = np.log((g / g.sum()) / (b / b.sum()))
    return w, ((g / g.sum() - b / b.sum()) * w).sum()
for ad, g, b in [("gecikme", [7200, 1350, 450], [450, 300, 250]),
                 ("limit kullanımı", [4500, 3150, 1350], [200, 350, 450]),
                 ("yaş", [900, 5400, 2700], [200, 550, 250])]:
    w, iv = woe_tablosu(g, b); print(f"{ad:16s} WoE {np.round(w, 3)}  IV {iv:.3f}")

# Tek değişkenli lojistik regresyon WoE ile kurulursa: beta = 1, sabit = ln(G/B)
y1 = np.r_[np.zeros(9000), np.ones(1000)]                     # 1 = kötü
x1 = np.r_[np.repeat(np.log([0.8 / 0.45, 0.15 / 0.30, 0.05 / 0.25]), [7200, 1350, 450]),
           np.repeat(np.log([0.8 / 0.45, 0.15 / 0.30, 0.05 / 0.25]), [450, 300, 250])]
m1 = sm.Logit(1 - y1, sm.add_constant(x1)).fit(disp=0)       # hedef: iyi olma, log-odds(iyi)
print("tek değişken: sabit = %.4f (ln 9 = %.4f), beta = %.4f" % (m1.params[0], np.log(9), m1.params[1]))

# 2) Puan ölçekleme: 50:1 iyi/kötü oranında 600 puan, oran ikiye katlandığında +20 puan
PDO, S0, O0 = 20, 600, 50
factor = PDO / np.log(2); offset = S0 - factor * np.log(O0)
print(f"\nFactor = {factor:.3f}, Offset = {offset:.3f}")
alpha, beta = 2.20, {"gecikme": 0.9, "limit kullanımı": 0.8, "yaş": 1.0}
woe = {"gecikme": [0.575, -0.693, -1.609], "limit kullanımı": [0.916, 0.0, -1.099], "yaş": [-0.693, 0.087, 0.182]}
k = len(beta); taban = (offset + factor * alpha) / k
for v in beta:
    print(f"{v:16s} puanlar:", [round(float(factor * beta[v] * w + taban), 1) for w in woe[v]])
lo = alpha + 0.9 * 0.575 + 0.8 * 0.0 + 1.0 * 0.087
print(f"Örnek müşteri: ln(odds) = {lo:.4f}, odds = {np.exp(lo):.2f}, PD = {1/(1+np.exp(lo)):.4f}, puan = {offset + factor*lo:.1f}")

# 3) Daha büyük kurgusal veri: 60.000 başvuru, dört değişken, gerçek model doğrusal değil
def veri(n, rng):
    f = rng.standard_normal(n)                                   # ortak finansal sıkışıklık
    gec = np.clip(np.round(np.exp(0.9 * f + rng.normal(0, 1, n) - 0.6)), 0, 6)   # son 12 ayda gecikmeli ay sayısı
    kul = np.clip(norm.cdf(0.8 * f + 0.6 * rng.standard_normal(n)) * 1.1, 0, 1.1)  # limit kullanım oranı
    yas = np.clip(rng.normal(38, 11, n), 19, 75)
    bas = rng.poisson(np.exp(0.4 * f))                           # son 6 aydaki başvuru sayısı
    lo = -4.7 + 0.55 * gec + 1.8 * kul ** 2 + 0.025 * (40 - yas) + 0.35 * np.log1p(bas)
    return pd.DataFrame(dict(gecikme=gec, kullanim=kul, yas=yas, basvuru=bas)), (rng.random(n) < 1 / (1 + np.exp(-lo))).astype(int)

def monoton_kutula(x, y, q=10, enaz=0.05):
    kenar = np.unique(np.quantile(x, np.linspace(0, 1, q + 1)[1:-1])); kenar = kenar[kenar > x.min()]
    while True:
        k_ = np.searchsorted(kenar, x, side="right"); t = pd.DataFrame(dict(k=k_, y=y)).groupby("k").y.agg(["mean", "size"])
        oran, boy = t["mean"].values, t["size"].values / len(x)
        if len(oran) < 2: return kenar
        yon = np.sign(np.corrcoef(np.arange(len(oran)), oran)[0, 1]) or 1
        ihlal = [i for i in range(len(oran) - 1) if (oran[i + 1] - oran[i]) * yon <= 0 or min(boy[i], boy[i + 1]) < enaz]
        if not ihlal: return kenar
        i = min(ihlal, key=lambda i: abs(oran[i + 1] - oran[i]))      # en yakın iki kutuyu birleştir
        kenar = np.delete(kenar, i)

X, y = veri(60_000, rng); Xo, yo = veri(30_000, np.random.default_rng(99))   # geliştirme ve zaman dışı örneklem
kenarlar, W, IV = {}, {}, {}
for c in X:
    kenarlar[c] = monoton_kutula(X[c].values, y)
    kb = np.searchsorted(kenarlar[c], X[c].values, side="right")
    g = pd.Series(1 - y).groupby(kb).sum() + 0.5; b = pd.Series(y).groupby(kb).sum() + 0.5
    W[c], IV[c] = np.log((g / g.sum()) / (b / b.sum())).values, (((g / g.sum()) - (b / b.sum())) * np.log((g / g.sum()) / (b / b.sum()))).sum()
print("\nKutu sınırları ve IV:"); [print(f"  {c:9s} {np.round(kenarlar[c], 2)}  IV {IV[c]:.3f}") for c in X]
def woe_kodla(D): return pd.DataFrame({c: W[c][np.searchsorted(kenarlar[c], D[c].values, side="right")] for c in D})
Zw, Zwo = woe_kodla(X), woe_kodla(Xo)
mw = sm.Logit(1 - y, sm.add_constant(Zw)).fit(disp=0)
print("WoE modeli katsayıları:", mw.params.round(3).to_dict())
print("WoE değişkenleri arası korelasyon (gecikme-kullanım):", round(np.corrcoef(Zw.gecikme, Zw.kullanim)[0, 1], 3))
def kukla(D): return pd.get_dummies(pd.DataFrame({c: np.searchsorted(kenarlar[c], D[c].values, side="right") for c in D}).astype(str), drop_first=True).astype(float)
Dk, Dko = kukla(X), kukla(Xo).reindex(columns=kukla(X).columns, fill_value=0)
md = sm.Logit(1 - y, sm.add_constant(Dk)).fit(disp=0)
mr = sm.Logit(1 - y, sm.add_constant(X)).fit(disp=0)
gini = lambda yy, p: 2 * roc_auc_score(yy, p) - 1
print(f"Zaman dışı Gini: WoE {gini(yo, -mw.predict(sm.add_constant(Zwo))):.4f} ({len(mw.params)} parametre) | "
      f"kukla {gini(yo, -md.predict(sm.add_constant(Dko))):.4f} ({len(md.params)} parametre) | ham değişken {gini(yo, -mr.predict(sm.add_constant(Xo))):.4f}")

# 4) Ret çıkarımı: eski skorla kabul edilenlerde model kurmak
def ret_deneyi(senaryo, rng, n=200_000):
    x1, x2, u = rng.standard_normal(n), rng.standard_normal(n), rng.standard_normal(n)
    lo = -2.2 + 1.0 * x1 + 0.6 * x2 + (0.8 * u if senaryo == "MNAR" else 0) + (0.5 * x1 ** 2 if senaryo == "MAR, yanlış model" else 0)
    kotu = (rng.random(n) < 1 / (1 + np.exp(-lo))).astype(int)
    eski = 0.9 * x1 + 0.5 * x2 + (0.9 * u if senaryo == "MNAR" else 0) + 0.5 * rng.standard_normal(n)   # eski skor (yüksek = riskli)
    kabul = eski < np.quantile(eski, 0.6)                          # başvuruların %60'ı kabul
    Xa = sm.add_constant(np.c_[x1, x2]); sonuc = {}
    tum = sm.Logit(kotu, Xa).fit(disp=0); sonuc["bütün başvurular (ulaşılamaz ideal)"] = tum.params
    ka = sm.Logit(kotu[kabul], Xa[kabul]).fit(disp=0); sonuc["sadece kabul edilenler"] = ka.params
    p_r = ka.predict(Xa[~kabul])
    Xf = np.r_[Xa[kabul], Xa[~kabul], Xa[~kabul]]; yf = np.r_[kotu[kabul], np.zeros((~kabul).sum()), np.ones((~kabul).sum())]
    wf = np.r_[np.ones(kabul.sum()), 1 - p_r, p_r]
    sonuc["bulanık artırma (fuzzy)"] = sm.GLM(yf, Xf, family=sm.families.Binomial(), freq_weights=wf).fit().params
    sert = (p_r > np.quantile(p_r, 0.5)).astype(int)            # reddedilenlerin riskli yarısı 'kötü' sayılır
    sonuc["sert kesim (hard cutoff)"] = sm.Logit(np.r_[kotu[kabul], sert], np.r_[Xa[kabul], Xa[~kabul]]).fit(disp=0).params
    pk = sm.Logit(kabul.astype(int), sm.add_constant(np.c_[x1, x2])).fit(disp=0).predict()   # kabul olasılığı
    sonuc["ters olasılık ağırlığı (IPW)"] = sm.GLM(kotu[kabul], Xa[kabul], family=sm.families.Binomial(), freq_weights=1 / pk[kabul]).fit().params
    gercek_red = kotu[~kabul].mean()
    out = []
    for ad, b in sonuc.items():
        pr = 1 / (1 + np.exp(-(Xa[~kabul] @ b)))
        out.append(dict(yontem=ad, sabit=b[0], b_x1=b[1], b_x2=b[2], reddedilenlerde_tahmin=pr.mean(), gercek=gercek_red))
    return pd.DataFrame(out)
for s in ["MAR, doğru model", "MAR, yanlış model", "MNAR"]:
    print(f"\nSenaryo: {s}"); print(ret_deneyi(s, np.random.default_rng(3)).round(3).to_string(index=False))

# 5) Kalibrasyon: geliştirme dönemi kötü oranı uzun dönem ortalamasından (%4) farklı -> sabit terimi kaydır
pd_dev = 1 - mw.predict(sm.add_constant(Zw)); ort = pd_dev.mean()
kayma = np.log(0.04 / 0.96) - np.log(ort / (1 - ort))
pd_kal = 1 / (1 + np.exp(-(np.log(pd_dev / (1 - pd_dev)) + kayma)))
print(f"\nGeliştirme dönemi kötü oranı {y.mean():.4f}, ortalama PD {ort:.4f}; log-odds kayması {kayma:.4f}; kalibrasyon sonrası ortalama PD {pd_kal.mean():.4f}")
print("Sıralama değişmez mi? Gini önce/sonra:", round(gini(y, pd_dev), 4), round(gini(y, pd_kal), 4))
from scipy.optimize import brentq
lo_dev = np.log(pd_dev / (1 - pd_dev))
k_tam = brentq(lambda d: (1 / (1 + np.exp(-(lo_dev + d)))).mean() - 0.04, -5, 5)
print(f"Ortalamayı tam %4'e getiren kayma {k_tam:.4f} -> ortalama PD {(1/(1+np.exp(-(lo_dev + k_tam)))).mean():.4f}")
# Ana ölçek: her sınırı bir öncekinin iki katı olan 8 derece (geliştirme PD'si ile, gözlenen oranla karşılaştırma)
sinir = np.geomspace(0.005, 0.32, 7)
derece = np.searchsorted(sinir, pd_dev) + 1
ms = pd.DataFrame(dict(derece=derece, pd=pd_dev, kotu=y)).groupby("derece").agg(adet=("pd", "size"), ort_PD=("pd", "mean"), gozlenen=("kotu", "mean"))
ms["ust_sinir"] = np.r_[sinir, 1.0][ms.index - 1]
print(ms.round(4).to_string())

# 6) TTC ve PIT: aynı borçlu ekonominin farklı yıllarında (Vasicek, rho = 0,12)
rho, ttc = 0.12, np.array([0.005, 0.02, 0.08])
for z in [-2, -1, 0, 1, 2]:
    pit = norm.cdf((norm.ppf(ttc) - np.sqrt(rho) * z) / np.sqrt(1 - rho))
    print(f"z = {z:+d}: TTC {ttc} -> PIT {np.round(pit, 4)}")
```

Çıktı:

```text
gecikme          WoE [ 0.575 -0.693 -1.609]  IV 0.627
limit kullanımı  WoE [ 0.916  0.    -1.099]  IV 0.604
yaş              WoE [-0.693  0.087  0.182]  IV 0.083
tek değişken: sabit = 2.1972 (ln 9 = 2.1972), beta = 1.0000

Factor = 28.854, Offset = 487.123
gecikme          puanlar: [198.5, 165.5, 141.8]
limit kullanımı  puanlar: [204.7, 183.5, 158.2]
yaş              puanlar: [163.5, 186.0, 188.8]
Örnek müşteri: ln(odds) = 2.8045, odds = 16.52, PD = 0.0571, puan = 568.0

Kutu sınırları ve IV:
  gecikme   [1. 2. 3.]  IV 1.494
  kullanim  [0.22 0.33 0.44 0.55 0.66 0.77 0.88 0.99]  IV 1.160
  yas       [23.99 32.21 35.19 38.03 43.77 47.3  52.18]  IV 0.047
  basvuru   [1. 2. 3.]  IV 0.301
WoE modeli katsayıları: {'const': 2.378, 'gecikme': 0.786, 'kullanim': 0.616, 'yas': 1.237, 'basvuru': 0.355}
WoE değişkenleri arası korelasyon (gecikme-kullanım): 0.457
Zaman dışı Gini: WoE 0.6823 (5 parametre) | kukla 0.6843 (22 parametre) | ham değişken 0.6924

Senaryo: MAR, doğru model
                             yontem  sabit  b_x1  b_x2  reddedilenlerde_tahmin  gercek
bütün başvurular (ulaşılamaz ideal) -2.207 0.996 0.614                   0.257   0.257
             sadece kabul edilenler -2.212 0.961 0.592                   0.249   0.257
            bulanık artırma (fuzzy) -2.212 0.961 0.592                   0.249   0.257
           sert kesim (hard cutoff) -2.622 2.784 1.731                   0.518   0.257
       ters olasılık ağırlığı (IPW) -2.215 0.961 0.588                   0.248   0.257

Senaryo: MAR, yanlış model
                             yontem  sabit  b_x1  b_x2  reddedilenlerde_tahmin  gercek
bütün başvurular (ulaşılamaz ideal) -1.796 1.205 0.553                   0.362   0.365
             sadece kabul edilenler -1.997 0.428 0.483                   0.197   0.365
            bulanık artırma (fuzzy) -1.997 0.428 0.483                   0.197   0.365
           sert kesim (hard cutoff) -1.993 1.656 1.858                   0.501   0.365
       ters olasılık ağırlığı (IPW) -1.796 1.015 0.491                   0.324   0.365

Senaryo: MNAR
                             yontem  sabit  b_x1  b_x2  reddedilenlerde_tahmin  gercek
bütün başvurular (ulaşılamaz ideal) -1.989 0.911 0.544                   0.250   0.307
             sadece kabul edilenler -2.523 0.601 0.392                   0.129   0.307
            bulanık artırma (fuzzy) -2.523 0.601 0.392                   0.129   0.307
           sert kesim (hard cutoff) -2.464 2.502 1.589                   0.437   0.307
       ters olasılık ağırlığı (IPW) -2.525 0.560 0.369                   0.124   0.307

Geliştirme dönemi kötü oranı 0.0861, ortalama PD 0.0861; log-odds kayması -0.8156; kalibrasyon sonrası ortalama PD 0.0460
Sıralama değişmez mi? Gini önce/sonra: 0.701 0.701
Ortalamayı tam %4'e getiren kayma -0.9853 -> ortalama PD 0.0400
         adet  ort_PD  gozlenen  ust_sinir
derece                                    
1         492  0.0050    0.0041      0.005
2        9272  0.0078    0.0095      0.010
3       12780  0.0144    0.0171      0.020
4       12087  0.0285    0.0292      0.040
5        9418  0.0571    0.0534      0.080
6        6223  0.1128    0.1014      0.160
7        4997  0.2243    0.2203      0.320
8        4731  0.4653    0.4796      1.000
z = -2: TTC [0.005 0.02  0.08 ] -> PIT [0.0224 0.0734 0.2238]
z = -1: TTC [0.005 0.02  0.08 ] -> PIT [0.0087 0.0344 0.1295]
z = +0: TTC [0.005 0.02  0.08 ] -> PIT [0.003  0.0143 0.0671]
z = +1: TTC [0.005 0.02  0.08 ] -> PIT [0.0009 0.0053 0.0309]
z = +2: TTC [0.005 0.02  0.08 ] -> PIT [0.0002 0.0017 0.0127]
```

Çıktının ilk kısmı elle yaptığımız hesapları doğrular: WoE'ler, IV'ler, puan tablosu ve örnek müşterinin 568 puanı aynıdır; tek değişkenli modelde sabit $\ln 9 = 2{,}1972$ ve katsayı tam 1'dir. Büyük veride gecikme ve kullanımın IV'si 1'in üstündedir; bu kurgusal veri bilerek güçlü değişkenlerle üretildi, gerçek bir portföyde bu kadar yüksek IV sızıntı açısından incelenmelidir. Ret çıkarımı tablolarında bulanık artırma satırının her senaryoda "sadece kabul edilenler" satırıyla aynı olması, yukarıdaki teorik sonucun sayısal kanıtıdır.

## Sık görülen sorunlar ve nasıl çözülür?

- **Performans penceresi kısa.** Kötülerin bir kısmı henüz ortaya çıkmamıştır ve "iyi" etiketi alır. *Çözüm:* vintage analiziyle birikimli kötü oranının düzleştiği süreyi bul ve pencereyi ona göre seç.
- **Sızıntı.** Gözlem noktasından sonra oluşan bilgi (örneğin tahsilat bölümünün notu) modele girer ve IV olağanüstü yüksek çıkar. *Çözüm:* her değişkenin hangi tarihte bilindiğini kontrol et; IV 0,5'in üstündeyse değişkeni özellikle incele.
- **Ters işaretli katsayılar.** İlişkili değişkenler yüzünden bir değişkenin katsayısı negatife döner ve puan tablosu savunulamaz hale gelir. *Çözüm:* korelasyonlu değişkenlerden birini çıkar, kutulamayı gözden geçir ya da işaret kısıtlı tahmin kullan.
- **Aşırı kutulama ve iyimser performans.** WoE hedefle hesaplandığı için çok ince kutular eğitimde iyi, yeni veride kötü sonuç verir. *Çözüm:* kutulamayı sadece eğitim verisinde yap, kutu başına en az gözlem şartı koy ve performansı zaman dışı örneklemde ölç.
- **Seçilim yanlılığı.** Sadece kabul edilenlerle kurulan model reddedilenlerin riskini küçümser. *Çözüm:* önce seçilimin neye dayandığını anla; esnek model biçimi ve IPW (MAR), büro verisi ya da kontrollü onay deneyi (MNAR).
- **Yanlış seviyede PD.** Geliştirme döneminin kötü oranı uzun dönem ortalamasından farklıdır. *Çözüm:* log-odds'u, ortalama PD hedefe eşit olacak şekilde sayısal olarak kaydır; kaydırmanın sıralamayı değiştirmediğini kontrol et.
- **TTC ile PIT'i karıştırmak.** Sermaye için üretilmiş bir PD'yi IFRS 9 karşılığında olduğu gibi kullanmak ya da tersi. *Çözüm:* her PD'nin hangi amaçla ve hangi felsefeyle üretildiğini belgele; dönüşüm için ekonomik senaryolar ve Vasicek bağlantısı kullan.
- **Model zamanla bozulur.** Müşteri profili ve ekonomi değiştikçe puan dağılımı kayar. *Çözüm:* PSI ve CSI ile dağılımı, Gini ile ayırt ediciliği, binom testiyle kalibrasyonu düzenli izle ([IFRS 9 ve model doğrulama](#ifrs9-dogrulama)).

## Kendini sına

<details><summary>1. Bir kutuda 600 iyi ve 150 kötü var; portföyde toplam 12.000 iyi ve 1.000 kötü var. WoE nedir?</summary>

İyi payı $600/12.000 = 0{,}05$, kötü payı $150/1.000 = 0{,}15$. $\text{WoE} = \ln(0{,}05/0{,}15) = \ln(1/3) = -1{,}099$. Kutu ortalamadan risklidir; bu kutudaki müşterilerin oranı portföy ortalamasının üçte biridir.
</details>

<details><summary>2. WoE ile kodlanmış tek bir değişkenle lojistik regresyon kuruyorsun; portföyde 19.000 iyi ve 1.000 kötü var. Katsayı ve sabit kaç çıkar?</summary>

Katsayı tam 1, sabit $\ln(19.000/1.000) = \ln 19 = 2{,}944$ çıkar. Model her kutunun gözlenen log-odds'unu tam olarak üretir ve gözlenen log-odds $\ln(G/B) + \text{WoE}_i$'dir.
</details>

<details><summary>3. Çok değişkenli bir WoE modelinde gecikmenin katsayısı 0,55, bağımsız bir değişken olan bölgenin katsayısı 1,15 çıkıyor. Bunlar sorun mu?</summary>

Hayır, ikisi de beklenen davranıştır. Gecikme başka değişkenlerle ilişkili olduğu için ortak kanıt bölüşülür ve katsayı 1'in altına iner. Bölge diğerlerinden bağımsızsa daraltılamazlık yüzünden koşullu etkisi marjinal etkisinden (WoE'den) büyüktür ve katsayı 1'in üstüne çıkabilir. Sorun olan, negatif bir katsayıdır.
</details>

<details><summary>4. PDO = 40, 20:1 oranında 500 puan. Factor, Offset ve 580 puanın oranı nedir?</summary>

$\text{Factor} = 40/\ln 2 = 57{,}71$; $\text{Offset} = 500 - 57{,}71 \times \ln 20 = 500 - 57{,}71 \times 2{,}996 = 327{,}1$. 580 puan 500'ün 80 puan, yani iki PDO üstündedir; oran $20 \times 2^2 = 80{:}1$, PD $1/81 \approx \%1{,}2$'dir.
</details>

<details><summary>5. Bir analist bulanık artırmayla ret çıkarımı yaptığını, ama katsayıların hiç değişmediğini söylüyor. Kodda hata mı var?</summary>

Büyük olasılıkla hayır. Reddedilenlerin ağırlıkları aynı modelin tahminlerinden geliyor ve model aynı biçimde yeniden kuruluyorsa, eski katsayılar en çok olabilirlik denklemini sağlamaya devam eder; reddedilenlerin katkısı $(\text{PD} - \hat p)x = 0$'dır. Yöntem yeni bilgi eklemez.
</details>

<details><summary>6. Eski kabul kararlarında kredi uzmanlarının görüşme izlenimi de kullanılmış, ama bu bilgi veride yok. Hangi ret çıkarımı yaklaşımı işe yarar?</summary>

Bu MNAR durumudur: aynı gözlenen özelliklere sahip kabul edilenler reddedilenlerden daha iyidir. Sadece veride olan değişkenleri kullanan yöntemler (sert kesim, parselleme, IPW) yanlılığı düzeltemez. Reddedilenlerin başka kurumlardaki ödeme davranışını kredi bürosundan almak ya da eşiğin altındaki başvuruların küçük rastgele bir kısmını onaylamak gerekir.
</details>

<details><summary>7. TTC PD'si %2 olan bir müşterinin derecesi bir TTC sistemde kriz yılında değişmedi, ama o derecenin gerçekleşen temerrüt oranı %6 oldu. Model hatalı mı?</summary>

Mutlaka değil. TTC sistemde derecelerin gerçekleşen temerrüt oranı döngüyle dalgalanır; Vasicek formülüne göre $\rho = 0{,}12$ ve kötü bir yılda ($z \approx -1{,}7$) %2'lik TTC PD yaklaşık %6'lık bir PIT temerrüt oranına karşılık gelir. Değerlendirme uzun dönem ortalamasıyla ve döngü boyunca yapılmalıdır.
</details>

## Kaynaklar

- Siddiqi, N. (2017), *Intelligent Credit Scoring*, 2. baskı, Wiley.
- Thomas, L. C., Crook, J. N. ve Edelman, D. B. (2017), *Credit Scoring and Its Applications*, 2. baskı, SIAM.
- Anderson, R. (2007), *The Credit Scoring Toolkit*, Oxford University Press.
- Baesens, B., Rösch, D. ve Scheule, H. (2016), *Credit Risk Analytics*, Wiley.
- Hand, D. J. ve Henley, W. E. (1993), "Can reject inference ever work?", *IMA Journal of Mathematics Applied in Business and Industry*.
- Crook, J. ve Banasik, J. (2004), "Does reject inference really improve the performance of application scoring models?", *Journal of Banking & Finance*.
- Banasik, J. ve Crook, J. (2007), "Reject inference, augmentation, and sample selection", *European Journal of Operational Research*.
- Gail, M. H., Wieand, S. ve Piantadosi, S. (1984), "Biased estimates of treatment effect in randomized experiments with nonlinear regressions and omitted covariates", *Biometrika* (lojistik regresyonda daraltılamazlık).
- Basel Committee on Banking Supervision, Basel Framework CRE36 (IRB minimum gereklilikleri: derece sayısı, PD tahmini).
- Aguais, S. ve diğerleri (2004), "Point-in-time versus through-the-cycle ratings", *The Basel Handbook*, Risk Books.

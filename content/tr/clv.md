## Bu konu neden var?

Bir spor salonu sahibi, Instagram reklamlarına her yeni üye için ortalama 800 TL harcıyor. Bu çok mu, az mı? Cevap, bir üyenin salona ömrü boyunca ne kadar kâr bırakacağına bağlıdır. Üye ayda 150 TL kâr bırakıyor ve ortalama 3 ay kalıp ayrılıyorsa, 800 TL'lik reklam zarar ettirir; ortalama 2 yıl kalıyorsa iyi bir yatırımdır. İşte **customer lifetime value (CLV, müşteri yaşam boyu değeri)** bu soruya cevap verir: bir müşterinin şirketle ilişkisi boyunca bırakacağı **gelecekteki kârın bugünkü değeri**.

CLV üç tür karar için kullanılır. Birincisi, **müşteri kazanma bütçesi**: bir kanaldan gelen müşterilerin CLV'si, o kanalda müşteri başına harcanabilecek paranın (customer acquisition cost, CAC) üst sınırıdır. İkincisi, **elde tutma önceliği**: ayrılmak üzere olan iki müşteriden hangisine kampanya yapılacağına karar verirken, kaybedildiğinde daha çok değer götürecek olana öncelik verilir. Üçüncüsü, **müşteri tabanının değeri**: bir şirketin müşterilerinin toplam CLV'si, o şirketin değerinin önemli bir parçasıdır; abonelik şirketleri satın alınırken bu hesap yapılır.

[RFM](#rfm) bir müşterinin **geçmişini** özetler; CLV ise **geleceğini** tahmin eder. Bu sayfa üç adımda ilerliyor: önce müşterinin ne zaman ayrıldığını gördüğümüz işler için basit formül, sonra ayrılışın görünmediği işler için BG/NBD modeli, en son da sepet büyüklüğünü tahmin eden Gamma-Gamma modeli.

> **Gerçek hayatta:** bir online kitapçı, yeni müşteri kampanyası için iki kanalı karşılaştırıyor. Arama reklamından gelen müşteriler daha pahalıya geliyor (müşteri başına 180 TL), indirim kuponu sitesinden gelenler ucuz (60 TL). Ama bir yıl sonra bakıldığında kupon sitesinden gelenlerin çoğu bir daha alışveriş yapmamış; tahmini 12 aylık CLV'leri 45 TL, arama reklamından gelenlerinki 260 TL. Ucuz kanal aslında zarar ettiriyor.

**Kısaca:** CLV, bir müşterinin gelecekte bırakacağı kârın bugünkü değeridir; müşteri kazanma bütçesini, elde tutma önceliğini ve müşteri tabanının değerini belirlemek için kullanılır.

## İki farklı dünya: sözleşmeli ve sözleşmesiz ilişkiler

CLV'yi nasıl hesaplayacağımız, müşterinin ayrıldığını görüp göremediğimize bağlıdır. Fader ve Hardie'nin yaygın kullanılan sınıflandırması iki soruya bakar.

**Sözleşmeli (contractual) mi, sözleşmesiz (non-contractual) mi?** Bir dijital yayın platformunda veya mobil hatta müşteri ayrıldığında aboneliğini iptal eder; ayrılış **görünür**. Bir kafede, bir e-ticaret sitesinde veya bir kitapçıda ise müşteri "artık gelmeyeceğim" demez, sadece gelmeyi bırakır. Üç aydır gelmeyen biri ayrılmış mıdır, yoksa uzun bir tatilde midir? Ayrılış **görünmez**; bunu ancak tahmin edebiliriz.

**Alışveriş fırsatı sürekli mi, belirli anlarda mı?** Bir e-ticaret sitesinden her an alışveriş yapılabilir (sürekli); yıllık bir konferansa ise sadece yılda bir kez kayıt olunabilir (kesikli).

| | Sürekli alışveriş fırsatı | Belirli anlarda alışveriş |
|---|---|---|
| **Sözleşmeli** (ayrılış görünür) | Kredi kartı, mobil hat ek paketleri | Dijital yayın aboneliği, yıllık sigorta poliçesi |
| **Sözleşmesiz** (ayrılış görünmez) | E-ticaret, kafe, market | Yıllık festival, okul dönemi kırtasiye alışverişi |

Sözleşmeli işlerde basit formül ve onun geliştirilmiş hâlleri kullanılır. Sözleşmesiz işlerde ise BG/NBD ve Pareto/NBD gibi, "müşteri hâlâ aktif mi?" sorusunu olasılıkla cevaplayan modeller gerekir.

**Kısaca:** müşterinin ayrıldığını görebiliyorsak (abonelik) basit elde tutma formülleri, göremiyorsak (perakende) ayrılışı tahmin eden olasılık modelleri kullanılır.

## Basit formül: marj, elde tutma ve iskonto

En basit durumu düşünelim: bir müzik yayın platformu. Her abone ayda $m$ TL kâr bırakıyor ve her ayın sonunda abonelerin $r$ oranı kalmaya devam ediyor, $1 - r$ oranı iptal ediyor. Bir müşterinin $t$. ayda hâlâ abone olma olasılığı $r^t$'dir: birinci ay sonunda $r$, ikinci ay sonunda $r \cdot r$, ve böyle devam eder. Bugün kazanılan 1 TL'nin gelecekte kazanılan 1 TL'den değerli olduğunu da hesaba katmak için her ayın kârını bir iskonto oranıyla ($d$) bugüne çekeriz. Bütün ayların beklenen kârlarını toplarsak:

$$\text{CLV} = \sum_{t=1}^{\infty} \frac{m \, r^t}{(1+d)^t} = \frac{m \, r}{1 + d - r}$$

**Terimler:**
- $m$: bir müşterinin bir dönemde (burada bir ayda) bıraktığı **kâr marjı**, TL cinsinden. Ciro değil kârdır: 100 TL'lik abonelikten içerik ve ödeme maliyetleri düşüldükten sonra kalan 60 TL gibi. Örnekte $m = 60$.
- $r$: **elde tutma oranı (retention rate)**, bir dönemin başında müşteri olanların dönem sonunda hâlâ müşteri olma olasılığı; 0 ile 1 arasında. Örnekte $r = 0{,}90$, yani her ay abonelerin %10'u ayrılıyor.
- $d$: dönemlik **iskonto oranı (discount rate)**; paranın zaman değerini ve riski yansıtır, genellikle şirketin sermaye maliyetinden türetilir. Örnekte aylık $d = 0{,}01$ (yaklaşık yıllık %12,7).
- $t$: dönem numarası (ay). $r^t$, müşterinin $t$. ayda hâlâ kalmış olma olasılığıdır; $(1+d)^t$ ile bölmek, $t$ ay sonraki parayı bugüne çevirir.
- Sağdaki kapalı form, terimleri $r/(1+d)$ oranıyla küçülen bir geometrik serinin toplamıdır.

**El örneği.** $m = 60$, $r = 0{,}90$, $d = 0{,}01$ için:

$$\text{CLV} = \frac{60 \times 0{,}90}{1{,}01 - 0{,}90} = \frac{54}{0{,}11} \approx 490{,}9 \text{ TL}$$

Bu abone, beklenen ömrü boyunca bugünkü parayla yaklaşık 491 TL kâr bırakır. Eğer bir aboneyi kazanmak 550 TL'ye mal oluyorsa, bu kanal zarar ettirir. Ayrıca **beklenen müşteri ömrü** $1/(1-r) = 1/0{,}10 = 10$ aydır; ve CLV'nin yaklaşık %75'i ilk 12 ayda kazanılır, çünkü $1 - (0{,}90/1{,}01)^{12} \approx 0{,}75$.

**Elde tutma oranının gücü.** Aynı $m$ ve $d$ ile $r$'yi değiştirelim: $r = 0{,}80$ iken CLV $48/0{,}21 \approx 229$ TL, $r = 0{,}90$ iken 491 TL, $r = 0{,}95$ iken $57/0{,}06 = 950$ TL. Elde tutmayı 5 puan artırmak değeri neredeyse ikiye katlıyor. Elde tutma kampanyalarının bu kadar önemsenmesinin sebebi budur.

**Kaynaklar arasındaki küçük fark.** Gupta ve Lehmann'ın yaygınlaşan formülü yukarıdaki gibidir ve ilk marjın birinci ayın **sonunda**, müşteri kalırsa kazanıldığını varsayar. Bazı kaynaklar ise ilk marjın müşteri kazanıldığı anda alındığını kabul eder; o zaman seriye $t = 0$ terimi eklenir ve formül $m(1+d)/(1+d-r)$ olur. Örneğimizde bu, 491 yerine 551 TL verir. İkisi de doğrudur; önemli olan, şirketin ödeme düzenine uygun olanı seçip CAC ile aynı tanımla karşılaştırmaktır. Peşin ödenen bir abonelikte ikinci form daha gerçekçidir.

**Kısaca:** basit CLV formülü, her ay kalan müşterilerden kazanılan marjın bugüne iskonto edilmiş toplamıdır; elde tutma oranındaki küçük artışlar değeri çok büyütür.

## "Ortalama müşteri" tuzağı

Basit formül herkesin aynı $r$ ile ayrıldığını varsayar. Gerçekte müşteriler birbirinden farklıdır: bazıları çok sadıktır, bazıları ilk aydan sonra gider. Bu farkı yok saymak CLV'yi sistematik olarak **düşük** tahmin ettirir.

Bir örnekle görelim: abonelerin yarısı her ay %95 olasılıkla kalıyor (sadıklar), yarısı %60 olasılıkla (kararsızlar). İlk ay sonunda gözlenen elde tutma oranı $0{,}5 \times 0{,}95 + 0{,}5 \times 0{,}60 = 0{,}775$ olur. Bu ortalamayı basit formüle koyarsak CLV $60 \times 0{,}775 / (1{,}01 - 0{,}775) \approx 198$ TL çıkar. Oysa iki grubun CLV'lerini ayrı ayrı hesaplayıp ortalarsak: sadıklar $60 \times 0{,}95/0{,}06 = 950$ TL, kararsızlar $60 \times 0{,}60/0{,}41 \approx 88$ TL, ortalama **519 TL**. Gerçek değer, ortalama müşteri varsayımıyla hesaplanandan iki buçuk kat büyük.

Bunun izi verilerde de görülür: **gözlenen elde tutma oranı zamanla yükselir**. Yukarıdaki karışımda 1. ay oranı 0,775, 2. ay 0,815, 3. ay 0,85, 4. ay 0,88, 6. ay 0,918 olur. Bu, müşterilerin zamanla sadıklaştığı anlamına gelmez; kolay ayrılanlar erken gider ve geriye kalanlar zaten sadık olanlardır. Buna **hayatta kalan yanlılığı (survivorship)** veya **sıralama etkisi** denir. [Cohort analizinde](#cohort) eğrilerin zamanla düzleşmesinin bir sebebi de budur.

**Nasıl çözülür?** Üç yol var. Birincisi, CLV'yi tek bir ortalamayla değil, **segment veya cohort bazında** hesaplayıp toplamak (örneğin kanal, plan türü veya ilk aydaki kullanım yoğunluğuna göre). İkincisi, müşteriler arası farkı doğrudan modelleyen **shifted Beta-Geometric (sBG)** modelini kullanmak: Fader ve Hardie'nin önerdiği bu modelde her müşterinin kendi ayrılma olasılığı vardır ve bu olasılıklar müşteriler arasında bir Beta dağılımına uyar; birkaç aylık elde tutma verisinden çok daha iyi uzun vadeli tahminler üretir. Üçüncüsü, ayrılma olasılığını müşteri özelliklerinden tahmin eden bir [churn modeli](#churn) ya da [survival analizi](#survival) kurup her müşteriye kendi $r$'sini vermek.

**Kısaca:** müşteriler arası farklılığı yok sayıp tek bir ortalama elde tutma oranı kullanmak CLV'yi ciddi biçimde düşük tahmin ettirir; segment bazında hesap, sBG modeli veya churn modelleri bu sorunu çözer.

## Sözleşmesiz işlerde sorun: ayrılış görünmez

Bir kitapçının iki müşterisine bakalım. İkisi de 40 hafta önce ilk alışverişini yapmış ve o zamandan beri 6 kez daha gelmiş. Ayşe'nin son alışverişi 2 hafta önce; Burak'ınki 28 hafta önce. Hangisi hâlâ müşterimiz? Sezgimiz Ayşe diyor. Peki Burak kesin ayrılmış mı? Ya ayda bir gelen biri değil de yılda iki kez gelen biriyse?

Pratikte sık yapılan bir şey, "90 gündür alışveriş yapmayan müşteri ayrılmıştır" gibi sabit bir kural koymaktır. Bu kural keyfidir ve herkese aynı davranır: haftada bir gelen bir müşterinin 90 günlük sessizliği çok endişe vericidir, yılda iki kez gelen bir müşterininki ise olağandır. İhtiyacımız olan, **sıklık ve son alışveriş zamanını birlikte okuyup** her müşteri için "hâlâ aktif olma olasılığı" veren bir model. BG/NBD tam olarak bunu yapar ve sadece üç sayıya ihtiyaç duyar:

- $x$: **tekrar alışveriş sayısı**; ilk alışveriş sayılmaz. Ayşe ve Burak için $x = 6$.
- $t_x$: **son alışverişin zamanı**, ilk alışverişten itibaren ölçülür. Ayşe için 38 hafta, Burak için 12 hafta.
- $T$: **müşterinin yaşı**, ilk alışverişten bugüne geçen süre. İkisi için de 40 hafta.

**Notasyon uyarısı.** Bu üçü RFM'in R ve F'sine çok benzer ama birebir aynı değildir. RFM'deki recency "son alışverişten bu yana geçen gün", yani $T - t_x$'tir; BG/NBD literatüründe ve `lifetimes` kütüphanesinde ise "recency" kelimesi $t_x$ için kullanılır, yani ilk alışverişten son alışverişe kadar geçen süre. Ayşe'nin RFM recency'si 2 hafta, `lifetimes` recency'si 38 haftadır. Frequency de RFM'de toplam alışveriş sayısıyken burada tekrar alışveriş sayısıdır (7 değil 6). Kod yazarken bu fark sık yapılan bir hatadır.

**Kısaca:** sözleşmesiz işlerde müşterinin ayrıldığı görünmez; sabit "X gün" kuralları keyfidir, BG/NBD ise tekrar alışveriş sayısı, son alışveriş zamanı ve müşteri yaşından aktif olma olasılığını hesaplar.

## BG/NBD modeli: dört varsayımlık bir hikâye

Fader, Hardie ve Lee'nin 2005'te önerdiği BG/NBD (Beta-Geometric / Negative Binomial Distribution) modeli, müşterinin davranışını dört basit varsayımla anlatır. Önce hikâyeyi düz cümlelerle, sonra her parçanın matematiksel karşılığını görelim.

1. **Aktifken rastgele alışveriş yapar.** Aktif bir müşteri kendi temposunda alışveriş yapar; Ayşe haftada ortalama 0,15 kez, Burak 0,5 kez gibi. Alışverişler arasındaki süreler rastgeledir. Matematikte bu, alışveriş sayısının ortalaması $\lambda t$ olan bir [Poisson dağılımına](#kesikli-dagilim) uymasıdır; $\lambda$ müşterinin haftalık alışveriş hızıdır.
2. **Herkesin temposu farklıdır.** $\lambda$ müşteriden müşteriye değişir ve bu değişkenlik bir [Gamma dağılımına](#surekli-dagilim) uyar. Gamma'nın iki parametresi $r$ ve $\alpha$'dır; ortalama hız $r/\alpha$'dır.
3. **Her alışverişten sonra bir daha gelmeme ihtimali vardır.** Her alışverişin hemen ardından müşteri $p$ olasılıkla "kalıcı olarak ayrılır" ve bir daha gelmez. Bu, bir zar atmaya benzer: her alışverişten sonra bir kez atılır. Ayrılmadan önceki alışveriş sayısı geometrik dağılıma uyar.
4. **Herkesin ayrılma eğilimi farklıdır.** $p$ de müşteriden müşteriye değişir ve bir Beta dağılımına uyar; parametreleri $a$ ve $b$'dir, ortalama ayrılma olasılığı $a/(a+b)$'dir.

Son olarak, hız $\lambda$ ile ayrılma olasılığı $p$'nin birbirinden **bağımsız** olduğu varsayılır. Model, bütün müşterilerin $(x, t_x, T)$ değerlerinden dört parametreyi ($r, \alpha, a, b$) en çok olabilirlik (maximum likelihood) ile tahmin eder.

**Terimler:**
- $\lambda$: aktif bir müşterinin birim zamanda (burada haftada) beklenen alışveriş sayısı; 0'dan büyük. Ayşe gibi biri için 0,15/hafta olabilir.
- $r$ ve $\alpha$: hızların müşteriler arasındaki dağılımını belirleyen Gamma parametreleri. Ortalama hız $r/\alpha$; örneğimizde $r = 0{,}5$, $\alpha = 8$ hafta, yani ortalama aktif müşteri haftada $0{,}0625$ kez (yaklaşık 16 haftada bir) alışveriş yapar. $r$ küçükse müşteriler arasında tempo farkı büyüktür.
- $p$: bir alışverişin hemen ardından kalıcı olarak ayrılma olasılığı; 0 ile 1 arasında.
- $a$ ve $b$: ayrılma olasılıklarının müşteriler arasındaki dağılımını belirleyen Beta parametreleri. Ortalama ayrılma olasılığı $a/(a+b)$; örneğimizde $a = 0{,}6$, $b = 2{,}5$, yani ortalama müşteri her alışverişten sonra yaklaşık %19 olasılıkla ayrılır.
- $x$, $t_x$, $T$: yukarıda tanımlanan, her müşteri için veriden gelen üç sayı.

### Hâlâ aktif mi? P(alive)

Modelin en çok kullanılan çıktısı, bir müşterinin bugün hâlâ aktif olma olasılığıdır:

$$P(\text{aktif} \mid x, t_x, T) = \frac{1}{1 + \dfrac{a}{b + x - 1}\left(\dfrac{\alpha + T}{\alpha + t_x}\right)^{r + x}} \qquad (x > 0)$$

**Terimler:**
- $\dfrac{a}{b+x-1}$: "son alışverişten sonra ayrılmış olma" yönündeki önsel ağırlık. $x$ büyüdükçe küçülür: çok kez geri gelmiş bir müşterinin ayrılma eğilimi düşüktür.
- $\dfrac{\alpha+T}{\alpha+t_x}$: son alışverişten bu yana geçen sessiz dönemin ne kadar uzun olduğunu ölçer. $t_x = T$ ise (müşteri bugün gelmişse) 1'dir; sessizlik uzadıkça büyür.
- $r + x$ üssü: sessizliğin ne kadar "şüpheli" olduğunu belirler. Çok alışveriş yapmış ($x$ büyük) bir müşteride üs büyüktür, aynı sessizlik çok daha hızlı alarm verir.
- Paydanın tamamı büyüdükçe olasılık düşer. $x = 0$ için modelde formül 1 verir; bunun neden bir sorun olduğunu aşağıda tartışıyoruz.

**El örneği.** Parametreler $r = 0{,}5$, $\alpha = 8$, $a = 0{,}6$, $b = 2{,}5$. Her iki müşteri için önsel ağırlık $0{,}6/(2{,}5 + 6 - 1) = 0{,}6/7{,}5 = 0{,}08$ ve üs $0{,}5 + 6 = 6{,}5$.

- **Ayşe** ($t_x = 38$, $T = 40$): oran $(8+40)/(8+38) = 48/46 \approx 1{,}0435$; $1{,}0435^{6{,}5} \approx 1{,}319$. Payda $1 + 0{,}08 \times 1{,}319 \approx 1{,}106$; $P(\text{aktif}) \approx 0{,}905$.
- **Burak** ($t_x = 12$, $T = 40$): oran $48/20 = 2{,}4$; $2{,}4^{6{,}5} \approx 296$. Payda $1 + 0{,}08 \times 296 \approx 24{,}7$; $P(\text{aktif}) \approx 0{,}041$.

Aynı sayıda alışveriş yapmış iki müşteriden Ayşe %90,5, Burak sadece %4 olasılıkla hâlâ aktif. Burak'ın temposu ortalama 2 haftada bir gelmekken (12 haftada 6 tekrar), 28 haftalık sessizliği çok şüphelidir.

### Gelecekte kaç alışveriş?

Modelin ikinci çıktısı, önümüzdeki $t$ dönemde beklenen alışveriş sayısıdır. Formülü bir hipergeometrik fonksiyon içerdiği için elle hesaplanmaz; `lifetimes` veya PyMC-Marketing gibi kütüphaneler hesaplar. Mantığı basittir: **müşteri aktifse beklenen alışveriş sayısı × aktif olma olasılığı**, müşterinin kendi temposuna göre güncellenmiş hâliyle. Aşağıdaki tablo beş müşteri için değerleri gösteriyor; hepsi kendi yazdığımız formülle ve `lifetimes` ile ayrı ayrı hesaplanıp karşılaştırıldı.

| Müşteri | $x$ | $t_x$ (hafta) | $T$ (hafta) | Sessiz dönem | $P(\text{aktif})$ | Önümüzdeki 12 haftada beklenen alışveriş |
|---|---|---|---|---|---|---|
| Ayşe | 6 | 38 | 40 | 2 | 0,905 | 1,39 |
| Burak | 6 | 12 | 40 | 28 | 0,041 | 0,06 |
| Cem | 0 | 0 | 40 | 40 | 1,000 | 0,12 |
| Deniz | 1 | 30 | 40 | 10 | 0,746 | 0,27 |
| Elif | 1 | 2 | 40 | 38 | 0,284 | 0,10 |

Cem'e dikkat et: 40 haftadır hiç geri gelmemiş, ama model onu %100 aktif sayıyor ve Elif'ten daha fazla alışveriş bekliyor. Bu, BG/NBD'nin bilinen bir zayıflığıdır; "sorunlar ve çözümler" bölümünde döneceğiz.

**Kısaca:** BG/NBD, müşterinin aktifken Poisson temposuyla alışveriş yaptığını ve her alışverişten sonra bir olasılıkla kalıcı olarak ayrıldığını varsayar; tempo ve ayrılma eğilimi müşteriden müşteriye değişir. Çıktıları hâlâ aktif olma olasılığı ve gelecekteki beklenen alışveriş sayısıdır.

## Gamma-Gamma modeli: sepet ne kadar büyük olacak?

BG/NBD **kaç kez** alışveriş yapılacağını söyler, ama **ne kadar** harcanacağını söylemez. Bunun için Fader, Hardie ve Lee'nin Gamma-Gamma modeli kullanılır. Hikâye şöyle: her müşterinin kendine özgü bir "tipik sepet" büyüklüğü vardır ve tek tek siparişleri bu değerin etrafında dalgalanır. Tipik sepetler de müşteriden müşteriye değişir. Model, bir müşterinin gelecekteki ortalama sepetini, **kendi gözlenen ortalaması ile tüm müşterilerin ortalaması arasında** bir yerde tahmin eder:

$$E[M \mid x, \bar m] = w \cdot \bar m + (1 - w)\cdot \frac{p\,\gamma}{q - 1}, \qquad w = \frac{p\,x}{p\,x + q - 1}$$

**Terimler:**
- $\bar m$: müşterinin gözlenen tekrar siparişlerinin ortalaması (TL). Gamma-Gamma'da genellikle ilk sipariş hariç tutulur, çünkü ilk sipariş çoğu zaman kampanyalı veya farklıdır.
- $x$: tekrar alışveriş sayısı; ortalamanın kaç siparişe dayandığı.
- $p$: bir müşterinin siparişlerinin kendi tipik değeri etrafında ne kadar dalgalandığını belirler; $p$ büyükse siparişler tutarlıdır.
- $q$ ve $\gamma$: tipik sepetlerin müşteriler arasındaki dağılımını belirler. $p\gamma/(q-1)$ **tüm müşterilerin ortalama sepeti**dir. Örneğimizde $p = 6$, $q = 4$, $\gamma = 125$, ortalama $6 \times 125/3 = 250$ TL.
- $w$: müşterinin kendi ortalamasına verilen **ağırlık**, 0 ile 1 arasında. Az siparişi olan müşteride küçüktür (kendi ortalamasına pek güvenilmez), sipariş sayısı arttıkça 1'e yaklaşır.

Bu yapı [Bayesçi çıkarımdaki](#bayes-cikarim) **büzülme (shrinkage)** fikrinin aynısıdır. Tek bir 600 TL'lik siparişi olan bir müşterinin "tipik sepeti 600 TL" demek aceleci olur; belki o tek sipariş bir hediye alışverişiydi. Model bu müşteriyi genel ortalamaya doğru çeker.

**El örneği.** $p = 6$, $q = 4$, $\gamma = 125$:

- Bir tekrar siparişi olan, ortalaması 600 TL müşteri: $w = 6/(6 + 3) = 0{,}667$; $E[M] = 0{,}667 \times 600 + 0{,}333 \times 250 \approx 483$ TL.
- On tekrar siparişi olan, ortalaması yine 600 TL müşteri: $w = 60/63 = 0{,}952$; $E[M] \approx 583$ TL. Artık kendi ortalamasına çok daha fazla güveniliyor.
- Üç tekrar siparişi olan, ortalaması 150 TL müşteri: $w = 18/21 = 0{,}857$; $E[M] \approx 164$ TL; genel ortalamaya doğru biraz yukarı çekiliyor.

Modelin önemli bir varsayımı, **sepet büyüklüğünün alışveriş sıklığından bağımsız** olmasıdır. Sık gelenler sistematik olarak küçük sepetle geliyorsa (örneğin bir markette her gün süt alan müşteri) bu varsayım bozulur. Bu yüzden modeli kurmadan önce tekrar alışveriş sayısı ile ortalama sepet arasındaki korelasyona bakılır; sıfıra yakın olmalıdır.

**Kısaca:** Gamma-Gamma, bir müşterinin gelecekteki ortalama sepetini kendi ortalaması ile genel ortalamanın ağırlıklı ortalaması olarak tahmin eder; az sipariş veren müşterilerin tahmini genel ortalamaya doğru çekilir.

## Parçaları birleştirmek: müşteri başına CLV

Sözleşmesiz bir işte CLV, her gelecek dönem için beklenen alışveriş sayısı ile beklenen sepet ve kâr marjının çarpımının bugüne iskonto edilmiş toplamıdır:

$$\text{CLV}_i = \sum_{k=1}^{K} \frac{\text{marj oranı} \times E[\text{alışveriş}_{i,k}] \times E[M_i]}{(1+d)^k}$$

**Terimler:**
- $E[\text{alışveriş}_{i,k}]$: müşteri $i$'nin $k$. dönemde (örneğin $k$. ayda) beklenen alışveriş sayısı; BG/NBD'den gelir.
- $E[M_i]$: müşterinin beklenen ortalama sepeti; Gamma-Gamma'dan gelir.
- Marj oranı: cironun kâr olarak kalan kısmı; örneğin kitapçıda %30.
- $K$: tahmin ufku (12 ay, 36 ay gibi). Sözleşmesiz işlerde ufuk genellikle sınırlı tutulur, çünkü uzak gelecek tahminleri belirsizdir.
- $d$: dönemlik iskonto oranı.

**El örneği.** Ayşe'nin tekrar siparişlerinin ortalaması 300 TL olsun. Gamma-Gamma ile $w = 36/39 \approx 0{,}923$ ve $E[M] = 6(125 + 6 \times 300)/39 \approx 296$ TL. BG/NBD'ye göre önümüzdeki 12 haftada 1,39 alışveriş bekleniyor. Beklenen ciro $1{,}39 \times 296 \approx 411$ TL; %30 marjla beklenen kâr yaklaşık **123 TL**. Bu kadar kısa bir ufukta iskontonun etkisi %1,5 civarındadır, bu yüzden el hesabında ihmal ettik. Aynı hesap Burak için $0{,}06 \times 296 \times 0{,}30 \approx 5$ TL verir: aynı sayıda alışveriş yapmış iki müşterinin gelecek değeri yaklaşık 22 kat farklı.

**Kısaca:** müşteri başına CLV, BG/NBD'nin beklenen alışveriş sayısı, Gamma-Gamma'nın beklenen sepeti ve kâr marjının çarpılıp bugüne iskonto edilmesiyle bulunur.

## Simülasyon: üç parçayı kendin dene

<!-- sim -->

**Grafikler nasıl okunur?** Görünüm menüsünden üç parçadan birini seç.

*Basit formül görünümünde* yatay eksen ay, dikey eksen o ayın bugünkü değerle beklenen katkısıdır (TL). Mavi çubukların toplamı CLV'dir. $s$ kaydırıcısı sıfırdan büyükken müşterilerin yarısı $r + s$, yarısı $r - s$ oranıyla kalır; kırmızı kesikli çizgi, herkese ortalama $r$ verilseydi hesaplanacak katkıları gösterir. Sayfadaki "ortalama müşteri" örneği için $r = 0{,}775$, $s = 0{,}175$ yap: kutucuklarda 519 TL ile 198 TL'yi ve gözlenen elde tutmanın 0,775'ten 0,948'e yükseldiğini göreceksin.

*BG/NBD görünümünde* üstteki şerit müşterinin geçmişidir: gri nokta ilk alışveriş, mavi noktalar tekrar alışverişler, turuncu bölge son alışverişten bugüne kadar geçen sessiz dönem. Alttaki grafikte yatay eksen sessiz dönemin uzunluğu (hafta), dikey eksen hâlâ aktif olma olasılığıdır. Mavi eğri seçilen $x$ için, mor kesikli eğri sık bir müşteri ($x = 15$), gri kesikli eğri seyrek bir müşteri ($x = 1$) içindir; kırmızı nokta bugünkü müşteridir. Varsayılan ayarlar Ayşe'dir; sessiz dönemi 28 haftaya çıkararak Burak'ı gör.

*Gamma-Gamma görünümünde* yatay eksen tekrar alışveriş sayısı, dikey eksen beklenen ortalama sepettir. Yeşil kesikli çizgi tüm müşterilerin ortalaması (250 TL), turuncu kesikli çizgi müşterinin kendi ortalaması, mavi eğri modelin tahminidir; tahmin, sipariş sayısı arttıkça yeşilden turuncuya doğru kayar.

## Model iyi mi? Holdout kontrolü

CLV modelleri geleceği tahmin ettiği için, doğrulukları ancak geleceğe bakarak ölçülebilir. Standart yöntem **kalibrasyon/holdout ayrımıdır**: verinin ilk kısmıyla (örneğin ilk 52 hafta) model kurulur, sonraki kısımda (26 hafta) gerçekte olanla tahmin karşılaştırılır. Bu, [zaman serisi geri testinin](#ts-backtest) aynı mantığıdır; rastgele bölme yapılmaz, çünkü geleceğin bilgisi geçmişe sızar.

Aşağıdaki Python örneğinde 3.000 müşterili sentetik bir online kitapçı için BG/NBD kalibrasyon döneminde kuruldu ve holdout dönemindeki 26 haftalık tekrar alışverişler tahmin edildi. Müşteriler kalibrasyondaki tekrar alışveriş sayılarına göre gruplanınca:

| Kalibrasyondaki $x$ | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7+ |
|---|---|---|---|---|---|---|---|---|
| Tahmin (ortalama) | 0,20 | 0,39 | 0,64 | 0,89 | 1,27 | 1,60 | 2,15 | 3,24 |
| Gerçek (ortalama) | 0,11 | 0,34 | 0,68 | 0,86 | 1,30 | 1,68 | 2,22 | 3,71 |

Toplamda 1.842 alışveriş tahmin edildi, 1.779 gerçekleşti (%3,5 fazla). Orta gruplarda tahmin çok iyi; ama hiç geri gelmeyenlerde ($x = 0$) model neredeyse iki kat fazla tahmin ediyor ve en sık gelenlerde biraz düşük kalıyor. Böyle bir tablo, toplam hatanın küçük olmasının modelin her yerde iyi olduğu anlamına gelmediğini gösterir.

**Kısaca:** CLV modelleri zamana göre bölünmüş bir holdout döneminde, müşteri gruplarına ayrılarak sınanmalıdır; toplam tahminin tutması tek başına yeterli değildir.

## CLV'yi kararlarda kullanmak

**Müşteri kazanma bütçesi.** Bir kanaldan gelen müşterilerin ortalama CLV'si, o kanalda müşteri başına harcanabilecek tutarın üst sınırıdır. Bu karşılaştırmada CLV ile CAC'nin aynı tanımla (kâr mı ciro mu, iskontolu mu) hesaplanmış olması gerekir.

**Kime öncelik verilecek?** Python örneğinde en yüksek tahmini CLV'ye sahip %10'luk müşteri grubu, toplam 12 aylık tahmini değerin **%62'sini** oluşturuyor. Bu gruptakilerin ortalama 9,4 tekrar alışverişi, %79 aktif olma olasılığı ve 341 TL beklenen sepeti var. Elde tutma kampanyalarında, aktif olma olasılığı düşmeye başlamış yüksek değerli müşteriler en öncelikli gruptur: hem kaybedilecek değerleri büyük, hem de henüz geri kazanılabilirler.

**RFM ile birlikte.** [RFM segmentleri](#rfm) müşterileri anlaşılır gruplara ayırır, CLV ise her müşterinin parasal önemini verir. İkisi birlikte kullanılabilir: örneğin "Kaybedilmemeli" segmentinde CLV'ye göre sıralama yapıp kampanya bütçesini en değerlilerden başlatmak.

**Etkiyi ölçmek.** CLV kimin değerli olduğunu söyler, ama bir kampanyanın kimin davranışını değiştireceğini söylemez. Kampanyaların gerçek etkisi kontrol grubuyla ([A/B testi](#ab-testi)), kimin etkileneceğinin tahmini ise [uplift modelleme](#uplift) ile yapılır.

**Kısaca:** CLV, kanal bütçelerinin üst sınırını ve elde tutma önceliklerini belirler; RFM segmentleriyle birlikte kullanılabilir, ama kampanya etkisi ayrıca ölçülmelidir.

## Sık görülen sorunlar ve nasıl çözülür?

**Hiç geri gelmeyen müşteri %100 aktif görünüyor.** BG/NBD'de müşteri sadece bir alışverişin hemen ardından ayrılabildiği için, tek alışveriş yapıp kaybolan biri modele göre hiç ayrılamamıştır. Tablodaki Cem ve holdout'taki $x = 0$ grubunun fazla tahmin edilmesi bu yüzdendir. *Çözüm:* **MBG/NBD** (Batislam ve arkadaşlarının değiştirilmiş modeli) ilk alışverişten hemen sonra da ayrılmaya izin verir; **Pareto/NBD** (Schmittlein, Morrison ve Colombo, 1987) ayrılmanın herhangi bir anda olabileceğini varsayar. Python örneğindeki holdout'ta üç modelin müşteri başına ortalama mutlak hatası BG/NBD 0,632, MBG/NBD 0,598, Pareto/NBD 0,583 çıktı; $x = 0$ grubu için tahminler sırasıyla 0,197, 0,114 ve 0,099, gerçek 0,11. Sentetik veri ayrılışın herhangi bir anda olduğu varsayımıyla üretildiği için Pareto/NBD'nin kazanması şaşırtıcı değil; gerçek veride hangisinin iyi olduğu holdout ile seçilir.

**Ceza parametresi (penalizer) sonuçları sessizce bozabilir.** `lifetimes` belgelerinde yakınsama için küçük bir ceza (`penalizer_coef`) eklenmesi önerilir. Ama bu ceza parametrelerin karelerini cezalandırdığı için ölçeği büyük parametreleri sıfıra doğru çeker. Python örneğinde 0,001'lik cezayla BG/NBD'nin holdout toplam tahmini 1.842 yerine 2.035'e (%14 fazla) çıktı; Gamma-Gamma'nın ima ettiği ortalama sepet ise gözlenen 256 TL yerine 842 TL oldu. *Çözüm:* önce cezasız kur; sadece yakınsamazsa küçük bir ceza ekle; her zaman holdout tahminini ve modelin ima ettiği ortalama sepetin ($p\gamma/(q-1)$) gözlenen ortalamaya yakın olup olmadığını kontrol et.

**Sıklık ve sepet ilişkili.** Gamma-Gamma'nın bağımsızlık varsayımı bozulursa sepet tahminleri yanlı olur. *Çözüm:* korelasyona bak; ilişki güçlüyse müşterileri segmentlere ayırıp her birinde ayrı model kur ya da ikisini birlikte modelleyen yaklaşımlara (hiyerarşik Bayesçi modeller) geç.

**Mevsimsellik ve değişen davranış.** BG/NBD alışveriş temposunun zamanla değişmediğini varsayar; kasım indirimleri veya bayram alışverişleri bu varsayımı bozar. *Çözüm:* kalibrasyon dönemini en az bir tam yıl tut, modeli düzenli aralıklarla yeniden kur, gerekirse mevsim değişkenleri ekleyebilen modelleri (PyMC-Marketing'deki hiyerarşik modeller gibi) veya özellik tabanlı makine öğrenmesi modellerini kullan.

**Ciro yerine kâr kullanmak gerekir.** CLV ile ciro tahmin edilip CAC ile karşılaştırılırsa her kanal kârlı görünür. *Çözüm:* kâr marjını (ürün grubuna göre farklıysa müşterinin sepet karışımına göre) uygula; iadeleri ve iptalleri net tutara yansıt.

**Olasılık modeli mi, makine öğrenmesi mi?** Alternatif bir yol, RFM ve diğer müşteri özelliklerinden "gelecek 12 aydaki harcama"yı doğrudan tahmin eden bir [gradient boosting](#boosting) modeli kurmaktır. Bu yol demografi, kanal, ürün tercihi gibi bilgileri kolayca kullanır; ama geçmişte yeterince uzun gelecek gözlemi olan bir eğitim kümesi ister ve "hâlâ aktif mi?" gibi yorumlanabilir ara çıktılar vermez. BG/NBD ise sadece işlem tablosuyla çalışır, az veriyle bile makul tahminler üretir ve yorumlanabilir. Pratikte ikisi sık sık birlikte kullanılır: BG/NBD çıktıları, makine öğrenmesi modeline özellik olarak verilir.

**Kısaca:** BG/NBD'nin hiç geri gelmeyenlerdeki zayıflığı MBG/NBD veya Pareto/NBD ile, ceza parametresinin yarattığı sapma cezasız kurup kontrol ederek, varsayım ihlalleri segmentlere ayırma ve düzenli yeniden kurma ile giderilir; makine öğrenmesi modelleri tamamlayıcı bir alternatiftir.

## Python ile

Aşağıdaki kod 3.000 müşterili sentetik bir online kitapçı verisi üretiyor, müşteri özet tablosunu ($x$, $t_x$, $T$, $\bar m$) kendisi hesaplıyor, BG/NBD'yi 52 haftalık kalibrasyon döneminde kurup 26 haftalık holdout'ta sınıyor, sonra bütün veriyle BG/NBD ve Gamma-Gamma'yı kurup 12 aylık CLV hesaplıyor.

```python
import warnings; warnings.filterwarnings("ignore")
import numpy as np
import pandas as pd
from lifetimes import BetaGeoFitter, GammaGammaFitter

# 1) Sentetik online kitapçı: 3.000 müşteri, 78 haftalık siparişler
rng = np.random.default_rng(7)
start = pd.Timestamp("2025-01-06")
end = start + pd.Timedelta(weeks=78)
rows = []
for i in range(3000):
    first = rng.integers(0, 26 * 7)                      # ilk alışveriş ilk 26 hafta içinde (gün)
    rate = rng.gamma(0.8, 1 / 12)                          # aktifken haftalık alışveriş hızı
    life = rng.exponential(rng.choice([20, 120])) * 7      # müşterinin kalma süresi (gün)
    nu = rng.gamma(4, 1 / 94)                              # harcama "hızı": tipik sepet = 8 / nu TL
    t = first
    while t < min(first + life, 78 * 7):
        rows.append((f"C{i:04d}", start + pd.Timedelta(days=int(t)), round(rng.gamma(8, 1 / nu), 2)))
        t += rng.exponential(1 / rate) * 7
tx = pd.DataFrame(rows, columns=["customer", "date", "amount"])
tx = tx.groupby(["customer", "date"], as_index=False).amount.sum()   # müşteri başına günde tek alışveriş

# 2) Özet tablo: x = tekrar alışveriş, t_x = son alışveriş zamanı, age = T (ilk alışverişten bu yana hafta)
def summarise(tx, end):
    g = tx[tx.date < end].sort_values("date").groupby("customer")
    first, last = g.date.min(), g.date.max()
    s = pd.DataFrame({"x": g.size() - 1,
                      "t_x": (last - first).dt.days / 7,
                      "age": (end - first).dt.days / 7})
    s["m"] = g.amount.apply(lambda a: a.iloc[1:].mean() if len(a) > 1 else 0.0)  # tekrar siparişlerin ortalaması
    return s

# 3) Kalibrasyon (ilk 52 hafta) ve holdout (sonraki 26 hafta)
cal_end = start + pd.Timedelta(weeks=52)
cal = summarise(tx, cal_end)
hold = tx[(tx.date >= cal_end) & (tx.date < end)].groupby("customer").size()
cal["actual"] = hold.reindex(cal.index, fill_value=0)

bgf = BetaGeoFitter().fit(cal.x, cal.t_x, cal.age)
print(bgf.params_.round(3))
cal["pred"] = bgf.conditional_expected_number_of_purchases_up_to_time(26, cal.x, cal.t_x, cal.age)
check = cal.groupby(cal.x.clip(upper=7))[["pred", "actual"]].mean().round(2)
print(check)
print("toplam tahmin:", round(cal.pred.sum()), " gerçek:", int(cal.actual.sum()))

# 4) Bütün 78 haftayla yeniden kur; Gamma-Gamma'yı tekrar alışverişi olanlarla kur
s = summarise(tx, end)
bgf.fit(s.x, s.t_x, s.age)
rep = s[s.x > 0]
print("corr(x, m):", round(rep.x.corr(rep.m), 3))
ggf = GammaGammaFitter().fit(rep.x, rep.m)
print(ggf.params_.round(3))
p_, q_, v_ = ggf.params_
print("modelin ortalama sepeti:", round(p_ * v_ / (q_ - 1), 1), " gözlenen ortalama:", round(rep.m.mean(), 1))

# 5) 12 aylık CLV: aylık iskonto %1, brüt marj %30
s["p_alive"] = bgf.conditional_probability_alive(s.x, s.t_x, s.age)
s["exp_order"] = ggf.conditional_expected_average_profit(s.x, s.m)
s["clv_12m"] = ggf.customer_lifetime_value(bgf, s.x, s.t_x, s.age, s.m,
                                           time=12, discount_rate=0.01, freq="W") * 0.30
s["decile"] = pd.qcut(s.clv_12m.rank(method="first"), 10, labels=range(1, 11))   # 10 = en yüksek CLV
print(s.groupby("decile", observed=True)[["x", "p_alive", "exp_order", "clv_12m"]].mean().round(2).sort_index(ascending=False).head(3))
print("en değerli %10'un tahmini CLV payı:", round(s.clv_12m.nlargest(len(s) // 10).sum() / s.clv_12m.sum(), 3))
```

Kalibrasyonda tahmin edilen parametreler $r = 0{,}346$, $\alpha = 5{,}21$, $a = 1{,}394$, $b = 6{,}388$; yani ortalama aktif müşteri haftada yaklaşık 0,066 kez alışveriş yapıyor ve her alışverişten sonra ortalama %18 olasılıkla ayrılıyor. Holdout karşılaştırması yukarıdaki tabloda. Tekrar alışveriş sayısı ile ortalama sepet arasındaki korelasyon 0,00, yani Gamma-Gamma'nın bağımsızlık varsayımı bu veride sağlanıyor. Gamma-Gamma parametreleri $p = 8{,}53$, $q = 3{,}76$, $\gamma = 83{,}1$; modelin ima ettiği ortalama sepet 257,1 TL, gözlenen 255,8 TL, uyumlu. En yüksek CLV'li %10'luk dilimde ortalama tahmini 12 aylık kâr 392 TL ve bu dilim toplam tahmini değerin %61,6'sını oluşturuyor.

## Kendini sına

<details><summary>1. Bir abonelikte aylık marj 40 TL, aylık elde tutma 0,85, aylık iskonto 0,01. Basit formülle CLV ve beklenen müşteri ömrü nedir?</summary>

$\text{CLV} = 40 \times 0{,}85 / (1{,}01 - 0{,}85) = 34 / 0{,}16 = 212{,}5$ TL. Beklenen ömür $1/(1 - 0{,}85) \approx 6{,}7$ ay.
</details>

<details><summary>2. Bir şirketin abonelerinde 1. ay elde tutma oranı 0,70, 6. ayda 0,92 gözleniyor. Bu, müşterilerin zamanla sadıklaştığını mı gösterir?</summary>

Mutlaka değil. Müşteriler birbirinden farklıysa kolay ayrılanlar erken gider ve geriye sadık olanlar kalır; bu yüzden gözlenen oran bireyler değişmese bile yükselir. Bu durumda tek bir ortalama $r$ ile hesaplanan CLV düşük çıkar; cohort/segment bazında hesap veya sBG modeli kullanılmalıdır.
</details>

<details><summary>3. Bir e-ticaret sitesinde iki müşterinin ikisi de son 10 haftadır alışveriş yapmamış. Biri geçen yıl 20 kez, diğeri 2 kez gelmiş. BG/NBD'ye göre hangisinin aktif olma olasılığı daha düşüktür, neden?</summary>

20 kez gelenin. Sık gelen bir müşteri için 10 haftalık sessizlik, normal temposuna göre çok uzundur ve ayrılmış olma ihtimalini güçlendirir; seyrek gelen biri için aynı sessizlik olağandır. Formülde bu, $x$ büyüdükçe $(\alpha + T)/(\alpha + t_x)$ oranının üssünün büyümesiyle görülür.
</details>

<details><summary>4. lifetimes kütüphanesinde "recency" sütununa son alışverişten bu yana geçen gün sayısını koyarsan ne olur?</summary>

Model yanlış çalışır. lifetimes'ta recency, ilk alışverişten son alışverişe kadar geçen süredir ($t_x$); RFM'deki "son alışverişten bu yana geçen süre" ise $T - t_x$'tir. Yanlış sütunla, bugün gelmiş bir müşteri uzun süredir sessiz, uzun süredir sessiz bir müşteri yeni gelmiş gibi görünür.
</details>

<details><summary>5. Gamma-Gamma'da tek tekrar siparişi 1.000 TL olan bir müşterinin beklenen sepeti neden 1.000 TL değil de daha düşük çıkar?</summary>

Tek bir siparişe dayanan ortalama çok belirsizdir; o sipariş istisnai olabilir. Model, müşterinin kendi ortalamasına $w = p/(p + q - 1)$ kadar ağırlık verip geri kalanını genel ortalamaya verir (büzülme). Sipariş sayısı arttıkça ağırlık 1'e yaklaşır.
</details>

<details><summary>6. BG/NBD'nin holdout toplam tahmini gerçeğe çok yakın çıktı. Model her müşteri grubu için iyi demek midir?</summary>

Hayır. Gruplardaki hatalar birbirini götürebilir; örneğimizde hiç geri gelmeyenlerde fazla, en sık gelenlerde az tahmin vardı ama toplam hata %3,5'ti. Tahminler tekrar alışveriş sayısı, kanal veya cohort gibi gruplara ayrılarak karşılaştırılmalı, gerekirse MBG/NBD veya Pareto/NBD gibi alternatiflerle holdout üzerinde kıyaslanmalıdır.
</details>

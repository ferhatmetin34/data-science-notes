## Bu konu neden var?

[Kredi riskinin temelleri](#kredi-risk-temel) sayfasında beklenen kaybı $\text{EL} = \text{PD} \times \text{LGD} \times \text{EAD}$ olarak yazdık; [PD modelleme](#pd-scorecard) sayfası ilk çarpanı ele aldı. Bu sayfa diğer ikisini anlatır. **LGD** (loss given default), temerrüt anındaki alacağın sonunda geri alınamayan oranı; **EAD** (exposure at default), temerrüt anında bankanın ne kadar alacaklı olacağıdır.

İki parametrenin modellemesi PD'den farklı zorluklar taşır. PD bir olasılıktır ve hedef değişkeni 0 ya da 1'dir. LGD ise 0 ile 1 arasında, çoğu zaman iki uçta yığılan bir orandır ve ancak temerrütten aylar, hatta yıllar sonra kesinleşir. EAD'nin zorluğu ise limitli ürünlerde ortaya çıkar: borçlu zora girdikçe kullanılmamış limitini çeker ve bu davranışın oranı, payda küçüldükçe kararsız hale gelir. Üstelik iki parametre de ekonomiyle birlikte hareket eder: kötü yıllarda hem temerrütler artar hem de LGD ve EAD yükselir. Bu yüzden sermaye hesabı ortalama değerleri değil, kötü dönem değerlerini ister.

Sayfa önce LGD'nin nasıl ölçüldüğünü (workout LGD), sonra dağılımının neden zor modellendiğini ve bunun için geliştirilen iki aşamalı modeli, beta regresyonunu ve fractional logit'i anlatır. Ardından downturn LGD'yi ve onu Vasicek modeline bağlayan Frye–Jacobs formülünü türetir. Son bölüm EAD ve CCF modellemesidir. Örnekler kurgusaldır.

**Kısaca:** LGD bir oran, EAD bir tutar tahminidir. İkisinin de dağılımı alışılmadık biçimlidir ve ikisi de kötü ekonomide kötüleşir; modelleme bu iki gerçeğe göre kurulur.

## LGD nasıl ölçülür?

**Geri kazanım oranı** (recovery rate), temerrüt anındaki alacağın tahsilatlarla geri alınan oranıdır ve LGD = 1 − geri kazanım oranıdır. Ölçmenin üç yolu vardır. **Piyasa LGD'si**, temerrüde düşen bir tahvilin temerrütten kısa süre (genellikle 30 gün) sonraki piyasa fiyatından çıkarılır ve sadece işlem gören borçlar için kullanılabilir. **Örtük LGD**, piyasada gözlenen kredi spreadlerinden geri hesaplanır. Bankacılıkta en yaygın olanı ise **workout LGD**'dir: temerrütten sonraki bütün tahsilatlar ve masraflar izlenir ve temerrüt tarihine iskonto edilir.

$$\text{LGD} = 1 - \frac{\sum_t \text{tahsilat}_t \,(1+i)^{-t} - \sum_t \text{masraf}_t \,(1+i)^{-t}}{\text{EAD}}$$

Terimler:

- **tahsilat$_t$:** temerrütten $t$ yıl sonra borçludan, kefilden ya da teminatın satışından gelen ödeme.
- **masraf$_t$:** aynı süreçte yapılan avukatlık, icra, ekspertiz, satış ve tahsilat ekibi giderleri.
- **$i$:** iskonto oranı. Paranın zaman değerini ve tahsilatın belirsizliğini yansıtır. Kredinin sözleşme faizi, fonlama maliyeti ya da risksiz faiz artı bir risk primi kullanılabilir; bu seçim kurumdan kuruma değişir ve sonucu ciddi biçimde etkiler.
- **EAD:** temerrüt anındaki alacak.

### Elle çözülen örnek: teminatsız bir ihtiyaç kredisi

50.000 TL alacakla temerrüde düşen bir ihtiyaç kredisinde 6. ayda 8.000 TL, 18. ayda 12.000 TL, 30. ayda 5.000 TL tahsil edilmiş; 3. ayda 2.000 TL, 18. ayda 1.500 TL masraf yapılmış olsun. Yıllık iskonto oranı %30 ise $t$ ay sonraki bir liranın bugünkü değeri $1{,}30^{-t/12}$'dir: 3, 6, 18 ve 30. aylar için 0,937, 0,877, 0,675 ve 0,519.

- Tahsilatların bugünkü değeri: $8.000 \times 0{,}877 + 12.000 \times 0{,}675 + 5.000 \times 0{,}519 = 17.707$ TL.
- Masrafların bugünkü değeri: $2.000 \times 0{,}937 + 1.500 \times 0{,}675 = 2.885$ TL.
- LGD $= 1 - (17.707 - 2.885)/50.000 = \%70{,}4$.

İskonto yapılmasaydı LGD $1 - (25.000 - 3.500)/50.000 = \%57$ çıkardı. Yüksek faiz ortamında uzun süren bir tahsilat, aynı nominal tutarı geri alsa bile çok daha büyük bir ekonomik kayıptır.

### Teminatlı bir kredi: iyileşme ve kayıp şiddeti

Konut kredisi gibi teminatlı kredilerde temerrüde düşen borçluların önemli bir kısmı, teminat satılmadan ödemeye geri döner. Buna **iyileşme** (cure) denir ve bu kredilerin LGD'si sıfıra yakındır. İyileşmeyenlerde ise teminat satılır ve kayıp, satıştan gelen paranın alacağı ne kadar karşıladığına bağlıdır. Bu yüzden LGD iki parçaya ayrılır:

$$E[\text{LGD}] = (1 - P(\text{iyileşme})) \times E[\text{şiddet} \mid \text{iyileşmedi}]$$

Terimler: $P(\text{iyileşme})$ temerrüde düşen bir kredinin ödemeye dönme olasılığı, **şiddet** (severity) iyileşmeyen kredilerdeki kayıp oranıdır.

Örnek: alacağı 1.600.000 TL olan bir konut kredisinde evin değeri 2.000.000 TL (kredi/değer oranı, LTV, %80). Zorunlu satışta değerin %25 altına satılıyor, satış masrafı %5 ve satış 18 ay sürüyor. Satıştan net $2.000.000 \times 0{,}75 \times 0{,}95 = 1.425.000$ TL gelir; bunun bugünkü değeri $1.425.000 \times 0{,}675 = 961.391$ TL'dir ve şiddet $1 - 961.391/1.600.000 = \%39{,}9$ olur. Temerrüde düşenlerin %60'ı iyileşiyorsa beklenen LGD $0{,}40 \times 0{,}399 = \%16{,}0$'dır. Hesap üç şeyin LGD'yi ne kadar belirlediğini gösterir: LTV, zorunlu satış indirimi ve satış süresi. Ev fiyatları düştüğünde bu üçü birlikte kötüleşir.

### Tamamlanmamış tahsilatlar

Workout LGD ancak tahsilat süreci bittiğinde kesinleşir. Son yıllarda temerrüde düşen kredilerin süreci henüz bitmemiştir; onları veriden çıkarmak, örneklemi hızlı ve başarılı biten (genellikle düşük LGD'li) tahsilatlara doğru çarpıtır. Buna **çözümlenme yanlılığı** (resolution bias) denir. *Nasıl çözülür?* Açık vakalar için kalan tahsilat, benzer kapanmış vakaların tahsilat eğrileriyle tahmin edilir ya da sağdan sansürlü veri için geliştirilmiş [sağkalım analizi](#survival) yöntemleri kullanılır.

**Kısaca:** workout LGD, iskonto edilmiş tahsilatların ve masrafların alacağa oranıyla bulunur; iskonto oranı ve tahsilat süresi sonucu çok etkiler. Teminatlı kredilerde LGD, iyileşme olasılığı ile iyileşmeyenlerin kayıp şiddetinin çarpımıdır.

## LGD'nin dağılımı ve modelleri

### Neden zor bir hedef?

LGD dağılımı çoğu zaman **iki tepelidir** (U biçimli): kredilerin büyük kısmı ya hiç kayıp vermez (iyileşme, tam tahsilat) ya da neredeyse tamamen kaybedilir; arası seyrektir. Python bölümündeki kurgusal veride temerrüde düşen kredilerin %61'inin LGD'si tam sıfırdır, ortalama %18'dir, medyan ise sıfırdır. Bu dağılım üç standart varsayımı birden bozar.

- **Sınırlılık:** LGD 0 ile 1 arasındadır. Sıradan doğrusal regresyon (OLS) bu sınırları bilmez ve imkânsız tahminler üretir; deneyde test tahminlerinin %8,5'i 0'ın altında ya da 1'in üstündedir.
- **Normal olmayan hatalar:** OLS'in güven aralıkları ve testleri normal ve sabit varyanslı hatalar varsayar; iki tepeli, sınırlı bir değişkende hata varyansı ortalamaya bağlıdır.
- **Karışım yapısı:** sıfır değerleri ve pozitif değerler farklı süreçlerden gelir (ödemeye dönmek ile teminatın satılması). Tek bir denklem iki süreci birlikte açıklamaya çalışır.

### Fractional logit

Papke ve Wooldridge'in (1996) **fractional logit** modeli, oranın beklenen değerini lojistik fonksiyonla modeller: $E[\text{LGD} \mid x] = 1/(1 + e^{-x^\top\beta})$. Tahmin, sanki LGD bir 0–1 etiketmiş gibi Bernoulli olabilirliğiyle yapılır, ama hedef sürekli bir orandır. Bu bir **yarı olabilirlik** (quasi-likelihood) yöntemidir: LGD'nin gerçekte Bernoulli dağılmadığını biliriz; ama olabilirlik denklemi $\sum_i (y_i - \mu_i)\, x_i = 0$ biçimindedir ve sadece ortalamanın doğru belirlenmesine dayanır. Ortalama modeli doğruysa tahmin tutarlıdır; dağılımın biçimi (iki tepe, sıfır yığılması) önemli değildir. Tahminler her zaman 0 ile 1 arasında kalır. Standart hatalar için ise dağılım varsayımına dayanmayan sağlam (sandviç) tahminci kullanılmalıdır.

### Beta regresyonu

**Beta dağılımı**, 0 ile 1 arasındaki değişkenler için esnek bir dağılımdır; tek tepeli, U biçimli ya da çarpık olabilir. Ferrari ve Cribari-Neto'nun (2004) **beta regresyonu** dağılımı ortalama $\mu$ ve hassasiyet $\phi$ ile yazar:

$$y \sim \text{Beta}(\mu\phi,\; (1-\mu)\phi), \qquad \text{logit}(\mu) = x^\top \beta, \qquad \text{Var}(y) = \frac{\mu(1-\mu)}{1+\phi}$$

Terimler: $\mu$ beklenen LGD, $\phi$ hassasiyet parametresidir; $\phi$ büyüdükçe dağılım ortalamanın çevresinde daralır. Varyans formülü, sınırlı bir değişkende varyansın ortalamaya bağlı olduğunu açıkça gösterir: ortalaması 0,5 olan bir değişken, ortalaması 0,05 olandan çok daha fazla dağılabilir.

Beta dağılımı tam 0 ve tam 1 değerlerini kabul etmez, oysa LGD verisinde bunlar çoktur. Üç çözüm vardır: değerleri sınırlardan biraz içeri çekmek (Smithson ve Verkuilen 2006: $y' = (y(n-1) + 0{,}5)/n$), sıfır ve bir yığılmalarını ayrı olasılıklarla modelleyen sıfır-bir şişirilmiş beta, ya da bir sonraki başlıktaki iki aşamalı model.

### İki aşamalı model

İki aşamalı model, LGD'nin karışım yapısını doğrudan modeller. Birinci aşamada bir lojistik regresyon $P(\text{LGD} > 0 \mid x)$'i, yani iyileşmeme ya da kayıp olasılığını tahmin eder; ikinci aşamada sadece kaybı pozitif olan kredilerle bir beta regresyonu (ya da başka bir şiddet modeli) $E[\text{LGD} \mid \text{LGD} > 0, x]$'i tahmin eder. Tahmin iki parçanın çarpımıdır:

$$E[\text{LGD} \mid x] = P(\text{LGD} > 0 \mid x) \times E[\text{LGD} \mid \text{LGD} > 0,\; x]$$

Bu, toplam beklenen değer kuralının doğrudan sonucudur: LGD sıfırsa katkısı sıfırdır. Modelin bir avantajı da yorumudur: iyileşmeyi artıran değişkenler (müşterinin bankayla ilişki süresi gibi) ile şiddeti azaltan değişkenler (teminat, düşük LTV) ayrı ayrı görülür. Örneğin LTV iki aşamada da önemlidir ama farklı nedenlerle: yüksek LTV'li borçlu ödemeye dönmek için daha az isteklidir ve teminat satışı alacağı daha az karşılar.

### Hangisi daha iyi?

Python deneyinin sonucu öğreticidir: test verisinde üç modelin RMSE'si neredeyse aynıdır (0,257, 0,256, 0,256). İki tepeli bir hedefte tek tek kredilerin LGD'sini tahmin etmek zordur ve bütün modellerin açıklayabildiği varyans küçüktür. Fark kalibrasyonda ortaya çıkar: tahminleri onda birlik gruplara ayırıp her grubun ortalama tahminini gerçekleşen ortalamayla karşılaştırınca en kötü grup hatası OLS'de 5,4 puan, fractional logit'te 2,5 puan, iki aşamalı modelde 1,2 puandır. LGD'nin kullanıldığı yerde (EL, sermaye) önemli olan tek tek kredinin değil, grupların ortalamasının doğru olmasıdır; bu yüzden LGD modelleri RMSE ya da R² ile değil, gruplar düzeyinde kalibrasyonla değerlendirilmelidir. Kaynaklar da burada ayrışır: Bellotti ve Crook (2012) birçok veri setinde basit OLS'in karmaşık modellerden pek geri kalmadığını, Loterman ve arkadaşları (2012) ise doğrusal olmayan yöntemlerin bazı veri setlerinde belirgin üstün olduğunu bulmuştur; iki çalışma da açıklanan varyansın genellikle düşük olduğunda birleşir.

**Kısaca:** LGD sınırlı ve iki tepeli bir hedeftir. Fractional logit sadece ortalamayı modeller ve tutarlıdır; beta regresyonu dağılımı da modeller ama tam 0 ve 1'i kabul etmez; iki aşamalı model iyileşme ve şiddeti ayırır. Modeller RMSE'de değil, kalibrasyonda ayrışır.

## Downturn LGD

[Kredi riskinin temelleri](#kredi-risk-temel) sayfasında Basel formülünün LGD'yi sabit kabul ettiğini ve bu yüzden formüle ortalama değil kötü dönem LGD'si girilmesi gerektiğini görmüştük. Bunun iki ayrı nedeni vardır.

### Ortalamanın nasıl alındığı önemlidir

Yılların ortalama LGD'lerinin basit ortalaması (**yıl ağırlıklı ortalama**), temerrüdün çok olduğu kötü yıllara az ağırlık verir. Tek tek temerrütlerin ortalaması (**temerrüt ağırlıklı ortalama**) ise kötü yıllara, temerrüt sayısıyla orantılı ağırlık verir. LGD kötü yıllarda yüksek olduğu için temerrüt ağırlıklı ortalama daha yüksektir. Python deneyinde 30 yıllık kurgusal bir geçmişte yıl ağırlıklı ortalama %34, temerrüt ağırlıklı ortalama %45, en kötü üç yılın ortalaması %57'dir. Basel, uzun dönem ortalaması için temerrüt ağırlıklı ortalamayı ister; [EL formülündeki](#kredi-risk-temel) $E[\text{LGD} \mid D = 1]$ terimi de tam olarak budur.

### Frye–Jacobs: LGD'yi Vasicek modeline bağlamak

İkinci neden, LGD'nin kötü yıllarda yükselmesidir. Frye ve Jacobs (2012), bunu Vasicek modeline tutarlı biçimde eklemenin sade bir yolunu önerdi. Fikir şudur: kayıp oranı da temerrüt oranı gibi tek faktörlü bir yapıya sahipse ve ikisi aynı ekonomik faktöre bağlıysa, LGD temerrüt oranının bir fonksiyonu olur:

$$\text{LGD}(c) = \frac{\Phi\big(\Phi^{-1}(c) - k\big)}{c}, \qquad k = \frac{\Phi^{-1}(\text{PD}) - \Phi^{-1}(\text{PD} \cdot \text{ELGD})}{\sqrt{1-\rho}}$$

Terimler:

- **$c$:** o yılın (koşullu) temerrüt oranı; Vasicek modelinde $c = p(Z)$.
- **ELGD:** temerrüt ağırlıklı uzun dönem ortalama LGD.
- **PD, $\rho$:** borçlunun PD'si ve varlık korelasyonu.
- **$k$:** temerrüt oranı ile kayıp oranını birbirine bağlayan sabit; formülün, ortalama bir yılda beklenen kaybı (PD × ELGD) doğru verecek biçimde seçilmesini sağlar.
- **$\Phi\big(\Phi^{-1}(c) - k\big)$:** o yılın kayıp oranı; LGD bunun temerrüt oranına bölümüdür.

Formülün türetilişi şöyledir: Vasicek modelinde temerrüt oranı $c = \Phi\big((\Phi^{-1}(\text{PD}) - \sqrt{\rho}Z)/\sqrt{1-\rho}\big)$'dir. Kayıp oranının da aynı biçimde, ama ortalaması PD × ELGD olacak şekilde yazıldığını varsayalım: $\ell = \Phi\big((\Phi^{-1}(\text{PD}\cdot\text{ELGD}) - \sqrt{\rho}Z)/\sqrt{1-\rho}\big)$. İki ifadenin $\Phi^{-1}$'leri arasındaki fark $Z$'ye bağlı değildir ve tam olarak $k$'dır: $\Phi^{-1}(\ell) = \Phi^{-1}(c) - k$. LGD $= \ell / c$ olduğu için formül çıkar. LGD'nin kendi ayrı parametresi yoktur; ELGD, PD ve $\rho$ yeterlidir.

Elle hesap: PD %2, ELGD %30, $\rho = 0{,}15$. $\Phi^{-1}(0{,}02) = -2{,}054$, $\Phi^{-1}(0{,}006) = -2{,}512$; $k = (-2{,}054 + 2{,}512)/0{,}922 = 0{,}497$. %99,9 kötü yılda temerrüt oranı %17,63'tür ve $\Phi^{-1}(0{,}1763) = -0{,}929$. O yılın kayıp oranı $\Phi(-0{,}929 - 0{,}497) = \Phi(-1{,}426) = 0{,}0768$, LGD ise $0{,}0768/0{,}1763 = \%43{,}6$'dır. Ortalama LGD %30 iken kötü yılın LGD'si %43,6'ya çıkar.

Formülün ilginç bir sonucu, artışın düşük LGD'li portföylerde göreli olarak daha büyük olmasıdır: ELGD %30 iken kötü yılın LGD'si ortalamanın 1,45 katı, ELGD %60 iken 1,18 katıdır. Simülasyonda iyileşme olasılığını artırıp ortalama LGD'yi düşürerek bunu görebilirsin. Teminatlı ve iyileşmesi yüksek portföylerin LGD'si en çok kötü yıllarda bozulur, çünkü kötü yıl hem iyileşmeyi azaltır hem teminatın değerini düşürür.

### Uygulamada downturn LGD

Düzenleyiciler downturn LGD'nin nasıl hesaplanacağını tek bir formüle bağlamaz. Yaygın yollar şunlardır: tarihsel verideki kötü dönem(ler)in temerrüt ağırlıklı LGD'sini kullanmak, LGD'yi makro değişkenlere (konut fiyatı, işsizlik) bağlayan bir model kurup kötü senaryoda çalıştırmak, ya da ortalama LGD'ye bir pay eklemek. Avrupa'da EBA'nın 2019 rehberi bu yolları ve veri yetersizliğinde uygulanacak ihtiyat paylarını tanımlar. ABD'de 2006'da önerilen düzenleyici formül $\text{LGD}_{\text{downturn}} = 0{,}08 + 0{,}92 \times \text{ELGD}$ idi. Frye–Jacobs formülü ise teorik bir referans ve mantık kontrolü olarak kullanılır.

**Kısaca:** downturn LGD'nin iki kaynağı vardır: temerrütler kötü yıllarda yoğunlaştığı için ortalama temerrüt ağırlıklı alınmalıdır, ve LGD kötü yıllarda yükselir. Frye–Jacobs formülü bu ikinci etkiyi Vasicek modeline tek ek parametre olmadan bağlar.

## EAD ve CCF

### CCF'nin tanımı

Taksitli kredilerde EAD, kalan anapara ve faizle iyi tahmin edilir. Kredi kartı, rotatif kredi ve kredili mevduat hesabı gibi limitli ürünlerde ise borçlu temerrüde yaklaştıkça kullanılmamış limitini çeker. **CCF** (credit conversion factor, kredi dönüşüm oranı) bu davranışı ölçer:

$$\text{CCF} = \frac{\text{EAD} - \text{kullanılan}_r}{\text{limit}_r - \text{kullanılan}_r}, \qquad \widehat{\text{EAD}} = \text{kullanılan} + \text{CCF} \times (\text{limit} - \text{kullanılan})$$

Terimler: $r$ **referans tarihi**dir. CCF'yi tahmin etmek için geçmişte temerrüde düşmüş hesaplar alınır ve temerrütten belirli bir süre önceki (genellikle 12 ay) kullanım ve limit ile temerrüt anındaki borç karşılaştırılır; buna sabit ufuk yaklaşımı denir. Payda, referans tarihindeki boş limittir.

Örnek: limiti 100.000 TL olan bir hattın referans tarihinde 40.000 TL'si kullanılmış, temerrüt anındaki borç 85.000 TL. CCF $= (85 - 40)/(100 - 40) = 0{,}75$: boş limitin dörtte üçü temerrüde kadar çekilmiş.

### CCF neden kararsızdır?

Aynı limitli ikinci bir hesapta referans tarihinde 98.000 TL kullanılmış ve temerrüt anında borç faiz ve gecikme ücretleriyle 101.000 TL'ye çıkmış olsun. CCF $= (101 - 98)/(100 - 98) = 1{,}5$ olur. Paydadaki boş limit çok küçüldüğünde küçük bakiye değişimleri CCF'yi aşırı büyütür; boş limit sıfırsa CCF tanımsızdır. Ödeme yapılmışsa CCF negatif de olabilir. Python deneyinde boş limiti %5'ten az olan hesaplarda CCF'nin standart sapması 1,34, diğerlerinde 0,26'dır. Ortalama CCF bu birkaç hesabın aşırı değerlerine çok duyarlı hale gelir.

*Nasıl çözülür?* Üç yaygın yol vardır. Birincisi CCF'yi [0, 1] aralığında kırpmaktır; basittir ama limit aşımını görmezden gelir. İkincisi hedefi değiştirmektir: CCF yerine $\text{EAD}/\text{limit}$ (**limit faktörü**) ya da $\text{EAD}/\text{kullanılan}$ modellenir; paydası sıfıra yaklaşmayan oranlar kararlıdır. Üçüncüsü, boş limiti çok küçük hesapları ayrı bir segment olarak modellemektir.

İkinci yolla birincisi arasında beklenmedik bir bağ vardır. Sabit bir CCF'yi yerine koyarsak $\text{EAD}/\text{limit} = \text{CCF} + (1 - \text{CCF}) \times u$ olur ($u$ referans tarihindeki kullanım oranı). Yani sabit CCF modeli, limit faktörünü kullanım oranına bağlayan doğrusal bir regresyonun "eğim = 1 − sabit" kısıtlı halidir. Python deneyinde kısıtsız regresyon $0{,}444 + 0{,}557\, u$ veriyor; sabit CCF tahmini 0,45'tir ve iki modelin EAD hatası neredeyse aynıdır (2.294 ve 2.293 TL). Kısıtsız regresyon, kısıt gerçekten bozulduğunda (örneğin yüksek kullanımlı müşteriler daha az çektiğinde) daha esnektir ve paydası sıfıra gitmez. Bugünkü bakiyeyi EAD saymak ise hatayı iki buçuk katına çıkarır (5.527 TL).

### CCF'yi neler belirler?

Ampirik çalışmalar (Jacobs 2010; Tong ve arkadaşları 2016) CCF'nin kullanım oranı yükseldikçe azaldığını (zaten çekilmiş olan bir daha çekilemez), temerrüde yaklaştıkça ve kötü ekonomide arttığını, bankanın limiti kısma ya da kapatma politikası sıkılaştıkça azaldığını bulur. Bu yüzden EAD için de bir downturn kavramı vardır ve Basel, EAD tahminlerinin kötü dönemleri yansıtmasını ister. Temel IRB'de ve standart yaklaşımda ise CCF'ler banka tarafından tahmin edilmez, ürün türüne göre düzenleyici tarafından verilir.

**Kısaca:** CCF, boş limitin temerrüde kadar çekilen oranıdır; payda küçüldükçe kararsızlaşır. Limit faktörünü modellemek bu sorunu çözer ve sabit CCF modelinin kısıtsız bir genellemesidir.

## Kaynaklar nerede ayrışıyor?

Üç nokta öne çıkar. Birincisi iskonto oranıdır: bazı kaynaklar sözleşme faizini, bazıları fonlama maliyetini, bazıları risk primli bir oranı önerir (Maclachlan 2005 bu tartışmayı özetler); seçim LGD'yi yüksek faiz ortamında birkaç on puan değiştirebilir. İkincisi model seçimidir (yukarıda, Bellotti ve Crook 2012; Loterman ve arkadaşları 2012). Üçüncüsü downturn LGD'nin tanımıdır: Frye–Jacobs teorik bir bağ kurar; düzenleyici rehberler ise tarihsel kötü dönemlere ve ihtiyat paylarına dayanan uygulamalı yollar tanımlar. Altman, Resti ve Sironi (2005) ve Schuermann (2004) temerrüt ve geri kazanım oranları arasındaki ilişkinin güçlü olduğunu belgeler, ama ilişkinin büyüklüğü sektöre, teminata ve döneme göre değişir.

## Simülasyon

Simülasyonda iyileşme olasılığı ve kayıp şiddetiyle LGD dağılımının biçimini değiştirebilir, normal dağılım varsayımının ne kadar yanlış olduğunu ve aynı portföyün kötü bir yıldaki LGD'sini görebilirsin.

<!-- sim -->

Denemeye değer birkaç şey:

- **İyileşme olasılığı:** 0'dan %70'e çıkarınca dağılım tek tepeliden U biçimliye döner. Aynı ortalama ve standart sapmalı bir normal dağılım, %70 iyileşme ve φ = 1 iken kredilerin yaklaşık %31'ini sıfırın altına koyar; OLS'in sınır dışı tahminlerinin kaynağı budur.
- **Ortalama LGD ve kötü yıl:** PD %2 ve ρ 0,15 iken iyileşme olasılığını sıfır yap; ortalama LGD %55 olur ve kötü yılın LGD'si ortalamanın 1,21 katıdır. İyileşmeyi %70'e ve φ'yi 1'e getirip ortalamayı %15'e indirince oran 1,74 olur.
- **Korelasyon:** ρ'yu artırmak kötü yılın temerrüt oranını yükseltir ve Frye–Jacobs eğrisi boyunca LGD de yükselir; aynı portföyün hem PD'si hem LGD'si kötü yılda bozulur.

## Python ile

Kod elle çözülen workout, konut ve CCF örneklerini hesaplar; 8.000 temerrütten oluşan iki aşamalı kurgusal bir veride OLS, fractional logit ve iki aşamalı (logit + beta) modeli test verisinde karşılaştırır; 30 yıllık bir geçmişte yıl ve temerrüt ağırlıklı ortalamaları ve Frye–Jacobs downturn LGD'lerini hesaplar; son olarak 6.000 limitli hesapta CCF'nin kararsızlığını ve EAD tahmin yöntemlerini karşılaştırır.

```python
import numpy as np, pandas as pd, warnings
import statsmodels.api as sm
from statsmodels.othermod.betareg import BetaModel
from scipy.stats import norm
warnings.filterwarnings("ignore")
pd.set_option("display.width", 130)
rng = np.random.default_rng(11)

# 1) Elle çözülen örnekler
r = 0.30; isk = lambda t: (1 + r) ** (-t / 12)                 # yıllık %30, t ay
tahsilat = 8_000 * isk(6) + 12_000 * isk(18) + 5_000 * isk(30)
masraf = 2_000 * isk(3) + 1_500 * isk(18)
print(f"İhtiyaç kredisi: bugünkü değer tahsilat {tahsilat:,.0f}, masraf {masraf:,.0f} -> LGD {1 - (tahsilat - masraf) / 50_000:.4f} (iskontosuz {1 - 21_500 / 50_000:.2f})")
net = 2_000_000 * (1 - 0.25) * (1 - 0.05); siddet = max(0, 1 - net * isk(18) / 1_600_000)
print(f"Konut kredisi: satıştan net {net:,.0f}, bugünkü değer {net*isk(18):,.0f} -> şiddet {siddet:.4f}; %60 iyileşmeyle beklenen LGD {0.4*siddet:.4f}")
print(f"CCF: A hesabı {(85-40)/(100-40):.2f}, B hesabı {(101-98)/(100-98):.2f}; B için EAD/limit {101/100:.2f}")

# 2) LGD dağılımı ve modeller: 8.000 temerrüt, iki aşamalı veri üretimi
def lgd_veri(n, rng):
    ltv = rng.uniform(0.3, 1.3, n); sure = rng.integers(3, 120, n); teminat = rng.random(n) < 0.6
    p_iyi = 1 / (1 + np.exp(-(1.2 - 1.8 * ltv + 0.006 * sure + 0.5 * teminat)))     # iyileşme (cure) olasılığı
    iyi = rng.random(n) < p_iyi
    mu = 1 / (1 + np.exp(-(-1.6 + 2.2 * ltv - 0.9 * teminat))); phi = 4
    sid = rng.beta(mu * phi, (1 - mu) * phi)                    # iyileşmeyenlerde kayıp şiddeti
    lgd = np.where(iyi, 0.0, sid)
    return pd.DataFrame(dict(ltv=ltv, sure=sure, teminat=teminat.astype(float))), lgd
X, y = lgd_veri(8_000, rng); Xt, yt = lgd_veri(8_000, np.random.default_rng(12))
print(f"\nLGD = 0 olan pay {np.mean(y == 0):.3f}, LGD > 0,9 olan pay {np.mean(y > 0.9):.3f}, ortalama {y.mean():.4f}, medyan {np.median(y):.4f}")
print("Histogram (10 eşit aralık):", np.histogram(y, bins=10, range=(0, 1))[0])
A, At = sm.add_constant(X), sm.add_constant(Xt)
ols = sm.OLS(y, A).fit(); p_ols = ols.predict(At)
frac = sm.GLM(y, A, family=sm.families.Binomial()).fit(); p_frac = frac.predict(At)      # fractional logit
asama1 = sm.Logit((y > 0).astype(int), A).fit(disp=0)                                    # P(LGD > 0)
poz = y > 0; y_b = np.clip(y[poz], 1e-4, 1 - 1e-4)
asama2 = BetaModel(y_b, A[poz]).fit(disp=0)                                               # şiddet: beta regresyonu
p_iki = asama1.predict(At) * asama2.predict(At)
sonuc = []
for ad, p in [("OLS", p_ols), ("fractional logit", p_frac), ("iki aşamalı (logit + beta)", p_iki)]:
    q = pd.qcut(p, 10, labels=False, duplicates="drop")
    kal = pd.DataFrame(dict(p=p, y=yt)).groupby(q).mean(); kal_hata = np.abs(kal.p - kal.y).max()
    sonuc.append(dict(model=ad, RMSE=np.sqrt(np.mean((p - yt) ** 2)), MAE=np.mean(np.abs(p - yt)), ort_tahmin=p.mean(),
                      sinir_disi=np.mean((p < 0) | (p > 1)), en_kotu_ondalik_hatasi=kal_hata))
print(pd.DataFrame(sonuc).round(4).to_string(index=False))
print(f"Gerçek test ortalaması {yt.mean():.4f}; beta regresyonu hassasiyet tahmini phi = {np.exp(asama2.params.iloc[-1]):.2f} (gerçek 4)")

# 3) Downturn: LGD ekonomiyle birlikte kötüleşirse ortalamalar ne der?
yillar = 30; Z = rng.standard_normal(yillar)
pd_t = norm.cdf((norm.ppf(0.03) - np.sqrt(0.15) * Z) / np.sqrt(0.85))       # yıllık temerrüt oranı
lgd_t = norm.cdf(norm.ppf(0.35) - 0.35 * Z)                                  # yılın ortalama LGD'si
n_t = rng.poisson(pd_t * 20_000)                                             # yıl başına temerrüt sayısı
print(f"\nYıl ağırlıklı ortalama LGD {lgd_t.mean():.4f} | temerrüt ağırlıklı ortalama {np.sum(n_t*lgd_t)/n_t.sum():.4f} | "
      f"en kötü 3 yılın ortalaması {np.sort(lgd_t)[-3:].mean():.4f}")
def frye_jacobs(cdr, pd_, elgd, rho):
    k = (norm.ppf(pd_) - norm.ppf(pd_ * elgd)) / np.sqrt(1 - rho)
    return norm.cdf(norm.ppf(cdr) - k) / cdr
for pd_, elgd, rho in [(0.02, 0.30, 0.15), (0.02, 0.60, 0.15), (0.005, 0.30, 0.15), (0.03, 0.45, 0.04)]:
    cdr = norm.cdf((norm.ppf(pd_) + np.sqrt(rho) * norm.ppf(0.999)) / np.sqrt(1 - rho))
    print(f"Frye-Jacobs: PD {pd_}, ortalama LGD {elgd}, rho {rho}: %99,9 temerrüt oranı {cdr:.4f} -> LGD {frye_jacobs(cdr, pd_, elgd, rho):.4f}")

# 4) EAD: limitli ürünlerde CCF ne kadar kararsız?
n = 6_000; limit = rng.choice([10_000, 25_000, 50_000], n); kul0 = np.clip(rng.beta(2, 1.5, n), 0, 1)
ek = rng.beta(2, 2.5, n) * (1 - kul0) + rng.normal(0, 0.03, n)              # temerrüde kadar çekilen ek pay
kulD = np.clip(kul0 + ek, 0, 1.08)                                            # limit aşımı mümkün
cek0, ead = kul0 * limit, kulD * limit
bos = limit - cek0; ccf = np.where(bos > 0.01 * limit, (ead - cek0) / np.maximum(bos, 1e-9), np.nan)
print(f"\nCCF: ortalama {np.nanmean(ccf):.3f}, medyan {np.nanmedian(ccf):.3f}, %1 ve %99 dilim {np.nanpercentile(ccf, [1, 99]).round(2)}, tanımsız {np.isnan(ccf).mean():.3f}")
print(f"Boş limiti %5'ten az olanlarda CCF std {np.nanstd(ccf[bos < 0.05*limit]):.2f}, diğerlerinde {np.nanstd(ccf[bos >= 0.05*limit]):.2f}")
egit = rng.random(n) < 0.5; te = ~egit
ccf_ort = np.nanmean(np.clip(ccf[egit], 0, 1))
tah_ccf = cek0[te] + ccf_ort * bos[te]
reg = sm.OLS(kulD[egit], sm.add_constant(kul0[egit])).fit()                 # EAD/limit'i kullanım oranından tahmin et
tah_eadf = reg.predict(sm.add_constant(kul0[te])) * limit[te]
print(f"Test EAD hatası (MAE, TL): sadece bakiye {np.mean(np.abs(cek0[te]-ead[te])):,.0f} | sabit CCF {ccf_ort:.2f} {np.mean(np.abs(tah_ccf-ead[te])):,.0f} | "
      f"EAD/limit regresyonu {np.mean(np.abs(tah_eadf-ead[te])):,.0f}; regresyon: EAD/limit = {reg.params[0]:.3f} + {reg.params[1]:.3f} x kullanım")
```

Çıktı:

```text
İhtiyaç kredisi: bugünkü değer tahsilat 17,707, masraf 2,885 -> LGD 0.7036 (iskontosuz 0.57)
Konut kredisi: satıştan net 1,425,000, bugünkü değer 961,391 -> şiddet 0.3991; %60 iyileşmeyle beklenen LGD 0.1597
CCF: A hesabı 0.75, B hesabı 1.50; B için EAD/limit 1.01

LGD = 0 olan pay 0.610, LGD > 0,9 olan pay 0.022, ortalama 0.1827, medyan 0.0000
Histogram (10 eşit aralık): [5182  350  325  366  383  334  308  278  296  178]
                     model   RMSE    MAE  ort_tahmin  sinir_disi  en_kotu_ondalik_hatasi
                       OLS 0.2570 0.2050      0.1862      0.0848                  0.0539
          fractional logit 0.2557 0.1999      0.1860      0.0000                  0.0251
iki aşamalı (logit + beta) 0.2555 0.2003      0.1867      0.0000                  0.0121
Gerçek test ortalaması 0.1897; beta regresyonu hassasiyet tahmini phi = 3.88 (gerçek 4)

Yıl ağırlıklı ortalama LGD 0.3428 | temerrüt ağırlıklı ortalama 0.4507 | en kötü 3 yılın ortalaması 0.5661
Frye-Jacobs: PD 0.02, ortalama LGD 0.3, rho 0.15: %99,9 temerrüt oranı 0.1763 -> LGD 0.4358
Frye-Jacobs: PD 0.02, ortalama LGD 0.6, rho 0.15: %99,9 temerrüt oranı 0.1763 -> LGD 0.7093
Frye-Jacobs: PD 0.005, ortalama LGD 0.3, rho 0.15: %99,9 temerrüt oranı 0.0674 -> LGD 0.4064
Frye-Jacobs: PD 0.03, ortalama LGD 0.45, rho 0.04: %99,9 temerrüt oranı 0.0987 -> LGD 0.5260

CCF: ortalama 0.441, medyan 0.436, %1 ve %99 dilim [-0.31  1.17], tanımsız 0.002
Boş limiti %5'ten az olanlarda CCF std 1.34, diğerlerinde 0.26
Test EAD hatası (MAE, TL): sadece bakiye 5,527 | sabit CCF 0.45 2,294 | EAD/limit regresyonu 2,293; regresyon: EAD/limit = 0.444 + 0.557 x kullanım
```

Beta regresyonunun hassasiyet tahmini (3,88) veriyi üreten değere (4) yakındır; yani ikinci aşama şiddetin dağılımını da doğru öğrenmiştir. Frye–Jacobs satırları, aynı PD ve korelasyonda ortalama LGD %30'dan %60'a çıkınca kötü yıl çarpanının 1,45'ten 1,18'e düştüğünü gösterir.

## Sık görülen sorunlar ve nasıl çözülür?

- **İskontosuz LGD.** Uzun tahsilatlar nominal olarak başarılı görünür. *Çözüm:* tahsilat ve masrafları temerrüt tarihine iskonto et; iskonto oranını belgeleyip duyarlılık analizi yap.
- **Açık vakaları dışarıda bırakmak.** Örneklem hızlı ve düşük LGD'li tahsilatlara kayar. *Çözüm:* açık vakaların kalan tahsilatını benzer kapanmış vakaların eğrileriyle tahmin et ya da sağkalım yöntemleri kullan.
- **LGD'yi OLS ile modelleyip sınır dışı tahmin üretmek.** *Çözüm:* fractional logit, beta regresyonu ya da iki aşamalı model; en azından tahminleri [0, 1]'e kırp ve kalibrasyonu kontrol et.
- **Modeli RMSE ile seçmek.** İki tepeli hedefte bütün modellerin RMSE'si benzerdir. *Çözüm:* onda birlik gruplarda ortalama tahmin ile gerçekleşen ortalamayı karşılaştır.
- **Yıl ağırlıklı ortalama LGD kullanmak.** Kötü yıllar az temsil edilir. *Çözüm:* temerrüt ağırlıklı ortalama; sermaye için downturn LGD.
- **Downturn'ü yok saymak.** Ortalama LGD ile hesaplanan sermaye kötü yılı küçümser. *Çözüm:* tarihsel kötü dönem, makro bağlantılı model ya da Frye–Jacobs ile kontrol.
- **Kararsız CCF.** Boş limiti küçük hesaplar ortalamayı bozar. *Çözüm:* limit faktörünü (EAD/limit) modelle, yüksek kullanımlı hesapları ayrı segment yap ya da CCF'yi sınırla ve bunu belgele.
- **Limitli ürünlerde bakiyeyi EAD saymak.** *Çözüm:* her zaman boş limit için bir CCF ya da limit faktörü kullan.

## Kendini sına

<details><summary>1. 200.000 TL alacakla temerrüde düşen bir krediden bir yıl sonra 120.000 TL tahsil ediliyor, 10.000 TL masraf yapılıyor (aynı anda). İskonto oranı %25. LGD nedir?</summary>

Net tahsilatın bugünkü değeri $(120.000 - 10.000)/1{,}25 = 88.000$ TL. LGD $= 1 - 88.000/200.000 = \%56$. İskontosuz LGD %45 olurdu.
</details>

<details><summary>2. Temerrüde düşen konut kredilerinin %70'i iyileşiyor; iyileşmeyenlerin ortalama kayıp şiddeti %35. Beklenen LGD nedir?</summary>

$E[\text{LGD}] = 0{,}30 \times 0{,}35 = \%10{,}5$.
</details>

<details><summary>3. LGD'yi OLS ile modelleyen bir analist "R² sadece 0,12, model kötü" diyor. Haklı mı?</summary>

Tek başına haklı değil. İki tepeli LGD'de tek tek kredilerin LGD'sini açıklamak zordur ve bütün modellerin açıkladığı varyans genellikle düşüktür. Önemli olan grupların ortalamasının doğru tahmin edilmesidir; bu yüzden onda birlik gruplarda kalibrasyona bakılmalıdır. Ayrıca OLS'in sınır dışı tahmin üretip üretmediği kontrol edilmelidir.
</details>

<details><summary>4. Fractional logit, LGD'nin Bernoulli dağılmadığını bildiğimiz halde Bernoulli olabilirliğini kullanıyor. Bu neden kabul edilebilir?</summary>

Bernoulli olabilirliğinin skor denklemi $\sum_i (y_i - \mu_i) x_i = 0$'dır ve sadece ortalama modeline dayanır. Ortalama doğru belirlenmişse tahmin tutarlıdır (yarı olabilirlik). Dağılımın biçimi sadece standart hataları etkiler; bunun için sağlam (sandviç) standart hatalar kullanılır.
</details>

<details><summary>5. 20 yıllık veride yıl ağırlıklı ortalama LGD %32, temerrüt ağırlıklı ortalama %41. Hangisi kullanılmalı ve fark ne anlatır?</summary>

Uzun dönem ortalaması olarak temerrüt ağırlıklı %41 kullanılmalıdır. Fark, LGD'nin temerrütlerin çok olduğu yıllarda yüksek olduğunu, yani PD ile LGD'nin birlikte hareket ettiğini gösterir; sermaye için ayrıca downturn LGD gerekir.
</details>

<details><summary>6. Limiti 50.000 TL olan bir kartın referans tarihindeki borcu 49.500 TL, temerrüt anındaki borcu 51.000 TL. CCF nedir ve bu değer neden sorunludur?</summary>

CCF $= (51.000 - 49.500)/(50.000 - 49.500) = 3{,}0$. Boş limit çok küçük olduğu için küçük bir bakiye artışı (faiz, gecikme ücreti, limit aşımı) CCF'yi aşırı büyütür. Bu hesap için EAD/limit $= 1{,}02$ çok daha kararlı bir hedeftir.
</details>

<details><summary>7. Frye–Jacobs formülüne göre ortalama LGD'si düşük bir portföyün kötü yıl LGD'si neden göreli olarak daha çok artar?</summary>

Kayıp oranı ile temerrüt oranı aynı ekonomik faktöre bağlıdır ve $k$ sabiti ELGD küçüldükçe büyür. Düşük LGD'li portföylerde (teminatlı, iyileşmesi yüksek) kötü yıl hem iyileşmeyi azaltır hem teminat değerini düşürür; düşük bir başlangıç seviyesinden göreli artış büyük olur. Örnekte ELGD %30 iken çarpan 1,45, %60 iken 1,18'dir.
</details>

## Kaynaklar

- Basel Committee on Banking Supervision, Basel Framework CRE32 (IRB risk bileşenleri: LGD ve EAD) ve CRE36 (LGD ve EAD tahmini için gereklilikler).
- EBA (2019), *Guidelines for the estimation of LGD appropriate for an economic downturn* (EBA/GL/2019/03).
- Frye, J. ve Jacobs, M. (2012), "Credit loss and systematic loss given default", *Journal of Credit Risk*.
- Frye, J. (2000), "Depressing recoveries", *Risk*.
- Papke, L. E. ve Wooldridge, J. M. (1996), "Econometric methods for fractional response variables with an application to 401(k) plan participation rates", *Journal of Applied Econometrics*.
- Ferrari, S. ve Cribari-Neto, F. (2004), "Beta regression for modelling rates and proportions", *Journal of Applied Statistics*.
- Smithson, M. ve Verkuilen, J. (2006), "A better lemon squeezer? Maximum-likelihood regression with beta-distributed dependent variables", *Psychological Methods*.
- Bellotti, T. ve Crook, J. (2012), "Loss given default models incorporating macroeconomic variables for credit cards", *International Journal of Forecasting*.
- Loterman, G., Brown, I., Martens, D., Mues, C. ve Baesens, B. (2012), "Benchmarking regression algorithms for loss given default modeling", *International Journal of Forecasting*.
- Jacobs, M. (2010), "An empirical study of exposure at default", *Journal of Advanced Studies in Finance*.
- Tong, E. N. C., Mues, C., Brown, I. ve Thomas, L. C. (2016), "Exposure at default models with and without the credit conversion factor", *European Journal of Operational Research*.
- Schuermann, T. (2004), "What do we know about loss given default?", Wharton Financial Institutions Center.
- Altman, E., Resti, A. ve Sironi, A. (2005), *Recovery Risk*, Risk Books.
- Maclachlan, I. (2005), "Choosing the discount factor for estimating economic LGD", *Recovery Risk* içinde, Risk Books.
- Baesens, B., Rösch, D. ve Scheule, H. (2016), *Credit Risk Analytics*, Wiley.

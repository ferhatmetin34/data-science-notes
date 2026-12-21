## Bu konu neden var?

Bir online kitapçının elinde 10.000 müşteri var ve yeni bir indirim kampanyasını telefonla duyurmak istiyor. Çağrı merkezi bütçesi ancak 2.000 kişiyi aramaya yetiyor. Geçmiş kampanyalardan biliyoruz ki her 100 müşteriden yalnızca 5'i böyle bir aramadan sonra sipariş veriyor. Rastgele 2.000 kişi seçersek yaklaşık 100 sipariş bekleriz. Peki elimizde her müşteriye "sipariş verme olasılığı" skoru veren bir model varsa, en yüksek skorlu 2.000 kişiyi aradığımızda kaç sipariş alırız? Model bu işi rastgele seçimden kaç kat daha iyi yapıyor?

Bu soruların cevabı **lift** ve **cumulative gain** kavramlarıdır. Accuracy, ROC AUC gibi metrikler bir modelin genel olarak ne kadar iyi ayırdığını özetler; ama iş tarafı genellikle başka bir şey sorar: "Bütçemiz listenin yalnızca bir kısmına yetiyor; o kısmı modele göre seçersek ne kazanırız?" Lift ve gain tam olarak bu soruyu, yani **sıralamanın en üstünde** ne olduğunu ölçer. Pazarlama kampanyaları, dolandırıcılık incelemesi, borç tahsilatı ve tıbbi tarama gibi kaynakların sınırlı olduğu her yerde kullanılırlar.

> **Gerçek hayatta:** bir hastane, taburcu olan hastalardan hangilerinin 30 gün içinde yeniden yatacağını tahmin eden bir model kullanıyor. Hemşirelerin haftada ancak 50 hastayı evde ziyaret edecek zamanı var. Yöneticinin sorusu "modelin AUC'si kaç?" değil, "modelin en riskli dediği 50 hasta arasında, rastgele 50 hastaya göre kaç kat daha fazla yeniden yatış var?" sorusudur. Bu sorunun cevabı lift'tir.

**Kısaca:** lift ve gain, kaynaklar listenin yalnızca bir kısmına yettiğinde, o kısmı modele göre seçmenin rastgele seçime göre ne kadar fazla olumlu vaka yakaladığını ölçer.

## Lift'in temel fikri

Lift, bir gruptaki "olumlu" oranını (sipariş veren, ayrılan, dolandırıcı olan) bütün verideki olumlu oranıyla karşılaştırır. Bir benzetmeyle: bir sınıfta öğrencilerin %20'si gözlüklü olsun. Ön sıradakilerin %60'ı gözlüklüyse, ön sıranın gözlük açısından "lift"i 3'tür; yani ön sırada gözlüklü bulma şansın, sınıftan rastgele birini seçmeye göre üç kat fazladır.

$$Lift = \frac{\text{gruptaki oran}}{\text{genel oran}}$$

**Terimler:**
- **Gruptaki oran**: incelediğimiz alt gruptaki olumlu vakaların payı; örneğin modelin seçtiği müşteriler arasında sipariş verenlerin oranı.
- **Genel oran**: bütün verideki olumlu vakaların payı. Buna **base rate** (taban oran) denir; rastgele seçim yapsaydık bekleyeceğimiz orandır.
- **Lift**: iki oranın bölümüdür ve "rastgele seçime göre kaç kat" sorusunun cevabıdır. 1 ise grup ortalamadan farksızdır, 1'den büyükse grupta olumlular yoğunlaşmıştır, 1'den küçükse seyrekleşmiştir.

**Örnek: müşteri terki.** Bir telekom şirketinde 9 müşterinin 4'ü aboneliğini bırakmış. Üyelik süresi 6 ile 15 ay arasında olan 4 müşteriden 3'ü bırakmış. Genel terk oranı $4/9 = 0{,}44$, bu gruptaki oran ise $3/4 = 0{,}75$'tir.

$$Lift = \frac{3/4}{4/9} = 1{,}69$$

Kampanyayı rastgele seçilen müşteriler yerine bu kurala uyan müşterilere yönlendirirsek, terk edecek bir müşteriye ulaşma şansımız 1,69 katına çıkar. Aynı lift fikri [birliktelik kurallarında](#apriori) da kullanılır: "ekmek alanların süt alma oranı, genel süt alma oranının kaç katı?" sorusu yine bir lift'tir.

**Kısaca:** lift, bir gruptaki olumlu oranının genel orana bölümüdür ve o grubu seçmenin rastgele seçime göre kaç kat iyi olduğunu söyler.

## Skora göre sıralamak: küçük bir elle örnek

Bir kurala göre tek bir grup seçmek yerine, çoğu zaman elimizde her kişiye bir skor veren bir model vardır. O zaman yapacağımız şey basittir: herkesi skoruna göre yüksekten düşüğe sıralarız ve listenin başından başlayarak ilerleriz. Her noktada iki soru sorarız: "Listenin ilk yüzde kaçını aldık?" ve "Bütün olumluların yüzde kaçını yakaladık?".

Bir sigorta şirketinin dolandırıcılık modeli 10 hasar dosyasını şüphe skoruna göre sıralamış olsun. Sonradan incelendiğinde gerçek durum şöyle çıkıyor (1: dolandırıcılık, 0: temiz), en şüpheliden en az şüpheliye doğru:

| Sıra | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Gerçek | 1 | 1 | 0 | 1 | 0 | 0 | 1 | 0 | 0 | 0 |

Toplam 4 dolandırıcılık var, yani base rate %40. Müfettişler yalnızca ilk 2 dosyayı (%20) incelerse 4 vakanın 2'sini, yani %50'sini yakalar. Rastgele 2 dosya seçselerdi ortalama %20'sini yakalarlardı; bu yüzden lift $50/20 = 2{,}5$'tir. İlk 4 dosyayı (%40) incelerlerse 3 vaka (%75) yakalanır ve lift $75/40 = 1{,}875$'e düşer. İlk 7 dosyada 4 vakanın hepsi yakalanmıştır (%100) ve lift $100/70 = 1{,}43$'tür. Listenin derinine indikçe yakalanan pay artar ama lift azalır; çünkü en kolay bulunan vakalar başta toplanmıştır.

Bu iki ölçüyü genel olarak şöyle yazarız:

$$\text{Gain}(x) = \frac{\text{ilk } x \text{ içindeki olumlu sayısı}}{\text{toplam olumlu sayısı}}, \qquad \text{Lift}(x) = \frac{\text{Gain}(x)}{x}$$

**Terimler:**
- $x$: hedeflenen kitlenin payı, yani skora göre sıralı listenin ilk yüzde kaçını aldığımız (0 ile 1 arası). Örnekte ilk 2 dosya için $x = 0{,}2$.
- $\text{Gain}(x)$: **cumulative gain** (kümülatif kazanç); bütün olumluların ne kadarının bu ilk $x$ kesiminde toplandığı. Örnekte $\text{Gain}(0{,}2) = 0{,}5$.
- $\text{Lift}(x)$: **kümülatif lift**; yakalanan payın, hedeflenen paya bölümü. Rastgele seçimde $\text{Gain}(x) = x$ olacağı için lift 1 çıkar; örnekte $\text{Lift}(0{,}2) = 2{,}5$.

Lift'i bir başka yoldan da okuyabiliriz: $\text{Lift}(x)$, ilk $x$ kesimindeki olumlu oranının (yani bu kesimin **precision**'ının) base rate'e bölümüne eşittir. Örnekte ilk 2 dosyanın ikisi de dolandırıcılıktır, precision %100'dür ve $100/40 = 2{,}5$ yine aynı lift'i verir.

**Kısaca:** listeyi skora göre sıralayıp yukarıdan aşağı indiğimizde, gain bütün olumluların ne kadarını yakaladığımızı, lift ise bunun rastgele seçimden kaç kat iyi olduğunu söyler.

## Desil tablosu

Binlerce kişilik bir listede her kişi için ayrı satır yazmak yerine, sıralı listeyi on eşit parçaya böleriz ve her parçaya **desil** (decile) deriz: ilk desil skoru en yüksek %10'dur, son desil en düşük %10. Kitapçı kampanyasına dönelim: 10.000 müşteri, 500 sipariş veren (base rate %5) ve her desilde 1.000 müşteri var.

| Desil | Sipariş | Desil oranı | Desil lift | Kümülatif gain | Kümülatif lift |
|---|---|---|---|---|---|
| 1 | 150 | %15,0 | 3,00 | %30,0 | 3,00 |
| 2 | 110 | %11,0 | 2,20 | %52,0 | 2,60 |
| 3 | 75 | %7,5 | 1,50 | %67,0 | 2,23 |
| 4 | 50 | %5,0 | 1,00 | %77,0 | 1,93 |
| 5 | 35 | %3,5 | 0,70 | %84,0 | 1,68 |
| 6 | 25 | %2,5 | 0,50 | %89,0 | 1,48 |
| 7 | 20 | %2,0 | 0,40 | %93,0 | 1,33 |
| 8 | 15 | %1,5 | 0,30 | %96,0 | 1,20 |
| 9 | 12 | %1,2 | 0,24 | %98,4 | 1,09 |
| 10 | 8 | %0,8 | 0,16 | %100,0 | 1,00 |

Tabloyu soldan sağa okuyalım. İlk desilde 1.000 müşteriden 150'si sipariş vermiş; oran %15, genel oranın (%5) üç katı, bu yüzden desil lift'i 3'tür. Bu 150 sipariş, toplam 500 siparişin %30'u eder; ilk desilin kümülatif gain'i %30'dur. İkinci desil 110 sipariş ekler; ilk iki desil birlikte 260 sipariş, yani %52 gain yakalar. Kümülatif lift, ilk iki desilin birlikte ortalamaya göre kaç kat iyi olduğudur: $52/20 = 2{,}6$.

İki tür lift arasındaki fark önemlidir. **Desil lift'i**, yalnızca o dilimin kendi kalitesini gösterir ve modelin iyi çalıştığı bir tabloda yukarıdan aşağı düzenli biçimde azalır. 4. desilde 1'e, sonrasında 1'in altına iner; yani 5. desilden itibaren müşteriler ortalamadan daha az sipariş veriyor. **Kümülatif lift** ise "en üstten buraya kadar herkesi ararsak" sorusunun cevabıdır; desil lift'leri 1'in altına inse bile yavaş azalır ve en sonunda, herkesi aradığımızda, kaçınılmaz olarak 1 olur. Desil lift'lerinin düzenli azalmaması (örneğin 6. desilin 4. desilden daha iyi çıkması), modelin sıralamasının o bölgede güvenilmez olduğuna işaret eder.

Son olarak, kümülatif lift ile precision arasındaki ilişki burada da geçerlidir: ilk %20'nin precision'ı $260/2.000 = \%13$'tür ve bu, $2{,}6 \times \%5$ ile aynıdır.

**Kısaca:** desil tablosu, sıralı listeyi on dilime ayırır; desil lift'i her dilimin kendi kalitesini, kümülatif gain ve lift ise baştan o dilime kadar herkesi seçmenin sonucunu gösterir.

## Cumulative gain grafiği nasıl okunur?

Desil tablosundaki kümülatif gain sütununu bir grafiğe dökersek **cumulative gain chart** elde ederiz. Yatay eksende hedeflenen kitlenin payı (0'dan %100'e), dikey eksende yakalanan olumluların payı bulunur. Grafikte üç çizgi okunur:

1. **Rastgele çizgi**: köşegendir. Listeyi rastgele sıralarsak kitlenin %20'si olumluların da %20'sini getirir.
2. **Model eğrisi**: köşegenin üstünde kavis yapar. Kitapçı örneğinde %20'de %52'ye, %30'da %67'ye ulaşır. Köşegenden ne kadar yukarıda ise model o kadar iyi sıralamıştır.
3. **Kusursuz model eğrisi**: bütün olumluları listenin en başına koyan hayali bir modeldir. Olumlular kitlenin yalnızca %5'i olduğu için bu eğri $x = 0{,}05$'te %100'e ulaşır ve orada düzleşir.

Gerçek modelin eğrisi bu ikisinin arasında kalır. Model eğrisi ile köşegen arasındaki alanın, kusursuz eğri ile köşegen arasındaki alana oranı **accuracy ratio** (bazen **Gini katsayısı**) olarak bilinir ve [ROC AUC](#roc-pr) ile basit bir ilişkisi vardır: $AR = 2 \cdot AUC - 1$. Yani AUC 0,75 olan bir modelin accuracy ratio'su 0,5'tir. Kitapçı tablosunun desillerinden hesaplanan accuracy ratio yaklaşık 0,50'dir, bu da yaklaşık 0,75'lik bir AUC'ye karşılık gelir.

**Kısaca:** gain grafiğinde model eğrisi rastgele köşegenin ne kadar üstündeyse ve kusursuz eğriye ne kadar yakınsa sıralama o kadar iyidir; eğri ile köşegen arasındaki alan AUC ile doğrudan ilişkilidir.

## KS istatistiği

Gain grafiği yalnızca olumluların nasıl toplandığına bakar. Aynı grafiğe olumsuzların (sipariş vermeyenlerin) kümülatif payını da eklersek ikinci bir eğri elde ederiz. İyi bir model olumluları listenin başına, olumsuzları sonuna iter; bu yüzden olumlu eğrisi hızla yükselirken olumsuz eğrisi köşegenin altında yavaş ilerler. İki eğri arasındaki en büyük dikey mesafeye **Kolmogorov–Smirnov (KS) istatistiği** denir. İsim, iki dağılımın birbirinden ne kadar farklı olduğunu ölçen klasik KS testinden gelir: burada karşılaştırılan iki dağılım, olumluların skorları ile olumsuzların skorlarıdır.

$$KS = \max_x \big(\text{Gain}_{+}(x) - \text{Gain}_{-}(x)\big)$$

**Terimler:**
- $\text{Gain}_{+}(x)$: olumluların ilk $x$ kesimindeki kümülatif payı (yukarıdaki gain).
- $\text{Gain}_{-}(x)$: olumsuzların ilk $x$ kesimindeki kümülatif payı. ROC dilinde bu, o eşikteki yanlış alarm oranıdır (FPR), olumlu payı ise TPR'dir.
- $\max_x$: bütün kesim noktaları arasında farkın en büyük olduğu yer.
- $KS$: genellikle 0 ile 100 arasında puan olarak raporlanır. 0, skorların iki sınıfı hiç ayırmadığını; 100, iki sınıfın kusursuz ayrıldığını gösterir.

Kitapçı örneğinde ilk 3 desilde siparişlerin %67'si, sipariş vermeyen 9.500 kişinin ise yalnızca 2.665'i, yani %28,05'i bulunur. Fark 38,9 puandır. 4. desilde de fark aynıdır (%77 − %38,05 = 38,9), sonra daralmaya başlar. Bu yüzden KS = 38,9'dur ve en büyük ayrışma listenin ilk %30 ile %40'ı arasında oluşur. KS özellikle kredi skorlamada yaygındır; tek bir sayıyla ayrışmayı özetler ve en büyük ayrışmanın olduğu skor, kesim eşiği için doğal bir başlangıç noktası sunar. Ancak KS yalnızca tek bir noktaya baktığı için, iki modelin KS'si aynıyken listenin en başındaki performansları çok farklı olabilir; bu yüzden gain ve lift grafikleriyle birlikte okunmalıdır.

**Kısaca:** KS, olumluların ve olumsuzların kümülatif eğrileri arasındaki en büyük farktır; modelin iki sınıfı ayırma gücünü tek sayıyla özetler ve en iyi ayrışmanın nerede olduğunu gösterir.

## Hangi %20'yi aramalı? Kâr hesabı

Lift ve gain bize "kaç kat daha iyi" olduğunu söyler, ama son karar genellikle paraya bağlıdır. Kitapçı örneğinde her telefon görüşmesi 20 TL tutsun ve her sipariş şirkete ortalama 400 TL kâr getirsin. Bir desili aramanın kârı, o desildeki sipariş sayısının 400 katı eksi 1.000 aramanın 20.000 TL'lik maliyetidir.

İlk desil $150 \times 400 - 20.000 = 40.000$ TL, ikinci desil $110 \times 400 - 20.000 = 24.000$ TL kâr getirir. Bütçe 2.000 aramaya yettiği için ilk iki desili ararsak toplam kâr 64.000 TL olur. Aynı 2.000 aramayı rastgele yapsaydık yaklaşık 100 sipariş gelirdi: $100 \times 400 - 40.000 = 0$ TL, yani model olmadan kampanya ancak masrafını çıkarırdı.

Bütçe kısıtı olmasaydı nereye kadar inmeliydik? Üçüncü desil 10.000 TL daha ekler (toplam 74.000), dördüncü desil ise tam sıfır kâr getirir: 50 sipariş × 400 = 20.000 TL, maliyet de 20.000 TL. Beşinci desilden sonrası zarar ettirir. Bu yüzden en kârlı kesim ilk %30'dur (ya da kârı değiştirmeyen 4. desil dahil %40).

Burada genel bir kural saklı: bir desili aramaya değer mi, o desilin olumlu oranı **maliyet ÷ değer** oranını geçiyor mu, ona bağlıdır. Örnekte bu eşik $20/400 = \%5$'tir. Bu eşik tesadüfen base rate'e eşit olduğu için kural "desil lift'i 1'den büyükse ara" biçimine dönüşür. Arama maliyeti 40 TL'ye çıksaydı eşik %10 olurdu ve yalnızca ilk iki desil kâr ettirirdi.

**Kısaca:** hangi kesimi hedefleyeceğimize karar vermek için her desilin olumlu oranını maliyet ÷ değer eşiğiyle karşılaştırırız; eşiğin üstündeki desiller kâr, altındakiler zarar getirir.

## Simülasyon: kesimi sürükle, eğrileri karşılaştır

<!-- sim -->

Simülasyonda 10.000 müşteri, iki sınıfın skorları normal dağılacak şekilde üretildi; "modelin ayırma gücü" iki dağılımın ortalamaları arasındaki farktır. Önce gain grafiğinde kesimi %20'ye getir ve kırmızı noktanın rastgele çizginin ne kadar üstünde olduğuna bak. Ardından grafik seçeneğini değiştirerek aynı kesimi lift, KS ve kâr eğrisinde de gör. Kâr eğrisinde arama maliyetini artırdığında en kârlı noktanın (yeşil halka) nasıl sola kaydığını izle: pahalı aramada yalnızca en güvendiğin müşterileri aramak mantıklıdır. Son olarak model gücünü sıfıra çek: bütün eğriler rastgele çizgiye yapışır, lift 1'e, AUC 0,5'e, KS sıfıra iner.

## Gain, ROC ve precision-recall: aynı sıralamanın üç görünümü

Gain, [ROC ve precision-recall](#roc-pr) eğrileri aynı şeyden üretilir: skora göre sıralanmış liste ve listenin her noktasında yapılan bir kesim. Farkları, her eksende neyi gösterdikleridir.

- **ROC eğrisi**: dikey eksende TPR (yakalanan olumluların payı), yatay eksende FPR (yanlışlıkla seçilen olumsuzların payı).
- **Gain eğrisi**: dikey eksen yine TPR, ama yatay eksende seçilen herkesin payı.
- **Precision-recall eğrisi**: yatay eksende recall (TPR ile aynı şey), dikey eksende precision (seçilenler içindeki olumlu oranı).

Bu üçü arasında basit köprüler vardır:

$$x = \pi \cdot TPR + (1 - \pi) \cdot FPR, \qquad \text{precision}(x) = \pi \cdot \text{Lift}(x)$$

**Terimler:**
- $x$: hedeflenen kitlenin payı (gain grafiğinin yatay ekseni).
- $\pi$: base rate, yani olumluların toplam içindeki payı.
- $TPR$: true positive rate, yakalanan olumluların payı; gain grafiğinin dikey ekseni ve recall ile aynı şeydir.
- $FPR$: false positive rate, seçilen olumsuzların bütün olumsuzlara oranı.

İlk formül şunu söyler: seçtiğimiz kitle, seçtiğimiz olumlular ile seçtiğimiz olumsuzların toplamıdır. Olumlular çok azsa ($\pi$ küçükse) kitlenin neredeyse tamamı olumsuzlardan oluşur, $x \approx FPR$ olur ve gain eğrisi ROC eğrisine çok benzer. Kitapçı örneğinde $\pi = \%5$'tir; ilk %20 kesiminde TPR %52, FPR %18,3'tür ve $0{,}05 \cdot 0{,}52 + 0{,}95 \cdot 0{,}183 = 0{,}20$ olur. İkinci formül ise lift'in aslında base rate ile ölçeklenmiş precision olduğunu söyler.

Hangisini ne zaman kullanmalı? ROC ve AUC, modelin bütün eşiklerdeki genel ayırma gücünü özetler ve base rate'ten etkilenmez; iki modeli karşılaştırmak için iyidir. Precision-recall, olumluların çok nadir olduğu durumlarda (dolandırıcılık, nadir hastalık) yanlış alarmların ne kadar maliyetli olduğunu daha açık gösterir. Gain ve lift ise iş birimiyle konuşurken en anlaşılır olanlardır: "listenin ilk %20'sini ararsan siparişlerin yarısını yakalarsın" cümlesi, bir AUC değerinden çok daha kolay karar verdirir.

**Kısaca:** gain, ROC ve precision-recall aynı sıralamanın farklı eksenlerle çizilmiş halleridir; olumlular nadirse gain ile ROC birbirine çok benzer, lift ise precision'ın base rate'e bölünmüş halidir.

## Sık yapılan hatalar

Lift ve gain'i eğitim verisi üzerinde hesaplamak en yaygın hatadır: model o müşterileri zaten görmüştür ve sıralaması yapay olarak iyi görünür. Bu grafikler her zaman test verisinde ya da daha iyisi, modelin hiç görmediği sonraki bir dönemin verisinde çizilmelidir.

İkinci hata, farklı base rate'lere sahip veri setlerinde hesaplanan lift'leri karşılaştırmaktır. Base rate %1 olan bir problemde lift 10'a kadar çıkabilirken, base rate %50 olan bir problemde en fazla 2 olabilir; çünkü kusursuz modelin lift'i $1/\pi$ ile sınırlıdır. Bu yüzden lift değerleri ancak aynı veri ve aynı hedef tanımı üzerinde karşılaştırılmalıdır.

Üçüncüsü, küçük veri setlerinde desillerin çok gürültülü olmasıdır. 500 kişilik bir test setinde her desilde 50 kişi vardır ve base rate %5 ise desil başına ortalama 2,5 olumlu düşer; bu sayıyla hesaplanan desil lift'leri büyük ölçüde şanstır.

Son olarak, lift bir modelin olumlu vakaları **bulma** gücünü ölçer, kampanyanın onları **değiştirme** gücünü değil. En yüksek lift'li müşteriler belki de aranmasalar da sipariş verecek olanlardır. Kampanyanın gerçek etkisini ölçmek için [uplift modelleme](#uplift) gerekir.

## Python ile

Aşağıdaki fonksiyon, gerçek etiketlerden ve model skorlarından desil tablosunu, KS'yi ve AUC'yi hesaplar. Örnek olarak sentetik bir kampanya verisi üretiyoruz.

```python
import numpy as np
import pandas as pd
from sklearn.metrics import roc_auc_score

def desil_tablosu(y, skor, n=10):
    df = pd.DataFrame({"y": y, "skor": skor}).sort_values("skor", ascending=False)
    df["desil"] = np.arange(len(df)) * n // len(df) + 1          # 1 = en yüksek skor
    t = df.groupby("desil").agg(kisi=("y", "size"), olumlu=("y", "sum"))
    t["olumsuz"] = t["kisi"] - t["olumlu"]
    base = df["y"].mean()
    t["desil_orani"] = t["olumlu"] / t["kisi"]
    t["desil_lift"] = t["desil_orani"] / base
    t["kum_gain"] = t["olumlu"].cumsum() / t["olumlu"].sum()
    t["kum_lift"] = t["kum_gain"] / (t["kisi"].cumsum() / t["kisi"].sum())
    t["kum_olumsuz"] = t["olumsuz"].cumsum() / t["olumsuz"].sum()
    t["ks_fark"] = t["kum_gain"] - t["kum_olumsuz"]
    return t.round(3)

rng = np.random.default_rng(0)
y = rng.random(10_000) < 0.05                       # %5 sipariş verir
skor = rng.normal(loc=1.5 * y, scale=1.0)           # olumluların skoru ortalama 1,5 birim yüksek
tablo = desil_tablosu(y.astype(int), skor)
print(tablo)
print("KS (desil bazında):", round(100 * tablo["ks_fark"].max(), 1))
print("AUC:", round(roc_auc_score(y, skor), 3))

# Kâr: arama 20 TL, sipariş 400 TL
tablo["kar"] = tablo["olumlu"] * 400 - tablo["kisi"] * 20
print(tablo[["olumlu", "kar"]].assign(kum_kar=tablo["kar"].cumsum()))
```

Bu sentetik veride model kitapçı tablosundakinden daha güçlüdür: çıktıda ilk desilin lift'inin 5 civarında olduğunu, desil lift'lerinin düzenli azaldığını, KS'nin 55, AUC'nin 0,86 civarında çıktığını ve kümülatif kârın ilk iki desilde tepe yaptığını göreceksin. Üçüncü desil zaten hafif zarar ettirir, çünkü olumlu oranı %4,8 ile %5'lik eşiğin altına iner. KS'yi desil yerine her bir kesim noktasında tam hesaplamak istersen `scipy.stats.ks_2samp(skor[y], skor[~y]).statistic` desil yuvarlaması olmadan biraz daha yüksek bir değer (yaklaşık 0,56) verir.

## Kendini sına

<details><summary>1. Bir modelin ilk desilinde olumlu oranı %12, genel olumlu oranı %4. İlk desilin lift'i nedir ve bu ne anlama gelir?</summary>

Lift $12/4 = 3$'tür. Modelin en yüksek skorlu %10'u içinde olumlu bulma şansı, rastgele seçilen bir grupta bulmaya göre üç kat fazladır.
</details>

<details><summary>2. Kitapçı tablosunda ilk %30'un kümülatif gain'i %67. Bunun kümülatif lift'i ve precision'ı nedir?</summary>

Kümülatif lift $67/30 = 2{,}23$'tür. Precision, lift ile base rate'in çarpımıdır: $2{,}23 \times \%5 = \%11{,}2$; yani ilk 3.000 müşterinin yaklaşık 335'i sipariş verir.
</details>

<details><summary>3. Base rate %20 olan bir problemde bir model, desil lift'i 6 olduğunu iddia ediyor. Bu mümkün mü?</summary>

Hayır. Bir desilin olumlu oranı en fazla %100 olabilir, bu yüzden lift en fazla $100/20 = 5$'tir. Kusursuz bir modelin lift'i bile $1/\pi$'yi geçemez; 6 değeri bir hesap hatasına işaret eder.
</details>

<details><summary>4. Arama maliyeti 30 TL, sipariş başı kâr 400 TL. Olumlu oranı %6,5 olan bir desili aramak kâr ettirir mi?</summary>

Eşik $30/400 = \%7{,}5$'tir. Desilin olumlu oranı %6,5 bu eşiğin altında kaldığı için 1.000 arama 30.000 TL'ye mal olur ama yalnızca 65 sipariş × 400 = 26.000 TL getirir; desil 4.000 TL zarar ettirir.
</details>

<details><summary>5. İki modelin KS değeri aynı (40). Neden yine de farklı kararlar verdirebilirler?</summary>

KS yalnızca iki kümülatif eğri arasındaki en büyük farka, yani tek bir noktaya bakar. Bir modelin bu farkı listenin ilk %10'unda, diğerinin %50'sinde oluşabilir. Bütçe yalnızca ilk %10'a yetiyorsa birinci model çok daha değerlidir; bu yüzden KS'yi gain ve lift grafikleriyle birlikte okumak gerekir.
</details>

<details><summary>6. Olumluların oranı %1 olan bir dolandırıcılık probleminde gain eğrisi ile ROC eğrisi neden neredeyse aynı görünür?</summary>

Gain grafiğinin yatay ekseni $x = \pi \cdot TPR + (1 - \pi) \cdot FPR$'dir. $\pi = 0{,}01$ olduğunda bu ifade neredeyse tamamen FPR'den oluşur ($x \approx 0{,}99 \cdot FPR$), dolayısıyla iki eğrinin yatay eksenleri neredeyse aynı şeyi gösterir.
</details>

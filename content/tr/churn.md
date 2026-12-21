## Bu konu neden var?

Bir spor salonu düşünelim. Üyelerin bir kısmı her ay ayrılıyor ve salon, giden her üyenin yerine yenisini bulmak için reklam ve indirime para harcıyor. Yöneticinin aklına doğal bir soru geliyor: "Ayrılacak üyeleri önceden bilsek, onlara özel bir teklif yapıp tutabilir miyiz?" **Churn** (müşteri kaybı, terk), müşterinin şirketle ilişkisini bitirmesidir; **churn modellemesi** ise kimin, ne zaman ayrılacağını önceden tahmin edip bu tahmine göre harekete geçmektir.

Bu konu üç nedenle önemlidir. Birincisi, var olan bir müşteriyi tutmak çoğu sektörde yenisini kazanmaktan daha ucuzdur. İkincisi, [CLV sayfasında](#clv) gördüğümüz gibi elde tutma oranındaki küçük artışlar müşteri değerini çok büyütür. Üçüncüsü, elde tutma bütçesi sınırlıdır: herkese indirim vermek pahalıdır, bu yüzden kime ulaşılacağının iyi seçilmesi gerekir.

Ama dikkat: churn modelinin asıl amacı "kim ayrılacak?" sorusunu cevaplamak değil, **"kime ulaşırsam sonucu değiştirebilirim?"** sorusuna yaklaşmaktır. Sayfanın sonunda bu iki sorunun neden farklı olduğunu göreceğiz.

> **Gerçek hayatta:** bir mobil operatör, sözleşmesi önümüzdeki ay bitecek ve son üç ayda veri kullanımı azalan müşterilere ek internet paketi hediye ediyor. Kampanyadan önce müşterileri rastgele iki gruba ayırıyor; yalnızca birine teklif gidiyor. Bir ay sonra teklif alan grupta ayrılma %11, almayan grupta %14. Kampanyanın gerçek etkisi bu 3 puanlık farktır, "teklif alanların %89'u kaldı" cümlesi değil.

**Kısaca:** churn modellemesi, ayrılma ihtimali olan müşterileri önceden bulup sınırlı elde tutma bütçesini en verimli şekilde kullanmayı amaçlar; asıl hedef, kampanyanın sonucu değiştirebileceği müşterilere ulaşmaktır.

## Churn'ü tanımlamak

Model kurmadan önce "churn"ün ne demek olduğuna karar vermek gerekir ve bu, sanıldığından daha zordur.

**Sözleşmeli işlerde** (abonelik, mobil hat, sigorta) churn görünür bir olaydır: müşteri iptal eder ya da sözleşmesini yenilemez. Yine de iki tür ayrılık ayırt edilmelidir. **Gönüllü churn**, müşterinin kendi kararıyla ayrılmasıdır. **Gönülsüz churn** ise kartın süresinin dolması veya ödemenin başarısız olması gibi nedenlerle aboneliğin istem dışı bitmesidir. İkisinin çözümü tamamen farklıdır: birincisine teklif ve hizmet iyileştirmesi, ikincisine ödeme hatırlatması ve yeniden deneme sistemi.

**Sözleşmesiz işlerde** (e-ticaret, kafe, market) müşteri ayrıldığını söylemez; churn ancak bir **hareketsizlik kuralıyla** tanımlanabilir: "X gün boyunca alışveriş yapmayan müşteri churn olmuştur." VM 532 ders notlarındaki örnek tanım bu türdendir: müşteri gelecek ay içinde art arda en az 30 gün hareketsiz kalırsa $y = 1$, aksi hâlde $y = 0$.

X nasıl seçilir? Keyfi bir sayı yerine veriye bakmak gerekir. Bir yol, müşterilerin iki alışverişi arasındaki sürelerin dağılımına bakmaktır: alışveriş aralıklarının %90 veya %95'inden daha uzun bir sessizlik, olağan dışıdır. Bir diğer yol, "belirli bir süre sessiz kalanların ne kadarı sonradan geri döndü?" sorusuna geçmiş veriyle cevap vermektir. Örneğin bir kahve zincirinin verisinde 15 gün sessiz kalanların %62'si, 30 gün sessiz kalanların %31'i, 45 gün sessiz kalanların %14'ü, 60 gün sessiz kalanların %7'si sonraki 90 gün içinde geri dönmüş olsun. Geri dönüş oranının %15'in altına indiği 45 gün makul bir eşik olabilir. Eşik iş ritmine göre değişir: haftalık alışveriş yapılan bir markette 45 gün uzun, yılda bir alınan bir sigortada ise çok kısadır. Daha esnek bir alternatif, sabit bir kural yerine [CLV sayfasındaki](#clv) BG/NBD gibi modellerle her müşteri için "hâlâ aktif olma olasılığı" hesaplamaktır.

**Kısaca:** sözleşmeli işlerde churn iptal olayıdır ama gönüllü ve gönülsüz ayrılık ayrılmalıdır; sözleşmesiz işlerde churn bir hareketsizlik kuralıyla tanımlanır ve eşik, verideki geri dönüş oranlarına bakılarak seçilmelidir.

## Zaman pencereleri: geçmişi, kesim tarihini ve geleceği ayırmak

Churn tahmini bir **geleceği tahmin etme** problemidir; bu yüzden her eğitim örneği üç zaman diliminden oluşur. Bunları karıştırmak, churn projelerindeki en yaygın ve en pahalı hatadır.

1. **Gözlem penceresi (observation window):** özelliklerin hesaplandığı geçmiş dönem. Örneğin 1 Ocak ile 31 Mart 2026 arasındaki kullanım, şikâyet ve ödeme verileri.
2. **Kesim tarihi (snapshot / cutoff):** "bugün" kabul edilen an; burada 31 Mart. Modelin bildiği her şey bu tarihe kadardır.
3. **Etiket penceresi (label / performance window):** sonucun ölçüldüğü gelecek dönem. Örneğin 8 Nisan ile 7 Mayıs arası: bu dönemde iptal etti mi?

Kesim tarihi ile etiket penceresi arasına genellikle kısa bir **boşluk (gap)** konur; burada 1 ile 7 Nisan arası. Bunun sebebi gerçek hayatta tahminin hemen kullanılamamasıdır: veri ambarının güncellenmesi, skorların üretilmesi ve kampanyanın hazırlanması birkaç gün sürer. Boşluk olmadan, kampanya başlamadan ayrılacak müşteriler de "yakalanmış" görünür ama aslında onlara ulaşmak için zaman yoktur.

$$\mathcal{D} = \{(x^{(i)}, y^{(i)})\}_{i=1}^{N}, \qquad p_\theta(x) \approx P(Y = 1 \mid X = x)$$

**Terimler:**
- $x^{(i)}$: müşteri $i$'nin özellik vektörü, **sadece gözlem penceresindeki** verilerden hesaplanır: son 3 ayın ortalama kullanımı, kullanım eğilimi, şikâyet sayısı, müşteri kıdemi gibi.
- $y^{(i)}$: etiket; müşteri etiket penceresinde ayrıldıysa 1, ayrılmadıysa 0.
- $N$: eğitim örneklerinin sayısı. Aynı müşteri farklı kesim tarihlerinde birden fazla örnek olabilir.
- $p_\theta(x)$: $\theta$ parametreli modelin, özellikleri $x$ olan bir müşterinin ayrılma olasılığı için tahmini; 0 ile 1 arasında.

Eğitim verisi genellikle **birden fazla kesim tarihinden** oluşturulur (örneğin her ay sonu), böylece model farklı mevsimleri görür. Değerlendirme ise mutlaka **daha sonraki** bir kesim tarihinde yapılır (out-of-time test); rastgele bölme, aynı müşterinin gelecek aylarının eğitimde, geçmiş aylarının testte olmasına yol açabilir.

**Kısaca:** her churn örneği bir gözlem penceresi, bir kesim tarihi, kısa bir boşluk ve bir etiket penceresinden oluşur; özellikler sadece kesim tarihine kadarki verilerle hesaplanır ve model daha sonraki bir kesim tarihinde test edilir.

## Özellikler ve sızıntı

İyi churn özellikleri genellikle davranıştaki **değişimi** yakalar, çünkü ayrılmak üzere olan müşteri çoğu zaman önce yavaşlar. Yaygın özellik grupları şunlardır:

- **Kullanım ve etkileşim:** son 1 ve 3 aydaki kullanım, oturum sayısı, son kullanımdan bu yana geçen gün ([RFM](#rfm)'in recency'si).
- **Eğilim:** son 3 ayın ortalamasının önceki 3 aya göre değişimi. Ayda 20 GB kullanan iki müşteriden biri 30 GB'tan düşmüş, diğeri 10 GB'tan yükselmişse durumları çok farklıdır.
- **Sorun sinyalleri:** şikâyet sayısı, çağrı merkezi aramaları, başarısız ödemeler, iade talepleri.
- **Sözleşme ve fiyat:** sözleşmenin bitmesine kalan süre, son fiyat değişikliği, kampanyalı fiyattan normal fiyata geçiş.
- **Müşteri profili:** kıdem, edinim kanalı, paket türü.

**Sızıntı (leakage).** Kesim tarihinden sonra oluşan bilgiyi özelliklere sokmak, modeli testte parlak, gerçek hayatta işe yaramaz yapar. En tehlikeli örnekler masum görünür: "iptal sayfasını ziyaret etti" özelliği, etiket penceresinde, yani müşteri zaten ayrılmaya karar verdiğinde oluşur. Aşağıdaki Python örneğinde bu tek özellik eklenince model başarısı ROC-AUC 0,78'den 0,93'e, PR-AUC 0,17'den 0,63'e sıçrıyor; ama kampanya zamanında bu bilgi elimizde olmayacak. Benzer tuzaklar: kesim tarihinde zaten iptal etmiş müşterileri eğitime almak, ileri tarihli güncellenen bir "müşteri durumu" tablosunu kullanmak, tüm verinin ortalamasıyla doldurulan eksik değerler. *Çözüm:* her özelliği **kesim tarihi itibarıyla** (point-in-time) hesaplamak, kesim tarihinde aktif olmayan müşterileri çıkarmak, zaman bazlı test yapmak ve "bu bilgi kampanya günü elimde olacak mı?" sorusunu her özellik için sormak. Konunun genel hâli [sızıntı](#leakage) sayfasındadır.

**Kısaca:** iyi churn özellikleri davranıştaki değişimi ve sorun sinyallerini yakalar; kesim tarihinden sonraki bilgiyi kullanan özellikler sızıntıdır ve modelin test başarısını sahte biçimde şişirir.

## Dengesiz sınıflar ve doğru metrikler

Churn genellikle nadir bir olaydır: aylık %2 ile %5 arası tipiktir. Bu, değerlendirmeyi zorlaştırır. Örnekte test verisinde churn oranı %4,8; **"kimse ayrılmayacak"** diyen bir model %95,2 doğruluk (accuracy) elde eder ama tek bir ayrılanı bulamaz. Bu yüzden doğruluk churn için anlamsızdır.

Bunun yerine şu metrikler kullanılır. [ROC-AUC](#roc-pr), modelin rastgele seçilen bir ayrılana rastgele seçilen bir kalandan daha yüksek skor verme olasılığıdır; 0,5 rastgele, 1 mükemmeldir. **PR-AUC** (ortalama kesinlik), nadir sınıfta daha bilgilendiricidir; rastgele bir modelin PR-AUC'si churn oranına eşittir (burada yaklaşık 0,05). [Lift](#lift) en pratik olanıdır: "skoru en yüksek %10'luk dilimde churn oranı, genel orandan kaç kat yüksek?" Örnekteki lojistik regresyonun ilk %10'daki lift'i 3,81; yani o dilimde ayrılma oranı ortalamanın yaklaşık 3,8 katı. Kampanya bütçesi zaten "en riskli %10'a ulaşabiliriz" şeklinde konduğu için bu metrik doğrudan karara bağlanır.

**Sınıf ağırlıkları ve olasılıklar.** Dengesiz veride sık önerilen bir teknik, nadir sınıfa daha fazla ağırlık vermek (`class_weight="balanced"`) veya onu çoğaltmaktır ([dengesiz veri](#dengesiz-veri)). Bu, sıralamayı genellikle pek değiştirmez (örnekte ROC-AUC iki durumda da 0,780), ama **olasılıkları bozar**: dengelenmiş modelin ortalama tahmini 0,38'e çıkıyor, gerçek oran ise 0,048. Bu olasılıklar beklenen kazanç hesabında kullanılırsa her müşterinin riski sekiz kat abartılmış olur. *Çözüm:* ya ağırlıksız model kullanmak, ya da ağırlıklandırmanın etkisini geri almak. Ağırlıklandırma, olasılığın odds'unu (bahis oranını) sabit bir çarpanla büyütür; bu çarpan bilindiği için tersine çevrilebilir:

$$\text{odds}_{\text{düzeltilmiş}} = \text{odds}_{\text{dengeli}} \times \frac{\pi}{1 - \pi}, \qquad \text{odds} = \frac{p}{1-p}$$

**Terimler:**
- $p$: modelin verdiği olasılık; $\text{odds} = p/(1-p)$ ise bu olasılığın bahis oranı biçimi (0,2 olasılık, 1'e 4, yani 0,25 odds demektir).
- $\pi$: eğitim verisindeki gerçek churn oranı; örnekte 0,05.
- Dengeli ağırlıklar iki sınıfı eşit ağırlığa getirdiği için odds'u $(1-\pi)/\pi$ kadar büyütür; $\pi/(1-\pi)$ ile çarpmak bunu geri alır.

Örnekte bu düzeltmeden sonra ortalama tahmin 0,05'e iner ve ROC-AUC değişmez (0,78). Daha genel bir yol, ayrı bir doğrulama kümesiyle [kalibrasyon](#kalibrasyon) (Platt veya isotonic) yapmaktır.

**Kısaca:** nadir churn olaylarında doğruluk anlamsızdır; ROC-AUC, PR-AUC ve özellikle ilk dilimlerdeki lift kullanılmalıdır; sınıf ağırlıklandırma olasılıkları bozar, bu yüzden odds düzeltmesi veya kalibrasyon ile geri alınmalıdır.

## Churn'ü bir "ne zaman" sorusu olarak görmek

Sınıflandırma yaklaşımı "önümüzdeki 30 günde ayrılacak mı?" diye sorar. Ama bazen asıl önemli olan **ne zaman** ayrılacağıdır: sözleşmesi 3 ay sonra biten bir müşteriyle 1 hafta sonra biten bir müşteriye farklı zamanlarda ulaşmak gerekir. Ayrıca sınıflandırma, gözlem süresi farklı müşterileri (bir hafta önce gelen ile beş yıllık müşteri) aynı şekilde ele alır.

[Survival analizi](#survival) bu soruyu doğrudan modeller. Her müşteri için "ayrılana kadar geçen süre" ve henüz ayrılmamış müşteriler için **sansürlü (censored)** gözlem kullanılır: beş aydır müşteri olan ve hâlâ ayrılmamış birinin ömrü "en az beş ay"dır. Kaplan-Meier eğrisi her zaman noktasında hâlâ kalanların oranını tahmin eder; Cox regresyonu ise özelliklerin anlık ayrılma riskini (hazard) nasıl artırıp azalttığını gösterir. Bu yaklaşım özellikle sözleşmeli işlerde, yenileme tarihlerinin etrafında riskin yükseldiği durumlarda değerlidir. [Cohort](#cohort) tablolarının retention eğrileri de aslında birer survival eğrisidir.

**Kısaca:** "ne zaman ayrılacak?" sorusu önemliyse ve müşterilerin gözlem süreleri farklıysa, sınıflandırma yerine sansürlü verilerle çalışan survival analizi daha uygundur.

## Kime ulaşmalı? Churn olasılığı ile uplift arasındaki fark

Churn modeli bir sıralama verir: en riskliden en az riskliye. Doğal olan, bütçe kadar müşteriye en üstten başlayarak ulaşmaktır. Ama bu, sessizce yanlış bir soruyu cevaplar. Bir müşteriye ulaşmanın beklenen net kazancı şudur:

$$E[\text{kazanç}_i] = \big(p_0^{(i)} - p_1^{(i)}\big)\cdot \text{CLV}_i - c$$

**Terimler:**
- $p_0^{(i)}$: müşteri $i$'ye **ulaşılmazsa** ayrılma olasılığı. Churn modeli bunu tahmin eder.
- $p_1^{(i)}$: müşteri $i$'ye **ulaşılırsa** (teklif, arama, indirim) ayrılma olasılığı.
- $p_0 - p_1$: kampanyanın müşterinin ayrılma olasılığını kaç puan düşürdüğü, yani **uplift**. Negatif olabilir: bazı müşteriler hatırlatıldıklarında ayrılırlar.
- $\text{CLV}_i$: müşteri kalırsa korunacak değer (TL).
- $c$: bir müşteriye ulaşmanın maliyeti (indirim, arama, SMS); kalacak olsa bile ulaşılan herkese ödenir.

**El örneği.** Maliyet $c = 100$ TL. Dört müşteri:

| Müşteri | $p_0$ | $p_1$ | Uplift | CLV (TL) | Beklenen net kazanç (TL) | Tür |
|---|---|---|---|---|---|---|
| A | 0,80 | 0,78 | 0,02 | 2.000 | $0{,}02 \times 2000 - 100 = -60$ | Kayıp dava |
| B | 0,40 | 0,15 | 0,25 | 2.000 | $0{,}25 \times 2000 - 100 = +400$ | İkna edilebilir |
| C | 0,05 | 0,05 | 0 | 3.000 | $-100$ | Zaten kalacak |
| D | 0,30 | 0,45 | −0,15 | 1.500 | $-0{,}15 \times 1500 - 100 = -325$ | Uyuyan köpek |

Churn olasılığına göre sıralama A, B, D, C'dir. Bütçe iki müşteriye yetiyorsa A ve B'ye ulaşılır: toplam $-60 + 400 = 340$ TL. Ama en riskli müşteri A'ya ulaşmak zarar ettirir; o zaten kararını vermiştir. Uplift'e göre sıralamada en üstte B vardır ve sadece B'ye ulaşmak 400 TL kazandırır. D ise bir **uyuyan köpek**tir: kendisine ulaşılması ona aboneliğini hatırlatır ve ayrılma olasılığını artırır.

Bu dört tür müşteri uplift literatüründe standarttır: **ikna edilebilirler** (persuadables, kampanyayla kalanlar), **zaten kalacaklar** (sure things), **kayıp davalar** (lost causes) ve **uyuyan köpekler** (sleeping dogs). Kampanya bütçesi sadece birincilere harcanmalıdır, ama churn olasılığı bu dört türü birbirinden ayıramaz.

**Uplift nasıl tahmin edilir?** Uplift tek bir müşteride doğrudan gözlenemez: aynı müşteriye hem ulaşıp hem ulaşmamak mümkün değildir. Bu yüzden önce **rastgele bir deney** gerekir: müşterilerin rastgele bir kısmına kampanya yapılır, diğerlerine yapılmaz ([A/B testi](#ab-testi)). Sonra iki grubun verisinden, her müşteri için iki olasılığın farkını tahmin eden bir [uplift modeli](#uplift) kurulur (iki ayrı model kuran "T-learner", sınıfı dönüştürme gibi yöntemler). Deney yapılamıyorsa en azından churn skorunu, geçmiş kampanyalardan öğrenilen tepki bilgisiyle ve CLV ile birleştirmek, saf churn olasılığına göre sıralamaktan daha iyidir.

**Kısaca:** en riskli müşteri, ulaşılması en kârlı müşteri değildir; kampanya, sonucu değiştirebileceği "ikna edilebilir" müşterilere yönelmeli ve bunu bulmak için rastgele deneylerle eğitilen uplift modelleri gerekir.

## Simülasyon: churn kuralı ile uplift kuralını karşılaştır

<!-- sim -->

**Grafikler nasıl okunur?** *Net kazanç eğrisi görünümünde* yatay eksen, sıralamanın en üstünden başlayarak ulaşılan müşteri payıdır; dikey eksen bu müşterilere ulaşmanın toplam beklenen net kazancıdır (bin TL). Mavi çizgi uplift × CLV tahminine göre, turuncu çizgi churn olasılığına göre sıralamayı, gri kesikli çizgi rastgele seçimi gösterir. Eğrinin yükseldiği yerde eklenen müşteriler kâr, düştüğü yerde zarar getirir; noktalar her eğrinin tepesini, gri dikey kesikli çizgi seçilen bütçeyi işaretler. Varsayılan ayarlarda %20'lik bütçede uplift kuralı yaklaşık 155 bin TL, churn kuralı 110 bin TL, rastgele seçim 8 bin TL kazandırıyor.

*Müşteri haritası görünümünde* her nokta bir müşteridir: yatay eksen kampanyasız ayrılma olasılığı ($p_0$), dikey eksen kampanyanın bu olasılığı kaç puan düşürdüğü (uplift). Yeşil noktalar ikna edilebilir, açık gri zaten kalacak, koyu gri kayıp dava, kırmızı uyuyan köpek müşterilerdir. Siyah çerçeveli noktalar, seçilen kurala göre ulaşılanlardır. Kuralı "churn olasılığı" yapınca seçimin sağ tarafa, "uplift × CLV" yapınca grafiğin üst kısmına yığıldığını gör. Uyuyan köpek payını %30'a çıkarınca churn kuralının kazancının hızla düştüğüne dikkat et.

## Sık görülen sorunlar ve nasıl çözülür?

**Model iyi ama kampanya işe yaramıyor.** Yüksek AUC, en riskli müşterilerin bulunduğunu gösterir, ama bu müşteriler kampanyadan etkilenmeyebilir. *Çözüm:* her kampanyada rastgele bir kontrol grubu ayırmak, etkiyi kontrol grubuna göre ölçmek ve zamanla uplift modeline geçmek.

**Veri kayması.** Bir fiyat artışı, yeni bir rakip veya mevsim, ayrılma nedenlerini değiştirir; geçen yılın verisiyle kurulan model bu yıl zayıflar. *Çözüm:* modeli düzenli olarak yeniden eğitmek, özellik dağılımlarını ve aylık lift'i [izlemek](#izleme), büyük değişikliklerden sonra modeli yeni dönem verisiyle test etmek.

**Etiket tanımı yanlış.** Gönüllü ve gönülsüz churn karıştırılırsa model, ödeme sorunu yaşayan müşterileri de "teklif verilecekler" listesine koyar. *Çözüm:* etiketleri ayırmak, gerekirse iki ayrı model kurmak.

**Kampanya etiketleri kirletiyor.** Geçmişte kampanya yapılmış ve kalmış müşteriler, eğitim verisinde "ayrılmadı" olarak görünür; model bu yüzden kampanyanın işe yaradığı profili "düşük riskli" öğrenebilir. *Çözüm:* kampanya alan müşterileri işaretlemek, eğitimi tercihen kampanyasız kontrol gruplarının verisiyle yapmak.

**Açıklanabilirlik.** Saha ekipleri "neden bu müşteri listede?" diye sorar. *Çözüm:* [SHAP](#shap-lime) gibi yöntemlerle her müşteri için en etkili nedenleri göstermek; ama nedenlerin nedensel olmadığını, sadece modelin bakış açısı olduğunu açıkça söylemek.

**Kısaca:** churn projelerinde başarı modelin AUC'sinde değil kampanyanın ölçülen etkisindedir; kontrol grupları, düzenli yeniden eğitim, doğru etiket tanımı ve kampanya geçmişinin dikkate alınması bu sorunları çözer.

## Python ile

Aşağıdaki kod 8.000 müşterili sentetik bir mobil hat aboneliği verisi üretiyor. Her ay için kullanım, şikâyet, fiyat artışı ve kıdem bilgileri ile o ayki ayrılma durumu var. Kod, kesim tarihine göre özellikleri hesaplıyor, sonraki ayın churn'ünü etiket yapıyor, iki kesim tarihiyle eğitip daha sonraki bir kesim tarihinde test ediyor; ardından sınıf ağırlıklandırmanın olasılıklara etkisini ve sızıntılı bir özelliğin yarattığı sahte başarıyı gösteriyor.

```python
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score, average_precision_score

# 1) Sentetik aylık panel: 8.000 abone, 10 ay
rng = np.random.default_rng(11)
rows = []
for i in range(8000):
    eng = rng.normal(0, 1)                         # gizli etkileşim düzeyi
    tenure0 = rng.integers(1, 48)                  # başlangıçtaki kıdem (ay)
    price_up = rng.random() < 0.25                 # 5. ayda fiyat artışı
    for m in range(10):
        eng += rng.normal(-0.05, 0.35)             # etkileşim zamanla kayıyor
        usage = max(0.0, 20 + 6 * eng + rng.normal(0, 3))          # bu ay kullanılan GB
        complaints = rng.poisson(0.15 + 0.25 * max(0, -eng))
        z = -3.6 - 0.9 * eng + 0.6 * complaints + (0.8 if price_up and m >= 5 else 0) - 0.015 * (tenure0 + m)
        churn = rng.random() < 1 / (1 + np.exp(-z))
        cancel_page = rng.random() < (0.7 if churn else 0.03)    # bu ay iptal sayfasını ziyaret
        rows.append((i, m, usage, complaints, int(price_up and m >= 5), tenure0 + m, cancel_page, churn))
        if churn:
            break
panel = pd.DataFrame(rows, columns=["cust", "month", "usage", "complaints", "price_up", "tenure", "cancel_page", "churn"])

# 2) Kesim tarihi itibarıyla özellikler: t ve öncesi; etiket: t+1 ayında churn
def snapshot(panel, t):
    hist = panel[panel.month <= t]
    alive = hist.groupby("cust").churn.max() == 0                       # kesim tarihinde hâlâ müşteri
    h = hist[hist.cust.isin(alive[alive].index)]
    last3 = h[h.month > t - 3].groupby("cust")
    prev3 = h[(h.month <= t - 3) & (h.month > t - 6)].groupby("cust")
    X = pd.DataFrame({"usage_3m": last3.usage.mean(),
                      "usage_trend": last3.usage.mean() - prev3.usage.mean(),
                      "complaints_3m": last3.complaints.sum(),
                      "price_up": last3.price_up.max(),
                      "tenure": h.groupby("cust").tenure.max()}).fillna(0)
    nxt = panel[panel.month == t + 1].set_index("cust")
    y = nxt.churn.reindex(X.index).fillna(False).astype(int)             # sonraki ay ayrıldı mı?
    leak = nxt.cancel_page.reindex(X.index).fillna(False).astype(int)    # etiket ayında oluşuyor!
    return X, y, leak

train = [snapshot(panel, t) for t in (5, 6)]
Xtr = pd.concat([a for a, _, _ in train]); ytr = pd.concat([b for _, b, _ in train])
Xte, yte, leak_te = snapshot(panel, 8)                                  # daha sonraki kesim = zaman dışı test
print("train rows:", len(Xtr), "churn rate:", round(ytr.mean(), 3), "| test rows:", len(Xte), "churn rate:", round(yte.mean(), 3))

# 3) Modeller: lojistik regresyon ve gradient boosting
models = {"logistic": LogisticRegression(max_iter=1000),
          "logistic balanced": LogisticRegression(max_iter=1000, class_weight="balanced"),
          "gradient boosting": HistGradientBoostingClassifier(max_depth=3, learning_rate=0.05, max_iter=300, random_state=0)}
for name, mdl in models.items():
    p = mdl.fit(Xtr, ytr).predict_proba(Xte)[:, 1]
    top = pd.Series(p, index=Xte.index).nlargest(len(p) // 10).index
    print(f"{name:18s} ROC-AUC {roc_auc_score(yte, p):.3f}  PR-AUC {average_precision_score(yte, p):.3f}  "
          f"top-10% lift {yte[top].mean() / yte.mean():.2f}  mean predicted {p.mean():.3f} vs actual {yte.mean():.3f}")

# 4) Sızıntı gösterimi: etiket ayında ölçülen bir özellik harika görünür
_, _, leak_tr = zip(*train)
Xtr_leak = Xtr.assign(cancel_page=pd.concat(leak_tr).values)
p_leak = LogisticRegression(max_iter=1000).fit(Xtr_leak, ytr).predict_proba(Xte.assign(cancel_page=leak_te.values))[:, 1]
print("with leaky feature: ROC-AUC", round(roc_auc_score(yte, p_leak), 3), " PR-AUC", round(average_precision_score(yte, p_leak), 3))

# 5) Dengeli modelin olasılıklarını düzeltmek: ağırlıkların etkisini odds üzerinden geri al
p_bal = models["logistic balanced"].predict_proba(Xte)[:, 1]
odds = p_bal / (1 - p_bal) * ytr.mean() / (1 - ytr.mean())
p_fix = odds / (1 + odds)
print("balanced after correction: mean predicted", round(p_fix.mean(), 3), " ROC-AUC", round(roc_auc_score(yte, p_fix), 3))
print("accuracy of 'nobody churns':", round(1 - yte.mean(), 3))
```

Eğitimde iki kesim tarihinden 12.023 örnek var ve churn oranı %5,0; testte 5.286 örnek ve oran %4,8. Lojistik regresyon ROC-AUC 0,780, PR-AUC 0,168 ve ilk %10'da 3,81 lift veriyor; ortalama tahmini (0,048) gerçek oranla aynı. Gradient boosting burada daha iyi değil (ROC-AUC 0,781, PR-AUC 0,158, lift 3,69); veri doğrusal bir ilişkiyle üretildiği için bu beklenen bir sonuç ve her zaman basit bir modelle karşılaştırma yapmanın önemini gösteriyor. Dengeli ağırlıklı lojistik aynı sıralamayı veriyor ama ortalama tahmini 0,380; odds düzeltmesinden sonra 0,05'e iniyor. "Kimse ayrılmayacak" diyen tahmin %95,2 doğruluk veriyor. Etiket ayında oluşan iptal sayfası ziyaretini özellik olarak eklemek ise ROC-AUC'yi 0,928'e, PR-AUC'yi 0,628'e çıkarıyor; bu, kampanya zamanında kullanılamayacak bir bilginin yarattığı sahte başarıdır.

## Kendini sına

<details><summary>1. Bir abonelik şirketinde churn'ün yarısı başarısız kart ödemelerinden geliyor. Tek bir churn modeli kurup en riskli müşterilere indirim teklif etmek neden hatalı olur?</summary>

Gönülsüz churn (ödeme hatası) indirimle çözülmez; ödeme hatırlatması, kart güncelleme ve otomatik yeniden deneme gerekir. İki tür churn ayrı etiketlenmeli, gerekirse ayrı modellerle ve ayrı aksiyonlarla ele alınmalıdır.
</details>

<details><summary>2. Kesim tarihi 31 Mart, etiket penceresi Nisan. "Nisan ayındaki çağrı merkezi arama sayısı" özelliği neden kullanılamaz?</summary>

Bu bilgi kesim tarihinden sonra, etiket penceresinde oluşuyor. Kampanya 31 Mart verisiyle hazırlanacağı için o anda elde olmayacak; üstelik ayrılmaya karar veren müşteriler iptal için aradığından etiketle doğrudan ilişkili. Bu bir sızıntıdır ve testte sahte bir başarı yaratır.
</details>

<details><summary>3. Churn oranı %3 olan bir veride modelin doğruluğu %97. Bu iyi bir model mi?</summary>

Bilinmez. "Kimse ayrılmayacak" diyen bir model de %97 doğruluk alır. PR-AUC, ilk dilimlerdeki lift ve kalibrasyona bakmak gerekir.
</details>

<details><summary>4. class_weight="balanced" ile eğitilmiş bir modelin ortalama tahmini 0,40, gerçek churn oranı 0,04. Bu olasılıkları beklenen kazanç hesabında kullanabilir miyiz?</summary>

Hayır, olasılıklar abartılmıştır. Sıralama için kullanılabilir, ama kazanç hesabı için odds'u eğitim verisindeki churn oranıyla, yani $\pi/(1-\pi)$ ile çarparak düzeltmek veya ayrı bir doğrulama kümesiyle kalibrasyon yapmak gerekir.
</details>

<details><summary>5. Maliyet 50 TL. Müşteri X için p₀ = 0,9, p₁ = 0,88, CLV = 1.000 TL; müşteri Y için p₀ = 0,3, p₁ = 0,2, CLV = 1.000 TL. Hangisine ulaşmak daha kârlıdır?</summary>

X: $0{,}02 \times 1000 - 50 = -30$ TL. Y: $0{,}10 \times 1000 - 50 = +50$ TL. Y'ye ulaşmak daha kârlıdır, X daha riskli olsa bile. X bir "kayıp dava"dır.
</details>

<details><summary>6. Bir kampanyadan sonra "teklif alanların %90'ı kaldı" raporu geliyor. Bu, kampanyanın başarılı olduğunu gösterir mi?</summary>

Hayır. Teklif almasalar da büyük kısmı kalacak olabilirdi. Kampanyanın etkisi, rastgele ayrılmış ve teklif almayan bir kontrol grubundaki kalma oranıyla karşılaştırılarak ölçülür; fark, kampanyanın gerçek etkisidir.
</details>

## Bu konu neden var?

Kredi başvurusu reddedilen birine "gelirinizin SHAP değeri −2,1, kart kullanımınızınki −1,4" demek teknik olarak doğru bir açıklamadır, ama kişinin asıl sorusuna cevap vermez. Kişi şunu bilmek ister: **"Neyi değiştirseydim onay alırdım?"** **Counterfactual açıklama** (karşı-olgusal açıklama) tam olarak bu soruyu cevaplar: "Aylık geliriniz 18 bin yerine 30,5 bin TL olsaydı başvurunuz onaylanırdı."

Kelime, "olgulara aykırı" anlamına gelir: gerçekte olmamış ama olabilecek bir durumu tarif eder. Günlük hayatta sürekli böyle düşünürüz: "Beş dakika erken çıksaydım treni kaçırmazdım." Bu cümle, sonucu değiştiren en küçük farkı söyler. [Yorumlanabilirlik](#yorumlanabilirlik) sayfasında gördüğümüz gibi insanlar açıklamaları **karşıtlıklı** düşünür, yani "neden bu oldu da şu olmadı?" diye sorar; counterfactual açıklamalar bu yüzden sezgisel olarak en anlaşılır açıklama türlerinden biridir. Üstelik kişiye bir yol haritası da sunar: neyi değiştirebileceğini ve ne kadar değiştirmesi gerektiğini.

> **Gerçek hayatta:** bir iş başvurusu tarama sistemi bir adayı eler. Aday için yararlı açıklama "deneyim yılınızın modeldeki ağırlığı düşüktü" değil, "en az 2 yıl daha ilgili deneyiminiz ya da şu sertifika olsaydı bir sonraki aşamaya geçerdiniz" cümlesidir. Aynı açıklama, şirkete de modelin bir sertifikaya aşırı önem verip vermediğini sorgulama fırsatı verir.

**Kısaca:** counterfactual açıklama, bir kararı değiştirmek için girdide yapılması gereken en küçük değişikliği söyler: "X şöyle olsaydı karar şu olurdu."

## Örnek: kredi modeli

Bir bankanın kredi modeli iki özelliğe bakıyor: aylık gelir $g$ (bin TL) ve kredi kartı limitinin kullanım oranı $u$ (0 ile 1 arası). Model bir lojistik regresyon:

$$z = -4 + 0{,}2\,g - 3\,u, \qquad P(\text{onay}) = \frac{1}{1 + e^{-z}}$$

**Terimler:**
- $z$: modelin skoru (log-odds). Pozitifse onay olasılığı %50'nin üstündedir.
- $0{,}2$: gelirin katsayısı; her bin TL ek gelir skoru 0,2 artırır.
- $-3$: kullanım oranının katsayısı; kullanım oranı 10 puan (0,1) artınca skor 0,3 düşer.
- $P(\text{onay})$: onay olasılığı; banka $P \ge 0{,}5$, yani $z \ge 0$ olduğunda onaylıyor.

Başvuran Ayşe'nin geliri 18 bin TL, kart kullanımı %70. Skoru $-4 + 3{,}6 - 2{,}1 = -2{,}5$, onay olasılığı yaklaşık %7,6; başvuru reddediliyor. Onay için skorun 2,5 artması gerekiyor. Ayşe'ye hangi counterfactual'ı önerebiliriz?

**Yalnızca gelir değişirse:** $0{,}2\,\Delta g = 2{,}5$, yani $\Delta g = 12{,}5$. "Geliriniz 30,5 bin TL olsaydı onaylanırdınız."

**Yalnızca kullanım oranı değişirse:** $-3\,\Delta u = 2{,}5$, yani $\Delta u = -0{,}83$. Kullanım oranının %70'ten eksi %13'e inmesi gerekir; bu imkânsızdır, çünkü oran sıfırın altına inemez. Bu bilgi de değerlidir: "Kartınızı tamamen kapatsanız bile bu gelirle onay alamazsınız." Dürüst bir açıklama sistemi, imkânsız ya da yetersiz değişiklikleri önermemelidir.

**İkisi birden değişirse:** sonsuz sayıda seçenek var; örneğin gelir 25 bin TL'ye çıkar ve kullanım %33'e inerse skor $-4 + 5 - 1 = 0$ olur. Hangisini önereceğiz? Bunun için "en küçük değişiklik" kavramını tanımlamamız gerekir.

## "En yakın" ne demek? Uzaklık ve ölçekleme

Counterfactual arayışı bir optimizasyon problemidir: kararı değiştiren noktalar arasından orijinal noktaya **en yakın** olanı ararız. Ama gelir bin TL ile, kullanım oranı 0 ile 1 arasında ölçülür; bir bin TL ile bir puan kullanım oranını doğrudan toplayamayız. Bu yüzden her özelliği, verideki tipik değişkenliğine bölerek ölçekleriz. Aykırı değerlerden az etkilendiği için genellikle **MAD** (median absolute deviation, medyandan mutlak sapmaların medyanı) kullanılır.

$$d_1(x, x') = \sum_j \frac{|x_j - x'_j|}{\text{MAD}_j} \qquad d_2(x, x') = \sqrt{\sum_j \left(\frac{x_j - x'_j}{\text{MAD}_j}\right)^2}$$

**Terimler:**
- $x$: orijinal başvuru; $x'$: aday counterfactual.
- $\text{MAD}_j$: $j$. özelliğin verideki tipik sapması. Örneğimizde gelir için 6 bin TL, kullanım oranı için 0,2 (20 puan) alalım.
- $d_1$: L1 (Manhattan) uzaklığı; ölçekli değişikliklerin mutlak değerlerinin toplamı.
- $d_2$: L2 (Öklid) uzaklığı; ölçekli değişikliklerin kareler toplamının karekökü.

İki uzaklık farklı counterfactual'lar seçer ve bu fark önemlidir. Önce şunu soralım: ölçekli bir birimlik değişiklik skoru ne kadar artırır? Gelirde bir MAD (6 bin TL) skoru $0{,}2 \times 6 = 1{,}2$ artırır; kullanım oranında bir MAD (20 puan düşüş) skoru $3 \times 0{,}2 = 0{,}6$ artırır. Gelir, "uzaklık başına" iki kat daha verimlidir.

**L1 ile:** L1 uzaklığı, değişikliği en verimli tek özellikte toplamayı tercih eder. En yakın counterfactual yalnızca geliri 12,5 bin TL artırmaktır; uzaklık $12{,}5 / 6 = 2{,}08$'dir. Kullanım oranını da biraz değiştirmek uzaklığı yalnızca artırır. Bu yüzden L1, **seyrek** (az sayıda özelliği değiştiren) ve kısa açıklamalar üretir.

**L2 ile:** L2 uzaklığı değişikliği özelliklere yayar. Ölçekli uzayda onay sınırına dik olarak en kısa yoldan gidilir: skor değişimi $1{,}2\,a - 0{,}6\,b$ biçimindedir (burada $a$ ve $b$, gelir ve kullanım oranındaki ölçekli değişikliklerdir), en kısa yol bu iki katsayının oranında ilerler. Sonuç: gelir 10 bin TL artar, kullanım oranı yaklaşık 17 puan düşer ve uzaklık $2{,}5 / \sqrt{1{,}2^2 + 0{,}6^2} = 1{,}86$ olur. Toplam değişiklik daha küçüktür ama Ayşe'nin iki şeyi birden değiştirmesi gerekir.

Hangisinin daha iyi olduğu duruma bağlıdır. "Şu tek şeyi değiştir" demek genellikle daha anlaşılır ve uygulanabilirdir; bu yüzden pratikte L1 ya da L1 ile seyreklik cezası daha sık tercih edilir.

**Kısaca:** counterfactual, kararı değiştiren en yakın noktadır; özellikler MAD ile ölçeklenir, L1 uzaklığı az özellikli seyrek açıklamalar, L2 uzaklığı ise değişikliği özelliklere yayan açıklamalar verir.

## Genel tarif: Wachter yöntemi

Doğrusal bir modelde en yakın noktayı elle bulabildik. Karmaşık bir modelde ise bir optimizasyon problemi çözmek gerekir. Wachter ve arkadaşlarının 2017'de önerdiği ilk genel yöntem şu kaybı en küçük yapan $x'$ noktasını arar:

$$L(x, x', y', \lambda) = \lambda\,\big(\hat f(x') - y'\big)^2 + d(x, x')$$

**Terimler:**
- $\hat f(x')$: modelin aday nokta için tahmini (örneğin onay olasılığı).
- $y'$: ulaşmak istediğimiz sonuç; örneğin %50'nin biraz üstü.
- $\big(\hat f(x') - y'\big)^2$: adayın hedefe ne kadar uzak olduğu; model istediğimiz kararı vermiyorsa büyüktür.
- $d(x, x')$: adayın orijinal noktaya uzaklığı (yukarıdaki ölçekli L1 gibi).
- $\lambda$ (lambda): iki isteği dengeleyen ağırlık. Büyükse "hedefe mutlaka ulaş", küçükse "orijinalden fazla uzaklaşma" ağır basar. Pratikte $\lambda$, hedefe ulaşılana kadar adım adım artırılır.

Bu kayıp, gradyan iniş ya da gradyan gerektirmeyen arama yöntemleriyle küçültülür. Model her türden olabilir; yalnızca tahmin yapabilmesi yeterlidir, bu yüzden yöntem modelden bağımsızdır.

**Kısaca:** genel durumda counterfactual, "hedef karara ulaş" ve "orijinal noktadan az uzaklaş" isteklerini $\lambda$ ile dengeleyen bir kaybın optimizasyonuyla bulunur.

## İyi bir counterfactual'ın özellikleri

Matematiksel olarak en yakın nokta, her zaman en iyi açıklama değildir. İyi bir counterfactual'ın taşıması gereken özellikler şunlardır.

**Geçerlilik (validity):** önerilen değişiklik gerçekten kararı değiştirmelidir. Bu, model üzerinde kolayca kontrol edilir.

**Yakınlık (proximity):** değişiklik mümkün olduğunca küçük olmalıdır; yukarıdaki uzaklık ölçüleri bunu sağlar.

**Seyreklik (sparsity):** mümkün olduğunca az özellik değişmelidir. Yedi özelliği birden değiştirmeyi öneren bir açıklama, teknik olarak en yakın olsa bile pratikte işe yaramaz.

**Uygulanabilirlik (actionability):** kişinin değiştiremeyeceği özellikler sabit tutulmalıdır. "Yaşınız 10 yıl daha fazla olsaydı" ya da "doğum yeriniz farklı olsaydı" diyen bir açıklama hem işe yaramaz hem de hakaret gibi algılanabilir. Bazı özellikler yalnızca tek yönde değişebilir: eğitim düzeyi artabilir ama azalamaz.

**Gerçekçilik (plausibility):** önerilen nokta, gerçek dünyada var olabilecek bir kişiyi tarif etmelidir. Modelimizin sınırı doğrusal olduğu için %90 kullanım oranına sahip birine "gelirinizi 32 bin TL'ye çıkarın" demek matematiksel olarak geçerlidir; ama verideki onaylanmış başvuruların hiçbirinde kullanım oranı bu kadar yüksek değildir. Model bu bölgede hiç veri görmemiştir ve tahmini güvenilmez olabilir. Gerçekçilik şartı, counterfactual'ı benzer gerçek örneklerin bulunduğu bir bölgeye çeker.

**Çeşitlilik (diversity):** tek bir counterfactual yerine birkaç farklı seçenek sunmak kişiye seçim şansı verir: "ya gelirinizi şu kadar artırın, ya da kart kullanımınızı şu kadar azaltıp gelirinizi biraz artırın". DiCE gibi yöntemler, birbirinden olabildiğince farklı birden fazla counterfactual üretmeyi hedefler.

**Kısaca:** iyi bir counterfactual geçerli, yakın, seyrek, uygulanabilir, gerçekçi olmalı ve mümkünse birkaç farklı seçenek sunmalıdır.

## Simülasyon: oku sürükle

<!-- sim -->

**Grafik nasıl okunur?** Yatay eksen aylık gelir (bin TL), dikey eksen kart limitinin kullanım oranıdır. Küçük noktalar geçmiş başvurulardır: yeşiller onaylanmış, kırmızılar reddedilmiş. Kesikli çizgi modelin onay sınırıdır (onay olasılığı %50); sağ alttaki açık yeşil bölgede kalan her nokta onaylanır. Büyük daire seçtiğin başvurandır; reddedildiyse kırmızı, onaylandıysa yeşil görünür. Mavi ok, simülasyonun bulduğu counterfactual'a, yani onay bölgesindeki en yakın noktaya gider. Alttaki kutular şu anki onay olasılığını, gereken değişikliği ve ölçekli uzaklığı gösterir.

Varsayılan ayarlar yukarıdaki Ayşe örneğidir. L1 uzaklığında okun tamamen yatay olduğunu, yani yalnızca gelirin değiştiğini gör; ardından L2'ye geç ve okun sınıra dik, çapraz bir yol izlediğini izle. "Yalnızca kullanım oranı" seçeneğinde uygun bir counterfactual bulunamadığını gör. Sonra kullanım oranını %90'a çıkar ve gerçekçilik şartını aç: ok, yakınında onaylanmış gerçek başvurular bulunan bir noktaya yönelir ve bunun için hem geliri hem kullanım oranını değiştirmeyi önerir.

## Sınırlar ve tuzaklar

**Rashomon etkisi.** Genellikle aynı kararı değiştiren birçok farklı counterfactual vardır ve hepsi eşit derecede "doğru"dur. Hangisinin gösterileceği, uzaklık ölçüsü ve kısıtlar gibi tasarım tercihlerine bağlıdır. Bu yüzden tek bir counterfactual'ı "kararın nedeni" olarak sunmak yanıltıcı olabilir.

**Model mi, dünya mı?** Counterfactual, **modelin** kararını değiştiren değişikliği söyler. Gerçek dünyada gelir artışı genellikle kart kullanım oranını da etkiler; özellikler birbirinden bağımsız değiştirilemez. Nedensel ilişkileri hesaba katan counterfactual yöntemleri de vardır, ama bunlar bir nedensel modele, yani [nedensellik](#nedensellik) bilgisine ihtiyaç duyar.

**Modeli kandırmak.** Bir kişi, açıklamayı öğrendikten sonra yalnızca modeli geçecek kadar, gerçek kredi riskini değiştirmeden bir özelliği değiştirebilir (örneğin kartını kısa süreliğine kapatabilir). Bu yüzden önerilen değişikliklerin gerçek bir iyileşmeye karşılık gelmesi, yani "sistemi oynamak" yerine gerçekten daha iyi bir başvuru sahibi olmayı teşvik etmesi önemlidir.

**Gizlilik.** Counterfactual'lar modelin karar sınırı hakkında bilgi verir; çok sayıda counterfactual toplayan biri modeli kısmen yeniden kurabilir.

**Kısaca:** counterfactual'lar modelin kararını açıklar, dünyanın nedenselliğini değil; birden fazla geçerli counterfactual olabilir ve öneriler gerçek bir iyileşmeye karşılık gelecek şekilde tasarlanmalıdır.

## Python ile

Aşağıdaki kod, Ayşe örneğindeki lojistik modeli kurar ve counterfactual'ı bir ızgara aramasıyla bulur: onay bölgesindeki bütün noktaları dener ve seçilen uzaklığa göre en yakın olanı döndürür. Değiştirilemeyen özellikler ve gerçekçi olmayan değerler (sıfırın altındaki kullanım oranı gibi) aramanın dışında tutulur.

```python
import numpy as np
import pandas as pd

def onay_olasiligi(gelir, kullanim):
    z = -4 + 0.2 * gelir - 3 * kullanim
    return 1 / (1 + np.exp(-z))

MAD = {"gelir": 6.0, "kullanim": 0.2}

def counterfactual(gelir, kullanim, uzaklik="l1", degisebilir=("gelir", "kullanim")):
    G = np.arange(5, 60.01, 0.25) if "gelir" in degisebilir else np.array([gelir])
    U = np.arange(0, 1.0001, 0.005) if "kullanim" in degisebilir else np.array([kullanim])
    gg, uu = np.meshgrid(G, U)
    onay = onay_olasiligi(gg, uu) >= 0.5
    a, b = np.abs(gg - gelir) / MAD["gelir"], np.abs(uu - kullanim) / MAD["kullanim"]
    d = a + b if uzaklik == "l1" else np.sqrt(a ** 2 + b ** 2)
    d[~onay] = np.inf                                   # yalnızca onaylanan noktalar
    if np.isinf(d.min()):
        return None
    k = np.unravel_index(d.argmin(), d.shape)
    return {"gelir": round(float(gg[k]), 2), "kullanim": round(float(uu[k]), 3), "uzaklik": round(float(d[k]), 2)}

print("Ayşe'nin onay olasılığı:", round(onay_olasiligi(18, 0.70), 3))
print("L1:", counterfactual(18, 0.70, "l1"))
print("L2:", counterfactual(18, 0.70, "l2"))
print("Yalnızca kullanım:", counterfactual(18, 0.70, degisebilir=("kullanim",)))
```

Çıktıda Ayşe'nin onay olasılığı 0,076'dır. L1 counterfactual'ı geliri 30,5 bin TL'ye çıkarır ve kullanım oranına dokunmaz (uzaklık 2,08). L2 counterfactual'ı geliri 28,25 bin TL'ye çıkarır ve kullanım oranını %55'e indirir (uzaklık 1,87). Elle bulduğumuz kesin çözüm 28 bin TL ve %53'tü; aradaki küçük fark ızgaranın adım büyüklüğünden gelir. Yalnızca kullanım oranı değiştirilebildiğinde fonksiyon `None` döndürür, çünkü kullanım sıfıra inse bile skor eşiğe ulaşmaz. Gerçek projelerde bu ızgara aramasının yerini, çok özellikli modellerde çalışan DiCE gibi kütüphaneler alır; ama mantık aynıdır.

## Kendini sına

<details><summary>1. Ayşe'nin geliri 18 yerine 22 bin TL olsaydı, yalnızca gelir değiştirilerek bulunan counterfactual ne olurdu?</summary>

Skor $-4 + 4{,}4 - 2{,}1 = -1{,}7$ olur. Onay için skorun 1,7 artması gerekir: $0{,}2\,\Delta g = 1{,}7$, yani $\Delta g = 8{,}5$. Counterfactual: "Geliriniz 30,5 bin TL olsaydı onaylanırdınız." Gelir değiştiği için gereken artış değişti, ama hedef gelir (kullanım %70 iken) yine 30,5 bin TL'dir.
</details>

<details><summary>2. Neden gelir ve kullanım oranındaki değişiklikler doğrudan toplanmaz da MAD'e bölünerek toplanır?</summary>

İki özellik farklı birimlerde ölçülür: biri bin TL, diğeri 0 ile 1 arası bir oran. Doğrudan toplamak, birimi büyük sayılarla ifade edilen özelliği cezalandırır. MAD'e bölmek, her değişikliği "o özellikte tipik bir sapmanın kaç katı" olarak ifade eder ve iki özelliği karşılaştırılabilir kılar.
</details>

<details><summary>3. Bir counterfactual "yaşınız 45 olsaydı onaylanırdınız" diyor. Bu açıklamada ne sorun var?</summary>

Yaş değiştirilemeyen bir özelliktir, bu yüzden öneri uygulanabilir değildir. Ayrıca kararın yaşa bu kadar bağlı olması bir adalet sorunu da işaret edebilir. Counterfactual araması değiştirilemeyen özellikleri sabit tutmalıdır; böyle bir açıklama çıkıyorsa model de incelenmelidir.
</details>

<details><summary>4. L1 ve L2 uzaklıklarından hangisi daha seyrek açıklamalar verir ve neden?</summary>

L1. L1, ölçekli değişikliklerin mutlak değerlerini toplar ve sabit bir skor artışına en az toplam değişiklikle ulaşmak için değişikliği, birim uzaklık başına skoru en çok artıran tek özellikte toplar. L2 ise kareleri topladığı için değişikliği birden fazla özelliğe yaymayı daha ucuz bulur.
</details>

<details><summary>5. Matematiksel olarak geçerli bir counterfactual neden "gerçekçi olmayabilir"?</summary>

Önerilen nokta, verideki hiçbir gerçek kişiye benzemeyebilir; örneğin çok yüksek kart kullanımı olan ama onaylanmış hiçbir başvuru yoktur. Model bu bölgede eğitim verisi görmediği için oradaki tahmini güvenilmezdir ve önerilen değişiklik gerçek hayatta aynı sonucu vermeyebilir.
</details>

<details><summary>6. Bir müşteri, counterfactual'a uyup kartını iki haftalığına kapatarak kredi onayı aldı. Bu neden bir sorun olabilir?</summary>

Müşteri, gerçek kredi riskini değiştirmeden yalnızca modelin baktığı değeri değiştirmiştir. Model bu değişikliği risk azalması olarak yorumlar ama risk aslında aynıdır. Counterfactual'lar ve modeller, kısa vadeli manipülasyonla değil gerçek iyileşmeyle değişen özelliklere dayanacak şekilde tasarlanmalıdır.
</details>

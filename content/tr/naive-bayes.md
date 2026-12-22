## Bu konu neden var?

E-posta kutuna bir mesaj geldi: "Tebrikler, bedava tatil kazandınız, hemen tıklayın". Bunun spam olduğunu anlaman bir saniye sürer. Peki nasıl? Muhtemelen her kelimeyi ayrı ayrı tartıyorsun: "bedava" şüpheli, "kazandınız" daha da şüpheli, "tıklayın" iyice şüpheli. Bu küçük işaretleri bir araya getirip "büyük ihtimalle spam" diyorsun. Naive Bayes tam olarak bunu yapan, olasılık teorisine dayanan bir sınıflandırma yöntemidir.

Naive Bayes'in üç güçlü yanı onu bugün hâlâ önemli kılar. Çok hızlıdır: eğitmek, birkaç sayıyı saymaktan ibarettir. Çok az veriyle bile makul sonuç verir. Ve özellikle metin sınıflandırmada (spam filtresi, yorum duygu analizi, destek taleplerini konularına göre ayırma) şaşırtıcı derecede iyi çalışır. Bu yüzden bir sınıflandırma problemine başlarken ilk denenen "kıyas modeli" (baseline) olarak sık kullanılır.

> **Gerçek hayatta:** bir banka, müşteri hizmetlerine gelen günde 20.000 mesajı "kart işlemi", "kredi", "şikayet", "adres değişikliği" gibi konulara ayırıp doğru ekibe yönlendirmek istiyor. Elinde etiketlenmiş birkaç bin eski mesaj var. Multinomial Naive Bayes birkaç saniyede eğitiliyor ve mesajların büyük kısmını doğru ekibe gönderiyor. Daha karmaşık bir modele geçip geçmeme kararı, bu hızlı kıyas modelinin başarısına bakılarak veriliyor.

**Kısaca:** Naive Bayes, her özelliğin sınıf hakkında verdiği küçük ipuçlarını olasılık kurallarıyla birleştiren hızlı ve basit bir sınıflandırıcıdır.

## Önce Bayes teoremi: inancı kanıtla güncellemek

Naive Bayes, adını [Bayes teoreminden](#olasilik-bayes) alır. Bu teorem, elimizdeki bir inancı yeni bir kanıt geldiğinde nasıl güncelleyeceğimizi söyler. Spam örneğiyle düşünelim. Mesajı açmadan önce bile bir tahminimiz var: gelen mesajların yaklaşık %40'ı spam. Buna **önsel olasılık** (prior) denir. Sonra mesajda "bedava" kelimesini görüyoruz. Bu kelime spam mesajlarda normal mesajlara göre çok daha sık geçiyorsa, inancımız spam yönünde güncellenir. Güncellenmiş inanca **sonsal olasılık** (posterior) denir.

$$P(\text{sınıf} \mid \text{veri}) = \frac{P(\text{veri} \mid \text{sınıf}) \cdot P(\text{sınıf})}{P(\text{veri})}$$

**Terimler:**
- $P(\text{sınıf})$: önsel olasılık. Veriye bakmadan önce bu sınıfın ne kadar yaygın olduğu (gelen mesajların %40'ı spam).
- $P(\text{veri} \mid \text{sınıf})$: olabilirlik (likelihood). "Mesaj spam olsaydı, bu kelimeleri görme olasılığımız ne olurdu?"
- $P(\text{sınıf} \mid \text{veri})$: sonsal olasılık. Bizim asıl istediğimiz: "bu kelimeleri gördüğümüze göre mesajın spam olma olasılığı ne?"
- $P(\text{veri})$: verinin genel olasılığı. Bütün sınıflar için aynı olduğu için sınıfları karşılaştırırken atılabilir; sonunda olasılıkların toplamı 1 olsun diye bölmek yeterlidir.

**Kısaca:** Bayes teoremi, "önceden ne düşünüyordum" ile "bu kanıt hangi sınıfta daha olası" bilgisini çarparak güncel bir olasılık üretir.

## "Naive" varsayım: neden gerekli, ne kadar saf?

Sorun şu: bir mesajın veri kısmı tek bir kelime değil, onlarca kelime. $P(\text{bu kelimelerin tamamı} \mid \text{spam})$ olasılığını doğrudan tahmin etmek için, eğitim verisinde **tam olarak aynı kelime kombinasyonuna** sahip yeterince mesaj görmüş olmamız gerekirdi. Yalnızca 20 evet/hayır özellik bile $2^{20}$, yani yaklaşık bir milyon farklı kombinasyon demektir; her biri için güvenilir bir olasılık tahmin etmeye hiçbir veri seti yetmez.

Naive Bayes bu sorunu cesur bir basitleştirmeyle çözer: **sınıf bilindiğinde, özellikler birbirinden bağımsızdır** varsayımı. Yani "mesajın spam olduğunu biliyorsak, 'bedava' kelimesinin geçmesi 'kazandınız' kelimesinin geçme olasılığını değiştirmez" deriz. Gerçekte bu doğru değildir; spam mesajlarda bu iki kelime birlikte geçmeye eğilimlidir. Yöntemin "naive" (saf, safça) diye anılması bu yüzdendir. Ama bu varsayım sayesinde bir milyon kombinasyon yerine yalnızca her özellik için ayrı ayrı olasılık tahmin etmemiz yeter: 20 özellik ve 2 sınıf için 40 olasılık.

$$P(c \mid x_1,\dots,x_n) \propto P(c)\prod_{i=1}^{n}P(x_i \mid c)$$

**Terimler:**
- $c$: sınıf (örneğin spam ya da normal; memeli ya da değil).
- $x_1, \dots, x_n$: özellikler (mesajdaki kelimeler, hayvanın özellikleri).
- $P(x_i \mid c)$: $c$ sınıfında $i$. özelliğin bu değeri alma olasılığı, eğitim verisinden sayılarak bulunur.
- $\prod$: büyük pi, "hepsini çarp" demek. Bağımsızlık varsayımı sayesinde ortak olasılık, tek tek olasılıkların çarpımı olur.
- $\propto$: "orantılıdır". Paydadaki $P(\text{veri})$'yi attığımız için eşitlik yerine orantı yazıyoruz; her sınıf için bu çarpımı hesaplayıp en büyüğünü seçeriz, olasılık istersek de toplamlarına böleriz.

**Elle örnek 1: memeli mi?** Bir hayvanı dört özelliğine bakarak sınıflandıralım: doğuruyor, uçmuyor, suda yaşıyor, bacağı yok. Eğitim verisinde 7 memeli ve 13 memeli olmayan hayvan var. Memeliler için önce her özelliğin olasılığını sayalım: 7 memeliden 6'sı doğuruyor ($6/7$), 6'sı uçmuyor ($6/7$), 2'si suda yaşıyor ($2/7$), 2'sinin bacağı yok ($2/7$). Önsel olasılık $7/20$. Hepsini çarparsak:

$$P(A \mid M)\,P(M) = \tfrac{6}{7}\cdot\tfrac{6}{7}\cdot\tfrac{2}{7}\cdot\tfrac{2}{7}\cdot\tfrac{7}{20} = 0{,}021$$

- $A$: hayvanın gözlenen dört özelliği birlikte; $M$: "memeli" sınıfı, $N$: "memeli değil" sınıfı.
- $P(A \mid M)$: memeliler arasında bu özelliklerin görülme olasılığı (dört kesrin çarpımı); $P(M)$: memelilerin önsel olasılığı (7/20).

Aynı işi memeli olmayan 13 hayvan için yapalım: yalnızca 1'i doğuruyor, 10'u uçmuyor, 3'ü suda yaşıyor, 4'ünün bacağı yok, önsel olasılık $13/20$:

$$P(A \mid N)\,P(N) = \tfrac{1}{13}\cdot\tfrac{10}{13}\cdot\tfrac{3}{13}\cdot\tfrac{4}{13}\cdot\tfrac{13}{20} = 0{,}0027$$

$0{,}021 > 0{,}0027$ olduğu için karar **memeli**. Bu iki sayıyı olasılığa çevirmek için toplamlarına bölebiliriz: $0{,}021 / (0{,}021 + 0{,}0027) = 0{,}885$, yani yaklaşık %89 ihtimalle memeli. Kararı belirleyen en güçlü ipucunun "doğuruyor" özelliği olduğuna dikkat et: memelilerde bu olasılık $6/7$, diğerlerinde yalnızca $1/13$.

**Kısaca:** "sınıf bilindiğinde özellikler bağımsızdır" varsayımı gerçekçi değildir ama milyonlarca kombinasyon yerine birkaç basit olasılığı saymayı yeterli kılar.

## Elle örnek 2: spam filtresi ve sıfır olasılık tuzağı

Metinde en çok kullanılan tür **Multinomial Naive Bayes**'tir: her sınıf için kelimelerin ne sıklıkla geçtiği sayılır. Eğitim verimizde 100 mesaj var; 40'ı spam, 60'ı normal. Spam mesajlardaki kelimeler toplam 50, normal mesajlardaki kelimeler toplam 80 kez sayılmış:

| Kelime | Spam'de sayı | $P(\text{kelime} \mid \text{spam})$ | Normalde sayı | $P(\text{kelime} \mid \text{normal})$ |
|---|---|---|---|---|
| bedava | 20 | 20/50 = 0,40 | 2 | 2/80 = 0,025 |
| kazandınız | 15 | 0,30 | 1 | 0,0125 |
| tıkla | 10 | 0,20 | 7 | 0,0875 |
| toplantı | 2 | 0,04 | 30 | 0,375 |
| rapor | 3 | 0,06 | 25 | 0,3125 |
| fatura | 0 | 0 | 15 | 0,1875 |

Gelen mesaj: **"bedava toplantı"**. Spam için: $0{,}4 \times 0{,}40 \times 0{,}04 = 0{,}0064$. Normal için: $0{,}6 \times 0{,}025 \times 0{,}375 = 0{,}0056$. Spam olasılığı $0{,}0064 / (0{,}0064 + 0{,}0056) = $ **%53**. "Bedava" güçlü bir spam işareti, "toplantı" güçlü bir normal mesaj işareti; ikisi birbirini neredeyse dengeliyor ve sonuç kıl payı spam çıkıyor.

Şimdi **"fatura bedava"** mesajına bakalım. "Fatura" kelimesi eğitimde hiç spam mesajda görülmemiş, yani $P(\text{fatura} \mid \text{spam}) = 0/50 = 0$. Çarpımın içinde tek bir sıfır olduğu için spam olasılığı **tam olarak sıfır** çıkıyor; "bedava" ne kadar güçlü bir işaret olursa olsun hiçbir şeyi değiştiremiyor. Bu, gerçek bir spamcının mesajına tek bir "masum" kelime ekleyerek filtreyi tamamen atlatabileceği anlamına gelir. Eğitimde bir şeyi hiç görmemiş olmak, onun imkânsız olduğu anlamına gelmez; sadece verimizin sınırlı olduğunu gösterir.

Bunun çözümü **Laplace smoothing**'dir: her kelimenin sayısına sanki bir kez daha görülmüş gibi küçük bir $\alpha$ (genellikle 1) eklenir.

$$P(w \mid c) = \frac{\text{sayı}(w, c) + \alpha}{\text{toplam}(c) + \alpha\,|V|}$$

**Terimler:**
- $\text{sayı}(w, c)$: $w$ kelimesinin $c$ sınıfındaki mesajlarda kaç kez geçtiği.
- $\text{toplam}(c)$: $c$ sınıfındaki bütün kelimelerin toplam sayısı (spam için 50).
- $\alpha$: eklenen sanal sayı. $\alpha = 1$ klasik Laplace smoothing'dir; daha küçük değerler de kullanılır.
- $|V|$: kelime dağarcığının büyüklüğü (burada 6). Paydaya $\alpha |V|$ eklemek, olasılıkların toplamının yine 1 kalmasını sağlar.

$\alpha = 1$ ile spam'de "fatura" $(0 + 1)/(50 + 6) = 0{,}018$, "bedava" $(20 + 1)/56 = 0{,}375$; normalde "fatura" $(15 + 1)/(80 + 6) = 0{,}186$, "bedava" $(2 + 1)/86 = 0{,}035$. Spam olasılığı artık **%41**: iki kelimenin kanıtları gerçekten tartılıyor.

**Pratikte logaritma.** Yüzlerce kelimelik bir mesajda yüzlerce küçük olasılığı çarpmak, bilgisayarın gösterebileceği en küçük sayının da altına iner (underflow). Bu yüzden çarpmak yerine logaritmaları toplarız; logaritma sırayı bozmadığı için karar aynı kalır. Üstelik bu, her kelimenin katkısını bir "oy" olarak görmeyi de kolaylaştırır: $\ln\frac{P(\text{bedava} \mid \text{spam})}{P(\text{bedava} \mid \text{normal})} = \ln\frac{0{,}40}{0{,}025} = +2{,}77$ (güçlü spam oyu), "toplantı" için $\ln\frac{0{,}04}{0{,}375} = -2{,}24$ (güçlü normal oyu), önsel için $\ln\frac{0{,}4}{0{,}6} = -0{,}41$. Toplam $+0{,}12$, yani spam lehine çok küçük bir fark: yukarıdaki %53 bu demektir.

<!-- sim -->

**Kısaca:** spam filtresi her kelimeye spam ya da normal yönünde bir oy verdirip oyları toplar; eğitimde hiç görülmemiş bir kelime yüzünden sonucun sıfırlanmaması için Laplace smoothing şarttır.

## Sürekli özellikler: Gaussian Naive Bayes

Özellik kelime gibi sayılabilen bir şey değil de işlem tutarı, yaş ya da sıcaklık gibi sürekli bir sayıysa, $P(x \mid c)$'yi saymak mümkün olmaz. **Gaussian Naive Bayes**, her sınıf içinde her özelliğin [normal dağıldığını](#surekli-dagilim) varsayar ve o dağılımın ortalamasını ve standart sapmasını eğitim verisinden tahmin eder. Sonra olasılık yerine normal dağılımın yoğunluk değeri kullanılır.

**Elle örnek: fraud.** Normal işlemlerin tutarı ortalama 200 TL, standart sapma 100 TL; fraud işlemlerin tutarı ortalama 800 TL, standart sapma 300 TL. İşlemlerin yalnızca %1'i fraud. 600 TL'lik bir işlem geldi. Normal dağılım yoğunluğunu hesaplarsak, 600 TL normal işlemler için ortalamadan 4 standart sapma uzakta ve yoğunluk çok küçük ($1{,}3 \times 10^{-6}$); fraud işlemler için yalnızca 0,67 standart sapma uzakta ve yoğunluk $1{,}06 \times 10^{-3}$, yani yaklaşık 800 kat daha büyük. Ama fraud çok nadir. Önsel olasılıkları da katınca fraud olasılığı $\frac{0{,}01 \times 1{,}06 \times 10^{-3}}{0{,}01 \times 1{,}06 \times 10^{-3} + 0{,}99 \times 1{,}3 \times 10^{-6}} \approx$ **%89** çıkar. Tutar, nadirliğin getirdiği şüpheyi yenecek kadar güçlü bir kanıt.

**Hangi tür ne zaman?**

| Tür | Veri | Örnek |
|---|---|---|
| GaussianNB | Sürekli sayılar | Tutar, yaş, sensör ölçümü |
| BernoulliNB | İkili (var/yok) | Kelime mesajda geçiyor mu, özellik var mı |
| MultinomialNB | Sayım | Kelime frekansları, tıklama sayıları |
| CategoricalNB | Kategorik | Şehir, kart tipi, cihaz |

BernoulliNB ile MultinomialNB arasındaki fark ilk bakışta küçük görünür ama önemlidir: Bernoulli, bir kelimenin mesajda **olmamasını** da bilgi olarak kullanır (spam mesajlarında hep geçen bir kelime bu mesajda yoksa, bu da bir ipucudur); Multinomial ise yalnızca geçen kelimelere ve kaç kez geçtiklerine bakar. Kısa metinlerde Bernoulli, uzun metinlerde Multinomial genellikle daha iyi çalışır.

**Kısaca:** sürekli özelliklerde Naive Bayes her sınıf için bir normal dağılım varsayar; veri tipine göre Gaussian, Bernoulli, Multinomial ya da Categorical türü seçilir.

## Bağımsızlık bozulunca ne olur?

Naive Bayes'in en bilinen zayıflığı, birbiriyle ilişkili özellikleri **iki kez saymasıdır**. Yukarıdaki spam örneğinde mesaj "bedava bedava bedava toplantı" olsaydı, model aynı kelimenin üç tekrarını üç ayrı, bağımsız kanıt gibi sayardı ve spam olasılığı %53'ten %99'un üzerine fırlardı. Aynı şey, birbirini büyük ölçüde tekrarlayan iki özellikte de olur: örneğin bir müşterinin "aylık geliri" ve "aylık harcaması" çoğu zaman birlikte hareket eder ve Naive Bayes ikisini ayrı kanıtlar gibi topladığı için fazla emin olur.

Burada ilginç bir ayrım var. Naive Bayes'in **sınıflandırma kararı** bu bozulmaya karşı şaşırtıcı derecede dayanıklıdır, çünkü karar için yalnızca hangi sınıfın skorunun daha büyük olduğu önemlidir. Ama ürettiği **olasılıklar** genellikle fazla uç değerlerde (0'a ya da 1'e çok yakın) çıkar. Yani "%99 spam" dediğinde gerçekte bu kadar emin olmaması gerekebilir. Olasılığın kendisi önemliyse, örneğin bir kampanya için beklenen kazancı hesaplıyorsan, Naive Bayes'in çıktılarını [kalibre etmek](#kalibrasyon) gerekir. İlişki çok güçlü olduğunda ise bu kez kararlar da bozulur ve özellikler arası ilişkiyi hesaba katan [logistic regression](#lojistik) gibi bir model belirgin biçimde daha iyi sonuç verir. Aşağıdaki simulation'da korelasyonu artırıp bunu görebilirsin.

<!-- sim:nbgauss -->

**Kısaca:** ilişkili özellikleri ayrı kanıtlar gibi saydığı için Naive Bayes'in olasılıkları fazla kendinden emin çıkar; ilişki güçlüyse kararları da kötüleşir.

## Güçlü ve zayıf yanlar

Naive Bayes'in güçlü yanları şunlardır: eğitimi çok hızlıdır, çünkü sadece sayım yapar; çok az veriyle bile çalışır, çünkü tahmin edeceği parametre sayısı azdır; on binlerce kolonlu metin verisinde rahatça çalışır; ve her özelliğin katkısı bir log olasılık oranı olarak doğrudan okunabildiği için yorumlanması kolaydır. Zayıf yanları ise ilişkili özellikleri iki kez sayması, olasılıklarının iyi kalibre olmaması ve özellikler arasındaki etkileşimleri (örneğin "bedava" kelimesi ancak "tatil" ile birlikte geçtiğinde şüpheli olması) hiç öğrenememesidir.

## Python

```python
from sklearn.naive_bayes import MultinomialNB, BernoulliNB, GaussianNB
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.pipeline import make_pipeline

# Metin: kelime sayıları + Multinomial NB, alpha = Laplace smoothing
spam_clf = make_pipeline(CountVectorizer(), MultinomialNB(alpha=1.0))
spam_clf.fit(mesajlar_train, etiket_train)
spam_clf.predict_proba(["bedava toplantı"])

# Her kelimenin spam yönündeki "oyu": log P(w|spam) - log P(w|normal)
nb = spam_clf.named_steps["multinomialnb"]
oy = nb.feature_log_prob_[1] - nb.feature_log_prob_[0]

# Sürekli özellikler
gnb = GaussianNB().fit(X_train, y_train)     # her sınıf ve özellik için ortalama ve varyans
gnb.theta_, gnb.var_                          # tahmin edilen ortalamalar ve varyanslar

# Olasılıkları kalibre etmek
from sklearn.calibration import CalibratedClassifierCV
cal = CalibratedClassifierCV(GaussianNB(), method="isotonic", cv=5).fit(X_train, y_train)
```

## Sık yapılan hatalar

- **Laplace smoothing'i kapatmak.** Eğitimde bir sınıfta hiç görülmemiş tek bir kelime ya da kategori, o sınıfın olasılığını sıfırlar. `alpha=0` yerine küçük de olsa pozitif bir değer kullan.
- **Naive Bayes'in olasılıklarını olduğu gibi kullanmak.** Karar için iyi olabilirler ama genellikle fazla uçtadırlar; beklenen değer hesabında kullanmadan önce kalibre et.
- **Birbirinin kopyası özellikleri modele vermek.** Aynı bilgiyi taşıyan iki kolon (örneğin TL ve dolar cinsinden aynı tutar) Naive Bayes'te o bilgiyi iki kez saydırır. Özellikleri seçerken tekrarları ayıkla.
- **Sürekli ve çok çarpık bir değişkeni GaussianNB'ye doğrudan vermek.** Tutar gibi sağa çarpık değişkenler normal dağılıma uymaz; log dönüşümü yapmak ya da değişkeni aralıklara bölüp CategoricalNB kullanmak genellikle daha iyi sonuç verir.
- **Dengesiz sınıflarda önseli unutmak.** Fraud gibi nadir sınıflarda önsel olasılık sonucu güçlü biçimde etkiler; eğitim verisini dengelediysen gerçek dünyadaki oranı göz önünde bulundur ([Dengesiz veri](#dengesiz-veri)).

## Kendini test et

<details><summary><b>1. Yukarıdaki kelime tablosuyla (smoothing yok, P(spam) = 0,4) "bedava kazandınız tıkla" mesajının spam olasılığı kaçtır?</b></summary>

Spam: $0{,}4 \times 0{,}40 \times 0{,}30 \times 0{,}20 = 0{,}0096$. Normal: $0{,}6 \times 0{,}025 \times 0{,}0125 \times 0{,}0875 = 0{,}0000164$. Spam olasılığı $0{,}0096/(0{,}0096 + 0{,}0000164) \approx$ **%99,8**.
</details>

<details><summary><b>2. 20 evet/hayır özellik ve 2 sınıf için, bağımsızlık varsayımı olmadan ve varsayımla kaç olasılık tahmin etmek gerekir?</b></summary>

Varsayım olmadan her sınıf için $2^{20} \approx$ **1 milyon** kombinasyon. Varsayımla her sınıf ve özellik için bir olasılık: $20 \times 2 = $ **40**.
</details>

<details><summary><b>3. Bir kelime spam'de 0 kez geçmiş; spam'deki toplam kelime 200, kelime dağarcığı 1.000. α = 1 ile P(kelime | spam) kaçtır?</b></summary>

$(0 + 1)/(200 + 1 \cdot 1000) = 1/1200 \approx$ **0,00083**. Küçük ama sıfır değil.
</details>

<details><summary><b>4. Bir müşterinin geliri ve harcaması modelde iki ayrı özellik olarak var ve aralarındaki korelasyon 0,9. Naive Bayes'in olasılıkları için ne beklersin?</b></summary>

Model aynı bilgiyi iki kez saydığı için olasılıklar **fazla kendinden emin** (0'a ya da 1'e fazla yakın) çıkar. Karar çoğu zaman yine makul olabilir, ama olasılıklar kullanılacaksa kalibrasyon gerekir; ilişki güçlüyse logistic regression gibi bir model daha iyi sonuç verebilir.
</details>

<details><summary><b>5. Kısa SMS'leri sınıflandırırken bir kelimenin mesajda bulunmamasının da bilgi taşıdığını düşünüyorsun. Hangi Naive Bayes türünü seçersin?</b></summary>

**BernoulliNB**: her kelimenin var ya da yok olmasını modeller, yokluğu da hesaba katar. MultinomialNB yalnızca geçen kelimelere bakar.
</details>

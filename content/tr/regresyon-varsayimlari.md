## Bu konu neden var?

OLS her veriye bir doğru uydurur; hiçbir zaman "bu veri bana uygun değil" diye hata vermez. Katsayılar, standart hatalar, p-value'lar ve güven aralıkları ise belirli **varsayımlar** altında doğrudur. Varsayımlar bozulduğunda bazı sayılar yanlı olur, bazıları sadece fazla iyimser olur. Hangisinin hangisi olduğunu bilmek, bir regresyon çıktısına ne kadar güvenebileceğini söyler.

Bu sayfa iki şeyi birleştiriyor: varsayımları ve onları kontrol etmenin yollarını (özellikle **artık grafikleri**), ve bir **OLS çıktısını** satır satır okumayı.

> **Gerçek hayatta:** bir şirket, mağaza büyüklüğüyle aylık ciroyu açıklayan bir regresyon kurup büyük mağazalar için "çok kesin" tahminler raporluyor. Artık grafiğine bakınca huni şekli görülüyor: büyük mağazaların cirosu küçüklerinkinden çok daha oynak. Model büyük mağazalar için belirsizliği ciddi biçimde küçümsüyormuş. Robust standart hatalarla güven aralıkları neredeyse iki katına çıkıyor ve yatırım kararı değişiyor.

## Varsayımlar ve bozulunca ne olur?

| Varsayım | Kontrol | Bozulursa |
|---|---|---|
| Doğrusallık | Artık – tahmin grafiği | Dönüşüm ($\log$, kare) |
| Artıklar bağımsız | Durbin-Watson ≈ 2 | Lag ekle, zaman serisi modeli |
| Sabit varyans | Huni şekli, Breusch-Pagan | $\log y$, ağırlıklı EKK, robust SE |
| Artıklar normal | Q-Q, Jarque-Bera | Büyük $n$'de daha az önemli |
| Çoklu bağlantı yok | VIF | Değişken at/birleştir, Ridge, PCA/PLS |

Normallik varsayımı **artıklar** içindir, değişkenlerin kendisi için değil.

Bozulmaların hepsi aynı derecede ciddi değil:

| Bozulma | Katsayılar | Standart hata, p, güven aralığı | Tahmin aralığı |
|---|---|---|---|
| Doğrusal değil | **Yanlı** | Yanlış | Yanlış |
| Bağımsız değil (autocorrelation) | Yansız | **Fazla iyimser** | Yanlış |
| Sabit varyans değil (heteroscedasticity) | Yansız | **Yanlış** (genelde iyimser) | Yanlış genişlikte |
| Normal değil | Yansız | Büyük $n$'de yaklaşık doğru | Küçük $n$'de yanlış |
| Çoklu bağlantı | Yansız ama **çok oynak** | Şişkin | Genelde sorun yok |

İlk dört varsayım (normallik hariç) sağlandığında **Gauss-Markov teoremi** der ki OLS, bütün doğrusal ve yansız tahmin ediciler arasında en küçük varyanslı olanıdır (**BLUE**: Best Linear Unbiased Estimator).

## Artık grafikleri: önce gözle bak

Testler tek bir sayı verir ve bazı sorunları hiç görmez; grafikler sorunun **şeklini** gösterir. Dört standart grafik:

1. **Artık – tahmin ($e$ vs $\hat y$):** sıfır etrafında desensiz, eşit genişlikte bir bulut olmalı. **Eğri** desen (U, ters U) → doğrusallık bozuk. **Huni** → varyans sabit değil.
2. **Q-Q grafiği:** standartlaştırılmış artıkların sıralı değerleri, normal dağılımın teorik değerlerine karşı. Doğru üzerinde olmalı. Uçlarda kıvrılma → kalın kuyruk ya da çarpıklık.
3. **Scale-location:** $\sqrt{|e_{std}|}$ vs $\hat y$. Yükselen trend → varyans artıyor.
4. **Artık – leverage:** hangi noktaların doğruyu kendine çektiğini gösterir (**Cook's distance**).

<!-- sim -->

## Testler

**Breusch-Pagan (sabit varyans):** artıkların karesini $x$'lerle regresyona sok. $x$'ler artık karelerini açıklıyorsa varyans $x$'e bağlıdır. Test istatistiği $LM = n \cdot R^2_{\text{yardımcı}}$, serbestlik derecesi değişken sayısı kadar ki-kare. $H_0$: sabit varyans.

**Durbin-Watson (bağımsızlık):**

$$DW = \frac{\sum_{t=2}^n (e_t - e_{t-1})^2}{\sum_{t=1}^n e_t^2} \approx 2(1 - \hat\rho)$$

- $e_t$: $t$'inci gözlemin artığı (gerçek − tahmin); $e_{t-1}$: bir önceki gözleminki; $n$: gözlem sayısı.

Ardışık artıklar arasındaki korelasyon $\hat\rho$ 0 ise $DW \approx 2$; pozitif otokorelasyonda 0'a, negatif otokorelasyonda 4'e yaklaşır. Sadece veri anlamlı bir **sırada** (zaman) ise anlamlıdır.

**Jarque-Bera (normallik):** artıkların çarpıklığı $S$ ve basıklığı $K$ normaldeki değerlerden (0 ve 3) ne kadar uzak?

$$JB = \frac{n}{6}\left(S^2 + \frac{(K - 3)^2}{4}\right)$$

- $n$: gözlem sayısı. Normal dağılımda $S = 0$ ve $K = 3$ olduğu için parantez içi 0 olur; sapma büyüdükçe JB büyür.

$H_0$: artıklar normal; 2 serbestlik dereceli ki-kare.

**Cook's distance (etkili noktalar):** bir nokta çıkarılsa bütün tahminler ne kadar değişir? Hem büyük artık hem yüksek **leverage** (x'te diğerlerinden uzak olmak) gerektirir. $D_i > 4/n$ incele; $D_i > 1$ çok etkili.

**Uyarı:** büyük $n$'de testler zararsız sapmaları da "anlamlı" bulur; küçük $n$'de ciddi sorunları kaçırır. Testi grafikle birlikte yorumla.

## OLS çıktısını okumak

| Alan | Ne anlatır |
|---|---|
| R-squared / Adj. | Açıklanan varyans oranı |
| F-statistic, Prob(F) | Model bir bütün olarak anlamlı mı |
| coef | Diğerleri sabitken etki |
| std err | Katsayı tahmininin belirsizliği |
| t, P>\|t\| | $H_0$: katsayı = 0 |
| [0.025, 0.975] | %95 güven aralığı. 0'ı içeriyorsa anlamsız |
| AIC / BIC | Model kıyası, düşük iyi |
| Omnibus, Jarque-Bera | $H_0$: artıklar normal |
| Skew / Kurtosis | Normal dağılımda 0 / 3 |
| Durbin-Watson | 0-4 arası, 2 = otokorelasyon yok |
| Cond. No. | Yüksekse çoklu bağlantı şüphesi |

**Örnek çıktı:** $\text{satış} = 7{,}03 + 0{,}0475 \cdot TV$, $R^2 = 0{,}612$. Prob(JB) = 1,44e-33 olduğu için artıkların normal olduğu hipotezi **reddedilir**.

**Çözümlü okuma: reklam-satış örneği** ([Doğrusal regresyon](#dogrusal-regresyon), 7 yıl):

| Alan | Değer | Okuma |
|---|---|---|
| coef (reklam) | 4,814 | 1 birim reklam → ortalama 4,81 birim satış |
| std err | 0,588 | Katsayının belirsizliği |
| t | $4{,}814 / 0{,}588 = $ 8,19 | Katsayı, standart hatasının 8 katı |
| P>\|t\| | 0,00044 | Gerçek eğim 0 olsaydı bu kadar büyük bir t görme olasılığı çok küçük |
| [0.025, 0.975] | [3,30; 6,33] | $4{,}814 \pm t_{0,975;\,5} \times 0{,}588 = 4{,}814 \pm 2{,}571 \times 0{,}588$ |
| R² / Adj. R² | 0,931 / 0,917 | Düzeltilmiş R², 1 değişken ve 7 gözlem için cezalandırılmış hâli |
| F, Prob(F) | 67,0; 0,00044 | Tek değişkenli modelde $F = t^2$ |
| Durbin-Watson | 1,54 | 2'den biraz düşük; 7 gözlemde kesin bir şey söylemez |
| Prob(JB) | 0,72 | Normallik reddedilmez |
| Breusch-Pagan p | 0,053 | Sınırda; 7 gözlemle güç çok düşük |

**Etkili nokta:** ilk yılın (x = 7) leverage'ı 0,48 ve artığı 17,6; Cook's distance **1,60**, eşiğin (4/7 = 0,57) ve 1'in üstünde. Bu tek nokta eğimi belirgin biçimde etkiliyor: onu çıkarıp modeli yeniden kurmak ve iki sonucu birlikte raporlamak dürüst bir yaklaşım olur.

**Güven aralığı ve tahmin aralığı:** $x = 20$ için:
- **Ortalama satışın** %95 güven aralığı: [255,2; 280,8]. "Reklam 20 olan yıllarda ortalama satış nedir?"
- **Tek bir yılın satışının** %95 tahmin aralığı: [231,9; 304,1]. "Gelecek yıl reklam 20 olursa satış ne olur?" Tek bir gözlem, ortalamanın belirsizliğine ek olarak hatanın kendi saçılmasını da içerdiği için tahmin aralığı her zaman daha geniştir.

## statsmodels OLS summary: satır satır yorum

Yukarıdaki kısa tablo alanların ne olduğunu hatırlatır; bu bölüm her alanı ilk kez görecek biri için açar. Her alan için şu sırayı izliyoruz: **ne olduğu**, varsa **hangi hipotezi test ettiği**, **formülü ve terimleri**, **sayının nasıl okunacağı**, **sorun işaret ederse ne yapılacağı** ve **sık yapılan yanlış okuma**.

### Örnek: bir kafenin günlük satışı

Kurgusal bir kafenin 120 günlük satış adedini üç değişkenle açıklıyoruz: o günün **sıcaklığı** (°C), **hafta sonu** olup olmadığı (1/0) ve o gün **kampanya** yapılıp yapılmadığı (1/0). Veriyi biz ürettiğimiz için gerçek etkileri biliyoruz: sıcaklık derece başına 6, hafta sonu 80, kampanya 45 adet ekler. Aynı kafe için iki model kuruyoruz:

- **İyi model:** hatalar birbirinden bağımsız ve normal; model doğru değişkenleri içeriyor.
- **Sorunlu model:** satışlar günden güne birbirini izliyor (bugünkü sapma yarına taşınıyor), birkaç festival günü uç satış yaratıyor ve modele sıcaklıkla neredeyse aynı olan **hissedilen sıcaklık** da eklenmiş.

Aşağıdaki görsel iyi modelin özetini üç bloğa ayırır. Okumaya her zaman yukarıdan aşağıya, bu sırayla başlanır: önce model bir bütün olarak ne kadar iyi, sonra her değişkenin etkisi ne, en son da bu sayılara güvenebilmek için gereken varsayımlar tutuyor mu.

![statsmodels OLS özetinin üç bloğu](gorseller/ols_bloklar_tr.png)

### Üst blok: modelin geneli

**Dep. Variable, Model, Method, No. Observations.** Açıklanan değişken (satis), kullanılan yöntem (OLS, yani en küçük kareler) ve gözlem sayısı (120). Gözlem sayısı, eksik değer içeren satırların sessizce atılıp atılmadığını kontrol etmek için önemlidir: verindeki satır sayısıyla aynı değilse bazı satırlar düşmüştür.

**Df Model ve Df Residuals.** **Serbestlik derecesi** (degrees of freedom), tahmin edilen parametreler düşüldükten sonra elde kalan bağımsız bilgi miktarıdır. Df Model, sabit terim dışındaki değişken sayısıdır ($p = 3$). Df Residuals $= n - p - 1 = 120 - 3 - 1 = 116$'dır. Bu sayı küçüldükçe (çok değişken, az gözlem) standart hatalar büyür ve testler güç kaybeder; kabaca değişken başına en az 10–20 gözlem istenir.

**Covariance Type: nonrobust.** Standart hataların, hataların bağımsız ve sabit varyanslı olduğu varsayımıyla hesaplandığını söyler. Bu varsayım şüpheliyse aynı model `cov_type="HC3"` (sabit olmayan varyansa dayanıklı) ya da `cov_type="HAC"` (otokorelasyona da dayanıklı) ile kurulur; katsayılar değişmez, sadece standart hatalar, t ve p değerleri değişir.

**R-squared.** **Belirlilik katsayısı**, satışlardaki toplam değişkenliğin modelce açıklanan payıdır:

$$R^2 = 1 - \frac{\text{SSR}}{\text{SST}} = 1 - \frac{\sum_i (y_i - \hat y_i)^2}{\sum_i (y_i - \bar y)^2}$$

Terimler: $y_i$ gerçek satış, $\hat y_i$ modelin tahmini, $\bar y$ ortalama satış; **SSR** (sum of squared residuals) modelin açıklayamadığı kareler toplamı, **SST** (total sum of squares) hiçbir değişken kullanmadan, sadece ortalamayla tahmin etseydik yapacağımız hatanın kareler toplamıdır.

*Okuma:* iyi modelde 0,811: günden güne satış farklarının %81'i sıcaklık, hafta sonu ve kampanyayla açıklanıyor. *Yanlış okuma 1:* "R² yüksek, model doğru." Sorunlu modelin R²'si de 0,689'dur, ama aşağıda göreceğimiz gibi katsayıları yanıltıcıdır; R² varsayımlar hakkında hiçbir şey söylemez. *Yanlış okuma 2:* "R² düşük, model işe yaramaz." İnsan davranışını içeren verilerde (müşteri harcaması, tıklama) R² = 0,2 bile değerli olabilir; önemli olan katsayıların güvenilir olması ve modelin amacına hizmet etmesidir.

**Adj. R-squared.** R², modele her değişken eklendiğinde (anlamsız bir değişken bile olsa) artar ya da aynı kalır. **Düzeltilmiş R²** bunu değişken sayısına göre cezalandırır:

$$R^2_{\text{adj}} = 1 - (1 - R^2)\,\frac{n - 1}{n - p - 1}$$

Terimler: $n$ gözlem sayısı, $p$ değişken sayısı (sabit hariç). İyi modelde $1 - (1 - 0{,}8106) \times 119/116 = 0{,}806$. R² ile Adj. R² arasındaki fark büyükse modelde işe yaramayan değişkenler vardır. Farklı sayıda değişken içeren modelleri karşılaştırırken R² değil Adj. R² (ya da AIC/BIC) kullanılır.

**F-statistic ve Prob (F-statistic).** **F testi**, "bütün değişkenlerin katsayısı aynı anda sıfır mı?" sorusunu sınar; yani modelin, sadece ortalamayla tahmin etmekten daha iyi olup olmadığını.

$$H_0: \beta_1 = \beta_2 = \dots = \beta_p = 0, \qquad F = \frac{(\text{SST} - \text{SSR})/p}{\text{SSR}/(n - p - 1)}$$

Terimler: pay, model sayesinde açıklanan değişkenliğin değişken başına ortalaması; payda, açıklanamayan değişkenliğin serbestlik derecesi başına ortalamasıdır. $H_0$ doğruysa F yaklaşık 1 çıkar. Prob (F-statistic), $H_0$ doğru olsaydı bu kadar büyük bir F görme olasılığıdır. İyi modelde F = 165,5 ve olasılık $9{,}5 \times 10^{-42}$: model ortalamadan açıkça daha iyidir. *Yanlış okuma:* "F anlamlı, demek ki bütün değişkenler önemli." F testi sadece en az birinin sıfırdan farklı olduğunu söyler; sorunlu modelde F anlamlıdır (63,7) ama sıcaklık ve hissedilen sıcaklığın ikisi de tek tek anlamsız çıkar.

**Log-Likelihood.** Modelin, normal dağılımlı hatalar varsayımı altında, gözlenen veriyi üretme olasılığının logaritmasıdır. OLS için kapalı formu

$$\ell = -\frac{n}{2}\left[\ln(2\pi) + \ln\frac{\text{SSR}}{n} + 1\right]$$

olur. Tek başına yorumlanmaz (birimi yoktur, veri büyüdükçe küçülür); büyüklüğü sadece **aynı veride** kurulan modelleri karşılaştırırken anlamlıdır: daha büyük (sıfıra daha yakın) olan daha iyi uyar. İyi modelde $-574{,}48$.

**AIC ve BIC.** İki bilgi ölçütü, uyumu karmaşıklıkla dengeler:

$$\text{AIC} = -2\ell + 2k, \qquad \text{BIC} = -2\ell + k \ln n$$

Terimler: $\ell$ log-likelihood, $k$ tahmin edilen katsayı sayısı (sabit dahil; burada 4), $n$ gözlem sayısı. İyi modelde $\text{AIC} = 1148{,}97 + 8 = 1157{,}0$ ve $\text{BIC} = 1148{,}97 + 4 \times \ln 120 = 1168{,}1$. Küçük olan tercih edilir. BIC, $\ln n > 2$ olduğunda ($n \ge 8$) ek değişkeni AIC'den daha ağır cezalandırır; bu yüzden daha sade modellere yönelir. *Yanlış okuma:* farklı bağımlı değişkenlerle (örneğin satış ile log satış) kurulan modellerin AIC'lerini karşılaştırmak; bu karşılaştırma anlamsızdır.

### Orta blok: katsayılar

| Alan | Ne anlatır? | İyi modelde sıcaklık satırı |
|---|---|---|
| coef | Diğer değişkenler sabitken bu değişken 1 birim artınca tahmin ne kadar değişir | 6,128: aynı tür günde 1 °C daha sıcak hava, ortalama 6,1 adet daha fazla satış |
| std err | Katsayı tahmininin belirsizliği; aynı süreçten yeni bir 120 günlük veri gelseydi katsayının ne kadar oynayacağı | 0,454 |
| t | coef / std err: katsayı sıfırdan kaç standart hata uzakta | $6{,}128 / 0{,}454 = 13{,}50$ |
| P>\|t\| | $H_0: \beta = 0$ doğru olsaydı bu kadar büyük bir \|t\| görme olasılığı | 0,000 (çok küçük) |
| [0.025, 0.975] | %95 güven aralığı | [5,23; 7,03] |

**coef.** Katsayının yorumu her zaman **birimiyle** ve **"diğerleri sabitken"** ifadesiyle yapılır. Hafta sonu katsayısı 87,2'dir: sıcaklık ve kampanya aynıyken hafta sonu günleri hafta içinden ortalama 87 adet daha fazla satış görür. 0/1 değişkenlerde katsayı iki grubun ortalama farkıdır. **const** (sabit terim, 192,95), bütün değişkenler sıfırken tahmindir: 0 °C'lik, hafta içi, kampanyasız bir gün. Değişkenlerin sıfır değeri anlamsızsa sabit terim de tek başına yorumlanmaz.

**std err.** Standart hata

$$\text{se}(\hat\beta_j) = \sqrt{\hat\sigma^2\, \big[(X^\top X)^{-1}\big]_{jj}}, \qquad \hat\sigma^2 = \frac{\text{SSR}}{n - p - 1}$$

formülüyle hesaplanır. Terimler: $\hat\sigma^2$ hata varyansının tahmini, $(X^\top X)^{-1}$ değişkenlerin kendi aralarındaki ilişkiyi taşıyan matrisin tersi, $jj$ $j$'inci köşegen elemanıdır. Standart hata üç şeyle büyür: hata gürültüsü fazlaysa, gözlem azsa ve değişken diğer değişkenlerle güçlü ilişkiliyse (çoklu bağlantı; aşağıda VIF).

**t ve P>|t|.** $t = \hat\beta_j / \text{se}(\hat\beta_j)$; $H_0$ doğruysa $n - p - 1$ serbestlik dereceli t dağılımına uyar. Kabaca $|t| > 2$ ise %5 düzeyinde anlamlıdır. *Yanlış okuma 1:* "p = 0,000, demek ki etkisi çok büyük." p-değeri etkinin büyüklüğünü değil, sıfırdan ayırt edilebilirliğini ölçer; büyüklük coef ve güven aralığındadır. *Yanlış okuma 2:* "p > 0,05, demek ki etkisi yok." Sorunlu modelde sıcaklığın p-değeri 0,131'dir, oysa gerçek etki 6'dır; anlamsızlık çoklu bağlantının şişirdiği standart hatadan gelir.

**[0.025, 0.975].** %95 güven aralığı $\hat\beta_j \pm t_{0{,}975;\,n-p-1} \times \text{se}$ ile hesaplanır: $6{,}128 \pm 1{,}981 \times 0{,}454 = [5{,}23;\ 7{,}03]$. "Aynı yöntemi çok sayıda yeni veriye uygulasaydık, böyle kurulan aralıkların %95'i gerçek değeri içerirdi" anlamına gelir. Aralık sıfırı içermiyorsa katsayı %5 düzeyinde anlamlıdır. Aralığın **genişliği**, p-değerinden daha bilgilendiricidir: sıcaklık için iyi modelde [5,2; 7,0] dar ve kullanışlıdır; sorunlu modelde [−4,4; 33,6] "sıcaklık satışı azaltabilir de, 5 kat artırabilir de" demektir.

![Katsayılar ve güven aralıkları: iyi ve sorunlu model](gorseller/ols_katsayi_tr.png)

### Alt blok: artık teşhisleri

Alt blok, orta bloktaki standart hataların, t ve p değerlerinin dayandığı varsayımları kontrol eder. Buradaki bir sorun katsayıların kendisini her zaman bozmaz, ama onlara ne kadar güvenebileceğimizi değiştirir.

**Skew (çarpıklık).** Artık dağılımının simetrisini ölçer:

$$S = \frac{\frac{1}{n}\sum_i e_i^3}{\left(\frac{1}{n}\sum_i e_i^2\right)^{3/2}}$$

Terimler: $e_i$ $i$'inci gözlemin artığıdır (gerçek − tahmin). Normal dağılımda 0'dır. Pozitif değer sağ kuyruğun uzun olduğunu (model bazı günleri çok düşük tahmin ediyor), negatif değer sol kuyruğun uzun olduğunu gösterir. Kabaca |S| < 0,5 küçük, 0,5–1 orta, 1'in üstü belirgin çarpıklıktır. İyi modelde 0,44, sorunlu modelde 2,13: festival günlerinde model satışı çok düşük tahmin ediyor.

**Kurtosis (basıklık).** Kuyrukların ağırlığını ölçer:

$$K = \frac{\frac{1}{n}\sum_i e_i^4}{\left(\frac{1}{n}\sum_i e_i^2\right)^{2}}$$

statsmodels'ın verdiği değer **excess değil**, ham basıklıktır: normal dağılımda **3**'tür (bazı kütüphaneler 3'ü çıkarıp 0 verir; karıştırılmamalı). 3'ün çok üstü, ortalamadan çok uzak artıkların normalde beklenenden sık görüldüğünü gösterir. İyi modelde 2,88, sorunlu modelde 11,97.

![Artıkların dağılımı: iyi ve sorunlu model](gorseller/ols_artik_dagilim_tr.png)

**Jarque-Bera (JB) ve Prob(JB).** Çarpıklık ve basıklığı birleştiren bir normallik testidir:

$$H_0: \text{artıklar normal}, \qquad \text{JB} = \frac{n}{6}\left(S^2 + \frac{(K - 3)^2}{4}\right) \sim \chi^2_2$$

- $\sim \chi^2_2$: $H_0$ doğruysa JB, 2 serbestlik dereceli ki-kare dağılımına uyar; p-value buradan okunur.

İyi modelde $\text{JB} = \frac{120}{6}(0{,}437^2 + (2{,}883 - 3)^2/4) = 3{,}90$ ve p = 0,143: normallik reddedilmez. Sorunlu modelde JB = 493 ve p ≈ 0: kesin reddedilir.

**Omnibus ve Prob(Omnibus).** D'Agostino–Pearson testi de aynı soruyu sorar; çarpıklık ve basıklığı önce standart normal z değerlerine dönüştürüp karelerini toplar: $K^2 = Z_S^2 + Z_K^2 \sim \chi^2_2$. JB ile genellikle aynı sonucu verir; JB küçük örneklemlerde daha az güvenilirdir, Omnibus'un dönüşümleri küçük örneklemi daha iyi hesaba katar. İyi modelde 3,96 (p = 0,138), sorunlu modelde 76,9 (p < 0,001).

*Normallik testlerini okurken:* artıkların normalliği, katsayıların kendisi için gerekli değildir (OLS tahmini normallik olmadan da yansızdır); küçük örneklemde t ve F testlerinin kesinliği için gereklidir. Büyük örneklemde Central Limit Theorem yüzünden katsayıların dağılımı zaten yaklaşık normaldir. *Yanlış okuma:* "Prob(JB) küçük, model çöp." Önce nedenine bak: sorunlu modelde normallik sadece üç festival gününden bozuluyor; bu üç gün çıkarılınca JB'nin p-değeri 0,82'ye çıkıyor. *Nasıl çözülür?* Uç günleri anlamaya çalış (festival bir değişken olarak modele girebilir), çarpık hedefte log dönüşümü dene, büyük örneklemde testin hassasiyetine takılma ve Q-Q grafiğine bak.

**Durbin-Watson.** Ardışık artıklar arasındaki korelasyonu (otokorelasyonu) ölçer:

$$\text{DW} = \frac{\sum_{t=2}^{n}(e_t - e_{t-1})^2}{\sum_{t=1}^{n} e_t^2} \approx 2(1 - \hat\rho)$$

Terimler: $e_t$ $t$'inci günün artığı, $\hat\rho$ bugünkü artık ile dünkü artık arasındaki korelasyondur. Değer 0 ile 4 arasındadır: **2** otokorelasyon yok, **2'nin altı** pozitif otokorelasyon (bugün beklenenden fazla satan kafe yarın da fazla satıyor), **2'nin üstü** negatif otokorelasyon demektir. Pratik bir kural olarak 1,5–2,5 arası kabul edilir; kesin karar için gözlem ve değişken sayısına bağlı kritik değer tabloları (alt ve üst sınır $d_L$, $d_U$) vardır. İyi modelde 2,04. Sorunlu modelde 1,26: artıkların ardışık korelasyonu 0,37 ve gerçekten $2(1 - 0{,}37) = 1{,}26$.

![Artıklar zamana göre: iyi ve sorunlu model](gorseller/ols_artik_zaman_tr.png)

*Neden önemli?* Otokorelasyonda katsayılar yansız kalır ama standart hatalar **küçük** hesaplanır, çünkü birbirine benzeyen ardışık gözlemler sanki bağımsız bilgiymiş gibi sayılır. Sonuç: güven aralıkları dar, p-değerleri olduğundan küçük. *Nasıl çözülür?* HAC (Newey-West) standart hatalar (`cov_type="HAC"`), eksik bir zaman değişkeni (trend, mevsim, gecikmeli bağımlı değişken) eklemek ya da [zaman serisi modelleri](#arima). *Yanlış okuma:* DW'yi sırası anlamsız verilerde yorumlamak. Satırlar müşteri numarasına göre sıralanmış bir veride DW'nin bir anlamı yoktur; test sadece gözlemlerin doğal bir sırası (zaman, mekân) varsa anlamlıdır.

**Cond. No. (condition number).** Değişken matrisinin (sabit dahil) en büyük ve en küçük tekil değerlerinin oranıdır. Matrisin tersini almanın ne kadar "hassas" olduğunu, yani verideki küçük bir değişikliğin katsayıları ne kadar oynatabileceğini ölçer. statsmodels değer 1.000'i aşınca "strong multicollinearity" uyarısı ekler.

Bu sayı en çok yanlış okunan alandır, çünkü **birimlere bağlıdır**. Aynı veride sıcaklığı Celsius yerine Kelvin ile verirsek (her değere 273,15 eklemek) model birebir aynı kalır: R², katsayılar, p-değerleri değişmez. Ama Cond. No. 62,6'dan 14.262'ye çıkar, çünkü Kelvin sıcaklık sabit terimle neredeyse aynı yöne bakar. Tersine, gerçek bir çoklu bağlantı sorunu olan sorunlu modelde Cond. No. sadece 103'tür. **VIF** (variance inflation factor) ise birime bağlı değildir ve doğru sorunu gösterir:

$$\text{VIF}_j = \frac{1}{1 - R_j^2}$$

Terimler: $R_j^2$, $j$'inci değişkenin diğer değişkenlerle regresyonundaki R²'dir. VIF, katsayının varyansının çoklu bağlantı yüzünden kaç kat şiştiğini söyler; 5–10'un üstü sorunludur. Sorunlu modelde sıcaklık ve hissedilen sıcaklığın VIF'i 258'dir: standart hata $\sqrt{258} \approx 16$ kat şişmiştir. Kelvin modelinde VIF 1'dir.

![Cond. No. ile VIF: birim değişikliği ve gerçek çoklu bağlantı](gorseller/ols_condno_vif_tr.png)

*Nasıl çözülür?* Yüksek Cond. No. görünce önce VIF hesapla. VIF düşükse sorun ölçektir; değişkenleri ortalamadan çıkarmak (centering) ya da standartlaştırmak sayıyı düşürür, modeli değiştirmez. VIF yüksekse aynı bilgiyi taşıyan değişkenlerden birini çıkar, birleştir (örneğin ortalamalarını al) ya da [Ridge regresyonu](#regularization) kullan.

**Notes.** Özetin altındaki notlar da okunmalıdır. [1] her zaman çıkar ve standart hataların, hataların kovaryansının doğru belirlendiği varsayımına dayandığını hatırlatır. [2] çıkarsa Cond. No.'nun büyük olduğunu söyler; yukarıdaki gibi VIF ile kontrol edilmelidir.

### İki özet yan yana: adım adım okuma

Sorunlu modelin özeti:

```text
                 coef    std err          t      P>|t|      [0.025      0.975]
------------------------------------------------------------------------------
const        223.4109     11.597     19.264      0.000     200.439     246.383
sicaklik      14.6111      9.608      1.521      0.131      -4.420      33.642
hissedilen    -9.0088      9.536     -0.945      0.347     -27.898       9.881
hafta_sonu    86.5161      7.949     10.883      0.000      70.770     102.262
kampanya      38.5776      8.099      4.763      0.000      22.534      54.621
==============================================================================
Omnibus:                       76.945   Durbin-Watson:                   1.259
Prob(Omnibus):                  0.000   Jarque-Bera (JB):              493.048
Skew:                           2.128   Prob(JB):                    8.63e-108
Kurtosis:                      11.972   Cond. No.                         103.
```

| Adım | Bakılan yer | İyi model | Sorunlu model | Ne demek? | Ne yapılır? |
|---|---|---|---|---|---|
| 1 | R², Adj. R², Prob(F) | 0,811 / 0,806 / ≈0 | 0,689 / 0,678 / ≈0 | İkisi de ortalamadan iyi; R² sorunları göstermez | Alt bloğa bakmadan karar verme |
| 2 | Katsayı işaretleri ve büyüklükleri | Sıcaklık 6,1; hepsi mantıklı | Sıcaklık 14,6, hissedilen −9,0 | İki neredeyse aynı değişken etkiyi aralarında rastgele bölüşmüş; tek başına anlamsız | VIF hesapla |
| 3 | Güven aralıkları | Dar | Sıcaklık [−4,4; 33,6] | Etki hakkında neredeyse hiçbir şey bilinmiyor | Çoklu bağlantıyı gider |
| 4 | Skew, Kurtosis, Omnibus, JB | 0,44 / 2,88 / p 0,14 / p 0,14 | 2,13 / 11,97 / p ≈ 0 / p ≈ 0 | Sağ kuyrukta uç günler | Artıkları zamana göre çiz, uç günleri bul |
| 5 | Durbin-Watson | 2,04 | 1,26 | Ardışık günlerin artıkları ilişkili (ρ ≈ 0,37); standart hatalar fazla iyimser | HAC standart hata, zaman değişkeni |
| 6 | Cond. No. (ve VIF) | 62,6 (VIF 1) | 103 (VIF 258) | Cond. No. düşük görünse de gerçek çoklu bağlantı var | Hissedilen sıcaklığı çıkar |

Düzeltmenin etkisi: hissedilen sıcaklık çıkarılınca sıcaklığın standart hatası 9,61'den 0,60'a iner; otokorelasyona dayanıklı HAC standart hatayla 1,00 olur. HAC hatası, klasik hatadan %67 büyüktür: otokorelasyonu yok saymak, belirsizliği %40 eksik gösterirdi.

### Bu bölümün kodu

Aşağıdaki kod iki veriyi üretir, iki özeti yazdırır ve özetteki sayıları formüllerle elle yeniden hesaplar; "elle" ve "statsmodels" sütunlarının aynı olması formüllerin doğruluğunun kontrolüdür. Ardından Durbin-Watson ile otokorelasyon ilişkisini, VIF ile Cond. No. farkını ve düzeltmenin standart hatalara etkisini gösterir. Aşağıdaki çıktı, iki özetten sonraki kısımdır.

```python
import numpy as np, pandas as pd, statsmodels.api as sm
from statsmodels.stats.outliers_influence import variance_inflation_factor
from statsmodels.stats.stattools import durbin_watson, jarque_bera, omni_normtest
rng = np.random.default_rng(8)

# Kurgusal veri: bir kafenin 120 günlük satışı (adet). Sıcaklık, hafta sonu, kampanya
n = 120
gun = np.arange(n)
sicaklik = 18 + 8 * np.sin(2 * np.pi * gun / 120) + rng.normal(0, 2, n)
hafta_sonu = (gun % 7 >= 5).astype(float)
kampanya = (rng.random(n) < 0.25).astype(float)
X = pd.DataFrame(dict(sicaklik=sicaklik, hafta_sonu=hafta_sonu, kampanya=kampanya))

# A) "İyi" veri: hatalar bağımsız ve normal
y_iyi = pd.Series(200 + 6 * sicaklik + 80 * hafta_sonu + 45 * kampanya + rng.normal(0, 30, n), name="satis")
m_iyi = sm.OLS(y_iyi, sm.add_constant(X)).fit()
print(m_iyi.summary())

# B) "Sorunlu" veri: hatalar birbirini izliyor (AR(1), rho = 0,75), birkaç uç gün var
#    ve modelde sıcaklıkla neredeyse aynı olan "hissedilen sıcaklık" da var
e = np.zeros(n); u = rng.normal(0, 22, n)
for t in range(1, n): e[t] = 0.75 * e[t - 1] + u[t]
e[[20, 55, 90]] += [160, 190, 150]                          # festival günleri
y_sor = pd.Series(200 + 6 * sicaklik + 80 * hafta_sonu + 45 * kampanya + e, name="satis")
Xb = X.copy(); Xb.insert(1, "hissedilen", sicaklik + rng.normal(0, 0.4, n))
m_sor = sm.OLS(y_sor, sm.add_constant(Xb)).fit()
print(m_sor.summary())

# Özetteki sayıları elle yeniden hesaplamak (iyi model)
m = m_iyi; e_i = m.resid.values; k = m.df_model + 1
SSR, SST = np.sum(e_i ** 2), np.sum((y_iyi.values - y_iyi.mean()) ** 2)
ll = -n / 2 * (np.log(2 * np.pi) + np.log(SSR / n) + 1)
S = np.mean(e_i ** 3) / np.mean(e_i ** 2) ** 1.5; Kt = np.mean(e_i ** 4) / np.mean(e_i ** 2) ** 2
kontrol = pd.DataFrame([
    ("R-squared", 1 - SSR / SST, m.rsquared), ("Adj. R-squared", 1 - (1 - m.rsquared) * (n - 1) / (n - k), m.rsquared_adj),
    ("F-statistic", ((SST - SSR) / m.df_model) / (SSR / m.df_resid), m.fvalue), ("Log-Likelihood", ll, m.llf),
    ("AIC", -2 * ll + 2 * k, m.aic), ("BIC", -2 * ll + k * np.log(n), m.bic),
    ("t (sicaklik)", m.params["sicaklik"] / m.bse["sicaklik"], m.tvalues["sicaklik"]),
    ("Skew", S, jarque_bera(e_i)[2]), ("Kurtosis", Kt, jarque_bera(e_i)[3]),
    ("Jarque-Bera", n / 6 * (S ** 2 + (Kt - 3) ** 2 / 4), jarque_bera(e_i)[0]),
    ("Durbin-Watson", np.sum(np.diff(e_i) ** 2) / SSR, durbin_watson(e_i)),
    ("Cond. No.", np.linalg.cond(m.model.exog), m.condition_number)], columns=["alan", "elle", "statsmodels"])
print("\n", kontrol.round(4).to_string(index=False))

# Durbin-Watson ve otokorelasyon: DW ≈ 2(1 - rho)
e_s = m_sor.resid.values; rho_hat = np.corrcoef(e_s[1:], e_s[:-1])[0, 1]
print(f"\nSorunlu model: ardışık artık korelasyonu {rho_hat:.3f}, 2(1 - rho) = {2*(1-rho_hat):.3f}, DW = {durbin_watson(e_s):.3f}")

# VIF ve Cond. No.: çoklu bağlantı mı, ölçek mi?
def vif(D):
    A = sm.add_constant(D); return {c: round(float(variance_inflation_factor(A.values, i)), 1) for i, c in enumerate(A.columns) if c != "const"}
print("VIF, sorunlu model:", vif(Xb))
Xk = X.copy(); Xk["sicaklik"] = Xk["sicaklik"] + 273.15                       # aynı sıcaklık, Kelvin
mk = sm.OLS(y_iyi, sm.add_constant(Xk)).fit()
print(f"Celsius ile Cond. No. {m_iyi.condition_number:.1f}, Kelvin ile {mk.condition_number:.1f}; VIF Kelvin {vif(Xk)}; R² aynı mı: {np.isclose(mk.rsquared, m_iyi.rsquared)}; sıcaklık katsayısı {m_iyi.params['sicaklik']:.4f} / {mk.params['sicaklik']:.4f}")

# Düzeltilmiş sorunlu model: hissedileni çıkar, HAC (Newey-West) standart hata
m_duz = sm.OLS(y_sor, sm.add_constant(X)).fit(cov_type="HAC", cov_kwds={"maxlags": 5})
m_naif = sm.OLS(y_sor, sm.add_constant(X)).fit()
tab = pd.DataFrame({"sorunlu: coef": m_sor.params, "sorunlu: std err": m_sor.bse,
                    "hissedilensiz: std err": m_naif.bse, "hissedilensiz + HAC: std err": m_duz.bse}).round(2)
print("\n", tab.to_string())
print(f"Omnibus p {omni_normtest(e_s)[1]:.2e}; uç günler çıkarılınca Jarque-Bera p:",
      f"{jarque_bera(np.delete(m_naif.resid.values, [20, 55, 90]))[1]:.3f}")
```

```text
           alan      elle  statsmodels
     R-squared    0.8106       0.8106
Adj. R-squared    0.8057       0.8057
   F-statistic  165.5208     165.5208
Log-Likelihood -574.4842    -574.4842
           AIC 1156.9683    1156.9683
           BIC 1168.1183    1168.1183
  t (sicaklik)   13.5015      13.5015
          Skew    0.4374       0.4374
      Kurtosis    2.8832       2.8832
   Jarque-Bera    3.8951       3.8951
 Durbin-Watson    2.0353       2.0353
     Cond. No.   62.5878      62.5878

Sorunlu model: ardışık artık korelasyonu 0.370, 2(1 - rho) = 1.261, DW = 1.259
VIF, sorunlu model: {'sicaklik': 257.9, 'hissedilen': 257.8, 'hafta_sonu': 1.0, 'kampanya': 1.0}
Celsius ile Cond. No. 62.6, Kelvin ile 14261.7; VIF Kelvin {'sicaklik': 1.0, 'hafta_sonu': 1.0, 'kampanya': 1.0}; R² aynı mı: True; sıcaklık katsayısı 6.1276 / 6.1276

             sorunlu: coef  sorunlu: std err  hissedilensiz: std err  hissedilensiz + HAC: std err
const              223.41             11.60                   11.56                         14.71
hafta_sonu          86.52              7.95                    7.94                          8.72
hissedilen          -9.01              9.54                     NaN                           NaN
kampanya            38.58              8.10                    8.08                          8.67
sicaklik            14.61              9.61                    0.60                          1.00
Omnibus p 1.96e-17; uç günler çıkarılınca Jarque-Bera p: 0.821
```

**Kısaca:** OLS özeti yukarıdan aşağıya okunur. Üst blok modelin genel uyumunu, orta blok her değişkenin etkisini ve belirsizliğini, alt blok ise bu belirsizlik hesabının dayandığı varsayımları gösterir. R² ve p-değerleri tek başına yeterli değildir; katsayıların işaretine ve güven aralıklarının genişliğine, alt bloktaki uyarılara ve gerekirse VIF ile artık grafiklerine birlikte bakılır.

## Python

```python
import numpy as np, pandas as pd
import statsmodels.formula.api as smf
import statsmodels.stats.api as sms
from statsmodels.stats.stattools import durbin_watson, jarque_bera
import statsmodels.api as sm

df = pd.DataFrame({'reklam': [7, 11, 15, 22, 26, 28, 31],
                   'satis': [223, 215, 233, 264, 305, 316, 320]})
m = smf.ols('satis ~ reklam', data=df).fit()
print(m.summary())

e = m.resid
sms.het_breuschpagan(e, m.model.exog)          # (LM, p, F, p_F): p = 0.053
durbin_watson(e)                              # 1.54
jarque_bera(e)                                # (JB, p = 0.72, skew, kurtosis)

infl = m.get_influence()
infl.hat_matrix_diag.round(3)                 # leverage: ilk nokta 0.481
infl.cooks_distance[0].round(2)               # ilk nokta 1.60

# Robust (heteroscedasticity'ye dayanıklı) standart hatalar
m.get_robustcov_results(cov_type='HC3').summary()
# Zaman serisinde otokorelasyona dayanıklı: cov_type='HAC', cov_kwds={'maxlags': 2}

# Güven ve tahmin aralığı
m.get_prediction(pd.DataFrame({'reklam': [20]})).summary_frame(alpha=0.05)

# Grafikler
# sm.qqplot(e, line='45', fit=True); sm.graphics.influence_plot(m)
```

## Sık yapılan hatalar

- **Değişkenlerin normal olmasını beklemek:** normallik varsayımı artıklar içindir.
- **Sadece testlere bakmak:** doğrusallık bozukluğunu çoğu test göremez; artık grafiğine bak.
- **Heteroscedasticity varken klasik standart hatalarla "anlamlı" demek:** robust SE kullan.
- **Zaman serisinde Durbin-Watson'a bakmamak:** otokorelasyon p-value'ları ciddi biçimde şişirir.
- **Etkili bir noktayı sessizce silmek:** önce verinin doğruluğunu kontrol et; silersen ikisini de raporla.
- **Güven aralığını tek bir gözlemin aralığı sanmak:** tek bir tahmin için tahmin aralığı gerekir.

## Kendini test et

<details><summary><b>1. Artık – tahmin grafiğinde artıklar küçük tahminlerde dar, büyük tahminlerde geniş bir huni oluşturuyor. Hangi varsayım bozuk, katsayılar yanlı mı?</b></summary>

**Sabit varyans** (heteroscedasticity). Katsayılar **yansız**, ama standart hatalar ve p-value'lar güvenilmez. Robust (HC3) standart hata, $\log y$ ya da ağırlıklı en küçük kareler kullan.
</details>

<details><summary><b>2. Bir zaman serisi regresyonunda Durbin-Watson = 0,6. Ne anlama gelir, yaklaşık otokorelasyon nedir?</b></summary>

Güçlü **pozitif otokorelasyon**: ardışık artıklar benzer. $DW \approx 2(1 - \hat\rho)$ → $\hat\rho \approx 1 - 0{,}6/2 = $ **0,7**. Standart hatalar fazla küçük; lag değişkenleri, zaman serisi modeli ya da HAC standart hata gerekir.
</details>

<details><summary><b>3. Bir katsayı 2,5, standart hatası 1,0, 30 gözlem ve 2 değişken var. t değeri ve yaklaşık %95 güven aralığı nedir?</b></summary>

$t = 2{,}5 / 1{,}0 = $ **2,5**. Serbestlik derecesi $30 - 3 = 27$, $t_{0,975} \approx 2{,}05$. Güven aralığı $2{,}5 \pm 2{,}05 = $ **[0,45; 4,55]**: 0'ı içermiyor, %5 düzeyinde anlamlı.
</details>

<details><summary><b>4. Artıklar 50.000 gözlemde Jarque-Bera ile p < 0,001 veriyor ama Q-Q grafiği neredeyse düz. Endişelenmeli misin?</b></summary>

Büyük ihtimalle **hayır**. Çok büyük $n$'de test, pratikte önemsiz sapmaları da yakalar; central limit theorem sayesinde katsayıların güven aralıkları yine doğrudur. Tahmin aralıkları için kuyrukların şekline bakmak yeterli.
</details>

<details><summary><b>5. Neden tahmin aralığı her zaman güven aralığından geniştir?</b></summary>

Güven aralığı sadece **ortalamanın** (regresyon doğrusunun) belirsizliğini içerir ve $n$ büyüdükçe sıfıra yaklaşır. Tahmin aralığı buna ek olarak **tek bir gözlemin** kendi gürültüsünü ($\sigma^2$) de içerir; bu kısım veri ne kadar büyürse büyüsün kaybolmaz.
</details>

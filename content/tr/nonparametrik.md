## Bu konu neden var?

t-test ve ANOVA **değerlerle** çalışır: ortalamalar ve standart sapmalar. Bu onları güçlü yapar ama kırılgan da yapar: tek bir saçma değer, çok çarpık bir şekil ya da çok küçük bir örneklem onları bozabilir. **Non-parametric testler** **rank**'lerle (sıralarla) çalışır: sadece "kim kimden büyük?" diye sorar. 48 değeri de 4.800 değeri de sadece "en büyük" olur. Bu onları dayanıklı yapar; ayrıca sadece sırası olan veriler için de çalışırlar ("kötü, idare eder, iyi" gibi puanlar).

Bu sayfa ailenin tamamını, her biri için çözümlü bir örnekle anlatıyor: **Mann-Whitney U**, **Wilcoxon signed-rank**, **sign test**, **Dunn** post-hoc ile **Kruskal-Wallis**, **Friedman** (ML klasiğiyle: modelleri birden çok veri setinde karşılaştırmak), iki örneklem **Kolmogorov-Smirnov**, **Spearman** ve **Kendall** korelasyonu, ve parametric testlere göre ne kadar güç kaybettiğin (ya da kazandığın).

> **Gerçek hayatta:** On çalışan ayda 30.000 ile 50.000 TL arası kazanıyor, CEO 4.000.000 TL. Bu 11 kişilik grubun **ortalama** maaşı yaklaşık 400.000 TL: kimseyi tarif etmiyor. **Median** ve rank'ler CEO'nun ne kadar zengin olduğuyla ilgilenmez. Sadece CEO'nun en üst sırada olduğunu görür. Non-parametric testler de böyle düşünür.

## Büyük fikir: değer yerine rank

1. Bütün gözlemleri bir araya koy ve sırala.
2. Her değerin yerine **rank**'ini yaz (1 = en küçük). **Tie**'lar (eşit değerler) sıralarının ortalamasını alır: 4. ve 5. sırayı paylaşan iki değerin ikisi de 4,5 alır.
3. Testi rank'ler üzerinde yap.

**Kazandıkların:** outlier'a ve çarpıklığa dayanıklılık, normality varsayımı yok, ordinal veri için geçerli, ve sonuç hiçbir monoton dönüşümle (log, karekök) değişmez. **Kaybettiklerin:** veri gerçekten normalse biraz güç; ayrıca cevap ortalamalar arasındaki fark hakkında değil, "hangisi daha büyük olma eğiliminde" hakkındadır.

> **Gerçek hayatta:** Bir maratonun sonuç listesi her koşucunun derecesini verir. Tek bir bitirme süresini bilmeden, sadece derecelerle A kulübünün koşucularının B kulübündekilerden önde bitirme eğiliminde olup olmadığını söyleyebilirsin. Rank testi de bunu yapar.

## Tam olarak neyi test ediyorlar?

Yaygın bir efsane: "Mann-Whitney median'ları karşılaştırır". Aslında bir grubun diğerinden **daha büyük değerler** üretme eğiliminde olup olmadığını test eder:

- $H_0$: $P(X > Y) = P(Y > X)$. A grubundan rastgele bir değerin B grubundan rastgele bir değerin üstünde ya da altında olma olasılığı eşit.
- $H_1$: gruplardan biri daha büyük olma eğiliminde.

Median testine **ancak** iki dağılımın şekli aynıysa ve sadece kaymayla farklıysa dönüşür. Şekiller farklıysa (bir grup çok daha yayvan), Mann-Whitney median'lar eşitken anlamlı, farklıyken anlamsız çıkabilir. Gerçekte neyi ölçtüğünü raporla: **probability of superiority** $P(X > Y)$ ya da **rank-biserial correlation**.

## Harita: hangi durumda hangi test

Her satır, kullanılacağı bir örnekle:

| Durum | Parametric test | Non-parametric test | Örnek |
|---|---|---|---|
| İki bağımsız grup | Welch t-test | **Mann-Whitney U** (Wilcoxon rank-sum da denir) | İki destek ekibinin yanıt süreleri, birkaç aşırı uç talep var |
| İki eşleştirilmiş ölçüm | Paired t-test | **Wilcoxon signed-rank**; sadece yön güvenilirse **sign test** | Aynı kullanıcıların bir özellikten önce ve sonra uygulama süresi |
| 3+ bağımsız grup | One-way ANOVA | **Kruskal-Wallis**, ardından **Dunn** testi | Üç mağazada 1-5 arası memnuniyet puanları |
| 3+ tekrarlı ölçüm | Repeated-measures ANOVA | **Friedman**, ardından **Nemenyi** | 3 modelin aynı 6 veri setindeki accuracy'si |
| İki dağılım herhangi bir şekilde farklı mı (şekil, yayılım, merkez)? | yok | **İki örneklem Kolmogorov-Smirnov** | Median'ı aynı ama güvenilirliği farklı iki şehirde teslimat süreleri |
| İki değişken arasındaki ilişki | Pearson correlation | **Spearman** ρ, **Kendall** τ | Oyunda seviye ve gereken XP (monoton ama düz bir çizgi değil) |
| Her istatistik, her tasarım | yok | **Permutation test**, **bootstrap** | 90. percentile latency farkı |

<!-- sim:ranklab -->

## Çözümlü örnek 1: Mann-Whitney U (iki destek ekibi)

7'şer talep için ilk yanıta kadar geçen saat:

- A ekibi: 2,1; 3,5; 1,8; 4,0; 2,6; 3,1; **48** (bir talep hafta sonu unutulmuş).
- B ekibi: 4,2; 5,1; 3,9; 6,3; 4,8; 5,5; 7,0.

Ortalamalar: A 9,3 sa, B 5,3 sa. Median'lar: A 3,1 sa, B 5,1 sa. Welch t-test p = **0,55** diyor, çünkü outlier A'nın ortalamasını yukarı çekiyor ve SD'sini şişiriyor.

- $H_0$: iki ekibin yanıt süreleri aynı dağılımdan geliyor ($P(A > B) = 0,5$). $H_1$: ekiplerden biri daha yavaş olma eğiliminde.
- **Rank'ler** (14 değer birlikte): A'ya 2, 5, 1, 7, 3, 4, **14** düşüyor, yani $R_A$ = 36. B'ye 8, 10, 6, 12, 9, 11, 13 düşüyor, yani $R_B$ = 69. 48 saatin sadece 14. rank olduğuna dikkat et. 4.800 saat olsaydı da aynı olurdu.
- **Test istatistiği:** $U_A = R_A - \dfrac{n_A(n_A+1)}{2} = 36 - 28 = $ **8**. ($U_B$ = 69 − 28 = 41 ve $U_A + U_B = n_A n_B$ = 49.) $U_A$, kaç (A, B) çiftinde A'nın büyük olduğunu sayar: 49'da sadece 8.
- **p-value:** exact iki yönlü p = **0,038**.
- **Karar:** %5'te $H_0$ reddedilir.
- **Sonuç:** "B ekibi daha yavaş olma eğiliminde. Olası 49 çiftin 41'inde (%84) B'nin talebi daha uzun sürmüş (probability of superiority 0,84). Ortalama karşılaştırması bunu tek bir unutulmuş talep yüzünden kaçırdı; o talep ayrıca araştırılmalı."

> **Gerçek hayatta:** Bekleme süreleri, fiyatlar, gelirler, sepetteki ürün sayısı ve oturum süreleri hep uzun kuyrukludur ve arada saçma değerler içerir. Hızlı ve dayanıklı bir "B, A'dan büyük mü?" sorusu için Mann-Whitney, t-test'ten daha iyi bir varsayılan seçimdir.

## Çözümlü örnek 2: Wilcoxon signed-rank (eşleştirilmiş)

8 kullanıcının yeni bir özellikten önce ve sonra günlük uygulama süresi (dakika):

| Kullanıcı | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Önce | 31 | 25 | 40 | 22 | 35 | 28 | 30 | 26 |
| Sonra | 36 | 27 | 45 | 21 | 41 | 30 | 38 | 29 |
| Fark | +5 | +2 | +5 | −1 | +6 | +2 | +8 | +3 |
| \|fark\| rank'i | 5,5 | 2,5 | 5,5 | 1 | 7 | 2,5 | 8 | 4 |

- $H_0$: farklar 0 etrafında simetrik (özelliğin etkisi yok). $H_1$: farkların merkezi 0 değil.
- **Rank'ler:** **mutlak** farkları sırala (tie'lar ortalama alır), sonra her rank'e kendi farkının işaretini ver.
- **Test istatistiği:** $W^+$ = pozitif rank'lerin toplamı = **35**, $W^-$ = negatif rank'lerin toplamı = **1**. $H_0$ altında yaklaşık eşit olurlardı (36 / 2 = 18'er). Test küçük olanı kullanır, W = 1.
- **p-value:** exact p = **0,016** (eşit olasılıklı 2⁸ = 256 işaret düzeninden sadece 4'ü bu kadar uç).
- **Karar:** $H_0$ reddedilir.
- **Sonuç:** "8 kullanıcının 7'sinde uygulama süresi arttı. Tek düşüş, tüm değişimlerin en küçüğü (−1 dk). Tipik artış yaklaşık 4 dakika (median fark 4)."

<!-- fig:signrank -->

> **Gerçek hayatta:** Önce/sonra tasarımları (aynı hastalar, mağazalar, makineler ya da kullanıcılar iki kez ölçülür) her yerde. Küçük n ve olası bir aşırı değişim varsa Wilcoxon signed-rank, paired t-test'in güvenli versiyonudur.

## Çözümlü örnek 3: sign test (sadece yön sayılır)

Aynı veri, ama artık her değişimin sadece **yönüne** güveniyoruz, büyüklüğüne değil. Örneğin "sonra" ölçümü farklı bir loglama yöntemiyle alınmış.

- $H_0$: artış ve azalış eşit olasılıklı, $P(+) = 0,5$. $H_1$: $P(+) \ne 0,5$.
- **Test istatistiği:** artış sayısı: 8'de **7**.
- **p-value:** binomial, $2 \times P(K \ge 7 \mid n = 8, p = 0,5) = 2 \times 9/256 = $ **0,070**.
- **Karar:** %5'te reddedilemez.
- **Sonuç:** "8 kullanıcının 7'si arttı, bu bir işaret, ama sadece yönlerle ve n = 8 ile emin olamayız."

Aynı 8 kullanıcı için p-value'ları karşılaştır: paired t 0,007, Wilcoxon 0,016, sign test 0,070. Her adım bilgi atıyor (önce kesin değerler, sonra büyüklükler) ve bunun bedelini güçle ödüyorsun. Sign test'i, elinde gerçekten sadece yön varsa kullan.

> **Gerçek hayatta:** Herkesin sadece "yeni tarif daha iyi" ya da "daha kötü" dediği bir tadım testi; ya da 12 doktorun her birinin bir hastanın iyileşip iyileşmediğini söylemesi. Büyüklük yok, sadece yön var: bu bir sign test.

## Çözümlü örnek 4: Kruskal-Wallis ve Dunn testi (3+ grup)

1-5 ölçeğinde müşteri memnuniyeti (ordinal: 2'den 3'e olan aralık, 4'ten 5'e olanla aynı olmak zorunda değil), mağaza başına 7 müşteri:

- Mağaza 1: 4, 5, 4, 3, 5, 4, 5
- Mağaza 2: 3, 2, 3, 4, 2, 3, 3
- Mağaza 3: 4, 3, 5, 4, 4, 3, 4

- $H_0$: memnuniyet üç mağazada aynı dağılıma sahip. $H_1$: en az bir mağaza daha yüksek ya da daha düşük puan alma eğiliminde.
- **Rank'ler:** 21 puanı birlikte sırala (çok tie var, yani çok sayıda ortalama rank). Mağaza başına ortalama rank: **15,0**, **5,8** ve **12,2**. $H_0$ doğru olsaydı her biri yaklaşık (21 + 1) / 2 = 11 olurdu.
- **Test istatistiği:** $H = \dfrac{12}{N(N+1)} \sum_g n_g \bar R_g^2 - 3(N+1)$, tie'lar için düzeltilmiş: $H$ = **9,00**, df = 3 − 1 = 2 olan chi-square ile karşılaştırılır.
- **p-value:** **0,011**. **Karar:** $H_0$ reddedilir.
- **Ama hangi mağazalar farklı?** Kruskal-Wallis de ANOVA gibi sadece "bir şey farklı" der. **Dunn testi** ortalama rank'leri ikişer ikişer karşılaştırır ve çoklu karşılaştırma için düzeltme yapar (burada Bonferroni, × 3):

| Çift | z | p (ham) | p (Bonferroni) | Sonuç |
|---|---|---|---|---|
| Mağaza 1 vs 2 | 2,93 | 0,003 | **0,010** | Farklı |
| Mağaza 1 vs 3 | 0,88 | 0,38 | 1,00 | Kanıt yok |
| Mağaza 2 vs 3 | −2,04 | 0,041 | 0,12 | Düzeltmeden sonra değil |

- **Sonuç:** "Mağaza 2'nin memnuniyeti mağaza 1'den açıkça düşük. Mağaza 3 arada bir yerde; bu veriyle onu ikisinden de ayıramıyoruz."

> **Gerçek hayatta:** Likert ölçekleri (kesinlikle katılmıyorum … kesinlikle katılıyorum), yıldız puanları, ağrı skorları ve harf notları (AA'dan FF'e) ordinal'dır. **Ortalamalarını** ANOVA ile karşılaştırmak aralıkları eşit sayar. Kruskal-Wallis sadece sırayı kullanır.

## Çözümlü örnek 5: Friedman ve Nemenyi (ML modellerini veri setleri üzerinde karşılaştırmak)

Birden çok ML modelini birden çok veri setinde karşılaştırmanın standart yolu budur. 3 modelin aynı 6 veri setindeki accuracy'si:

| Veri seti | Model A | Model B | Model C | Rank'ler (1 = en iyi) A / B / C |
|---|---|---|---|---|
| 1 | 0,81 | 0,84 | 0,83 | 3 / 1 / 2 |
| 2 | 0,72 | 0,75 | 0,71 | 2 / 1 / 3 |
| 3 | 0,90 | 0,93 | 0,91 | 3 / 1 / 2 |
| 4 | 0,66 | 0,70 | 0,69 | 3 / 1 / 2 |
| 5 | 0,78 | 0,80 | 0,79 | 3 / 1 / 2 |
| 6 | 0,85 | 0,86 | 0,88 | 3 / 2 / 1 |

Neden ortalama accuracy'leri ANOVA ile karşılaştırmıyoruz? Veri setlerinin zorluğu çok farklı (0,66'ya karşı 0,93) ve her model aynı veri setlerinde ölçülüyor ("repeated measures" tasarımı). Friedman modelleri **her veri setinin içinde** sıralar, böylece veri setinin zorluğu birbirini götürür.

- $H_0$: bütün modeller eşit performans gösteriyor (ortalama rank'leri eşit). $H_1$: en az bir modelin ortalama rank'i farklı.
- **Ortalama rank'ler:** A **2,83**, B **1,17**, C **2,00**.
- **Test istatistiği:** $\chi^2_F = \dfrac{12N}{k(k+1)}\sum_j \bar R_j^2 - 3N(k+1) = 6 \times 13,39 - 72 = $ **8,33**, df = k − 1 = 2 (N = 6 veri seti, k = 3 model).
- **p-value:** **0,016**. **Karar:** $H_0$ reddedilir.
- **Post-hoc (Nemenyi):** iki modelin ortalama rank'leri **critical difference**'tan daha fazla farklıysa modeller farklıdır: $CD = q_\alpha \sqrt{k(k+1)/(6N)} = 2,343 \times \sqrt{12/36} = $ **1,35**.
  - B vs A: 1,67 > 1,35, farklı.
  - B vs C ve C vs A: 0,83'er, ayırt edilemiyor.
- **Sonuç:** "Model B 6 veri setinin 5'inde en iyi ve A'dan anlamlı şekilde daha iyi. Sadece 6 veri setiyle B'nin C'yi geçtiğini iddia edemeyiz." Bunun alışılmış görseli bir **critical difference diagram**'dır.

> **Gerçek hayatta:** ML makalelerindeki benchmark tabloları ("yöntemimiz 12 veri setinde 5 baseline'a karşı") tam olarak böyle analiz edilmelidir. Accuracy'lerin ortalamasını almak tek bir kolay veri setinin her şeyi belirlemesine izin verir; her çift için ayrı t-test yapmak da false positive'leri şişirir.

## Çözümlü örnek 6: iki örneklem Kolmogorov-Smirnov

İki şehirde teslimat süreleri, şehir başına 50 teslimat. A şehri: ortalama 29,7 dk, SD 3,1. B şehri: ortalama 29,7 dk, SD 10,1. Median'lar 29,6 ve 29,4.

- $H_0$: iki şehrin teslimat süreleri aynı dağılımdan geliyor (şekil ne olursa olsun). $H_1$: dağılımlar bir yerde farklı (merkez, yayılım ya da şekil).
- **Test istatistiği:** $D = \max_x |F_A(x) - F_B(x)|$, iki **ECDF** (empirical CDF) arasındaki en büyük dikey boşluk. Burada $D$ = **0,32**: 23. dakikada, tamamlanmış teslimatların oranı B şehrinde A şehrinden 32 yüzde puan daha yüksek.
- **p-value:** **0,012**. Mann-Whitney 0,71, Welch t 0,97 veriyor: ikisi de sadece merkeze bakıyor.
- **Karar:** $H_0$ reddedilir.
- **Sonuç:** "Tipik süre aynı, güvenilirlik çok farklı: B şehrinde birçok teslimat çok daha hızlı, birçoğu da çok daha yavaş."

<!-- fig:ks2 -->

> **Gerçek hayatta:** KS, ML monitoring'in temel aletlerinden biridir: bir feature'ın training verisindeki dağılımını production'daki dağılımıyla karşılaştırmak (**data drift**). Çok büyük n'de çok küçük drift'leri bile yakalar; bu yüzden sadece p'ye değil, D'ye (effect size) de bak.

## Çözümlü örnek 7: Spearman ve Kendall korelasyonu

Bir oyunda her seviye için gereken XP iki katına çıkıyor: seviye 1 için 2 XP, seviye 2 için 4, …, seviye 10 için 1.024.

- **Pearson** r = **0,80**: noktaların **düz bir çizgiye** ne kadar yakın olduğunu ölçer, üstel bir eğri de düz çizgi değildir.
- **Spearman** ρ = **1,00**: **rank**'ler üzerinde hesaplanmış Pearson'dır, yani **monotonluğu** ölçer ("x artınca y hep artıyor mu?"). Burada hep artıyor.
- **Kendall** τ = **1,00**: bütün seviye çiftlerinden, iki değişkende aynı sırada olanların oranı eksi ters sırada olanların oranı. Her çift uyumlu.

Spearman için hipotez testi: $H_0$: $\rho_s = 0$ (monoton ilişki yok). $H_1$: $\rho_s \ne 0$. n = 10 ve ρ = 1 ile p pratikte 0. Reddet: XP seviyeyle artıyor.

| Katsayı | Neyi ölçer | Outlier'a dayanıklı mı | Ne zaman seçilir (örnek) |
|---|---|---|---|
| Pearson r | Doğrusal ilişki | Hayır | Boy ve kilo |
| Spearman ρ | Monoton ilişki | Evet | Gelir ve ev büyüklüğü (artıyor ama yavaşlıyor) |
| Kendall τ | Uyumlu çiftlerin payı | Evet; küçük n ve çok tie'da daha iyi davranır | İki jürinin 8 şarabı sıralaması |

> **Gerçek hayatta:** Öneri ve arama sistemlerinde Kendall τ ve Spearman ρ iki **sıralamayı** karşılaştırır: "yeni model bu ürünleri kullanıcıların gerçekten tercih ettiği sırayla mı diziyor?" (Ranking metrics konusuna da bak.)

## Permutation test ve bootstrap

Rank testleri aslında özel permutation testleridir: $H_0$ altında grup etiketleri yer değiştirebilir, yani onları karıştırabilirsin. **Permutation test** bunu doğrudan, herhangi bir istatistikle yapar (ortalama farkı, median farkı, 90. percentile, bir modelin AUC'si):

1. İstatistiği gerçek veride hesapla.
2. Etiketleri binlerce kez karıştır ve her seferinde yeniden hesapla.
3. p = gerçek değer kadar ya da ondan daha uç çıkan karıştırmaların oranı.

Örnek: bootstrap konusundaki eski ve yeni ödeme sayfası; orada 2.000 karıştırma p-value'yu doğrudan verdi. **Bootstrap** ise farklı bir soruya cevap verir: tahminim ne kadar belirsiz, yani p-value yerine bir CI. İkisi de **dağılım varsayımı istemez**, ama ikisi de **independent** gözlem ister (ya da tasarıma uygun bir karıştırma, örneğin çiftlerin içinde karıştırmak).

> **Gerçek hayatta:** "Yeni modelin AUC'si aynı test setinde eskisinden gerçekten daha mı iyi?" Paired permutation test (her test satırında iki modelin tahminlerini rastgele yer değiştir) AUC'nin standard error'ı için hiçbir formüle ihtiyaç duymadan bunu cevaplar.

## Power: ne kadar kaybedersin?

**Asymptotic relative efficiency** (ARE), iki testin aynı güce ulaşmak için kaç gözleme ihtiyaç duyduğunu karşılaştırır:

| Verinin gerçek şekli | Mann-Whitney vs t-test (ARE) | Anlamı |
|---|---|---|
| Normal | **0,955** | Mann-Whitney yaklaşık %5 daha fazla veri ister. Küçük bir bedel. |
| Uniform | 1,0 | Eşit |
| Logistic (hafif kalın kuyruk) | 1,10 | Mann-Whitney daha iyi |
| Double exponential (Laplace) | 1,5 | Mann-Whitney 1/3 daha az veriyle aynı gücü verir |
| Kalın kuyruk / outlier (t3, kontaminasyon) | 1'den çok büyük | t-test gücünün çoğunu kaybedebilir |
| Herhangi bir şekil | **asla 0,864'ün altında değil** | Mann-Whitney hiçbir zaman çok daha kötü değil |

Yani eski "non-parametric testler daha zayıftır" tavsiyesi büyük ölçüde yanlış: en fazla biraz daha zayıflar, çoğu zaman çok daha güçlüler. İstisna **sign test**'tir (normal veride t-test'e göre ARE 0,64), çünkü büyüklükleri atar. Yukarıdaki laboratuvarda dene: her şekil için "1000 kez tekrarla"yı çalıştır.

## ML'de nerede karşına çıkar

| Yer | Test | Neden |
|---|---|---|
| Modelleri birçok veri setinde karşılaştırmak | Friedman + Nemenyi, iki model için Wilcoxon signed-rank | Veri setlerinin zorluğu farklı; skorlar normal değil |
| İki modeli tek veri setinde karşılaştırmak | Örnek başına loss'lar üzerinde Wilcoxon ya da paired permutation test; iki classifier'ın hataları için **McNemar** | Örnek başına hatalar eşleştirilmiş ve hiç normal değil |
| Data drift monitoring | İki örneklem KS (ayrıca PSI, monitoring konusuna bak) | Bir feature'ın dağılımındaki her türlü değişimi yakalar |
| Feature selection / ön eleme | Spearman korelasyonu, feature ile target arasında Mann-Whitney / Kruskal-Wallis | Çarpıklığa ve outlier'a dayanıklı; monoton doğrusal olmayan ilişkileri yakalar |
| AUC | **AUC = U / (n₁n₂)** | ROC AUC, Mann-Whitney istatistiğinin **ta kendisidir**: P(rastgele bir pozitifin skoru > rastgele bir negatifin skoru) |
| Ranking / öneri değerlendirmesi | Kendall τ, Spearman ρ | Tahmin edilen sıralamayı gerçek sıralamayla karşılaştırır |

> **Gerçek hayatta:** Her classification raporunda gördüğün ROC AUC, kılık değiştirmiş Mann-Whitney U'dur. AUC = 0,84 şu demek: rastgele bir pozitif ve rastgele bir negatif seç; model %84 ihtimalle pozitife daha yüksek skor verir.

## Problemler ve çözümleri

**1. Şekiller farklıyken Mann-Whitney'den "median'lar farklı" diye raporlamak.**
- *Fark et:* iki grubun yayılımı ya da çarpıklığı açıkça farklı (boxplot ya da ECDF'e bak).
- *Çöz:* probability of superiority ya da rank-biserial r raporla. Gerçekten median'larla ilgileniyorsan, **median farkı** için bootstrap CI ya da quantile regression kullan.
- *Örnek:* KS örneğindeki şehirler: median'lar eşit, yayılımlar çok farklı.

**2. Eşleştirilmiş veride Mann-Whitney kullanmak.**
- *Fark et:* aynı birimler iki grupta da var.
- *Çöz:* Wilcoxon signed-rank (ya da sign test).
- *Örnek:* 8 uygulama kullanıcısı: eşleştirmesiz Mann-Whitney eşleşmeyi görmezden gelir ve gücün çoğunu kaybeder.

**3. Kruskal-Wallis + Dunn yerine çok sayıda ikili Mann-Whitney testi.**
- *Fark et:* 5 grupla biri 10 ayrı test yapıyor ve p < 0,05 olan herhangi birini raporluyor.
- *Çöz:* önce Kruskal-Wallis, sonra düzeltmeli Dunn (Bonferroni, Holm ya da FDR).
- *Örnek:* %5'te 10 bağımsız testte en az bir false positive olasılığı 1 − 0,95¹⁰ ≈ %40.

**4. Tie'ları görmezden gelmek.**
- *Fark et:* ordinal ölçekler ya da yuvarlanmış veri (çok sayıda eşit değer).
- *Çöz:* ortalama rank'ler ve tie düzeltmeli istatistik kullan (scipy ikisini de varsayılan olarak yapar). Çok fazla tie varsa ordinal bir model düşün (ordinal logistic regression).

**5. "Non-parametric" demeyi "varsayımsız" sanmak.**
- *Fark et:* "bağımsız" bir testte aynı kullanıcıdan tekrarlı ölçümler; time series.
- *Çöz:* independence hâlâ gerekli. Birim başına topla ya da blokların içinde karıştır (çiftler, kullanıcılar, günler).

**6. Çok büyük n ile KS testini drift alarmı olarak kullanmak.**
- *Fark et:* her feature her gün p < 0,001 ile "drift" ediyor.
- *Çöz:* p'ye göre değil, önceden seçilmiş bir eşikle effect size'a (D, PSI) göre alarm ver.

## Python

```python
import numpy as np
from scipy import stats

# Mann-Whitney U (iki bağımsız grup)
A = [2.1, 3.5, 1.8, 4.0, 2.6, 3.1, 48]
B = [4.2, 5.1, 3.9, 6.3, 4.8, 5.5, 7.0]
res = stats.mannwhitneyu(A, B, alternative='two-sided')   # U = 8, p = 0.038 (exact)
print(res, 'P(B > A) =', 1 - res.statistic / (len(A) * len(B)))

# Wilcoxon signed-rank ve sign test (eşleştirilmiş)
pre = np.array([31, 25, 40, 22, 35, 28, 30, 26])
post = np.array([36, 27, 45, 21, 41, 30, 38, 29])
print(stats.wilcoxon(post, pre))                     # W = 1, p = 0.016
k = int((post > pre).sum())
print(stats.binomtest(k, n=len(pre), p=0.5))         # sign test: p = 0.070

# Kruskal-Wallis (+ Dunn için: pip install scikit-posthocs)
s1 = [4, 5, 4, 3, 5, 4, 5]; s2 = [3, 2, 3, 4, 2, 3, 3]; s3 = [4, 3, 5, 4, 4, 3, 4]
print(stats.kruskal(s1, s2, s3))                     # H = 9.00, p = 0.011
# import scikit_posthocs as sp; sp.posthoc_dunn([s1, s2, s3], p_adjust='bonferroni')

# Friedman: satırlar = veri setleri, sütunlar = modeller
acc = np.array([[.81, .84, .83], [.72, .75, .71], [.90, .93, .91],
                [.66, .70, .69], [.78, .80, .79], [.85, .86, .88]])
print(stats.friedmanchisquare(*acc.T))               # chi2 = 8.33, p = 0.016
print(stats.rankdata(-acc, axis=1).mean(axis=0))     # ortalama rank'ler 2.83, 1.17, 2.00

# İki örneklem KS
rng = np.random.default_rng(4)
a = rng.normal(30, 3, 50); b = rng.normal(30, 10, 50)
print(stats.ks_2samp(a, b))

# Spearman ve Kendall
lvl = np.arange(1, 11); xp = 2.0 ** lvl
print(stats.pearsonr(lvl, xp)[0], stats.spearmanr(lvl, xp)[0], stats.kendalltau(lvl, xp)[0])

# Herhangi bir istatistikle permutation test (burada: median farkı)
def med_diff(x, y): return np.median(x) - np.median(y)
print(stats.permutation_test((A, B), med_diff, n_resamples=10000).pvalue)
```

## Sık yapılan hatalar

- **"Mann-Whitney median'ları karşılaştırır."** Sadece şekiller aynıysa.
- **Eşleştirilmiş veride eşleştirmesiz test kullanmak** (Wilcoxon signed-rank yerine Mann-Whitney).
- **Rank testlerinin çok daha zayıf olduğunu sanmak.** En kötü durumda yaklaşık %14 daha az verimli, çoğu zaman çok daha güçlü.
- **Kruskal-Wallis yapıp durmak**, hangi grupların farklı olduğunu bulacak bir post-hoc test olmadan.
- **Accuracy'lerin veri setleri üzerinden ortalamasını almak**, Friedman/Nemenyi sıralama yaklaşımı yerine.
- **Independence varsayımını unutmak**; o hâlâ geçerli.

## Kendini test et

<details><summary><b>1. Sipariş tutarları (TL) üzerinde t-test p = 0,30, Mann-Whitney p = 0,004 veriyor. Hangisine güvenirsin, neyi raporlarsın?</b></summary>

Önce veriye bak. Bu kadar büyük bir fark genelde birkaç dev siparişin ortalamaları ve SD'leri şişirdiği anlamına gelir. Mann-Whitney, bir grubun sistematik olarak daha büyük siparişler verme eğiliminde olduğunu gösteriyor. Bunu probability of superiority ile raporla. İş sorusu **ciro** ile ilgiliyse (ortalama gerçekten önemliyse), büyük siparişleri atmak yerine ortalama farkı için bootstrap CI kullan.
</details>

<details><summary><b>2. 4 ML modelini 10 veri setinde karşılaştırıyorsun. Model D en yüksek ortalama accuracy'ye sahip, bunun büyük kısmı da 15 puan farkla kazandığı tek bir veri setinden geliyor. Friedman testi ne katar?</b></summary>

Friedman modelleri her veri setinin içinde sıralar, yani tek bir büyük galibiyet sadece "bir veri setinde 1. rank" sayılır. D diğer 9 veri setinde vasatsa ortalama rank'i en iyi olmaz, Nemenyi critical difference'ı da gerçekten önde olan bir model olup olmadığını gösterir. Böylece tek bir kolay ya da tuhaf veri setinin sonucu belirlemesi engellenir.
</details>

<details><summary><b>3. ROC AUC neden Mann-Whitney istatistiğiyle aynı şeydir?</b></summary>

Mann-Whitney U, bütün (pozitif, negatif) çiftleri üzerinde pozitifin daha yüksek skor aldığı durumları sayar (tie'lar yarım sayılır). Bunu çift sayısına bölmek P(rastgele bir pozitifin skoru > rastgele bir negatifin skoru) verir; bu da tam olarak AUC'dir. Yani AUC'yi 0,5'e karşı test etmek, iki sınıfın skorları üzerinde bir Mann-Whitney testidir.
</details>

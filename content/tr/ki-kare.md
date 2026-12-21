## Bu konu neden var?

t-test ve akrabaları sayıların **ortalamalarını** karşılaştırır. Ama gerçek verinin çoğu sayı değil, **kategori**dir: birinin hangi kahveyi sipariş ettiği, hangi reklam kanalından geldiği, uygulamanın çöküp çökmediği, bir faturanın hangi basamakla başladığı. Kategoriler için sadece **sayabilirsin**. **Chi-square** ($\chi^2$) testleri sayımlar hakkında tek bir soruya cevap verir: *gördüğüm sayılar, ilginç hiçbir şey olmasaydı bekleyeceğim sayılara yakın mı?*

$$\chi^2 = \sum_{\text{hücreler}} \frac{(O - E)^2}{E}$$

$O$ gözlenen sayı, $E$ ise $H_0$ altında beklenen sayı. Her hücre "beklenene göre ölçeklenmiş, karesi alınmış sürpriz" ekler. 10'luk bir fark, 5 beklenirken çok şey ifade eder; 1.000 beklenirken neredeyse hiçbir şey.

Bu sayfadaki aile, her biri kendi çözümlü örneğiyle: **goodness of fit** (tek bir kategorik değişken verilen bir dağılıma uyuyor mu?), **test of independence** (iki kategorik değişken ilişkili mi?), **test of homogeneity** (birkaç grubun oranları aynı mı?), **Fisher's exact test** (küçük örneklemler) ve **McNemar testi** (eşleştirilmiş evet/hayır verisi, örneğin aynı test setinde iki classifier). Yanlarında effect size ve "fark nerede?" sorusunun cevabı (residual'lar) da var.

> **Gerçek hayatta:** Bir fırın ekmek, kruvasan ve pastayı 50 : 30 : 20 oranında satmayı bekliyor. Bugün 120, 40 ve 40 sattı (200 ürün). Beklenen: 100, 60, 40. Ekmek 20 fazla, kruvasan 20 eksik, pasta tam yerinde. Chi-square "bu normal bir gün mü, yoksa bir şey mi değişti?" sorusunu tek bir sayıya çevirir.

## Chi-square dağılımı nereden geliyor?

$Z_1, \dots, Z_k$ bağımsız standart normal ise $Z_1^2 + \dots + Z_k^2$, $k$ **degrees of freedom** (df) ile chi-square dağılımına uyar. Yeterli veriyle her $(O - E)/\sqrt{E}$ kabaca standart normal gibi davranır, karelerinin toplamı da kabaca chi-square olur.

Neden "hücre sayısı" değil de "degrees of freedom"? Çünkü toplamlar sabit: 6 zar sayısının 5'ini ve toplamı bilirsen 6.'sı belli olur. Sadece 5 sayı serbesttir. Chi-square dağılımının ortalaması df'ye eşittir, yani df'den çok büyük bir $\chi^2$ şüphelidir.

| Test | df |
|---|---|
| k kategorili goodness of fit | k − 1 (veriden tahmin ettiğin her parametre için 1 daha eksilt) |
| Independence / homogeneity, r × c tablo | (r − 1)(c − 1) |
| McNemar | 1 |

## Çözümlü örnek 1: goodness of fit, zar adil mi?

Bir zar 600 kez atılıyor: 1'den 6'ya kadar yüzler için 111, 90, 81, 102, 124, 92.

- $H_0$: zar adil, her yüzün olasılığı 1/6. $H_1$: en az bir yüzün olasılığı farklı.
- **Beklenen:** yüz başına 600 / 6 = 100.
- **Test istatistiği:** $(O-E)^2/E$ katkıları 1,21; 1,00; 3,61; 0,04; 5,76 ve 0,64, yani $\chi^2$ = **12,26**, df = 6 − 1 = 5.
- **p-value:** **0,031**.
- **Karar:** %5'te $H_0$ reddedilir.
- **Sonuç:** "Zar büyük ihtimalle adil değil. Kanıtın çoğu 5. yüzden (124 atış, 24 fazla) ve 3. yüzden (81, 19 eksik) geliyor."

> **Gerçek hayatta:** Zarlarını ve rulet çarklarını kontrol eden bir kumarhane, "%1 efsanevi eşya düşme oranı"nın gerçekten %1 olup olmadığına bakan bir oyun stüdyosu ve hataların 5 vardiyaya eşit dağılıp dağılmadığını kontrol eden bir kalite mühendisi goodness of fit testi yapıyor.

## Çözümlü örnek 2: goodness of fit, Benford yasası ve sahte faturalar

Gerçek dünyadaki birçok tutar koleksiyonunda ilk basamak uniform değildir: yaklaşık %30,1'i 1 ile, %17,6'sı 2 ile, … ve sadece %4,6'sı 9 ile başlar (**Benford yasası**, $P(d) = \log_{10}(1 + 1/d)$). Sayı uyduran insanlar ise basamakları eşit dağıtma eğilimindedir.

Bir denetçi, bir çalışanın masraf beyanlarından 300 fatura alıyor.

- $H_0$: ilk basamaklar Benford yasasına uyuyor. $H_1$: uymuyor.
- **Beklenen sayılar:** 300 × (0,301; 0,176; 0,125; …; 0,046) = 90,3; 52,8; 37,5; 29,1; 23,8; 20,1; 17,4; 15,3; 13,7.
- **Gerçek defter** (95, 49, 41, 26, 26, 18, 19, 13, 13): $\chi^2$ = 2,15, df = 8, p = 0,98. Olağandışı bir şey yok.
- **Şüpheli defter** (31, 36, 33, 35, 34, 32, 33, 34, 32): $\chi^2$ = **118,5**, df = 8, p ≈ 7 × 10⁻²². Sadece 1 basamağı 39,0 ekliyor (90 beklenirken 31 görülmüş), 9 basamağı 24,3 ekliyor.
- **Karar:** ikinci defter için $H_0$ reddedilir.
- **Sonuç:** "Bu tutarlar doğal olarak oluşan sayılar gibi davranmıyor. Bu, faturaları elle incelemek için bir sebep; fraud'un kanıtı değil."

<!-- fig:benford -->

> **Gerçek hayatta:** Vergi daireleri, denetçiler ve seçim analistleri verileri Benford testiyle tarar. Dar ve sabit aralıklı sayılarda işe yaramaz (yaşlar, telefon numaraları, hepsi 10 ile 20 arasında olan fiyatlar); önce Benford'un geçerli olması gerekip gerekmediğini kontrol et.

## Çözümlü örnek 3: test of independence, cinsiyet ve kahve

Bir kafe 880 siparişi kaydediyor:

| | Latte | Espresso | Cappuccino | Toplam |
|---|---|---|---|---|
| Erkek | 80 (105) | 80 (75) | 60 (40) | 220 |
| Kadın | 340 (315) | 220 (225) | 100 (120) | 660 |
| Toplam | 420 | 300 | 160 | 880 |

Parantez içindekiler, cinsiyet ile kahve tercihi ilişkisiz olsaydı **beklenen** sayılar: $E = \dfrac{\text{satır toplamı} \times \text{sütun toplamı}}{N}$. Örneğin erkek ve latte: 220 × 420 / 880 = 105. Mantığı şu: müşterilerin %25'i erkek ve 420 latte satıldı; ilişki yoksa bu lattelerin %25'i erkeklere gider.

- $H_0$: cinsiyet ve kahve tercihi bağımsız. $H_1$: ilişkili.
- **Test istatistiği:** $\chi^2$ = **21,71**, df = (2 − 1)(3 − 1) = 2.
- **p-value:** **0,00002**. **Karar:** $H_0$ reddedilir.
- **Fark nerede?** **Standardized residual**'lar $(O - E)/\sqrt{E}$ bunu söyler: erkek ve cappuccino **+3,16** (40 beklenirken 60 görülmüş), erkek ve latte **−2,44**. Yaklaşık ±2'nin dışındaki değerler göze batar. N(0, 1)'e daha tam uyan **adjusted residual**'lar cappuccino için ±4,0, latte için ±3,9.
- **Ne kadar güçlü?** **Cramér's V** $= \sqrt{\chi^2 / (N \cdot (\min(r, c) - 1))} = \sqrt{21,71 / 880} = $ **0,16**: zayıf bir ilişki.
- **Sonuç:** "Kahve tercihi cinsiyete göre farklı; bunun başlıca sebebi, erkeklerin genel desene göre daha çok cappuccino ve daha az latte sipariş etmesi. İlişki gerçek ama zayıf: tek başına cinsiyet bir sipariş hakkında pek az şey söyler."

**Aynı oranlar, daha küçük örneklem:** her sayıyı 10'a böl (8, 8, 6 / 34, 22, 10). Oranlar aynı, V de aynı (0,16), ama artık $\chi^2$ = 2,17 ve p = 0,34. p-value, effect size ile örneklem büyüklüğünü birbirine karıştırır. Yanında V'yi (ya da oranları) da raporla. Aşağıdaki "örneklem büyüklüğü" kaydırıcısıyla dene.

<!-- sim:chilab -->

> **Gerçek hayatta:** "Churn, abonelik planıyla ilişkili mi?", "Destek talebinin türü bölgeyle ilişkili mi?", "Ürün iadeleri kargo firmasıyla ilişkili mi?" İki kategorik değişkenin çapraz tabloları iş raporlarının her yerinde; test of independence ve residual'lar hangi hücrelerin önemli olduğunu söyler.

## Çözümlü örnek 4: test of homogeneity, üç reklam kanalı

Hesap, test of independence ile aynı. Farklı olan **tasarım**: burada grup büyüklüklerini önceden sabitledik (her kanaldan 500 ziyaretçi) ve oranları gruplar arasında karşılaştırıyoruz.

| Kanal | Satın aldı | Almadı | Conversion |
|---|---|---|---|
| Instagram | 48 | 452 | %9,6 |
| Google | 30 | 470 | %6,0 |
| E-mail | 62 | 438 | %12,4 |

- $H_0$: üç kanalın conversion oranı aynı, $p_1 = p_2 = p_3$. $H_1$: en az biri farklı.
- **Test istatistiği:** $\chi^2$ = **12,16**, df = (3 − 1)(2 − 1) = 2.
- **p-value:** **0,0023**. **Karar:** $H_0$ reddedilir.
- **Nerede?** "Satın aldı" için residual'lar Google **−2,44**, e-mail **+2,24**; Instagram genel orana yakın (+0,20).
- **Effect size:** Cramér's V = 0,09, küçük. Ama pazarlamada %6'ya karşı %12,4 conversion büyük bir iş farkıdır. "Küçük" bağlama göre değişir.
- **Sonuç:** "Conversion kanallar arasında aynı değil: e-mail, Google'dan yaklaşık iki kat iyi dönüşüyor. Hangi çiftlerin farklı olduğunu söylemek için çoklu karşılaştırma düzeltmeli ikili testlerle devam et (ANOVA konusuna bak)."

> **Gerçek hayatta:** 4 banner tasarımının tıklama oranlarını, 3 tedarikçinin hata oranlarını ya da bir kredi modelinin yaş grupları arasındaki onay oranlarını (bir **fairness** kontrolü) karşılaştırmak hep homogeneity testidir.

## Çözümlü örnek 5: Fisher's exact test, küçük örneklemler

Bir QA ekibi iki uygulama sürümünü test ediyor: A sürümü 12 test edicinin 1'inde, B sürümü 11 test edicinin 7'sinde çöktü.

| | Çöktü | Çökmedi |
|---|---|---|
| Sürüm A | 1 | 11 |
| Sürüm B | 7 | 4 |

"Çöktü" sütunundaki beklenen sayılar 4,2 ve 3,8, yani **5'in altında**. Bu kadar küçük beklenen sayılarla chi-square yaklaşımı güvenilmezdir. **Fisher's exact test** bunun yerine aynı satır ve sütun toplamlarına sahip her tablonun kesin olasılığını hesaplar (bir **hypergeometric** hesap: "8 çökme bu 23 test ediciye rastgele dağılsaydı, bu kadar dengesiz bir dağılım ne kadar olası olurdu?").

- $H_0$: çökme olasılığı iki sürümde aynı. $H_1$: farklı.
- **p-value:** Fisher exact p = **0,0094**. (Yates düzeltmeli chi-square 0,019 verirdi. Burada çok uzak değil, ama bu kadar küçük beklenen sayılarla güvenilmemeli.)
- **Karar:** $H_0$ reddedilir.
- **Sonuç:** "B sürümü çok daha sık çöküyor (%64'e karşı %8). Sadece 23 test ediciyle bile bunun şans olması pek olası değil. B'nin yayınını durdur."

**Pratik kural:** bütün beklenen sayılar en az 5 ise chi-square kullan (bazıları hücrelerin %80'inin ≥ 5 olmasına ve hiçbirinin 1'in altında olmamasına izin verir). Değilse 2 × 2 tablolar için Fisher kullan; daha büyük tablolarda kategorileri birleştir ya da exact veya Monte Carlo test kullan.

> **Gerçek hayatta:** Küçük gruplarda nadir olaylar: erken bir ilaç denemesinde yan etkiler, 20 kullanıcılı bir beta testte bir bug, küçük bir şubede fraud. Sayılar küçükse varsayılan seçim Fisher testidir.

## Çözümlü örnek 6: McNemar testi, aynı test setinde iki classifier

İki görüntü classifier'ı **aynı** 200 test görüntüsünde değerlendiriliyor. Model A'nın accuracy'si %87,5, model B'ninki %82,5. A gerçekten daha mı iyi? İki accuracy bağımsız değil (aynı görüntüler), yani iki accuracy üzerinde chi-square yanlış olur. McNemar sadece modellerin **anlaşamadığı** görüntülere bakar:

| | B doğru | B yanlış |
|---|---|---|
| **A doğru** | 160 | **15** |
| **A yanlış** | **5** | 20 |

İkisinin anlaştığı 180 görüntü, hangi modelin daha iyi olduğu hakkında hiçbir şey söylemez. Sadece 15 + 5 = 20 anlaşmazlık sayılır.

- $H_0$: modeller anlaşamadığında, doğru olanın hangisi olduğu eşit olasılıklı (beklenen değerde $b = c$). $H_1$: modellerden biri anlaşmazlıkları daha sık kazanıyor.
- **Test istatistiği:** $\chi^2 = \dfrac{(|b - c| - 1)^2}{b + c} = \dfrac{(15 - 5 - 1)^2}{20} = $ **4,05**, df = 1 (continuity correction ile).
- **p-value:** **0,044**. Exact versiyon (20'de 5'in 0,5'e karşı binomial testi) 0,041 veriyor.
- **Karar:** %5'te $H_0$ reddedilir.
- **Sonuç:** "Model A daha iyi: modellerin anlaşamadığı 20 görüntünün 15'inde A haklı. Ama kanıt orta düzeyde; biraz farklı bir test setiyle sonuç değişebilir."

> **Gerçek hayatta:** Aynı denekler üzerinde her türlü "önce ve sonra" evet/hayır verisi: aynı müşterilerin bir kampanyadan önceki ve sonraki görüşü, aynı hastaların iki farklı tanı yöntemiyle test sonucu, aynı e-postaların eski ve yeni spam filtresiyle sınıflandırılması.

## Chi-square ailesine toplu bakış

Her biri, ne zaman kullanılacağına dair bir örnekle:

| Test | Soru | Veri | Örnek |
|---|---|---|---|
| Goodness of fit | Tek bir kategorik değişken verilen bir dağılıma uyuyor mu? | Tek değişken, kategori başına sayılar | Adil zar; Benford; "destek çağrıları hafta içi günlere eşit dağılıyor mu?" |
| Independence | İki kategorik değişken ilişkili mi? | Tek örneklem, iki değişken | Cinsiyet × kahve tercihi |
| Homogeneity | Birkaç grubun dağılımı aynı mı? | Sabit büyüklükte birkaç örneklem, tek değişken | 3 reklam kanalının conversion'ı |
| Fisher's exact | Independence ile aynı, küçük sayılar için | 2 × 2 tablo, beklenen sayılar < 5 | 23 kişilik bir beta testte çökmeler |
| McNemar | Eşleştirilmiş evet/hayır sonuçları değişti mi? | Aynı denekler iki kez ölçülmüş | Tek test setinde iki classifier |
| Cochran-Armitage trend | Bir oran **sıralı** gruplar boyunca artıyor mu? | Sıralı gruplar × evet/hayır | 5 kredi skoru bandında temerrüt oranı |
| Variance için chi-square testi | Bir variance verilen bir değere eşit mi? | Tek sayısal örneklem (normality varsayar) | Dolum hacminin SD'si 2 ml şartnamesi içinde mi? |

## ML'de nerede karşına çıkar

| Yer | Kullanım |
|---|---|
| **Feature selection** | `SelectKBest(chi2)`, negatif olmayan feature'ları (kelime sayıları, one-hot kategoriler) sınıfla aralarındaki chi-square istatistiğine göre sıralar. Metin sınıflandırmada yaygın. |
| **Kategorik EDA** | Her kategorik feature'ın target ile çapraz tablosu, Cramér's V'ye göre sıralı |
| **Classifier karşılaştırma** | Aynı test setinde McNemar |
| **Calibration** | Hosmer-Lemeshow testi tahmin edilen olasılıkları bin'lere ayırır ve her bin'de gözlenen ve beklenen pozitifleri karşılaştırır (bir goodness of fit testi) |
| **Fairness** | Onay ya da hata oranlarının gruplar arasında homojenliği |
| **Drift** | Bir kategorik feature'ın training ve production'daki dağılımını karşılaştıran chi-square ya da PSI |
| **Decision tree'ler** | CHAID algoritması split'leri chi-square testleriyle seçer |

## Problemler ve çözümleri

**1. Sayılar yerine yüzde ya da ortalama kullanmak.**
- *Fark et:* tabloda %9,6, %6,0, … ya da ortalamalar var.
- *Çöz:* chi-square ham **sayılar** ister. Tabloyu her hücredeki kişi sayısından yeniden kur.
- *Örnek:* 500'er kişiden gelen "%9,6'ya karşı %6,0", aynı yüzdelerin 50'şer kişiden gelmesinden çok farklı bir kanıttır.

**2. Küçük beklenen sayılar.**
- *Fark et:* herhangi bir beklenen sayı < 5 (yukarıdaki simülasyon uyarır).
- *Çöz:* Fisher's exact test (2 × 2), nadir kategorileri birleştir, ya da Monte Carlo / exact test kullan.

**3. Bağımsız olmayan gözlemler.**
- *Fark et:* aynı kişi birkaç kez görünüyor (müşteri başına birkaç sipariş, kullanıcı başına birkaç oturum).
- *Çöz:* kişi başına bir satır (örneğin en sık seçimi), eşleştirilmiş veri için McNemar, ya da random effect'li bir model.

**4. "Anlamlı"da durup nerede ve ne kadar olduğunu söylememek.**
- *Fark et:* rapor "χ² = 21,7, p < 0,001, ilişki var" diyor, başka bir şey demiyor.
- *Çöz:* Cramér's V (ya da CI'lı oranlar) ekle ve residual'ı büyük hücreleri göster.

**5. Dev bir N ile çok küçük bir p'yi önemli bir bulgu saymak.**
- *Fark et:* N yüz binlerde, V 0,02 civarında.
- *Çöz:* p'ye göre değil, effect size'a ve iş etkisine göre karar ver.

**6. Sıralı kategorileri sırasız gibi ele almak.**
- *Fark et:* "düşük, orta, yüksek" ya da gelir bantları gibi kategoriler; düz chi-square sırayı görmezden gelir.
- *Çöz:* trend testi (Cochran-Armitage), Spearman / Kendall korelasyonu ya da ordinal logistic regression. Sırayı kullandıkları için daha güçlüdürler.

## Python

```python
import numpy as np
from scipy import stats

# 1) Goodness of fit: adil zar
print(stats.chisquare([111, 90, 81, 102, 124, 92]))          # chi2 = 12.26, p = 0.031

# 2) Goodness of fit: Benford
benf = np.log10(1 + 1 / np.arange(1, 10))
fake = np.array([31, 36, 33, 35, 34, 32, 33, 34, 32])
print(stats.chisquare(fake, f_exp=benf * fake.sum()))        # chi2 = 118.5

# 3) Independence + residual'lar + Cramér's V
T = np.array([[80, 80, 60], [340, 220, 100]])
res = stats.chi2_contingency(T)                              # Yates sadece 2x2'de uygulanır
print(res.statistic, res.pvalue, res.dof)                    # 21.71, 0.00002, 2
print((T - res.expected_freq) / np.sqrt(res.expected_freq))  # standardized residual'lar
print(stats.contingency.association(T, method='cramer'))     # 0.157

# 5) Fisher's exact test
print(stats.fisher_exact([[1, 11], [7, 4]]))                 # p = 0.0094

# 6) McNemar (iki classifier, aynı test seti)
from statsmodels.stats.contingency_tables import mcnemar
print(mcnemar([[160, 15], [5, 20]], exact=False, correction=True))   # chi2 = 4.05, p = 0.044
print(mcnemar([[160, 15], [5, 20]], exact=True))                     # p = 0.041

# chi2 ile feature selection (sadece negatif olmayan feature'lar)
from sklearn.feature_selection import SelectKBest, chi2
# X_counts: örneğin bag-of-words matrisi, y: etiketler
# SelectKBest(chi2, k=1000).fit_transform(X_counts, y)
```

## Sık yapılan hatalar

- Sayılar yerine **yüzdeler üzerinde chi-square** yapmak.
- **5'in altındaki beklenen sayıları görmezden gelmek.**
- **Aynı kişiyi birkaç kez saymak.**
- Cramér's V ya da residual'lar olmadan **sadece p raporlamak**.
- İki modelin accuracy'sini McNemar yerine **eşleştirmesiz bir chi-square ile karşılaştırmak**.
- Goodness of fit testinde parametre tahmin edince **df'nin düştüğünü unutmak** (örneğin önce bir Poisson ortalaması fit etmek: df = k − 1 − 1).

## Kendini test et

<details><summary><b>1. Bir churn analizi, N = 400.000 müşteriyle "plan türü × churn" için χ² = 85, p < 0,0001 ve Cramér's V = 0,015 veriyor. Ürün yöneticisine ne söylersin?</b></summary>

İlişki istatistiksel olarak kesin ama pratikte önemsiz. 400.000 müşteriyle çok küçük farklar bile yakalanır. V = 0,015, plan türünün churn hakkında neredeyse hiçbir şey açıklamadığı anlamına gelir. Plan başına churn oranını göster (büyük ihtimalle aralarında bir yüzde puanın kesri kadar fark var) ve daha güçlü etkenler ara.
</details>

<details><summary><b>2. Günlük destek talebi sayısının Poisson dağılımına uyup uymadığını kontrol etmek istiyorsun. λ'yı veriden tahmin ediyor ve sayıları 7 bin'e ayırıyorsun. df nedir?</b></summary>

7 − 1 − 1 = 5. Bir df, sayıların toplama eşit olması gerektiği için; bir df daha, λ aynı veriden tahmin edildiği için kaybedilir.
</details>

<details><summary><b>3. Aynı 1.000 test örneğinde model A'nın accuracy'si %91, model B'ninki %90. Anlaşmazlık tablosunda b = 40 (sadece A doğru) ve c = 30 (sadece B doğru). A anlamlı şekilde daha mı iyi?</b></summary>

McNemar: (|40 − 30| − 1)² / 70 = 81 / 70 = 1,16, df = 1, p ≈ 0,28. Hayır. 1 puanlık accuracy farkı, 40 : 30 bölünmüş 70 anlaşmazlıktan geliyor; bu şansla gayet mümkün. A'nın daha iyi olduğunu iddia etmek için daha fazla test verisine ya da daha büyük bir farka ihtiyacın var.
</details>

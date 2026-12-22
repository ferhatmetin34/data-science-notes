## Bu konu neden var?

t-test **iki** grubu karşılaştırır. Gerçek sorularda çoğu zaman daha fazlası vardır: üç öğretim yöntemi, dört reklam tasarımı, beş tedarikçi, altı hyperparameter ayarı. **ANOVA** (analysis of variance) "bu grup ortalamaları arasında **herhangi** bir fark var mı?" sorusunu **tek** bir testle cevaplar. Ardından **post-hoc testler** hangi grupların farklı olduğunu söyler, **multiple comparison düzeltmeleri** de çok sayıda test yaparken kendini kandırmanı engeller.

> **Gerçek hayatta:** Bir restoran zinciri 15 şubede (5'er şube) üç yeni menü düzeni deniyor ve müşteri başına ortalama harcamayı ölçüyor. A–B, A–C ve B–C'yi üç t-test ile karşılaştırmak cazip. ANOVA soruyu bir kez sorar, ardından Tukey testi hata oranını şişirmeden çiftleri karşılaştırır.

## Neden sadece çok sayıda t-test yapmıyoruz?

α = 0,05'teki her testin %5 yanlış alarm ihtimali var. Birkaç test yapınca ihtimaller birikir. Hiçbir şeyin olmadığı m bağımsız testte **en az bir** false positive olasılığı, yani **family-wise error rate** (FWER):

$$\text{FWER} = 1 - (1 - 0,05)^m$$

- $m$: yapılan test sayısı; 0,05: her testin anlamlılık düzeyi (α); FWER: en az bir yanlış alarm olasılığı.

| Grup | İkili test | Düzeltmesiz FWER |
|---|---|---|
| 3 | 3 | %14 |
| 5 | 10 | %40 |
| 10 | 45 | %90 |

10 grupla ve hiçbir gerçek fark yokken neredeyse kesin olarak bir şey "bulursun". ANOVA bütün grupları tek seferde %5'te test eder.

## Fikir: sinyal bölü gürültü

ANOVA verinin toplam değişkenliğini iki parçaya ayırır:

$$\underbrace{\sum (x - \bar x)^2}_{SS_{\text{total}}} = \underbrace{\sum_g n_g (\bar x_g - \bar x)^2}_{SS_{\text{between}}\ (\text{sinyal})} + \underbrace{\sum_g \sum_i (x_{gi} - \bar x_g)^2}_{SS_{\text{within}}\ (\text{gürültü})}$$

- $x_{gi}$: $g$ grubundaki $i$'nci değer; $\bar x_g$: $g$ grubunun ortalaması; $n_g$: grubun büyüklüğü; $\bar x$: bütün verinin ortalaması.

- **Gruplar arası (between):** grup ortalamalarının genel ortalamadan ne kadar uzak olduğu. Yöntemler farklıysa bu büyüktür.
- **Grup içi (within):** tek tek noktaların kendi grup ortalamasından ne kadar uzak olduğu. Bu, yöntemle ilgisi olmayan gürültüdür.

Her birini kendi degrees of freedom'ına bölmek **mean square**'leri verir; oranları da **F istatistiğidir**:

$$F = \frac{MS_{\text{between}}}{MS_{\text{within}}} = \frac{SS_{\text{between}}/(k-1)}{SS_{\text{within}}/(N-k)}$$

- $k$: grup sayısı; $N$: toplam gözlem sayısı; $k - 1$ ve $N - k$: iki parçanın degrees of freedom'ları.

$H_0$ doğruysa (bütün gerçek ortalamalar eşitse) iki mean square de aynı gürültü variance'ını tahmin eder ve F 1 civarında olur. Büyük bir F, grup ortalamalarının tek başına gürültünün açıklayabileceğinden daha fazla dağıldığı anlamına gelir.

<!-- sim:anovalab -->

> **Gerçek hayatta:** Üç radyonun çaldığı gürültülü bir oda düşün. Farklı şarkılar çalıp çalmadıklarını bilmek istiyorsun. "Between", şarkıların birbirinden ne kadar farklı duyulduğu; "within", odadaki cızırtı ve konuşmalar. Şarkılar cızırtıdan açıkça **daha fazla** farklıysa ancak o zaman "farklı şarkılar" diyebilirsin. O oran F'dir.

## Çözümlü örnek 1: elle one-way ANOVA

Üç yöntemle öğretilen öğrencilerin sınav puanları (5'er öğrenci):

| Yöntem | Puanlar | Ortalama | $\sum (x - \bar x_g)^2$ |
|---|---|---|---|
| A (ders anlatımı) | 82, 85, 88, 75, 80 | 82 | 98 |
| B (video) | 70, 72, 68, 75, 65 | 70 | 58 |
| C (proje) | 85, 90, 88, 92, 95 | 90 | 58 |

Genel ortalama: 80,67.

- $H_0$: $\mu_A = \mu_B = \mu_C$ (yöntem ortalama puanı değiştirmiyor). $H_1$: en az bir yöntemin ortalaması farklı.
- $SS_{\text{between}} = 5(82 - 80,67)^2 + 5(70 - 80,67)^2 + 5(90 - 80,67)^2 = $ **1.013,3**, df = 3 − 1 = 2, yani $MS_{\text{between}}$ = 506,7.
- $SS_{\text{within}} = 98 + 58 + 58 = $ **214**, df = 15 − 3 = 12, yani $MS_{\text{within}}$ = 17,83.
- **Test istatistiği:** $F = 506,7 / 17,83 = $ **28,4**, df (2, 12).
- **p-value:** **0,00003**.
- **Karar:** $H_0$ reddedilir.
- **Effect size:** $\eta^2 = SS_{\text{between}} / SS_{\text{total}} = 1013,3 / 1227,3 = $ **0,83**: puanlardaki değişkenliğin %83'ünü yöntem açıklıyor. $\omega^2$ = 0,79, küçük örneklemler için daha az yanlı bir versiyon.
- **Sonuç:** "Bu öğrenciler için öğretim yöntemi çok önemli. ANOVA hangi yöntemin en iyi olduğunu söylemez; bunun için post-hoc test gerekir."

Yazılımın bastığı haliyle ANOVA tablosu:

| Kaynak | SS | df | MS | F | p |
|---|---|---|---|---|---|
| Between (yöntem) | 1.013,3 | 2 | 506,7 | 28,4 | 0,00003 |
| Within (residual) | 214,0 | 12 | 17,8 | | |
| Toplam | 1.227,3 | 14 | | | |

## Post-hoc testler: hangi gruplar farklı?

Her biri, ne zaman seçileceğine dair bir örnekle:

| Test | Neyi karşılaştırır | Ne zaman | Örnek |
|---|---|---|---|
| **Tukey HSD** | Bütün çiftleri, FWER'i kontrol ederek | Eşit variance, her çift önemli | Üç öğretim yöntemi |
| **Games-Howell** | Bütün çiftleri | Eşit olmayan variance ya da grup büyüklüğü (Welch's ANOVA ile birlikte) | Yayılımları çok farklı şubeler |
| **Dunnett** | Her grubu sadece **bir kontrol** ile | Sadece "her yeni versiyon mevcut olandan iyi mi?" önemliyse; daha az karşılaştırma, daha fazla güç | Production'daki algoritmaya karşı 4 yeni öneri algoritması |
| **t-test'lerde Bonferroni / Holm** | Seçilmiş herhangi bir karşılaştırma kümesi | Önceden planlanmış az sayıda karşılaştırma | "Bizim için sadece C vs A ve C vs B önemli" |
| **Dunn** | Kruskal-Wallis sonrası çiftler | Non-parametric versiyon | Mağazalardaki memnuniyet puanları (non-parametric konusu) |

**Örnek 1 için Tukey HSD:**

| Çift | Fark | %95 CI | p (düzeltilmiş) |
|---|---|---|---|
| A − B | 12 | 4,9 ile 19,1 | 0,002 |
| C − A | 8 | 0,9 ile 15,1 | 0,028 |
| C − B | 20 | 12,9 ile 27,1 | < 0,001 |

Üç çift de farklı. **Sonuç:** "Proje tabanlı öğretim (C) en yüksek puanı aldı: ders anlatımından yaklaşık 8, videodan 20 puan yüksek. Ders anlatımı videoyu yaklaşık 12 puan geçiyor."

> **Gerçek hayatta:** Bir ürün ekibi 4 yeni onboarding akışını mevcut akışa karşı test ediyor. Sadece her yeni akışın mevcut olanı geçip geçmediğini bilmeleri gerekiyor, yeni akışların birbiriyle karşılaştırmasını değil. Dunnett, Tukey'nin 10 karşılaştırması yerine 4 karşılaştırma yapar; yani gerçekten sordukları soru için daha güçlüdür.

## Çözümlü örnek 2: Welch's ANOVA (eşit olmayan variance)

Varsayım kontrolleri konusunda üç şubenin bekleme süresi yayılımları çok farklıydı (SD 2,2; 8,6 ve 1,2 dakika, Brown-Forsythe p = 0,0003). Klasik ANOVA eşit variance varsayar. **Welch's ANOVA** varsaymaz: her grubu $n_g / s_g^2$ ile ağırlıklandırır, yani gürültülü gruplar daha az sayılır, ve df'yi ayarlar.

- $H_0$: üç şubenin ortalama bekleme süresi aynı. $H_1$: en az biri farklı.
- Ortalamalar: 12,0; 13,3 ve 11,9 dakika.
- **Test istatistiği:** Welch $F$ = **0,09**, df (2; 9,8). Klasik ANOVA F = 0,17, p = 0,84 veriyor.
- **p-value:** **0,91**.
- **Karar:** reddedilemez.
- **Sonuç:** "Şubelerin **ortalama** beklemesi aşağı yukarı aynı. Farklı olan **öngörülemezlik**: şube 2 bazen insanları 25 dakika bekletiyor. Orada ortalama üzerinde değil, tutarlılık üzerinde çalış."

Welch's t-test'te olduğu gibi birçok istatistikçi Welch's ANOVA'yı **varsayılan seçim** olarak önerir: variance'lar eşitken çok az şey kaybettirir.

## Çözümlü örnek 3: two-way ANOVA ve interaction

Çoğu zaman iki faktör aynı anda etki eder. İki ödeme sayfası tasarımı (A, B) iki cihazda (mobil, masaüstü) gösteriliyor, her kombinasyonda 6 kullanıcı. y her kullanıcının sayfaya verdiği puan (1-5, birkaç sorunun ortalaması).

| | Mobil | Masaüstü |
|---|---|---|
| Tasarım A | 3,08 | 3,85 |
| Tasarım B | 4,30 | 3,85 |

Two-way ANOVA aynı anda üç hipotez test eder:

| Etki | $H_0$ | F (df 1, 20) | p | Anlamı |
|---|---|---|---|---|
| **Tasarımın main effect'i** | Cihazların ortalamasında A ile B'nin ortalaması aynı | 49,4 | < 0,0001 | Ortalamada B daha yüksek puan alıyor |
| **Cihazın main effect'i** | Tasarımların ortalamasında mobil ile masaüstünün ortalaması aynı | 3,35 | 0,082 | Ortalamada belirgin bir cihaz farkı yok |
| **Interaction tasarım × cihaz** | Tasarımın etkisi iki cihazda da aynı | 49,4 | < 0,0001 | **Tasarımın etkisi cihaza bağlı** |

- **Sonuç:** "B tasarımı mobilde puanı 1,2 artırıyor, masaüstünde hiçbir şeyi değiştirmiyor. B'yi mobilde yayınla; masaüstünde fark etmez."
- **Ders:** interaction anlamlıysa **main effect'leri dikkatle yorumla**. "Ortalamada B daha iyi" doğru ama yanıltıcı. Interaction plot'a bak.

<!-- fig:interact -->

> **Gerçek hayatta:** Bir ilaç genç hastalarda işe yarıyor ama yaşlılarda yaramıyor; bir indirim hafta içi satışları artırıyor ama hafta sonu artırmıyor; bir modelin accuracy kazancı sadece bir dilde görünüyor. "Duruma bağlı"nın yaşadığı yer interaction'lardır ve çoğu zaman en işe yarar bulgu onlardır.

## Multiple comparisons: Bonferroni, Holm ve FDR

Post-hoc testler genel bir problemin özel bir halidir: çok sayıda test yaptığında bazıları şans eseri "anlamlı" çıkar. Verebileceğin iki tür söz var:

| Söz | Anlamı | Yöntemler | Ne zaman | Örnek |
|---|---|---|---|---|
| **FWER kontrolü** | P(en az bir false positive) ≤ %5 | **Bonferroni**: $p \le \alpha / m$ ise reddet. **Holm**: adım adım versiyon, her zaman en az Bonferroni kadar güçlü | Tek bir yanlış iddia pahalı; az sayıda test | Klinik deney sonlanım noktaları; 3 ana metriğe dayanan bir yayın kararı |
| **FDR kontrolü** | Ortalamada bulguların en fazla %5'i sahte | **Benjamini-Hochberg (BH)** | Çok sayıda test, keşif amaçlı, birkaç yanlış ipucu kabul edilebilir | 20.000 geni taramak; bir A/B dashboard'unda 50 metrik; feature screening |

**Her biri nasıl çalışır:**

- **Bonferroni:** her p'yi α/m ile karşılaştır. Basit ve güvenli, ama m büyükken fazla tutucu.
- **Holm:** p-value'ları küçükten büyüğe sırala. En küçüğünü α/m ile, sonrakini α/(m − 1) ile karşılaştır ve böyle devam et. İlk başarısız olanda dur.
- **Benjamini-Hochberg:** p-value'ları sırala. $p_{(i)} \le \dfrac{i}{m}\alpha$ olan en büyük $i$'yi bul. Onu ve ondan küçük bütün p'leri reddet.

## Çözümlü örnek 4: 10 metrikli bir A/B test dashboard'u

Yeni bir uygulama sürümü eskisiyle 10 metrikte karşılaştırılıyor. Sıralı p-value'lar: 0,001; 0,0053; 0,012; 0,021; 0,030; 0,041; 0,090; 0,20; 0,45; 0,70.

- Her metrik için $H_0$: sürümler arasında fark yok. On ham p-value'nun altısı 0,05'in altında.
- **Bonferroni:** eşik 0,05 / 10 = 0,005. Sadece **0,001** geçiyor: **1** bulgu.
- **Holm:** 0,001 ≤ 0,05/10 ✓, 0,0053 ≤ 0,05/9 = 0,0056 ✓, 0,012 ≤ 0,05/8 = 0,0063 ✗, dur. **2** bulgu.
- **BH:** eşikler $i \times 0,005$: 0,005; 0,010; 0,015; 0,020; 0,025; … 0,001 ✓, 0,0053 ✓, 0,012 ≤ 0,015 ✓, 0,021 > 0,020 ✗, sonraki p-value'ların hiçbiri de kendi eşiğini geçmiyor. **3** bulgu.
- **Sonuç:** "Düzeltme olmadan 6 'anlamlı' metrik raporlardık. False discovery rate'i %5'te tutarak 3 metrik değişti; tek bir yanlış alarm bile olmadığından emin olmak için (FWER) sadece 2."

<!-- fig:multcomp -->

> **Gerçek hayatta:** Ünlü "ölü somon" beyin taraması çalışması, binlerce voxel düzeltmesiz test edildiği için ölü bir balıkta "beyin aktivitesi" buldu. Onlarca metrik ve segmentli iş dashboard'larında da aynısı olur: her hafta bazıları sırf şans eseri yeşile döner.

## ANOVA ailesinde başka tasarımlar

Her biri bir örnekle:

| Tasarım | Ne zaman | Örnek |
|---|---|---|
| **Repeated-measures ANOVA** | Aynı denekler her koşulda ölçülüyor | Aynı 20 kullanıcı 3 uygulama temasını puanlıyor; **sphericity** gerekir (Mauchly testiyle kontrol et, Greenhouse-Geisser ile düzelt) |
| **Mixed model'ler** | Eksik değerli, düzensiz zamanlı tekrarlı ölçümler ya da iç içe gruplar (okullarda sınıflarda öğrenciler) | Mağaza başına aylık satış, bölgelerin içinde mağazalar |
| **ANCOVA** | Sayısal bir covariate'e göre ayarlayarak grup ortalamalarını karşılaştırmak | Her öğrencinin ön test puanına göre ayarlayarak öğretim yöntemlerini karşılaştırmak |
| **MANOVA** | Aynı anda birkaç sonuç değişkeni | Bir diyetin kilo, tansiyon ve kolesterol üzerindeki birlikte etkisi |
| **Kruskal-Wallis / Friedman** | Non-parametric versiyonlar (non-parametric konusuna bak) | Ordinal puanlar |

## ANOVA bir regression'dır

One-way ANOVA, gruplar için **dummy değişkenli** bir linear regression ile aynıdır: $y = \beta_0 + \beta_1 \cdot [\text{B}] + \beta_2 \cdot [\text{C}] + \varepsilon$. Burada $\beta_0$ A grubunun ortalaması, $\beta_1$ B − A farkı, $\beta_2$ C − A farkıdır. ANOVA'nın F testi, regression'ın genel F testidir. ANOVA, t-test ve regression'ın aynı varsayımları paylaşması ve `statsmodels` gibi yazılımların ANOVA'yı bir regression formülüyle çalıştırması bu yüzdendir. Ayrıca ANOVA'yı nasıl genişleteceğini de gösterir: sayısal covariate ekle (ANCOVA), interaction ekle, ya da evet/hayır sonuçlar için logistic regression'a geç.

## ML'de nerede karşına çıkar

| Yer | Kullanım |
|---|---|
| **Feature selection** | scikit-learn'deki `f_classif`, her sayısal feature için sınıflar arasında one-way ANOVA F'sini hesaplar: büyük F, feature'ın ortalamasının sınıflar arasında farklı olduğu anlamına gelir |
| **Hyperparameter çalışmaları** | CV skorları üzerinde two-way ANOVA: learning rate önemli mi, batch size önemli mi, etkileşiyorlar mı? |
| **Deney analizi** | Birkaç varyantlı A/B/n testleri: ANOVA ya da chi-square, ardından kontrole karşı Dunnett |
| **Veri setleri üzerinde model karşılaştırma** | Friedman + Nemenyi (non-parametric kuzeni) |
| **Feature screening, çok sayıda metrik** | Yüzlerce test aynı anda çalıştığında BH (FDR) düzeltmesi |
| **Variance'ı açıklamak** | Variance ayrıştırma fikri R²'de, decision tree split'lerinde (node içi variance'taki azalma) ve random effect modellerinde tekrar karşına çıkar |

## Problemler ve çözümleri

**1. Bütün ikili t-test'leri düzeltmesiz yapmak.**
- *Fark et:* k ≥ 3 grup ve düzeltilmemiş p-value'lardan oluşan bir tablo.
- *Çöz:* ANOVA + Tukey / Games-Howell, ya da kontrole karşı Dunnett.
- *Örnek:* 5 reklam tasarımı, 10 t-test: en az bir sahte "kazanan" için yaklaşık %40 ihtimal.

**2. Eşit olmayan variance'lar, özellikle eşit olmayan grup büyüklükleriyle.**
- *Fark et:* SD'ler yaklaşık 2 kattan fazla farklı (Brown-Forsythe testi, boxplot'lar).
- *Çöz:* Welch's ANOVA + Games-Howell.

**3. Interaction güçlüyken main effect'leri yorumlamak.**
- *Fark et:* anlamlı bir interaction terimi; interaction plot'ta paralel olmayan ya da kesişen çizgiler.
- *Çöz:* "ortalamada tasarım daha iyi" yerine **simple effect**'leri raporla (her cihazın içinde tasarımın etkisi).

**4. Tekrarlı ölçümleri bağımsız gruplar gibi analiz etmek.**
- *Fark et:* aynı denek her grupta var.
- *Çöz:* repeated-measures ANOVA ya da mixed model (ya da Friedman).

**5. ANOVA'dan sadece "p < 0,05" raporlamak.**
- *Fark et:* effect size yok, grup ortalamaları yok, post-hoc test yok.
- *Çöz:* η² ya da ω², CI'lı ortalamalar ve CI'lı post-hoc farkları raporla.

**6. Onlarca metrik ya da segment test edip kazananları raporlamak.**
- *Fark et:* çok sayıda test, sadece anlamlı olanlar raporlanmış.
- *Çöz:* birincil metriği önceden belirle; geri kalanına Holm (doğrulayıcı) ya da BH (keşif amaçlı) uygula; kaç test yapıldığını raporla.

## Python

```python
import numpy as np, pandas as pd
from scipy import stats
import statsmodels.api as sm
import statsmodels.formula.api as smf
from statsmodels.stats.multitest import multipletests

A = [82, 85, 88, 75, 80]; B = [70, 72, 68, 75, 65]; C = [85, 90, 88, 92, 95]

# One-way ANOVA
print(stats.f_oneway(A, B, C))                 # F = 28.4, p = 0.00003

# Tukey HSD
print(stats.tukey_hsd(A, B, C))

# Aynısı regression olarak, ANOVA tablosuyla
df = pd.DataFrame({'score': A + B + C, 'method': ['A'] * 5 + ['B'] * 5 + ['C'] * 5})
fit = smf.ols('score ~ C(method)', data=df).fit()
print(sm.stats.anova_lm(fit, typ=2))

# Welch's ANOVA ve Games-Howell: pip install pingouin
# import pingouin as pg
# pg.welch_anova(data=df, dv='score', between='method')
# pg.pairwise_gameshowell(data=df, dv='score', between='method')

# Dunnett: her grup bir kontrole karşı
print(stats.dunnett(B, C, control=A))

# Interaction'lı two-way ANOVA
# fit2 = smf.ols('rating ~ C(design) * C(device)', data=ab).fit()
# print(sm.stats.anova_lm(fit2, typ=2))

# Multiple comparison düzeltmeleri
p = [0.001, 0.0053, 0.012, 0.021, 0.030, 0.041, 0.090, 0.20, 0.45, 0.70]
for m in ['bonferroni', 'holm', 'fdr_bh']:
    reject, p_adj, _, _ = multipletests(p, alpha=0.05, method=m)
    print(m, reject.sum(), np.round(p_adj, 4))     # 1, 2, 3 bulgu

# Feature selection için ANOVA F
from sklearn.feature_selection import f_classif
# F, pvals = f_classif(X, y)
```

## Sık yapılan hatalar

- **ANOVA + post-hoc yerine çok sayıda t-test.**
- Hangi grupların ne kadar farklı olduğunu söylemeden **"ANOVA anlamlı"da durmak**.
- **Variance'lar ve grup büyüklükleri çok farklıyken klasik ANOVA.** Welch kullan.
- **Anlamlı bir interaction'ı görmezden gelmek.**
- **Tekrarlı ölçümleri bağımsız gruplar gibi ele almak.**
- **Yüzlerce keşif amaçlı test için Bonferroni** (güç çöker) ya da **hiç düzeltme yapmamak** (her yerde sahte bulgular). Düzeltmeyi amaca göre seç.

## Kendini test et

<details><summary><b>1. 4 grupta ANOVA F = 3,1, p = 0,03 veriyor ama Tukey ikili karşılaştırmalarının hiçbiri anlamlı değil. Bu bir çelişki mi?</b></summary>

Hayır. ANOVA ortalamaların **herhangi** bir kombinasyonunun farklı olup olmadığını test eder (örneğin 1. ve 2. gruplar birlikte, 3. ve 4. gruplar birlikte). Tukey sadece tek tek çiftleri, düzeltmeyle test eder. Kanıt "bir şey farklı" demeye yetebilir ama bunu tek bir çifte bağlamaya yetmeyebilir. Bunu böyle raporla; belirli bir hipotezin varsa planlı bir contrast düşün.
</details>

<details><summary><b>2. 200 feature'ın churn ile ilişkisini test ediyorsun ve 30'unda p < 0,05 çıkıyor. Bunların kabaca kaçı sırf şans olabilir, ne yaparsın?</b></summary>

Hiçbir feature önemli olmasaydı yaklaşık 200 × 0,05 = 10 false positive beklerdin. Yani 30 "bulgunun" üçte biri gürültü olabilir. FDR'ı kontrol etmek için Benjamini-Hochberg uygula (keşif amaçlı taramaya uygun), sonra kalanları yeni veride ya da bir hold-out döneminde doğrula.
</details>

<details><summary><b>3. Bir two-way ANOVA'da (indirim var/yok × hafta içi/hafta sonu) indirimin main effect'i anlamlı değil ama interaction anlamlı. Bu iş için ne demek?</b></summary>

İndirimin etkisi güne bağlı. Büyük ihtimalle bir tür günde yardımcı oluyor, diğerinde hiçbir şey yapmıyor ya da zarar veriyor, ve ortalamada ikisi birbirini götürüyor. Simple effect'lere bak: indirimi tamamen bırakmak yerine sadece hafta içi (ya da sadece hafta sonu) uygulamak isteyebilirsin.
</details>

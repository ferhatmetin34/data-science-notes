## Bu sayfa neden var?

Hypothesis testing bölümünün önceki sayfaları testleri tek tek anlattı: [parametric testler](#test-secimi), [non-parametric testler](#nonparametrik), [chi-square testleri](#ki-kare), [ANOVA](#anova), [varsayım kontrolleri](#varsayim-testleri) ve [McNemar test](#model-karsilastirma). Bu sayfa hepsini bir araya getiren bir başvuru sayfasıdır: bir veri ve bir soru elindeyken hangi testi seçeceğini, o testin neyi cevapladığını, hangi varsayıma dayandığını, varsayım tutmazsa neye geçileceğini ve sonucun yanında hangi etki büyüklüğünün raporlanacağını tek bakışta gösterir.

Sayfanın sonunda bir karar akışı simülasyonu ve tablodaki birkaç önemli iddiayı sayısal olarak doğrulayan kısa bir Python bölümü var.

**Kısaca:** doğru testi seçmek dört soruya cevap vermektir: ne soruyorum, değişkenim ne tür, kaç grup var ve gruplar bağımsız mı, eşleştirilmiş mi?

## Test seçmeden önce dört soru

**1. Ne soruyorum?** Grupları mı karşılaştırıyorum (iki reklamın tıklanma oranı farklı mı?), iki değişkenin ilişkisini mi ölçüyorum (gelir arttıkça harcama artıyor mu?), yoksa bir varsayımı mı kontrol ediyorum (veri normal mi, varyanslar eşit mi?)? Üçü farklı test aileleridir.

**2. Değişkenim ne tür?** **Sayısal** (continuous) bir değişkende ortalamalar ve farklar anlamlıdır: süre, tutar, sıcaklık. **Sıralı** (ordinal) bir değişkende sıra anlamlıdır ama aralıklar eşit değildir: 1–5 memnuniyet puanı, eğitim düzeyi. Böyle bir değişkenin ortalamasını almak "memnuniyetin 3 ile 4 arasındaki farkı 1 ile 2 arasındaki farka eşittir" demektir; bu yüzden sıra tabanlı testler daha uygundur. **Kategorik** ya da ikili (binary) bir değişkende sadece sayımlar ve oranlar anlamlıdır: satın aldı mı, hangi şehirden?

**3. Kaç grup var?** Tek bir grubu sabit bir değerle karşılaştırmak (ortalama teslim süresi 2 günün altında mı?), iki grubu karşılaştırmak ve üç ya da daha çok grubu karşılaştırmak farklı testler gerektirir. Üç grubu ikili t-testleriyle karşılaştırmak, [multiple testing](#coklu-test) yüzünden en az bir yanlış alarm olasılığını büyütür; ANOVA ya da Kruskal-Wallis bu yüzden tek bir genel testle başlar.

**4. Gruplar bağımsız mı, eşleştirilmiş mi?** **Bağımsız** gruplarda her gözlem farklı bir birimden gelir (A reklamını görenler ile B reklamını görenler farklı kişilerdir). **Eşleştirilmiş** (paired) ya da tekrarlı ölçümde aynı birim birden çok kez ölçülür (aynı müşterinin kampanyadan önceki ve sonraki harcaması, aynı test verisinde iki modelin tahmini). Bu ayrım gücü belirler. İki ölçümün farkının varyansı

$$\text{Var}(X_1 - X_2) = \sigma_1^2 + \sigma_2^2 - 2\,\text{Cov}(X_1, X_2)$$

olur. Terimler: $\sigma_1^2$ ve $\sigma_2^2$ iki ölçümün varyansları, $\text{Cov}(X_1, X_2)$ aralarındaki kovaryanstır. Aynı kişi iki kez ölçüldüğünde ölçümler kişiden kişiye değişen ortak bir bileşen taşır ve kovaryans pozitiftir; eşleştirilmiş test bu ortak bileşeni çıkarır ve farkın varyansını küçültür. Eşleştirilmiş veriyi bağımsız sanmak bu kazancı çöpe atar: Python bölümündeki örnekte eşleştirilmiş t-test $p = 0{,}0002$ verirken aynı veriye bağımsız Welch t-test uygulamak $p = 0{,}26$ verir.

Bunlara ek olarak sayısal veride bir soru daha vardır: **dağılım yaklaşık normal mi ya da örneklem büyük mü?** t-test ve ANOVA ortalamaların örnekleme dağılımının normal olmasına dayanır; [Central Limit Theorem](#merkezi-limit) yüzünden örneklem büyüdükçe bu, verinin kendisi normal olmasa bile yaklaşık olarak sağlanır. Küçük örneklemde çarpık ya da ağır kuyruklu veri varsa sıra tabanlı testler daha güvenilir ve çoğu zaman daha güçlüdür.

## Karar akışı

Aşağıdaki akış, tablonun sıkıştırılmış halidir. Her adımda bir soruya cevap verilir; son kutu önerilen testtir.

| Adım | Soru | Cevaba göre |
|---|---|---|
| 1 | Amaç ne? | Grupları karşılaştırmak → 2. adım; ilişki ölçmek → İlişki tablosu; varsayım kontrolü → Varsayım tablosu |
| 2 | Değişken tipi ne? | Sayısal ya da sıralı → 3. adım; kategorik ya da ikili → Kategorik veri tablosu |
| 3 | Kaç grup var? | 1, 2 ya da 3+ → 4. adım |
| 4 | Gruplar bağımsız mı, eşleştirilmiş mi? | Tablodaki ilgili satır |
| 5 | Sayısal veri yaklaşık normal mi ya da n büyük mü? | Evet → parametric test; hayır ya da veri sıralı → non-parametric alternatif |
| 6 | Kategorik veride beklenen frekanslar 5'in üstünde mi? | Evet → chi-square ya da z-test; hayır → exact test |

Simülasyon bölümünde aynı akışı soruları değiştirerek etkileşimli biçimde izleyebilirsin.

## Grupları karşılaştırmak: sayısal ve sıralı veri

| Durum | Parametric test | Varsayımlar | Non-parametric alternatif | Ne cevaplar? | Etki büyüklüğü | Sayfa |
|---|---|---|---|---|---|---|
| 1 grup, sabit bir değerle | One-sample t-test (σ biliniyorsa z-test) | Ortalamanın örnekleme dağılımı normal | Wilcoxon signed-rank (tek örneklem), sign test | Ortalama (ya da tipik değer) belirli bir değere eşit mi? | Cohen's d | [Parametric testler](#test-secimi) |
| 2 bağımsız grup | **Welch t-test** (varyanslar kesin eşitse Student t-test) | Normallik ya da büyük n; Welch eşit varyans istemez | Mann-Whitney U; permutation test | İki grubun ortalamaları farklı mı? (Mann-Whitney: bir gruptan seçilen değerin diğerinden büyük olma olasılığı 0,5 mi?) | Cohen's d, Hedges' g; P(X > Y) | [Parametric testler](#test-secimi), [Non-parametric](#nonparametrik) |
| 2 eşleştirilmiş grup | Paired t-test | Farklar yaklaşık normal | Wilcoxon signed-rank; sign test | Önce ile sonra arasındaki tipik fark sıfır mı? | Farklar için Cohen's d | [Parametric testler](#test-secimi), [Non-parametric](#nonparametrik) |
| 3+ bağımsız grup | One-way ANOVA (varyanslar farklıysa Welch ANOVA); ardından Tukey ya da Games-Howell | Normallik, eşit varyans (Welch ANOVA hariç), bağımsızlık | Kruskal-Wallis; ardından Dunn testi + Holm | Grup ortalamalarından en az biri farklı mı? | η², ω² (Kruskal-Wallis için ε²) | [ANOVA](#anova), [Non-parametric](#nonparametrik) |
| 3+ eşleştirilmiş grup (tekrarlı ölçüm) | Repeated measures ANOVA | Sphericity (Mauchly testi; bozuksa Greenhouse-Geisser düzeltmesi) | Friedman test | Aynı birimlerde koşulların ortalamaları farklı mı? | Kısmi η² (Friedman için Kendall's W) | [ANOVA](#anova), [Non-parametric](#nonparametrik) |
| İki ya da daha çok faktör | Two-way ANOVA (etkileşim dahil) | ANOVA varsayımları | Sıra dönüşümlü ANOVA ya da regresyon | Her faktörün ve etkileşimin etkisi var mı? | Kısmi η² | [ANOVA](#anova) |

## Grupları karşılaştırmak: kategorik veri

| Durum | Test | Ne zaman exact test? | Ne cevaplar? | Etki büyüklüğü | Sayfa |
|---|---|---|---|---|---|
| 1 oran, sabit bir değerle | One-sample proportion z-test | Beklenen sayılar küçükse exact binomial test | Oran belirli bir değere eşit mi? | Oran farkı | [Parametric testler](#test-secimi) |
| 2 bağımsız grubun oranı | Two-proportion z-test (2×2 chi-square testiyle aynı) | Beklenen frekanslardan biri 5'in altındaysa Fisher exact test | İki grubun oranları farklı mı? | Oran farkı, risk oranı, odds ratio | [A/B testing](#ab-testi), [Chi-square](#ki-kare) |
| 2+ grubun kategori dağılımı (r × c tablo) | Chi-square test of independence | Fisher exact (Freeman-Halton) ya da Monte Carlo chi-square | Grupların kategori dağılımları farklı mı, yani iki kategorik değişken bağımsız mı? | Cramér's V | [Chi-square](#ki-kare) |
| 1 kategorik değişken, beklenen oranlarla | Chi-square goodness of fit | Exact multinomial test | Gözlenen dağılım beklenen oranlara uyuyor mu? | Cohen's w | [Chi-square](#ki-kare) |
| 2 eşleştirilmiş ikili ölçüm (önce/sonra, aynı veride iki model) | McNemar test | Uyumsuz çift sayısı azsa exact McNemar (binom testi) | Aynı birimlerde iki koşulun "evet" oranı farklı mı? | Uyumsuz çiftlerin odds oranı | [McNemar test](#model-karsilastirma), [Chi-square](#ki-kare) |
| 3+ eşleştirilmiş ikili ölçüm | Cochran's Q test | — | Aynı birimlerde koşulların "evet" oranları farklı mı? | — | [Chi-square](#ki-kare) |

İki oran z-testi ile 2×2 chi-square testinin aynı test olduğunu bilmek kafa karışıklığını azaltır: z istatistiğinin karesi, süreklilik düzeltmesi olmadan, chi-square istatistiğine tam olarak eşittir ($z^2 = \chi^2$) ve iki testin p-değeri aynıdır. Python bölümü bunu bir A/B testi örneğinde doğrular.

## İki değişkenin ilişkisi

| Durum | Test | Varsayım | Ne cevaplar? | Etki büyüklüğü | Sayfa |
|---|---|---|---|---|---|
| İki sayısal değişken, doğrusal ilişki | Pearson correlation | İki değişkenli normallik (büyük n'de gevşer), aykırı değerlere duyarlı | Aralarında doğrusal bir ilişki var mı? | r, r² | [Correlation](#korelasyon) |
| Sıralı değişkenler ya da monoton ama doğrusal olmayan ilişki | Spearman rank correlation | Sadece sıralar | Birlikte monoton biçimde artıyor ya da azalıyorlar mı? | ρ_s | [Correlation](#korelasyon) |
| Küçük n, çok sayıda eşit değer | Kendall tau | Sadece sıralar | Uyumlu çiftlerin oranı uyumsuzlardan fazla mı? | τ | [Correlation](#korelasyon) |
| İki kategorik değişken | Chi-square test of independence (küçük örneklemde Fisher exact) | Beklenen frekanslar | Bağımsızlar mı? | Cramér's V | [Chi-square](#ki-kare) |

## Varsayım kontrolleri

| Kontrol | Test | Alternatif | Okurken dikkat | Sayfa |
|---|---|---|---|---|
| Normallik | Shapiro-Wilk | Anderson-Darling; Kolmogorov-Smirnov (parametreler veriden tahmin edildiyse Lilliefors düzeltmesi); her zaman Q-Q plot | Büyük örneklemde önemsiz sapmalar da reddedilir; küçükte büyük sapmalar fark edilmez | [Varsayım kontrolleri](#varsayim-testleri) |
| Varyans eşitliği | Levene (medyanla: Brown-Forsythe) | Bartlett (sadece veri gerçekten normalse) | Bartlett, normallikten sapmayı varyans farkı sanar | [Varsayım kontrolleri](#varsayim-testleri) |
| Tekrarlı ölçümde sphericity | Mauchly | Greenhouse-Geisser düzeltmesi | Küçük örneklemde gücü düşük | [ANOVA](#anova) |
| Regresyon artıklarında otokorelasyon ve normallik | Durbin-Watson, Jarque-Bera, Omnibus | Residual grafikleri | Sonuç modele bağlıdır, veriye değil | [Regression assumptions](#regresyon-varsayimlari) |

## Tablonun arkasındaki teori ve sık yanlışlar

**Welch t-test neden varsayılan olmalı?** Student t-test iki grubun varyanslarının eşit olduğunu varsayar. Varyanslar ve örneklem büyüklükleri birlikte farklıysa, özellikle küçük grup büyük varyanslıysa, Student t-test yanlış alarm oranını hedefin çok üstüne çıkarır. Python deneyinde (40 ve 10 gözlem, standart sapmalar 1 ve 3) Student t-testin Type I error oranı %25,9, Welch t-testinki %5,0'tır. Varyanslar eşitken iki testin hata oranı aynıdır (%5,3 ve %5,2). Yani Welch'in eşit varyansta bedeli yok denecek kadar azdır; varyanslar farklıyken kazancı büyüktür. Kaynakların çoğu (Ruxton 2006; Delacre, Lakens ve Leys 2017) bu yüzden Welch'i varsayılan olarak önerir. *Nasıl çözülür?* Önce Levene testine bakıp sonra Student ya da Welch seçmek yerine doğrudan Welch kullan.

**Non-parametric testler varsayımsız değildir.** Mann-Whitney U testi "medyanlar eşit mi?" sorusunu ancak iki dağılımın biçimi aynıysa cevaplar; genel durumda sorduğu soru "bir gruptan rastgele seçilen bir değerin diğer gruptan seçilenden büyük olma olasılığı 0,5 mi?"dir. Biçimler farklıysa medyanlar eşitken bile reddedebilir: Python deneyinde ortalamaları ve medyanları eşit ama varyansları farklı iki grupta Mann-Whitney'nin Type I error oranı %12,6'dır. *Nasıl çözülür?* Varyanslar farklıyken Brunner-Munzel testi ya da permutation testi; ve sonucu "medyan farkı" diye değil, olasılık olarak raporla.

**Non-parametric testler her zaman güç kaybettirmez.** Veri normalken Wilcoxon ve Mann-Whitney testlerinin t-teste göre asimptotik göreli verimliliği (ARE) $3/\pi \approx 0{,}955$'tir: t-testin %95,5'i kadar verimlidir. Hiçbir dağılımda bu oran 0,864'ün altına düşmez, ağır kuyruklu ve çarpık dağılımlarda ise 1'i aşar (Hodges ve Lehmann 1956). Python deneyinde normal veride güç t-test için 0,63, Mann-Whitney için 0,61'dir; ağır kuyruklu (t, 3 serbestlik) veride 0,32'ye karşı 0,44, çarpık (lognormal) veride 0,27'ye karşı 0,70'tir. Çarpık veride ortalamalar uç değerlere çok duyarlı olduğu için t-testin gücü çöker.

**Önce normallik testi, sonra test seçimi.** Yaygın bir alışkanlık, Shapiro-Wilk sonucuna göre t-test ile Mann-Whitney arasında seçim yapmaktır. Bunun iki sorunu vardır. Normallik testinin kendisi örneklem büyüklüğüne bağlıdır: Python deneyinde normale çok yakın bir dağılım (t, 15 serbestlik) 30 ve 300 gözlemde kabul edilir, 5.000 gözlemde $p < 0{,}0001$ ile reddedilir; oysa büyük örneklemde t-test bu sapmaya zaten dayanıklıdır. Ayrıca iki aşamalı karar, ikinci testin hata oranlarını bazı koşullarda bozar (Zimmerman 2004; Rochon, Gondan ve Kieser 2012). *Nasıl çözülür?* Testi verinin türüne ve sorunun kendisine göre baştan seç; Q-Q plot ile sapmanın büyüklüğüne bak; emin değilsen Welch t-test ile Mann-Whitney'yi birlikte raporla.

**p-değeri etki büyüklüğü değildir.** Büyük örneklemde çok küçük farklar da anlamlı çıkar; küçük örneklemde önemli farklar anlamsız kalabilir. *Nasıl çözülür?* Her testin yanında tablodaki etki büyüklüğünü ve güven aralığını raporla ([Hypothesis testing mantığı](#hipotez-mantigi), [Type I/II error ve power](#hata-guc)).

**Çok sayıda test.** Aynı veride 20 test yapılırsa, hiçbir gerçek fark olmasa bile ortalama bir tanesi %5 düzeyinde anlamlı çıkar. *Nasıl çözülür?* Holm ya da Benjamini-Hochberg düzeltmesi ([Multiple testing](#coklu-test)).

**Evrensel bir yedek: permutation ve bootstrap.** Hangi test uyar emin değilsen, grup etiketlerini rastgele karıştırarak istatistiğin H0 altındaki dağılımını veriden üreten permutation testi neredeyse her karşılaştırmada kullanılabilir; tek varsayımı, H0 altında etiketlerin değiştirilebilir olmasıdır.

**Kısaca:** Welch t-testi varsayılan say; non-parametric testlerin sorduğu soruyu bil; normallik testine körü körüne güvenme; p-değerinin yanında etki büyüklüğünü raporla; çok test yapıyorsan düzelt.

## Kaynaklar nerede ayrışıyor?

İki nokta öne çıkar. Birincisi varsayım testlerinin rolüdür: bazı ders kitapları önce normallik ve varyans testi yapıp sonucuna göre test seçmeyi öğretir; Zimmerman (2004) ve Rochon, Gondan ve Kieser (2012) bu iki aşamalı yolun gereksiz ve bazı koşullarda zararlı olduğunu gösterir. İkincisi Mann-Whitney'nin yorumudur: birçok kaynak onu "medyan testi" diye tanıtır; Fay ve Proschan (2010) testin genel durumda olasılık üstünlüğünü (P(X > Y)) sınadığını ve medyan yorumunun ancak aynı biçimli dağılımlarda geçerli olduğunu vurgular.

## Simülasyon

<!-- sim -->

## Python ile

Kod, tablodaki birkaç iddiayı sayısal olarak doğrular: iki oran z-testi ile 2×2 chi-square testinin eşitliği, t-test ile Mann-Whitney'nin farklı dağılımlardaki gücü, Student ve Welch t-testlerinin Type I error oranları, Mann-Whitney'nin farklı varyanslarda yanılması, normallik testinin örneklem büyüklüğüne duyarlılığı ve eşleştirilmiş verinin bağımsız sanılmasının bedeli.

```python
import numpy as np, pandas as pd, warnings
from scipy import stats
warnings.filterwarnings("ignore")
pd.set_option("display.width", 130)
rng = np.random.default_rng(21)

# 1) İki oran için z-test ile 2x2 chi-square testi aynı testtir: z^2 = chi^2
tablo = np.array([[120, 880], [150, 850]])             # A grubu: 120 dönüşüm / 1000, B grubu: 150 / 1000
p1, p2 = tablo[:, 0] / tablo.sum(1); p = tablo[:, 0].sum() / tablo.sum()
z = (p2 - p1) / np.sqrt(p * (1 - p) * (1 / 1000 + 1 / 1000))
chi2, pval, _, _ = stats.chi2_contingency(tablo, correction=False)
print(f"z = {z:.4f}, z^2 = {z**2:.4f}, chi^2 = {chi2:.4f}, iki testin p-değeri {2*stats.norm.sf(abs(z)):.5f} ve {pval:.5f}")

# 2) t-test ile Mann-Whitney U: normal veride ve ağır kuyruklu veride güç (n = 30 + 30, 3.000 tekrar)
def guc(uret, kayma, n=30, tekrar=3_000):
    rt = ru = 0
    for _ in range(tekrar):
        a, b = uret(n), uret(n) + kayma
        rt += stats.ttest_ind(a, b, equal_var=False).pvalue < 0.05
        ru += stats.mannwhitneyu(a, b).pvalue < 0.05
    return rt / tekrar, ru / tekrar
sat = []
for ad, uret, kayma in [("normal", lambda n: rng.standard_normal(n), 0.6),
                         ("t dağılımı, 3 serbestlik (ağır kuyruk)", lambda n: rng.standard_t(3, n), 0.6),
                         ("lognormal (çarpık)", lambda n: rng.lognormal(0, 1, n), 0.6),
                         ("normal, fark yok (Type I error)", lambda n: rng.standard_normal(n), 0.0)]:
    gt, gu = guc(uret, kayma); sat.append(dict(veri=ad, Welch_t=gt, Mann_Whitney=gu))
print("\n", pd.DataFrame(sat).round(3).to_string(index=False))

# 3) Varyanslar ve örneklem büyüklükleri farklıyken Student t ile Welch t'nin Type I error'u
st = we = 0; T = 5_000
for _ in range(T):
    a, b = rng.normal(0, 1, 40), rng.normal(0, 3, 10)        # büyük grup küçük varyanslı, küçük grup büyük varyanslı
    st += stats.ttest_ind(a, b, equal_var=True).pvalue < 0.05; we += stats.ttest_ind(a, b, equal_var=False).pvalue < 0.05
mw = 0
for _ in range(T):
    a, b = rng.normal(0, 1, 40), rng.normal(0, 3, 10)
    mw += stats.mannwhitneyu(a, b).pvalue < 0.05
print(f"\nFarklı varyans ve n (ortalamalar ve medyanlar eşit): Type I error Student t {st/T:.3f} | Welch t {we/T:.3f} | Mann-Whitney {mw/T:.3f} (hedef 0.05)")
st = we = 0
for _ in range(T):
    a, b = rng.normal(0, 1, 25), rng.normal(0, 1, 25)
    st += stats.ttest_ind(a, b, equal_var=True).pvalue < 0.05; we += stats.ttest_ind(a, b, equal_var=False).pvalue < 0.05
print(f"Eşit varyans ve n: Type I error Student t {st/T:.3f} | Welch t {we/T:.3f}")

# 4) Büyük örneklemde normality testi önemsiz sapmaları da reddeder
for n in [30, 300, 5_000]:
    x = rng.standard_t(15, n)                                          # normale çok yakın bir dağılım
    print(f"t(15) verisi, n = {n}: Shapiro-Wilk p-değeri {stats.shapiro(x).pvalue:.4f}")

# 5) Eşleştirilmiş veri: aynı veriyi bağımsız sanmak gücü düşürür
kisi = rng.normal(0, 2, 20); once = kisi + rng.normal(0, 0.4, 20); sonra = kisi + 0.5 + rng.normal(0, 0.4, 20)
print(f"\nEşleştirilmiş t-test p = {stats.ttest_rel(once, sonra).pvalue:.4f} | yanlışlıkla bağımsız Welch t p = {stats.ttest_ind(once, sonra, equal_var=False).pvalue:.4f} "
      f"| Wilcoxon signed-rank p = {stats.wilcoxon(once, sonra).pvalue:.4f}")
```

Çıktı:

```text
z = 1.9630, z^2 = 3.8536, chi^2 = 3.8536, iki testin p-değeri 0.04964 ve 0.04964

                                   veri  Welch_t  Mann_Whitney
                                normal    0.629         0.606
t dağılımı, 3 serbestlik (ağır kuyruk)    0.319         0.436
                    lognormal (çarpık)    0.273         0.696
       normal, fark yok (Type I error)    0.048         0.044

Farklı varyans ve n (ortalamalar ve medyanlar eşit): Type I error Student t 0.259 | Welch t 0.050 | Mann-Whitney 0.126 (hedef 0.05)
Eşit varyans ve n: Type I error Student t 0.053 | Welch t 0.052
t(15) verisi, n = 30: Shapiro-Wilk p-değeri 0.3979
t(15) verisi, n = 300: Shapiro-Wilk p-değeri 0.3331
t(15) verisi, n = 5000: Shapiro-Wilk p-değeri 0.0000

Eşleştirilmiş t-test p = 0.0002 | yanlışlıkla bağımsız Welch t p = 0.2621 | Wilcoxon signed-rank p = 0.0002
```

## Kendini sına

<details><summary>1. Bir kampanyanın 50 müşterinin harcamasını değiştirip değiştirmediğini, aynı müşterilerin kampanyadan önceki ve sonraki aylık harcamasıyla sınamak istiyorsun. Harcamalar çok çarpık. Hangi test?</summary>

Aynı müşteriler iki kez ölçüldüğü için eşleştirilmiş bir test gerekir. Harcamalar çarpık olduğu için farkların normalliği şüphelidir; Wilcoxon signed-rank uygundur. Etki büyüklüğü olarak r = Z/√N ya da farkların medyanı raporlanır. Farklar simetrik bile değilse sign test kullanılabilir.
</details>

<details><summary>2. Üç farklı şehirdeki şubelerin müşteri memnuniyetini (1–5 puan) karşılaştırmak istiyorsun. Hangi test?</summary>

Değişken sıralıdır ve üç bağımsız grup vardır: Kruskal-Wallis. Anlamlı çıkarsa hangi şehirlerin farklı olduğunu Dunn testi ve Holm düzeltmesiyle bul.
</details>

<details><summary>3. İki modelin aynı 1.000 test örneğinde doğru mu yanlış mı tahmin ettiğini karşılaştırıyorsun. Neden two-proportion z-test değil?</summary>

Çünkü iki modelin tahminleri aynı örnekler üzerindedir; ölçümler eşleştirilmiştir. Doğru yöntem McNemar testidir: sadece bir modelin doğru, diğerinin yanlış bildiği (uyumsuz) örnekleri karşılaştırır.
</details>

<details><summary>4. 2×2 bir tabloda beklenen frekanslardan biri 3. Hangi test?</summary>

Chi-square testinin yaklaşımı küçük beklenen frekanslarda güvenilmez; Fisher exact test kullanılır.
</details>

<details><summary>5. 100.000 gözlemlik bir veride Shapiro-Wilk p = 0,001 verdi. t-test kullanmaktan vazgeçmeli misin?</summary>

Genellikle hayır. Bu büyüklükte bir örneklemde normallik testi çok küçük sapmaları da reddeder, oysa Central Limit Theorem yüzünden ortalamaların örnekleme dağılımı neredeyse kesin olarak normaldir ve t-test sapmaya dayanıklıdır. Q-Q plot ile sapmanın büyüklüğüne ve uç değerlere bak; çok ağır kuyruk varsa sıra tabanlı bir test ya da bootstrap ile karşılaştır.
</details>

<details><summary>6. İki grubun ortalamalarını karşılaştırırken Levene testi p = 0,30 verdi. Student t-test mi, Welch t-test mi?</summary>

Welch t-test. Levene'nin anlamsız çıkması varyansların eşit olduğunu kanıtlamaz; Welch eşit varyansta neredeyse hiç güç kaybettirmez, farklı varyansta ise hata oranını korur.
</details>

## Kaynaklar

- Hodges, J. L. ve Lehmann, E. L. (1956), "The efficiency of some nonparametric competitors of the t-test", *Annals of Mathematical Statistics*.
- Ruxton, G. D. (2006), "The unequal variance t-test is an underused alternative to Student's t-test and the Mann–Whitney U test", *Behavioral Ecology*.
- Delacre, M., Lakens, D. ve Leys, C. (2017), "Why psychologists should by default use Welch's t-test instead of Student's t-test", *International Review of Social Psychology*.
- Zimmerman, D. W. (2004), "A note on preliminary tests of equality of variances", *British Journal of Mathematical and Statistical Psychology*.
- Rochon, J., Gondan, M. ve Kieser, M. (2012), "To test or not to test: Preliminary assessment of normality when comparing two independent samples", *BMC Medical Research Methodology*.
- Fay, M. P. ve Proschan, M. A. (2010), "Wilcoxon-Mann-Whitney or t-test? On assumptions for hypothesis tests and multiple interpretations of decision rules", *Statistics Surveys*.
- Agresti, A. (2013), *Categorical Data Analysis*, 3. baskı, Wiley.
- Hollander, M., Wolfe, D. A. ve Chicken, E. (2014), *Nonparametric Statistical Methods*, 3. baskı, Wiley.

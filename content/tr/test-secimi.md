## Neden bu konu?

"Ortalama farklı mı?" veri analizindeki en yaygın sorudur: makine kalibre mi, kurye A, B'den yavaş mı, eğitim puanları artırdı mı, yeni sayfa sitede kalma süresini değiştirdi mi? **z-test** ve **t-test** ailesi buna cevap verir. Zor olan formül değil; doğru **tasarımı** seçmektir: bir grup mu iki mi, bağımsız mı paired mı, yayılımlar eşit mi değil mi. Yanlış seçim net bir sonucu "significant değil"e çevirebilir, ya da tersini yapabilir.

> **Gerçek hayatta:** Bir doktor 8 hastanın tansiyonunu bir ilaçtan önce ve sonra ölçüyor. "Bütün öncekiler" ile "bütün sonrakiler"i iki ayrı grup gibi karşılaştırırsa, hastalar **arasındaki** büyük farklar etkiyi boğar. Her hastayı kendisiyle karşılaştırmak (paired) bu gürültüyü kaldırır ve etkiyi ortaya çıkarır.

## Aileye bir bakış

| Test | Soru | İstatistik | df |
|---|---|---|---|
| **z-test** (σ biliniyor ya da büyük n'li proportion'lar) | Mean (ya da proportion) bir değere / başka bir grubunkine eşit mi? | $z = \dfrac{\bar x - \mu_0}{\sigma/\sqrt n}$ | yok (normal) |
| **One-sample t** | Mean $\mu_0$'a eşit mi? | $t = \dfrac{\bar x - \mu_0}{s/\sqrt n}$ | $n - 1$ |
| **Two-sample t (Student)** | Eşit variance varsayarak iki bağımsız mean eşit mi? | $t = \dfrac{\bar x_1 - \bar x_2}{s_p\sqrt{1/n_1 + 1/n_2}}$ | $n_1 + n_2 - 2$ |
| **Welch t** | Aynısı, eşit variance **varsaymadan** | $t = \dfrac{\bar x_1 - \bar x_2}{\sqrt{s_1^2/n_1 + s_2^2/n_2}}$ | Welch–Satterthwaite formülü (tam sayı değil) |
| **Paired t** | **Farkların** mean'i 0 mı? | $t = \dfrac{\bar d}{s_d/\sqrt n}$ | $n - 1$ (çift sayısı) |

Hepsinin şekli aynı: **(tahmin − $H_0$ altındaki değer) / standard error**. "Sonucum $H_0$'dan kaç standard error uzakta?"

<!-- sim:ttestlab -->

## Çözümlü örnek 1: one-sample t

Bir kahve makinesi 250 ml doldurmalı. 12 bardak ortalama 246,8 ml ölçülüyor, s = 4,2 ml.

- $H_0$: makinenin ortalaması 250 ml, $\mu = 250$. $H_1$: değil, $\mu \ne 250$ (iki yönlü).
- Test statistic: $t = \dfrac{246,8 - 250}{4,2/\sqrt{12}} = \dfrac{-3,2}{1,212} = $ **−2,64**, df = 11.
- p-value: $2 \times P(T_{11} > 2,64) = $ **0,023**. (Kritik değer: $t^{*}_{11}$ = 2,201.)
- Karar: 0,023 < 0,05, $H_0$ reddedilir.
- Sonuç: "Makine ortalamada yaklaşık 3 ml az dolduruyor (%95 CI kabaca −5,9 ile −0,5 ml). Yeniden kalibre edin."

> **Gerçek hayatta:** Bir dolum makinesini, bir teraziyi, bir sensörü bir referans değere göre kontrol etmek ya da "ortalama teslimat süremiz hâlâ söz verilen 2 gün mü?" sorusu, hepsi one-sample test'tir.

## Çözümlü örnek 2: iki bağımsız grup (Welch)

Dakika cinsinden teslimat süreleri. Kurye A (10 teslimat): mean 38,3, s = 6,7. Kurye B (12 teslimat): mean 29,5, s = 2,1. Yayılımların çok farklı olduğuna dikkat et.

- $H_0$: iki kuryenin ortalama süresi aynı, $\mu_A = \mu_B$. $H_1$: $\mu_A \ne \mu_B$.
- Standard error:
$$SE = \sqrt{6,7^2/10 + 2,1^2/12} = 2,20$$
- Welch istatistiği: $t = 8,8 / 2,20 = $ **4,00**, Welch df ≈ **10,4**.
- p-value ≈ **0,0023**. Farkın %95 CI'ı: yaklaşık **[3,9 ; 13,7] dakika**.
- Karar: $H_0$ reddedilir.
- Sonuç: "Kurye A ortalamada yaklaşık 9 dakika daha yavaş ve çok daha az öngörülebilir."

Student versiyonu (pooled variance) df = 20 ile t = 4,33 ve p = 0,0003 verir: iki kuryenin eşit derecede değişken olduğunu varsayar ve aşırı özgüvenlidir. **Varsayılan olarak Welch kullan**: variance'lar eşitken neredeyse aynı cevabı verir, değilken doğru kalır.

## Çözümlü örnek 3: paired t

8 çalışan bir eğitimden önce ve sonra bir sınava giriyor (puanlar):

| Çalışan | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Önce | 62 | 70 | 55 | 68 | 74 | 59 | 66 | 71 |
| Sonra | 66 | 73 | 58 | 70 | 79 | 61 | 71 | 74 |
| Fark | 4 | 3 | 3 | 2 | 5 | 2 | 5 | 3 |

- $H_0$: eğitim hiçbir şeyi değiştirmiyor, ortalama fark $\mu_d = 0$. $H_1$: $\mu_d \ne 0$.
- Farklar: mean $\bar d$ = 3,375, $s_d$ = 1,19.
- Test statistic: $t = \dfrac{3,375}{1,19/\sqrt 8} = $ **8,04**, df = 7.
- p-value ≈ **0,00009**. Kazancın %95 CI'ı: **[2,4 ; 4,4] puan**.
- Karar: $H_0$ reddedilir.
- Sonuç: "Her çalışan gelişti; ortalama kazanç yaklaşık 3,4 puan."

**Aynı veri, yanlış test ile:** "önce" ve "sonra"yı iki bağımsız grup gibi ele almak t = 1,00 ve **p = 0,33** verir: "etki yok". Puanlar kişiler arasında çok farklı (55 ile 74), ve bu gürültü her kişinin içinde tamamen tutarlı olan bir kazancı gizliyor. Simülasyon bunu önce-sonra korelasyonu kaydırıcısıyla gösteriyor.

## Çözümlü örnek 4: iki proportion için z-test

Klasik A/B conversion testi: A 4.000'de 200 (%5,0), B 4.000'de 240 (%6,0).
- $H_0$: $p_A = p_B$. $H_1$: $p_A \ne p_B$.
- Pooled oran $\hat p$ = 440 / 8.000 = 0,055.

$$SE = \sqrt{0,055 \times 0,945 \times \left(\tfrac{1}{4000} + \tfrac{1}{4000}\right)} = 0,0051$$

- $z = 0,010 / 0,0051 = $ **1,96**, p ≈ **0,050**: tam sınırda.
- Sonuç: "B yaklaşık 1 puan daha iyi görünüyor, ama bu veri sınırda; artışın CI'ı kabaca 0 ile 2 puan arası." (Aynı verinin Bayesian analizi Bayesian inference konusunda.)

## Test'i seçmek

```mermaid
flowchart TD
    A{Kaç grup?} -- bir, sabit bir değere karşı --> O[One-sample t]
    A -- iki --> B{Aynı birimler iki kez ölçülmüş / eşleştirilmiş mi?}
    B -- evet --> P[Farklar üzerinde paired t]
    B -- hayır --> W[Welch t]
    A -- üç ya da daha fazla --> AN[ANOVA / Welch ANOVA]
    O & P & W --> C{Kabaca normal mi ya da n yeterince büyük mü?}
    C -- hayır, küçük n ve çarpık / outlier --> NP[Non-parametric test ya da bootstrap]
    D{Proportion mı?} -- evet --> Z[Proportion için z-test / chi-square]
```

**Tek yönlü mü iki yönlü mü?** Varsayılan iki yönlü. Tek yönlü sadece ters yön gerçekten önemsizse **ve** buna veriyi görmeden karar verdiysen. "Significance elde etmek" için tek yönlüye geçmek p-value'yu dürüst olmayan şekilde yarıya indirir.

## ML'de nerede karşımıza çıkar

| Yer | Test |
|---|---|
| Regression çıktısı: coefficient başına `t` ve `P>\|t\|` | Her coefficient üzerinde one-sample t ($H_0$: β = 0) |
| İki modeli k-fold CV ile karşılaştırmak | Fold skorları üzerinde paired t (ikisi için aynı fold'lar); daha iyisi: corrected resampled t-test ya da 5×2 cv, çünkü fold'lar üst üste biner |
| Kullanıcı başına ciro, sitede kalma süresi üzerine A/B test | Welch t (veri çoğu zaman çok çarpık; kontrol et ya da bootstrap kullan) |
| Conversion üzerine A/B test | İki proportion için z-test |
| Feature eleme (2 sınıf için `f_classif`) | Her feature üzerinde two-sample t'ye denk |

## Problemler ve nasıl çözülür

**1. Paired veriyi bağımsız gibi ele almak.**
- *Tespit:* aynı kullanıcılar, hastalar, mağazalar ya da günler iki grupta da var.
- *Çözüm:* farklar üzerinde paired t (ya da bir mixed model).
- *Örnek:* yukarıdaki eğitim verisi: unpaired p = 0,33, paired p = 0,00009.

**2. Eşit olmayan variance'larla Student t.**
- *Tespit:* SD'ler yaklaşık 2 kattan fazla farklı, özellikle grup büyüklükleri de farklıysa.
- *Çözüm:* her zaman Welch (`equal_var=False`).

**3. Küçük, çarpık örneklemler ya da outlier'lar.**
- *Tespit:* uzun kuyruklu histogram / QQ-plot; çok uzakta bir nokta; n < 30.
- *Çözüm:* log transform (anlamlıysa), non-parametric test (Mann-Whitney, Wilcoxon) ya da bootstrap CI. Sonraki iki konu.

**4. Bağımlı gözlemler.**
- *Tespit:* kullanıcı başına çok satır; zaman içinde ölçümler.
- *Çözüm:* önce birim başına özetle (kullanıcı başına bir sayı) ya da cluster-robust / mixed model kullan.

**5. İki modelin CV skorlarını naive paired t ile karşılaştırmak.**
- *Tespit:* 10-fold CV, 10 fark üzerinde t-test, minicik bir kazanç için minicik bir p.
- *Çözüm:* fold'lar training verisini paylaşır, yani farklar korelelidir ve naive t aşırı özgüvenlidir. Corrected resampled t-test (Nadeau–Bengio), 5×2 cv test'leri ya da ayrılmış bir test set'te paired bootstrap kullan.

## Python

```python
import numpy as np
from scipy import stats

# One-sample t
cups = np.array([243, 251, 247, 240, 249, 252, 244, 246, 250, 241, 248, 250.6])
print(stats.ttest_1samp(cups, 250))

# Welch (varsayılan seçim) vs Student
A = np.array([32, 41, 29, 38, 45, 36, 40, 33, 52, 37])
B = np.array([28, 30, 27, 33, 29, 31, 26, 30, 32, 29, 28, 31])
w = stats.ttest_ind(A, B, equal_var=False)
print(w, w.confidence_interval())
print(stats.ttest_ind(A, B))                          # Student: pooled variance

# Paired
pre = np.array([62, 70, 55, 68, 74, 59, 66, 71])
post = np.array([66, 73, 58, 70, 79, 61, 71, 74])
print(stats.ttest_rel(post, pre))                     # p ~ 0.00009
print(stats.ttest_ind(post, pre))                     # yanlış tasarım: p ~ 0.33

# İki proportion için z-test
from statsmodels.stats.proportion import proportions_ztest
print(proportions_ztest([240, 200], [4000, 4000]))
```

## Sık yapılan hatalar

- **Alışkanlıkla Welch yerine Student t kullanmak.**
- **Önce/sonra verisini iki bağımsız grup gibi analiz etmek.**
- **Veriyi gördükten sonra tek yönlü seçmek.**
- **500 kullanıcıdan gelen 50.000 satır üzerinde, satırlar bağımsızmış gibi t-test çalıştırmak.**
- **3+ grup için düzeltme yapmadan çok sayıda ikili t-test çalıştırmak** (ANOVA ve post-hoc test kullan).

## Kendini test et

<details><summary><b>1. Bir kod değişikliğinden önceki 30 gün ile sonraki 30 günün sayfa yüklenme süresini karşılaştırıyorsun. Hangi test ve püf noktası ne?</b></summary>

Günler eşleştirilmiş değil (farklı günler) ve tam bağımsız da değil (time series: hafta içi günler, trafik trendleri). Günlük ortalamalar üzerinde Welch t bir başlangıç, ama trendler ya da mevsimsellik bir etkiyi uydurabilir ya da gizleyebilir. Daha iyisi: aynı hafta günlerini karşılaştır, bir kontrol ekle (değişikliğin olmadığı bir bölge ya da servis) ya da time-series yöntemleri kullan (interrupted time series, difference-in-differences).
</details>

<details><summary><b>2. Bir one-sample t, n = 6 ile t = 2,1 veriyor ve bir iş arkadaşın "1,96'nın üstünde, yani significant" diyor. Doğru mu?</b></summary>

Hayır. n = 6 ile referans $t_5$'tir; iki yönlü %5'lik kritik değeri 2,571'dir. t = 2,1, p ≈ 0,09 verir: %5'te significant değil. 1,96 kuralı normal (büyük n) içindir.
</details>

<details><summary><b>3. Eğitim örneğinde paired test neden bu kadar açık ara kazanıyor ve ne zaman YARDIMCI OLMAZ?</b></summary>

Eşleştirme kişiler arası değişimi kaldırır; bu değişim büyüktü (55 ile 74 arası puanlar), oysa kişi içi kazançlar çok tutarlıydı (2 ile 5). Tam olarak önce ve sonra ölçümleri güçlü şekilde korele olduğunda işe yarar. Neredeyse korelesiz olsalardı (ör. rastgele yabancıları eşleştirmek), eşleştirme gürültüyü azaltmaz ve sadece degrees of freedom kaybettirirdi.
</details>

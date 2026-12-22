## Önce bir hikâye: duman alarmı

Evinde bir duman alarmı var. Alarmın tek işi bir karar vermek: **çalmak ya da çalmamak**. Bu kararın iki şekilde yanlış olabileceğini hemen fark edersin:

- Yemek yaparken biraz duman çıktı, yangın yok ama alarm çaldı. **Boşuna alarm.**
- Gerçekten yangın var ama alarm sessiz kaldı. **Kaçırılmış yangın.**

Bir hypothesis test de tam olarak bir alarmdır. "Hiçbir şey olmuyor" varsayımına **null hypothesis ($H_0$)** deriz. Test ya bu varsayımı **reject** eder (alarm çalar) ya da reject edemez (alarm sessiz kalır).

<!-- fig:smoke -->

Dört kutudan ikisi doğru karar, ikisi hata. Hataların isimleri:

- **Type I error (false positive):** $H_0$ doğruyken onu reject etmek. Olasılığına **α (significance level)** denir. α'yı testten önce **biz seçeriz**, genelde %5.
- **Type II error (false negative):** $H_0$ yanlışken onu reject edememek. Olasılığına **β** denir.
- **Power = 1 − β:** gerçekten bir şey varken onu yakalama olasılığı. İyi bir alarmın power'ı yüksektir.

> Hangi hata daha kötü? Duruma göre değişir. Kanser taramasında hastalığı kaçırmak (Type II) çok pahalıdır, o yüzden test hassas tutulur. Spam filtresinde önemli bir maili spam'e atmak (Type I) daha can sıkıcıdır, o yüzden filtre temkinli tutulur.

## Neden ikisini birden sıfırlayamıyoruz?

Alarmı çok hassas yaparsan her tost kızartmasında çalar (α büyür). Çok duyarsız yaparsan gerçek yangını kaçırır (β büyür). Tek bir ayar düğmesi var ve iki hatayı birbirine karşı takas ediyor.

İstatistikte bu düğme **critical value**. Örnek üzerinden bakalım: bir fabrika ampullerinin ortalama 1200 saat yandığını söylüyor ($H_0: \mu = 1200$). Yeni üretimden 100 ampul alıp ortalamalarına ($\bar{x}$) bakıyoruz. $\bar{x}$ critical value'yu geçerse "yeni ampuller daha uzun ömürlü" diyeceğiz.

Aşağıdaki üç grafikte aynı durum var, sadece α farklı. **Mavi eğri**, $H_0$ doğruysa $\bar{x}$'in nerelere düşebileceğini; **pembe eğri**, gerçek ortalama 1265 saat ise $\bar{x}$'in nerelere düşebileceğini gösteriyor.

<!-- fig:mult-alpha -->

α'yı küçültmek (alarmı az hassas yapmak) mavi alanı küçültüyor ama pembe alanı, yani kaçırma olasılığını büyütüyor. Bunu şimdi kendin dene: kaydırıcıları oynat, alanların nasıl değiştiğini izle.

<!-- sim -->

## İkisini birden küçültmenin yolu: daha fazla data

α'yı sabit tutup β'yı küçültmenin tek temiz yolu **iki eğriyi birbirinden ayırmak**. Eğrilerin genişliğini **standard error** belirler:

$$SE = \frac{\sigma}{\sqrt{n}}$$

- $\sigma$: tek tek ölçümlerin standard deviation'ı (ör. ampul ömrü); $n$: ölçülen ampul sayısı.

Daha çok ampul ölçersek ($n$ büyür) eğriler daralır ve üst üste binen kısım azalır:

<!-- fig:mult-n -->

Power'ı artıran her şey aslında eğrileri ayırıyor ya da critical value'yu kaydırıyor:

| Ne değişirse | Power | Sezgisi |
|---|---|---|
| Sample size $n$ büyür | ↑ | Eğriler daralır, daha az örtüşür |
| Gürültü ($\sigma$) azalır | ↑ | Aynı sebep |
| Gerçek fark (effect size) büyür | ↑ | Eğrilerin merkezleri uzaklaşır |
| α büyür | ↑ | Alarm hassaslaşır, ama boşuna alarm da artar |
| Doğru yönde one-tailed test | ↑ | Bütün dikkat tek tarafa verilir |

## Biraz formül

Critical value, $H_0$ eğrisinin sağ kuyruğunda α kadar alan bırakan noktadır ($z_{1-\alpha}$, standard normal dağılımın o noktası; α = 0,05 için 1,645):

$$c = \mu_0 + z_{1-\alpha}\cdot SE$$

- $c$: critical value, bunun üstündeki sonuçlarda $H_0$ reddedilir; $\mu_0$: $H_0$'ın söylediği ortalama; $SE$: standard error.

β, pembe eğrinin $c$'nin solunda kalan alanıdır ($\Phi$ standard normal CDF):

$$\beta = \Phi\!\left(\frac{c-\mu_A}{SE}\right) \qquad \text{power} = 1-\beta$$

- $\mu_A$: gerçek ortalama ($H_1$ altında); $\beta$: Type II error, yani gerçek bir farkı kaçırma olasılığı; power: farkı yakalama olasılığı.

Power'ı istediğimiz seviyeye çıkarmak için gereken **sample size** (one-tailed z-test):

$$n = \left(\frac{(z_{1-\alpha}+z_{1-\beta})\,\sigma}{\mu_A-\mu_0}\right)^2$$

- $z_{1-\alpha}$, $z_{1-\beta}$: standard normal'den α ve β'ya karşılık gelen değerler (α = 0,05 için 1,645; power %90 için 1,282).
- $\mu_A - \mu_0$: yakalamak istediğimiz fark; $\sigma$: ölçümlerin standard deviation'ı.

**Çözümlü örnek.** $\mu_0 = 1200$, $\sigma = 300$, $n = 100$, gerçek ortalama $\mu_A = 1265$, α = 0,05.

1. $SE = 300/\sqrt{100} = 30$
2. $c = 1200 + 1{,}645 \cdot 30 = 1249{,}3$
3. $\beta = \Phi\big((1249{,}3-1265)/30\big) = \Phi(-0{,}52) \approx 0{,}30$, power $\approx 0{,}70$

Yani gerçekten daha iyi ampuller üretilse bile bu testle her 10 denemenin 3'ünde bunu fark etmeyiz. Power'ı %90'a çıkarmak için:

$$n = \left(\frac{(1{,}645+1{,}282)\cdot 300}{65}\right)^2 \approx 183 \text{ ampul}$$

```python
from scipy.stats import norm

mu0, muA, sigma, n, alpha = 1200, 1265, 300, 100, 0.05
se = sigma / n**0.5
c = mu0 + norm.ppf(1 - alpha) * se        # critical value ≈ 1249.3
power = 1 - norm.cdf((c - muA) / se)      # ≈ 0.70

# %90 power için gereken n
z_a, z_b = norm.ppf(1 - alpha), norm.ppf(0.90)
n_req = ((z_a + z_b) * sigma / (muA - mu0)) ** 2   # ≈ 182.4 → 183
```

## t-test, ANOVA ve chi-square için power

Yukarıdaki ampul örneği tek bir ortalamayı bilinen bir değerle karşılaştırıyordu. Günlük işte daha sık üç durumla karşılaşırız: iki grubu karşılaştırmak (t-test), üç ya da daha fazla grubu karşılaştırmak (ANOVA) ve oranları karşılaştırmak (chi-square). Üçünde de mantık aynıdır:

1. Yakalamak istediğin en küçük etkiyi bir **effect size** ile yaz.
2. Effect size'ı örneklem büyüklüğüyle çarpıp "sinyalin gücünü" bul.
3. Bu güç, eşiği (critical value) ne sıklıkla geçiyor? Power budur.

Üç örnekte de α = 0,05 (two-sided) ve hedef power %80'dir.

### 1. İki grup: t-test

**Durum:** bir okul, yeni bir özel ders programının sınav puanlarını artırıp artırmadığını öğrenmek istiyor. Puanların standart sapması 10 puan; okul 5 puanlık bir artışı yakalamak istiyor.

- $H_0$: iki grubun ortalaması eşit, $\mu_{\text{ders}} = \mu_{\text{kontrol}}$.
- $H_1$: ortalamalar farklı, $\mu_{\text{ders}} \neq \mu_{\text{kontrol}}$.

Effect size [Cohen's d](#hipotez-mantigi)'dir: $d = 5 / 10 = 0{,}5$ (orta etki). Grup başına gereken kişi sayısı yaklaşık olarak:

$$n \approx \frac{2\,(z_{1-\alpha/2} + z_{1-\beta})^2}{d^2}$$

- $n$: her gruptaki kişi sayısı; $d$: Cohen's d.
- $z_{1-\alpha/2}$: two-sided test için eşik (α = 0,05 için 1,96); $z_{1-\beta}$: istenen power'a karşılık gelen değer (%80 için 0,842).
- Paydaki 2, iki grubun da gürültü taşımasından gelir: iki ortalamanın farkı, tek bir ortalamadan daha gürültülüdür.

**Elle hesap:**

1. $(1{,}96 + 0{,}842)^2 = 2{,}802^2 = 7{,}85$
2. $n \approx 2 \times 7{,}85 / 0{,}5^2 = 15{,}7 / 0{,}25 = 62{,}8$
3. Normal dağılım yerine t dağılımı kullanılınca küçük bir düzeltme gelir ve sonuç **grup başına 64 kişi** olur.

Aynı formülle küçük etki ($d = 0{,}2$) için grup başına 394, büyük etki ($d = 0{,}8$) için 26 kişi gerekir. Etki yarıya inince gereken kişi sayısı 4 katına çıkar, çünkü $d$ formülde karesiyle yer alır.

**Ters soru: okulun sadece 30'ar öğrencisi varsa?** Sinyalin gücü $d\sqrt{n/2} = 0{,}5 \times \sqrt{15} = 1{,}94$'tür. Bu değer 1,96'lık eşiğin hemen altında kaldığı için power yaklaşık $\Phi(1{,}94 - 1{,}96) \approx$ **%48**'dir. Yani program gerçekten işe yarasa bile, bu çalışma onu yarı yarıya kaçırır.

### 2. Üç grup: ANOVA

**Durum:** [ANOVA](#anova) sayfasındaki gibi üç öğretim yöntemi karşılaştırılacak. Beklenen ortalamalar 70, 75 ve 80 puan; her grubun içindeki standart sapma 15 puan.

- $H_0$: üç yöntemin ortalaması eşit, $\mu_1 = \mu_2 = \mu_3$.
- $H_1$: en az bir yöntemin ortalaması diğerlerinden farklı.

ANOVA'da effect size **Cohen's f**'dir: grup ortalamalarının ne kadar dağınık olduğu, grup içindeki gürültüye bölünür.

$$f = \frac{\sigma_m}{\sigma}, \qquad \sigma_m = \sqrt{\frac{1}{k}\sum_{j=1}^{k}(\mu_j - \bar\mu)^2}, \qquad \lambda = f^2 \cdot N$$

- $\mu_j$: $j$'inci grubun beklenen ortalaması; $\bar\mu$: grup ortalamalarının ortalaması; $k$: grup sayısı.
- $\sigma_m$: grup ortalamalarının standart sapması (sinyal); $\sigma$: grup içindeki standart sapma (gürültü).
- $N$: toplam kişi sayısı; $\lambda$: sinyalin gücü (noncentrality parameter). $\lambda$ büyüdükçe power artar.
- Kaba kural: $f = 0{,}10$ küçük, $0{,}25$ orta, $0{,}40$ büyük etki.

**Elle hesap:**

1. Ortalamaların ortalaması $\bar\mu = 75$. Sapmalar: −5, 0, +5.
2. $\sigma_m = \sqrt{(25 + 0 + 25)/3} = \sqrt{16{,}7} = 4{,}08$
3. $f = 4{,}08 / 15 = 0{,}272$, yani $f^2 = 0{,}074$ (orta etki).
4. Üç grup ve %80 power için gereken sinyal gücü $\lambda \approx 9{,}9$'dur. Bu değer, z tablosundaki 1,96 gibi bir tablodan ya da koddan okunur.
5. $N = \lambda / f^2 = 9{,}9 / 0{,}074 \approx 133$, yani **grup başına 45 kişi**.

**Ters soru: grup başına 30 kişiyle?** $N = 90$, $\lambda = 0{,}074 \times 90 = 6{,}7$. Bu sinyal gücüyle power yaklaşık **%62**'dir: gerçek bir fark varsa bile her 10 çalışmanın 4'ünde ANOVA "fark yok" der.

### 3. Oranlar: chi-square

**Durum:** bir e-ticaret sitesi iki e-posta başlığını deniyor. Mevcut başlığın tıklama oranı %10; yeni başlığın %15'e çıkarması umuluyor. Kişiler iki gruba eşit bölünecek.

- $H_0$: tıklama, başlıktan bağımsız (iki oran eşit).
- $H_1$: tıklama başlığa bağlı (oranlar farklı).

Chi-square testinde effect size **Cohen's w**'dur. Tablonun her hücresinde, $H_1$'in beklediği pay ile $H_0$'ın beklediği pay karşılaştırılır:

$$w = \sqrt{\sum_{\text{hücre}} \frac{(p_1 - p_0)^2}{p_0}}, \qquad \lambda = w^2 \cdot N$$

- $p_1$: $H_1$ doğruysa hücreye düşmesi beklenen kişi payı; $p_0$: $H_0$ doğruysa beklenen pay.
- $N$: toplam kişi sayısı; $\lambda$: sinyalin gücü.
- Kaba kural: $w = 0{,}1$ küçük, $0{,}3$ orta, $0{,}5$ büyük etki.

**Elle hesap:**

1. $H_1$ altında hücre payları (her grup kişilerin yarısı): eski başlık-tıkladı $0{,}5 \times 0{,}10 = 0{,}050$, eski-tıklamadı $0{,}450$, yeni-tıkladı $0{,}5 \times 0{,}15 = 0{,}075$, yeni-tıklamadı $0{,}425$.
2. $H_0$ altında ortak tıklama oranı $(0{,}10 + 0{,}15)/2 = 0{,}125$. Tıklayan hücreler $0{,}0625$, tıklamayan hücreler $0{,}4375$ beklenir.
3. Her hücrede fark $0{,}0125$'tir. $w^2 = 2 \times \dfrac{0{,}0125^2}{0{,}0625} + 2 \times \dfrac{0{,}0125^2}{0{,}4375} = 0{,}00500 + 0{,}00071 = 0{,}00571$, yani $w = 0{,}076$ (küçük etki).
4. 2×2 tabloda df = 1'dir ve gereken sinyal gücü tam olarak $(1{,}96 + 0{,}842)^2 = 7{,}85$'tir.
5. $N = 7{,}85 / 0{,}00571 \approx 1.374$, yani **grup başına 687 kişi**.

**Ters soru: toplam 1.000 kişiyle?** $\lambda = 0{,}00571 \times 1.000 = 5{,}7$ ve power yaklaşık **%67**'dir.

Oranlardaki 5 puanlık fark kulağa büyük gelse de, tıklama gibi nadir olaylarda gürültü çoktur. Bu yüzden ortalama karşılaştıran t-test örneğinden çok daha fazla kişi gerekir.

### Üç örneğin özeti

| Test | Effect size | Değer | Gereken kişi (%80 power) | Az veriyle power |
|---|---|---|---|---|
| t-test (2 grup) | Cohen's d | 0,5 | Grup başına 64 | 30'ar kişiyle %48 |
| ANOVA (3 grup) | Cohen's f | 0,27 | Grup başına 45 | 30'ar kişiyle %62 |
| Chi-square (2×2) | Cohen's w | 0,076 | Grup başına 687 | Toplam 1.000 kişiyle %67 |

```python
from statsmodels.stats.power import TTestIndPower, FTestAnovaPower, GofChisquarePower
import numpy as np

# 1) t-test: d = 0,5
TTestIndPower().solve_power(effect_size=0.5, alpha=0.05, power=0.8)   # ≈ 63.8 → 64 / grup
TTestIndPower().power(effect_size=0.5, nobs1=30, alpha=0.05)          # ≈ 0.48

# 2) ANOVA: ortalamalar 70, 75, 80; sigma = 15
m = np.array([70, 75, 80])
f = np.sqrt(((m - m.mean())**2).mean()) / 15                          # ≈ 0.272
FTestAnovaPower().solve_power(effect_size=f, alpha=0.05, power=0.8, k_groups=3)  # ≈ 133 → 45 / grup
FTestAnovaPower().power(effect_size=f, nobs=90, alpha=0.05, k_groups=3)          # ≈ 0.62

# 3) Chi-square: %10'a karşı %15
w = np.sqrt(2 * 0.0125**2 / 0.0625 + 2 * 0.0125**2 / 0.4375)          # ≈ 0.076
GofChisquarePower().solve_power(effect_size=w, alpha=0.05, power=0.8, n_bins=2)  # ≈ 1374 → 687 / grup
GofChisquarePower().power(effect_size=w, nobs=1000, alpha=0.05, n_bins=2)        # ≈ 0.67
```

## Sık yapılan hatalar

- **"Reject edemedik, demek ki fark yok."** Hayır. Power'ı düşük bir test, var olan farkı da kaçırır. Sessiz alarm, yangın olmadığını kanıtlamaz.
- **Data'ya baktıktan sonra α'yı değiştirmek.** α, data görülmeden seçilir. Sonradan oynamak boşuna alarm oranını bozar.
- **Testi yaptıktan sonra power hesaplamak (post-hoc power).** Yeni bilgi vermez. Power analizi teste başlamadan, yakalamak istediğin en küçük fark için yapılır.
- **Çok büyük $n$ ile her şeyi önemli sanmak.** Milyonlarca gözlemle minicik farklar bile significant çıkar. Farkın büyüklüğüne (effect size) de bak.

## Kendini test et

<details><summary><b>1. α'yı %5'ten %1'e indirirsen β ne olur?</b></summary>

β artar, power düşer. Alarm daha az hassas olduğu için gerçek farkları daha sık kaçırır. Simulation'da α kaydırıcısıyla dene.
</details>

<details><summary><b>2. Yakalamak istediğin fark yarıya inerse aynı power için kaç kat data gerekir?</b></summary>

4 kat. Formülde fark paydada ve karesi alınıyor: farkı yarıya indirmek $n$'i dörde katlar.
</details>

<details><summary><b>3. Gerçek ortalama 1180 iken "μ > 1200" yönünde one-tailed test yaparsan ne olur?</b></summary>

Power α'dan bile küçük kalır. Test sadece sağ tarafa bakıyor; ters yöndeki farkı göremez.
</details>

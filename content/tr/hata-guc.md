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

## Kaç kişi gerekir?

Yukarıdaki formül tek bir ortalama içindi. Testten önce kaç kişiye ihtiyacın olduğunu hesaplamanın bütün yolları, iki grubu karşılaştıran t-test, üç grubu karşılaştıran ANOVA ve oranları karşılaştıran chi-square için elle çözülmüş örneklerle birlikte, ayrı bir sayfada anlatılıyor: [Power analizi ve sample size](#power-analizi).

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

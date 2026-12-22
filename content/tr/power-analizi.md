## Bu konu neden var?

Bir e-ticaret ekibi yeni ödeme sayfasını iki hafta boyunca test ediyor. Sonuç: p = 0,21. Ekip "fark yok" diyor ve yeni sayfadan vazgeçiyor. Ama asıl sorulması gereken soru başka: **bu testin, gerçekten var olan bir farkı görme şansı var mıydı?** Belki yeni sayfa satışları %3 artırıyordu, ama test o kadar az kullanıcıyla yapıldı ki bu farkı yakalama ihtimali en baştan %20'ydi.

Bu soruyu cevaplayan kavram **statistical power**'dır: gerçek bir etki varken testin onu yakalama, yani $H_0$'ı reddetme olasılığı. [Type I, Type II error ve power](#hata-guc) sayfası power'ın ne olduğunu anlatıyor. Bu sayfa ise pratikteki soruyu cevaplıyor: **testi başlatmadan önce kaç kişiye ihtiyacım var?**

> **Gerçek hayatta:** Gökyüzünde bir kuş arıyorsun. Büyük bir kartalı çıplak gözle görürsün; küçük bir serçe için dürbün gerekir. Power analizi, aradığın kuşun büyüklüğüne (effect size) göre ne kadar güçlü bir dürbün (ne kadar veri) alman gerektiğini hesaplamaktır. Dürbünü almadan yola çıkarsan, serçeyi göremediğinde "burada serçe yok" diyemezsin.

**Kısaca:** power, gerçek bir etkiyi yakalama olasılığıdır. Power analizi testten **önce** yapılır ve gereken örneklem büyüklüğünü verir.

## Hatırlatma: dört olası sonuç

Bir hypothesis test her zaman dört sonuçtan birine çıkar:

| | $H_0$ gerçekte doğru (etki yok) | $H_0$ gerçekte yanlış (etki var) |
|---|---|---|
| **$H_0$'ı reddedemedik** | Doğru karar, olasılığı $1 - \alpha$ | **Type II error** (false negative), olasılığı $\beta$ |
| **$H_0$'ı reddettik** | **Type I error** (false positive), olasılığı $\alpha$ | Doğru karar, olasılığı $1 - \beta$ = **power** |

Power tablonun sağ alt köşesidir: etki gerçekten varken testin "var" demesi. β ise aynı sütunun üst köşesi: etki varken testin onu kaçırması. İkisinin toplamı 1'dir.

## İki eğri ile power

Power'ı en iyi iki çan eğrisi gösterir. Birinci eğri, $H_0$ doğruysa test istatistiğinin nasıl dağılacağıdır. İkinci eğri, gerçek bir etki varsa ($H_1$) nasıl dağılacağıdır ve birinciden etki kadar sağa kaymıştır. Test bir eşik (critical value) koyar: istatistik eşiği geçerse $H_0$ reddedilir.

- Birinci eğrinin eşiği geçen kuyruğu **α**'dır: etki yokken boşuna alarm.
- İkinci eğrinin eşiğin solunda kalan kısmı **β**'dır: etki varken kaçırma.
- İkinci eğrinin eşiği geçen kısmı **power**'dır.

İki eğri birbirinden ne kadar uzaksa ve ne kadar dar ise, ikinci eğrinin daha büyük kısmı eşiği geçer ve power artar. Bu eğrileri kaydırıcılarla [Type I, Type II error ve power](#hata-guc) sayfasındaki simulation'da görebilirsin.

## Power'ı ne artırır?

İki eğriyi birbirinden uzaklaştıran ya da daraltan her şey power'ı artırır. Beş yol vardır. Aşağıdaki tabloda hepsi aynı örnek üzerinde gösteriliyor: ampullerin ortalama ömrü 1.200 saat, standart sapma σ = 300 saat, yeni hattın gerçek ortalaması 1.265 saat (fark 65 saat), 100 ampul, α = 0,05, tek yönlü test. Bu durumda power **%70**'tir.

| Ne değişir? | Neden power artar? | Örnekte power |
|---|---|---|
| Daha büyük örneklem: 100 yerine 200 ampul | Ortalamanın gürültüsü ($\sigma/\sqrt{n}$) azalır, eğriler daralır | %70 → **%92** |
| Daha az gürültü: σ = 300 yerine 200 | Ölçümler daha tutarlı, eğriler daralır | %70 → **%95** |
| Daha büyük etki: fark 65 yerine 100 saat | İki eğri birbirinden daha uzak | %70 → **%95** |
| Daha büyük α: 0,05 yerine 0,10 | Eşik sola kayar, ikinci eğrinin daha çok kısmı eşiği geçer | %70 → **%81** |
| Doğru yönde tek yönlü test (two-sided yerine) | α'nın tamamı tek kuyruğa konur, eşik daha alçakta | two-sided'da %58, one-sided'da **%70** |

Bunların hepsi aynı derecede kullanışlı değildir. Etkiyi büyütmek genelde elimizde değildir. α'yı büyütmek daha çok false positive demektir. Tek yönlü test, ancak ters yöndeki bir sonuç gerçekten ilgisizse doğrudur. Pratikte iki gerçek kol vardır: **daha çok veri** ve **daha az gürültü**. Gürültüyü azaltmanın yolları: daha hassas bir ölçüm, eşleştirilmiş tasarım (aynı kişileri önce ve sonra ölçmek), A/B testlerinde CUPED gibi variance reduction yöntemleri.

**Kısaca:** power; örneklem, effect size ve α büyüdükçe, gürültü azaldıkça artar. Gerçek hayatta en çok kullanılan iki kol daha fazla veri ve daha az gürültüdür.

## Dört sayı birbirine bağlıdır

Power analizinde dört sayı vardır ve herhangi üçü seçilince dördüncüsü kendiliğinden belli olur:

| Sayı | Ne demek? | Tipik değer | Kim seçer? |
|---|---|---|---|
| α | Boşuna alarm olasılığı | 0,05 | Alan geleneği, hatanın bedeli |
| Power ($1 - \beta$) | Gerçek etkiyi yakalama olasılığı | 0,80 ya da 0,90 | Etkiyi kaçırmanın bedeli |
| Effect size | Yakalamak istediğin en küçük etki | Konuya göre | İş tarafı ve geçmiş veri |
| $n$ | Örneklem büyüklüğü | Hesaplanır | Diğer üçünden çıkar |

En sık sorulan soru "kaç kişi gerekir?" olduğu için genelde α, power ve effect size seçilir, $n$ hesaplanır. Ama ters yönde de kullanılabilir: "elimde sadece 200 kişi var, hangi büyüklükteki etkiyi %80 ihtimalle yakalayabilirim?" Bu sorunun cevabına **MDE (minimum detectable effect)** denir.

Tek ortalamalı z-test için sample size formülü:

$$n = \left(\frac{(z_{1-\alpha} + z_{1-\beta})\,\sigma}{\Delta}\right)^2$$

- $n$: gereken örneklem büyüklüğü; $\sigma$: ölçümlerin standart sapması; $\Delta$: yakalamak istediğin fark ($\mu_A - \mu_0$).
- $z_{1-\alpha}$: α'ya karşılık gelen eşik (tek yönlü, α = 0,05 için 1,645); $z_{1-\beta}$: istenen power'a karşılık gelen değer (%80 için 0,842, %90 için 1,282).

Formül üç şeyi açıkça gösterir. Fark ($\Delta$) paydada ve karesi alınıyor: farkı yarıya indirirsen $n$ dört katına çıkar. σ payda ve karesi alınıyor: gürültüyü yarıya indirirsen $n$ dörtte birine iner. Daha yüksek power ya da daha küçük α, paydaki z değerlerini büyütür ve $n$'yi artırır.

**Elle hesap (ampul örneği, %90 power):** $n = \left(\dfrac{(1{,}645 + 1{,}282) \times 300}{65}\right)^2 = \left(\dfrac{878{,}1}{65}\right)^2 = 13{,}51^2 \approx$ **183 ampul**.

## Effect size'ı nasıl seçerim?

Power analizinin en zor ve en önemli adımı budur. Dört yol vardır, yukarıdan aşağıya tercih sırasıyla:

| Yol | Ne yapılır? | Örnek |
|---|---|---|
| **İş açısından anlamlı en küçük fark** | "Bundan küçük bir etki bizim için önemsiz" denen sınır seçilir | Yeni sayfanın maliyetini karşılamak için conversion en az %0,5 puan artmalı |
| **Geçmiş veri** | Benzer eski testlerde görülen etkiler incelenir | Son 20 A/B testinde başarılı olanlar conversion'ı ortalama %4 göreli artırdı |
| **Pilot çalışma** | Küçük bir ön çalışmadan effect size tahmin edilir; ama küçük pilotlar etkiyi abartma eğilimindedir, bu yüzden tahmin biraz küçültülerek kullanılır | Pilotta d = 0,6 çıktı, planlama için 0,4-0,5 alınır |
| **Genel kurallar** | Başka bilgi yoksa Cohen'in kuralları: d = 0,2 küçük, 0,5 orta, 0,8 büyük | Son çare olarak kullanılır |

Burada sık yapılan bir hata vardır: effect size'ı "umduğumuz etki" olarak seçmek. Umut genelde iyimserdir. Planlama, **kaçırmak istemediğin en küçük etki** üzerine yapılmalıdır.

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

## Simulation: power eğrisi

<!-- sim -->

## Sık yapılan hatalar

- **Testi yaptıktan sonra power hesaplamak (post-hoc power).** Gözlenen etkiyle hesaplanan power, p-value'nun başka bir yazılışıdır ve yeni bilgi vermez: p büyükse "power" da düşük çıkar. *Nasıl anlaşılır:* raporda power, testin sonucundan sonra ve gözlenen effect size ile hesaplanmıştır. *Çözüm:* power analizini testten önce, kaçırmak istemediğin en küçük etki için yap. Test bittikten sonra ise güven aralığını raporla: aralık genişse "veri yetersiz" demenin dürüst yolu budur.
- **Küçük bir pilottaki etkiyi olduğu gibi kullanmak.** Küçük çalışmalarda yalnızca şans eseri büyük çıkan etkiler dikkat çeker; pilot etkiyi abartır. *Nasıl anlaşılır:* pilot 20-30 kişilik ve etki beklenenden büyük. *Çözüm:* pilot etkisini küçülterek kullan (örneğin yarısı ile üçte ikisi arası) ya da iş açısından anlamlı en küçük farkı esas al.
- **Birden çok test yapılacağını unutmak.** 5 metrik Bonferroni ile test edilecekse her biri için α = 0,01 olur ve gereken örneklem büyür. *Nasıl anlaşılır:* plan tek bir α = 0,05 ile yapılmış ama raporda birkaç metrik var. *Çözüm:* power hesabında düzeltilmiş α'yı kullan ya da bir ana metrik seç.
- **Kayıpları hesaba katmamak.** Hesap 200 kişi dedi, ama katılımcıların %20'si çalışmayı yarıda bırakıyor. *Nasıl anlaşılır:* geçmiş çalışmalarda bırakma oranı yüksek. *Çözüm:* hesaplanan sayıyı beklenen kalma oranına böl: $200 / 0{,}8 = 250$ kişiyle başla.
- **Düşük power'lı bir çalışmada çıkan "anlamlı" sonuca fazla güvenmek.** Power düşükken anlamlı çıkan sonuçlar, etkiyi genelde olduğundan büyük gösterir, çünkü yalnızca şans eseri büyük çıkan tahminler eşiği geçebilmiştir. *Nasıl anlaşılır:* küçük örneklem, p 0,05'in hemen altında, etki beklenenden çok büyük. *Çözüm:* sonucu yeni ve yeterli power'lı bir çalışmayla tekrarla.

## Python ile

```python
from statsmodels.stats.power import TTestIndPower, FTestAnovaPower, GofChisquarePower
from scipy.stats import norm
import numpy as np

# Ampul örneği (tek ortalama, one-sided z-test): 100 ampulle power
mu0, muA, sigma, n, alpha = 1200, 1265, 300, 100, 0.05
se = sigma / np.sqrt(n)
power = 1 - norm.cdf(norm.ppf(1 - alpha) - (muA - mu0) / se)        # ≈ 0.70

# %90 power için gereken ampul sayısı
n_req = ((norm.ppf(1 - alpha) + norm.ppf(0.90)) * sigma / (muA - mu0)) ** 2   # ≈ 182.4 → 183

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

# MDE: grup başına 200 kişiyle %80 power'da yakalanabilecek en küçük d
TTestIndPower().solve_power(nobs1=200, alpha=0.05, power=0.8)         # ≈ 0.28
```

## Kendini test et

<details><summary><b>1. Bir A/B testinde p = 0,30 çıktı ve testin power'ı %25'ti. "Yeni tasarımın etkisi yok" diyebilir misin?</b></summary>

Hayır. Power %25 ise, gerçek bir etki olsa bile test onu 4 seferden 3'ünde kaçırırdı. Bu sonuç "etki yok" değil, "bu veriyle bir şey söyleyemiyoruz" demektir. Güven aralığına bak: büyük olasılıkla hem sıfırı hem de anlamlı büyüklükte etkileri içeriyordur.
</details>

<details><summary><b>2. Yakalamak istediğin etki d = 0,4'ten d = 0,2'ye inerse gereken örneklem ne olur?</b></summary>

Yaklaşık 4 katına çıkar, çünkü $n$, $d^2$ ile ters orantılıdır. d = 0,4 için grup başına yaklaşık 100 kişi gerekirken d = 0,2 için yaklaşık 394 kişi gerekir.
</details>

<details><summary><b>3. Elinde grup başına 200 kişi var ve başka veri toplayamıyorsun. Power analizi yine de işe yarar mı?</b></summary>

Evet, ters yönde. α = 0,05 ve %80 power ile 200'er kişi, en az d ≈ 0,28 büyüklüğündeki etkileri güvenilir şekilde yakalar (MDE). Beklediğin etki bundan küçükse testi yapmadan önce bunu bilmek, boşa giden bir deneyi önler.
</details>

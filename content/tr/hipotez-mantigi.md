## Neden bu konu?

Her A/B test, her "bu feature önemli mi?", her "yeni model gerçekten iyileşti mi?" sorusunun altında bir **hypothesis test** vardır. Neredeyse her test'in ürettiği sayı, **p-value**, bilimde ve iş dünyasında en çok kullanılan ve en çok yanlış anlaşılan sayılardan biridir. Bütün bilim alanları, nasıl kullanıldığı yüzünden sonuçlarını yeniden kontrol etmek zorunda kaldı.

Bu konu mantığı adım adım kuruyor, p-value'nun ne olduğunu tek düz bir cümleyle söylüyor, ne **olmadığını** sıralıyor ve etrafındaki tartışmayı anlatıyor; böylece onu kullanırken kandırılmazsın.

> **Gerçek hayatta:** Bir mahkeme bir hypothesis test'tir. Başlangıç varsayımı "masum"dur ($H_0$). Savcı delil getirir. Delil masum biri için çok olası değilse karar "suçlu"dur ($H_0$ reddedilir). Değilse karar "suçsuz"dur ve bu, "masum olduğu kanıtlandı" ile **aynı şey değildir**. Delil yokluğu masumiyetin delili değildir.

## Beş adım

1. **Hipotezleri kur.** $H_0$ (null): "hiçbir şey olmuyor", fark yok, etki yok. $H_1$ (alternative): şüphelendiğin şey.
2. **Bir test statistic seç**: verinin $H_0$'ın öngördüğünden ne kadar uzak olduğunu ölçen bir sayı (z, t, χ², mean farkı...).
3. **α'yı veriyi görmeden belirle** (genelde 0,05): $H_0$ doğruyken ne sıklıkla kandırılmayı kabul ettiğin.
4. **p-value'yu hesapla**: $H_0$ doğruysa veri ne kadar şaşırtıcı.
5. **Karar ver**: $p \le \alpha$ ise $H_0$'ı reddet. Değilse $H_0$'ı **reddedemezsin**. Sonra sonucu etkinin büyüklüğüyle birlikte düz bir dille yaz.

**Çözümlü örnek (ampuller).** Bir fabrikanın ampulleri ortalama 1.200 saat dayanıyor (σ = 300). Yeni bir üretim hattı ortalama ömrü 1.265 saat olan 100 ampul üretiyor. Daha mı iyi, yoksa şans mı?

- $H_0$: yeni hat daha iyi değil: $\mu = 1200$. $H_1$: daha uzun dayanıyor: $\mu > 1200$ (tek yönlü).
- Test statistic: $z = \dfrac{1265 - 1200}{300/\sqrt{100}} = \dfrac{65}{30} = 2,17$.
- p-value: $P(Z \ge 2,17) = $ **0,015**.
- Karar: 0,015 < 0,05, $H_0$ reddedilir.
- Sonuç: "Yeni hat daha iyi olmasaydı, bu kadar yüksek bir ortalama sadece %1,5 ihtimalle görülürdü. Veri daha uzun bir ömrü destekliyor, yaklaşık 65 saat fazla (%95 CI kabaca 6 ile 124 saat)."

Aynı karara üç eşdeğer yoldan varılır: istatistiği kritik değerle karşılaştır (2,17 > 1,645), p'yi α ile karşılaştır ya da confidence interval'ın 1.200'ü içerip içermediğine bak.

## Tek cümlede p-value

> **p-value, $H_0$ doğru olsaydı, en az seninki kadar uç bir veri görme olasılığıdır.**

Hepsi bu. **$H_0$ altında şaşkınlığın** bir ölçüsüdür. Küçük bir p şunu söyler: "hiçbir şeyin olmadığı bir dünyada bu veri alışılmadık olurdu".

<!-- fig:coinp -->

**Çözümlü örnek (yazı-tura).** Bir arkadaşının parası 20 atışta 15 tura veriyor.
- $H_0$: para adil, p = 0,5. $H_1$: adil değil, p ≠ 0,5 (iki yönlü).
- Test statistic: tura sayısı, 15.
- p-value: adil bir parada 15 ya da daha fazla, veya 5 ya da daha az tura olasılığı = **0,041**.
- α = 0,05'te karar: $H_0$ reddedilir.
- Sonuç: "Adil bir para bu kadar dengesiz bir sonucu sadece %4 civarında verirdi. Paranın hileli olduğuna dair bir miktar kanıt var, ama 20 atış az veri; arkadaşını suçlamadan önce daha çok at."

## p-value ne DEĞİLDİR

| Yaygın okuma | Neden yanlış |
|---|---|
| "p = 0,03, yani $H_0$'ın doğru olma olasılığı %3" | p, $H_0$'ın doğru olduğu **varsayılarak** hesaplanır; $H_0$'ın olasılığı olamaz. Bunun için bir prior gerekir (Bayesian) |
| "p = 0,03, yani etkinin gerçek olma olasılığı %97" | Aynı hata, tersten |
| "p = 0,03, yani sonucun tesadüf olma olasılığı %3" | p, $H_0$ verildiğinde veri hakkındadır; bu sonucun tesadüf olması hakkında değil |
| "p = 0,001, p = 0,04'ten daha büyük bir etki demek" | p, effect size ile sample size'ı karıştırır; devasa n ile minicik bir etki minicik bir p verir |
| "p = 0,20, yani etki yok" | Verinin etkiyi gürültüden ayıramadığı anlamına gelir; küçük n'de gerçek etkiler sıkça büyük p verir |
| "p = 0,049 ile p = 0,051 zıt sonuçlar" | Pratikte aynı kanıttır |
| "p < 0,05, yani önemli" | Statistical significance ≠ pratik önem |

**"Significant" bir sonuç ne sıklıkla yanlış alarmdır?** Test ettiğin fikirlerin ne kadarının gerçekten doğru olduğuna bağlıdır. Test edilen fikirlerin sadece %10'unda gerçek bir etki olsun, power %80 ve α = 0,05. 1.000 testte: 100 gerçek etki → 80 yakalanır; 900 boş fikir → 45 false positive. Yani herkes p < 0,05'i doğru kullansa bile **125 "significant" sonucun 45'i (%36) yanlıştır**.

## p-value simülatörü

<!-- sim:pvalsim -->

Simülatörden üç ders:
1. **$H_0$ altında p-value uniform dağılır.** 0'dan 1'e her değer eşit olasılıklıdır; dürüst deneylerin %5'i şans eseri 0,05'in altına düşer. α budur.
2. **Gerçek bir etki varsa p-value'lar 0'ın yakınına yığılır**; ne kadar güçlü yığıldığı n'e ve effect size'a bağlıdır: o oran **power**'dır.
3. **Esnek analiz p'nin anlamını yok eder.** 20 metriğe bakıp en iyisini raporlamak, hiçbir etki yokken %64 ihtimalle "significant" bir sonuç verir. Peeking yapıp ilk p < 0,05'te durmak da false positive'leri %5'in çok üstüne çıkarır.

## p-value neden tartışılıyor

**0,05 eşiği bir gelenek, doğa yasası değil.** 20. yüzyılın başlarında "ikinci kez bakmaya değer" için kaba bir rehber olarak önerildi. Zamanla yayın ve ürün kararları için geçti/kaldı kapısına dönüştü.

**p-hacking (çatallanan yollar bahçesi).** Her biri tek başına makul birçok küçük seçim: hangi outlier'lar atılacak, hangi alt grup, hangi metrik, hangi covariate'ler, veri toplamayı ne zaman durduracağın. Yeterince denersen bir şey 0,05'i geçer. Her adım masum olabilir; birlikte gürültüyü "bulgu"ya çevirirler.

**Publication bias.** Dergiler (ve şirket içi sunumlar) significant sonuçları sever. Significant olmayanlar çekmeceye gider. Yayınlanan kayıt böylece şanslı tesadüfleri fazla temsil eder ve effect size'ları abartır.

**Replication crisis.** 2010'larda büyük projeler, özellikle psikoloji ve biyomedikalde, iyi bilinen çalışmaları tekrarlamaya çalıştı. Büyük bir kısmı tekrarlanamadı ya da çok daha küçük etkilerle tekrarlandı. Düşük power, p-hacking ve publication bias birlikte bunun çoğunu açıklıyor.

**İstatistikçiler ne dedi.** Profesyonel istatistik dernekleri kısaca şunu söyleyen açıklamalar yayınladı: p-value bir hipotezin doğru olma olasılığını ya da bir etkinin büyüklüğünü ölçmez; bilimsel sonuçlar ve iş kararları sadece p'nin bir eşiği geçip geçmemesine dayanmamalı; doğru çıkarım analizin tam şeffaflığını gerektirir. Bazı araştırmacılar yeni keşifler için daha sıkı bir varsayılan eşik (0,005) önerdi; diğerleri "significant" kelimesini tamamen bırakmayı önerdi.

> **Gerçek hayatta:** Bir pazarlama ekibi 15 kampanya varyantı deniyor, "25–34 yaş Android kullanıcılarında sitede kalma süresi" için p = 0,03 olan birini buluyor ve yayınlıyor. Sonraki çeyrekte etki kayboluyor. Hiçbir şey uydurulmadı: sadece birçok yolu denediler ve iyi görüneni raporladılar.

### Devasa örneklemler ve küçük örneklemler

- **Devasa n minicik etkileri significant yapar.** Grup başına 2 milyon kullanıcıyla %10,0 ve %10,1 conversion: z ≈ 3,3, p ≈ **0,0009**. Çok "significant", ama 0,1 puanlık artış mühendislik emeğini karşılamayabilir.
- **Küçük n büyük etkileri gizler.** Grup başına 8 kullanıcıyla büyük bir etki (Cohen's d = 0,8) sadece yaklaşık **%32** ihtimalle yakalanır. Burada "significant değil" çoğunlukla "çalışma çok küçüktü" demektir.

## p-value ile birlikte (ya da onun yerine) ne raporlanmalı

| Rapor | Ne ekler |
|---|---|
| **Effect size** (mean farkı, puan cinsinden artış, Cohen's d, odds ratio) | Etkinin insanların umursadığı birimlerde ne kadar büyük olduğu |
| **Confidence interval** | Veriyle uyumlu etkilerin aralığı: hem büyüklük hem hassasiyet |
| **Power / sample size planı** | "Significant değil" bir sonucun anlamlı bir etkiyi yakalayabilecek durumda olup olmadığı |
| **Bayes factor ya da posterior olasılık** | $H_1$ **ve** $H_0$ lehine kanıt; bir prior ile doğrudan olasılık ifadesi |
| **Pre-registration** (hipotez, ana metrik, sample size ve analiz veriden önce yazılır) | Çatallanan yolları kaldırır; p'yi yeniden anlamlı kılar |
| **Çoklu test düzeltmeleri** (Bonferroni, FDR) | Çok şey test ederken false positive'leri kontrol altında tutar |
| **Replication** | En güçlü kanıt: etki yeni veride yeniden ortaya çıkar |

İyi bir sonuç şöyle okunur: "B conversion'ı 0,8 puan artırdı (%95 CI 0,2 ile 1,4, p = 0,01), önceden kaydedilmiş hipotezle uyumlu." Şöyle değil: "B significant çıktı."

## ML'de nerede karşımıza çıkar

| Yer | Altındaki hypothesis test |
|---|---|
| Production'da yeni bir modeli A/B test etmek | $H_0$: eski modelle aynı conversion / ciro |
| "Model B test set'te model A'dan daha mı iyi?" | Paired test (McNemar, paired bootstrap, 5×2 cv t-test) |
| Regression çıktısı (`P>|t|`) | $H_0$: bu coefficient 0 |
| Univariate test'lerle feature selection (`f_classif`, `chi2`) | $H_0$: feature target ile ilgisiz; çok test → multiple comparison problemi |
| Drift tespiti (KS test, PSI eşikleri) | $H_0$: bugünkü veri training dağılımından geliyor; devasa n ile zararsız minik drift'ler "significant" olur |
| Test set üzerinde raporlanan hyperparameter araması | Çatallanan bir yol: birçok ayarı deneyip aynı veride en iyisini raporlamak ML için p-hacking'tir |

## Problemler ve nasıl çözülür

**1. p-hacking / çok sayıda karşılaştırma.**
- *Tespit:* birçok metrik, segment ya da varyant test edilmiş; sadece significant olanlar raporlanmış; p-value'lar 0,05'in hemen altında kümelenmiş.
- *Çözüm:* tek bir ana metrik ve analizi önceden kaydet; çoklu testler için düzelt (Bonferroni: α / m; Benjamini–Hochberg ile FDR); ikincil bulguları bir sonraki test için hipotez olarak ele al.
- *Örnek:* α = 0,05'te 20 metrik → en az bir false positive olasılığı = 1 − 0,95²⁰ ≈ %64. Bonferroni ile (her biri α = 0,0025) yeniden yaklaşık %5'e iner.

**2. Peeking ve erken durdurma.**
- *Tespit:* test "significant olur olmaz" durdurulmuş; canlı p-value gösteren günlük dashboard'lar.
- *Çözüm:* sample size'ı bir power analysis ile sabitle ve bir kez bak; ya da peeking için tasarlanmış sequential yöntemler (alpha spending, always-valid p-value'lar) veya önceden belirlenmiş bir Bayesian karar kuralı kullan.

**3. Significant ama önemsiz.**
- *Tespit:* devasa n, minicik etki, çok küçük p.
- *Çözüm:* testten önce **harekete geçmeye değer minimum etkiyi** belirle; effect size ve CI raporla; CI'ın o minimumu geçip geçmediğine göre karar ver.

**4. Significant olmamayı "etki yok" diye okumak.**
- *Tespit:* küçük n, geniş CI, "feature işe yaramıyor" gibi bir sonuç.
- *Çözüm:* CI'ı raporla ("−1 ile +4 puan arası her şey veriyle uyumlu"); power'ı hesapla; gerçekten "anlamlı bir fark yok" göstermen gerekiyorsa equivalence test (TOST) kullan.

**5. Veriye baktıktan sonra test etmek.**
- *Tespit:* hipotez, test edildiği aynı veriyi gezerek oluşturulmuş ("bu segment farklı görünüyor, test edelim").
- *Çözüm:* keşif ve doğrulamayı ayır: verinin bir kısmında (ya da bir dönemde) keşfet, taze veride test et.

## Python

```python
import numpy as np
from scipy import stats

# Ampuller: tek yönlü z-test
z = (1265 - 1200) / (300 / np.sqrt(100))
print(z, stats.norm.sf(z))                          # 2.17, 0.015

# Yazı-tura: exact iki yönlü binomial test
print(stats.binomtest(15, 20, 0.5).pvalue)          # 0.041

# H0 altında p-value'ları simüle et: uniform çıkarlar
rng = np.random.default_rng(0)
p = [stats.ttest_ind(rng.normal(size=50), rng.normal(size=50)).pvalue for _ in range(5000)]
print(np.mean(np.array(p) < 0.05))                  # ~0.05

# Çoklu test düzeltmeleri
from statsmodels.stats.multitest import multipletests
pvals = [0.001, 0.008, 0.039, 0.041, 0.042, 0.06, 0.074, 0.205]
for method in ["bonferroni", "fdr_bh"]:
    reject, p_adj, _, _ = multipletests(pvals, alpha=0.05, method=method)
    print(method, reject)
```

## Sık yapılan hatalar

- **"p, $H_0$'ın doğru olma olasılığıdır."**
- **"Significant değil" = "etki yok".**
- **α'yı, metriği ya da test'i veriyi gördükten sonra seçmek.**
- **p'yi effect size ve confidence interval olmadan raporlamak.**
- **İki yönlü test significant çıkmadı diye tek yönlüye geçmek.**
- **Çok sayıda test yapıp düzeltme olmadan kazananları raporlamak.**

## Kendini test et

<details><summary><b>1. Bir çalışma p = 0,04 raporluyor. İş arkadaşın "Demek ki yeni ilacın işe yarama olasılığı %96" diyor. Yanlış olan ne ve böyle bir şey söyleyebilmek için neye ihtiyacın olurdu?</b></summary>

p = 0,04 şu demektir: ilacın hiçbir etkisi olmasaydı, bu kadar uç bir veri %4 ihtimalle ortaya çıkardı. Bu, **$H_0$ verildiğinde veri** hakkında bir olasılıktır; $H_0$ ya da $H_1$ hakkında değil. "İlacın işe yarama olasılığı"nı elde etmek için bir prior ile (bu tür ilaçların genel olarak ne kadar makul olduğu) Bayesian bir analiz gerekir. Test edilen ilaçların sadece küçük bir kısmı işe yarıyorsa, p = 0,04 olan birçok sonuç false positive'dir.
</details>

<details><summary><b>2. Grup başına 3 milyon kullanıcılı bir A/B test %4,00 ve %4,05 conversion buluyor, p = 0,002. B'yi yayınlamalı mısın?</b></summary>

Fark neredeyse kesin gerçek (p küçük, n devasa) ama minicik: 0,05 puan, yaklaşık %1,25 göreli artış. Yayınlayıp yayınlamamak p'ye değil, B'nin maliyetine ve 0,05 puanın değerine bağlı. Artışın confidence interval'ına bak ve harekete geçmeye değer bulduğun minimum etkiyle karşılaştır.
</details>

<details><summary><b>3. Bir ekip yeni bir onboarding akışını 40 kullanıcıda test ediyor ve p = 0,30 buluyor. "Onboarding değişiklikleri önemsiz" sonucuna varıyorlar. Ne dersin?</b></summary>

40 kullanıcıyla test'in power'ı çok düşük: oldukça büyük bir etki bile sıkça p > 0,05 verirdi. p = 0,30 "veri bir şey söyleyemiyor" demektir, "etki yok" değil. Etkinin confidence interval'ını göster (muhtemelen geniş, hem anlamlı kazançları hem kayıpları içeriyor), önemsedikleri minimum etkiyi yakalamak için gereken sample size'ı hesapla ve yeterli power'a sahip bir test çalıştır.
</details>

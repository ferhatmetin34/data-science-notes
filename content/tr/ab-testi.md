## Bu konu neden var?

Önceki sayfalardaki her test "bu fark gerçek mi?" sorusunu cevaplıyor. **A/B test** bir adım daha ileri gider: farkı kontrollü bir şekilde **kendimiz yaratırız**, böylece neyin neye **sebep olduğunu** söyleyebiliriz. Kullanıcıların yarısına eski sayfayı (A, **control**), yarısına yeni sayfayı (B, **variant**) göster, **rastgele ata** ve karşılaştır. Kimin neyi göreceğine sadece şans karar verdiği için iki grup geri kalan her şeyde (yaş, cihaz, ruh hali, günün saati) benzerdir; sonuçtaki bir fark değişikliğin kendisine bağlanabilir.

Bu sayfa sürecin tamamını anlatıyor: testi tasarlamak, metrik seçmek, **sample size** hesaplamak, sonucu analiz etmek ve klasik tuzaklar: **peeking**, **sample ratio mismatch**, novelty effect, çok sayıda metrik, istatistiksel ve pratik anlamlılık.

> **Gerçek hayatta:** Bir fırın, yeni bir tabelanın daha çok müşteri getirip getirmediğini bilmek istiyor. Tabelayı aralıkta asar ve satışlar artarsa, sebep tabela mı yılbaşı mı? Her sabah yazı-tura atıp tabelanın çıkıp çıkmayacağına karar verirse, birkaç hafta sonra "tabelalı günler" ile "tabelasız günleri" adil şekilde karşılaştırabilir. Yılbaşı iki tür günü de etkiler. O yazı-tura randomization'dır.

## Süreç

```mermaid
flowchart LR
    H[Hipotez ve metrik] --> P[Sample size ve süre]
    P --> R{Rastgele atama}
    R -- %50 --> A[Control A]
    R -- %50 --> B[Variant B]
    A --> C[Kontroller: SRM, guardrail]
    B --> C
    C --> D[Analiz: etki, CI, p]
    D --> E[Karar]
```

1. **Hipotez:** "Ürün sayfasında teslimat tarihini göstermek conversion'ı artırır, çünkü kullanıcılar ürünün ne zaman geleceğinden emin değil."
2. **Metrikler**, testten **önce** belirlenir:
   - **Primary metric** (OEC, overall evaluation criterion da denir): kararın dayandığı tek sayı. Örneğin conversion rate.
   - **Guardrail metrikleri**: kötüleşmemesi gereken şeyler, örneğin sayfa yüklenme süresi, iadeler ya da abonelikten çıkışlar.
   - **İkincil metrikler**: kararı belirlemeden *nedenini* açıklamaya yardım eder.
3. **Randomization birimi:** genelde **kullanıcı** (sayfa görüntülemesi değil), böylece aynı kişi hep aynı versiyonu görür.
4. **Sample size ve süre:** önceden hesaplanır (aşağıda), tam haftalar halinde.
5. **Çalıştır, kontrol et, analiz et, karar ver.**

| Metrik | Formül | Tipik test | Örnek |
|---|---|---|---|
| Conversion rate | alıcı / ziyaretçi | İki oran z-test | %10,0'a karşı %11,0 |
| CTR | tıklama / gösterim | İki oran z-test (gösterim bazında randomize edildiyse) ya da delta method | Banner A %0,75, B %0,56 |
| Kullanıcı başına gelir | toplam gelir / kullanıcı | Welch t-test, bootstrap (kalın kuyruk) | 41 TL'ye karşı 43,5 TL |
| Ortalama sepet tutarı | gelir / sipariş | **Ratio metric**: delta method ya da bootstrap | 520 TL'ye karşı 490 TL |
| CPA | maliyet / dönüşüm | Bootstrap | Satılan TV başına 40 TL |
| Retention | 7. gün aktif kullanıcı / kullanıcı | İki oran z-test | %31'e karşı %33 |

## Sample size: başlamadan karar ver

Kaç kullanıcıya ihtiyacın olduğunu dört girdi belirler:

- **Baseline oranı** $p_0$: bugünkü conversion.
- **MDE** (minimum detectable effect): **harekete geçmeye değecek** en küçük iyileşme. Daha küçük bir MDE çok daha fazla kullanıcı ister.
- **α:** kabul ettiğin false positive oranı, genelde 0,05.
- **Power** $1 - \beta$: MDE gerçekse onu yakalama ihtimali, genelde 0,80.

İki oran için, grup başına:

$$n \approx \frac{(z_{1-\alpha/2} + z_{1-\beta})^2 \, \big[p_0(1-p_0) + p_1(1-p_1)\big]}{(p_1 - p_0)^2}$$

- $n$: grup başına gereken kullanıcı sayısı; $p_0$: mevcut (baseline) oran; $p_1$: yakalamak istediğimiz yeni oran; $p_1 - p_0$: MDE (en küçük önemli fark).
- $z_{1-\alpha/2}$: iki yönlü test için kritik değer (α = 0,05'te 1,96); $z_{1-\beta}$: istenen power'a karşılık gelen değer (%80'de 0,84).

İşin anahtarı payda: **MDE'yi yarıya indirmek n'yi 4 katına çıkarır**.

**Çözümlü örnek.** Baseline %10. %11'e çıkışı (+1 puan, %10 göreli artış) α = 0,05 ve power 0,80 ile yakalamak istiyoruz:

$$n \approx \frac{(1,96 + 0,84)^2 (0,10 \times 0,90 + 0,11 \times 0,89)}{0,01^2} = \frac{7,85 \times 0,188}{0,0001} \approx \textbf{grup başına 14.750}$$

| Yakalanacak artış | Grup başına kullanıcı |
|---|---|
| %10 → %12 (+%20) | yaklaşık 3.840 |
| %10 → %11 (+%10) | yaklaşık 14.750 |
| %10 → %10,5 (+%5) | yaklaşık 57.760 |

Günde 5.000 ziyaretçiyle 2 × 14.750 = 29.500 kullanıcı 6 gün sürer, yani testi **bir tam hafta** çalıştır. +%5'i yakalamak yaklaşık 23 gün sürer: 4 hafta çalıştır ya da daha büyük bir MDE kabul et.

<!-- sim:abplan -->

> **Gerçek hayatta:** Bir testi planlamak büyüteç seçmeye benzer. Bir madeni parada çizik olup olmadığını görmek için ucuz bir büyüteç yeter. Saç teli inceliğinde bir çatlağı görmek için mikroskop gerekir (çok sayıda kullanıcı). Önce MDE'ye karar vermek, ne kadar küçük bir çatlağı umursadığına karar vermektir.

## Çözümlü örnek: sonucu analiz etmek

Test bir hafta sürdü, her grupta 14.750 kullanıcı.

| | Kullanıcı | Alıcı | Conversion |
|---|---|---|---|
| A (control) | 14.750 | 1.470 | %9,97 |
| B (teslimat tarihi gösteriliyor) | 14.750 | 1.625 | %11,02 |

- **Önce kontrol: sample ratio mismatch (SRM).** Planlanan 50 / 50, gelen 14.750 / 14.750. Sorun yok (sonraki bölüme bak).
- $H_0$: $p_B = p_A$, teslimat tarihini göstermek conversion'ı değiştirmiyor. $H_1$: $p_B \ne p_A$.
- **Test istatistiği:** pooled oran $\hat p = 3.095 / 29.500 = 0,1049$; $z = \dfrac{0,1102 - 0,0997}{\sqrt{0,1049 \times 0,8951 \times (2/14.750)}} = $ **2,94**.
- **p-value:** **0,003**.
- **Effect size ve CI:** fark **+1,05 puan** (%95 CI **+0,35 ile +1,75** puan), göreli artış **+%10,5**.
- **Karar:** $H_0$ reddedilir.
- **Sonuç:** "Teslimat tarihini göstermek conversion'ı yaklaşık 1 puan artırıyor (makul aralık 0,35 ile 1,75). CI'nın alt ucu bile özelliğin maliyetinden değerli, yayınla. Guardrail'ler (yüklenme süresi, iadeler) değişmedi."

> **Gerçek hayatta:** Sadece "anlamlı" değil, **CI** raporla. Bir yönetici "+1,05 puan, en az +0,35" ile doğrudan harekete geçebilir. "p = 0,003" masada ne kadar para olduğunu söylemez.

## İstatistiksel ve pratik anlamlılık

CI ile MDE'nin dört kombinasyonu, her biri bir kararla:

| Sonuç | CI nasıl görünüyor | Karar | Örnek |
|---|---|---|---|
| Anlamlı **ve** önemli | CI'nın tamamı 0'ın üstünde, MDE'nin üstünde ya da ona yakın | Yayınla | +1,05 puan, CI +0,35 ile +1,75, MDE 1 puan |
| Anlamlı ama **önemsenmeyecek kadar küçük** | CI 0'ın üstünde ama tamamen MDE'nin altında | Genelde uğraşmaya değmez (maliyet, karmaşıklık) | 2 milyon kullanıcı, +0,1 puan, CI +0,04 ile +0,16 |
| Anlamlı değil, CI **0 etrafında dar** | CI önemli olabilecek her etkiyi dışlıyor | "Anlamlı bir etki yok"un gerçek kanıtı | MDE 1 puanken CI −0,2 ile +0,3 puan |
| Anlamlı değil, CI **geniş** | CI hem 0'ı **hem de** büyük etkileri içeriyor | Sonuçsuz: test çok küçüktü | CI −0,8 ile +2,5 puan |

Son satır A/B testing'de en çok yanlış okunan sonuçtur: test yeterli power'a sahip değilse "anlamlı değil", "etki yok" demek **değildir**.

## Tuzak 1: peeking

Dashboard'a her gün bakıp **p < 0,05 olur olmaz durmak** verimli gelir. Ama veri gelirken p-value rastgele dolaşır ve yeterince bakınca, hiçbir şey olmasa bile bir noktada 0,05'in altına iner. 30 gün boyunca günlük bakışla false positive oranı **%5 yerine yaklaşık %25-30** olur.

<!-- fig:peeking -->

**Fark et:** test planlanmamış bir günde, "anlamlı olduğu için" durdurulmuş.
**Çöz**, her biri bir örnekle:

| Çözüm | Nasıl | Örnek |
|---|---|---|
| **Sabit ufuk (fixed horizon)** | n'yi önceden belirle, sonuca bir kez bak | "2 tam haftadan sonra pazartesi analiz ediyoruz, öncesinde değil" |
| **Sequential testing** (group sequential, O'Brien-Fleming gibi alpha spending) | Planlı ara bakışlar, başta daha sıkı eşiklerle | Günlük bakış serbest, ama erken durmak için z > 4 civarı gerekir |
| **Always-valid inference** (mSPRT, confidence sequences) | Ne sıklıkta bakarsan bak geçerli kalan p-value / CI'lar | Birçok deney platformu bunu kullanır |
| **Karar kurallı Bayesian** | Expected loss bir eşiğin altında (Bayesian inference konusuna bak) | B'yi seçmenin expected loss'u 0,01 puanın altına inince dur |

## Tuzak 2: sample ratio mismatch (SRM)

50 / 50 bölünme planladıysan ama 50.421'e karşı 49.123 kullanıcı geldiyse bir şey bozuktur: atamada bir bug, bir varyantın kullanıcılarının bir kısmını düşüren bir yönlendirme, farklı filtrelenen bot'lar. Gruplar artık karşılaştırılabilir değildir ve sonuç ne derse desin **güvenilmez**.

- $H_0$: bölünme planlandığı gibi 50 / 50. $H_1$: değil.
- Chi-square goodness of fit: her biri için beklenen 49.772. $\chi^2$ = **16,9**, df = 1, p = **0,00004**.
- **Karar:** reddet. **Sonuç:** "Herhangi bir metriğe bakmadan önce dur ve bug'ı bul."

%1,3'lük bir dengesizlik zararsız görünür ama 100.000 kullanıcıyla şansın çok ötesindedir. Bu kontrolü her testte otomatik çalıştır.

## Diğer tuzaklar, her biri fark etme ve çözümle

**3. Novelty ve primacy effect.**
- *Fark et:* etki ilk günlerde büyük ve sonra küçülüyor (novelty: insanlar yeni olan her şeye tıklar), ya da negatif başlayıp düzeliyor (primacy: kullanıcıların alışması gerekir). Günlük etkiyi çiz.
- *Çöz:* daha uzun çalıştır; sadece yeni kullanıcıları analiz et ya da ilk günleri çıkar.
- *Örnek:* yeniden tasarlanan bir menü 1. gün %20, 14. gün %2 daha fazla tıklama alıyor.

**4. Çok sayıda metrik ve segment.**
- *Fark et:* 30 metrik × 10 segment, rapor "Almanya'daki iPad kullanıcılarında +%8"i öne çıkarıyor.
- *Çöz:* önceden belirlenmiş tek bir primary metric; geri kalanını düzelt (BH, ANOVA konusuna bak); segment bulgularını bir sonraki testin hipotezi say.

**5. Kalın kuyruklu metrikler (gelir).**
- *Fark et:* birkaç dev sipariş her şeyi belirliyor; tek bir müşteri çıkarılınca sonuç tersine dönüyor.
- *Çöz:* winsorize (örneğin 99. percentile'da sınırla), bootstrap CI ya da conversion ile sepet tutarını ayrı test et.

**6. Analiz birimi ≠ randomization birimi olan ratio metrikler.**
- *Fark et:* kullanıcı bazında randomize edilmiş ama metrik görüntüleme (CTR) ya da sipariş (ortalama sepet tutarı) başına. Bir kullanıcının görüntülemeleri birbiriyle ilişkili.
- *Çöz:* **delta method** ya da **kullanıcılar üzerinden** bootstrap. Görüntüleme başına naive bir test çok dar CI verir.

**7. Interference (network effect).**
- *Fark et:* A ve B'deki kullanıcılar etkileşiyor: bir pazaryeri (B'deki alıcılar A'daki alıcıların alacağı stoğu alıyor), bir sosyal ağ, araç paylaşım sürücüleri.
- *Çöz:* **cluster** bazında randomize et (şehir, zaman dilimi, arkadaş grubu) ya da switchback tasarımı kullan.

**8. MDE için yetersiz trafik.**
- *Fark et:* planlayıcı 6 ay diyor.
- *Çöz:* daha cesur değişiklikler test et, daha hassas bir metrik kullan (satın alma yerine sepete ekleme) ya da **CUPED** ile variance'ı azalt.

## Variance reduction: CUPED

Kullanıcılar birbirinden çok farklı: bazıları her hafta alışveriş yapar, bazıları hiç. Kullanıcılar arası bu gürültü küçük etkileri gizler. **CUPED** (Controlled-experiment Using Pre-Experiment Data), her kullanıcının testten **önceki** davranışını kullanarak (ki variant bunu etkileyemez) bu gürültünün bir kısmını çıkarır:

$$Y^{\text{cuped}} = Y - \theta\,(X - \bar X), \qquad \theta = \frac{\text{cov}(X, Y)}{\text{var}(X)}$$

Burada $X$, testten önceki haftalarda ölçülen aynı metrik. Variance $1 - \rho^2$ çarpanıyla düşer; $\rho$, $X$ ile $Y$ arasındaki korelasyon.

**Örnek:** testten önceki ve test sırasındaki harcama ρ = 0,7 ile ilişkili. O zaman variance 1 − 0,49 = **%51**'e düşer: aynı test yaklaşık **yarı yarıya kullanıcı** ister ya da aynı kullanıcılarla daha küçük etkileri yakalar.

> **Gerçek hayatta:** Bir antrenman programının koşucuları hızlandırıp hızlandırmadığını görmek için iki grubun ham sürelerini karşılaştırmak yerine her koşucunun **sonraki** süresini kendi **önceki** süresiyle karşılaştır. Hızlı ve yavaş koşucular arasındaki farklar birbirini götürür. CUPED, rastgele karşılaştırmayı koruyarak test öncesi veriyle aynısını yapar.

## A/B'nin ötesi

Her biri, ne zaman kullanılacağına dair bir örnekle:

| Yöntem | Ne zaman | Örnek |
|---|---|---|
| **A/B/n** | Aynı anda birkaç varyant | 4 başlık: chi-square / ANOVA, sonra kontrole karşı Dunnett |
| **Multi-armed bandit** (Thompson sampling, UCB) | Temiz bir tahminden çok test **sırasında** kazanmak önemli | Sadece 1 gün güncel olan bir haber yazısının başlığı |
| **Interleaving** | Az kullanıcıyla iki ranking modelini karşılaştırmak | İki ranker'dan karıştırılmış arama sonuçları; kiminkilere tıklanıyor? |
| **Switchback** | Kullanıcılar arası interference | Saat ve şehre göre açılıp kapanan bir teslimat fiyatlama algoritması |
| **Quasi-experiment** (diff-in-diff, synthetic control) | Randomization mümkün değil | Tek bir ülkede fiyat değişikliği (causal inference bölümüne bak) |

## ML'de nerede karşına çıkar

- **Modellerin online değerlendirmesi:** offline metrikler (AUC, NDCG) çoğu zaman iş etkisine dönüşmez. Yeni bir recommender, ancak bir A/B testi daha fazla etkileşim ya da gelir gösterirse yayına çıkar.
- **Shadow mode → canary → A/B:** yeni modeli çıktısını göstermeden çalıştır, sonra kullanıcıların %1'ine göster (guardrail'leri izle), sonra tam bir A/B testi yap.
- Kişiselleştirme için **bandit'ler ve reinforcement learning**: sürekli deney.
- **Uplift modeling:** A/B test verisini, müdahaleye **kimin** tepki verdiğini öğrenmek için kullan (causal inference bölümüne bak).
- **Feedback loop'lar:** eski modelin şekillendirdiği veriyle eğitilen bir model; A/B testleri döngüyü kırmak için temiz veri verir.

## Python

```python
import numpy as np
from scipy import stats
from statsmodels.stats.proportion import proportions_ztest, proportion_effectsize, confint_proportions_2indep
from statsmodels.stats.power import NormalIndPower

# 1) Sample size: %10 -> %11, alpha 0.05, power 0.8
h = proportion_effectsize(0.11, 0.10)
print(NormalIndPower().solve_power(h, alpha=0.05, power=0.8))    # grup başına ~14.750

# 2) SRM kontrolü
print(stats.chisquare([50421, 49123]))                           # p = 0.00004: dur!

# 3) Analiz
z, p = proportions_ztest([1625, 1470], [14750, 14750])
print(z, p)                                                      # 2.94, 0.003
print(confint_proportions_2indep(1625, 14750, 1470, 14750))      # p_B - p_A için CI

# 4) CUPED
def cuped(y, x):
    theta = np.cov(x, y)[0, 1] / np.var(x, ddof=1)
    return y - theta * (x - x.mean())
# y_adj = cuped(test_sirasi_gelir, test_oncesi_gelir); sonra gruplara göre Welch t-test

# 5) Kullanıcı başına gelir için bootstrap CI (kalın kuyruk)
def boot_diff(a, b, R=10000, rng=np.random.default_rng(0)):
    d = [rng.choice(b, len(b)).mean() - rng.choice(a, len(a)).mean() for _ in range(R)]
    return np.percentile(d, [2.5, 97.5])
```

## Sık yapılan hatalar

- **Sample size planı yok**, bu yüzden "anlamlı değil" yorumlanamıyor.
- İlk p < 0,05'te **peeking ve erken durmak**.
- **SRM'i görmezden gelmek.**
- Kullanıcı iki versiyonu da görürken **sayfa görüntülemesi bazında randomize etmek**.
- **Bir tam haftadan kısa çalıştırmak**, böylece hafta içi ve hafta sonu kullanıcıları farklı karışıyor.
- Etki ve CI olmadan **sadece p raporlamak**, ya da **geniş, anlamsız bir CI'ya "etki yok" demek**.
- Sonradan **segmentlerde ve metriklerde balık avlamak**.

## Kendini test et

<details><summary><b>1. Planlanan 14 günlük bir test 3. günde p = 0,04'e ulaştı ve PM hemen yayınlamak istiyor. Ne dersin?</b></summary>

p-value'ya bakıp erken durmak false positive'leri şişirir; ilk günler ayrıca novelty effect'ten ve haftanın başında hangi tür kullanıcıların geldiğinden en çok etkilenen günlerdir. Test durmaya izin veren bir sequential sınırla tasarlanmadıysa planlanan 14 gün boyunca çalışsın. Beklemek pahalıysa gelecekteki testler için düzgün bir sequential yöntemde anlaşın.
</details>

<details><summary><b>2. Grup başına 3 milyon kullanıcıyla B'nin conversion'ı %5,30, A'nınki %5,25, p = 0,006. Yayınlansın mı?</b></summary>

İstatistiksel olarak anlamlı ama çok küçük: +0,05 puan (yaklaşık +%1 göreli). CI'yı belirlediğin MDE ve B'yi sürdürmenin maliyetiyle karşılaştır. CI'nın alt ucu mühendislik maliyetinden daha az değerliyse yayınlama; ya da sadece B bedavaysa ve guardrail'lerde bir dezavantajı yoksa yayınla.
</details>

<details><summary><b>3. Yeni recommender A/B testinde %15 daha yüksek CTR alıyor ama kullanıcı başına gelir değişmiyor. Ne oluyor olabilir?</b></summary>

Birkaç olasılık var: tıklama alan ama satın alınmayan daha ucuz ya da tık tuzağı ürünler öneriyor; tıklamalar yeni bir satın alma olmadan bir yerden başka bir yere kaydı (cannibalization); ya da bir novelty effect var. Gelir ve conversion'ı primary metric olarak kontrol et, neye tıklandığına bak, etkiyi zamana göre çiz ve CTR'ı ikincil metrik say.
</details>

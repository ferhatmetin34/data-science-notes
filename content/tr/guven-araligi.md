## Neden bu konu?

Tek başına bir tahmin yarım cevaptır. "Ortalama sepet tutarı: 35 TL" kesin gibi duruyor, ama 35 ± 0,1 mi, 35 ± 20 mi? **Confidence interval (CI)** diğer yarıyı verir: parametre için makul değerlerden oluşan bir aralık, öyle kurulmuş ki yöntem gerçeği bilinen bir oranda (ör. %95) yakalasın.

Inferential statistics'in tek başına en faydalı aracıdır: tahmini, hassasiyetini ve (göreceğimiz gibi) bir hypothesis test'in sonucunu aynı anda gösterir.

> **Gerçek hayatta:** Bir hava tahmini "yarın 24°C" ya da "yarın 21 ile 27°C arası" der. İkincisi daha dürüst ve daha faydalı: ceket alıp almayacağını bilirsin. Seçim anketleri de aynısını yapar: "A partisi: %38, hata payı ±3 puan", %35 ile %41 arası bir confidence interval'dır.

## Fikir: zıpkın değil, ağ

Net göremediğin bir balığa zıpkın atmak (point estimate) neredeyse her zaman biraz ıskalar. **Ağ** atmak (interval) çoğu zaman yakalar. Ağ ne kadar genişse o kadar sık yakalarsın, ama balığın tam nerede olduğu hakkında o kadar az şey bilirsin.

$$\text{CI} = \text{tahmin} \pm \underbrace{\text{kritik değer} \times SE}_{\text{margin of error}}$$

Bir mean için:
$$\bar{x} \pm z^{*}\frac{\sigma}{\sqrt{n}} \quad (\sigma \text{ biliniyor}) \qquad\qquad \bar{x} \pm t^{*}_{n-1}\frac{s}{\sqrt{n}} \quad (\sigma \text{ bilinmiyor, olağan durum})$$

- $\bar{x}$: örneklem ortalaması; $n$: örneklem büyüklüğü; $\sigma$: population standard deviation'ı; $s$: örneklemden hesaplanan standard deviation.
- $z^{*}$: standard normal'den gelen kritik değer (%95 için 1,96); $t^{*}_{n-1}$: $n - 1$ serbestlik dereceli t dağılımından gelen kritik değer.

| Confidence level | $z^{*}$ | Anlamı |
|---|---|---|
| %90 | 1,645 | Daha dar ağ, 10'da 1 ıskalar |
| %95 | 1,96 | Olağan varsayılan |
| %99 | 2,576 | Daha geniş ağ, 100'de 1 ıskalar |

1,96 nereden geliyor? Standard normal'in %95'i −1,96 ile +1,96 arasındadır. CLT'ye göre $\bar x$ yaklaşık olarak μ etrafında, yayılımı SE olan bir normal dağılımdır; yani zamanın %95'inde $\bar x$, μ'nün 1,96 SE yakınına düşer. Bu, μ'nün $\bar x$'in 1,96 SE yakınında olduğunu söylemekle aynı şeydir.

**Aralık şu durumlarda genişler:** veri daha dağınık (σ büyük), örneklem daha küçük (n küçük) ya da daha çok güven istiyorsun (z* büyük). Genelde sadece n senin elindedir ve genişlik $1/\sqrt{n}$ gibi küçülür: yarıya indirmek için 4 kat veri gerekir.

## "%95 güven" ne demek (ve ne demek değil)

<!-- sim:cicover -->

**Doğru:** Bütün çalışmayı defalarca tekrarlayıp her seferinde bir aralık kursaydık, bu aralıkların yaklaşık %95'i gerçek μ'yü içerirdi. %95, **yöntemin** bir özelliğidir.

**Yanlış:** "μ'nün 33,55 ile 36,45 arasında olma olasılığı %95." Aralık bir kez hesaplandıktan sonra μ ya içindedir ya değildir; μ sabit bir sayıdır, rastgele değil. (Böyle bir ifadeyi tam olarak Bayesian **credible interval** verir; sonraki konu.)

[33,55 ; 36,45] şeklindeki %95'lik bir CI hakkında hangi ifadeler doğru?

| İfade | Doğru mu? |
|---|---|
| Müşterilerin %95'i 33,55 ile 36,45 TL arası harcıyor | **Hayır.** Bu bireyler hakkında (SD), mean hakkında değil |
| Örneklemeyi tekrarlasak sample mean'lerin %95'i [33,55 ; 36,45] içine düşer | **Hayır.** Bir sonraki aralığın merkezi başka yerde olurdu |
| Bu aralığı üreten yöntem gerçek ortalamayı zamanın %95'inde yakalar | **Evet** |
| Aralıktaki değerler μ için makul; μ = 40 gibi bir hipotezi veri desteklemiyor | **Evet** (hypothesis test'lerle bağlantı da bu) |
| Aynı veriden %99'luk aralık daha dar olurdu | **Hayır.** Daha çok güven, daha geniş ağ demek |

> **Gerçek hayatta:** Bir fabrika, makinenin şişeleri ortalamada 500 ml doldurup doldurmadığını kontrol ediyor. [497,2 ; 499,1] ml'lik %95 CI 500'ü içermiyor: makine ortalamada eksik dolduruyor ve aralık ne kadar eksik olduğunu da söylüyor (yaklaşık 1 ile 3 ml arası). [498,5 ; 501,8] ml'lik bir CI ise 500'ü içeriyor: sorun olduğuna dair kanıt yok, ama 1,5 ml'ye kadar eksik doldurmayı da dışlayamıyor.

## z mi t mi?

<!-- fig:tdist -->

Pratikte σ neredeyse hiç bilinmez, bu yüzden yerine s koyarız. Bu ikinci bir belirsizlik kaynağı ekler (s'nin kendisi de örneklemden örnekleme değişir) ve küçük n'de önemlidir. **t-distribution** bunu daha kalın kuyruklarla düzeltir. Tek bir parametresi vardır, **degrees of freedom** df = n − 1, ve df büyüdükçe normale dönüşür.

```mermaid
flowchart TD
    A{σ biliniyor mu?} -- Evet --> B{Veri normal mi ya da n ≥ 30 mu?}
    B -- Evet --> Z[z interval]
    B -- Hayır --> N[Bootstrap / nonparametric]
    A -- Hayır --> C{Veri normale yakın mı ya da n ≥ 30 mu?}
    C -- Evet --> T[t interval]
    C -- Hayır --> N
```

Pratik kural: σ'yı s ile tahmin ediyorsan **mean'ler için her zaman t kullan**. Büyük n'de z ile pratikte aynıdır, küçük n'de ise doğru olan odur. Yukarıdaki simülasyonda n = 5 ve "s ve z değeri" seç: yakalama oranı %95 yerine yaklaşık %88'e düşer.

## Çözümlü örnekler

**1. Mean, σ biliniyor.** 90 müşteri ortalama 35 TL harcıyor; uzun geçmişten σ = 7 TL.
SE = $7/\sqrt{90}$ = 0,738. Margin = 1,96 × 0,738 = **1,45**. %95 CI: **[33,55 ; 36,45] TL**.

**2. Mean, σ bilinmiyor (t).** 12 telefon bataryası ortalama 9,4 saat dayanıyor, s = 1,1 saat.
SE = $1,1/\sqrt{12}$ = 0,318. df = 11, $t^{*}$ = 2,201 (1,96 değil). Margin = 2,201 × 0,318 = **0,70**. %95 CI: **[8,70 ; 10,10] saat**. Reklam "10 saat" diyor: 10 aralığın tam içinde, yani veri bunu dışlayamıyor, ama makul değerlerin çoğu onun altında.

**3. Proportion.** Anket yapılan 400 kullanıcının 120'si dark mode istiyor: $\hat p$ = 0,30.
SE = $\sqrt{0,3 \times 0,7 / 400}$ = 0,0229. Margin = 1,96 × 0,0229 = **0,045**. %95 CI: **[%25,5 ; %34,5]**.

**4. Fark (A/B test).** Conversion %5,0 (A) ve %6,0 (B), her birinde 4.000 kullanıcı. Önceki konudan, farkın SE'si = 0,0051.
B − A için %95 CI: 0,010 ± 1,96 × 0,0051 = **[0,00 ; 2,00] puan**. Aralık 0'a değiyor: "B daha iyi" sınırda ve gerçek artış hiç yok ile 2 puan arasında herhangi bir yerde olabilir. Bu, "p ≈ 0,05" demekten çok daha fazlasını söylüyor.

**5. n planlamak.** Ortalama sepet tutarını ±1 TL hassasiyetle (%95) bilmek istiyoruz, σ ≈ 7.
$n = \left(\frac{z^{*}\sigma}{E}\right)^2 = \left(\frac{1,96 \times 7}{1}\right)^2 = 188,2$ → **189 müşteri**. ±0,5 TL için: 4 katı, 753.

## CI ve hypothesis test: aynı madalyonun iki yüzü

%95'lik bir CI, α = 0,05'teki iki yönlü bir test'in **reddetmeyeceği** $\mu_0$ değerlerini tam olarak içerir.
- B − A için CI [0,4 ; 2,1] puan: 0'ı içermiyor, yani "fark yok" %5'te reddedilir.
- CI [−0,3 ; 1,8]: 0'ı içeriyor, reddedilmez. Ama üst uca da bak: 1,8 puanlık bir etki hâlâ makul. "Significant değil", "etki yok" demek değildir.

Bu yüzden birçok istatistikçi çıplak p-value yerine CI raporlamayı tercih eder: CI etkinin sadece sıfır olup olmadığını değil, **ne kadar büyük** olabileceğini gösterir.

## ML'de nerede karşımıza çıkar

| Yer | Aralık |
|---|---|
| Test set accuracy | 1.000'de 870 doğru: 0,87 ± 1,96 × $\sqrt{0,87 \times 0,13/1000}$ = **[0,849 ; 0,891]**. 0,88 alan rakip açıkça daha iyi değil |
| İki modeli karşılaştırmak | Aynı test satırlarında **paired** farkın CI'ı (McNemar ya da bootstrap), iki ayrı CI değil |
| Regression coefficient'ları | statsmodels'ta `conf_int()`: bir feature'ın etkisi makul olarak 0'ı içeriyor mu? |
| Tahminler | x'teki ortalama y için **confidence interval** ile x'teki tek bir yeni y için **prediction interval** (çok daha geniş) |
| A/B test ve uplift | Artışın yüzde puan cinsinden CI'ı, iş kararı için kullanılır |
| AUC, F1, median latency gibi metrikler | Basit formül yok: **bootstrap** CI (iki konu sonra) |

> **Gerçek hayatta:** Bir ev fiyatı modeli bir daire için 3,2 M TL tahmin ediyor. **Confidence interval** [3,1 ; 3,3] M, bu tür bütün dairelerin ortalama fiyatı hakkındadır. **Prediction interval** [2,5 ; 3,9] M ise bu tek daire hakkındadır. Satıcıya "3,1 ile 3,3 arası" demek aşırı özgüvenli olur.

## Problemler ve nasıl çözülür

**1. CI'ı bireyler için bir aralık sanmak.**
- *Tespit:* tek bir müşterinin, evin ya da teslimatın ne yapacağını söylemek için dar bir aralık kullanılıyor.
- *Çözüm:* bireyler için **prediction interval** kullan, ≈ $\bar x \pm t^{*} s\sqrt{1 + 1/n}$; n büyüdükçe 0'a küçülmez.
- *Örnek:* bataryalar: ortalama için CI [8,70 ; 10,10] saat; tek bir batarya için prediction interval 9,4 ± 2,201 × 1,1 × $\sqrt{1 + 1/12}$ = **[6,88 ; 11,92] saat**.

**2. Küçük n'de s ile z kullanmak.**
- *Tespit:* n < 30, σ tahmin edilmiş ve formülde 1,96 var.
- *Çözüm:* $t^{*}_{n-1}$ kullan (`stats.t.ppf`). Simülasyona bak: n = 5'te z ~%88 kapsama veriyor.

**3. 0'a ya da 1'e yakın proportion'larda ya da küçük n'de Wald interval.**
- *Tespit:* $\hat p$ = 0 ya da 1 sıfır genişlikte aralık veriyor; ya da aralık 0'ın altına / 1'in üstüne taşıyor.
- *Çözüm:* **Wilson** (ya da Agresti–Coull, Clopper–Pearson) interval kullan.
- *Örnek:* 20'de 2 hatalı ürün: Wald [−%3,1 ; %23,1] veriyor (imkânsız negatif), Wilson **[%2,8 ; %30,1]**. 20'de 0: Wald [0, 0], Wilson [0 ; %16,1].

**4. Bağımsız olmayan satırlar.**
- *Tespit:* kullanıcı, mağaza, gün ya da session başına çok sayıda satır; time series.
- *Çözüm:* cluster-robust SE, önce cluster başına özetleme ya da block/cluster bootstrap. CI genişler.

**5. Çok çarpık veri ve küçük n.**
- *Tespit:* uzun sağ kuyruk (gelir, kullanıcı başına ciro, latency), n onlarca; simülasyonda "çok çarpık" ve n = 8, %90'ın altında kapsama veriyor.
- *Çözüm:* daha büyük n, log transform (sonra geometric mean için CI) ya da bootstrap CI.

**6. Grupları CI'ları üst üste biniyor mu diye bakarak karşılaştırmak.**
- *Tespit:* "aralıklar üst üste biniyor, demek ki fark yok".
- *Çözüm:* **farkın** CI'ını kur. İki %95 CI biraz üst üste binebilir ve fark yine de significant olabilir.

## Python

```python
import numpy as np
from scipy import stats

# Bir mean için t interval
x = np.array([9.1, 10.2, 8.7, 9.9, 9.4, 8.1, 10.8, 9.6, 8.9, 9.3, 10.1, 8.7])
m, se = x.mean(), stats.sem(x)
print(stats.t.interval(0.95, df=len(x) - 1, loc=m, scale=se))
print(stats.t.ppf(0.975, df=11))                        # 2.201

# Proportion: Wald vs Wilson
from statsmodels.stats.proportion import proportion_confint
print(proportion_confint(2, 20, alpha=0.05, method="normal"))   # Wald
print(proportion_confint(2, 20, alpha=0.05, method="wilson"))   # daha iyi

# İki proportion farkı (A/B)
p1, n1, p2, n2 = 200 / 4000, 4000, 240 / 4000, 4000
d = p2 - p1
se = np.sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2)
print(d - 1.96 * se, d + 1.96 * se)

# Regression: coefficient CI'ları, confidence vs prediction interval
import statsmodels.api as sm
rng = np.random.default_rng(0)
area = rng.uniform(50, 200, 100)
price = 0.5 + 0.02 * area + rng.normal(0, 0.4, 100)
fit = sm.OLS(price, sm.add_constant(area)).fit()
print(fit.conf_int(alpha=0.05))
pred = fit.get_prediction(np.array([[1, 120]])).summary_frame(alpha=0.05)
print(pred[["mean_ci_lower", "mean_ci_upper", "obs_ci_lower", "obs_ci_upper"]])
```

## Sık yapılan hatalar

- **"μ'nün bu aralıkta olma olasılığı %95."** %95 prosedüre aittir. (Bu ifade için Bayesian credible interval kullan.)
- **Mean'in CI'ını verinin aralığıyla karıştırmak.**
- **σ tahmin edilmişken küçük örneklemlerde 1,96 kullanmak.**
- **0'ı içeren bir aralığı "etki yok"un kanıtı saymak.** Ne kadar uzandığına bak.
- **Çok sayıda CI kurup 0'ı dışlayanı öne çıkarmak.** %95'te 20 aralıktan yaklaşık biri şans eseri ıskalar.

## Kendini test et

<details><summary><b>1. Ortalama teslimat süresi için %95 CI [3,6 ; 4,0] gün. Müdürün "teslimatlarımızın %95'i 3,6 ile 4,0 gün sürüyor" diyor. Yanlış olan ne, onun yerine ne gösterirdin?</b></summary>

CI tek tek teslimatlar hakkında değil, **ortalama** teslimat süresi hakkında. Tek tek teslimatlar çok daha fazla yayılır (ör. SD 1,4 gün). Bireysel teslimatları anlatmak için percentile'ları (ör. teslimatların %90'ı 2 ile 6 gün arası sürüyor) ya da bir prediction interval göster.
</details>

<details><summary><b>2. 100 kişilik bir anket %95 CI olarak [%41 ; %59] veriyor. ±3 puanlık bir hata payı için kaç kişi gerekir? %99'da genişliğe ne olur?</b></summary>

n = 100 ile şu anki hata payı ±9 puan. Hata payı ∝ $1/\sqrt{n}$: 9'dan 3'e (3 kat küçük) inmek için $3^2 = 9$ kat veri gerekir, **900 kişi**. %99'da kritik değer 1,96'dan 2,576'ya çıkar, yani aralık yaklaşık %31 genişler.
</details>

<details><summary><b>3. Aynı 1.000 test satırında model A 0,870, model B 0,882 accuracy alıyor. Ayrı ayrı %95 CI'ları büyük ölçüde üst üste biniyor. Eşit derecede iyi oldukları sonucuna varabilir misin?</b></summary>

Hayır. Ayrı CI'lar iki modelin **aynı** satırlarda değerlendirildiğini, yani hatalarının korele olduğunu yok sayar. Anlaşmadıkları satırlara bak (McNemar test) ya da accuracy'deki **paired farkı** bootstrap et. Diyelim ki B, A'nın 30 hatasını düzeltiyor ve sadece 18 doğru satırı bozuyorsa, fark üst üste binen aralıkların düşündürdüğünden daha net olabilir. O zaman bile 1,2 puanın iş açısından önemli olup olmadığı ayrı bir soru.
</details>

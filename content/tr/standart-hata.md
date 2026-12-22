## Neden bu konu?

**Standard deviation (SD)** ve **standard error (SE)** kulağa benzer gelir, neredeyse aynı şekilde hesaplanır ve raporlarda, makalelerde, dashboard'larda sürekli karıştırılır. Ama tamamen farklı iki soruya cevap verirler:

- **SD:** **bireyler** birbirinden ne kadar farklı?
- **SE:** **tahminim** (örneğin mean) ne kadar belirsiz?

Bunları karıştırmak birbirine zıt iki hataya yol açar: gerçek bir farkı gizlemek (SE gereken yerde SD kullanmak) ya da olmayan bir kesinlik uydurmak (SD gereken yerde SE kullanmak).

> **Gerçek hayatta:** Bir doktor "50 yaşındaki biri için normal tansiyon nedir?" diye sorar. Bu bir SD sorusudur: bireylerin yayılımı (örneğin 125 ± 15). Bir araştırmacı "50 yaşındakilerin **ortalama** tansiyonunu ne kadar kesin biliyoruz?" diye sorar. Bu bir SE sorusudur: 10.000 kişi ölçüldüyse cevap ±0,15'tir. Aynı veri, çok farklı iki sayı.

## İki tanım

$$s = \sqrt{\frac{1}{n-1}\sum_{i=1}^{n}(x_i - \bar{x})^2} \qquad\qquad SE(\bar{x}) = \frac{s}{\sqrt{n}}$$

- $x_i$: $i$'nci gözlem; $\bar{x}$: örneklem ortalaması; $n$: gözlem sayısı.
- $s$: verinin tek tek ne kadar dağınık olduğu; $SE(\bar{x})$: ortalamanın kendisinin örneklemden örnekleme ne kadar oynadığı.

| | Standard deviation (s) | Standard error (SE) |
|---|---|---|
| Neyi anlatır | **Verinin** mean etrafındaki yayılımını | Tekrarlanan örneklemlerde **sample mean**'in yayılımını |
| Soru | Bireyler ne kadar değişiyor? | Tahminim gerçeğe ne kadar uzak olabilir? |
| n büyüyünce | σ civarına oturur (küçülmez) | $1/\sqrt{n}$ gibi küçülür |
| Kullanım | Popülasyonu anlatmak, outlier kuralları, z-score, prediction interval | Confidence interval, hypothesis test, grupları karşılaştırmak |
| Birim | Veriyle aynı | Veriyle aynı |

SE, önceki konudaki **sampling distribution**'ın standard deviation'ıdır. CLT bize bunun $\sigma/\sqrt{n}$ olduğunu söyler; σ bilinmediği için yerine s koyarız.

<!-- sim:sevsse -->

**Çözümlü örnek.** 312 teslimatın mean'i 3,8 gün ve $s = 1,43$ gün.

- SD: tipik bir teslimat 3,8 günden yaklaşık 1,4 gün sapar. Pek çok teslimat 2 ya da 6 gün sürer.
- SE: $1,43/\sqrt{312} = 1,43/17,66 = $ **0,081** gün. **Ortalama** teslimat süresi yaklaşık ±0,16 gün hassasiyetle biliniyor (%95: 3,8 ± 1,96 × 0,081, yani 3,64 ile 3,96 arası).

Bir müşteriye "teslimatınız 3,8 ± 0,16 gün sürecek" demek yalan olur: bu, ortalamanın hassasiyetidir, onun teslimatının değil. Tek bir teslimat için dürüst aralık 3,8 ± 2,8 güne (± 1,96 SD) daha yakındır; teslimat süreleri skewed olduğu için bu bile kaba bir tahmindir.

> **Gerçek hayatta:** Bir uygulama "ortalama session süresi 7,2 dakika, SE 0,05" diye raporluyor. Ürün ekibi bunu "her kullanıcı yaklaşık 7 dakika geçiriyor" diye okuyor. Gerçekte SD 9 dakika: birçok kullanıcı 30 saniyede çıkıyor, birkaçı bir saat kalıyor. Küçücük SE yalnızca **ortalamanın** hassas ölçüldüğünü söyler.

## Diğer istatistiklerin standard error'ı

Sadece mean'in değil, her tahminin bir standard error'ı vardır:

| İstatistik | Standard error | Örnek |
|---|---|---|
| Mean | $s/\sqrt{n}$ | Ortalama sepet tutarı |
| Proportion | $\sqrt{\hat{p}(1-\hat{p})/n}$ | n = 2.000 ile %5 conversion rate: SE = 0,49 puan |
| İki mean farkı (bağımsız) | $\sqrt{s_1^2/n_1 + s_2^2/n_2}$ | Sayfada kalma süresi üzerine A/B test |
| İki proportion farkı | $\sqrt{\hat{p}_1(1-\hat{p}_1)/n_1 + \hat{p}_2(1-\hat{p}_2)/n_2}$ | Conversion üzerine A/B test |
| Regression coefficient | Yazılım yazdırır (`std err`) | Bir oda fazlasının fiyata etkisi |
| Median, percentile, diğer her şey | Genelde **bootstrap** ile (ileride ayrı konu) | Median teslimat süresi, P95 latency |

**Çözümlü örnek (proportion farkı).** Versiyon A: 4.000'de 200 conversion (%5,0). Versiyon B: 4.000'de 240 (%6,0).
$SE = \sqrt{0,05 \times 0,95/4000 + 0,06 \times 0,94/4000} = \sqrt{0,00001188 + 0,0000141} = 0,0051$.
Fark 1,0 puan, yani yaklaşık **1,96 SE**: genelde "significant" denen sınırın tam üstünde. (Doğru test hypothesis testing bölümünde gelecek.)

## Error bar: hangisi olduğunu mutlaka yaz

<!-- fig:errbars -->

Aynı veri "fark yok" (SD bar) ya da "açık bir fark var" (SE bar) gibi görünebilir. Pratik kurallar:
- Bar'ların ne olduğunu açıklamaya yaz: SD, SE ya da %95 CI.
- Verinin değişkenliğini **anlatmak** için: SD (ya da daha iyisi: veriyi, boxplot ya da violin göster).
- Grupları **karşılaştırmak** ya da tahminlerin hassasiyetini göstermek için: %95 confidence interval.
- Üst üste binmeyen iki **SE** bar'ı significant bir fark olduğu anlamına **gelmez**; hafifçe üst üste binen iki **%95 CI** bar'ı da "fark yok" demek değildir. **Farkın** CI'ını hesapla.

## ML'de nerede karşımıza çıkar

| Yer | SD mi SE mi? |
|---|---|
| Feature'ları standardize etmek (z-score) | Feature'ın SD'si |
| Cross-validation sonuçlarını raporlamak | Fold skorlarının mean'i ± SD, fold'dan fold'a değişimi anlatır; mean'in SE'si (SD/√K) ortalamanın hassasiyetidir. Hangisi olduğunu yaz |
| İki modeli test set üzerinde karşılaştırmak | Farkın SE'si (ideal olarak paired) |
| Regression için prediction interval | Sadece fit edilen mean'in SE'si değil, **bireylerin** yayılımı (residual SD) gerekir |
| Bir metriği izlemek (CTR, latency) | Kontrol limitleri günlük ortalamanın SE'sini kullanır |
| Linear model çıktısı | `std err` sütunu = her coefficient'in SE'si; t = coef / SE |

## Problemler ve nasıl çözülür

**1. SE, SD'ymiş gibi raporlanıyor ("herkes ortalamaya yakın").**
- *Tespit:* var olduğunu bildiğin değişkenliğe göre şaşırtıcı derecede küçük bir ± değeri; büyük bir n.
- *Çözüm:* bireyleri anlatmak için SD'yi (ya da percentile'ları) raporla; SE / CI'ı ortalamanın hassasiyeti için sakla.

**2. Grup ortalamalarını karşılaştırmak için SD bar kullanılıyor.**
- *Tespit:* bar'lar üst üste biniyor ve büyük örneklemlere rağmen metin "fark yok" diyor.
- *Çözüm:* her mean için %95 CI göster; daha iyisi farkın CI'ını göster.

**3. Satırlar bağımsız değilken SE bağımsızlarmış gibi hesaplanıyor.**
- *Tespit:* kullanıcı/mağaza/gün başına tekrarlanan satırlar; cluster sampling.
- *Çözüm:* önce cluster başına özet çıkar ya da cluster-robust SE veya cluster bootstrap kullan. SE daha büyük çıkar, ve doğru olur.
- *Örnek:* 50 mağaza × 365 gün = 18.250 satır. Mağaza etkileri baskınsa bunları bağımsız saymak SE'yi yaklaşık $\sqrt{365} \approx 19$ kat küçük verir.

**4. Mean dışındaki istatistikler için $s/\sqrt{n}$ kullanmak.**
- *Tespit:* median, oran, percentile ya da AUC için raporlanan SE mean'in formülüyle hesaplanmış.
- *Çözüm:* doğru formülü ya da bootstrap'i kullan.

## Python

```python
import numpy as np
from scipy import stats

rng = np.random.default_rng(0)
x = rng.normal(172, 8, 100)

s = x.std(ddof=1)                       # sample SD (ddof=1 -> n-1'e böl)
se = s / np.sqrt(len(x))
print(s, se, stats.sem(x))              # stats.sem aynı SE'yi verir

# Proportion ve proportion farkı
p1, n1, p2, n2 = 200 / 4000, 4000, 240 / 4000, 4000
se_diff = np.sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2)
print(p2 - p1, se_diff, (p2 - p1) / se_diff)          # 0.01, 0.0051, ~1.96

# Cross-validation: fold'ların SD'si vs mean'in SE'si
from sklearn.model_selection import cross_val_score
from sklearn.linear_model import LogisticRegression
from sklearn.datasets import make_classification
X, y = make_classification(1000, random_state=0)
scores = cross_val_score(LogisticRegression(max_iter=1000), X, y, cv=10)
print(f"{scores.mean():.3f} ± {scores.std(ddof=1):.3f} (SD) / ± {stats.sem(scores):.3f} (SE)")

# pandas: grup başına mean, SD ve SE
import pandas as pd
df = pd.DataFrame({"g": rng.choice(["A", "B"], 500), "v": rng.exponential(5, 500)})
print(df.groupby("g").v.agg(["mean", "std", "sem", "size"]))
```

## Sık yapılan hatalar

- **Bireyleri anlatmak için SE kullanmak.** SE bir tahminin hassasiyetini anlatır.
- **Daha çok veriyle SD'nin küçülmesini beklemek.** Küçülmez; sadece SE küçülür.
- **Etiketsiz error bar.**
- **SE bar'ları üst üste biniyor diye "significant değil", binmiyor diye "significant" demek.** Farkın SE'sini hesapla.
- **Sample SD için n − 1 yerine n'e bölmek** (`np.std` varsayılan olarak n'e böler; `ddof=1` kullan; pandas `.std()` zaten n − 1 kullanır).

## Kendini test et

<details><summary><b>1. 900 müşterilik aynı anket hakkında iki rapor: "Memnuniyet 7,4 ± 2,1" ve "Memnuniyet 7,4 ± 0,07". İkisi de doğru olabilir mi? Hangisi hangisi?</b></summary>

Evet. 2,1 **SD**'dir: tek tek müşteriler tipik olarak 7,4'ten yaklaşık 2 puan sapar. 0,07 **SE**'dir = 2,1 / √900 = 2,1 / 30 = 0,07: ortalama memnuniyet çok hassas biliniyor. Birincisi müşterileri, ikincisi ortalamanın hassasiyetini anlatır.
</details>

<details><summary><b>2. Şu an 2.500 ziyaretçiden tahmin ettiğin bir conversion rate'in standard error'ını yarıya indirmek istiyorsun. Kaç ziyaretçi gerekir? SD değişir mi?</b></summary>

SE ∝ $1/\sqrt{n}$, yani yarıya indirmek için 4 kat veri gerekir: **10.000** ziyaretçi. 0/1 değişkeninin SD'si, $\sqrt{p(1-p)}$, değişmez (sadece p'ye bağlıdır).
</details>

<details><summary><b>3. Bir cross-validation "AUC 0,861 ± 0,004" raporluyor. 5 fold'daki AUC'ler 0,85, 0,87, 0,86, 0,87, 0,855. ± 0,004 bir SD mi, SE mi? Sen hangisini raporlardın?</b></summary>

Bu 5 değerin SD'si yaklaşık 0,009; SE 0,009/√5 ≈ 0,004. Yani ±0,004 SE'dir. İkisi de faydalı ama farklı sorulara cevap verir: SD (0,009) skorun bir veri bölünmesinden diğerine ne kadar oynadığını söyler (benzer büyüklükte yeni bir test set'te ne bekleyeceğini); SE ise **ortalama** AUC'nin ne kadar hassas bilindiğini söyler. Fold skorları tam bağımsız değildir (training verisini paylaşırlar), bu yüzden SE biraz iyimserdir. Hangisini gösterdiğini yaz; "modelim ne kadar stabil" sorusu için SD genelde daha dürüst sayıdır.
</details>

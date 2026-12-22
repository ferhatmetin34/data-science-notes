## Bu konu neden var?

Önceki sayfada kampanyanın gerçek etkisini, müşterileri tek bir confounder'a (sadakat) göre katmanlara ayırıp bulduk. Gerçek hayatta confounder sayısı nadiren bir olur: yaş, gelir, müşteri yaşı, ürün sayısı, son 6 ayın harcaması, kanal tercihi... Hepsinin bütün kombinasyonlarına göre katman açarsan katmanların çoğu boş kalır (**curse of dimensionality**).

**Propensity score** bu sorunu zarif bir şekilde çözer: bütün confounder'ları **tek bir sayıya** indirir, "bu birimin treatment alma ihtimali". Sonra karşılaştırmayı bu tek sayı üzerinden yaparız: aynı ihtimalle kampanyaya seçilebilecek iki müşteriden biri almış, biri almamışsa, ikisi yazı-turayla atanmış gibi karşılaştırılabilir.

Bu sayfa propensity score'un tanımını, tahminini, iki ana kullanımını (**matching** ve **inverse probability weighting**, IPW), denge kontrolünü (**SMD**), overlap sorunlarını ve **doubly robust** tahmini anlatıyor.

> **Gerçek hayatta:** Bir okul, özel ders alan öğrencilerin sınavda daha başarılı olduğunu görüyor. Ama özel ders alanlar zaten daha varlıklı ve daha çalışkan ailelerden. Her özel ders alan öğrenci için, **benzer geçmişe sahip** ama özel ders almamış bir "ikiz" bulursan, ikizler arasındaki fark özel dersin etkisine çok daha yakındır. Propensity score matching bu ikizleri bulmanın sistematik yoludur.

## Tanım ve neden işe yarar

$$e(x) = P(T = 1 \mid X = x)$$

- $e(x)$: propensity score, özellikleri $x$ olan birinin treatment alma olasılığı.
- $T$: treatment (1 ya da 0); $X$: confounder'lar (yaş, sadakat, geçmiş harcama gibi).

Rosenbaum ve Rubin'in (1983) iki sonucu bütün yöntemi taşır:

1. **Balancing property:** aynı $e(x)$ değerine sahip birimler arasında $X$'in dağılımı, treatment alan ve almayanlarda aynıdır: $X \perp T \mid e(X)$.
2. Ignorability $X$ verildiğinde geçerliyse, $e(X)$ verildiğinde de geçerlidir: $\{Y(0), Y(1)\} \perp T \mid e(X)$.

Yani 20 boyutlu $X$ üzerinden kontrol etmek yerine 1 boyutlu $e(X)$ üzerinden kontrol etmek yeterli. Dikkat: propensity score **ölçülmemiş** confounder'ları çözmez. Sadece ölçülmüş olanları daha kolay kontrol etmeni sağlar.

## Süreç

```mermaid
flowchart LR
    A[Confounder seçimi: DAG] --> B[e x modeli]
    B --> C{Overlap var mı?}
    C -- hayır --> C2[Trimming / hedef nüfusu daralt]
    C2 --> D
    C -- evet --> D[Matching ya da weighting]
    D --> E{Denge: SMD < 0,1?}
    E -- hayır --> B
    E -- evet --> F[Etki ve CI]
    F --> G[Sensitivity analysis]
```

Önemli bir ayrıntı: **sonuç değişkenine ($Y$) son adıma kadar bakılmaz.** Propensity modeli ve denge, $Y$'yi görmeden kurulur. Böylece "etki istediğim gibi çıkana kadar modeli değiştirme" tuzağına düşülmez; tasarım, analizden ayrılır (randomize deneydeki gibi).

## Propensity score'u tahmin etmek

- **Model:** logistic regression en yaygını; etkileşimler ve spline'lar eklenebilir. Gradient boosting gibi esnek modeller de kullanılır.
- **Amaç prediction değil, denge.** İyi bir propensity modeli, AUC'si en yüksek olan değil, ağırlıklandırma ya da matching sonrası $X$'i en iyi dengeleyendir. AUC'nin 0,95 çıkması iyi haber değildir: iki grup neredeyse ayrışıyor, yani overlap zayıf.
- **Hangi değişkenler girer:**

| Değişken türü | Modele koy? | Neden | Örnek |
|---|---|---|---|
| Confounder ($T$'yi ve $Y$'yi etkiler) | **Evet** | Bias'ı giderir | Geçmiş harcama |
| Sadece $Y$'yi etkileyen | **Evet** (faydalı) | Variance'ı düşürür | Mevsimsel harcama eğilimi |
| Sadece $T$'yi etkileyen (instrument) | **Hayır** | Ağırlıkları uçlara iter, variance artar | Kampanya ekibinin o hafta hangi şubeyi seçtiği |
| Treatment sonrası değişken | **Asla** | Mediator ya da collider olabilir | Kampanyadan sonra uygulamaya giriş |

## Matching

Her treatment alan birime, propensity score'u en yakın bir (ya da $k$) kontrol birimi eşlenir. Eşlenen çiftlerin sonuç farkının ortalaması **ATT**'yi verir.

| Seçim | Seçenekler | Etkisi |
|---|---|---|
| Kaç komşu | 1:1, 1:k | k arttıkça variance düşer, bias artabilir |
| Tekrar kullanım | with / without replacement | With: daha iyi eşleşme, daha yüksek variance |
| **Caliper** | Logit PS'nin standart sapmasının 0,2 katı yaygın | Uzak eşleşmeleri reddeder; eşi olmayan birimler atılır |
| Mesafe | PS, logit PS, Mahalanobis, exact + PS | Kritik değişkenlerde (cinsiyet, segment) exact matching iyi çalışır |

Caliper yüzünden atılan treatment birimleri varsa, tahmin artık **bütün** treatment alanlar için değil, eşi bulunabilenler için geçerlidir. Bunu raporla.

## Weighting: IPW

Matching birimleri eşler, **IPW** ise onları ağırlıklandırarak bir **pseudo-population** kurar: bu sanal nüfusta treatment, $X$'ten bağımsızdır, tıpkı randomize bir deneydeki gibi.

$$\widehat{\text{ATE}}_{\text{IPW}} = \frac{\sum_i \frac{T_i Y_i}{e(X_i)}}{\sum_i \frac{T_i}{e(X_i)}} - \frac{\sum_i \frac{(1-T_i) Y_i}{1 - e(X_i)}}{\sum_i \frac{1-T_i}{1 - e(X_i)}}$$

- $T_i$: $i$'nci birim treatment aldıysa 1, almadıysa 0; $Y_i$: sonucu; $e(X_i)$: propensity score'u.
- Sol kesir treatment alanların, sağ kesir almayanların ağırlıklı ortalamasıdır. Ağırlık, "bu kişi kendi grubunda ne kadar nadir?" sorusunun cevabıdır: $1/e$ ya da $1/(1-e)$.

(Paydaları normalize eden bu versiyona **Hájek** estimator denir; paydası $n$ olan Horvitz-Thompson versiyonundan daha kararlıdır.)

Sezgi: treatment alma ihtimali 0,1 olan ama almış bir müşteri "nadir bir örnek"tir; onun gibi olup almamış 9 müşteriyi de temsil etmesi için ağırlığı $1/0,1 = 10$ olur.

| Hedef | Treatment alan ağırlığı | Almayan ağırlığı |
|---|---|---|
| **ATE** | $1 / e(x)$ | $1 / (1 - e(x))$ |
| **ATT** | $1$ | $e(x) / (1 - e(x))$ |
| **Overlap weights** (ATO) | $1 - e(x)$ | $e(x)$ |

Overlap weights, ağırlıkları her zaman 0 ile 1 arasında tutar ve iki grubun en çok örtüştüğü bölgeye odaklanır: overlap zayıfken çok kullanışlıdır.

## Çözümlü örnek: kampanyayı ağırlıklarla değerlendirmek

Önceki sayfadaki banka verisi. Propensity score her segmentte kampanya alanların payı:

- Sadık: $e = 600 / 800 = 0,75$. Yeni: $e = 200 / 1.200 = 0,167$.

**ATE ağırlıkları:**

| Grup | Sayı | Ağırlık | Ağırlıklı sayı | Ort. harcama |
|---|---|---|---|---|
| Sadık, kampanya aldı | 600 | $1/0,75 = 1,33$ | 800 | 1.100 TL |
| Yeni, kampanya aldı | 200 | $1/0,167 = 6$ | 1.200 | 450 TL |
| Sadık, almadı | 200 | $1/0,25 = 4$ | 800 | 1.000 TL |
| Yeni, almadı | 1.000 | $1/0,833 = 1,2$ | 1.200 | 400 TL |

Ağırlıklandırınca her iki grup da 800 sadık + 1.200 yeni müşteriden oluşan, yani **nüfusla aynı** bir kitleye dönüşüyor.

- Ağırlıklı kampanya alan ortalaması: $(800 \times 1.100 + 1.200 \times 450) / 2.000 = 710$ TL.
- Ağırlıklı almayan ortalaması: $(800 \times 1.000 + 1.200 \times 400) / 2.000 = 640$ TL.
- **ATE = 70 TL**, önceki sayfada stratification ile bulduğumuz değerin aynısı.
- **Denge kontrolü:** sadık payı kampanya alanlarda %75, almayanlarda %16,7: SMD **1,44**. Ağırlıklandırmadan sonra iki grupta da %40: SMD **0**.

  $$\text{SMD} = \dfrac{0{,}75 - 0{,}167}{\sqrt{(0{,}75 \times 0{,}25 + 0{,}167 \times 0{,}833)/2}} \approx 1{,}44$$

- **Sonuç:** "Ağırlıklandırma iki grubu sadakat açısından tamamen dengeledi; kampanyanın ortalama etkisi müşteri başına 70 TL."

Tek bir kategorik confounder varken IPW ile stratification aynı sonucu verir. IPW'nin gücü, 20 sürekli confounder olduğunda da aynı mantıkla çalışmasıdır.

## Denge kontrolü: SMD

Her confounder için **standardized mean difference**:

$$\text{SMD} = \frac{\bar x_1 - \bar x_0}{\sqrt{(s_1^2 + s_0^2)/2}}$$

- $\bar x_1, \bar x_0$: confounder'ın treatment alan ve almayan gruptaki ortalamaları; $s_1, s_0$: standard deviation'ları.

Kural: matching ya da weighting sonrası **|SMD| < 0,1** (bazı kaynaklar 0,25'e kadar kabul eder). p-value ile denge kontrolü yapma: büyük örneklemde önemsiz farklar "anlamlı", küçük örneklemde büyük farklar "anlamsız" çıkar. Ortalamanın yanında variance oranına ve dağılımın şekline (Q-Q, histogram) de bak. Sonuçlar genelde bir **love plot**'ta gösterilir: her değişken için önce ve sonra SMD.

## Overlap ve aşırı ağırlıklar

$e(x)$ 0'a ya da 1'e yaklaştıkça $1/e(x)$ patlar. 0,01'lik bir propensity score'a sahip tek bir müşteri 100 müşteri yerine geçer ve tahmini tek başına belirler.

**Fark et:** propensity score dağılımlarını iki grup için üst üste çiz; en büyük ağırlıklara ve **effective sample size**'a bak: $\text{ESS} = (\sum w)^2 / \sum w^2$.

**Çöz:**
- **Trimming:** $e(x)$ belirli bir aralığın (örneğin [0,05, 0,95]) dışındaki birimleri at. Hedef nüfus değişir; bunu açıkça söyle.
- **Weight truncation:** ağırlıkları örneğin 99. percentile'da kırp.
- **Overlap weights** ya da ATT gibi daha "ulaşılabilir" bir hedef seç.
- **Stabilized weights:** ağırlıkları marjinal treatment olasılığıyla çarp ($P(T=1)/e(x)$); ortalaması 1 civarında kalır.

<!-- sim -->

## Doubly robust: AIPW

Regression adjustment, **outcome modeli** doğruysa doğru sonuç verir. IPW, **propensity modeli** doğruysa doğru sonuç verir. **AIPW** (augmented IPW) ikisini birleştirir ve **ikisinden biri** doğruysa tutarlı kalır:

$$\widehat{\text{ATE}}_{\text{AIPW}} = \frac{1}{n}\sum_i \left[\hat\mu_1(X_i) - \hat\mu_0(X_i) + \frac{T_i\,(Y_i - \hat\mu_1(X_i))}{\hat e(X_i)} - \frac{(1-T_i)\,(Y_i - \hat\mu_0(X_i))}{1 - \hat e(X_i)}\right]$$

$\hat\mu_t(x)$, $T = t$ olanlarda $Y$'yi tahmin eden model. İlk iki terim regression tahmini, son iki terim o modelin hatalarını IPW ile düzeltiyor. Double ML sayfasında bu formülün ML modelleriyle ve cross-fitting ile nasıl kullanıldığını göreceğiz.

## Hangisi ne zaman?

| Yöntem | Hedef | Güçlü yanı | Zayıf yanı |
|---|---|---|---|
| Regression adjustment | ATE / ATT | Basit, düşük variance | Outcome modeli yanlışsa bias; overlap yokken sessizce extrapolate eder |
| PS matching | Genelde ATT | Anlaşılır ("ikizler"), denge kolay gösterilir | Veriyi atar, variance yüksek, CI hesaplamak zor |
| IPW | ATE, ATT, ATO | Bütün veriyi kullanır, esnek hedef | Aşırı ağırlıklara çok duyarlı |
| AIPW (doubly robust) | ATE / ATT | İki şansı var, ML ile iyi çalışır | Biraz daha karmaşık |

## ML'de nerede karşına çıkar

- **Kampanya ve ürün değerlendirmesi:** randomize edilmemiş bir lansmanın, kredi teklifinin ya da limit artırımının etkisini geçmiş data'dan ölçmek.
- **Off-policy evaluation:** recommender ya da bandit sistemlerinde yeni bir politikayı eski politikanın log'larıyla değerlendirmek. **Inverse propensity scoring (IPS)** tam olarak IPW'dir: eski politikanın bir ürünü gösterme olasılığı propensity score'dur.
- **Covariate shift:** training ve production dağılımı farklıysa, training örneklerini $p_{\text{test}}(x)/p_{\text{train}}(x)$ ile ağırlıklandırmak (importance weighting) aynı fikrin bir başka yüzü.
- **Anket ağırlıklandırma:** nüfusta az temsil edilen grupların yanıtlarını büyütmek.
- **Missing data:** gözlenme olasılığının tersiyle ağırlıklandırma (MAR varsayımı altında).

## Python

```python
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.neighbors import NearestNeighbors

rng = np.random.default_rng(1)
n = 5_000
df = pd.DataFrame({"yas": rng.normal(40, 10, n), "gecmis_harcama": rng.gamma(2, 400, n)})
logit = -6 + 0.05 * df.yas + 0.003 * df.gecmis_harcama
df["kamp"] = rng.binomial(1, 1 / (1 + np.exp(-logit)))
df["harcama"] = 200 + 0.8 * df.gecmis_harcama + 5 * df.yas + 70 * df.kamp + rng.normal(0, 150, n)
X = df[["yas", "gecmis_harcama"]]

# 1) Propensity score
df["e"] = LogisticRegression(max_iter=1000).fit(X, df.kamp).predict_proba(X)[:, 1]
df = df[df.e.between(0.02, 0.98)]                      # trimming

# 2) IPW (Hájek), ATE
t, y, e = df.kamp, df.harcama, df.e
ate_ipw = (t * y / e).sum() / (t / e).sum() - ((1 - t) * y / (1 - e)).sum() / ((1 - t) / (1 - e)).sum()

# 3) 1:1 nearest neighbor matching on logit(e), ATT
df["lg"] = np.log(df.e / (1 - df.e))
tr, co = df[df.kamp == 1], df[df.kamp == 0]
dist, idx = NearestNeighbors(n_neighbors=1).fit(co[["lg"]]).kneighbors(tr[["lg"]])
caliper = 0.2 * df.lg.std()
ok = dist[:, 0] < caliper
att_match = (tr.harcama.values[ok] - co.harcama.values[idx[ok, 0]]).mean()

# 4) Denge: SMD önce / sonra (IPW ağırlıklarıyla)
w = np.where(t == 1, 1 / e, 1 / (1 - e))
def smd(col, w=None):
    w = np.ones(len(df)) if w is None else w
    a, b = (t == 1).values, (t == 0).values
    m1, m0 = np.average(df[col][a], weights=w[a]), np.average(df[col][b], weights=w[b])
    v1, v0 = np.average((df[col][a] - m1) ** 2, weights=w[a]), np.average((df[col][b] - m0) ** 2, weights=w[b])
    return (m1 - m0) / np.sqrt((v1 + v0) / 2)

display(pd.DataFrame({"SMD önce": [smd(c) for c in X], "SMD IPW sonrası": [smd(c, w) for c in X]}, index=X.columns).round(3))
pd.DataFrame({"tahmin": [y[t == 1].mean() - y[t == 0].mean(), ate_ipw, att_match]},
             index=["naive", "IPW ATE", "matching ATT"]).round(1)     # gerçek etki 70
```

Hazır paketler: `causalml`, `DoWhy` (`backdoor.propensity_score_matching`, `backdoor.propensity_score_weighting`), `econml` (doubly robust learner'lar), R'da `MatchIt` ve `WeightIt`.

## Sık yapılan hatalar

- **Propensity modelini AUC'ye göre seçmek** ve instrument'ları ya da treatment sonrası değişkenleri modele koymak.
- **Overlap'e bakmamak:** iki histogramı hiç çizmeden IPW çalıştırmak.
- **Dengeyi p-value ile kontrol etmek** ya da hiç kontrol etmemek.
- **Trimming ya da caliper'ın hedef nüfusu değiştirdiğini söylememek.**
- **Matching sonrası sıradan t-test CI'sı kullanmak:** eşleşme ve propensity tahmininden gelen belirsizlik hesaba katılmaz; bootstrap ya da Abadie-Imbens standart hataları kullan.
- **Propensity score'un ölçülmemiş confounder'ı çözdüğünü sanmak.** Çözmez; sensitivity analysis (örneğin **E-value**) ile "gizli bir confounder sonucu ne kadar güçlü olursa değiştirir?" sorusunu cevapla.

## Kendini test et

<details><summary><b>1. Propensity modelinin AUC'si 0,97 çıktı. Analist "modelimiz çok iyi" diyor. Ne dersin?</b></summary>

Propensity modelinde yüksek AUC iyi haber değil: treatment alanlar ile almayanlar $X$ üzerinden neredeyse tamamen ayrışıyor demek. Bu da zayıf overlap, 0 ve 1'e yakın propensity score'lar ve aşırı ağırlıklar anlamına geliyor. Önce iki grubun $e(x)$ dağılımını çiz; ortak bölge dar ise hedefi daraltmak (trimming, overlap weights, ATT) gerekir. Ayrıca modelde sadece $T$'yi açıklayan bir değişken (instrument) varsa onu çıkarmak AUC'yi düşürür ama tahmini iyileştirir.
</details>

<details><summary><b>2. IPW ile tahmin edilen etki, tek bir müşteri veriden çıkarılınca 70 TL'den 210 TL'ye çıkıyor. Ne oluyor ve ne yaparsın?</b></summary>

O müşterinin propensity score'u 0'a (ya da 1'e) çok yakın ve ağırlığı devasa; tahmini tek başına sürüklüyor. En büyük ağırlıklara ve effective sample size'a bak. Çözüm: trimming ya da weight truncation, stabilized weights, overlap weights, ya da AIPW gibi doubly robust bir yöntem (outcome modeli aşırı ağırlıkların etkisini yumuşatır). Hangi düzeltmeyi yaparsan yap hedef nüfusun değiştiğini raporla.
</details>

<details><summary><b>3. Matching ile 1:1 eşleştirme yapıldı ve SMD'lerin hepsi 0,05'in altında. Sonuç artık nedensel kabul edilebilir mi?</b></summary>

Sadece **ölçülmüş** değişkenler açısından denge sağlandı. Kampanyayı seçen kişiyi etkileyen ama data'da olmayan bir değişken (örneğin müşterinin şubeyle ilişkisi) varsa sonuç hâlâ yanlı olabilir. İyi denge gerekli ama yeterli değil. DAG ile ignorability varsayımını savun, bir sensitivity analysis ekle ve mümkünse sonucu farklı bir tasarımla (DiD, bir doğal deney) doğrula.
</details>

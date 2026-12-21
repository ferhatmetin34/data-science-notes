## Neden bu konu?

"Başlarken" bölümündeki istatistik türleri konusunda iki yaklaşımla tanıştık: **frequentist** ve **Bayesian**. Şimdi olasılık bilgimiz arttığına göre işin mutfağına girebiliriz: Bayesian yaklaşım bir inancı **adım adım** nasıl günceller, prior neyi değiştirir, MLE ve MAP nedir, ve aynı problem iki yaklaşımla çözüldüğünde cevaplar nasıl farklılaşır?

Bu tartışma akademik bir kavga değil. Machine learning'in birçok temel fikri buradan çıkar: **regularization** aslında bir prior'dır, **Naive Bayes**'teki smoothing bir prior'dır, **Thompson sampling** ve **Bayesian optimization** tamamen Bayesian'dır.

> **Gerçek hayatta:** Bir film sitesinde 3 kişinin 10 puan verdiği yeni bir film, 50.000 kişinin ortalama 8,9 puan verdiği bir klasikten "daha iyi" mi? Ham ortalamaya bakarsan evet. Ama hiç kimse buna inanmaz. Aklımızdaki "çoğu film 6-7 alır" bilgisi bir **prior**'dır ve bu konu tam olarak bu sezgiyi matematiğe döker.

## İki soru, iki cevap

Bir landing page'e 40 kişi geldi, 12'si dönüştü (conversion). Gerçek dönüşüm oranı $\theta$ nedir?

| | Frequentist | Bayesian |
|---|---|---|
| $\theta$ nedir? | Sabit ama bilinmeyen bir sayı. Rastgele olan **veri**dir. | Hakkında belirsizlik taşıdığımız bir şey. Belirsizliği bir **dağılımla** ifade ederiz. |
| Sorduğu soru | "Bu yöntemi tekrar tekrar uygulasam, ne sıklıkla doğru cevaba yakın olurum?" | "Bu veriyi gördükten sonra $\theta$ hakkında neye inanmalıyım?" |
| Tahmin | MLE: $\hat{\theta} = 12/40 = 0{,}30$ | Posterior dağılım; örneğin ortalaması 0,23 |
| Belirsizlik | %95 confidence interval: [0,16, 0,44] | %95 credible interval: [0,14, 0,35] |
| Ön bilgi | Kullanılmaz (en azından resmen) | Prior olarak açıkça yazılır |

(Bayesian sütundaki sayılar aşağıdaki "şüpheci" prior ile hesaplandı.)

## Bayes teoremi, parametreler için

Bayes teoremini olaylar için gördük. Şimdi aynı formülü bir **parametre** için yazıyoruz:

$$\underbrace{p(\theta \mid \text{veri})}_{\text{posterior}} = \frac{\overbrace{p(\text{veri} \mid \theta)}^{\text{likelihood}} \; \overbrace{p(\theta)}^{\text{prior}}}{\underbrace{p(\text{veri})}_{\text{evidence}}} \qquad\Longrightarrow\qquad \text{posterior} \propto \text{likelihood} \times \text{prior}$$

Her parçanın anlamı:

- **Prior** $p(\theta)$: veriyi görmeden önce $\theta$ hakkındaki inancımız. "Sektörde landing page'lerin dönüşüm oranı genelde %5-%20 arasıdır."
- **Likelihood** $p(\text{veri} \mid \theta)$: "Gerçek oran $\theta$ olsaydı, bu veriyi görme olasılığı ne olurdu?" 40'ta 12 için: $\theta^{12}(1-\theta)^{28}$. Dikkat: likelihood, $\theta$ üzerinde bir olasılık dağılımı **değildir**; $\theta$'nın fonksiyonu olarak okunan, verinin olasılığıdır. Alanı 1 olmak zorunda değil.
- **Posterior** $p(\theta \mid \text{veri})$: veriyi gördükten sonraki güncellenmiş inancımız.
- **Evidence** $p(\text{veri})$: posterior'u 1'e normalize eden bir sabit. Genelde hesaplaması en zor kısımdır, ama şekli değiştirmez.

Sezgi: posterior, prior ile likelihood arasında bir **uzlaşmadır**. Az veri varsa prior'a yakın durur, çok veri varsa likelihood'a yaklaşır.

> **Gerçek hayatta:** Bir doktor, hastanın şikâyetlerini dinlemeden önce bile "bu yaştaki biri için grip, zatürreden çok daha olası" diye bir prior'a sahiptir. Test sonuçları (likelihood) gelince inancını günceller. İyi bir doktor ne prior'ını görmezden gelir ne de testlere inatla direnir.

## Adım adım güncelleme

Bayesian yaklaşımın güzel bir özelliği: veriyi **parça parça** işleyebilirsin. Bugünün posterior'u, yarının prior'u olur. Bütün veriyi bir kerede işlemekle aynı sonucu verir.

<!-- sim:bayesupdate -->

Simülasyonda dene:

1. **Düz** prior ile başla ve +1'e birkaç kez bas. İlk ziyaretçi dönüşürse posterior hemen sağa kayar; tek veri noktası bile bir şey söyler.
2. **Şüpheci** prior'a geç, gerçek oranı %30 bırak ve +10'a bas. Prior posterior'u sola (%10'a doğru) çekiyor. +100'e bas: veri prior'ı yeniyor.
3. **Çok emin** prior'u seç (Beta(50, 450): "kesin %10"). +100'e birkaç kez bas. Posterior inatla %10 civarında kalıyor. Güçlü ve yanlış bir prior'ı yenmek için çok veri gerekir.
4. Her durumda MLE ile MAP'i karşılaştır: veri arttıkça birbirine yaklaşırlar.

## Beta-binomial: en kullanışlı ikili

Binomial veri (başarı/başarısızlık) ve beta prior çok özel bir çifttir: posterior **yine beta** çıkar. Böyle prior'lara **conjugate prior** denir. Güncelleme kuralı toplama işlemine dönüşür:

$$\text{Prior: Beta}(\alpha, \beta) \quad + \quad k \text{ başarı}, \; n - k \text{ başarısızlık} \quad \Longrightarrow \quad \text{Posterior: Beta}(\alpha + k,\; \beta + n - k)$$

Bu yüzden $\alpha$ ve $\beta$'yı "sanal başarı ve başarısızlık sayıları" gibi düşünebiliriz. Beta(2, 18) prior'ı, "daha önce 20 ziyaretçi görmüşüm, 2'si dönüşmüş gibi" demektir.

### Worked example: landing page

- **Prior:** Beta(2, 18). Ortalaması $2/20 = 0{,}10$: "sektörde oranlar genelde %10 civarı".
- **Veri:** 40 ziyaretçi, 12 dönüşüm.
- **Posterior:** Beta(2 + 12, 18 + 28) = Beta(14, 46).

| Özet | Değer | Açıklama |
|---|---|---|
| MLE | $12/40 = 0{,}300$ | Sadece veri |
| Prior ortalaması | $2/20 = 0{,}100$ | Sadece ön bilgi |
| Posterior ortalaması | $14/60 = 0{,}233$ | İkisinin ağırlıklı ortalaması |
| MAP (posterior mode) | $13/58 = 0{,}224$ | Posterior'un tepesi |
| %95 credible interval | [0,14, 0,35] | "$\theta$'nın bu aralıkta olma olasılığı %95" |

Posterior ortalaması aslında ağırlıklı bir ortalamadır:

$$\frac{14}{60} = \frac{20}{60} \cdot \underbrace{0{,}10}_{\text{prior}} + \frac{40}{60} \cdot \underbrace{0{,}30}_{\text{veri}}$$

Prior 20 sanal gözlem, veri 40 gerçek gözlem değerinde. Veri büyüdükçe prior'ın ağırlığı sıfıra gider.

## MLE ve MAP

İki yaklaşımın "tek sayılık" tahminleri:

- **MLE (maximum likelihood estimation):** veriyi en olası kılan $\theta$. $\hat{\theta}_{\text{MLE}} = \arg\max_\theta\; p(\text{veri} \mid \theta)$. Frequentist istatistiğin ve çoğu ML modelinin eğitim yöntemidir: loss'u minimize etmek, çoğu zaman likelihood'u maksimize etmektir.
- **MAP (maximum a posteriori):** posterior'un tepesi. $\hat{\theta}_{\text{MAP}} = \arg\max_\theta\; p(\text{veri} \mid \theta)\, p(\theta)$. Log alınca: $\log \text{likelihood} + \log \text{prior}$.

### MLE'nin zayıf noktası: az veri

Bir parayı 3 kez attın, 3'ü de tura. MLE: $\hat{\theta} = 3/3 = 1$. Yani "bu para **asla** yazı gelmez". Saçma.

Beta(2, 2) prior'ı ile ("para muhtemelen adil, ama emin değilim"): posterior Beta(5, 2), MAP $= 4/5 = 0{,}8$. Çok daha makul.

> **Gerçek hayatta:** Naive Bayes spam filtresi, eğitim verisinde hiç spam'de geçmemiş bir kelime görünce MLE ile o kelimenin spam olasılığını 0 bulur ve bütün çarpım 0 olur. Çözüm **Laplace smoothing**'dir: her sayıma 1 eklemek. Bu, tam olarak Beta(2, 2) (ya da Dirichlet) prior'lı bir MAP tahminidir.

### MAP = regularization

Bu, machine learning'deki en güzel bağlantılardan biridir. Bir linear regression'ın ağırlıklarına prior koyarsak:

| Prior | MAP'in loss'u | Bilinen adı |
|---|---|---|
| Prior yok (düz) | $\sum (y - \hat{y})^2$ | Ordinary least squares (MLE) |
| Gaussian prior, $w \sim N(0, \tau^2)$ | $\sum (y - \hat{y})^2 + \lambda \sum w^2$ | **Ridge** (L2 regularization) |
| Laplace prior | $\sum (y - \hat{y})^2 + \lambda \sum \lvert w\rvert$ | **Lasso** (L1 regularization) |

Regularization gücü $\lambda$, prior'ın ne kadar sıkı olduğudur: büyük $\lambda$ = "ağırlıkların 0'a yakın olduğuna çok eminim". Bir modeli Ridge ile eğiten herkes, farkında olsun ya da olmasın, bir Bayesian prior kullanıyordur.

## Yan yana örnekler

### 1. Yeni bir restoranın puanı

A restoranının 3 yorumu var, hepsi 5 yıldız. B restoranının 200 yorumu var, ortalaması 4,6. Sitedeki bütün restoranların ortalaması 4,0.

- **Frequentist (ham ortalama, MLE):** A = 5,00, B = 4,60. A kazanır.
- **Bayesian average:** her restorana genel ortalamada $m = 10$ sanal yorum ekle.
  - A: $(10 \times 4{,}0 + 3 \times 5) / 13 = 4{,}23$
  - B: $(10 \times 4{,}0 + 200 \times 4{,}6) / 210 = 4{,}57$
  - B kazanır.

<!-- fig:restoran -->

Az veriye sahip olanı genel ortalamaya doğru çekmeye **shrinkage** denir. Film siteleri, uygulama mağazaları ve e-ticaret siteleri sıralamada bunu (ya da benzerini) kullanır.

### 2. Tıbbi test

Bir hastalığın yaygınlığı %1. Test, hastaların %99'unu yakalıyor (sensitivity) ve sağlamların %95'ine negatif diyor (specificity). Test pozitif çıktı.

- **Frequentist bakış:** testin özellikleri, uzun vadeli sıklıklardır: "hasta kişilerde test %99 oranında pozitif çıkar". Ama bu, bu kişinin hasta olma olasılığını söylemez.
- **Bayesian bakış:** prior = yaygınlık %1. Bayes teoremiyle:

$$P(\text{hasta} \mid +) = \frac{0{,}99 \times 0{,}01}{0{,}99 \times 0{,}01 + 0{,}05 \times 0{,}99} = \frac{0{,}0099}{0{,}0594} \approx 0{,}17$$

Pozitif sonuca rağmen hasta olma olasılığı sadece %17. Burada prior (yaygınlık) gerçek, ölçülmüş bir bilgidir ve görmezden gelmek ciddi bir hatadır (**base rate fallacy**). Koşullu olasılık konusundaki simülasyonla bunu adım adım görmüştük.

### 3. A/B testi: dönüşüm oranı

A sayfası: 1.000 ziyaretçi, 120 dönüşüm (%12). B sayfası: 1.000 ziyaretçi, 140 dönüşüm (%14). B daha mı iyi?

**Frequentist: iki oran z-testi**

- $H_0$: iki sayfanın gerçek dönüşüm oranı aynı. $p_A = p_B$.
- $H_1$: oranlar farklı. $p_A \ne p_B$.
- Ortak oran: $\hat{p} = 260/2000 = 0{,}13$. Standard error: $\sqrt{0{,}13 \times 0{,}87 \times (1/1000 + 1/1000)} = 0{,}0150$.
- Test istatistiği: $z = (0{,}14 - 0{,}12)/0{,}0150 = 1{,}33$.
- p-value: $2 \times (1 - \Phi(1{,}33)) = 0{,}184$.
- Karar: $0{,}184 > 0{,}05$, $H_0$ reddedilemez.
- Sonuç: "Bu veriyle, iki sayfanın farklı olduğuna dair yeterli kanıt yok." (Bu, "iki sayfa aynı" demek değildir.)

**Bayesian: iki beta posterior**

- Prior: her iki sayfa için Beta(1, 1).
- Posterior: A ~ Beta(121, 881), B ~ Beta(141, 861).
- Bu iki dağılımdan 1 milyon çekiliş yapıp karşılaştırınca: $P(p_B > p_A \mid \text{veri}) \approx 0{,}91$.
- Farkın %95 credible interval'ı: [−0,9, +5,0] yüzde puanı. B'nin en az 1 puan daha iyi olma olasılığı ≈ 0,75.
- Sonuç: "B'nin daha iyi olma olasılığı %91. Ama fark küçük olabilir; kesin karar için daha fazla veri toplamak mantıklı."

Aynı veri, iki farklı dil. Frequentist cevap "yeterli kanıt yok" der; Bayesian cevap "muhtemelen B, %91" der. İş tarafı için Bayesian cevap genelde daha sezgiseldir, ama prior seçimini savunmak gerekir.

## Confidence interval ve credible interval

Bu ikisi en sık karıştırılan kavramlardır.

| | %95 confidence interval (frequentist) | %95 credible interval (Bayesian) |
|---|---|---|
| Doğru yorum | "Bu **yöntemi** tekrar tekrar uygulasam, üretilen aralıkların %95'i gerçek değeri içerir." | "Veri ve prior göz önüne alındığında, $\theta$'nın bu aralıkta olma olasılığı %95." |
| Rastgele olan | Aralık (veriye göre değişir) | $\theta$ (inancımız) |
| Yanlış ama yaygın yorum | "Gerçek değerin bu aralıkta olma olasılığı %95" | (Bu yorum burada doğru) |

İnsanların confidence interval'a verdiği yorum aslında credible interval'ın yorumudur. Çok veri ve zayıf bir prior olduğunda iki aralık sayısal olarak neredeyse aynı çıkar; bu yüzden pratikte bu karışıklık çoğu zaman zarar vermez.

## Ne zaman hangisi?

| Durum | Öneri |
|---|---|
| Çok veri, güçlü ön bilgi yok | İkisi de benzer sonuç verir; frequentist daha basit ve standart |
| Az veri (yeni ürün, nadir olay, küçük segment) | Bayesian: prior, aşırı uç tahminleri engeller |
| Güvenilir ön bilgi var (geçmiş deneyler, literatür) | Bayesian: bu bilgiyi kullanmamak israftır |
| Düzenleyici kurum / standart prosedür istiyor (klinik deney, kalite kontrol) | Genelde frequentist (önceden belirlenmiş α, güç analizi) |
| "B'nin daha iyi olma olasılığı nedir?" gibi doğrudan olasılık sorusu | Bayesian |
| Hiyerarşik yapı (birçok mağaza, birçok segment) | Bayesian hierarchical model, partial pooling |
| Ardışık karar verme (bandit, sürekli güncelleme) | Bayesian (Thompson sampling) |

## Machine learning'de nerede?

| Kavram | ML'deki yeri |
|---|---|
| MLE | Çoğu modelin eğitimi: logistic regression, neural network'ler (cross-entropy minimize etmek = likelihood maksimize etmek) |
| MAP | Ridge (Gaussian prior), Lasso (Laplace prior), weight decay |
| Conjugate prior | Naive Bayes'te Laplace smoothing, Bayesian A/B testi |
| Posterior | Bayesian linear regression, Gaussian processes, belirsizlik tahmini |
| Prior'dan örnekleme ve güncelleme | Thompson sampling (multi-armed bandit, öneri sistemleri) |
| Bayesian optimization | Hyperparameter tuning (Optuna'nın TPE'si, Gaussian process tabanlı yöntemler) |
| Shrinkage | Hierarchical modeller, target encoding'de smoothing, empirical Bayes |

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. Yanlış ya da aşırı güçlü bir prior.**
- *Nasıl fark edilir:* posterior, veri büyüdüğü halde verinin gösterdiği yerden çok uzakta; MAP ile MLE arasındaki fark çok veriyle bile kapanmıyor.
- *Nasıl çözülür:* **prior sensitivity analysis**: 2-3 farklı makul prior ile analizi tekrarla ve sonucun değişip değişmediğine bak. Emin değilsen **weakly informative** bir prior kullan (ör. Beta(1, 1) ya da geniş bir normal).

**2. Confidence interval'ı Bayesian gibi yorumlamak.**
- *Nasıl fark edilir:* raporda "gerçek değerin bu aralıkta olma olasılığı %95" yazıyor ama aralık frequentist yöntemle hesaplanmış.
- *Nasıl çözülür:* ya doğru frequentist dili kullan ("bu yöntemle üretilen aralıkların %95'i…") ya da bir Bayesian analiz yapıp credible interval raporla.

**3. Az veriyle MLE kullanmak.**
- *Nasıl fark edilir:* tahminler 0 ya da 1 gibi uç değerler; az gözlemli kategoriler sıralamanın en üstünde ya da en altında (ör. 2 satışlık bir ürün "%100 iade oranı").
- *Nasıl çözülür:* smoothing / shrinkage: $(k + \alpha)/(n + \alpha + \beta)$. Target encoding'de de aynı fikir kullanılır.

**4. A/B testinde "peeking" (sonuca erken bakmak).**
- *Nasıl fark edilir:* test her gün kontrol ediliyor ve p < 0,05 olunca durduruluyor. Gerçekte fark olmayan testlerin %5'ten çok daha fazlası "anlamlı" çıkıyor.
- *Nasıl çözülür:* örneklem büyüklüğünü önceden belirle ya da sequential test yöntemleri kullan. Bayesian testler de bu sorundan tamamen muaf değildir: durdurma kuralını önceden belirle.

## Python

```python
import numpy as np
from scipy import stats

# Beta-binomial: landing page
a0, b0 = 2, 18                 # prior
k, n = 12, 40                  # veri
post = stats.beta(a0 + k, b0 + n - k)          # Beta(14, 46)
print(post.mean())             # 0.233
print((a0 + k - 1) / (a0 + b0 + n - 2))        # MAP 0.224
print(post.ppf([0.025, 0.975]))                # credible interval [0.14, 0.35]

# A/B testi: frequentist
from statsmodels.stats.proportion import proportions_ztest
z, p = proportions_ztest([140, 120], [1000, 1000])
print(z, p)                    # 1.33, 0.184

# A/B testi: Bayesian (Monte Carlo)
rng = np.random.default_rng(0)
A = rng.beta(1 + 120, 1 + 880, 1_000_000)
B = rng.beta(1 + 140, 1 + 860, 1_000_000)
print((B > A).mean())          # P(B > A) ~ 0.91
print(np.quantile(B - A, [0.025, 0.975]))     # fark için credible interval

# Bayesian average (restoran)
def bayes_avg(ort, n, genel=4.0, m=10):
    return (m * genel + n * ort) / (m + n)
print(bayes_avg(5.0, 3), bayes_avg(4.6, 200))  # 4.23, 4.57

# MAP = Ridge: Ridge(alpha=λ), ağırlıklarda N(0, σ²/λ) prior'lı MAP tahminidir.
# alpha büyüdükçe prior daha sıkı, ağırlıklar 0'a daha çok çekilir.
```

## Sık yapılan hatalar

- **"Bayesian sübjektif, frequentist objektif."** Frequentist analiz de sübjektif seçimler içerir: hangi test, hangi α, ne zaman durulacağı. Bayesian analiz bu seçimlerin bir kısmını açıkça (prior olarak) yazar.
- **Likelihood'u posterior sanmak.** $p(\text{veri} \mid \theta)$, $\theta$'nın olasılığı değildir. "MLE en olası parametredir" demek, prior'ın düz olduğunu gizlice varsaymaktır.
- **p-value'yu "$H_0$'ın doğru olma olasılığı" sanmak.** p-value, $H_0$ doğruysa bu kadar uç veri görme olasılığıdır. "$H_0$'ın doğru olma olasılığı" bir Bayesian sorudur ve prior gerektirir.
- **Düz prior'ın "bilgisiz" olduğunu sanmak.** Beta(1, 1), "her oran eşit olası" der. Bu bile bir varsayımdır ve parametreyi dönüştürünce (ör. log-odds) artık düz değildir.
- **Prior'ı veriye bakıp seçmek.** Prior, veriyi görmeden önceki bilgiyi temsil etmelidir. Veriye bakıp prior ayarlamak, aynı veriyi iki kez kullanmaktır.

## Kendini test et

<details><summary><b>1. Bir e-posta kampanyasının tıklanma oranı için prior Beta(3, 27). İlk 100 gönderimde 6 tıklama geldi. Posterior nedir? Posterior ortalamasını MLE ve prior ortalamasıyla karşılaştır.</b></summary>

Posterior: Beta(3 + 6, 27 + 94) = Beta(9, 121).

- Prior ortalaması: $3/30 = 0{,}10$
- MLE: $6/100 = 0{,}06$
- Posterior ortalaması: $9/130 \approx 0{,}069$

Posterior, MLE'ye daha yakın, çünkü veri (100 gözlem) prior'dan (30 sanal gözlem) daha ağır: $\frac{30}{130} \times 0{,}10 + \frac{100}{130} \times 0{,}06 = 0{,}069$.
</details>

<details><summary><b>2. Bir model %95 confidence interval olarak [2,1, 4,3] veriyor. Bir arkadaşın "gerçek değerin bu aralıkta olma olasılığı %95" diyor. Ne kadar haklı?</b></summary>

Frequentist açıdan bu yorum teknik olarak yanlıştır: gerçek değer sabittir, ya aralıktadır ya değildir. %95, **yöntemin** uzun vadeli başarı oranıdır: bu yöntemle üretilen aralıkların %95'i gerçek değeri içerir.

"Gerçek değerin bu aralıkta olma olasılığı %95" cümlesi bir **credible interval** yorumudur. Çok veri varsa ve zayıf bir prior kullanılırsa iki aralık sayısal olarak çok yakın çıkar, bu yüzden arkadaşın pratikte büyük bir hata yapmıyor; ama küçük sample'larda ya da güçlü bir ön bilgi varsa fark önemli olabilir.
</details>

<details><summary><b>3. Logistic regression'ı sklearn ile C = 0,01 ile eğitiyorsun (C = 1/λ). Bunu Bayesian dille nasıl açıklarsın? C = 1000 olsaydı?</b></summary>

sklearn'ün logistic regression'ı varsayılan olarak L2 penalty kullanır. Bu, ağırlıklara ortalaması 0 olan bir **Gaussian prior** koyup **MAP** tahmini yapmaktır.

- C = 0,01 (büyük λ): prior çok dar. "Ağırlıkların 0'a çok yakın olduğuna eminim." Ağırlıklar küçülür, model basitleşir; underfitting riski.
- C = 1000 (küçük λ): prior çok geniş, neredeyse düz. MAP ≈ MLE. Az veride overfitting riski.

C'yi cross-validation ile seçmek, prior'ın genişliğini veriden seçmektir (buna **empirical Bayes** benzeri bir yaklaşım denebilir).
</details>

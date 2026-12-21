## Bu konu neden var?

Bir [A/B testi](#ab-testi) önce **öğrenir**, sonra **kullanır**: test boyunca trafiği eşit böler, test bitince kazananı herkese gösterir. Test sürerken trafiğin önemli bir kısmı bilerek kötü seçeneklere gider. Çoğu zaman bu kabul edilebilir bir bedeldir; ama bazen değildir:

- Bir haber sitesinde bir başlığın ömrü birkaç saattir; 2 haftalık test anlamsız.
- Bir kampanya sadece hafta sonu sürüyor; kazananı pazartesi öğrenmenin faydası yok.
- 20 farklı ürün görselinden en iyisini arıyorsun; 20 kollu bir A/B testi çok uzun sürer.

**Örnek:** üç reklam afişinin gerçek tıklama oranları %4, %5 ve %7 (bilmiyoruz). 30.000 gösterimi eşit bölen bir A/B testi beklenen $10.000 \times (0{,}04 + 0{,}05 + 0{,}07) = $ **1.600** tıklama getirir. Baştan %7'lik afişi gösterseydik **2.100** tıklama alırdık. Test sırasında **500** tıklama, yani alınabilecek tıklamaların %24'ü kaybedildi.

**Multi-armed bandit** (çok kollu kumar makinesi) problemi tam bu ikilemi tanımlar: her biri bilinmeyen bir kazanç oranına sahip kollar var, her adımda birini çekiyorsun. Ne kadar **keşfetmeli** (exploration: az denenmiş kolları denemek), ne kadar **kullanmalı** (exploitation: şu an en iyi görüneni çekmek)? Bandit algoritmaları bu dengeyi **öğrenirken** kurar: kanıt biriktikçe trafiği kendiliğinden iyi kollara kaydırır.

Günlük hayattaki karşılığı: her akşam ya bildiğin en iyi restorana gidersin (kullanmak) ya da yeni bir yer denersin (keşfetmek). Hiç denemezsen daha iyisini asla bulamazsın; hep denersen iyi yemeği nadiren yersin.

> **Gerçek hayatta:** büyük haber siteleri ve yayın platformları manşet başlıklarını ve kapak görsellerini bandit algoritmalarıyla seçer. Netflix, her kullanıcıya bir dizinin hangi kapak görselini göstereceğine contextual bandit'lerle karar verdiğini anlatmıştı. Klinik araştırmalarda da hastaları daha iyi görünen tedavilere giderek daha çok yönlendiren adaptif tasarımlar bu fikre dayanır.

## Regret: kaybı ölçmek

$K$ kol, gerçek ortalama ödülleri $\mu_1, \ldots, \mu_K$, en iyisi $\mu^*$. $T$ adımda seçilen kollar $a_1, \ldots, a_T$ ise:

$$\text{Regret}(T) = T \mu^* - \sum_{t=1}^{T} \mu_{a_t}$$

"Baştan en iyi kolu bilseydin" alacağın ödülle aldığın ödül arasındaki fark. Yukarıdaki A/B testinin regret'i 500 tıklama. İyi bir bandit algoritmasında regret **logaritmik** büyür: zaman geçtikçe kötü kollar o kadar nadir seçilir ki kayıp neredeyse durur. Eşit dağıtmaya devam eden bir yöntemin regret'i ise **doğrusal** büyür.

## Epsilon-greedy

En basit kural: ε olasılıkla rastgele bir kol seç (keşfet), $1 - \varepsilon$ olasılıkla şu ana kadarki en iyi ortalamaya sahip kolu seç (kullan).

**Örnek:** 300 gösterim sonra: A 6/100 (%6), B 9/100 (%9), C 4/100 (%4). $\varepsilon = 0{,}1$ ile sıradaki ziyaretçiye:

- B'nin gösterilme olasılığı $0{,}9 + 0{,}1 / 3 = $ **%93,3** (en iyi görünen + rastgele seçimde payı).
- A ve C'nin her biri $0{,}1 / 3 = $ **%3,3**.

Basit ve sağlam, ama iki zayıflığı var: keşif **körlemesine** yapılır (açıkça kötü olan kola da en umut vadeden az denenmiş kola da aynı şans verilir) ve **hiç bitmez** (sonsuza kadar trafiğin ε kadarı harcanır). Çözüm: ε'u zamanla azaltmak (ör. $\varepsilon_t = 1/\sqrt t$).

## UCB: belirsizlik karşısında iyimserlik

**Upper Confidence Bound** her kola, ortalamasına bir **belirsizlik bonusu** ekleyerek puan verir ve en yüksek puanlıyı seçer:

$$\text{UCB}_k = \bar x_k + \sqrt{\frac{2 \ln t}{n_k}}$$

$n_k$ kolun kaç kez denendiği, $t$ toplam adım. Az denenmiş kolun bonusu büyüktür: "Bu kol hakkında az şey biliyorum, belki gerçekten iyidir, bir daha deneyeyim."

**Örnek:** $t = 100$ adımda:

| Kol | $n_k$ | $\bar x_k$ | Bonus $\sqrt{2 \ln 100 / n_k}$ | UCB |
|---|---|---|---|---|
| A | 50 | 0,06 | 0,429 | 0,489 |
| B | 40 | 0,05 | 0,480 | 0,530 |
| C | 10 | 0,03 | 0,960 | **0,990** |

C'nin ortalaması en düşük, ama sadece 10 kez denendiği için en yüksek puanı alıyor: UCB ona bir şans daha veriyor. C birkaç kez daha kötü sonuç verirse bonusu küçülür ve bir daha nadiren seçilir. Keşif **hedefli**dir: belirsizliğin büyük olduğu yere gider. UCB1'in regret'i teorik olarak $O(\log T)$ ile sınırlıdır.

Not: bu bonus 0-1 arasındaki her tür ödül için tasarlandığından, tıklama oranları gibi küçük olasılıklarda fazla iyimser kalır (simülasyonda görülüyor). Pratikte oranlara uyarlanmış türevleri (KL-UCB gibi) kullanılır.

## Thompson sampling

Bayesçi yaklaşım ([Bayesçi çıkarım](#bayes-cikarim)): her kolun gerçek oranı hakkındaki inancını bir **olasılık dağılımı** olarak tut. Tıklama/tıklamama verisi için doğal seçim Beta dağılımıdır: $s$ tıklama ve $f$ tıklamama görüldüyse inanç $\text{Beta}(1 + s,\ 1 + f)$.

Her adımda:
1. Her kolun dağılımından **bir rastgele değer çek**.
2. En büyük değeri çıkan kolu göster.
3. Sonucu gözle, o kolun dağılımını güncelle.

**Örnek:**

| Kol | Tıklama / gösterim | İnanç | Ortalama | %95 aralık |
|---|---|---|---|---|
| A | 30 / 500 | Beta(31, 471) | %6,2 | %4,2 - %8,4 |
| B | 5 / 60 | Beta(6, 56) | %9,7 | %3,7 - %18,1 |

A hakkında çok şey biliyoruz (dar dağılım); B daha iyi görünüyor ama belirsiz (geniş dağılım). Çekilen değerler örneğin A: 0,058, B: 0,072 olursa B gösterilir. Simülasyonla B'nin A'dan büyük çıkma olasılığı **%81**: B sonraki gösterimlerin yaklaşık %81'ini alır. Yani **her kol, en iyi olma olasılığı kadar** trafik alır. B iyi çıktıkça bu oran %100'e, kötü çıkarsa %0'a yaklaşır.

Thompson sampling sade, ayar parametresi gerektirmeyen ve pratikte genelde en iyi sonuç veren yöntemlerden biridir. Gecikmeli sonuçlarla (tıklama birkaç dakika sonra gelir) da iyi çalışır, çünkü rastgelelik sayesinde aynı anda gelen ziyaretçilere farklı kollar gösterilir.

<!-- sim -->

## Karşılaştırma

| | A/B testi | ε-greedy | UCB | Thompson sampling |
|---|---|---|---|---|
| Keşif | Sabit, eşit | Rastgele, hiç bitmez | Belirsizliğe göre, deterministik | Belirsizliğe göre, rastgele |
| Ayar | Süre, örneklem | ε | Bonus katsayısı | Önsel (genelde Beta(1,1)) |
| Regret | Doğrusal (test boyunca) | Doğrusal (ε sabitse) | Logaritmik | Logaritmik |
| Güven aralığı, p-value | Doğrudan | Zor | Zor | Zor (posterior var ama dikkat) |
| En iyi olduğu yer | Etkiyi kesin ölçmek | Hızlı prototip | Teorik garanti | Pratikte çoğu durum |

## Bandit mi A/B testi mi?

**Bandit seç:**
- Amaç test süresince **kazancı maksimize etmek** (kısa ömürlü içerik, kampanyalar).
- Çok sayıda seçenek var.
- Ortam zamanla değişiyor ve sürekli uyum gerekiyor.

**A/B testi seç:**
- Amaç etkiyi **güvenilir biçimde ölçmek** ve öğrenmek ("yeni ödeme akışı dönüşümü ne kadar artırıyor?").
- Kararın uzun vadeli metrikleri var (elde tutma, gelir); bandit'in hızlı geri bildirimi bunları yakalayamaz.
- Sonuç bir rapor, bir lansman kararı ya da bir yayın.

**Bandit'lerin tuzakları:**
- **Çıkarım bozulur:** trafik adaptif dağıtıldığı için basit ortalamalar ve standart testler yanlış güven aralıkları verir.
- **Zamana bağlı değişim:** hafta sonu ve hafta içi kullanıcıları farklıysa erken "kazanan" yanlış olabilir. Çözüm: eski veriyi unutmak (sliding window, discounting).
- **Gecikmeli ve uzun vadeli ödül:** tıklama hızlı gelir ama asıl önemli olan satın alma günler sonra gelebilir; kısa metriği optimize etmek tıklama tuzağı başlıklara yol açabilir.

## Contextual bandit

Her ziyaretçi aynı değil: genç bir mobil kullanıcı için en iyi afiş, masaüstündeki emekli bir kullanıcı için en iyisi olmayabilir. **Contextual bandit** kolu seçerken kullanıcının özelliklerine (bağlam) bakar: her kol için ödülü bağlama göre tahmin eden bir model tutar (ör. **LinUCB**: her kol için bir doğrusal regresyon ve onun güven aralığı). Öneri sistemlerinin ve kişiselleştirmenin önemli bir parçasıdır ([Öneri sistemleri](#recsys)).

Bandit'ler [reinforcement learning](#rl)'in en sade hâlidir: aksiyonların sonraki durumu değiştirmediği, tek adımlı bir karar problemi.

## Python

```python
import numpy as np
rng = np.random.default_rng(0)
true_rates = [0.04, 0.05, 0.07]

def thompson(T=30_000):
    s = np.zeros(3); f = np.zeros(3); clicks = 0
    for _ in range(T):
        k = np.argmax(rng.beta(1 + s, 1 + f))       # her koldan bir örnek, en büyüğü
        r = rng.random() < true_rates[k]
        s[k] += r; f[k] += 1 - r; clicks += r
    return clicks, (s + f).astype(int)

def ucb1(T=30_000):
    n = np.ones(3); x = np.array([rng.random() < p for p in true_rates], float); clicks = x.sum()
    for t in range(3, T):
        k = np.argmax(x / n + np.sqrt(2 * np.log(t) / n))
        r = rng.random() < true_rates[k]; n[k] += 1; x[k] += r; clicks += r
    return clicks, n.astype(int)

thompson()   # ≈ 2.000-2.050 tıklama; gösterimlerin %90'ından fazlası %7'lik afişte
# A/B (eşit bölme): ≈ 1.600 tıklama. En iyi afişi bilseydik: 2.100.

# Thompson'da B'nin A'dan iyi olma olasılığı
a = rng.beta(31, 471, 200_000); b = rng.beta(6, 56, 200_000)
(b > a).mean()   # ≈ 0.81
```

Üretimde kendi döngünü yazmak yerine Vowpal Wabbit, MABWiser gibi kütüphaneler ya da reklam/deney platformlarının hazır bandit özellikleri kullanılır.

## Sık yapılan hatalar

- **Bandit sonucunu A/B testi gibi raporlamak:** adaptif dağıtılmış veride basit t-testi yanlış güven verir.
- **Kısa vadeli metriği optimize etmek:** tıklama artar, memnuniyet düşer.
- **Ortamın değiştiğini unutmak:** bir kere kazanan hep kazanan değildir; eski veriyi zamanla unut.
- **Sabit ε ile sonsuza kadar keşfetmek:** trafiğin bir kısmı hep boşa gider.
- **Çok erken kesin karar vermek:** Thompson'da bir kolun olasılığı %95'e çıktı diye diğerlerini tamamen kapatmak, ortam değişirse geri dönememek demek.

## Kendini test et

<details><summary><b>1. Gerçek oranlar %3 ve %6. 20.000 gösterimlik eşit bölünmüş bir A/B testinin regret'i nedir?</b></summary>

Eşit bölmede beklenen tıklama $10.000 \times (0{,}03 + 0{,}06) = 900$. En iyisiyle $20.000 \times 0{,}06 = 1.200$. Regret **300** tıklama.
</details>

<details><summary><b>2. 4 kollu bir ε-greedy'de ε = 0,2 ve şu an en iyi görünen kol B. B'nin ve diğer kolların her birinin seçilme olasılığı?</b></summary>

B: $0{,}8 + 0{,}2 / 4 = $ **%85**. Diğerleri: $0{,}2 / 4 = $ **%5**'er.
</details>

<details><summary><b>3. $t = 1.000$. A 900 kez denenmiş, ortalaması 0,05; B 100 kez denenmiş, ortalaması 0,04. UCB1 hangisini seçer?</b></summary>

A: $0{,}05 + \sqrt{2 \ln 1000 / 900} = 0{,}05 + 0{,}124 = 0{,}174$. B: $0{,}04 + \sqrt{2 \ln 1000 / 100} = 0{,}04 + 0{,}372 = 0{,}412$. **B** seçilir: ortalaması düşük ama çok daha belirsiz.
</details>

<details><summary><b>4. Thompson sampling'de A kolunun inancı Beta(101, 1901), B'ninki Beta(2, 2). Hangisi daha çok gösterilir, neden B hiç sıfırlanmaz?</b></summary>

A'nın ortalaması yaklaşık %5 ve çok dar; B'nin ortalaması %50 ve çok geniş (sadece 2 deneme). B'den çekilen değerler çoğu zaman A'nınkinden büyük olacağı için başta **B** çok gösterilir; birkaç gösterimde gerçek oranı düşük çıkarsa dağılımı daralır ve gösterimi hızla azalır. Hiç sıfıra inmemesi, ortam değişirse ya da şanssız bir başlangıç olduysa kolun yeniden keşfedilebilmesini sağlar.
</details>

<details><summary><b>5. Bir banka yeni bir kredi başvuru ekranını test ediyor; asıl metrik 90 gün içinde ödenmeyen kredi oranı. Bandit mi A/B testi mi?</b></summary>

**A/B testi.** Ödül 90 gün sonra geliyor; bandit'in hızlı geri bildirime dayanan uyumu burada çalışmaz. Ayrıca kararın etkisini güvenilir biçimde ölçmek ve raporlamak gerekiyor. Bandit, sonucu hızlı gelen ve kazancın test sırasında önemli olduğu durumlar için.
</details>

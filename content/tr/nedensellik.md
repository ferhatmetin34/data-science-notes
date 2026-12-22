## Bu konu neden var?

İstatistik bölümlerinin çoğu **association** (ilişki) ölçer: "kampanya alan müşteriler daha çok harcıyor", "dondurma satışı arttıkça boğulma vakaları artıyor". İş dünyasında sorulan soru ise neredeyse her zaman **causal** (nedensel) bir sorudur: "Bu kampanyayı **göndersek** harcama artar mı?", "Fiyatı **düşürsek** satış ne kadar değişir?". İkisi aynı şey değil. Dondurmayı yasaklamak boğulmaları azaltmaz, ikisini de sıcak hava artırıyor.

A/B testinde bu sorunu **randomization** ile çözdük. Ama çoğu zaman rastgele atama yapamayız: kampanyayı geçen yıl zaten birileri göndermiştir, kredi kartı limitini artırma kararı bir modelle verilmiştir, sigara içmeyi deneklere zorla yaptıramayız. Elimizde sadece **observational data** vardır. **Causal inference**, bu durumda "ne olurdu?" sorusunu dürüstçe cevaplamanın kurallarını verir.

Bu sayfa bölümün temelini kuruyor: **potential outcomes** dili (ATE, ATT, CATE), **selection bias**'ın nereden geldiği, gereken varsayımlar ve nedensel yapıyı çizmenin yolu olan **DAG**'ler (confounder, mediator, collider, backdoor criterion). Sonraki sayfalardaki her yöntem (propensity score, diff-in-diff, IV, DML, uplift) bu temelin üstünde durur.

> **Gerçek hayatta:** Hastanede yatanların ölüm oranı evde tedavi görenlerden yüksektir. Bu, hastanenin insanları öldürdüğü anlamına gelmez: hastaneye zaten ağır hastalar gider. "Hastaneye gitmek" ile "ölüm" arasındaki ilişkinin bir kısmı, ikisini birden etkileyen **hastalığın ağırlığından** gelir. Causal inference, bu ortak nedeni hesaba katıp hastanenin gerçek etkisini ayırmaya çalışır.

## Potential outcomes: iki paralel dünya

Rubin'in çerçevesinde her birim (müşteri, hasta, şube) için iki **potential outcome** vardır:

- $Y_i(1)$: birim $i$ **treatment** alırsa (kampanya SMS'i gönderilirse) gözlenecek sonuç.
- $Y_i(0)$: treatment almazsa gözlenecek sonuç.

Bireysel etki $\tau_i = Y_i(1) - Y_i(0)$. Sorun şu: her birim için bu ikisinden **sadece birini** görürüz. SMS gönderilen müşterinin SMS gönderilmeseydi ne harcayacağını asla gözlemeyiz. Buna **fundamental problem of causal inference** denir. Causal inference, aslında bir **missing data** problemidir.

| Müşteri | Kampanya ($T$) | $Y(1)$ harcama | $Y(0)$ harcama | Bireysel etki |
|---|---|---|---|---|
| Ayşe | 1 | 1.200 TL | **?** | **?** |
| Burak | 0 | **?** | 400 TL | **?** |
| Cem | 1 | 900 TL | **?** | **?** |
| Deniz | 0 | **?** | 1.050 TL | **?** |

Gözlenen sonuç: $Y_i = T_i\,Y_i(1) + (1 - T_i)\,Y_i(0)$. Soru işaretlerine **counterfactual** denir.

## Hangi etkiyi tahmin ediyoruz?

Bireysel etkiyi göremediğimiz için ortalamalara bakarız:

| Etki | Formül | Cevapladığı soru | Örnek |
|---|---|---|---|
| **ATE** (average treatment effect) | $E[Y(1) - Y(0)]$ | Herkese uygulasak ortalama ne değişir? | Bütün müşterilere SMS gönderilse kişi başı harcama ne kadar artar? |
| **ATT** (on the treated) | $E[Y(1) - Y(0) \mid T = 1]$ | Treatment alanlar için ne değişti? | Kampanyayı alanlar, almasalardı ne kadar daha az harcardı? |
| **ATC** (on the controls) | $E[Y(1) - Y(0) \mid T = 0]$ | Almayanlara verseydik ne olurdu? | Kampanyayı genişletmeye değer mi? |
| **CATE** (conditional) | $E[Y(1) - Y(0) \mid X = x]$ | Belirli bir segmentte etki ne? | 25-35 yaş, kart kullanımı düşük müşterilerde etki |

CATE'in her müşteri için tahmini, uplift modeling sayfasının konusu: "kime göndermeliyim?" sorusunu o cevaplar.

## Naive karşılaştırma neden yanılır: selection bias

En kolay tahmin, treatment alanlarla almayanların ortalamasını karşılaştırmaktır. Biraz cebirle bu farkın iki parçaya ayrıldığını görürüz:

$$\underbrace{E[Y \mid T=1] - E[Y \mid T=0]}_{\text{naive fark}} = \underbrace{E[Y(1) - Y(0) \mid T=1]}_{\text{ATT}} + \underbrace{E[Y(0) \mid T=1] - E[Y(0) \mid T=0]}_{\text{selection bias}}$$

- $Y$: sonuç (ör. harcama); $T$: treatment (1 aldı, 0 almadı); $E[\cdot \mid \cdot]$: koşullu ortalama.
- $Y(1)$, $Y(0)$: aynı kişinin treatment alsaydı ve almasaydı göreceği sonuçlar (potential outcomes); biri her zaman görünmez.
- ATT: treatment alanlarda ortalama etki.

Selection bias, "treatment alanlar, treatment **almasalardı bile** farklı olurdu" demektir. Kampanya ekibi SMS'i zaten aktif, sadık müşterilere gönderdiyse, bu müşteriler SMS olmasa da daha çok harcardı. Naive fark, kampanyanın etkisini bu farkla karıştırır.

**Randomization** bu terimi sıfırlar: kimin treatment alacağına yazı-tura karar verdiği için iki grubun $Y(0)$ ortalamaları aynıdır. Randomization yoksa onu varsayımlarla taklit etmemiz gerekir.

## Gereken varsayımlar

| Varsayım | Ne diyor | Ne zaman bozulur |
|---|---|---|
| **SUTVA** (no interference + tek versiyon) | Bir birimin sonucu sadece kendi treatment'ına bağlı; treatment'ın tek bir versiyonu var | Arkadaşına kampanya gelen müşteri de etkilenir; "SMS" bazen 1, bazen 3 mesajdır |
| **Consistency** | Treatment alınca gözlenen sonuç $Y(1)$'dir | Treatment tanımı muğlak ("dijital kullanıcı olmak") |
| **Ignorability** (unconfoundedness) | $X$ verildiğinde treatment, potential outcome'lardan bağımsız: $\{Y(0), Y(1)\} \perp T \mid X$ | Kararı etkileyen ama data'da olmayan bir değişken var (ölçülmemiş confounder) |
| **Positivity** (overlap) | Her $X$ değerinde hem treatment alan hem almayan var: $0 < P(T=1 \mid X) < 1$ | Kampanya **sadece** 5 yıldan eski müşterilere gitmiş; yeni müşteriler için karşılaştırma yok |

Ignorability data'dan test edilemez: hangi değişkenlerin yeterli olduğuna **alan bilgisiyle** karar verilir. Bunu yapmanın en düzenli yolu DAG çizmektir.

## DAG: nedensel yapıyı çizmek

**DAG** (directed acyclic graph), değişkenleri node, "şu şunu doğrudan etkiler" ilişkisini ok olarak gösteren bir graph'tır (graph theory bölümüne bak). Okların yönü nedensellik, cycle yok. Tüm DAG'ler üç temel yapıdan kurulur:

```mermaid
flowchart LR
    subgraph Fork[Fork: confounder]
      Z1[Z: müşteri sadakati] --> T1[T: kampanya]
      Z1 --> Y1[Y: harcama]
    end
    subgraph Chain[Chain: mediator]
      T2[T: kampanya] --> M2[M: uygulamayı açma] --> Y2[Y: harcama]
    end
    subgraph Coll[Collider]
      T3[T: kampanya] --> C3[C: şikayet] 
      Y3[Y: harcama] --> C3
    end
```

| Yapı | Şekil | Kontrol etmezsen | Kontrol edersen | Örnek |
|---|---|---|---|---|
| **Fork / confounder** | $T \leftarrow Z \rightarrow Y$ | Sahte ilişki: bias | Bias gider: **kontrol et** | Sadakat hem kampanya seçimini hem harcamayı artırıyor |
| **Chain / mediator** | $T \rightarrow M \rightarrow Y$ | Toplam etkiyi doğru ölçersin | Etkinin bir kısmını sen silersin: **kontrol etme** (toplam etki istiyorsan) | Kampanya → uygulamayı açma → harcama |
| **Collider** | $T \rightarrow C \leftarrow Y$ | Yol kapalı, sorun yok | Sahte ilişki **yaratırsın**: **kontrol etme** | Sadece şikayet edenlere bakmak |

Collider en sinsi olanı. Ünlü örnek: bir restoranın lezzetli **ya da** manzaralı olması seçilip listeye girmesini sağlıyorsa, **listedeki** restoranlarda lezzet ile manzara negatif ilişkili görünür ("manzaralı yerlerin yemeği kötü"), oysa genel nüfusta ilişki yoktur. Listeye girmek bir collider'dır ve listeye bakmak onu kontrol etmektir.

## Backdoor criterion ve do-operator

Pearl, "gözlemek" ile "müdahale etmek" arasındaki farkı **do-operator** ile yazar: $P(Y \mid T = 1)$, kampanyayı **alanlarda** harcamanın dağılımı; $P(Y \mid do(T = 1))$, kampanyayı **herkese gönderirsek** harcamanın dağılımı.

**Backdoor path**, $T$'ye **giren** bir okla başlayan ve $Y$'de biten bir yoldur ($T \leftarrow Z \rightarrow Y$ gibi). Bu yollar sahte ilişki taşır. Bir $Z$ değişken kümesi **backdoor criterion**'u sağlar, eğer:

1. $Z$'deki hiçbir değişken $T$'nin sonucu (descendant'ı) değilse (mediator ve treatment sonrası değişkenler yasak),
2. $Z$, $T$ ile $Y$ arasındaki bütün backdoor path'leri kapatıyorsa.

O zaman **adjustment formula** ile müdahalenin etkisini gözlemsel data'dan hesaplayabiliriz:

$$P(Y \mid do(T = t)) = \sum_z P(Y \mid T = t, Z = z)\,P(Z = z)$$

- $do(T = t)$: treatment'ı dışarıdan $t$ değerine **zorlamak** (gözlemek değil, müdahale etmek).
- $Z$: confounder, yani hem treatment'ı hem sonucu etkileyen değişken; $P(Z = z)$: her katmanın nüfustaki payı.

Yani: her $Z$ katmanında karşılaştır, sonra katmanları **nüfustaki** payına göre ağırlıklandır.

## Çözümlü örnek: kampanyanın gerçek etkisi

Bir banka geçen ay SMS kampanyası gönderdi. Kampanya ekibi daha çok sadık müşterileri seçmiş. Sonuç (aylık kart harcaması):

| Segment ($Z$) | Kampanya alan | Ort. harcama | Kampanya almayan | Ort. harcama | Segmentte fark |
|---|---|---|---|---|---|
| Sadık (800 müşteri) | 600 | 1.100 TL | 200 | 1.000 TL | +100 TL |
| Yeni (1.200 müşteri) | 200 | 450 TL | 1.000 | 400 TL | +50 TL |

- **Naive fark:** alanların ortalaması $(600 \times 1.100 + 200 \times 450) / 800 = 937,5$ TL; almayanlarınki $(200 \times 1.000 + 1.000 \times 400) / 1.200 = 500$ TL. Fark **437,5 TL**. Kampanya harika görünüyor.
- **DAG:** sadakat → kampanya seçimi, sadakat → harcama. Sadakat bir confounder ve kampanyadan **önce** belirlenmiş: backdoor criterion'u sağlıyor.
- **ATE** (segmentleri nüfus payıyla ağırlıklandır: sadık %40, yeni %60): $0,4 \times 100 + 0,6 \times 50 =$ **70 TL**.
- **ATT** (kampanya alanların payıyla: 600/800 sadık, 200/800 yeni): $0,75 \times 100 + 0,25 \times 50 =$ **87,5 TL**.
- **Sonuç:** "Kampanya müşteri başına yaklaşık 70 TL ek harcama getiriyor, naive analizin söylediği 437,5 TL'nin altıda birinden az. Farkın geri kalanı kampanyanın değil, seçilen müşterilerin zaten sadık olmasının etkisi."

Bu sonuç ancak sadakat **tek** confounder'sa doğru. Kampanya ekibi ayrıca "geçen hafta uygulamaya giren" müşterileri seçtiyse ve bu bilgi data'da yoksa, 70 TL de hâlâ yanlı olabilir.

<!-- sim -->

## İyi kontrol, kötü kontrol

"Ne kadar çok değişken kontrol edersem o kadar iyi" yanlıştır. Regresyona her şeyi koymak bias'ı azaltmak yerine artırabilir.

- **İyi kontrol:** treatment'tan önce belirlenmiş confounder'lar (yaş, gelir, geçmiş harcama, müşteri yaşı).
- **Kötü kontrol 1, mediator:** treatment'tan sonra oluşan ve etkinin taşındığı değişken. "Kampanyanın etkisini, uygulama girişlerini kontrol ederek ölçtük" demek, kampanyanın uygulama üzerinden işleyen kısmını silmektir.
- **Kötü kontrol 2, collider:** treatment ve sonuç (ya da onların nedenleri) tarafından etkilenen değişken. "Sadece şikayet edenler arasında analiz ettik."
- **Kötü kontrol 3, treatment sonrası seçim:** "Sadece kampanyadan sonra hesabını kapatmayanlara baktık." Hesabı kapatmak kampanyadan etkilenmiş olabilir.
- **Nötr ama faydalı:** sadece $Y$'yi etkileyen değişkenler (bias yaratmaz, variance'ı azaltır). Sadece $T$'yi etkileyen değişkenler (instrument) ise variance'ı artırır, ama IV sayfasında göreceğimiz gibi başka işe yarar.

## Pearl'ün merdiveni

| Basamak | Soru | Araç | Örnek |
|---|---|---|---|
| 1. **Association** | Ne görüyorum? $P(Y \mid X)$ | İstatistik, ML | Kampanya alanlar daha çok harcıyor |
| 2. **Intervention** | Yaparsam ne olur? $P(Y \mid do(T))$ | RCT, backdoor adjustment | Herkese gönderirsek ortalama harcama ne olur? |
| 3. **Counterfactual** | Yapsaydım ne olurdu? $P(Y_{T=0} \mid T=1, Y=y)$ | Structural causal model | Ayşe kampanya almasaydı bu ay 1.200 TL harcar mıydı? |

Sıradan bir ML modeli, ne kadar iyi olursa olsun, birinci basamakta kalır.

## Yöntem haritası

| Durum | Yöntem | Bölümdeki sayfa |
|---|---|---|
| Randomize edebiliyorum | A/B test | A/B testing |
| Bütün confounder'lar ölçülmüş | Regression adjustment, matching, IPW | Propensity score |
| Treatment bir zamanda başladı, önce/sonra ve karşılaştırma grubu var | Difference-in-differences, synthetic control | DiD |
| Treatment'ı rastgele kaydıran bir dış etken var | Instrumental variables | IV ve RDD |
| Treatment bir eşikle veriliyor (skor > 700) | Regression discontinuity | IV ve RDD |
| Çok sayıda confounder, karmaşık ilişkiler | Double machine learning | DML |
| Etki kişiden kişiye değişiyor, kime vereceğimi seçeceğim | Uplift modeling, meta-learners, causal forest | Uplift |

## ML'de nerede karşına çıkar

- **Feature importance nedensel değildir.** Churn modelinde "müşteri hizmetlerini aramak" en önemli feature çıkabilir; aramaları engellemek churn'ü azaltmaz.
- **Tahmin ile müdahale farklıdır.** "Kim churn edecek?" bir prediction problemi; "kime indirim verirsem kalır?" bir causal problem. İkincisine birincinin modeliyle cevap vermek pahalı bir hatadır.
- **Recommender'lar ve feedback loop:** gösterilen ürünler tıklanır çünkü gösterilmiştir; log data'dan öğrenilen model bu selection bias'ı taşır.
- **Fairness:** bir değişkenin kararı "neden" etkilediği sorusu nedenseldir (counterfactual fairness).
- **Distribution shift ve robustness:** nedensel ilişkiler ortam değişince korunur, sahte korelasyonlar korunmaz.

## Python

```python
import numpy as np
import pandas as pd
import statsmodels.formula.api as smf

rng = np.random.default_rng(0)
n = 20_000
sadik = rng.binomial(1, 0.4, n)                          # confounder Z
p_kamp = np.where(sadik == 1, 0.75, 0.17)                # sadıklar daha çok seçilmiş
kamp = rng.binomial(1, p_kamp)                           # treatment T
harcama = 400 + 600 * sadik + 50 * kamp + 50 * kamp * sadik + rng.normal(0, 150, n)
df = pd.DataFrame({"sadik": sadik, "kamp": kamp, "harcama": harcama})

# 1) Naive fark
naive = df.groupby("kamp")["harcama"].mean().diff().iloc[-1]

# 2) Backdoor adjustment: segment içi fark, nüfus payıyla ağırlıklı (ATE)
seg = df.groupby(["sadik", "kamp"])["harcama"].mean().unstack()
etki = seg[1] - seg[0]
pay = df["sadik"].value_counts(normalize=True).sort_index()
ate = (etki * pay).sum()

# 3) Regression adjustment (interaction varsa ATE için ortalama etkiyi kullan)
m = smf.ols("harcama ~ kamp * sadik", df).fit()
ate_reg = m.params["kamp"] + m.params["kamp:sadik"] * df["sadik"].mean()

pd.DataFrame({"tahmin": [naive, ate, ate_reg]},
             index=["naive fark", "stratification ATE", "regression ATE"]).round(1)
#                       tahmin
# naive fark             ~437
# stratification ATE      ~70
# regression ATE          ~70
```

DAG'leri kodla tanımlayıp backdoor kümesini otomatik bulmak için **DoWhy** kullanılabilir:

```python
from dowhy import CausalModel
model = CausalModel(data=df, treatment="kamp", outcome="harcama",
                    graph="digraph { sadik -> kamp; sadik -> harcama; kamp -> harcama; }")
estimand = model.identify_effect()                 # backdoor: {sadik}
est = model.estimate_effect(estimand, method_name="backdoor.linear_regression")
print(est.value)
```

## Sık yapılan hatalar

- **Korelasyonu nedensellik gibi raporlamak:** "kampanya alanlar 437 TL fazla harcadı" cümlesini "kampanya 437 TL getirdi" diye okumak.
- **Her şeyi kontrol etmek:** mediator'ları ve treatment sonrası değişkenleri modele koymak.
- **Collider'a göre filtrelemek:** analizi sadece başvuranlar, sadece onaylananlar, sadece şikayet edenler üzerinde yapmak.
- **Ölçülmemiş confounder'ı yok saymak:** "elimizdeki bütün değişkenleri koyduk" ignorability'nin kanıtı değildir. Sonucun gizli bir confounder'a ne kadar dayanıklı olduğunu **sensitivity analysis** ile göster.
- **Overlap'i kontrol etmemek:** karşılaştırması olmayan segmentler için etki tahmini, sadece modelin extrapolation'ıdır.
- **Hangi etkiyi istediğini söylememek:** ATE ile ATT farklı sorulardır; kampanyayı genişletmeyi düşünüyorsan ATC'ye yakın bir şey istersin.

## Kendini test et

<details><summary><b>1. Kredi kartı limiti artırılan müşterilerin temerrüt oranı daha düşük çıkıyor. "Limit artırmak temerrüdü azaltıyor" diyebilir miyiz?</b></summary>

Hayır. Limit artırma kararı büyük ihtimalle bir risk skoruna dayanıyor: limit, zaten düşük riskli müşterilere artırılıyor. Risk skoru (ve onun arkasındaki gelir, ödeme geçmişi) hem treatment'ı hem sonucu etkileyen bir confounder. Etkiyi görmek için ya bir test (rastgele bir gruba limit artırma), ya skor eşiği varsa regression discontinuity, ya da risk değişkenlerini kontrol eden bir yöntem (matching, IPW) gerekir. Overlap'e de dikkat: çok riskli müşterilere hiç limit artırılmadıysa onlar için tahmin yapılamaz.
</details>

<details><summary><b>2. Bir analist, eğitimin maaşa etkisini ölçerken modele "meslek" değişkenini de koyuyor. Sorun ne?</b></summary>

Meslek büyük ölçüde eğitimin **sonucu**: eğitim → meslek → maaş. Meslek bir mediator. Onu kontrol etmek, eğitimin daha iyi mesleklere ulaştırarak sağladığı etkiyi siler ve kalan katsayı sadece "aynı meslekteki iki kişi arasında eğitimin farkı" olur. Toplam etki isteniyorsa meslek modelde olmamalı. Ayrıca yetenek gibi ölçülmemiş bir değişken hem mesleği hem maaşı etkiliyorsa, meslek aynı zamanda collider olur ve kontrol etmek yeni bir bias da açar.
</details>

<details><summary><b>3. Bir A/B testinde treatment grubunda bazı kullanıcılar uygulamayı hiç açmadı. Analist "SMS'i gerçekten görenler" ile kontrol grubunu karşılaştırmak istiyor. Ne dersin?</b></summary>

SMS'i görmek randomization'dan **sonra** oluşan ve kullanıcının özelliklerine bağlı bir değişken. Sadece görenleri almak rastgele atamanın sağladığı dengeyi bozar: görenler zaten daha aktif kullanıcılar. Doğru analiz, atanan herkesi atandığı grupta karşılaştırmaktır (**intention-to-treat**, ITT). "Görenler üzerindeki etki" isteniyorsa, rastgele atamayı instrument olarak kullanan bir IV tahmini (complier average causal effect) yapılır.
</details>

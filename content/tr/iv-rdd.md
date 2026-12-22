## Bu konu neden var?

Propensity score ve matching bir varsayıma dayanıyordu: **bütün confounder'lar ölçülmüş**. Ama çoğu zaman en önemli confounder data'da yoktur: müşterinin "motivasyonu", öğrencinin "yeteneği", hastanın "ne kadar hasta olduğu". Bu durumda regression ne kadar değişken eklenirse eklensin yanlıdır.

Bu sayfadaki iki yöntem, ölçülmemiş confounding'e rağmen nedensel etkiyi bulmanın yolunu **dışarıdan gelen bir rastgelelikte** arar:

- **Instrumental variable (IV):** treatment'ı etkileyen ama sonucu **sadece treatment üzerinden** etkileyen bir değişken (bir "itici"). Örnek: rastgele gönderilen bir hatırlatma SMS'i.
- **Regression discontinuity (RDD):** treatment bir **eşiğe** göre veriliyorsa (skor ≥ 700), eşiğin hemen iki yanındaki birimler neredeyse rastgele ayrılmıştır.

Bankacılıkta ikisi de çok doğal: kararların çoğu skor eşikleriyle verilir ve kampanyalar çoğu zaman rastgele bir alt gruba gönderilir.

> **Gerçek hayatta:** "Askerlik sonraki kazancı etkiler mi?" sorusunu cevaplamak zordur: askere gidenler ile gitmeyenler pek çok açıdan farklıdır. Joshua Angrist, ABD'deki Vietnam dönemi **kura çekilişini** kullandı: doğum tarihine göre rastgele çekilen numaralar kimin askere alınacağını büyük ölçüde belirliyordu, ama kazancı başka hiçbir yoldan etkilemiyordu. Kura numarası bir instrument'tı. Bu ve benzeri çalışmalar Angrist ve Imbens'e 2021 Nobel ödülünü getirdi.

## Instrumental variable: sezgi

Bankanın mobil uygulamasını kullanmanın (treatment $D$) kart harcamasına (sonuç $Y$) etkisini merak ediyoruz. Sorun: uygulamayı kullananlar zaten daha aktif, daha genç, daha dijital müşteriler (ölçülmemiş confounder $U$). Uygulama kullananlarla kullanmayanların harcama farkı, uygulamanın etkisini abartır.

Çözüm: rastgele seçilmiş müşterilere "uygulamayı indir, 50 TL hediye" SMS'i gönderelim ($Z$). SMS:
1. Uygulama kullanımını **artırır** (relevance),
2. Rastgele gönderildiği için müşteri özelliklerinden **bağımsızdır** (independence),
3. Harcamayı **sadece uygulama kullanımı üzerinden** etkiler (exclusion restriction).

```mermaid
flowchart LR
    Z[Z: rastgele SMS] --> D[D: uygulama kullanımı]
    D --> Y[Y: kart harcaması]
    U[U: dijitallik, ölçülmemiş] --> D
    U --> Y
```

$Z$'den $Y$'ye giden tek yol $D$ üzerinden geçiyor ve $Z$, $U$ ile ilişkili değil. Bu yüzden "SMS'in harcamaya etkisi" ile "SMS'in uygulama kullanımına etkisi" oranı, uygulamanın harcamaya etkisini verir.

## Çözümlü örnek: Wald estimator

10.000 müşteri, rastgele yarısına SMS gönderildi. 3 ay sonra:

| Grup | Müşteri | Uygulamayı kullanan | Ort. aylık harcama |
|---|---|---|---|
| SMS gönderildi ($Z = 1$) | 5.000 | %60 | 1.090 TL |
| SMS gönderilmedi ($Z = 0$) | 5.000 | %20 | 1.010 TL |

- **Naive karşılaştırma** (uygulamayı kullananlar − kullanmayanlar): diyelim ki 1.450'ye karşı 850 TL, fark **600 TL**. Dijital müşterilerin zaten fazla harcaması bu farka karışmış.
- **ITT** (intention-to-treat, SMS'in harcamaya etkisi): $1.090 - 1.010 =$ **80 TL**. SMS rastgele olduğu için bu nedensel, ama "SMS"in etkisi, uygulamanınki değil.
- **First stage** (SMS'in kullanıma etkisi): $0{,}60 - 0{,}20 =$ **0,40**.
- **IV tahmini (Wald):**

$$\hat\beta_{IV} = \frac{E[Y \mid Z=1] - E[Y \mid Z=0]}{E[D \mid Z=1] - E[D \mid Z=0]} = \frac{80}{0{,}40} = \textbf{200 TL}$$

- $Z$: instrument (SMS gönderildi mi); $D$: treatment (uygulamayı kullanmaya başladı mı); $Y$: sonuç (aylık harcama).
- Pay, SMS'in harcamaya etkisi; payda, SMS'in uygulama kullanımına etkisi.

**Sonuç:** "SMS sayesinde uygulamayı kullanmaya başlayan müşterilerde uygulama, aylık harcamayı yaklaşık 200 TL artırıyor." Naive tahmin (600) üç kat abartılıydı.

Mantık: SMS, harcamayı 80 TL artırdı; ama bunu sadece 100 müşteriden 40'ını uygulamaya taşıyarak yaptı. Etki o 40 müşteride yoğunlaşmışsa, kişi başı $80 / 0{,}4 = 200$ TL.

## Kimin etkisini ölçüyoruz? Compliers ve LATE

Müşteriler SMS'e göre dört tipe ayrılır:

| Tip | SMS gelirse | SMS gelmezse | Örnek oran |
|---|---|---|---|
| **Always-taker** | Kullanır | Kullanır | %20 (zaten kullanıyordu) |
| **Never-taker** | Kullanmaz | Kullanmaz | %40 (ne olursa olsun kullanmaz) |
| **Complier** | Kullanır | Kullanmaz | **%40** (SMS'le ikna olan) |
| **Defier** | Kullanmaz | Kullanır | Varsayım: yok (**monotonicity**) |

Always-taker ve never-taker'ların davranışı SMS'ten etkilenmez; ITT'deki 80 TL tamamen compliers'tan gelir. Bu yüzden IV tahmini **compliers üzerindeki ortalama etkidir**: **LATE** (local average treatment effect). Bu, bütün müşteriler için ATE ile aynı olmayabilir: SMS'le ikna olanlar, uygulamadan en çok fayda görecekler olmayabilir. Raporlarken "kimin için" sorusunu açıkça yaz.

## İki aşamalı en küçük kareler (2SLS)

Kontrol değişkenleri ve birden çok instrument olduğunda IV, iki regression olarak hesaplanır:

1. **First stage:** $D$'yi $Z$ (ve kontroller) ile tahmin et: $\hat D = \pi_0 + \pi_1 Z$. Bu, $D$'nin sadece **$Z$'den gelen, temiz** kısmı.
2. **Second stage:** $Y$'yi $\hat D$ ile regress et: $Y = \beta_0 + \beta_1 \hat D$.

Örnekte first stage $\hat D = 0{,}20 + 0{,}40 Z$; second stage'de $\hat D$, 0,20'den 0,60'a çıkarken $Y$, 1.010'dan 1.090'a çıkar: eğim $80 / 0{,}4 = 200$. Wald ile aynı.

Dikkat: second stage'i elle yapınca standart hatalar **yanlış** çıkar; `linearmodels.IV2SLS` gibi bir paket kullan.

## IV'nin varsayımları ve tuzakları

| Varsayım | Ne diyor | Nasıl bozulur | Örnek |
|---|---|---|---|
| **Relevance** | $Z$, $D$'yi gerçekten etkiliyor | Zayıf instrument | SMS kullanımı sadece 0,01 artırırsa: 0,8 TL'lik ITT'yi 0,01'e bölmek gürültüyü 100 kat büyütür |
| **Independence** | $Z$ rastgele gibi | $Z$ seçilmiş | SMS sadece aktif müşterilere gönderildiyse |
| **Exclusion** | $Z$, $Y$'yi **sadece** $D$ üzerinden etkiler | Doğrudan etki | SMS'teki 50 TL hediye doğrudan harcanırsa: harcama uygulama olmadan da artar |
| **Monotonicity** | Defier yok | SMS bazılarını uygulamadan soğutursa | "Çok mesaj atıyorlar" diye uygulamayı silenler |

**Zayıf instrument kontrolü:** first stage'in F istatistiği **10'un altındaysa** instrument zayıf sayılır; tahminler hem gürültülü hem OLS yönünde yanlı olur. Exclusion ise test edilemez: alan bilgisiyle savunulmalı. Gerçek hayatta en çok tartışılan varsayım budur.

**Klasik instrument örnekleri:** okula olan mesafe (eğitimin kazanca etkisi), yağış (tarım geliri), rastgele atanan hakim (cezanın tekrar suça etkisi), kura ve piyango, A/B testinde "atanma" (atandığı versiyonu kullanmayanlar varsa).

## Regression discontinuity: eşikte doğal deney

Banka, kredi skoru **700 ve üstü** olan müşterilerin kart limitini artırıyor. Limit artışının harcamaya etkisi ne?

- **Naive:** limiti artanlar ile artmayanlar çok farklı: 800 puanlı müşteri ile 600 puanlı müşteri gelir, yaş, alışkanlık açısından aynı değil.
- **RDD fikri:** 699 ile 701 puanlı iki müşteri arasında neredeyse hiç fark yok; birinin limiti arttı, diğerininki artmadı. Eşiğin **hemen** iki yanını karşılaştır.

**Örnek data, eşiğin yakınından:**

| Skor aralığı | Ort. aylık harcama | Limit arttı mı? |
|---|---|---|
| 680-689 | 2.040 TL | Hayır |
| 690-699 | 2.080 TL | Hayır |
| 700-709 | 2.420 TL | Evet |
| 710-719 | 2.460 TL | Evet |

Her iki yanda harcama skorla birlikte 10 puanda yaklaşık 40 TL artıyor (skorun kendi etkisi). Eşikte ise $2.420 - 2.080 = 340$ TL'lik bir sıçrama var; bunun yaklaşık 40 TL'si normal eğim (bir sonraki aralığa geçiş), kalan **≈ 300 TL** limit artışının etkisi. RDD bunu daha düzgün yapar: eşiğin her iki yanına bir doğru oturtup eşikteki iki tahmin arasındaki farkı alır (**local linear regression**).

$$\hat\tau_{RDD} = \lim_{x \downarrow 700} E[Y \mid X = x] - \lim_{x \uparrow 700} E[Y \mid X = x]$$

- $X$: skor (eşik 700); $\lim_{x \downarrow 700}$: eşiğin hemen üstünden yaklaşınca; $\lim_{x \uparrow 700}$: hemen altından yaklaşınca. Fark, eşikteki sıçramadır.

<!-- sim -->

## RDD'nin varsayımları ve kontrolleri

**Süreklilik:** eşik olmasaydı harcama skora göre eşikte **zıplamadan** devam ederdi. Yani eşikte başka hiçbir şey değişmiyor olmalı (700'de aynı zamanda faiz oranı da değişiyorsa, iki etki karışır).

**Manipülasyon yok:** müşteriler skorlarını eşiğin üstüne itemiyor olmalı. Kontrol: skorların **dağılımına** bak. 695-699 aralığında az, 700-704 aralığında çok müşteri varsa (bunching), birileri skoru eşiğin üstüne itiyor demektir; eşiğin üstündekiler artık farklı tipte insanlardır. Bunun resmi testi **McCrary density test**.

**Covariate balance:** eşiğin iki yanındaki müşterilerin yaşı, geliri, müşteri yaşı benzer olmalı. Bu değişkenlerin kendisinde eşikte zıplama varsa, alarm.

**Bandwidth seçimi:** eşiğe ne kadar yakın müşterileri kullanacaksın?
- **Dar** (±10 puan): yanlılık az ama data az, tahmin gürültülü.
- **Geniş** (±150 puan): data çok ama skor-harcama ilişkisi eğriyse düz çizgi eşikte yanlış tahmin eder.
- Pratikte veri odaklı optimal bandwidth seçen yöntemler (Imbens-Kalyanaraman, Calonico-Cattaneo-Titiunik) kullanılır; sonuç birkaç farklı bandwidth ile raporlanır.

**Yüksek dereceli polinom kullanma:** bütün data'ya 4. ya da 5. derece polinom oturtmak eşikte sahte zıplamalar üretebilir. Eşik etrafında local linear (ya da en fazla quadratic) tercih edilir.

## Fuzzy RDD: eşik bir instrument olduğunda

Bazen eşik treatment'ı kesin belirlemez: 700'ün üstündeki müşterilerin bazılarına limit artmaz (gelir belgesi eksik), altındakilerin bazılarına artar (şube müdürü onayı). O zaman eşikte treatment **olasılığı** zıplar ama 0'dan 1'e değil.

**Örnek:** eşikte limit artırılma oranı %10'dan %70'e çıkıyor (zıplama 0,60), harcama 120 TL zıplıyor.

$$\hat\tau_{\text{fuzzy}} = \frac{\text{harcamadaki zıplama}}{\text{treatment oranındaki zıplama}} = \frac{120}{0{,}60} = \textbf{200 TL}$$

Bu, Wald estimator'ün ta kendisi: eşiğin üstünde olmak ($Z$), limit artışı ($D$) için bir instrument. Etki, eşikteki **compliers** için geçerli: eşik yüzünden limiti artan müşteriler.

## Hangisi ne zaman?

| Durum | Yöntem | Örnek |
|---|---|---|
| Treatment'ı rastgele itebilen bir şey var | IV | Rastgele SMS, kura, rastgele atanan çalışan |
| Treatment bir skor eşiğiyle veriliyor | Sharp RDD | Skor ≥ 700 ise limit artışı |
| Eşik treatment'ı sadece olasılık olarak değiştiriyor | Fuzzy RDD (= IV) | Eşik üstüne genelde artış, istisnalarla |
| A/B testinde atananların bir kısmı treatment'ı almıyor | IV (atanma instrument) | B'ye atanıp yeni sayfayı hiç açmayanlar |

**Sınırlama:** ikisi de **yerel** etki verir. RDD sadece eşiğin civarındaki müşteriler için (600 puanlı müşteri için değil), IV sadece compliers için. Etkiyi bütün nüfusa genellemek ek varsayım ister.

## ML'de nerede karşına çıkar

- **Skor eşikli kararların değerlendirilmesi:** bir ML modelinin skoruna göre verilen kararın (kredi onayı, limit artışı, fraud blokajı, kampanya hedeflemesi) gerçek etkisini ölçmek. Model skoru zaten sonuçla ilişkili olduğu için naive karşılaştırma işe yaramaz; eşik ise doğal bir deney sunar.
- **A/B testlerinde non-compliance:** atanan versiyonu kullanmayan kullanıcılar varsa, atanmayı instrument olarak kullanıp "gerçekten kullananlar" için etkiyi bulmak.
- **Talep tahmini ve fiyatlama:** fiyat ile talep arasındaki ilişkiyi, maliyet şokları gibi instrument'larla ölçmek (fiyat, talebin kendisinden etkilenir).
- **Deep IV, DML-IV:** IV'nin ML modelleriyle esnek hâlleri (sonraki DML konusu).

## Python

```python
import numpy as np
import pandas as pd
import statsmodels.formula.api as smf

rng = np.random.default_rng(1)
n = 10_000

# 1) IV: rastgele SMS (Z) -> uygulama kullanımı (D) -> harcama (Y), ölçülmemiş dijitallik (U)
U = rng.normal(0, 1, n)
Z = rng.binomial(1, 0.5, n)
D = (0.4 * Z + 0.5 * U + rng.normal(0, 0.5, n) > 0.45).astype(int)
Y = 1000 + 200 * D + 300 * U + rng.normal(0, 100, n)
df = pd.DataFrame({"Z": Z, "D": D, "Y": Y})

naive = smf.ols("Y ~ D", df).fit().params["D"]                    # yanlı: U karışıyor
itt = df.groupby("Z").Y.mean().diff().iloc[-1]
first = df.groupby("Z").D.mean().diff().iloc[-1]
wald = itt / first                                                  # ~200

from linearmodels.iv import IV2SLS                                 # doğru standart hatalarla 2SLS
iv = IV2SLS.from_formula("Y ~ 1 + [D ~ Z]", df).fit()
pd.DataFrame({"tahmin": [naive, itt, first, wald, iv.params["D"]]},
             index=["naive OLS", "ITT", "first stage", "Wald", "2SLS"]).round(2)
iv.first_stage                                                      # F istatistiği: > 10 olmalı

# 2) Sharp RDD: skor >= 700 ise limit artışı
x = rng.uniform(550, 850, n)
d = (x >= 700).astype(int)
y = 1500 + 4 * (x - 700) + 0.03 * (x - 700) ** 2 + 300 * d + rng.normal(0, 180, n)
r = pd.DataFrame({"x": x - 700, "d": d, "y": y})

def rdd(r, h):
    s = r[r.x.abs() < h]
    m = smf.ols("y ~ d * x", s).fit(cov_type="HC1")                # her iki yanda ayrı eğim
    return m.params["d"], m.bse["d"], len(s)
pd.DataFrame([rdd(r, h) for h in (20, 40, 80, 150)], index=[20, 40, 80, 150],
             columns=["etki", "std hata", "n"]).round(1)

# Manipülasyon kontrolü: eşiğin iki yanındaki yoğunluk
np.histogram(x, bins=np.arange(680, 721, 5))
# Hazır paket: rdrobust (optimal bandwidth + doğru CI)
```

## Sık yapılan hatalar

- **Zayıf instrument kullanmak** ve first stage'i raporlamamak.
- **Exclusion restriction'ı sorgulamamak:** instrument'ın sonucu başka bir yoldan etkileyip etkilemediğini düşünmemek (SMS'teki hediye çeki gibi).
- **LATE'i ATE gibi yorumlamak:** compliers için bulunan etkiyi herkese genellemek.
- **RDD'de geniş bandwidth ve yüksek dereceli polinom:** eşikte sahte etkiler.
- **Skor dağılımına bakmamak:** eşikte bunching varsa RDD geçersizdir.
- **Eşikte başka bir şeyin de değiştiğini gözden kaçırmak:** 700'de hem limit hem faiz değişiyorsa iki etki ayrılamaz.

## Kendini test et

<details><summary><b>1. Rastgele gönderilen bir e-posta, yatırım ürünü alma oranını %5'ten %8'e çıkarmış ve müşteri başına yıllık geliri 30 TL artırmış. Ürünü almanın gelire etkisi ne?</b></summary>

First stage $0{,}08 - 0{,}05 = 0{,}03$, ITT 30 TL. Wald: $30 / 0{,}03 =$ **1.000 TL**, e-posta sayesinde ürünü alan müşteriler (compliers) için. Dikkat: first stage sadece 0,03; instrument zayıf olabilir, CI çok geniş çıkacaktır. Ayrıca e-postanın, ürünü almasalar bile müşterileri başka bir şekilde etkileyip etkilemediğini (exclusion) düşün.
</details>

<details><summary><b>2. Bir RDD'de skor dağılımında 700'ün hemen altında bir çukur, hemen üstünde bir tepe var. Ne anlama gelir?</b></summary>

**Manipülasyon** (bunching): müşteriler ya da çalışanlar skorları eşiğin üstüne itiyor (örneğin kredi kartı borcunu tam başvurudan önce kapatıp skoru yükseltmek). Eşiğin üstündeki müşteriler artık altındakilerle karşılaştırılabilir değil: eşiği geçmek için çabalayan, daha motive ya da bilgili müşteriler. RDD tahmini yanlı olur. McCrary testi ile doğrula; eşiğin hemen etrafını çıkarıp (donut RDD) tekrar tahmin etmeyi dene.
</details>

<details><summary><b>3. Bir A/B testinde B'ye atananların %30'u yeni özelliği hiç açmadı. Analist sadece açanları kontrol grubuyla karşılaştırmak istiyor. Ne önerirsin?</b></summary>

Sadece açanları almak randomization'ı bozar: açanlar zaten daha aktif kullanıcılar. Önce **ITT**'yi raporla (atanan herkes, atandığı grupta). "Özelliği gerçekten kullananlar" için etki isteniyorsa, atanmayı instrument olarak kullan: etki = ITT / (B'de açma oranı − A'da açma oranı). Örneğin ITT 2 puan ve açma oranı 0,70 ise kullananlar için etki yaklaşık 2,9 puan.
</details>

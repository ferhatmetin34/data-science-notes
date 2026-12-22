## Bu konu neden var?

Bir değişiklik bazı birimlere **bir anda** uygulandığında (bir şehirde yeni bir uygulama, bazı şubelerde yeni bir süreç, bir ülkede yeni bir vergi) en doğal soru "bu değişiklik ne yaptı?" olur. İki kolay ama yanlış cevap var:

- **Sadece önce / sonra:** "İzmir'de harcama %18 arttı." Ama belki her yerde arttı: enflasyon, mevsim, genel büyüme.
- **Sadece sonrası:** "İzmir'de harcama Ankara'dan yüksek." Ama İzmir belki zaten hep yüksekti.

**Difference-in-differences** (DiD) ikisini birleştirir: treatment alan grubun **değişimini**, almayan grubun **değişimiyle** karşılaştırır. Zamanla gelen ortak değişim ve gruplar arasındaki sabit seviye farkı birbirini götürür; geriye treatment'ın etkisi kalır. Treatment'ı alan **tek bir birim** varsa (bir şehir, bir ülke), **synthetic control** benzer bir karşılaştırma grubunu diğer birimlerden ağırlıklandırarak kurar.

> **Gerçek hayatta:** 1992'de New Jersey asgari ücreti artırdı, komşu Pennsylvania artırmadı. Card ve Krueger, iki eyaletteki fast-food restoranlarının çalışan sayısını artıştan önce ve sonra karşılaştırdı. "Asgari ücret istihdamı düşürür" beklentisinin aksine New Jersey'de istihdam düşmemişti. Bu çalışma DiD'yi ekonominin en çok kullanılan yöntemlerinden biri yaptı ve 2021 Nobel ödülünün gerekçelerinden biri oldu.

## Çözümlü örnek: 2 × 2 DiD

Bir banka Temmuz'da İzmir'deki müşterilerine yeni bir mobil kampanya başlattı; Ankara'da başlatmadı. Müşteri başına ortalama aylık kart harcaması (TL):

| | Önce (Ocak-Haziran) | Sonra (Temmuz-Aralık) | Değişim |
|---|---|---|---|
| **İzmir** (treatment) | 1.000 | 1.180 | **+180** |
| **Ankara** (kontrol) | 900 | 1.020 | **+120** |
| **Fark (İzmir − Ankara)** | 100 | 160 | **+60** |

Üç tahmin:
- **Sadece önce / sonra (İzmir):** +180. Ama Ankara'da da kampanya olmadan +120 artış var: mevsim, enflasyon, genel trend. Bu +180'in bir kısmı kampanyaya ait değil.
- **Sadece sonrası:** İzmir − Ankara = 160. Ama kampanyadan önce de fark 100'dü: İzmir zaten daha çok harcıyordu.
- **DiD:** $(1.180 - 1.000) - (1.020 - 900) = 180 - 120 =$ **60 TL**. Ya da aynı şey: sonraki fark − önceki fark $= 160 - 100 = 60$.

$$\widehat{\text{ATT}}_{\text{DiD}} = \big(\bar Y_{T,\text{sonra}} - \bar Y_{T,\text{önce}}\big) - \big(\bar Y_{K,\text{sonra}} - \bar Y_{K,\text{önce}}\big)$$

- $\bar Y$: grup ortalaması; $T$: treatment grubu (İzmir); $K$: kontrol grubu (Ankara); "önce" ve "sonra": kampanyadan önceki ve sonraki dönem.

**Sonuç:** "Kampanya, İzmir'deki müşteri başına aylık harcamayı yaklaşık 60 TL artırdı. Bu sonuç, kampanya olmasaydı İzmir'in de Ankara gibi +120 artış göstereceği varsayımına dayanıyor."

## Tek varsayım: parallel trends

DiD'nin bütün yükü bir varsayımda: **treatment olmasaydı, iki grup aynı miktarda değişirdi.** Gruplar farklı seviyelerde olabilir (İzmir 100 TL yukarıda); önemli olan **eğimlerin** aynı olması.

$$E[Y(0)_{\text{sonra}} - Y(0)_{\text{önce}} \mid T] = E[Y(0)_{\text{sonra}} - Y(0)_{\text{önce}} \mid K]$$

- $Y(0)$: treatment olmasaydı görülecek sonuç; $\mid T$ ve $\mid K$: treatment ve kontrol grubunda. Varsayım: bu değişim iki grupta aynıdır.

Bu varsayım test edilemez (treatment sonrası $Y(0)$'ı göremeyiz), ama **treatment öncesi dönemde** kontrol edilebilir: iki grup treatment'tan önceki aylarda paralel gidiyorsa, varsayım daha inandırıcı olur.

**Örnek:** Ocak-Haziran arasında İzmir 980 → 1.020, Ankara 880 → 920 gittiyse (ikisi de +40) trendler paralel. Ama İzmir 950 → 1.050 (+100), Ankara 890 → 910 (+20) gittiyse, İzmir zaten daha hızlı büyüyordu ve DiD bu farkı da kampanyaya yazar.

<!-- sim -->

## Regression ile DiD

Aynı hesap bir regression olarak yazılabilir; böylece standart hata, kontrol değişkenleri ve çok sayıda dönem kolayca eklenir:

$$Y_{it} = \beta_0 + \beta_1 \,\text{Treat}_i + \beta_2 \,\text{Post}_t + \beta_3 \,(\text{Treat}_i \times \text{Post}_t) + \varepsilon_{it}$$

- $Y_{it}$: $i$ biriminin $t$ dönemindeki sonucu; $\text{Treat}_i$: birim treatment grubundaysa 1; $\text{Post}_t$: dönem kampanya sonrasıysa 1.
- $\beta_3$: ikisinin çarpımının katsayısı, yani DiD etkisi; $\varepsilon_{it}$: açıklanamayan kısım.

Örnekteki katsayılar:

| Katsayı | Anlamı | Değer |
|---|---|---|
| $\beta_0$ | Ankara, önce | 900 |
| $\beta_1$ | İzmir'in sabit seviye farkı | 100 |
| $\beta_2$ | Herkes için zamanla gelen değişim | 120 |
| $\beta_3$ | **DiD etkisi** | **60** |

Kontrol: İzmir sonrası $= 900 + 100 + 120 + 60 = 1.180$. ✓

Birçok birim ve dönem varsa genelleştirilmiş hâli **two-way fixed effects** (TWFE): her birim için bir sabit (birimlerin kalıcı farkları), her dönem için bir sabit (herkese ortak şoklar) ve treatment değişkeni.

$$Y_{it} = \alpha_i + \gamma_t + \beta\, D_{it} + \varepsilon_{it}$$

- $\alpha_i$: her birimin kendi sabiti; $\gamma_t$: her dönemin kendi sabiti; $D_{it}$: $i$ birimi $t$ döneminde treatment altındaysa 1; $\beta$: aranan etki.

**Standart hatalar:** aynı müşterinin ya da şubenin ardışık ayları birbirine benzer (autocorrelation). Standart hatalar **birim bazında cluster'lanmalı**; yoksa CI'lar çok dar çıkar ve her şey "anlamlı" görünür.

## Event study: etkiyi zaman içinde görmek

Tek bir "önce / sonra" yerine, treatment'a göre her dönem için ayrı bir katsayı tahmin edilir (treatment'tan 3 ay önce, 2 ay önce, ..., 1 ay sonra, 2 ay sonra...). Bir dönem (genelde treatment'tan hemen önceki) referans alınır.

| Treatment'a göre ay | −3 | −2 | −1 | 0 | +1 | +2 | +3 |
|---|---|---|---|---|---|---|---|
| Katsayı (TL) | 4 | −3 | 0 (referans) | 35 | 55 | 62 | 64 |

- **Önceki dönemler 0 civarında** (4 ve −3, CI'ları 0'ı içeriyor): treatment öncesinde gruplar paralel gitmiş. Parallel trends için en iyi kanıt bu.
- **Sonraki dönemler** etkinin nasıl geliştiğini gösteriyor: ilk ay 35, sonra 60 civarına oturuyor. Kampanyanın etkisi zamanla tam oturmuş.
- Önceki katsayılar sıfırdan belirgin şekilde farklı olsaydı (örneğin −40, −25, −12 diye artarak), trendler paralel değil demektir; DiD sonucu güvenilmez.

## Kademeli uygulama (staggered adoption) uyarısı

Gerçek hayatta treatment herkese aynı anda gelmez: kampanya Temmuz'da İzmir'e, Eylül'de Bursa'ya, Kasım'da Antalya'ya. Klasik TWFE regression'ı bu durumda **yanlış** sonuç verebilir: daha önce treatment alan birimleri, sonra alanlar için "kontrol" olarak kullanır. Etki zamanla değişiyorsa (çoğu zaman öyle), bu karşılaştırmalar negatif ağırlık bile alabilir ve tahmin gerçek etkiden çok farklı, hatta ters işaretli çıkabilir.

**Çözüm:** her treatment grubunu sadece **henüz treatment almamış** ya da **hiç almayacak** birimlerle karşılaştıran yeni yöntemler: Callaway-Sant'Anna, Sun-Abraham, de Chaisemartin-D'Haultfœuille. Python'da `differences` ve `pyfixest` paketleri bunları uygular.

## Synthetic control: tek bir treatment birimi için

Treatment'ı alan sadece **bir** birim varsa (bir ülke yeni bir yasa çıkardı, bir şehre metro geldi) iyi bir kontrol birimi bulmak zordur: hiçbir şehir tam olarak benzemez. **Synthetic control**, birden çok kontrol biriminin **ağırlıklı ortalamasıyla** treatment biriminin treatment öncesi seyrini taklit eden bir "sentetik ikiz" kurar.

**Örnek:** bir şehirde 5. ayda yeni bir ödeme sistemi başladı. Treatment şehri ve üç aday şehrin aylık işlem sayısı (bin):

| Ay | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| A şehri | 90 | 95 | 100 | 105 | 110 | 115 |
| B şehri | 120 | 122 | 124 | 126 | 128 | 130 |
| C şehri | 100 | 102 | 104 | 106 | 108 | 110 |
| **Treatment şehri** | 101 | 104,5 | 108 | 111,5 | **123** | **128** |

Treatment öncesi 4 ayı en iyi taklit eden ağırlıklar (negatif olmayan, toplamı 1): **A 0,5, B 0,3, C 0,2**. Kontrol: 1. ay $0{,}5 \cdot 90 + 0{,}3 \cdot 120 + 0{,}2 \cdot 100 = 45 + 36 + 20 = 101$ ✓.

| Ay | 5 | 6 |
|---|---|---|
| Sentetik şehir | $55 + 38{,}4 + 21{,}6 = 115$ | $57{,}5 + 39 + 22 = 118{,}5$ |
| Gerçek treatment şehri | 123 | 128 |
| **Etki** | **+8** | **+9,5** |

**Placebo testleri:** aynı yöntemi treatment almamış her şehre sanki almış gibi uygula. Treatment şehrinin farkı, placebo farklarının dağılımında uç bir değerse etki inandırıcıdır. Ya da treatment tarihini sahte olarak öne çek (in-time placebo): o tarihte "etki" çıkmamalı.

## Problemler ve çözümleri

| Problem | Nasıl fark edilir | Çözüm |
|---|---|---|
| Trendler paralel değil | Event study'de treatment öncesi katsayılar 0'dan farklı | Daha benzer bir kontrol grubu, grup bazında trend kontrolü, synthetic control |
| Treatment zamanlaması rastgele değil | Kampanya, zaten düşüşte olan bölgelere başlatılmış (Ashenfelter dip) | Treatment öncesi dönemi uzun tut, karar kuralını incele |
| Kontrol grubu da etkileniyor | Kampanya Ankara'daki müşterilere de sızdı (spillover) | Etkilenmeyecek kadar uzak bir kontrol grubu seç |
| Kompozisyon değişiyor | Kampanyadan sonra İzmir'e farklı tipte müşteriler geldi | Aynı müşterileri izleyen panel data kullan |
| Kademeli uygulama | Farklı birimler farklı tarihlerde treatment aldı | Callaway-Sant'Anna gibi heterojen etkiye dayanıklı yöntemler |
| Çok az birim | 1 treatment, 1 kontrol şehri | Synthetic control, placebo testleri; standart hatalara güvenme |

## ML'de nerede karşına çıkar

- **A/B testi yapılamayan lansmanlar:** bir özelliğin bir ülkede ya da bir platformda (iOS önce, Android sonra) açılmasının etkisi.
- **Model değişikliklerinin etkisi:** yeni kredi skor modeli bazı şubelerde devreye girdi; onay oranı ve temerrüde etkisi.
- **Geo-experiment'ler:** reklam bütçesini bazı şehirlerde artırıp diğerleriyle DiD ya da synthetic control ile karşılaştırmak (Google'ın GeoLift, Meta'nın GeoLift paketleri).
- **Data drift ile karıştırmamak:** bir metriğin değişimini, ortak bir dış etkiden (bayram, kriz) ayırmak.

## Python

```python
import numpy as np
import pandas as pd
import statsmodels.formula.api as smf

# 1) 2x2 DiD: şube-ay seviyesinde simüle edilmiş panel
rng = np.random.default_rng(0)
rows = []
for sube in range(40):
    treat = int(sube < 20)                       # ilk 20 şube İzmir
    seviye = 900 + 100 * treat + rng.normal(0, 30)
    for ay in range(1, 13):
        post = int(ay >= 7)
        y = seviye + 20 * ay + 60 * treat * post + rng.normal(0, 25)
        rows.append({"sube": sube, "ay": ay, "treat": treat, "post": post, "harcama": y})
df = pd.DataFrame(rows)

# 2x2 tablo
df.groupby(["treat", "post"])["harcama"].mean().unstack().round(0)

# Regression: treat:post katsayısı DiD etkisi, standart hatalar şube bazında cluster'lı
m = smf.ols("harcama ~ treat * post", df).fit(cov_type="cluster", cov_kwds={"groups": df["sube"]})
m.params["treat:post"], m.conf_int().loc["treat:post"].values      # ~60

# Two-way fixed effects
m2 = smf.ols("harcama ~ treat:post + C(sube) + C(ay)", df).fit(cov_type="cluster", cov_kwds={"groups": df["sube"]})

# 2) Event study: treatment'a göre her ay için ayrı katsayı (ay 6 referans)
for k in range(1, 13):
    if k != 6:
        df[f"e{k}"] = ((df.ay == k) & (df.treat == 1)).astype(int)
es = smf.ols("harcama ~ " + " + ".join(f"e{k}" for k in range(1, 13) if k != 6) + " + C(sube) + C(ay)", df).fit(
    cov_type="cluster", cov_kwds={"groups": df["sube"]})
es.params.filter(like="e").round(1)               # 1-5 ~0, 7-12 ~60

# 3) Synthetic control: negatif olmayan, toplamı 1 ağırlıklar
from scipy.optimize import minimize
donor = np.array([[90, 95, 100, 105], [120, 122, 124, 126], [100, 102, 104, 106]]).T
treated_pre = np.array([101, 104.5, 108, 111.5])
res = minimize(lambda w: ((donor @ w - treated_pre) ** 2).sum(), x0=np.ones(3) / 3,
               bounds=[(0, 1)] * 3, constraints=[{"type": "eq", "fun": lambda w: w.sum() - 1}])
res.x.round(3)                                    # [0.5, 0.3, 0.2]
```

## Sık yapılan hatalar

- **Parallel trends'i kontrol etmeden** DiD raporlamak; treatment öncesi dönemi hiç göstermemek.
- **Standart hataları cluster'lamamak:** her gözlemi bağımsız saymak ve sahte anlamlılık.
- **Kademeli uygulamada** klasik TWFE regression'ına güvenmek.
- **Treatment'tan etkilenmiş kontrol değişkenleri** eklemek (kampanyadan sonraki uygulama kullanımı gibi): bunlar mediator'dır.
- **Treatment seçiminin nedenini sormamak:** kampanya, satışları düşen bölgelere başlatıldıysa, satışların ortalamaya dönüşü (regression to the mean) etki gibi görünür.

## Kendini test et

<details><summary><b>1. Yeni bir şube düzeni 10 şubede uygulandı. Bu şubelerde satışlar %12, diğer 50 şubede %8 arttı. Uygulama öncesindeki 6 ayda ise uygulanan şubeler %3, diğerleri %3 büyümüştü. Etki ne kadar ve güvenilir mi?</b></summary>

DiD tahmini $12 - 8 =$ **4 puan**. Treatment öncesi büyüme oranları aynı (%3 ve %3): parallel trends için iyi bir işaret. Yine de 10 şubenin neden seçildiğini sormak gerekir: en iyi yöneticilerin şubeleri seçildiyse, o yöneticiler başka bir şeyi de değiştirmiş olabilir. Standart hataları şube bazında cluster'la.
</details>

<details><summary><b>2. Event study'de treatment'tan önceki katsayılar −50, −30, −15, 0 (referans) diye gidiyor. Bu ne anlatıyor?</b></summary>

Treatment grubu, treatment'tan önce kontrol grubuna göre **zaten yükseliyordu**: trendler paralel değil. Treatment sonrası pozitif katsayıların bir kısmı (belki tamamı) bu önceden var olan trendin devamı olabilir. Ya daha benzer bir kontrol grubu bulunmalı, ya synthetic control denenmeli, ya da sonuç "parallel trends ihlal edildiği için güvenilir değil" diye raporlanmalı.
</details>

<details><summary><b>3. Synthetic control'de treatment öncesi uyum çok kötü: sentetik şehir gerçek şehirden her ay %15 sapıyor. Ne yaparsın?</b></summary>

Sonuca güvenme: sentetik ikiz, treatment öncesinde bile gerçek şehri temsil edemiyorsa, sonrasındaki fark etkiyi değil uyumsuzluğu ölçer. Daha fazla ve daha benzer donor birim ekle, treatment öncesi dönemi uzat, feature olarak sadece hedef değişkeni değil başka değişkenleri de (nüfus, gelir) kullan; ya da treatment birimi diğerlerinden çok farklıysa (en büyük şehir), synthetic control'ün uygun olmadığını kabul et.
</details>

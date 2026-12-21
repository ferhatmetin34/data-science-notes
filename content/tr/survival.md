## Bu konu neden var?

Bazı soruların cevabı bir sayı değil, **ne zaman** sorusunun cevabıdır: müşteri ne zaman aboneliğini bırakır, makine ne zaman arızalanır, kredi ne zaman temerrüde düşer, hasta ne zaman iyileşir. Bu verinin bir özelliği var: çalışma bittiğinde olayı henüz yaşamamış gözlemler olur. Onların süresini bilmiyoruz, yalnızca "en az şu kadar" olduğunu biliyoruz. Buna **censoring** denir ve sıradan regresyonun bunu doğru işleyecek bir yolu yok.

> **Gerçek hayatta:** bir abonelik uygulaması "müşteriler ortalama 6 ay kalıyor" diyor. Hesap, ayrılmış müşterilerin süresinin ortalaması. Oysa en sadık müşteriler hâlâ abone ve hesaba girmemiş: gerçek medyan ömür bunun iki katı çıkıyor. Müşteri yaşam boyu değeri (CLV) yarı yarıya eksik hesaplanmış, pazarlama bütçesi de buna göre kısılmış.

## Censoring: iki yanlış ve bir doğru

8 müşterinin abonelik süresi (ay), `+` henüz ayrılmamış (censored):

**2, 3, 3+, 5, 6+, 8, 9+, 12+**

- **Censored'ları atmak:** yalnız 2, 3, 5, 8 kalır, ortalama **4,5 ay**. Uzun kalanları sistematik olarak attık: aşağı yanlı.
- **Censored süreyi olay süresi saymak:** ortalama **6 ay**. 12+ olan biri belki 30 ay kalacak: yine aşağı yanlı.
- **Doğrusu:** censored müşteri, censored olduğu ana kadar "risk altında" sayılır, sonra hesaptan çıkar. Kaplan-Meier bunu yapar.

## Temel kavramlar

| Kavram | Tanım | Okunuşu |
|---|---|---|
| Survival $S(t)$ | $P(T > t)$ | $t$ anında hâlâ olay yaşamamış olma olasılığı |
| Hazard $h(t)$ | Anlık olay hızı | "Buraya kadar gelenler arasında, şimdi olay yaşama hızı" |
| Kümülatif hazard $H(t)$ | $\int_0^t h(u)\,du$ | $S(t) = e^{-H(t)}$ |
| Medyan ömür | $S(t) = 0{,}5$ olan $t$ | Gözlemlerin yarısının olay yaşadığı an |

**Hazard sezgisi:** ayda %5 hazard, "o aya kadar abone kalmış olanların %5'i bu ay ayrılıyor" demek. Hazard sabitse ömür üstel dağılır ve medyan $\ln 2 / 0{,}05 = 13{,}9$ ay olur.

## Kaplan-Meier: elle

Her olay anında: **hayatta kalma olasılığı ×= (1 − olay / risk altındaki)**.

| Ay | Risk altında | Olay | Hesap | $S(t)$ |
|---|---|---|---|---|
| 2 | 8 | 1 | $1 \times 7/8$ | 0,875 |
| 3 | 7 | 1 | $0{,}875 \times 6/7$ | 0,750 |
| (3+ censored) | | | 6 kişi kaldı, biri çıktı | |
| 5 | 5 | 1 | $0{,}750 \times 4/5$ | 0,600 |
| (6+ censored) | | | | |
| 8 | 3 | 1 | $0{,}600 \times 2/3$ | **0,400** |
| (9+, 12+ censored) | | | | |

Medyan ömür, eğrinin 0,5'in altına ilk indiği an: **8 ay**. Censored'ları atınca bulduğumuz 4,5 aylık ortalamanın neredeyse iki katı. 3+'daki müşteri 3. ayda ayrılan biriyle aynı anda risk kümesinden çıktı, ama olay sayılmadı: bilgisi "3 aydan uzun" olarak kullanıldı.

<!-- sim -->

## İki grubu kıyaslamak: log-rank testi

Otomatik ödeme talimatı veren ve vermeyen müşterilerin eğrileri farklı mı? **Log-rank testi** her olay anında, grupların risk altındaki sayısına göre beklenen olay sayısını gerçekleşenle kıyaslar ve farkları toplar. $H_0$: iki grubun survival eğrisi aynı.

Simüle edilmiş 400 müşterilik bir abonelik verisinde (kod aşağıda):

| | Müşteri | Ayrılan | 12. ayda hâlâ abone | Medyan ömür |
|---|---|---|---|---|
| Otomatik ödeme yok | 187 | 117 | %55,5 | 13,6 ay |
| Otomatik ödeme var | 213 | 100 | %69,2 | 21,9 ay |

Log-rank χ² = 14,4, p = 0,00015: fark şansla açıklanamayacak kadar büyük.

## Cox modeli: değişkenlerle

Log-rank yalnız grupları kıyaslar. Birden fazla değişkenin etkisi için **Cox proportional hazards** modeli:

$$h(t \mid x) = h_0(t) \cdot e^{\beta_1 x_1 + \beta_2 x_2 + \dots}$$

- $h_0(t)$: temel hazard, şekli **hiç varsayılmaz** (Cox'un gücü bu).
- $e^{\beta}$: **hazard ratio** (HR). Değişken 1 birim artınca hazard bu sayıyla çarpılır.

Aynı veride: otomatik ödeme katsayısı −0,544, **HR = 0,58**: otomatik ödemeli müşterilerin herhangi bir anda ayrılma hızı %42 daha düşük. Standartlaştırılmış yaşta HR = 1,50: yaş 1 standart sapma arttıkça ayrılma hızı %50 artıyor.

**HR'ı yanlış okumamak:** HR = 0,58 "ömür 1/0,58 kat uzun" demek değildir. Hazard'ın oranıdır; ömre etkisi hazard'ın şekline bağlıdır. Üstel ömürde medyan $1/0{,}58 = 1{,}7$ kat uzar; yukarıdaki tabloda medyan 13,6'dan 21,9'a çıktı (1,6 kat).

**Proportional hazards varsayımı:** iki grubun hazard oranı zaman içinde sabit olmalı. Eğriler kesişiyorsa (örneğin bir grup başta çok, sonra az ayrılıyorsa) varsayım bozuktur. Kontrol: Schoenfeld artıkları ya da log(−log S) eğrilerinin paralelliği. Çözüm: zamana bağlı katsayılar ya da grupları tabakalandırmak (stratify).

**Değerlendirme:** **C-index** (concordance), rastgele seçilen iki gözlemden önce olay yaşayana modelin daha yüksek risk verme olasılığı. 0,5 rastgele, 1 mükemmel; AUC'nin survival versiyonu.

## Parametrik modeller

| Model | Hazard | Ne zaman |
|---|---|---|
| Exponential | Sabit | Arızanın "rastgele" geldiği sistemler |
| Weibull | Artan ya da azalan | Aşınma (artan), "bebek ölümü" etkisi (azalan: ilk aylar riskli) |
| Log-normal, log-logistic | Önce artan, sonra azalan | Tedaviden sonra iyileşme, borç ödeme |

Parametrik modeller gözlem süresinin ötesine tahmin (extrapolation) yapabilir; Kaplan-Meier ve Cox'un temel hazard'ı yapamaz. Bedeli: şekil yanlışsa tahmin de yanlış.

## Python

```python
import numpy as np, pandas as pd
import statsmodels.formula.api as smf
from statsmodels.duration.survfunc import SurvfuncRight, survdiff

# Elle örnek: 8 müşteri
t = np.array([2, 3, 3, 5, 6, 8, 9, 12]); e = np.array([1, 1, 0, 1, 0, 1, 0, 0])
km = SurvfuncRight(t, e)
pd.DataFrame({'ay': km.surv_times, 'S': km.surv_prob, 'risk': km.n_risk})   # 0.875, 0.75, 0.6, 0.4

# Simüle abonelik verisi
rng = np.random.default_rng(7); n = 400
oto = rng.integers(0, 2, n); yas = rng.normal(0, 1, n)
T = rng.exponential(1 / (0.05 * np.exp(-0.5 * oto + 0.3 * yas)))   # gerçek ayrılma zamanı
C = rng.uniform(6, 36, n)                                          # çalışmanın bittiği an
d = pd.DataFrame({'sure': np.minimum(T, C), 'ayrildi': (T <= C).astype(int),
                  'otomatik': oto, 'yas_z': yas})

survdiff(d.sure, d.ayrildi, d.otomatik)                            # log-rank: χ² 14.4, p 0.00015
cox = smf.phreg('sure ~ otomatik + yas_z', d, status=d.ayrildi.values).fit()
np.exp(cox.params)                                                 # HR: 0.58, 1.50
```

`lifelines` ve `scikit-survival` kütüphaneleri Kaplan-Meier grafikleri, Weibull/log-normal modeller, PH varsayım testleri ve C-index için hazır araçlar sunar.

## Sık yapılan hatalar

- **Censored gözlemleri atmak ya da olay saymak:** ömür sistematik olarak kısa çıkar.
- **"Ayrıldı mı?" diye sabit bir pencerede sınıflandırma kurmak:** pencereden önce gelen ama süresi dolmamış müşteriler bilgi kaybına uğrar; olabilir ama censoring'i aklında tut.
- **HR'ı ömür oranı sanmak:** hazard oranıdır.
- **Gelecekten bilgi sızdırmak:** "toplam destek çağrısı sayısı" gibi değişkenler uzun yaşayanlarda doğal olarak büyüktür (immortal time bias); değişkeni olayın başlangıcındaki değeriyle kullan.
- **PH varsayımını kontrol etmemek:** kesişen eğrilerde tek bir HR yanıltıcıdır.

## Kendini dene

<details><summary><b>1. 5 kişi: 1, 2+, 3, 4, 5+. Kaplan-Meier S(4) kaç?</b></summary>

1. ayda: $4/5 = 0{,}8$. 2+ çıkar, risk 3. 3. ayda: $0{,}8 \cdot 2/3 = 0{,}533$. 4. ayda risk 2: $0{,}533 \cdot 1/2 = $ **0,267**.
</details>

<details><summary><b>2. Hazard ayda %2 ve sabit. Medyan ömür kaç ay? 12 ay sonra hâlâ abone olanların oranı?</b></summary>

Medyan $\ln 2 / 0{,}02 \approx $ **34,7 ay**. $S(12) = e^{-0{,}02 \cdot 12} = e^{-0{,}24} \approx $ **0,79**.
</details>

<details><summary><b>3. Cox modelinde bir değişkenin katsayısı 0,7. HR kaç ve ne anlama gelir?</b></summary>

$e^{0{,}7} \approx $ **2,0**: değişken 1 birim artınca her anda olay hızı iki katına çıkıyor.
</details>

<details><summary><b>4. Censored müşterileri atıp kalanların ortalama süresini rapor ettin. Sonuç yukarı mı aşağı mı yanlı?</b></summary>

**Aşağı.** Censored olanlar en az gözlem süresi kadar yaşamış müşteriler; onları atmak uzun ömürlüleri sistematik olarak çıkarır.
</details>

<details><summary><b>5. İki grubun Kaplan-Meier eğrileri 6. ayda kesişiyor. Tek bir Cox HR'ı raporlamak doğru mu?</b></summary>

**Hayır.** Proportional hazards varsayımı bozuk: bir grup önce, öteki sonra daha riskli. Dönemleri ayrı modelle, zamana bağlı katsayı kullan ya da eğrileri ve belirli zamanlardaki survival oranlarını raporla.
</details>

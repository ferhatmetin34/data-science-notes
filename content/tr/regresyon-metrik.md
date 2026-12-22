## Bu konu neden var?

"Model ne kadar iyi?" sorusunun tek bir cevabı yok. Aynı tahminler bir metriğe göre mükemmel, başka bir metriğe göre berbat görünebilir. Her metrik hatanın farklı bir yüzünü ölçer: ortalama büyüklüğünü, büyük hataları, yüzdesel hatayı, yönünü. Doğru metriği seçmek, işte neyin pahalı olduğunu bilmektir.

> **Gerçek hayatta:** bir market zinciri ürün talebini tahmin ediyor. Model raporunda MAPE %35 görünüyor ve yönetim alarma geçiyor. Bakınca hataların çoğu günde 1-2 adet satan ürünlerden geliyor: 1 yerine 2 tahmin etmek %100 hata. Toplam hatayı toplam satışa bölen WAPE ise %9. Stok maliyeti açısından önemli olan çok satan ürünler ve onlarda model iyi.

## Formüller

$$MAE = \frac{1}{n}\sum|y_i-\hat{y}_i| \qquad RMSE = \sqrt{\frac{1}{n}\sum(y_i-\hat{y}_i)^2} \qquad RMSLE = \sqrt{\frac{1}{n}\sum\big(\ln(\hat{y}_i+1)-\ln(y_i+1)\big)^2}$$

- $y_i$: $i$'inci gerçek değer; $\hat y_i$: modelin tahmini; $n$: tahmin sayısı.
- $|y_i - \hat y_i|$: hatanın büyüklüğü; RMSLE'deki $+1$, sıfır değerlerde logaritmanın tanımlı kalması için eklenir.

| Metrik | Ne zaman |
|---|---|
| MAE | Outlier'a dayanıklı, yorumu kolay |
| RMSE | Büyük hatalar çok pahalıysa |
| RMSLE | Oransal hata önemliyse, hedef geniş aralıktaysa |

**RMSLE farkın kendisine değil, yüzdesine bakar.** İki tahmin düşünelim; ikisi de gerçek değerin %10 altında kalıyor:

| | Gerçek | Tahmin | Fark | Yüzde olarak fark | RMSE'nin gördüğü hata | RMSLE'nin gördüğü hata |
|---|---|---|---|---|---|---|
| Küçük mağaza | 100 | 90 | 10 | %10 | 10 | 0,104 |
| Büyük mağaza | 10.000 | 9.000 | 1.000 | %10 | 1.000 | 0,105 |

RMSE'ye göre büyük mağazanın hatası 100 kat daha büyüktür, çünkü aradaki fark 1.000'dir. RMSLE ise iki tahmini neredeyse aynı cezalandırır (0,104 ve 0,105), çünkü ikisi de gerçeği aynı oranda, %10 kaçırmıştır. Hesap: $\ln(100 + 1) - \ln(90 + 1) = 0{,}104$ ve $\ln(10.001) - \ln(9.001) = 0{,}105$. Bu yüzden hem az satan hem çok satan ürünlerin bulunduğu bir veride RMSLE, çok satan birkaç ürünün hatanın tamamını belirlemesini engeller.

**Eksik tahmini, aynı miktardaki fazla tahminden biraz daha çok cezalandırır:** gerçek 100 iken 90 demek (10 eksik) 0,104 ceza alır, 110 demek (10 fazla) 0,094. Bu yüzden eksik kalmanın daha pahalı olduğu işlerde uygundur. Örneğin bir eczanenin ilaç talebini az tahmin edip rafı boş bırakması, biraz fazla tahmin edip birkaç kutu fazla stok tutmasından daha kötüdür.

Yüzdesel metrikler:

$$MAPE = \frac{100}{n}\sum\frac{|y_i-\hat y_i|}{|y_i|} \qquad WAPE = 100 \cdot \frac{\sum|y_i-\hat y_i|}{\sum|y_i|}$$

## Aynı tahminler, dokuz sayı

5 mağazanın günlük satışı ve tahmini:

| Mağaza | Gerçek | Tahmin | Hata ($y - \hat y$) |
|---|---|---|---|
| A | 100 | 110 | −10 |
| B | 80 | 70 | 10 |
| C | 120 | 125 | −5 |
| D | 50 | 60 | −10 |
| E | 150 | 130 | 20 |

| Metrik | Hesap | Değer | Okunuşu |
|---|---|---|---|
| MAE | $(10+10+5+10+20)/5$ | **11** | Ortalama 11 adet yanılıyoruz |
| MSE | $(100+100+25+100+400)/5$ | 145 | Birimi "adet²", yorumu zor |
| RMSE | $\sqrt{145}$ | **12,04** | Büyük hatalara ağırlık veren ortalama |
| MedAE | hataların medyanı | 10 | Tipik mağazadaki hata |
| MAPE | $(10\% + 12{,}5\% + 4{,}2\% + 20\% + 13{,}3\%)/5$ | %12,0 | Ortalama yüzde hata |
| WAPE | $55 / 500$ | %11,0 | Toplam hatanın toplam satışa oranı |
| RMSLE | | 0,127 | Kabaca %12-13'lük oransal hata |
| R² | $1 - 725 / 5.800$ | 0,875 | Ortalamayı söylemekten %87,5 iyi |
| Ortalama sapma | $\sum(\hat y - y)/5$ | 0 | Hatalar dengeli, yön yok |

**RMSLE adım adım.** Her değere 1 eklenir, doğal logaritması alınır, sonra iki logaritmanın farkı RMSE gibi işlenir. 1 eklemek, sıfır satışlı günlerde $\ln 0$ tanımsız olmasın diyedir.

| Mağaza | $\ln(y+1)$ | $\ln(\hat y+1)$ | Fark | Farkın karesi |
|---|---|---|---|---|
| A | $\ln 101 = 4{,}615$ | $\ln 111 = 4{,}710$ | 0,094 | 0,0089 |
| B | $\ln 81 = 4{,}394$ | $\ln 71 = 4{,}263$ | −0,132 | 0,0174 |
| C | $\ln 121 = 4{,}796$ | $\ln 126 = 4{,}836$ | 0,040 | 0,0016 |
| D | $\ln 51 = 3{,}932$ | $\ln 61 = 4{,}111$ | 0,179 | 0,0321 |
| E | $\ln 151 = 5{,}017$ | $\ln 131 = 4{,}875$ | −0,142 | 0,0202 |

- Kareler toplamı: $0{,}0802$. Ortalaması: $0{,}0802 / 5 = 0{,}0160$.
- Karekökü: $\sqrt{0{,}0160} = $ **0,127**.

**Nasıl okunur?** İki logaritmanın farkı, oranın logaritmasıdır: $\ln(\hat y + 1) - \ln(y + 1) = \ln\frac{\hat y + 1}{y + 1}$. A mağazasında $111/101 = 1{,}099$, yani tahmin %9,9 fazla. RMSLE de bu oransal hataların karesel ortalamasıdır: $e^{0{,}127} = 1{,}135$, tahminler tipik olarak gerçeğin yaklaşık %13 üstünde ya da altında.

**Bir mağazada büyük hata:** E'nin tahmini 130 yerine 80 olsun (hata 70). MAE 11 → **21**, RMSE 12,0 → **32,3**, MedAE 10 → **10**, R² 0,875 → **0,10**. RMSE neredeyse üç katına çıkarken MedAE hiç kıpırdamıyor. Hangisinin "doğru" olduğu, o tek büyük hatanın senin için ne kadar pahalı olduğuna bağlı.

## MAE medyanı, RMSE ortalamayı arar

Herkese aynı sabit değeri söyleyen bir model düşün. Satışlar 1, 2, 3, 4, 100 ise:
- MAE'yi en küçük yapan sabit **medyan: 3**.
- RMSE'yi en küçük yapan sabit **ortalama: 22**.

Bu yüzden MSE ile eğitilen bir model koşullu **ortalamayı**, MAE ile eğitilen koşullu **medyanı** tahmin etmeye çalışır. Aykırı değerli veride ikisi çok farklı cevap verir. Eğitim kaybını değerlendirme metriğiyle uyumlu seç.

**RMSE / MAE oranı:** her zaman ≥ 1, en fazla $\sqrt{n}$. Hatalar normal dağılıyorsa yaklaşık **1,25** ($\sqrt{\pi/2}$). Oran çok yüksekse hata birkaç büyük kaçırmada toplanmış demektir: o gözlemlere tek tek bak ([Hata analizi](#hata-analizi)).

<!-- sim -->

## MAPE'nin tuzakları

- **Sıfıra yakın gerçek değerler:** gerçek 2, tahmin 12 ise yüzde hata %500. Yukarıdaki tabloda D'nin satışı 50 değil 2 olsa (tahmin 12), MAE aynı kalır ama MAPE %12'den **%108**'e fırlar; WAPE ise %12,2. Gerçek değer 0 ise MAPE tanımsız.
- **Asimetri:** gerçek 100, tahmin 150: %50 hata. Gerçek 50, tahmin 100: %100 hata. Eksik tahminin hatası en fazla %100 olabilir, fazla tahmininki sınırsız. MAPE'yi en küçük yapmaya çalışan model sistematik olarak **düşük** tahmin etmeye kayar.
- **Alternatifler:** WAPE (toplam bazında, iş tarafında en çok kullanılan), sMAPE (paydada gerçek ve tahminin ortalaması; 0-200 arası), zaman serisinde MASE (hatayı "dünkü değeri söyle" tahmininin hatasına böler).

## R² bir hata metriği değildir

R², hatayı hedefin kendi değişkenliğiyle kıyaslar ([Model seçimi](#model-secimi)). Değişkenliği büyük bir hedefte kötü bir model de yüksek R² alabilir; değişkenliği küçük bir hedefte iyi bir model düşük R² alabilir. Kararı R²'ye değil, işin birimindeki hataya (adet, TL, gün) göre ver; R²'yi farklı modelleri aynı veri üzerinde kıyaslamak için kullan.

## Yön önemliyse: bias ve asimetrik kayıplar

MAE ve RMSE hatanın **yönünü** görmez. Stok tahmininde eksik tahmin satış kaybı, fazla tahmin stok maliyeti demek; ikisinin fiyatı farklı.
- **Ortalama sapma (bias):** $\frac{1}{n}\sum(\hat y_i - y_i)$. Sıfırdan uzaksa model sistematik olarak yukarı ya da aşağı kayıyor.
- **Pinball (quantile) loss:** eksik tahmini $\tau$, fazla tahmini $1 - \tau$ ile çarpar. $\tau = 0{,}9$ ile eksik tahmin 9 kat pahalı; model 90. yüzdeliği tahmin etmeyi öğrenir. Yukarıdaki 5 mağazada pinball loss ($\tau = 0{,}9$) = **5,9**: B ve E'deki eksik tahminler cezanın çoğunu getiriyor ([Quantile regression](#quantile-conformal)).
- **Huber loss:** küçük hatalarda MSE, büyük hatalarda MAE gibi davranır; aykırı değerlere dayanıklı bir eğitim kaybı.

## Hangisini seçmeli?

| Durum | Metrik |
|---|---|
| Hata birimiyle konuşmak, aykırı değer var | MAE, MedAE |
| Büyük hatalar orantısız pahalı | RMSE |
| Farklı ölçekte seriler (ürünler, mağazalar) | WAPE, RMSLE, MASE |
| Sıfır veya sıfıra yakın değerler var | WAPE, MAE (MAPE değil) |
| Eksik ve fazla tahminin maliyeti farklı | Pinball loss, bias |
| Modelleri aynı veri üzerinde kıyaslamak | R², RMSE |

Pratikte tek metrik raporlama: bir ana metrik (işin maliyetine en yakın), yanına bias ve bir dayanıklı metrik (MedAE) koy.

## Python

```python
import numpy as np, pandas as pd
from sklearn.metrics import (mean_absolute_error, root_mean_squared_error,
    median_absolute_error, mean_absolute_percentage_error,
    root_mean_squared_log_error, r2_score, mean_pinball_loss)

y = np.array([100, 80, 120, 50, 150]); p = np.array([110, 70, 125, 60, 130])

pd.Series({
    'MAE':   mean_absolute_error(y, p),                 # 11.0
    'RMSE':  root_mean_squared_error(y, p),             # 12.04
    'MedAE': median_absolute_error(y, p),               # 10.0
    'MAPE':  mean_absolute_percentage_error(y, p),      # 0.12 (oran, % değil)
    'WAPE':  np.abs(y - p).sum() / np.abs(y).sum(),     # 0.11
    'RMSLE': root_mean_squared_log_error(y, p),         # 0.127
    'R2':    r2_score(y, p),                            # 0.875
    'bias':  (p - y).mean(),                            # 0.0
    'pinball_0.9': mean_pinball_loss(y, p, alpha=0.9),  # 5.9
}).round(3)
```

`root_mean_squared_error` scikit-learn 1.4 ile geldi; eski sürümlerde `mean_squared_error(y, p, squared=False)`. Cross-validation'da isimler negatif: `scoring='neg_root_mean_squared_error'`.

## Sık yapılan hatalar

- **Sıfır içeren hedefte MAPE raporlamak:** sonsuz ya da anlamsız büyük değerler çıkar.
- **MSE ile eğitip MAE ile değerlendirmek (ya da tersi):** model başka bir hedefi optimize ediyor; aykırı değerli veride fark büyür.
- **Farklı veri setlerindeki RMSE'leri kıyaslamak:** RMSE hedefin ölçeğine bağlı.
- **Yalnız ortalama metriğe bakmak:** segmentlere ayır; ortalama iyi, bir segment felaket olabilir.
- **Log dönüşümlü hedefte metriği log ölçeğinde raporlamak:** iş tarafı TL ister; tahmini geri dönüştürüp öyle ölç.

## Kendini dene

<details><summary><b>1. Hatalar (2, −2, 2, −2, 12). MAE ve RMSE kaç? Oran ne söylüyor?</b></summary>

MAE = $(2+2+2+2+12)/5 =$ **4**. RMSE = $\sqrt{(4+4+4+4+144)/5} = \sqrt{32} \approx$ **5,66**. Oran 1,41: normal hatalardaki 1,25'in üstünde; hatanın büyük kısmı tek bir gözlemden geliyor.
</details>

<details><summary><b>2. Satışlar (10, 10, 10, 10, 60). Herkese tek bir sayı söyleyeceksin. MAE için ve RMSE için en iyi sayı ne?</b></summary>

MAE için **medyan: 10**. RMSE için **ortalama: 20**.
</details>

<details><summary><b>3. Gerçek 200 iken tahmin 100 ve gerçek 100 iken tahmin 200. Hangisinin MAPE'si daha büyük?</b></summary>

İlki: $100/200 =$ %50. İkincisi: $100/100 =$ **%100**. Aynı 100 birimlik hata, fazla tahminde iki kat ceza alıyor.
</details>

<details><summary><b>4. Bir ürün grubunda birçok ürün günde 0-1 adet satıyor. Hangi yüzdesel metriği raporlarsın?</b></summary>

**WAPE.** Toplam hatayı toplam satışa böler, sıfır satışlı günlerde tanımsız olmaz ve az satan ürünler sonucu domine etmez.
</details>

<details><summary><b>5. Model eksik tahmin ettiğinde satış kaçıyor ve bu, fazla tahminin 4 katı pahalı. Hangi kayıpla eğitirsin?</b></summary>

**Pinball loss** ile, $\tau = 4/(4+1) = 0{,}8$. Model 80. yüzdeliği tahmin etmeyi öğrenir: ortalamanın biraz üstünde, eksik kalma riski düşük.
</details>

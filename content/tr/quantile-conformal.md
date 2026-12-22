## Bu konu neden var?

"Yarın 120 adet satılır" bir tahmindir; "yarın %90 ihtimalle 95 ile 150 arasında satılır" ise karar verilebilecek bir tahmindir. Stok, kapasite, risk ve bütçe kararları çoğu zaman ortalamaya değil **aralığa** ve **uçlara** bakar. Bu sayfa iki yol anlatıyor:
- **Quantile regression:** ortalama yerine doğrudan bir yüzdeliği (%10, %90) tahmin eder.
- **Conformal prediction:** herhangi bir modelin etrafına, dağılım varsayımı yapmadan, kapsama garantili bir aralık çizer.

> **Gerçek hayatta:** bir hastane acil servisi saatlik hasta sayısını tahmin ediyor. Ortalama tahmine göre personel planlamak, yoğun saatlerin yarısında yetersiz kalmak demek. %90 yüzdeliğine göre planlayınca 10 saatin yalnızca 1'inde kapasite aşılıyor. Hangi yüzdeliğin seçileceği, eksik personelin maliyetinin fazla personelinkine oranından gelir.

## Quantile regression: pinball loss

OLS kareli hatayı en küçük yapar ve koşullu **ortalamayı** bulur. Quantile regression **pinball loss**'u en küçük yapar ve koşullu $\tau$-**yüzdeliğini** bulur:

$$\rho_\tau(y - \hat y) = \begin{cases} \tau \cdot (y - \hat y) & y \ge \hat y \text{ (eksik tahmin)} \\ (1 - \tau)(\hat y - y) & y < \hat y \text{ (fazla tahmin)} \end{cases}$$

- $y$: gerçek değer; $\hat y$: tahmin; $\tau$: hedeflenen yüzdelik (ör. 0,8 = %80'lik yüzdelik).
- $\rho_\tau$: pinball loss, tahminin eksik ya da fazla kalmasına farklı ceza veren loss.

$\tau = 0{,}8$ ise eksik tahmin 0,8, fazla tahmin 0,2 ile cezalanır: eksik kalmak 4 kat pahalı. Model bu yüzden yukarı kayar.

**Elle örnek:** değerler 10, 12, 15, 20, 40. Herkese tek bir sabit $c$ söyleyeceğiz, $\tau = 0{,}8$:

| $c$ | Hesap | Ortalama pinball |
|---|---|---|
| 15 | eksik: $0{,}8 \cdot (5 + 25) = 24$; fazla: $0{,}2 \cdot (5 + 3) = 1{,}6$ | $25{,}6 / 5 = 5{,}12$ |
| 20 | eksik: $0{,}8 \cdot 20 = 16$; fazla: $0{,}2 \cdot (10 + 8 + 5) = 4{,}6$ | $20{,}6 / 5 = $ **4,12** |
| 40 | eksik: 0; fazla: $0{,}2 \cdot (30 + 28 + 25 + 20) = 20{,}6$ | **4,12** |

En küçük kayıp 20 ile 40 arasındaki her değerde aynı (4,12): değerlerin %80'i (5'in 4'ü) bu sayıların altında kalıyor. Yani pinball loss'u en küçük yapan sabit, verinin **%80 yüzdeliği**. Az veride yüzdelik tek bir sayı değil bir aralık olabilir.

**Gerçek veri: Engel verisi** (1857, Belçikalı 235 hane, gelir ve gıda harcaması):

| | Kesişim | Gelirin eğimi |
|---|---|---|
| %10 yüzdelik | 110,1 | 0,40 |
| Medyan (%50) | 81,5 | 0,56 |
| %90 yüzdelik | 67,4 | 0,69 |
| OLS (ortalama) | 147,5 | 0,49 |

Eğimler farklı: gelir arttıkça gıda harcamasının **yayılımı** da artıyor. Geliri 500 olan bir hane için %10-%90 aralığı [311; 411] (genişlik 100), geliri 2.000 olan için [914; 1.440] (genişlik 526). Tek bir OLS doğrusu ve sabit genişlikte bir bant bunu göremez.

**Dikkat:**
- Ayrı ayrı kurulan yüzdelik doğruları bazı $x$'lerde **kesişebilir** (%90 tahmini %10'un altına düşer). Az veride ve uçlarda olur; sıralayarak ya da birlikte kestirerek düzeltilir.
- Quantile regression ağaçlarla da yapılır: gradient boosting'de `loss='quantile'`.

## Conformal prediction: garantili aralık

Elinde herhangi bir model var (lineer, boosting, sinir ağı). Ona dokunmadan, yeni gözlemlerin en az %90'ını içeren bir aralık istiyorsun. **Split conformal**:

1. Veriyi ikiye böl: **eğitim** ve **kalibrasyon**.
2. Modeli eğitimde kur.
3. Kalibrasyon setinde her gözlemin **uyumsuzluk skorunu** hesapla: $s_i = |y_i - \hat y_i|$.
4. $n$ kalibrasyon skorunun $\lceil (n+1)(1-\alpha) \rceil$. en küçüğünü al: $\hat q$.
5. Yeni bir $x$ için aralık: $[\hat y(x) - \hat q,\ \hat y(x) + \hat q]$.

**Elle örnek:** 9 kalibrasyon gözleminin mutlak artıkları 1, 2, 2, 3, 4, 5, 6, 8, 12. %80 kapsama ($\alpha = 0{,}2$) istiyoruz: $\lceil 10 \cdot 0{,}8 \rceil = 8$, sıralı listenin 8. elemanı **$\hat q = 8$**. Model yeni bir gözlem için 50 tahmin ediyorsa aralık **[42; 58]**.

**Garanti:** kalibrasyon ve yeni veri aynı süreçten geliyorsa (exchangeable), dağılım ne olursa olsun

$$1 - \alpha \le P(y_{\text{yeni}} \in \text{aralık}) \le 1 - \alpha + \frac{1}{n + 1}$$

- $\alpha$: kabul edilen hata payı ($\alpha = 0{,}1$ ise hedef %90 kapsama); $n$: kalibrasyon setindeki örnek sayısı.
- $P(y_{\text{yeni}} \in \text{aralık})$: yeni bir gerçek değerin verilen aralığın içine düşme olasılığı.

Normallik yok, model doğruluğu varsayımı yok. Kötü bir model yine %90 kapsar, sadece aralığı geniş olur.

**Neden $n+1$?** Yeni gözlem, $n$ kalibrasyon gözlemiyle birlikte $n + 1$ değerden biri. Skoru bu $n+1$ değer arasında herhangi bir sırada olmaya eşit derecede yatkın; $\lceil (n+1)(1-\alpha) \rceil$. sıranın altına düşme olasılığı en az $1 - \alpha$.

## Garantinin sınırı ve CQR

Conformal'in garantisi **marginal**: bütün $x$'ler üzerinden ortalamada %90. Yayılım $x$ ile değişiyorsa, sabit genişlikteki aralık sakin bölgede gereğinden geniş (%99 kapsama), oynak bölgede yetersiz (%82) olabilir; ortalama yine %90.

**Conformalized Quantile Regression (CQR)** bunu düzeltir: önce %5 ve %95 yüzdeliklerini quantile regression ile tahmin et (uyarlanan genişlik), sonra skoru

$$s_i = \max\big(\hat q_{lo}(x_i) - y_i,\ y_i - \hat q_{hi}(x_i)\big)$$

- $\hat q_{lo}(x_i)$, $\hat q_{hi}(x_i)$: quantile regression'ın $x_i$ için verdiği alt ve üst sınır; $y_i$: gerçek değer.
- $s_i$: gerçek değerin aralığın dışına ne kadar taştığı. Pozitifse dışarıda, negatifse içeride.

olarak tanımla ve aynı conformal adımla düzelt. Örnek: $\hat q_{lo} = 40$, $\hat q_{hi} = 60$ iken $y = 65$ ise skor $\max(-25, 5) = 5$ (aralık 5 kısa); $y = 50$ ise $\max(-10, -10) = -10$ (rahatça içeride). Sonuç: genişlik yerel yayılıma uyar, kapsama garantisi korunur.

<!-- sim -->

## Zaman serisi ve sınıflandırma

- **Zaman serisi:** gözlemler exchangeable değil; dünün hatası bugünkünü etkiler ve dağılım kayar. Kalibrasyon setini en yeni dönemden seç, düzenli güncelle ya da **adaptive conformal** gibi kayan yöntemler kullan ([Time series backtesting](#ts-backtest)).
- **Sınıflandırma:** conformal tek bir etiket yerine bir **etiket kümesi** verir ("kedi veya köpek"). Model eminse küme tek elemanlı, emin değilse büyük. Skor genelde $1 - \hat p(\text{doğru sınıf})$.

## Python

```python
import numpy as np, statsmodels.api as sm, statsmodels.formula.api as smf

# Quantile regression: Engel verisi
d = sm.datasets.engel.load_pandas().data
for q in [0.1, 0.5, 0.9]:
    print(q, smf.quantreg('foodexp ~ income', d).fit(q=q).params.round(3).to_dict())

# Boosting ile quantile
from sklearn.ensemble import HistGradientBoostingRegressor
lo = HistGradientBoostingRegressor(loss='quantile', quantile=0.05)
hi = HistGradientBoostingRegressor(loss='quantile', quantile=0.95)

# Split conformal: her modelle çalışır
def split_conformal(model, X_tr, y_tr, X_cal, y_cal, X_new, alpha=0.1):
    model.fit(X_tr, y_tr)
    s = np.abs(y_cal - model.predict(X_cal))                # uyumsuzluk skorları
    k = int(np.ceil((len(s) + 1) * (1 - alpha)))
    q = np.sort(s)[min(k, len(s)) - 1]
    p = model.predict(X_new)
    return p - q, p + q

# Elle örnek: 9 skor, alpha = 0.2
s = np.array([1, 2, 2, 3, 4, 5, 6, 8, 12])
np.sort(s)[int(np.ceil(10 * 0.8)) - 1]                      # 8
```

Hazır kütüphaneler: `mapie` (scikit-learn uyumlu conformal), `crepes`.

## Sık yapılan hatalar

- **Kalibrasyonu eğitim verisinde yapmak:** eğitim artıkları fazla küçüktür, aralık dar kalır, garanti kaybolur.
- **Marginal garantiyi her $x$ için sanmak:** alt gruplarda kapsamayı ayrıca kontrol et; gerekiyorsa CQR ya da grup bazında kalibrasyon.
- **Zaman serisinde rastgele kalibrasyon seti:** exchangeability bozuk; en yeni dönemi kullan.
- **Ayrı yüzdelik modellerinin kesişmesini görmemek:** %95 tahmini %5'in altına düşebilir.
- **Güven aralığı ile tahmin aralığını karıştırmak:** ortalamanın belirsizliği değil, tek bir yeni gözlemin aralığı ([OLS çıktısı](#regresyon-varsayimlari)).

## Kendini dene

<details><summary><b>1. τ = 0,9 ile bir gözlemde gerçek 100, tahmin 80. Pinball loss kaç? Tahmin 120 olsaydı?</b></summary>

Eksik tahmin: $0{,}9 \cdot 20 = $ **18**. Fazla tahmin: $0{,}1 \cdot 20 = $ **2**. Eksik kalmak 9 kat pahalı.
</details>

<details><summary><b>2. 19 kalibrasyon skoru var, %90 kapsama isteniyor. Kaçıncı en küçük skor $\hat q$ olur?</b></summary>

$\lceil 20 \cdot 0{,}9 \rceil = $ **18.** en küçük skor.
</details>

<details><summary><b>3. 99 kalibrasyon gözlemiyle %95 conformal aralık kuruldu. Gerçek kapsama hangi aralıkta olur?</b></summary>

$0{,}95 \le P \le 0{,}95 + 1/100 = $ **%95 ile %96 arası**.
</details>

<details><summary><b>4. Conformal aralıkta toplam kapsama %90 ama büyük müşterilerde %75. Neden ve ne yaparsın?</b></summary>

Garanti **marginal**: ortalamada %90. Büyük müşterilerde hata yayılımı daha büyük, sabit genişlik yetmiyor. **CQR** kullan ya da müşteri büyüklüğüne göre grup bazında kalibre et.
</details>

<details><summary><b>5. Eksik stok, fazla stoktan 3 kat pahalı. Hangi yüzdeliği tahmin edersin?</b></summary>

$\tau = 3/(3+1) = $ **0,75**: 75. yüzdelik.
</details>

## Bu konu neden var?

Bir kart harcama tablosunda günlük harcamaların çoğu 100-200 TL arasında, ama bir satırda 95.000 TL var. Bu ne?

- **Bir hata** olabilir: kuruşla TL karışmış, bir sıfır fazla yazılmış, test verisi canlıya karışmış.
- **Nadir ama gerçek** bir olay olabilir: müşteri o gün araba peşinatı ödemiş.
- **Tam aradığın şey** olabilir: çalıntı bir kartla yapılmış bir fraud işlemi.

Üç durumda yapılacak iş tamamen farklı: hatayı düzeltirsin ya da silersin, nadir olayı korursun ama modelin ona aşırı tepki vermesini engellersin, fraud'u ise ayrıca incelersin. Bu sayfa, aykırı değerleri **bulmak** için kullanılan kuralları ve bulduktan sonra **ne yapacağına** karar vermeyi anlatıyor.

Neden önemli? Ortalama, standart sapma, korelasyon, lineer regression ve MSE loss **aykırı değerlere çok duyarlıdır**: tek bir nokta bir regression doğrusunun eğimini tamamen değiştirebilir (aşağıda sayılarla göreceğiz).

> **Gerçek hayatta:** NASA'nın Nimbus 7 uydusu 1978'den itibaren Antarktika üzerindeki ozon ölçümlerini topladı, ama işleme yazılımı çok düşük değerleri "hatalı ölçüm" diye otomatik olarak işaretliyordu. Ozon deliği, 1985'te İngiliz Antarktika Araştırması'nın yer ölçümleriyle duyuruldu; uydu verisi yeniden işlendiğinde düşük değerlerin yıllardır orada olduğu görüldü. Aykırı değeri otomatik atmak, en önemli bulguyu atmak olabilir.

## Tek değişkenli kurallar

Aynı veri üzerinde üç kuralı karşılaştıralım. Bir müşterinin 11 günlük harcaması (TL):

$$120,\ 135,\ 140,\ 150,\ 155,\ 160,\ 170,\ 180,\ 190,\ 210,\ 950$$

### z-score

$$z = \frac{x - \bar x}{s}$$

- $x$: incelenen değer (ör. 950 TL); $\bar x$: bütün değerlerin ortalaması; $s$: standart sapma.
- $z$: değerin ortalamadan kaç standart sapma uzakta olduğu. $z = 2$ ise değer, ortalamanın 2 standart sapma üstündedir.

Kural: $|z| > 3$ ise aykırı (normal dağılımda verinin %99,7'si ±3 standart sapma içindedir).

- Ortalama $\bar x = 232{,}7$, standart sapma $s = 239{,}3$.
- 950 için $z = (950 - 232{,}7)/239{,}3 = $ **3,00**. Kıl payı, $|z| > 3$ kuralına göre **aykırı değil**.

Neden? Çünkü 950 **kendisi** ortalamayı 161'den 232,7'ye, standart sapmayı 28'den 239'a çıkardı. Aykırı değer kendi ölçüsünü bozuyor ve kendini gizliyor. Buna **masking** denir. Hatta $n$ gözlemde mümkün olan en büyük $|z|$ değeri $(n-1)/\sqrt n$'dir: $n = 11$ için 3,02. Küçük örneklerde $|z| > 3$ neredeyse hiç tetiklenemez.

### IQR kuralı (Tukey'nin fence'leri)

$$\text{alt sınır} = Q_1 - 1{,}5 \cdot IQR, \qquad \text{üst sınır} = Q_3 + 1{,}5 \cdot IQR, \qquad IQR = Q_3 - Q_1$$

- $Q_1 = 145$, $Q_3 = 185$, $IQR = 40$.
- Sınırlar: $145 - 60 = $ **85** ve $185 + 60 = $ **245**.
- 950 > 245: **aykırı**. Diğer bütün değerler sınırların içinde.

Çeyreklikler aykırı değerden pek etkilenmez: 950 yerine 9.500 olsaydı $Q_3$ yine 185 olurdu. Boxplot'taki "bıyıklar" ve noktalar bu kuraldır (bkz. [Çarpıklık ve boxplot](#carpiklik)). Çok çarpık verilerde (gelir, işlem tutarı) sağ kuyruğun normal değerlerini de işaretler; o zaman önce log alınır.

### Robust z-score (median ve MAD)

Ortalamanın yerine **median**, standart sapmanın yerine **MAD** (median absolute deviation) koy:

$$\text{MAD} = \text{median}\big(|x_i - \text{median}(x)|\big), \qquad z_{\text{robust}} = \frac{x - \text{median}(x)}{1{,}4826 \cdot \text{MAD}}$$

- $x_i$: tek tek değerler; $\text{median}(x)$: değerler sıralanınca ortadaki değer.
- $\text{MAD}$: her değerin median'dan uzaklığı alınır, bu uzaklıkların median'ı hesaplanır. Tipik bir değerin merkezden ne kadar saptığını söyler.
- $z_{\text{robust}}$: z-score'un aykırı değerlerden etkilenmeyen versiyonu.

1,4826 çarpanı, normal dağılımda MAD'i standart sapmayla aynı ölçeğe getirir. Kural genelde $|z_{\text{robust}}| > 3{,}5$.

- Median = **160**.
- Mutlak sapmalar: 40, 25, 20, 10, 5, 0, 10, 20, 30, 50, 790. Bunların median'ı **MAD = 20**.
- Ölçek: $1{,}4826 \times 20 = 29{,}7$.
- 950 için $z_{\text{robust}} = (950 - 160)/29{,}7 = $ **26,6**. Çok net bir aykırı.

| Kural | 950'nin skoru | Sonuç |
|---|---|---|
| z-score | 3,00 | Yakalanmadı (masking) |
| IQR | 245 sınırının çok üstünde | Yakalandı |
| Robust z (MAD) | 26,6 | Yakalandı, çok net |

**Ders:** aykırı değer ararken, aykırı değerlerden etkilenen istatistikleri (ortalama, standart sapma) kullanma. Median, çeyreklikler ve MAD **robust** istatistiklerdir: verinin yarısına kadarı bozuk olsa bile anlamlı kalırlar (median'ın **breakdown point**'i %50'dir; ortalamanınki 0'dır: tek bir nokta onu istediğin yere taşır).

## Çok değişkenli aykırılık: Mahalanobis mesafesi

Bazı aykırılıklar tek değişkene bakınca görünmez. Gelir ve kart harcaması güçlü ilişkili olsun ($r = 0{,}8$). İki müşteri, standartlaştırılmış değerlerle:

- **Müşteri A:** gelir $z = 2$, harcama $z = 2$. Çok kazanıyor, çok harcıyor.
- **Müşteri B:** gelir $z = 2$, harcama $z = -2$. Çok kazanıyor ama neredeyse hiç harcamıyor.

İkisi de iki eksende ±2 içinde; tek değişkenli hiçbir kural ikisini de yakalamaz. Euclidean mesafeleri merkezden aynı: $\sqrt{4 + 4} = 2{,}83$. Ama B, verinin ilişkisine **uymuyor**.

**Mahalanobis mesafesi** bu ilişkiyi hesaba katar. İki değişken ve korelasyon $r$ için:

$$D^2 = \frac{z_1^2 - 2r\,z_1 z_2 + z_2^2}{1 - r^2}$$

- A: $D^2 = (4 - 2 \cdot 0{,}8 \cdot 4 + 4)/(1 - 0{,}64) = 1{,}6/0{,}36 = 4{,}44$ → $D = $ **2,11**
- B: $D^2 = (4 + 6{,}4 + 4)/0{,}36 = 14{,}4/0{,}36 = 40$ → $D = $ **6,32**

A, ilişkinin yönünde uzanıyor ve normal. B, ilişkiye dik yönde; Mahalanobis'e göre çok aykırı. Genel formül $D^2 = (x - \mu)^\top \Sigma^{-1} (x - \mu)$; $p$ değişkenli normal veride $D^2$ yaklaşık $\chi^2_p$ dağılır, eşik genelde $\chi^2_{p,\,0{,}975}$ (iki değişken için $D^2 > 7{,}38$, yani $D > 2{,}72$).

**Aynı tuzak burada da var:** $\mu$ ve $\Sigma$ ortalama ve kovaryanstan hesaplanırsa, aykırı değerler onları bozar ve kendilerini gizler. Çözüm **robust kovaryans**: Minimum Covariance Determinant (MCD), verinin en "sıkı" %h'lik alt kümesinden merkez ve kovaryans tahmin eder (sklearn: `MinCovDet`, `EllipticEnvelope`).

## Simülasyon

Kuralları değiştirip hangi noktaların kırmızı olduğuna bak. Veri giriş hatası sayısını artırınca z-score ve klasik Mahalanobis'in masking yüzünden hataları kaçırmaya başladığını gör; robust kurallar yerinde kalıyor. Mor halkalı müşteriyi sadece Mahalanobis türü kurallar yakalayabiliyor.

<!-- sim -->

## Bulduktan sonra: hata mı, nadir olay mı, aradığın şey mi?

Bir kural sadece "bu nokta olağandışı" der. Ne yapacağına karar vermek için şu soruları sor:

| Soru | Cevap evetse | Ne yap |
|---|---|---|
| Fiziksel olarak imkânsız mı? (yaş 210, negatif tutar, gelecekteki tarih) | **Hata** | Düzelt (kaynak sistemden) ya da NaN yap ve [eksik veri](#eksik-veri) gibi işle |
| Bir birim ya da format hatası mı? (kuruş/TL, ×100, virgül/nokta) | **Hata** | Düzelt; kaynağa bildir ki tekrarlanmasın |
| Gerçek ama nadir bir olay mı? (araba peşinatı, maaş ikramiyesi) | **Nadir olay** | Tut. Modelin ona aşırı tepki vermesini engelle: winsorize, log, robust loss |
| Modelin tahmin etmek istediği şey mi? (fraud, arıza) | **Aradığın şey** | Asla atma. Ayrı bir hedef olarak modelle: [Anomaly detection](#anomali-istatistik) |
| Farklı bir popülasyondan mı? (kurumsal müşteri bireysel tabloda) | **Başka bir grup** | Ayrı segment ya da ayrı model |

### Seçenekler ve sayılarla etkileri

Aynı 11 günlük harcama, 950 ile:

- **Hiçbir şey yapma:** ortalama **232,7**.
- **Sil:** ortalama **161**. Ama 950 gerçekse bilgi kaybettin, ve canlıda yine 950'ler gelecek.
- **Winsorize (capping):** sınırın üstünü sınıra çek. IQR üst sınırı 245'e çekersen: ortalama **168,6**. Nokta veride kalır ama gücü sınırlanır. Sınırlar (245 ya da %1-%99 yüzdelikleri) **train'den** öğrenilir ve canlıda aynen uygulanır.
- **Log dönüşümü:** $\log_{10}$ ile değerler 2,08...2,32 arasına iner, 950 ise **2,98** olur. Sağa çarpık veride uç değeri "yakınlaştırır", sıralamayı korur. Bkz. [Ölçekleme ve dönüşümler](#olcekleme).
- **Robust istatistik / model kullan:** ortalama yerine median (**160**), MSE yerine MAE ya da Huber loss, OLS yerine robust regression (y'deki aykırılara karşı Huber; x'teki yüksek leverage noktalarına karşı RANSAC ya da Theil-Sen).
- **Bayrak ekle:** `buyuk_islem = 1` gibi bir feature; model bu bilgiyi kullanabilir.

### Tek bir nokta bir regression'ı nasıl bozar

Beş nokta: (1, 2), (2, 4), (3, 5), (4, 8), (5, 10). OLS doğrusu: $\hat y = -0{,}2 + 2{,}0\,x$. Eğim **2,0**.

Altıncı nokta ekle: (10, 4). Yeni doğru: $\hat y = 4{,}7 + 0{,}19\,x$. Eğim **0,19**. Tek nokta, eğimi 10 kattan fazla küçülttü.

Neden bu kadar güçlü? Bu nokta x ekseninde diğerlerinden çok uzakta: **yüksek leverage**. Kare hata (OLS) uzaktaki noktaları çok sert cezalandırır; doğru, o noktaya yaklaşmak için dönmek zorunda kalır. Bu noktaları bulmak için regression'dan sonra **Cook's distance** ve leverage'a bakılır (bkz. [Regression varsayımları](#regresyon-varsayimlari)).

**Model türüne göre hassasiyet:**

| Model | Feature'larda aykırı değer | Hedefte aykırı değer |
|---|---|---|
| Lineer / lojistik regression | Çok hassas (leverage) | Çok hassas (MSE) |
| kNN, K-Means, SVM | Hassas (mesafe), ölçekleme de bozulur | Hassas |
| Ağaç modelleri (RF, GBM) | Neredeyse hiç: split sadece sıralamaya bakar | Hassas, eğer loss MSE ise; MAE / Huber kullan |
| Sinir ağları | Hassas (ölçekleme ve gradient'ler) | Hassas |

## Problemler ve çözümleri

| Problem | Belirti | Çözüm |
|---|---|---|
| Masking | Çok sayıda aykırı varken z-score hiçbirini yakalamıyor | Median / MAD / IQR; robust kovaryans |
| Swamping | Aykırılar ortalamayı kaydırınca normal noktalar aykırı görünüyor | Robust kurallar |
| Çarpık veride çok fazla aykırı | IQR, sağ kuyruğun %10'unu işaretliyor | Önce log al, sonra kural uygula |
| Aykırı değerleri test setinde de silmek | CV skoru canlıdan çok iyi | Silme/winsorize sınırları sadece train'den; canlıda gelen aykırı değerleri silemezsin, model onlarla da çalışmalı |
| Gerçek sinyali atmak | Fraud ya da arıza vakaları kayboldu | Hedef değişkenle ilişkisine bak; aykırı satırların hedef oranını ayrıca hesapla |
| Çok boyutlu veri | 50 feature'da Mahalanobis kararsız | Robust kovaryans, PCA sonrası mesafe, Isolation Forest (bkz. Anomaly detection) |

## ML'de nerede karşına çıkar

- **Veri temizleme:** sensör arızaları, birim hataları, test kayıtları, duplicate'ler.
- **Feature engineering:** gelir, tutar, süre gibi sağa çarpık feature'lar için log ve winsorize standarttır.
- **Regression hedefleri:** fiyat ve tutar tahmininde birkaç aşırı değer MSE'yi domine eder; log hedef ya da Huber loss.
- **Fraud ve anomaly detection:** aykırı değer burada sorun değil, hedeftir.
- **Model izleme:** canlıdaki feature değerlerinin train sınırları dışına çıkma oranı, bir veri hatasının ilk işaretidir.

## Python

```python
import numpy as np
import pandas as pd
from scipy import stats
from sklearn.covariance import MinCovDet, EmpiricalCovariance
from sklearn.linear_model import LinearRegression, RANSACRegressor, TheilSenRegressor

x = pd.Series([120, 135, 140, 150, 155, 160, 170, 180, 190, 210, 950])

# z-score
z = (x - x.mean()) / x.std()
x[z.abs() > 3]                                  # boş: masking

# IQR
q1, q3 = x.quantile([0.25, 0.75]); iqr = q3 - q1
lo, hi = q1 - 1.5 * iqr, q3 + 1.5 * iqr          # 85, 245
x[(x < lo) | (x > hi)]                          # 950

# Robust z (MAD)
med = x.median(); mad = (x - med).abs().median()
rz = (x - med) / (1.4826 * mad)                 # scipy: stats.median_abs_deviation(x, scale="normal")
x[rz.abs() > 3.5]                               # 950, rz ~ 26.6

# Winsorize: sınırları train'den öğren, test/canlıya aynen uygula
lo_tr, hi_tr = X_train["tutar"].quantile([0.01, 0.99])
X_train["tutar_w"] = X_train["tutar"].clip(lo_tr, hi_tr)
X_test["tutar_w"] = X_test["tutar"].clip(lo_tr, hi_tr)

# Mahalanobis: klasik ve robust (MCD)
X2 = df[["gelir", "harcama"]].to_numpy()
d2_classic = EmpiricalCovariance().fit(X2).mahalanobis(X2)
d2_robust = MinCovDet(random_state=0).fit(X2).mahalanobis(X2)
thr = stats.chi2.ppf(0.975, df=2)               # 7.38
df["aykiri_mv"] = d2_robust > thr

# Tek noktanın regression'a etkisi ve robust regression
X = np.array([[1], [2], [3], [4], [5], [10]]); y = np.array([2, 4, 5, 8, 10, 4])
LinearRegression().fit(X, y).coef_              # ~0.19
TheilSenRegressor(random_state=0).fit(X, y).coef_          # ~2.0
RANSACRegressor(random_state=0).fit(X, y).estimator_.coef_  # 2.0: aykırı nokta dışarıda bırakıldı
# HuberRegressor y'deki aykırılara karşı robust'tır, x'teki yüksek leverage'a karşı değil (burada ~0.16)
```

## Sık yapılan hatalar

- **z-score'u küçük örneklerde ya da çok aykırılı veride kullanmak:** masking.
- **Aykırı değerleri otomatik silmek:** fraud, arıza ya da gerçek bir olay olabilir; önce bak.
- **Silme ya da winsorize sınırlarını bütün veriden hesaplamak:** leakage. Sınırlar train'den.
- **Canlıda gelecek aykırı değerleri unutmak:** train'de sildiğin uç değerler canlıda yine gelir; model onlar için ne yapacak?
- **Sadece tek değişkenli bakmak:** ilişkiyi bozan aykırı değerler (gelir yüksek, harcama sıfır) gözden kaçar.
- **Çarpık veride IQR'ı doğrudan uygulamak:** sağ kuyruğun tamamı aykırı görünür. Önce log.

## Kendini test et

<details><summary><b>1. Değerler: 10, 12, 12, 13, 14, 15, 16, 60. IQR kuralıyla sınırları bul (Q1 = 12, Q3 = 15,25 kabul et). Hangi değerler aykırı?</b></summary>

$IQR = 15{,}25 - 12 = 3{,}25$. Alt sınır $12 - 1{,}5 \times 3{,}25 = 7{,}1$, üst sınır $15{,}25 + 4{,}875 = 20{,}1$. Sadece **60** aykırı.
</details>

<details><summary><b>2. Aynı veride median 13,5. Mutlak sapmalar: 3,5, 1,5, 1,5, 0,5, 0,5, 1,5, 2,5, 46,5. MAD ve 60'ın robust z-score'u nedir?</b></summary>

Sıralı sapmalar: 0,5, 0,5, 1,5, 1,5, 1,5, 2,5, 3,5, 46,5. Median (4. ve 5. değerin ortalaması): **MAD = 1,5**. Ölçek $1{,}4826 \times 1{,}5 = 2{,}22$. Robust z $= (60 - 13{,}5)/2{,}22 = $ **20,9**. Çok net bir aykırı.
</details>

<details><summary><b>3. Gelir ve harcama arasında $r = 0{,}9$. Bir müşteri: gelir $z = 1{,}5$, harcama $z = -1{,}5$. Mahalanobis mesafesi nedir? İki değişkenli eşik $D > 2{,}72$ ise aykırı mı?</b></summary>

$D^2 = (2{,}25 - 2 \times 0{,}9 \times (1{,}5)(-1{,}5) + 2{,}25)/(1 - 0{,}81) = (2{,}25 + 4{,}05 + 2{,}25)/0{,}19 = 8{,}55/0{,}19 = 45$. $D = $ **6,7** > 2,72: **aykırı**. Tek tek bakınca iki değer de ±1,5 içinde, ama ilişki çok güçlü olduğu için zıt yöndeki sapma çok olağandışı.
</details>

<details><summary><b>4. Bir ev fiyatı modelinde 3 evin fiyatı 100 milyon TL (diğerleri 2-10 milyon). Bunlar gerçek satışlar. Ne yaparsın?</b></summary>

Gerçek oldukları için silmek bilgi kaybıdır ve canlıda da böyle evler gelecektir. Seçenekler: hedefi **log** ile dönüştür (log fiyat üzerinde modelle), **Huber ya da MAE loss** kullan ki üç ev MSE'yi domine etmesin, ya da çok farklı bir segment olduklarını düşünüyorsan (lüks konut) **ayrı bir model** kur. Değerlendirmede de RMSE yerine MAE veya MAPE'ye bak.
</details>

<details><summary><b>5. Bir analist fraud modeli için veriyi hazırlarken işlem tutarında IQR'ın dışındaki bütün satırları sildi. Model test setinde iyi ama canlıda fraud'ların çoğunu kaçırıyor. Ne oldu?</b></summary>

Fraud işlemleri genelde **olağandışı tutarlardadır**; IQR'ın dışındaki satırları silmek, fraud örneklerinin önemli bir kısmını eğitimden attı. Test seti de aynı şekilde temizlendiyse orada da bu zor vakalar yoktu, bu yüzden test skoru iyi göründü. Canlıda bu işlemler geliyor ve model onları hiç görmedi. Burada aykırı değer, hedefin kendisi. Silme; gerekiyorsa winsorize ya da log uygula, büyük tutarı bir feature olarak tut ve aykırı satırlardaki fraud oranını ayrıca incele.
</details>

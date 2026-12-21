## Bu konu neden var?

Modeller sayılarla çalışır; ama veride "İstanbul", "Gold kart", "market", "2026-12-21 23:40" gibi değerler var. Bunları sayıya çevirmenin bir sürü yolu var ve seçtiğin yol modelin ne öğrenebileceğini belirler. Yanlış bir kodlama ya modelin olmayan bir şey öğrenmesine (şehirler arasında sıra) ya da modelin ezberlemesine (target encoding sızıntısı) yol açar.

İkinci yarı **feature engineering**: ham kolonlardan modelin işini kolaylaştıran yeni değişkenler türetmek. Bir müşterinin işlem tablosunda 300 satır var; model bunları doğrudan kullanamaz, ama "son işlemden bu yana geçen gün", "son 3 aydaki işlem sayısı", "gece işlemlerinin oranı" gibi özetleri kullanabilir. Tabular veride iyi feature'lar, model seçiminden çoğu zaman daha fazla fark yaratır.

> **Gerçek hayatta:** Kredi skorlamada lojistik regression onlarca yıldır standart; sektörde yaygın yaklaşım her değişkeni aralıklara bölüp her aralığı **WoE** (weight of evidence) değeriyle kodlamaktır. Bu, hem doğrusal olmayan ilişkileri lojistik regression'a taşır hem de modeli denetçilere ve regülatörlere açıklanabilir kılar: "26-40 yaş grubu, risk skoruna şu kadar puan ekliyor."

## Kategorik değişken türleri

| Tür | Anlamı | Örnek |
|---|---|---|
| **Nominal** | Kategoriler arasında sıra yok | Şehir, ürün tipi, işyeri kategorisi |
| **Ordinal** | Doğal bir sıra var | Eğitim seviyesi, kart tipi (Classic < Gold < Platinum), memnuniyet (1-5) |
| **Yüksek kardinaliteli** | Çok sayıda farklı değer | İşyeri ID (100.000), posta kodu, ürün kodu |

## Ordinal (label) encoding

Her kategoriye bir tam sayı: Classic = 1, Gold = 2, Platinum = 3.

- **Ordinal değişkenlerde doğru:** sıra gerçekten var, model bunu kullanabilir.
- **Nominal değişkenlerde lineer modeller için yanlış:** İstanbul = 1, Ankara = 2, İzmir = 3 yazarsan lineer model "İzmir, İstanbul'un 3 katı" ya da "Ankara, İstanbul ile İzmir'in ortası" gibi anlamsız bir şey öğrenir.
- **Ağaç modellerinde nominal değişkende bile çoğu zaman iş görür:** ağaç "şehir ≤ 1,5" gibi split'lerle kategorileri ayırabilir, ama sıralama rastgele olduğu için daha çok split gerekir.

## One-hot encoding

Her kategori için bir 0/1 kolon:

| Şehir | şehir_İstanbul | şehir_Ankara | şehir_İzmir |
|---|---|---|---|
| İstanbul | 1 | 0 | 0 |
| İzmir | 0 | 0 | 1 |
| Ankara | 0 | 1 | 0 |

- **Dummy variable trap:** Lineer regression'da intercept varken üç kolonun toplamı her satırda 1'dir; intercept kolonuyla birebir aynı bilgi (mükemmel multicollinearity). Bir kolonu düşür (`drop="first"`): düşen kategori referans olur, diğer katsayılar ona göre farkı gösterir. Regularization'lı modellerde ve ağaçlarda genelde gerekmez.
- **Canlıda yeni kategori:** train'de olmayan "Bursa" gelirse ne olacak? `handle_unknown="ignore"` ile bütün kolonlar 0 olur.
- **Yüksek kardinalite sorunu:** 100.000 işyeri ID'si 100.000 kolon demek. Çoğu çok seyrek (bir iki işlem), model her biri için ayrı katsayı öğrenmeye çalışır ve overfit eder. Çözümler: nadir kategorileri "Diğer" altında topla (`min_frequency`), ya da aşağıdaki yöntemlerden birini kullan.

## Frequency (count) encoding

Her kategoriyi, train setinde kaç kez geçtiğiyle değiştir: büyük zincir market 50.000, mahalle bakkalı 12. Tek kolon, sızıntı riski yok. Kategorinin "büyüklüğü" hedefle ilişkiliyse (yeni ve küçük işyerlerinde fraud daha sık) işe yarar; iki farklı kategori aynı sayıya sahipse birbirinden ayrılamaz.

## Target encoding

Her kategoriyi, train setinde o kategorideki **hedefin ortalamasıyla** değiştir: işyerinin fraud oranı, şehrin ortalama harcaması. Tek kolon, ve doğrudan hedefle ilgili bilgi taşıyor. Ama iki ciddi sorunu var.

### Sorun 1: küçük kategoriler gürültülü

- İşyeri A: 2 işlem, 1 fraud. Ham oran **%50**.
- İşyeri B: 1.000 işlem, 50 fraud. Ham oran **%5**.

A'nın oranı tamamen şans olabilir; 2 işlemden bir şey çıkmaz. **Smoothing**, küçük kategorileri global ortalamaya doğru çeker:

$$\text{enc}(c) = \frac{n_c \cdot \bar y_c + m \cdot \bar y_{\text{global}}}{n_c + m}$$

$m$, "global ortalamaya kaç sanal işlem kadar güveniyorum" demek. Global fraud oranı %2 ve $m = 20$ ise:

- A: $(2 \times 0{,}5 + 20 \times 0{,}02)/(2 + 20) = 1{,}4/22 = $ **%6,4** (ham %50'den çok aşağı çekildi)
- B: $(1.000 \times 0{,}05 + 20 \times 0{,}02)/(1.000 + 20) = 50{,}4/1.020 = $ **%4,9** (neredeyse hiç değişmedi)

Bu, bir Bayesian ortalamadır: az veride prior'a (global orana), çok veride veriye güvenilir.

### Sorun 2: sızıntı

Encoding'i hesaplarken satırın **kendi etiketini** kullanıyorsun. Tek işlemli bir işyerinde o işlem fraud ise encoding %100, değilse %0: encoding, hedefin kendisi oldu. Model train setinde bu kolona çok güvenmeyi öğrenir ve testte çöker.

**Çözüm: out-of-fold encoding.** Train setini $K$ parçaya böl; her parçadaki satırların encoding'ini **diğer** $K-1$ parçadan hesapla. Böylece hiçbir satırın encoding'i kendi etiketini içermez. Test ve canlı veri için encoding bütün train setinden hesaplanır. (CatBoost bunu "ordered target statistics" ile, satırları rastgele bir sıraya koyup her satırı sadece **kendinden öncekilerle** kodlayarak yapar.)

### Simülasyon

300 işyeri. Smoothing'i 0'da ve in-sample bırak: train AUC'nin testten ne kadar iyimser olduğuna bak. Sonra smoothing'i artır ve out-of-fold'a geç.

<!-- sim -->

## WoE (weight of evidence)

İkili bir hedefte (iyi / kötü, örneğin kredi geri ödendi / ödenmedi) her kategori ya da aralık için:

$$\text{WoE} = \ln\left(\frac{\%\,\text{iyi}}{\%\,\text{kötü}}\right), \qquad \text{IV} = \sum (\%\,\text{iyi} - \%\,\text{kötü}) \cdot \text{WoE}$$

Burada "%iyi", bütün iyilerin yüzde kaçının bu grupta olduğu.

**Çözümlü örnek:** yaş aralıklarına göre kredi sonuçları.

| Yaş | İyi | Kötü | %İyi | %Kötü | WoE | IV katkısı |
|---|---|---|---|---|---|---|
| 18-25 | 100 | 20 | 16,7% | 40% | $\ln(0{,}167/0{,}40) = $ **−0,88** | 0,204 |
| 26-40 | 300 | 20 | 50% | 40% | $\ln(0{,}50/0{,}40) = $ **0,22** | 0,022 |
| 41+ | 200 | 10 | 33,3% | 20% | $\ln(0{,}333/0{,}20) = $ **0,51** | 0,068 |
| **Toplam** | 600 | 50 | | | | **IV = 0,29** |

- Negatif WoE: bu grupta kötüler, genel ortalamaya göre fazla (riskli grup). Pozitif: güvenli grup.
- WoE, lojistik regression'ın log-odds ölçeğinde: WoE ile kodlanmış bir feature'ın katsayısı 1'e yakın çıkar ve doğrudan "puan" olarak okunabilir.
- **IV** (information value) değişkenin ayırma gücünün özetidir. Kaba bir kural: < 0,02 işe yaramaz, 0,02-0,1 zayıf, 0,1-0,3 orta, > 0,3 güçlü. Buradaki 0,29 orta-güçlü.
- Aralıklar (binning), her aralıkta yeterli kötü olacak ve WoE monoton (yaşla sürekli artan ya da azalan) olacak şekilde seçilir. WoE de bir target encoding türüdür; aynı sızıntı uyarısı geçerlidir.

## Diğer yöntemler

- **Hashing trick:** kategori ismini bir hash fonksiyonuyla sabit sayıda kolondan birine (örneğin 1.024) gönder. Yeni kategoriler sorun olmaz, bellek sabittir; bedeli, bazı kategorilerin aynı kolona düşmesidir (collision). Çok büyük ölçekli reklam ve metin modellerinde yaygın.
- **Embedding:** sinir ağlarında her kategori öğrenilen yoğun bir vektöre (örneğin 16 boyut) eşlenir. Benzer işyerleri benzer vektörler alır. Bkz. [Text preprocessing ve embeddings](#metin).
- **Native kategorik destek:** LightGBM, CatBoost ve sklearn'in HistGradientBoosting'i kategorik kolonları doğrudan alabilir; kategorileri hedefe göre sıralayıp en iyi bölmeyi kendileri bulur.

| Yöntem | Kolon sayısı | Yüksek kardinalite | Sızıntı riski | İyi olduğu yer |
|---|---|---|---|---|
| Ordinal | 1 | Evet | Yok | Ordinal değişkenler, ağaçlar |
| One-hot | $k$ | Kötü | Yok | Lineer modeller, az kategori |
| Frequency | 1 | Evet | Yok | Büyüklüğün bilgi taşıdığı yerler |
| Target / WoE | 1 | Evet | **Var** (OOF şart) | Yüksek kardinalite, lojistik regression |
| Hashing | sabit | Evet | Yok | Çok büyük ölçek, akan veri |
| Embedding | sabit | Evet | Yok | Sinir ağları |

## Feature engineering

### Tarih ve saat

Bir tarih kolonu doğrudan kullanılamaz, ama içinden çok şey çıkar: yıl, ay, haftanın günü, saat, hafta sonu mu, ay başı mı (maaş günü), resmi tatil mi, ve en önemlisi **olaylar arası süreler**: hesap açılışından bu yana gün, son işlemden bu yana gün.

**Döngüsel değişkenler:** saat 23 ile saat 0 arasında sadece 1 saat var, ama sayısal fark 23. Saati bir çember üzerine yerleştir:

$$\text{saat}_{\sin} = \sin\left(\frac{2\pi \cdot \text{saat}}{24}\right), \qquad \text{saat}_{\cos} = \cos\left(\frac{2\pi \cdot \text{saat}}{24}\right)$$

- Saat 0: (0, 1). Saat 23: (−0,26, 0,97). Aralarındaki mesafe **0,26**.
- Saat 12: (0, −1). Saat 0'a mesafesi **2** (çemberin karşı tarafı).

Aynı şey haftanın günü (7), ay (12) ve yılın günü (365) için yapılır. Ağaç modelleri için genelde gerekmez; lineer modeller ve mesafe tabanlı modeller için önemlidir.

### Agregasyonlar: işlem tablosundan müşteri tablosuna

Müşteri başına bir satırlık bir tablo lazım, ama ham veri işlem başına bir satır. Klasik bir özet **RFM**:

- **Recency:** son işlemden bu yana geçen gün
- **Frequency:** belirli bir dönemdeki işlem sayısı
- **Monetary:** o dönemdeki toplam (ya da ortalama) tutar

**Çözümlü örnek:** referans tarihi 31 Aralık, son 90 gün. Bir müşterinin işlemleri: 10 Kasım 300 TL, 3 Aralık 200 TL, 15 Aralık 450 TL, 28 Aralık 120 TL.

- Recency = 31 − 28 = **3 gün**
- Frequency = **4 işlem**
- Monetary = 300 + 200 + 450 + 120 = **1.070 TL**, ortalama **267,5 TL**

Bunların ötesinde: farklı pencereler (son 7, 30, 90 gün), trend (son 30 günün harcaması / önceki 30 günün), kategori payları (market harcamasının toplama oranı), değişkenlik (tutarların standart sapması), gece işlemlerinin oranı.

**Kritik kural:** agregasyon penceresi tahmin anında **bilinebilecek** verilerle sınırlı olmalı. 1 Ocak'ta yapılacak bir tahmin için, 1 Ocak'tan sonraki işlemleri içeren bir "toplam harcama" sızıntıdır (bkz. [Data leakage](#leakage)).

### Oranlar, farklar, etkileşimler

- **Oranlar:** borç / gelir, limit kullanım oranı (bakiye / limit), harcama / gelir. Oranlar çoğu zaman tek tek değişkenlerden daha güçlüdür: 50.000 TL borç, 20.000 TL gelirli biri için ağır, 500.000 TL gelirli biri için hafiftir.
- **Farklar:** bu ayın harcaması − geçen ayınki.
- **Etkileşimler:** yaş × gelir, ya da "genç ve yüksek limitli" gibi kombinasyonlar. Ağaçlar etkileşimleri kendileri bulur; lineer modellere açıkça vermek gerekir.

### Binning

Sürekli bir değişkeni aralıklara bölmek: yaş → 18-25, 26-40, 41+. Lineer modellerde doğrusal olmayan ilişkileri yakalamaya ve aykırı değerlerin etkisini sınırlamaya yarar; bedeli, aralık içindeki farkları kaybetmektir. WoE ile birlikte kredi skorlamada standarttır.

### Metin ve diğer kaynaklar

- **Basit metin feature'ları:** uzunluk, kelime sayısı, büyük harf oranı, belirli kelimelerin varlığı ("acil", "iade"). Daha fazlası: TF-IDF ve embeddings ([Text preprocessing](#metin)).
- **Konum:** iki nokta arası mesafe, en yakın şubeye uzaklık, bölgenin ortalama geliri ([Geospatial analiz](#geo-temel)).

## Problemler ve çözümleri

| Problem | Belirti | Çözüm |
|---|---|---|
| Nominal değişkende ordinal encoding (lineer model) | Anlamsız katsayılar | One-hot ya da target encoding |
| One-hot ile binlerce kolon | Bellek, yavaşlık, overfit | Nadirleri "Diğer"e topla, target/frequency encoding, hashing |
| Target encoding'de sızıntı | Train skoru testten çok iyi | Out-of-fold encoding, smoothing |
| Canlıda yeni kategori | Hata ya da NaN | `handle_unknown`, global ortalamaya düşen encoding |
| Dummy trap | Lineer regression'da tekil matris, kararsız katsayılar | `drop="first"` ya da regularization |
| Gelecekten bilgi içeren agregasyon | Canlıda skor çöküyor | Pencereyi tahmin anına göre kes |
| Döngüsel değişken düz sayı olarak | 23 ile 0 uzak görünüyor | sin / cos kodlama |

## ML'de nerede karşına çıkar

- **Kredi skorlama:** binning + WoE + lojistik regression; scorecard.
- **Fraud:** işyeri, cihaz, IP gibi yüksek kardinaliteli kategoriler için frequency ve target encoding; zaman pencereli agregasyonlar (son 1 saatteki işlem sayısı).
- **Churn ve CRM:** RFM, trend feature'ları, ürün sahipliği.
- **Öneri ve reklam:** milyonlarca kategori için hashing ve embedding.
- **Talep tahmini:** tarih feature'ları, tatiller, döngüsel kodlama, lag feature'lar.

## Python

```python
import numpy as np
import pandas as pd
from sklearn.preprocessing import OneHotEncoder, OrdinalEncoder, TargetEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LogisticRegression

# Ordinal: sırayı açıkça ver
OrdinalEncoder(categories=[["Classic", "Gold", "Platinum"]]).fit_transform(df[["kart_tipi"]])

# One-hot: nadir kategoriler tek kolonda, canlıdaki yeni kategoriler sıfır
ohe = OneHotEncoder(handle_unknown="infrequent_if_exist", min_frequency=50, drop=None)

# Target encoding: sklearn >= 1.3, fit_transform kendi içinde cross-fitting (OOF) yapar
te = TargetEncoder(smooth="auto", cv=5, target_type="binary")
pre = ColumnTransformer([
    ("ohe", ohe, ["sehir", "kanal"]),
    ("te", te, ["isyeri_id"]),
], remainder="passthrough")
model = Pipeline([("pre", pre), ("clf", LogisticRegression(max_iter=1000))]).fit(X_train, y_train)

# Elle smoothing'li target encoding (anlamak için)
glob, m = y_train.mean(), 20
stats = pd.DataFrame({"y": y_train, "c": X_train["isyeri_id"]}).groupby("c")["y"].agg(["sum", "count"])
enc = (stats["sum"] + m * glob) / (stats["count"] + m)
X_test["isyeri_te"] = X_test["isyeri_id"].map(enc).fillna(glob)

# Frequency encoding
freq = X_train["isyeri_id"].value_counts()
X_test["isyeri_freq"] = X_test["isyeri_id"].map(freq).fillna(0)

# WoE ve IV
def woe_iv(x_binned, y):            # y: 1 = kötü
    t = pd.crosstab(x_binned, y)
    good, bad = t[0] / t[0].sum(), t[1] / t[1].sum()
    woe = np.log(good / bad)
    return woe, ((good - bad) * woe).sum()
woe, iv = woe_iv(pd.cut(df["yas"], [17, 25, 40, 120]), df["temerrut"])

# Tarih: döngüsel kodlama ve RFM
tx["saat_sin"] = np.sin(2 * np.pi * tx["tarih"].dt.hour / 24)
tx["saat_cos"] = np.cos(2 * np.pi * tx["tarih"].dt.hour / 24)
ref = pd.Timestamp("2026-12-31")
w = tx[(tx["tarih"] <= ref) & (tx["tarih"] > ref - pd.Timedelta(days=90))]   # sadece tahmin anına kadar
rfm = w.groupby("musteri_id").agg(
    recency=("tarih", lambda s: (ref - s.max()).days),
    frequency=("tutar", "size"),
    monetary=("tutar", "sum"),
)
```

## Sık yapılan hatalar

- **Nominal değişkeni ordinal kodlayıp lineer modele vermek.**
- **Target encoding'i bütün train setinde hesaplayıp aynı satırlarda kullanmak:** sızıntı. OOF kullan.
- **Encoding'i split'ten önce bütün veride hesaplamak:** test hedefleri encoding'e sızar.
- **Canlıda yeni kategorileri unutmak:** pipeline hata verir ya da sessizce NaN üretir.
- **Agregasyon penceresini tahmin anından sonraya taşımak.**
- **Bir sürü feature üretip seçmemek:** her yeni feature overfit riskini artırır; bkz. [Feature selection](#ozellik-secimi).

## Kendini test et

<details><summary><b>1. Global fraud oranı %1, m = 50. Bir işyerinde 10 işlem, 3 fraud var. Ham ve smoothing'li target encoding nedir?</b></summary>

Ham: $3/10 = $ **%30**. Smoothing'li: $(3 + 50 \times 0{,}01)/(10 + 50) = 3{,}5/60 = $ **%5,8**. On işlem çok az; encoding global orana doğru güçlü bir şekilde çekildi.
</details>

<details><summary><b>2. Bir lineer regression'a "şehir" kolonu one-hot ile 81 kolon olarak verildi, intercept de var. Model katsayıları kararsız ve çok büyük çıkıyor. Neden?</b></summary>

**Dummy variable trap:** 81 kolonun toplamı her satırda 1, intercept kolonuyla aynı. Matris tekil (mükemmel multicollinearity), katsayılar tek bir şekilde belirlenemiyor. Bir şehri referans olarak düşür (`drop="first"`) ya da regularization (Ridge) kullan.
</details>

<details><summary><b>3. Bir müşterinin son işlemi 9 Aralık'ta, referans tarihi 31 Aralık. Son 30 günde 6 işlem yapmış, toplam 1.800 TL. RFM değerleri nedir?</b></summary>

Recency = 31 − 9 = **22 gün**. Frequency = **6**. Monetary = **1.800 TL** (ortalama 300 TL).
</details>

<details><summary><b>4. Bir grubun %iyi'si %10, %kötü'sü %25. WoE ve bu grubun IV katkısı nedir? Grup riskli mi?</b></summary>

WoE $= \ln(0{,}10/0{,}25) = \ln(0{,}4) = $ **−0,92**. IV katkısı $(0{,}10 - 0{,}25) \times (-0{,}92) = $ **0,137**. Negatif WoE: bu grupta kötüler, iyilere göre orantısız fazla, yani **riskli** bir grup.
</details>

<details><summary><b>5. Haftanın günü 0 (Pazartesi) ile 6 (Pazar) arasında kodlanmış ve bir kNN modeline verilmiş. Pazar ile Pazartesi arasındaki mesafe ne kadar? Nasıl düzeltirsin?</b></summary>

Sayısal fark **6**, ama iki gün art arda. Döngüsel kodla: $\sin(2\pi d/7)$, $\cos(2\pi d/7)$. Pazartesi (0): (0, 1). Pazar (6): $(\sin(12\pi/7), \cos(12\pi/7)) = (-0{,}78, 0{,}62)$. Mesafe $\sqrt{0{,}78^2 + 0{,}38^2} \approx $ **0,87**: komşu günler arası mesafeyle aynı. Alternatif: haftanın günü için one-hot ve ayrıca "hafta sonu" 0/1 kolonu.
</details>

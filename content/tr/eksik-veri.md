## Bu konu neden var?

Gerçek veride boş hücre olmadan tablo neredeyse yoktur: müşteri gelirini beyan etmemiş, sensör bir saat veri göndermemiş, form alanı sonradan eklenmiş, iki tablo join edilirken eşleşme bulunamamış. Çoğu ML algoritması (lineer modeller, SVM, kNN, sinir ağları) boş değerle çalışamaz; bir şey yapmak zorundasın.

Ama asıl tehlike algoritmanın hata vermesi değil, **sessizce yanlış sonuç vermesidir**. Eksik değerleri ortalamayla doldurup devam etmek kodu çalıştırır, ama ortalamayı, varyansı, korelasyonları ve modelin tahminlerini bozabilir. Doğru yöntemi seçmek için önce şunu sormak gerekir: **değerler neden eksik?**

> **Gerçek hayatta:** Kredi başvurularında gelir alanını boş bırakanlar rastgele bir grup değildir: geliri düzensiz olanlar, kayıt dışı çalışanlar ya da beyan etmek istemeyenler daha sık boş bırakır. Bu yüzden kredi skorlamada "gelir eksik" bilgisi çoğu zaman tek başına güçlü bir risk sinyalidir. Boş değerleri ortalamayla doldurmak bu sinyali yok eder.

## Üç eksiklik mekanizması

| Tür | Anlamı | Örnek |
|---|---|---|
| **MCAR** (missing completely at random) | Eksiklik tamamen rastgele, hiçbir şeye bağlı değil | Sensör ara sıra veri kaçırıyor; anket kâğıdının bir kısmı ıslanmış |
| **MAR** (missing at random) | Eksiklik **gözlenen** değişkenlere bağlı | Yaşlı müşteriler geliri daha sık boş bırakıyor, yaş elimizde |
| **MNAR** (missing not at random) | Eksiklik **eksik değerin kendisine** bağlı | Yüksek gelirliler gelirini yazmıyor; fraud yapan belge veremiyor |

İsimler yanıltıcı: MAR "rastgele eksik" demek ama aslında rastgele değil; "elimizdeki bilgiyle açıklanabilir" demek.

Fark neden önemli:

- **MCAR:** eksik satırları silmek bile ortalamayı bozmaz, sadece veri kaybedersin.
- **MAR:** eksiklik açıklanabilir, o halde diğer değişkenleri kullanan bir yöntem (regression, kNN, MICE) bozulmayı düzeltebilir.
- **MNAR:** elindeki hiçbir değişken eksikliği tam açıklamaz. Hiçbir doldurma yöntemi bias'ı tamamen gideremez. Burada eksikliğin kendisi bilgidir.

**Hangisi olduğunu nasıl anlarsın?** MCAR test edilebilir: eksik olan ve olmayan satırları diğer değişkenlerde karşılaştır. Gelir eksik olanların yaş ortalaması 52, olmayanların 38 ise eksiklik MCAR değildir (Little's MCAR testi bunu formel yapar). MAR ile MNAR arasındaki fark ise **veriden test edilemez**, çünkü eksik değerleri görmüyoruz. Alan bilgisi gerekir: "Bu alanı kimler boş bırakır?"

## Çözümlü örnek: ortalamayla doldurmak neyi bozar

8 müşteri, yaş ve aylık gelir (bin TL). Yaşlı üç müşteri geliri boş bırakmış (MAR). Gerçek değerleri parantez içinde, normalde göremeyiz:

| Yaş | 25 | 30 | 35 | 40 | 45 | 50 | 55 | 60 |
|---|---|---|---|---|---|---|---|---|
| Gelir | 25 | 30 | 32 | 38 | **? (40)** | 46 | **? (50)** | **? (54)** |

Gerçek değerlerle: ortalama **39,4**, standart sapma **10,2**, yaş-gelir korelasyonu **0,996**.

**1. Satırları sil (complete case):** 5 müşteri kalıyor, ortalama $(25+30+32+38+46)/5 = $ **34,2**. Gerçekten 5 bin TL düşük, çünkü eksikler yaşlı ve yaşlılar daha çok kazanıyor.

**2. Ortalamayla doldur:** üç boşluğa 34,2 yaz.

| Yaş | 25 | 30 | 35 | 40 | 45 | 50 | 55 | 60 |
|---|---|---|---|---|---|---|---|---|
| Gelir | 25 | 30 | 32 | 38 | 34,2 | 46 | 34,2 | 34,2 |

Ortalama yine **34,2** (yanlı), standart sapma **6,1** (gerçek 10,2), korelasyon **0,59** (gerçek 0,996). Ortalamayla doldurmak sadece ortalamayı düzeltmemekle kalmadı, varyansı küçülttü ve neredeyse mükemmel bir ilişkiyi zayıf bir ilişkiye çevirdi. Bu veriyle eğitilen bir model "yaşın gelire etkisi küçük" diye öğrenir.

**3. Regression ile doldur:** gözlenen 5 müşteride geliri yaşa regress et: $\widehat{\text{gelir}} = 4{,}14 + 0{,}835 \times \text{yaş}$. Boşluklara tahminleri yaz: 45 yaş → **41,7**, 55 yaş → **50,1**, 60 yaş → **54,2**.

Ortalama **39,6** (gerçek 39,4), standart sapma **10,25**, korelasyon **0,998**. Ortalama düzeldi, çünkü yöntem eksikliği açıklayan değişkeni (yaş) kullandı. Ama korelasyon gerçekten bile yüksek: doldurulan değerler **tam doğrunun üstünde**, gerçek verideki gürültüyü taşımıyor.

**4. Regression + rastgele residual (stochastic regression):** tahmine, gözlenen residual'ların dağılımından rastgele bir hata ekle. Doldurulan değerler gerçek veri gibi saçılır; varyans ve korelasyon da korunur. Multiple imputation bu fikrin üzerine kurulur.

## Doldurma yöntemleri

| Yöntem | Ne zaman | Dezavantaj |
|---|---|---|
| Satırı silme (complete case, listwise) | MCAR ve eksik oranı küçük (< %5) | Bilgi kaybı; MAR/MNAR'da bias |
| Ortalama / medyan | MCAR, eksik az; hızlı bir baseline | Varyansı ve korelasyonları küçültür |
| En sık kategori (mode) | Kategorik, MCAR, eksik az | Çoğunluk kategorisini şişirir |
| Sabit değer (0, −999, "missing") | MNAR, ağaç modelleri | Lineer modellerde dağılımı bozar |
| Dağılım ucu (ortalama ± 3σ ya da IQR sınırı) | MNAR, "eksik = uç değer" şüphesi | Yapay outlier üretir |
| Rastgele örnek (gözlenenlerden çek) | MCAR | Canlı sistemde train verisini saklamak gerekir, seed şart |
| **Missing indicator** (0/1 kolon) | MAR / MNAR; eksikliğin bilgi taşıdığı her durum | Başka bir doldurmayla birlikte kullanılır, kolon sayısı artar |
| Regression ile doldurma | MAR, ilişkili değişkenler var | Varyansı küçültür (doldurulanlar doğrunun üstünde) |
| kNN ile doldurma | MAR, değişkenler ilişkili | Yavaş, ölçekleme gerekir |
| **MICE / IterativeImputer** | MAR, birden çok kolonda eksik | Yavaş; MNAR'ı çözmez |
| Multiple imputation | İstatistiksel çıkarım (güven aralığı, p-value) yapılacaksa | Analizi $m$ kez tekrarlamak gerekir |
| Modelin kendi yöntemi | XGBoost, LightGBM, CatBoost, HistGradientBoosting | Sadece bu modellerde; diğer modellerde işe yaramaz |

### Missing indicator: eksikliği bilgiye çevirmek

Doldurmadan önce bir kolon ekle: `gelir_eksik = 1` (boşsa) ya da 0. Sonra geliri istediğin yöntemle doldur. Model, eksikliğin kendisinin bir sinyal olup olmadığını öğrenir.

**Örnek:** 10.000 kredi başvurusu: geliri yazılmış 9.000 kişide temerrüt oranı %4, gelir boş bırakılmış 1.000 kişide %11. Gelir medyanla doldurulursa bu 1.000 kişi "ortalama gelirli" gibi görünür ve model onları %4 risk grubuna koyar. `gelir_eksik` kolonu eklenince model bu grubu ayırır. MNAR'da en önemli tek araç budur.

### MICE: birden çok kolonda eksiklik

Hem gelir hem yaş hem de kart limiti farklı satırlarda eksikse, regression ile doldurmak için kullanacağın kolonlar da eksik. **MICE** (multiple imputation by chained equations, sklearn'de `IterativeImputer`) bunu döngüyle çözer:

1. Bütün boşlukları önce basitçe (ortalamayla) doldur.
2. Gelirin boşluklarını geri aç; geliri diğer kolonlardan tahmin eden bir model kur; boşlukları tahminle doldur.
3. Aynısını yaş için, sonra limit için yap (her seferinde diğer kolonların **en güncel** doldurulmuş hâlini kullanarak).
4. 2-3. adımları doldurulan değerler artık pek değişmeyene kadar (genelde 5-10 tur) tekrarla.

Her kolonun modeli farklı olabilir: lineer regression, random forest (missForest), logistic regression (kategorik kolonlar için).

### Multiple imputation ve Rubin'in kuralları

Tek bir doldurma, doldurulan değerleri gerçekmiş gibi gösterir; belirsizliği unutur ve güven aralıklarını gereğinden dar yapar. **Multiple imputation**, stochastic doldurmayı $m$ kez (genelde 5-20) yapar, analizi her doldurulmuş veri setinde ayrı ayrı çalıştırır ve sonuçları birleştirir.

**Çözümlü örnek:** $m = 3$ doldurulmuş veri setinde ortalama gelir tahminleri 39,1, 40,0, 39,4; her birinin standart hatasının karesi (within variance) 4,0, 4,2, 3,8.

- Birleşik tahmin: $\bar Q = (39{,}1 + 40{,}0 + 39{,}4)/3 = $ **39,5**
- Ortalama within variance: $W = (4{,}0 + 4{,}2 + 3{,}8)/3 = 4{,}0$
- Between variance (tahminlerin kendi aralarındaki varyansı): sapmalar −0,4, 0,5, −0,1; $B = (0{,}16 + 0{,}25 + 0{,}01)/2 = 0{,}21$
- Toplam varyans: $T = W + (1 + 1/m)B = 4{,}0 + 1{,}333 \times 0{,}21 = 4{,}28$, standart hata $\sqrt{4{,}28} = $ **2,07**

Tek doldurmayla standart hata 2,0 olurdu; ek 0,07, "eksik değerleri bilmiyoruz" belirsizliğidir. Eksik oranı arttıkça $B$ ve bu fark büyür.

ML'de (tahmin performansı hedefken) genelde tek doldurma + missing indicator yeterlidir; multiple imputation daha çok istatistiksel çıkarım için kullanılır.

### Ağaç modelleri eksik değeri nasıl işler

XGBoost, LightGBM ve sklearn'in `HistGradientBoosting` modelleri boş değerle doğrudan çalışır. Her split'te boş değerli satırları önce sola, sonra sağa gönderip hangisinin loss'u daha çok düşürdüğüne bakar ve o yönü **default direction** olarak öğrenir.

**Örnek:** "gelir < 30" split'inde sol taraftaki temerrüt oranı %8, sağdaki %2. Gelir boş olanların temerrüt oranı %11 ise model onları sola (yüksek risk tarafına) göndermeyi öğrenir. Yani ağaç, eksikliği kendiliğinden bir bilgi olarak kullanır. Bu yüzden bu modellerde doldurma yapmamak çoğu zaman en iyi seçenektir.

### Kategorik ve zaman serisi verisi

- **Kategorik:** "Bilinmiyor" ya da "Eksik" diye ayrı bir kategori açmak çoğu zaman en iyi çözümdür; eksikliğin bilgisi korunur.
- **Zaman serisi:** önceki değerle doldurma (forward fill), interpolasyon ya da mevsimsel ortalama. Gelecekteki değerle doldurmak (backward fill) **leakage**'dır: tahmin anında o değeri bilemezsin.

### Üç pratik tuzak

**1. Eksik satırları silip eğitmek, canlıda sorun çıkarır.** Eğitimde gelir sütunu boş olan %15'lik satırları sildin ve model güzel çalıştı. Canlıda da başvuruların yaklaşık %15'i gelir bilgisi olmadan gelir. Model eksik değer görmeyi hiç öğrenmediği için ya hata verir ya da bu kayıtlar için tahmin üretemez.

- **Fark et:** canlı verideki eksik oranını eğitimdeki oranla karşılaştır; test setine bilerek eksik değerli birkaç satır koy ve pipeline'ın çalışıp çalışmadığına bak.
- **Çöz:** doldurmayı (imputer) modelin içine, aynı pipeline'a koy; böylece eğitimde ve canlıda aynı adım çalışır. Eksik değeri kendisi işleyebilen ağaç modelleri de bir seçenektir.

**2. Tam sayılı bir değişkeni ortalamayla doldurmak anlamsız değer üretir.** Çocuk sayıları 0, 1, 1, 2, 5 olsun. Ortalama $9/5 = 1{,}8$'dir; "1,8 çocuk" diye bir aile yoktur. Üstelik 5 çocuklu tek aile ortalamayı yukarı çeker. Medyan ise 1'dir: hem gerçek bir değer hem de uç değerden etkilenmez.

- **Çöz:** sayma değişkenlerinde (çocuk sayısı, oda sayısı) medyanı ya da en sık değeri (mode) kullan. Model tahmin için kullanıyorsa ve değer çok eksikse, yanına bir missing indicator ekle.

**3. Birlikte eksik olan değişkenlerin indicator'ları birbirinin kopyası olur.** Bir ankette ikinci sayfayı atlayanların gelir, meslek ve eğitim bilgisi birlikte boştur. Her biri için ayrı bir missing indicator eklersen üç sütun birebir aynı olur (korelasyon 1). Lineer modelde bu, [multicollinearity](#model-secimi) demektir: katsayılar kararsızlaşır ve yorumlanamaz.

- **Fark et:** indicator sütunlarının korelasyon matrisine bak; 0,9'un üstü bir uyarıdır.
- **Çöz:** aynı anda eksik olan sütunlar için tek bir ortak indicator ("2. sayfa boş") kullan, kopya sütunları at.

## Altın kural: doldurma değeri sadece train'den öğrenilir

Train medyanı 70 ise, test ve canlıdaki boşluklar da **70** ile doldurulur; test setinin kendi medyanı ile değil. Regression ve kNN imputer'ları da sadece train üzerinde fit edilir. Aksi halde test bilgisi eğitime sızar (bkz. [Data leakage](#leakage)). sklearn'de imputer'ı bir `Pipeline` içine koymak bunu otomatik sağlar.

## Simülasyon

Mekanizmayı ve yöntemi değiştir:

- **MCAR + satırı sil:** ortalama doğru kalıyor.
- **MAR + ortalama:** ortalama aşağı kayıyor, turuncu noktalar yatay bir çizgi, korelasyon çöküyor.
- **MAR + regression:** ortalama düzeliyor ama turuncular tam bir doğru üstünde.
- **MAR + regression + residual:** üç kutucuk da yeşile yakın.
- **MNAR:** hiçbir yöntem ortalamayı tam düzeltemiyor.

<!-- sim -->

## Problemler ve çözümleri

| Problem | Belirti | Çözüm |
|---|---|---|
| Ortalama ile doldurma sonrası ilişkiler zayıfladı | Korelasyonlar ve model katsayıları küçüldü | Regression / kNN / MICE, missing indicator |
| Eksik oranı çok yüksek (> %60) | Doldurulan değerler veriden çok varsayım | Kolonu at ya da sadece missing indicator olarak kullan |
| Eksiklik zaman içinde değişti | Yeni bir form alanı; eski kayıtlarda hep boş | Eksikliği "alan yoktu" ve "alan boş bırakıldı" diye ayır |
| Canlıda yeni bir eksiklik deseni | Train'de hiç boş olmayan kolon canlıda boş geliyor | Imputer'ı her kolon için fit et; veri kalite izleme |
| Kodlanmış eksikler | 0, −1, 999, "?" gerçek değer gibi duruyor | EDA'da değer dağılımına bak, bunları NaN'a çevir |
| Test setinin istatistiğiyle doldurma | CV skoru canlıdan iyi | Pipeline; imputer sadece train fold'unda fit |

## ML'de nerede karşına çıkar

- **Kredi ve risk skorlama:** gelir, işyeri, eğitim alanlarının boş bırakılması; missing indicator neredeyse standart.
- **Sağlık:** test yapılmamış hastanın laboratuvar değeri yoktur; testin istenmemiş olması doktorun hastayı sağlıklı bulduğunu gösterir (MNAR).
- **Sensör ve IoT:** bağlantı kopmaları; interpolasyon ve forward fill.
- **Öneri sistemleri:** puanlanmamış ürünler; kullanıcılar sevmedikleri ürünleri daha az puanlar (MNAR).
- **Join'ler:** müşteri tablosu ile işlem tablosunu birleştirince işlemi olmayan müşteriler boş gelir. Burada boş, "eksik" değil **sıfır** demektir: doldurma değeri 0 olmalıdır.

## Python

```python
import numpy as np
import pandas as pd
from sklearn.experimental import enable_iterative_imputer  # noqa: F401
from sklearn.impute import SimpleImputer, KNNImputer, IterativeImputer
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier

# 1) Eksiklik özeti
df.isna().mean().sort_values(ascending=False)          # kolon bazında eksik oranı
df.assign(gelir_eksik=df["gelir"].isna()).groupby("gelir_eksik")[["yas", "limit"]].mean()  # MCAR mı?
df = df.replace({-1: np.nan, 999: np.nan, "?": np.nan})  # kodlanmış eksikleri NaN yap

# 2) Pipeline: numerik medyan + indicator, kategorik "missing" kategorisi
num = ["gelir", "yas", "limit"]; cat = ["meslek", "sehir"]
pre = ColumnTransformer([
    ("num", Pipeline([("imp", SimpleImputer(strategy="median", add_indicator=True)),
                      ("sc", StandardScaler())]), num),
    ("cat", Pipeline([("imp", SimpleImputer(strategy="constant", fill_value="missing")),
                      ("oh", OneHotEncoder(handle_unknown="ignore"))]), cat),
])
model = Pipeline([("pre", pre), ("clf", LogisticRegression(max_iter=1000))])
model.fit(X_train, y_train)          # medyanlar sadece train'den öğrenilir

# 3) kNN ve MICE
KNNImputer(n_neighbors=5).fit_transform(X_train_num_scaled)
IterativeImputer(max_iter=10, sample_posterior=True, random_state=0).fit_transform(X_train_num)
# sample_posterior=True: stochastic doldurma; farklı random_state'lerle m kez çalıştırmak = multiple imputation

# 4) Doldurma gerekmeyen model
HistGradientBoostingClassifier().fit(X_train_num, y_train)   # NaN'ları kendi işler

# 5) Zaman serisi
s.ffill()                       # önceki değerle
s.interpolate(method="time")    # zamana göre lineer
```

## Sık yapılan hatalar

- **Her zaman ortalamayla doldurmak:** MCAR değilse bias, her durumda varyans kaybı.
- **Eksikliğin bilgisini atmak:** missing indicator eklememek.
- **Doldurmayı split'ten önce bütün veride yapmak:** test medyanı train'e sızar.
- **"Eksik" ile "sıfır"ı karıştırmak:** işlemi olmayan müşterinin harcaması eksik değil, 0'dır.
- **Kodlanmış eksikleri görmemek:** −999 ile doldurulmuş bir yaş kolonu ortalamayı −200'e çeker.
- **MNAR'da doldurma yöntemine güvenmek:** en sofistike yöntem bile gözlenmeyen bir sebebi bulamaz; alan bilgisi ve veri toplama sürecine bak.

## Kendini test et

<details><summary><b>1. Bir ankette maaşını boş bırakanların oranı, en yüksek maaş grubunda %40, diğerlerinde %5. Bu hangi mekanizma? Ortalamayla doldurmak maaş ortalamasını nasıl etkiler?</b></summary>

Eksiklik **maaşın kendisine** bağlı: **MNAR**. Boşluklar ağırlıkla yüksek maaşlılardan geldiği için gözlenen değerlerin ortalaması gerçek ortalamadan düşüktür; ortalamayla doldurmak bu düşük değeri boşluklara yazar ve tahmin edilen ortalama **aşağı yanlı** kalır. Varyans da küçülür. Missing indicator ekle ve mümkünse başka kaynaktan (bordro, vergi verisi) doğrula.
</details>

<details><summary><b>2. Gelir değerleri 20, 30, ?, 50, ? (bin TL). Ortalamayla doldurursan yeni ortalama ve standart sapma ne olur? Gözlenen 3 değerin standart sapmasıyla karşılaştır.</b></summary>

Gözlenen ortalama $(20 + 30 + 50)/3 = 33{,}3$. Doldurulmuş seri: 20, 30, 33,3, 50, 33,3. Ortalama yine **33,3**. Gözlenen 3 değerin standart sapması: sapmalar −13,3, −3,3, 16,7; kareler toplamı $177{,}8 + 11{,}1 + 277{,}8 = 466{,}7$; $\sqrt{466{,}7/2} = 15{,}3$. Doldurulmuş 5 değerde kareler toplamı aynı (eklenenlerin sapması 0) ama $n-1 = 4$'e bölünür: $\sqrt{466{,}7/4} = $ **10,8**. Standart sapma 15,3'ten 10,8'e düştü; hiçbir yeni bilgi eklemeden veri "daha az değişken" görünüyor.
</details>

<details><summary><b>3. Bir müşteri tablosunu son 3 ayın işlem tablosuyla left join ettin. 12.000 müşterinin "toplam_harcama" kolonu boş geldi. Nasıl doldurursun?</b></summary>

Bunlar eksik değil: bu müşterilerin son 3 ayda **hiç işlemi yok**, toplam harcamaları **0**. Doğru doldurma 0'dır. Medyanla doldurmak işlem yapmayan müşterileri "ortalama harcayan" gibi gösterir. İstersen "işlem_yok" diye bir 0/1 kolonu da ekleyebilirsin.
</details>

<details><summary><b>4. Multiple imputation, $m = 4$: tahminler 10, 12, 11, 11; within variance'lar 1,0, 1,2, 0,8, 1,0. Birleşik tahmin ve standart hata nedir?</b></summary>

$\bar Q = 44/4 = $ **11**. $W = 4{,}0/4 = 1{,}0$. Sapmalar −1, 1, 0, 0; $B = (1 + 1 + 0 + 0)/3 = 0{,}667$. $T = 1{,}0 + (1 + 1/4) \times 0{,}667 = 1{,}0 + 0{,}833 = 1{,}833$. Standart hata $\sqrt{1{,}833} = $ **1,35**. Tek doldurmayla 1,0 olurdu: eksik değerlerden gelen belirsizlik standart hatayı %35 artırdı.
</details>

<details><summary><b>5. Bir ekip LightGBM modelinden önce bütün NaN'ları −999 ile dolduruyor. Bir de lojistik regression modeli var, ona da aynı veriyi veriyor. Ne söylersin?</b></summary>

LightGBM için −999 çoğu zaman zararsızdır (ağaç onu en uçtaki bir bölge olarak ayırır), ama gereksizdir: LightGBM NaN'ları kendisi işler ve default direction'ı öğrenir. **Lojistik regression için ise felakettir:** −999 gerçek bir sayı gibi davranır, katsayıları ve ölçeklemeyi bozar. Lojistik regression için medyanla doldur, missing indicator ekle, sonra ölçekle; hepsini bir pipeline içinde, sadece train'den öğrenerek yap.
</details>

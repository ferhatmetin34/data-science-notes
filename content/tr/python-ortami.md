## Neden bu konu?

Bu sitedeki bütün kod örnekleri Python ile yazıldı. Python data science'ın ortak dilidir. Bunun sebebi en hızlı dil olması değil; okunması kolay olması ve arkasında dev bir kütüphane ekosistemi olmasıdır. Bu konu, o ekosistemin haritasını çıkarır, düzgün bir çalışma ortamı kurmayı anlatır ve baştan sona ilk küçük projeni yaptırır.

> **Gerçek hayatta:** Python bir mutfak, kütüphaneler ise o mutfaktaki aletlerdir. Bıçağı (NumPy) her yemekte kullanırsın. Doğrama tahtası ve kaplar (pandas) malzemeyi düzenler. Fırın (scikit-learn) pişirir. Tabak sunumu (matplotlib) ise yemeği gösterir. Hepsini sıfırdan yapmana gerek yok; iyi bir aşçı hangi aletin ne işe yaradığını bilir.

## Ekosistemin haritası

| Kütüphane | Ne işe yarar | Bir cümlelik örnek |
|---|---|---|
| **NumPy** | Hızlı sayı dizileri ve matrix işlemleri | 1 milyon sayının ortalaması tek satırda |
| **pandas** | Tablo verisi: okumak, temizlemek, gruplamak, birleştirmek | Bir CSV'yi okuyup şehre göre satış toplamı |
| **matplotlib, seaborn** | Grafikler | Histogram, scatter plot, heatmap |
| **SciPy, statsmodels** | İstatistik testleri, klasik istatistik modelleri | t-test, ARIMA, regression özet tablosu |
| **scikit-learn** | Klasik ML: preprocessing, modeller, değerlendirme | Logistic regression, random forest, cross-validation |
| **XGBoost, LightGBM, CatBoost** | Güçlü gradient boosting | Tablo verisinde yarışmaları kazanan modeller |
| **PyTorch** (ya da TensorFlow, JAX) | Deep learning | Görüntü ve metin modelleri |
| **Jupyter** | Kod, grafik ve açıklamayı bir arada tutan defter | Keşifsel analiz |

### NumPy ve vectorization

Python'da bir listenin her elemanını tek tek dolaşmak yavaştır. NumPy aynı işlemi bütün diziye **bir kerede** uygular; arka planda C ile yazılmış hızlı kod çalışır. Buna **vectorization** denir ve genellikle 10 ila 100 kat hız kazandırır.

```python
import numpy as np
prices = np.array([120, 80, 250, 60])
prices * 1.2            # hepsine %20 zam, döngü yok
prices[prices > 100]    # 100'den pahalılar
prices.mean(), prices.std()
```

### pandas: tablolarla çalışmak

pandas'ın ana yapısı **DataFrame**'dir: sütunları olan bir tablo, Excel sayfasının programlanabilir hâli. Aşağıda en sık kullanılan işlemleri küçük bir tablo üzerinde deneyebilirsin.

<!-- sim:pandasplay -->

## Çalışma ortamı kurmak

Her projenin kendi **sanal ortamı** (virtual environment) olmalı. Yoksa bir projede güncellediğin kütüphane başka bir projeyi bozar.

> **Gerçek hayatta:** Her yemek için ayrı bir tencere kullanırsın. Aynı tencerede önce balık sonra sütlaç pişirirsen sütlacın tadı tuhaf olur. Sanal ortam, her projenin kendi tenceresidir.

Üç yaygın yol:

```bash
# 1) Python'un kendi venv'i
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install numpy pandas scikit-learn matplotlib jupyter
pip freeze > requirements.txt      # sürümleri kaydet

# 2) conda (özellikle derlenmiş bilimsel paketlerde kolay)
conda create -n ds python=3.12
conda activate ds
conda install numpy pandas scikit-learn

# 3) uv (çok hızlı, modern araç)
uv init myproject && cd myproject
uv add numpy pandas scikit-learn
uv run python train.py
```

## Jupyter ve script: hangisi ne zaman?

| Jupyter notebook | Python script (.py) |
|---|---|
| Keşif, deneme, grafik, sunum | Tekrar çalışacak kod: pipeline, eğitim, servis |
| Hücreler istediğin sırayla çalışır | Yukarıdan aşağıya, her seferinde aynı |
| Git'te farkları okumak zor | Git ile rahat sürüm kontrolü, test yazılabilir |

İyi bir alışkanlık: keşfi notebook'ta yap, işe yarayan kodu fonksiyonlara çevirip `.py` dosyalarına taşı.

### Notebook hijyeni

- **Restart & Run All:** teslim etmeden önce notebook'u baştan sona çalıştır. Hücreleri karışık sırada çalıştırdığında, silinmiş bir değişken hâlâ bellekte olabilir ve notebook başka birinde çalışmaz.
- **Random seed sabitle:** `random_state=42` gibi. Aynı kod aynı sonucu versin.
- **Mutlak yollar kullanma:** `C:\Users\ali\Desktop\data.csv` yerine projeye göre göreli yol.
- **Veriyi notebook'a gömme:** büyük çıktıları ve kişisel verileri Git'e gönderme.

## İlk uçtan uca mini proje

Gerçek bir veri seti: 569 hastadan alınmış meme dokusu örneklerinin 30 ölçümü ve tümörün iyi huylu (benign) mu kötü huylu (malignant) mu olduğu. Görev: ölçümlerden tanıyı tahmin etmek (binary classification).

```python
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import train_test_split
from sklearn.dummy import DummyClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, recall_score, confusion_matrix

# 1) Veriyi yükle ve bak
X, y = load_breast_cancer(return_X_y=True, as_frame=True)
print(X.shape)              # (569, 30)
print(y.mean())             # 0.63: %63 benign (1), %37 malignant (0)

# 2) Train / test ayır (test'e bir daha dokunmayacağız)
X_tr, X_te, y_tr, y_te = train_test_split(
    X, y, test_size=0.25, random_state=42, stratify=y)

# 3) Baseline: hep en sık sınıfı tahmin et
base = DummyClassifier(strategy="most_frequent").fit(X_tr, y_tr)
print(accuracy_score(y_te, base.predict(X_te)))      # 0.63

# 4) Gerçek model: ölçekleme + logistic regression, tek pipeline
model = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000))
model.fit(X_tr, y_tr)
pred = model.predict(X_te)

# 5) Değerlendir
print(accuracy_score(y_te, pred))                    # 0.986
print(recall_score(y_te, pred, pos_label=0))         # 0.98: malignant'ların %98'i yakalandı
print(confusion_matrix(y_te, pred))
```

Bu küçük proje, bütün sitenin iskeletidir: problemi tanımla, veriye bak, train/test ayır, bir baseline kur, model kur, doğru metric ile değerlendir. Baseline %63, model %98,6. Burada önemli metric sadece accuracy değil: kötü huylu bir tümörü kaçırmak (FN) çok daha pahalı olduğu için malignant sınıfının recall'ı ayrıca raporlandı.

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. "Benim bilgisayarımda çalışıyordu."**
- *Fark etme:* başka bir makinede `ModuleNotFoundError` ya da farklı sonuçlar; kütüphane sürümleri bilinmiyor.
- *Çözüm:* her projede sanal ortam; `requirements.txt` ya da `pyproject.toml` + lock dosyası; ileri seviyede Docker (MLOps bölümü).

**2. Notebook sırası bozuk.**
- *Fark etme:* hücre numaraları sıralı değil (5, 2, 9…); Restart & Run All hata veriyor.
- *Çözüm:* düzenli olarak Restart & Run All; tekrar kullanılan kodu fonksiyonlara taşı.

**3. Döngüyle yavaş kod.**
- *Fark etme:* bir DataFrame üzerinde `for` ya da `iterrows` ile dolaşmak dakikalar sürüyor.
- *Çözüm:* vectorized pandas/NumPy işlemleri (`df["a"] * 2`, `np.where`, `groupby`); gerçekten gerekiyorsa daha hızlı araçlar (Polars, DuckDB).

**4. pandas'ın "SettingWithCopyWarning" uyarısı ve sessiz değişiklikler.**
- *Fark etme:* bir alt tabloyu değiştirdiğinde ana tablo bazen değişiyor, bazen değişmiyor.
- *Çözüm:* filtrelenmiş bir alt tabloyu değiştireceksen `.copy()` ile kopyala; atamayı `df.loc[koşul, "sütun"] = değer` ile yap.

**5. Preprocessing'i train/test ayırmadan önce yapmak (leakage).**
- *Fark etme:* `StandardScaler().fit(X)` bütün veriye uygulanmış, sonra split yapılmış.
- *Çözüm:* preprocessing'i bir **Pipeline** içine koy; pipeline sadece train verisiyle fit edilir (yukarıdaki örnekteki gibi).

## Sık yapılan hatalar

- **Kütüphaneleri ezberlemeye çalışmak.** Dokümantasyonu okumayı ve küçük örneklerle denemeyi alışkanlık hâline getir.
- **Her şeyi tek bir dev notebook'ta yapmak.** Bölümlere ayır, fonksiyon yaz.
- **Baseline kurmadan model kurmak.** %95 accuracy etkileyici görünür, ta ki baseline'ın da %95 olduğunu görene kadar.

## Kendini test et

<details><summary><b>1. Bir tabloda her ürün fiyatına %18 KDV eklemek istiyorsun. Neden for döngüsü yerine df["fiyat"] * 1.18 yazmalısın?</b></summary>

Vectorization: işlem bütün sütuna bir kerede, hızlı C koduyla uygulanır. Hem daha kısa hem genellikle onlarca kat daha hızlıdır.
</details>

<details><summary><b>2. Arkadaşın senin notebook'unu çalıştırıyor ve "NameError: name 'df_clean' is not defined" alıyor. Sende çalışıyordu. Muhtemel sebep ne?</b></summary>

df_clean'i oluşturan hücreyi silmiş ya da değiştirmişsin ama değişken senin oturumunda bellekte kalmış. Restart & Run All ile bu hatayı teslimden önce yakalarsın.
</details>

<details><summary><b>3. Mini projede baseline'ın accuracy'si 0,63. Bu sayı neden önemli?</b></summary>

Model hiçbir şey öğrenmeden "hep benign" diyerek %63 alabiliyor. Modelin değeri, bu sayıyı ne kadar geçtiğiyle ölçülür (%98,6). Ayrıca baseline malignant hastaların hiçbirini yakalamıyor (recall = 0): accuracy tek başına yanıltıcıdır.
</details>

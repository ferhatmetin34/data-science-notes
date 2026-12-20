## Bir anket tablosuna bakalım

Kahve zinciri müşterilerine kısa bir anket yaptı. Sonuçlar bir tabloda:

| customer_id | şehir | beden | yaş | memnuniyet | aylık harcama | yorum |
|---|---|---|---|---|---|---|
| 1042 | İzmir | M | 34 | ★★★★☆ | 820 TL | "Latte harika ama sıra uzun" |
| 1043 | Ankara | L | 27 | ★★☆☆☆ | 150 TL | "Wifi çok yavaş" |
| 1044 | İzmir | S | 45 | ★★★★★ | 1.240 TL | – |

Hepsi "data" ama her sütunla yapabileceğin şeyler farklı. İki yaşın ortalamasını almak anlamlı; iki şehrin ortalamasını almak saçma. `customer_id` sayı gibi görünüyor ama 1042 ile 1043'ü toplamanın bir anlamı yok. **Data type**'ı doğru tanımak, hangi grafiği çizeceğini, hangi istatistiği hesaplayacağını ve modele data'yı nasıl vereceğini belirler.

## Structured ve unstructured data

- **Structured data:** satır ve sütunlardan oluşan tablolar. Her satır bir gözlem (bir müşteri), her sütun bir özellik (**feature**). Klasik ML'in çoğu bunun üzerinde çalışır.
- **Unstructured data:** metin, resim, ses, video. Yukarıdaki `yorum` sütunu buna örnek. Modelin kullanabilmesi için önce sayılara çevrilmesi gerekir (ileride **embedding** konusunda göreceğiz).
- **Semi-structured data:** JSON, log dosyaları gibi düzeni olan ama sabit bir tabloya oturmayan data.

## Categorical ve numerical

İlk ayrım basit: değer bir **kategori** mi, yoksa bir **ölçüm** mü?

- **Categorical (qualitative):** şehir, beden, kan grubu. Değerler gruplardır.
- **Numerical (quantitative):** yaş, harcama, sıcaklık. Değerler sayısal büyüklüklerdir.
  - **Discrete:** sayılabilir değerler alır. Sepetteki ürün sayısı 3 veya 4 olur, 3,7 olmaz.
  - **Continuous:** iki değer arasında sonsuz değer alabilir. Boy 172,4 cm de olabilir 172,41 cm de; sınırı sadece ölçüm aletinin hassasiyeti belirler.

## Measurement scales: dört basamaklı merdiven

Psikolog Stanley Stevens'ın 1946'da önerdiği sınıflandırma, bir değişkenle hangi işlemleri yapabileceğini söyler. Her basamak bir öncekinin her şeyini yapar ve bir işlem ekler:

<!-- fig:ladder -->

- **Nominal:** sadece eşit mi, farklı mı? (İzmir ≠ Ankara)
- **Ordinal:** sıralanabilir ama aralıklar eşit değil. L > M kesin, ama "L ile M arası, M ile S arası kadar mı?" sorusunun cevabı yok.
- **Interval:** aralıklar eşit ama sıfır keyfi. 10°C'den 20°C'ye çıkmak, 20°C'den 30°C'ye çıkmakla aynı artış. Ama 0°C "sıcaklık yok" demek değil, bu yüzden 20°C, 10°C'nin iki katı sıcak **değildir**.
- **Ratio:** gerçek bir sıfır var. 0 TL gerçekten "hiç para yok" demek, bu yüzden 1.240 TL, 620 TL'nin iki katıdır.

Şimdi sıra sende:

<!-- sim -->

## Neden önemli?

Scale, hangi özet istatistiği ve hangi model hazırlığını kullanacağını belirler:

| Scale | Merkezi özetlemek için | Uygun grafik | Modele verirken |
|---|---|---|---|
| Nominal | Mode (en sık değer) | Bar chart | One-hot encoding |
| Ordinal | Median, mode | Sıralı bar chart | Ordinal encoding (sırayı koruyarak) |
| Interval | Mean, median | Histogram, boxplot | Olduğu gibi, gerekirse scaling |
| Ratio | Mean, median, geometric mean | Histogram, boxplot | Olduğu gibi, gerekirse log transform |

Klasik hata: nominal bir değişkeni (örneğin şehirleri 1, 2, 3 diye) sayıya çevirip modele vermek. Model bunu "Ankara (2), İzmir'in (1) iki katı" gibi yorumlar ve olmayan bir sıra uydurur.

```python
import pandas as pd

df = pd.DataFrame({
    "sehir": ["İzmir", "Ankara", "İzmir"],
    "beden": ["M", "L", "S"],
    "yas": [34, 27, 45],
})
df["sehir"] = df["sehir"].astype("category")                        # nominal
df["beden"] = pd.Categorical(df["beden"], categories=["S", "M", "L"],
                             ordered=True)                          # ordinal
print(df.dtypes)
print(df["beden"].max())   # 'L': sıra bilgisi korundu
```

## Kendini test et

<details><summary><b>1. Kredi skoru (300-900) hangi scale?</b></summary>

Pratikte interval gibi kullanılır: aralıklar anlamlı ama 0 diye bir skor yok ve 800, 400'ün "iki katı güvenilir" demek değil.
</details>

<details><summary><b>2. Bir yorum metninin uzunluğu (karakter sayısı) hangi tür?</b></summary>

Numerical, discrete ve ratio. Metnin kendisi unstructured, ama ondan türettiğin karakter sayısı düzgün bir sayısal feature.
</details>

<details><summary><b>3. Memnuniyet yıldızlarının ortalamasını almak yanlış mı?</b></summary>

Teknik olarak ordinal olduğu için tartışmalı, ama pratikte çok yapılır. Güvenli yol median ve dağılımı (kaç kişi 1, kaç kişi 5 verdi) birlikte göstermektir.
</details>

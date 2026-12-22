## Neden bu konu?

Bir data set'te 50 sütun olması, 50 farklı bilgi olduğu anlamına gelmez. Bazı sütunlar diğerlerinin kopyası ya da karışımı olabilir. "Bu data aslında kaç boyutlu?", "hangi sütunlar gereksiz?", "model bu feature'larla neleri öğrenebilir, neleri asla öğrenemez?" soruları **vector space** dilinin soruları. Span, basis, dimension ve rank bu dilin kelimeleri; PCA, multicollinearity ve recommendation system'ler bu kelimelerle anlatılır.

## Span: karıştırarak nerelere ulaşabilirim?

Elindeki vector'leri sayılarla çarpıp toplamaya **linear combination** denir: $\alpha u + \beta v$. Bütün $\alpha, \beta$ değerleriyle ulaşabildiğin noktaların kümesi bu vector'lerin **span**'ıdır.

- Tek bir vector'ün span'ı bir **doğrudur**.
- Farklı yönlere bakan iki vector'ün span'ı bir **düzlemdir**.
- Aynı doğrultudaki iki vector'ün span'ı hâlâ bir **doğrudur**: ikincisi yeni bir yön getirmez.

<!-- sim:span -->

## Linear independence, basis ve dimension

Bir grup vector'den hiçbiri diğerlerinin karışımı olarak yazılamıyorsa bu vector'ler **linearly independent**'tır. Yazılabiliyorsa biri gereksizdir; onu atmak span'ı değiştirmez.

Bir uzayı kaplayan (span eden) ve hiç gereksiz eleman içermeyen vector grubuna **basis** denir. Basis'teki vector sayısı uzayın **dimension**'ıdır. Düzlemin dimension'ı 2'dir: hangi basis'i seçersen seç, her zaman tam 2 vector gerekir.

<!-- fig:rgbspan -->

> **Gerçek hayatta:** Bir tarif defterinde "muzlu süt" ve "çilekli süt" tarifleri varsa, "muzlu çilekli süt" yeni bir malzeme değil, ikisinin karışımıdır. Mutfağın gerçek "basis"i süt, muz ve çilektir. Bir mağazanın satış tablosunda "toplam ciro", "kart cirosu" ve "nakit ciro" sütunları birlikte bulunuyorsa toplam = kart + nakit olduğu için üç sütun ama iki boyut vardır.

## Rank: bir matrix'in "gerçek" boyutu

Bir matrix'in **rank**'ı, sütunlarından kaç tanesinin bağımsız olduğudur. Aynı zamanda sütunların span'ının (column space) dimension'ıdır. İlginç bir gerçek: bağımsız satır sayısı ile bağımsız sütun sayısı her zaman eşittir.

- $m \times n$ bir matrix'in rank'ı en fazla $\min(m, n)$ olabilir.
- Rank = sütun sayısı ise matrix **full column rank**'tır: bilgi kaybı yok.
- Rank daha küçükse bazı sütunlar gereksizdir.

## Dört temel alt uzay (four fundamental subspaces)

Her $A$ matrix'i, iki tanesi girdi tarafında, iki tanesi çıktı tarafında dört uzayı beraberinde getirir. İkisi ML'de özellikle önemlidir:

- **Column space** $C(A)$: $Ax$'in alabileceği bütün değerler. Regression'da bu, modelin **üretebileceği bütün tahminler** demektir. Gerçek $y$ bu uzayın dışındaysa (hep öyledir) model onu tam tutturamaz; en yakın noktayı bulur (least squares, sonraki konular).
- **Null space** $N(A)$: $Ax = 0$ yapan bütün $x$'ler. Regression'da bu, **tahminleri hiç değiştirmeyen coefficient değişiklikleri** demektir. Null space sıfırdan büyükse coefficient'ler tek bir değere oturmaz.

Diğer ikisi, row space ve left null space, bunların "transpose" karşılıklarıdır. Hepsini bağlayan cümle **rank-nullity theorem**:

$$\text{rank}(A) + \dim N(A) = n \;(\text{sütun sayısı})$$

- $\text{rank}(A)$: $A$'nın gerçekten yeni yön katan (bağımsız) sütun sayısı.
- $N(A)$: null space, yani $Ax = 0$ yapan bütün $x$ vector'lerinin kümesi; $\dim N(A)$ onun boyutu.
- $n$: $A$'nın sütun sayısı, yani bilinmeyen sayısı.

Her sütun ya yeni bir yön katar (rank'a sayılır) ya da gereksizdir (null space'e bir boyut ekler).

> **Gerçek hayatta:** Bir ev fiyatı modelinde hem "m²" hem "ft²" sütunu varsa, m² coefficient'ini 10,76 artırıp ft² coefficient'ini 1 azaltmak tahminleri **hiç değiştirmez**. Bu değişim null space'tedir. Model "m²'nin etkisi 5.000 TL" de diyebilir, "−3.000 TL" de; ikisi de aynı tahminleri verir. Coefficient'lerin anlamsızlaşması (multicollinearity) tam olarak bu.

## Change of basis: aynı şeyi başka koordinatlarla anlatmak

Aynı nokta farklı basis'lerle farklı sayılarla anlatılır. İstanbul'da bir adresi "enlem-boylam" ile de, "şu caddeden 300 m kuzey, 200 m doğu" ile de verebilirsin. Nokta aynı, koordinatlar farklı.

ML'deki pek çok yöntem aslında akıllıca seçilmiş bir **basis değişimi**dir:

- **PCA:** data'yı, en çok varyansın olduğu yönlerden oluşan bir basis'e taşır. İlk birkaç koordinat bilginin çoğunu taşır.
- **Fourier transform:** bir sinyali "zaman" basis'inden "frekans" basis'ine taşır. Sesteki gürültüyü frekans koordinatlarında silmek çok daha kolaydır.
- **Embedding'ler:** kelimeleri, anlamı yakalayan bir basis'te temsil eder.

Matematikte basis değişimi bir matrix çarpımıdır: yeni basis vector'lerini sütun olarak koyduğun $B$ matrix'i ile $x_{\text{yeni}} = B^{-1} x$.

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**Gereksiz (linearly dependent) feature'lar.**

- *Nasıl anlarım?* `np.linalg.matrix_rank(X)` sütun sayısından küçük; regression coefficient'leri mantıksız büyük ve zıt işaretli; standart hataları devasa. Tam bağımlılık yoksa ama yakınsa SVD'nin en küçük singular value'ları sıfıra çok yakın; VIF (variance inflation factor) yüksek.
- *Nasıl çözerim?* Bilinen ilişkileri temizle (toplam = parçaların toplamı ise toplamı at; one-hot encoding'de bir kategoriyi düşür: `drop='first'`). Ridge regularization null space'teki belirsizliği "en küçük coefficient" lehine çözer. PCA ile bağımsız component'lere geç.

**Eksik bilgi (column space dar).**

- *Nasıl anlarım?* Model training data'da bile kötü (underfitting); residual'larda net bir desen kalıyor.
- *Nasıl çözerim?* Yeni bilgi taşıyan feature ekle (yeni bir yön). Mevcut feature'ların karışımları span'ı genişletmez; ama nonlinear dönüşümler (kare, etkileşim terimi) yeni yönler açar.

## Python

```python
import numpy as np
from scipy.linalg import null_space

# Satış tablosu: toplam = kart + nakit
X = np.array([[100, 60, 40],
              [250, 200, 50],
              [180, 80, 100],
              [90, 30, 60]], dtype=float)
np.linalg.matrix_rank(X)        # 2: üç sütun, iki boyut
null_space(X)                    # ~[0.58, -0.58, -0.58]: toplam - kart - nakit = 0

# Tek bağımsız sütun setini SVD ile görmek
U, s, Vt = np.linalg.svd(X)
s                                # son singular value ~0 -> gereksiz bir yön var

# One-hot encoding'de "dummy variable trap"
import pandas as pd
df = pd.DataFrame({'sehir': ['Ist', 'Ank', 'Izm', 'Ist']})
pd.get_dummies(df, drop_first=True)     # intercept ile birlikte rank'ı korur

# Change of basis: yeni basis vector'leri sütunlarda
B = np.array([[1., 1], [1, -1]])
x = np.array([3., 1])
np.linalg.solve(B, x)            # yeni koordinatlar: [2, 1] -> 2*b1 + 1*b2 = x
```

## Sık yapılan hatalar

- **Sütun sayısını bilgi miktarı sanmak.** 200 sütunlu bir tablonun rank'ı 40 olabilir. SVD'ye ya da PCA'nın explained variance grafiğine bak.
- **One-hot encoding'de bütün kategorileri tutup intercept de eklemek.** Kategori sütunlarının toplamı her satırda 1'dir, yani intercept sütununa eşittir: tam bağımlılık. `drop_first=True` ya da regularization kullan.
- **Multicollinearity varken coefficient'leri tek tek yorumlamak.** Null space sıfır değilse coefficient'ler tek başına anlamlı değildir; tahminler yine de doğru olabilir.
- **Karışım feature'larının yeni bilgi getirdiğini sanmak.** "a + b" sütununu eklemek rank'ı artırmaz. Linear model için yeni bilgi, yeni bir yön demektir.

## Kendini test et

<details><summary><b>1. [1, 2], [2, 4] ve [3, 6] vector'lerinin span'ı nedir? Rank kaçtır?</b></summary>

Üçü de [1, 2]'nin katı. Span, [1, 2] doğrultusundaki doğru; rank 1.
</details>

<details><summary><b>2. 6 sütunlu bir X matrix'inin rank'ı 4. Null space'in boyutu kaçtır ve regression için ne anlama gelir?</b></summary>

Rank-nullity: 6 − 4 = 2. Tahminleri hiç değiştirmeyen iki bağımsız coefficient değişikliği yönü var; coefficient'ler tek bir değere oturmaz. İki gereksiz sütunu bul ya da regularization kullan.
</details>

<details><summary><b>3. Bir ürün tablosunda "fiyat", "KDV" (fiyatın %20'si) ve "KDV dahil fiyat" sütunları var. Kaç boyut var?</b></summary>

Bir. KDV = 0,2 × fiyat, KDV dahil = 1,2 × fiyat. Üç sütun aynı doğrultuda; rank 1.
</details>

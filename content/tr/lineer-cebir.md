## Neden linear algebra?

Bir önceki bölümdeki müşteri tablosunu hatırla. Bilgisayar o tabloyu satır ve sütunlardan oluşan bir sayı bloğu olarak görür. Linear algebra, bu sayı bloklarıyla nasıl çalışılacağını anlatan dildir. Recommendation system'ler, PCA, linear regression, neural network'ler: hepsinin içinde aynı birkaç işlem döner.

Bu konuda iki fikri oturtacağız: **vector** bir şeyi tarif eden sayı listesidir, **matrix** ise vector'leri dönüştüren bir makinedir.

## Vector: bir satır, bir nokta, bir ok

Her müşteriyi iki sayıyla tarif edelim: yaş ve aylık harcama. Ayşe = [34, 820]. Bu iki sayılık listeye **vector** denir. Aynı vector'ü bir grafikte nokta olarak ya da orijinden o noktaya çizilmiş bir ok olarak da düşünebilirsin:

<!-- fig:rowvec -->

Gerçek hayatta bir müşterinin 2 değil 200 feature'ı olur. 200 boyutlu uzayı hayal edemeyiz ama matematiği 2 boyuttakiyle birebir aynıdır. Bu yüzden her şeyi 2 boyutta sezip sonra genelleştireceğiz.

## Vector'lerle üç temel işlem

**Toplama:** uç uca ekle. $[3, 1] + [1, 2] = [4, 3]$. Geometrik olarak paralelkenarın köşegeni.

> **Gerçek hayatta:** Kadıköy şubesi pazartesi [40 latte, 25 cappuccino], salı [35, 30] sattı. İki günün toplamı vector toplamıdır: [75, 55]. Bir navigasyon uygulaması da "300 m kuzey, sonra 400 m doğu" yürüyüşünü iki vector'ün toplamı olarak hesaplar; kuş uçuşu mesafe toplam vector'ün uzunluğu, 500 m.

**Scalar ile çarpma:** uzat veya kısalt. $2 \cdot [3, 1] = [6, 2]$. Yön aynı, uzunluk iki katı. Negatif sayıyla çarparsan yön döner.

> **Gerçek hayatta:** Menüdeki fiyatlar [95, 110, 70] TL. Bütün fiyatlara %10 zam gelince yeni fiyat vector'ü $1{,}1 \cdot [95, 110, 70] = [104{,}5;\ 121;\ 77]$ olur. Fiyatları dolara çevirmek de bir scalar ile çarpmaktır: her eleman aynı kurla çarpılır, oranlar değişmez.

**Dot product (iç çarpım):** iki vector'den tek bir sayı üretir:

$$a \cdot b = a_1 b_1 + a_2 b_2 = \lVert a \rVert\, \lVert b \rVert \cos\theta$$

- $a, b$: iki vector; $a_1, a_2$ ve $b_1, b_2$ onların bileşenleri (koordinatları).
- $\lVert a \rVert$: $a$'nın uzunluğu, $\sqrt{a_1^2 + a_2^2}$.
- $\theta$: iki vector arasındaki açı.

Bu sayı iki vector'ün **ne kadar aynı yöne baktığını** söyler. Aynı yöne bakıyorlarsa büyük ve pozitif, dikseler sıfır, zıtlarsa negatif olur.

Kulağa soyut gelse de dot product'ı her gün kullanıyorsun:

<!-- fig:cart -->

> **Gerçek hayatta:** Dönem notun da bir dot product: ağırlıklar [0,3; 0,3; 0,4] (vize, ödev, final) ile notlar [70, 90, 60] çarpılıp toplanır: $0{,}3\cdot70 + 0{,}3\cdot90 + 0{,}4\cdot60 = 72$. Bir linear regression modelinin tahmini de tam olarak budur: katsayılar vector'ü · feature'lar vector'ü.

**Norm (uzunluk):** $\lVert a \rVert = \sqrt{a_1^2 + a_2^2}$, Pisagor teoremi. İki nokta arasındaki **Euclidean distance** ise farklarının uzunluğudur: $\lVert a - b \rVert$.

> **Gerçek hayatta:** Bir emlak sitesi "bu eve en çok benzeyen evler" listesini çıkarırken her evi [metrekare, oda sayısı, bina yaşı] vector'ü olarak tutar ve aradığın eve olan distance'ı en küçük evleri gösterir. k-NN algoritması tam olarak bunu yapar.

Şimdi kendin dene. Okların uçlarını sürükle:

<!-- sim:vectors -->

### Cosine similarity: bir recommendation system'in kalbi

Dot product'ı uzunluklara bölersek sadece açı kalır:

$$\text{cosine similarity}(a, b) = \frac{a \cdot b}{\lVert a \rVert\, \lVert b \rVert} \in [-1, 1]$$

- Pay $a \cdot b$ dot product, payda iki vector'ün uzunluklarının çarpımıdır. Sonuç $\cos\theta$'ya eşittir.
- $\in [-1, 1]$: sonuç her zaman $-1$ ile $1$ arasındadır: 1 aynı yön, 0 dik, $-1$ tam zıt yön.

İki kullanıcının film puanlarını vector olarak düşün. Biri her filme cömertçe puan veriyor (uzun vector), diğeri tutumlu (kısa vector) ama ikisi de aynı filmleri seviyor. Uzunlukları farklı, yönleri aynı: cosine similarity ≈ 1. Netflix ya da Spotify'ın "bunu sevenler şunu da sevdi" mantığının temelinde bu basit hesap var. Metinlerin benzerliği (**embedding**'ler) de aynı şekilde ölçülür.

## Matrix: vector'leri dönüştüren makine

Bir **matrix**, bir vector'ü alıp başka bir vector veren bir kuraldır. En kolay hâli bir tablo olarak düşünmek:

<!-- fig:recipe -->

Matematik olarak:

$$\begin{bmatrix} a & b \\ c & d \end{bmatrix} \begin{bmatrix} x \\ y \end{bmatrix} = \begin{bmatrix} ax + by \\ cx + dy \end{bmatrix}$$

- $a, b, c, d$: matrix'in dört sayısı; $[a, c]$ birinci sütun, $[b, d]$ ikinci sütun.
- $x, y$: dönüştürülen noktanın koordinatları; sağdaki vector o noktanın yeni yeridir.

İşin sırrı şu: bir matrix'in ne yaptığını anlamak için sadece iki noktaya bakmak yeter. $i = [1, 0]$ birinci sütuna $[a, c]$, $j = [0, 1]$ ikinci sütuna $[b, d]$ gider. Geri kalan her nokta bu ikisinin kombinasyonu olduğu için, onlar da aynı şekilde taşınır. Matrix'in **sütunları, eksenlerin yeni yeridir.**

<!-- sim:matrix -->

> **Gerçek hayatta:** Telefonunda bir fotoğrafı döndürdüğünde, yakınlaştırdığında ya da "perspektif düzelt" dediğinde, her pikselin koordinatı bir matrix ile çarpılır. Bir oyunda karakterin dönmesi, haritada yakınlaştırma da aynı işlemdir. Determinant da burada somut: haritayı 2 kat büyütürsen (her eksende 2) alanlar 4 kat büyür, determinant = 4.

Simulation'dan çıkan dersler:

- **Scale** eksenleri uzatır, **rotate** döndürür, **shear** yamultur, **reflect** aynalar.
- **Determinant** alanların kaç katına çıktığıdır. Negatifse uzay ters yüz olmuştur.
- **Determinant = 0** ise düzlem bir doğruya ezilir. İki farklı nokta aynı yere düşer, yani hangisinden geldiğini bilemezsin: matrix'in **inverse**'ü yoktur.

## Rank, linear independence ve inverse

Bu üç kavram aynı sorunun farklı yüzleri: *matrix bilgi kaybediyor mu?*

- **Linear independence:** sütunlardan hiçbiri diğerlerinin kombinasyonu olarak yazılamıyorsa sütunlar bağımsızdır. Simulation'daki "singular" örnekte ikinci sütun $[2, 1]$, birincinin $[1, 0{,}5]$ tam iki katı: bağımsız değiller.
- **Rank:** bağımsız sütun sayısı, yani dönüşümden sonra kalan boyut sayısı. Düzlem bir doğruya ezildiyse rank 1.
- **Inverse ($A^{-1}$):** dönüşümü geri alan matrix, $A^{-1}A = I$. Sadece kare ve **full rank** matrix'lerin inverse'ü vardır.

Bunun ML'deki karşılığı somut: bir tabloda `fiyat_TL` ve `fiyat_USD` sütunları birlikte varsa, biri diğerinin sabit katıdır. Sütunlar linearly dependent olur, linear regression'ın çözümünde inverse alınması gereken matrix tekilleşir ve katsayılar anlamsızlaşır. Buna **multicollinearity** denir, regression bölümünde tekrar karşılaşacağız.

## Matrix çarpımı: dönüşümleri art arda uygulamak

$AB$ çarpımı "önce $B$'yi uygula, sonra $A$'yı" demektir. Bu yüzden genelde $AB \neq BA$: önce döndürüp sonra yamultmak, önce yamultup sonra döndürmekle aynı sonucu vermez. Bir neural network'ün katmanları da tam olarak art arda uygulanan matrix çarpımlarıdır (araya bir nonlinearity girer, onu deep learning bölümünde göreceğiz).

```python
import numpy as np

a = np.array([3, 1]); b = np.array([1, 2.5])
a @ b                                   # dot product: 5.5
np.linalg.norm(a - b)                   # Euclidean distance
a @ b / (np.linalg.norm(a) * np.linalg.norm(b))   # cosine similarity

A = np.array([[1, 1],
              [0, 1]])                  # shear
A @ np.array([2, 1])                    # [3, 1]
np.linalg.det(A)                        # 1.0: alan korunuyor
np.linalg.inv(A)                        # geri alan matrix

S = np.array([[1, 2], [0.5, 1]])
np.linalg.matrix_rank(S)                # 1: singular, inverse yok
```

## Kendini test et

<details><summary><b>1. [2, 3] ile [−3, 2] vector'lerinin dot product'ı kaç, bu ne anlama geliyor?</b></summary>

$2 \cdot (-3) + 3 \cdot 2 = 0$. Vector'ler birbirine dik.
</details>

<details><summary><b>2. Determinant'ı 3 olan bir matrix, alanı 2 olan bir şekli neye dönüştürür?</b></summary>

Alanı 6 olan bir şekle. Determinant alanları çarpan katsayıdır.
</details>

<details><summary><b>3. Bir tabloda `boy_cm` ve `boy_m` sütunları birlikte var. Linear algebra açısından sorun ne?</b></summary>

İki sütun linearly dependent (biri diğerinin 100 katı). Matrix full rank değil, inverse alınması gereken yerde hesap çöker ya da sonuçlar kararsız olur. Sütunlardan birini çıkarmak gerekir.
</details>

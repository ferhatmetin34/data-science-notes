## Neden bu konu?

Determinant, bir kare matrix'i tek bir sayıya indirir ve o sayı çok şey söyler: matrix alanları ve hacimleri kaç katına çıkarıyor, uzayı ters yüz ediyor mu, en önemlisi **geri alınabilir mi**? Determinant sıfırsa matrix bir boyutu ezip yok etmiştir; o bilgi bir daha geri gelmez.

ML'de determinant'ı daha çok dolaylı olarak görürsün: multivariate normal dağılımın formülünde, bir değişken dönüşümünde olasılık yoğunluğunun nasıl değiştiğinde (Jacobian), modellerin likelihood hesaplarında.

## Alan ve hacim çarpanı

2×2 bir matrix'in iki sütununu iki ok olarak çiz. Oluşan paralelkenarın alanı determinant'tır:

$$\det \begin{bmatrix} a & b \\ c & d \end{bmatrix} = ad - bc$$

- $a, b, c, d$: matrix'in sayıları; birinci ok (sütun) $(a, c)$, ikinci ok $(b, d)$.
- $ad - bc$: iki okun oluşturduğu paralelkenarın alanı; eksi çıkarsa matrix şekli ters çevirmiştir.

3×3 bir matrix'te üç sütun bir paralel yüzlü (eğik kutu) oluşturur; determinant onun hacmidir. Daha yüksek boyutta da aynı fikir: "birim küpün hacmi kaç katına çıktı?"

<!-- sim:det2 -->

> **Gerçek hayatta:** Telefonda bir haritayı iki parmakla 3 kat büyüttüğünde her yön 3 kat uzar; matrix $\begin{bmatrix} 3 & 0 \\ 0 & 3 \end{bmatrix}$, determinant'ı 9. Ekranda bir mahallenin kapladığı alan 9 katına çıkar. Bir fotoğrafı yatayda 2 kat germek (determinant 2) alanları 2 katına çıkarır; aynalamak (determinant −1) alanı değiştirmez ama sağ ile solu değiştirir.

## İşaret: yönelim

Determinant negatifse dönüşüm uzayı **ters yüz eder**: saat yönünün tersindeki bir sıralama saat yönüne döner, sol el sağ ele dönüşür. Mutlak değer hâlâ alan çarpanıdır.

## Determinant'ın kuralları

Hesaplamadan sonuç çıkarmayı sağlayan birkaç kural:

| Kural | Anlamı |
|---|---|
| $\det(I) = 1$ | Hiçbir şey yapmayan dönüşüm alanı değiştirmez |
| İki satırı (ya da sütunu) değiştirmek işareti çevirir | Sıralama tersine döner |
| Bir satırı $k$ ile çarpmak determinant'ı $k$ ile çarpar | Bir yönü $k$ kat uzatmak alanı $k$ kat büyütür |
| Bir satıra başka bir satırın katını eklemek determinant'ı değiştirmez | Shear alanı korur. Gaussian elimination bu yüzden determinant'ı bozmaz |
| $\det(AB) = \det(A)\det(B)$ | Art arda iki dönüşümün alan çarpanları çarpılır |
| $\det(A^{-1}) = 1 / \det(A)$ | Geri almak, büyütmeyi geri küçültür |
| $\det(A^T) = \det(A)$ | Satırlar ve sütunlar eşit söz sahibi |
| Üçgen matrix'te determinant = köşegenin çarpımı | Eliminasyondan sonra determinant'ı okumak kolay |
| $\det(A) = \lambda_1 \lambda_2 \cdots \lambda_n$ | Eigenvalue'ların çarpımı |

Bilgisayarlar büyük bir matrix'in determinant'ını cofactor açılımıyla değil, LU decomposition ile hesaplar: eliminasyonla üçgen matrix'e indir, köşegeni çarp, satır değişimi sayısına göre işareti düzelt. Cofactor açılımı $n!$ işlem ister; 20×20 bir matrix için bu, 2,4 kentilyon işlem demek.

## Determinant = 0: geri dönüşü olmayan kayıp

Determinant sıfırsa sütunlar linearly dependent'tır, matrix singular'dır, inverse yoktur ve $Ax = b$ ya çözümsüzdür ya da sonsuz çözümlüdür. Önceki iki konunun bütün "kötü haberleri" tek bir sayıda toplanır.

**Örnek:** $A = \begin{bmatrix} 2 & 4 \\ 1 & 2 \end{bmatrix}$, $\det A = 2 \cdot 2 - 4 \cdot 1 = 0$. İkinci sütun birincinin tam 2 katı; düzlem bir doğruya eziliyor.

<!-- fig:shoelace -->

> **Gerçek hayatta:** Kadastroda bir arsanın alanı, köşelerinin koordinatlarından tam bu formülle hesaplanır: komşu her köşe çifti için küçük bir 2×2 determinant, hepsinin toplamının yarısı. Bilgisayar grafiklerinde bir üçgenin ekrana dönük mü arkası mı dönük olduğuna da determinant'ın işaretiyle karar verilir (back-face culling): oyunlarda görünmeyen yüzlerin çizilmemesi bu sayede.

## ML'de determinant nerede?

- **Multivariate normal dağılım:** yoğunluk formülünde $|\Sigma|^{-1/2}$ vardır. $\det \Sigma$, data bulutunun "hacmidir"; değişkenler güçlü korelasyonluysa bulut incelir ve determinant küçülür.
- **Değişken dönüşümü (Jacobian determinant):** bir rastgele değişkeni dönüştürdüğünde yoğunluk, dönüşümün alanları ne kadar gerdiğine göre düzeltilir. **Normalizing flow** modelleri bu düzeltmeyi her katmanda hesaplar.
- **Gaussian process ve Bayesian modellerde log-likelihood:** $\log \det$ terimi modelin karmaşıklığını cezalandırır.

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**Determinant'ı "neredeyse singular mı?" testi olarak kullanmak.**

- *Sorun:* Determinant ölçeğe çok duyarlıdır. 100×100 birim matrix'i 0,1 ile çarparsan determinant $10^{-100}$ olur ama matrix kusursuzdur. Tersine, determinant'ı büyük bir matrix kötü koşullu olabilir.
- *Nasıl anlarım?* Determinant'ı çok küçük ya da çok büyük çıkan bir matrix gördüğünde hemen karar verme.
- *Nasıl çözerim?* "Singular'a ne kadar yakın?" sorusu için **condition number** (`np.linalg.cond`) ya da en küçük singular value'ya bak; rank için `matrix_rank`.

**Büyük matrix'lerde overflow / underflow.**

- *Nasıl anlarım?* `np.linalg.det` `inf` ya da `0.0` döner.
- *Nasıl çözerim?* `np.linalg.slogdet` kullan: işareti ve determinant'ın logaritmasını ayrı döner. Likelihood hesaplarında zaten log-determinant gerekir.

## Python

```python
import numpy as np

A = np.array([[3., 1], [1, 2]])
np.linalg.det(A)                    # 5.0: alanlar 5 katına çıkar

S = np.array([[2., 4], [1, 2]])
np.linalg.det(S)                    # 0.0: singular

# Kurallar
B = np.array([[0., -1], [1, 0]])    # 90° rotasyon, det = 1
np.isclose(np.linalg.det(A @ B), np.linalg.det(A) * np.linalg.det(B))   # True
np.prod(np.linalg.eigvals(A))       # 5.0: eigenvalue'ların çarpımı

# Determinant ölçeğe duyarlıdır: singular'lık testi DEĞİL
I = np.eye(100) * 0.1
np.linalg.det(I), np.linalg.cond(I) # 1e-100 ama cond = 1 (kusursuz)

# Büyük matrix'ler için log-determinant
sign, logdet = np.linalg.slogdet(np.eye(500) * 3)
sign, logdet                        # 1.0, 500*log(3) ≈ 549.3

# Arsa alanı (shoelace)
P = np.array([[1, 1], [8, .5], [9, 6], [4, 8], [.5, 5]])
0.5 * abs(sum(np.linalg.det(np.array([P[i], P[(i+1) % len(P)]])) for i in range(len(P))))
```

## Sık yapılan hatalar

- **Determinant'ı ezberlenmiş bir formül olarak görmek.** Anlamı "alan/hacim çarpanı"dır; kuralların çoğu bu anlamdan doğrudan çıkar.
- **Küçük determinant = neredeyse singular sanmak.** Ölçeğe bağlıdır. Condition number kullan.
- **Kare olmayan matrix'in determinant'ını aramak.** Determinant sadece kare matrix'ler için tanımlıdır. Dikdörtgen matrix için soru rank ya da singular value'lardır.
- **Büyük matrix'lerde `det` kullanmak.** Taşma olur. `slogdet` kullan.

## Kendini test et

<details><summary><b>1. det(A) = 3 ve det(B) = −2 ise det(AB), det(A⁻¹) ve det(2A) (A 2×2) nedir?</b></summary>

$\det(AB) = 3 \cdot (-2) = -6$. $\det(A^{-1}) = 1/3$. $\det(2A) = 2^2 \cdot 3 = 12$: her satır 2 ile çarpılıyor, iki satır var.
</details>

<details><summary><b>2. Köşeleri (0, 0), (4, 0) ve (0, 3) olan üçgenin alanını determinant ile bul.</b></summary>

Alan = ½ |det [[4, 0], [0, 3]]| = ½ · 12 = 6.
</details>

<details><summary><b>3. Bir matrix'in eigenvalue'ları 2, 0,5 ve 0. Determinant'ı nedir, inverse'ü var mı?</b></summary>

Determinant = 2 · 0,5 · 0 = 0. Inverse yok: bir yön tamamen eziliyor.
</details>

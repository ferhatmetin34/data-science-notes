## Neden bu konu?

Buraya kadar matrix'lerle "tam" hesap yaptık. Gerçek dünyada üç sorunla karşılaşırız:

1. **Bir şeyin ne kadar büyük olduğunu ölçmek gerekir.** Bir hatanın, bir weight vector'ünün, iki müşteri arasındaki farkın büyüklüğü. Bunu **norm** ölçer.
2. **Veri hiçbir zaman kusursuz değildir.** Küçük bir ölçüm hatası cevabı ne kadar bozar? Bunu **condition number** söyler.
3. **Matrix'ler her zaman kare ve tersi alınabilir değildir, ve çoğu zaman devasa ve neredeyse boştur.** Bunun için **pseudo-inverse**, **sparse** matrix'ler ve iterative yöntemler vardır.

Bu konu, linear algebra'yı kâğıttan bilgisayara taşıyan köprüdür.

## Vector norm'ları: "ne kadar büyük?" sorusunun farklı cevapları

Bir vector'ün **norm**'u onun uzunluğudur. Ama uzunluğu ölçmenin tek bir yolu yok. $x = (3, -4)$ için:

| Norm | Formül | $x = (3, -4)$ | Sezgi |
|---|---|---|---|
| L1 (Manhattan) | $\|x\|_1 = \sum \lvert x_i \rvert$ | 7 | Taksinin ızgara sokaklarda gittiği yol |
| L2 (Euclidean) | $\|x\|_2 = \sqrt{\sum x_i^2}$ | 5 | Kuş uçuşu uzaklık |
| L∞ (max) | $\|x\|_\infty = \max \lvert x_i \rvert$ | 4 | En kötü tek bileşen |

Genel olarak **Lp norm**: $\|x\|_p = \left(\sum \lvert x_i \rvert^p\right)^{1/p}$. Her zaman $\|x\|_\infty \le \|x\|_2 \le \|x\|_1$.

Bir norm'un karakterini en iyi **birim topu** gösterir: uzunluğu tam 1 olan bütün noktalar. L1'de elmas, L2'de çember, L∞'da kare. Aşağıda p'yi değiştir ve noktayı sürükle.

<!-- sim:norms -->

> **Gerçek hayatta:** İstanbul'da bir taksi şoförü için iki adres arasındaki uzaklık L1'e yakındır: binaların içinden geçemez, sokakları takip eder. Bir drone için L2'dir: düz uçar. Bir depo robotunun iki eksende **aynı anda** hareket eden motorları varsa, süreyi belirleyen en uzun eksendir: L∞. Satrançta şah da öyle: (3, 4) uzaktaki bir kareye 4 hamlede gider.

> **Gerçek hayatta:** Bir fabrikada bir parçanın 5 ölçüsü tolerans dışına çıkıyor. Kalite kontrol "toplam sapma" (L1) ile değil "en kötü sapma" (L∞) ile karar verir: tek bir ölçü bile çok saparsa parça çöpe gider.

### ML'de norm'lar nerede?

- **Loss fonksiyonları:** MSE bir L2 norm'un karesidir, MAE bir L1 norm'udur. L1 outlier'lara daha az duyarlıdır (hatayı karesini almadan cezalandırır).
- **Regularization:** Ridge weight'lerin L2 norm'unu, Lasso L1 norm'unu cezalandırır. L1'in birim topu sivri köşeli bir elmas olduğu için çözüm çoğu zaman bir köşeye, yani bazı weight'lerin **tam sıfır** olduğu bir noktaya düşer. Lasso'nun **sparse** model vermesinin geometrik sebebi budur (Regularization konusunda ayrıntılı).
- **Uzaklıklar:** k-NN, k-means ve anomaly detection'da hangi norm'u seçtiğin "kim kime yakın" sorusunun cevabını değiştirir.
- **Gradient clipping:** Deep learning'de gradient'in L2 norm'u bir eşiği geçerse küçültülür.

## Matrix norm'ları

Bir matrix'in "büyüklüğü" de ölçülebilir. İki yaygın seçenek, $A = \begin{bmatrix} 1 & 2 \\ 3 & 4 \end{bmatrix}$ için:

- **Frobenius norm:** bütün elemanları uzun bir vector gibi düşün, L2'sini al. $\sqrt{1 + 4 + 9 + 16} = \sqrt{30} \approx 5{,}477$.
- **Spectral norm (operator 2-norm):** matrix bir vector'ü **en fazla kaç kat uzatabilir?** Cevap en büyük singular value: $\sigma_{\max} \approx 5{,}465$.

Spectral norm "en kötü durumda büyütme"dir ve condition number'ın temelidir.

## Condition number: hatayı büyüten büyüteç

$Ax = b$'yi çözüyorsun ama $b$'yi ölçtün ve ölçümün biraz hatalı. Cevap $x$ ne kadar bozulur?

$$\frac{\|\Delta x\|}{\|x\|} \le \kappa(A) \, \frac{\|\Delta b\|}{\|b\|}, \qquad \kappa(A) = \frac{\sigma_{\max}}{\sigma_{\min}}$$

**Condition number** $\kappa$ girdideki göreli hatanın çıktıda en fazla kaç katına çıkabileceğini söyler.

- $\kappa \approx 1$: well-conditioned. Orthogonal matrix'ler tam 1'dir.
- $\kappa = 10^k$: kabaca **k basamak doğruluk kaybedersin**. Bilgisayarlar yaklaşık 16 basamakla çalıştığı için $\kappa \approx 10^{16}$ olunca cevap tamamen gürültüdür.
- $\kappa = \infty$: matrix singular.

**Elle örnek:** İki denklem neredeyse aynı şeyi söylüyor:

$$\begin{bmatrix} 1 & 1 \\ 1 & 1{,}0001 \end{bmatrix} x = \begin{bmatrix} 2 \\ 2{,}0001 \end{bmatrix} \quad\Rightarrow\quad x = (1, 1)$$

Şimdi $b_2$'yi sadece 0,0001 değiştir: $b = (2;\ 2{,}0002)$. Yeni çözüm $x = (0, 2)$! Girdide on binde birlik bir değişiklik, çıktıyı tamamen değiştirdi. Bu matrix'in condition number'ı yaklaşık **40.000**.

Geometrik olarak: iki doğru neredeyse paralel. Birini azıcık kaydırınca kesişim noktası çok uzağa kayar. Aşağıda açıyı küçült ve ölçüm hatasını değiştir.

<!-- sim:condnum -->

> **Gerçek hayatta:** Bir evin metrekaresini ve oda sayısını kullanarak fiyat tahmin eden bir model düşün. Bu iki feature neredeyse aynı bilgiyi taşır (büyük ev = çok oda). Modelin $X^TX$ matrix'i ill-conditioned olur: veriye 3 yeni ev ekleyince "metrekare katsayısı" +2.000'den −500'e zıplayabilir. Tahminler hâlâ iyi olabilir, ama katsayıları yorumlamak anlamsız hâle gelir.

## Pseudo-inverse: inverse'ü olmayan matrix'e en iyi cevap

Inverse sadece kare ve singular olmayan matrix'lerde vardır. Peki $A$ dikdörtgense ya da singular ise? **Moore-Penrose pseudo-inverse** $A^+$ her matrix için tanımlıdır ve "elden gelen en iyi" cevabı verir:

- **Denklem çoksa (tam çözüm yok):** $x = A^+ b$ least squares çözümüdür.
- **Bilinmeyen çoksa (sonsuz çözüm):** $x = A^+ b$, bütün çözümler arasında **norm'u en küçük** olanıdır.

SVD ile kurulur: $A = U\Sigma V^T$ ise $A^+ = V\Sigma^+U^T$. $\Sigma^+$'da sıfır olmayan her singular value'nun tersi alınır, sıfırlar sıfır kalır.

**Elle örnek 1 (çok denklem):** $A = \begin{bmatrix} 1 \\ 2 \end{bmatrix}$, $b = \begin{bmatrix} 3 \\ 4 \end{bmatrix}$. $A^+ = \begin{bmatrix} 0{,}2 & 0{,}4 \end{bmatrix}$, yani $x = 0{,}6 + 1{,}6 = 2{,}2$. Bu, $x \cdot (1, 2)$'nin $(3, 4)$'e en yakın olduğu değerdir.

**Elle örnek 2 (çok bilinmeyen):** $x_1 + x_2 = 2$. Sonsuz çözüm var: (2, 0), (0, 2), (1, 1), (5, −3)… $A = [1\ \ 1]$ için $A^+ = \begin{bmatrix} 0{,}5 \\ 0{,}5 \end{bmatrix}$, $x = (1, 1)$. Bütün çözümler arasında orijine en yakın olanı budur.

> **Gerçek hayatta:** İki arkadaş bir hesabı 200 TL olarak ödedi ama kimin ne kadar verdiği yazılmamış. Bilgi yetersiz; sonsuz cevap var. Pseudo-inverse en "ölçülü" cevabı verir: 100 ve 100. Bu, ML'de **minimum-norm çözüm** fikrinin aynısıdır: parametre sayısı veri sayısından fazla olan büyük modellerde gradient descent'in sıfırdan başladığında bu tür çözümlere yönelme eğilimi vardır.

## Sparsity ve sparse matrix'ler

Bir matrix'in çoğu elemanı sıfırsa ona **sparse** denir. Gerçek veride bu kuraldır, istisna değil:

- Bir film sitesinde her kullanıcı filmlerin çok küçük bir kısmını puanlar.
- One-hot encoding'de her satırda tek bir 1 vardır.
- Bag of words / TF-IDF'de her doküman sözlüğün binde birinden azını kullanır.
- Bir sosyal ağın adjacency matrix'inde herkes herkesi tanımaz.

<!-- fig:sparse -->

Sparse matrix'leri dense (her hücreyi tutan) şekilde saklamak hem belleği hem zamanı boşa harcar. Bunun yerine sadece sıfır olmayanlar saklanır:

| Format | Ne saklar | Ne için iyi |
|---|---|---|
| COO | (satır, sütun, değer) üçlüleri | Matrix'i kurmak |
| CSR | değerler, sütun numaraları, satır başlangıçları | Satır satır okumak, matrix × vector |
| CSC | CSR'nin sütun versiyonu | Sütun işlemleri |

**Sparsity'nin iki anlamı:** (1) *Verinin* sparse olması: çoğu değer sıfır. (2) *Modelin* sparse olması: çoğu weight sıfır (Lasso, pruning). İkisi de hız, bellek ve yorumlanabilirlik kazandırır.

## Iterative yöntemler ve power iteration

Milyonlarca satırlık sparse bir matrix'e Gaussian elimination uygularsan, eliminasyon sıfırları doldurur ("fill-in") ve bellek patlar. Bunun yerine **iterative** yöntemler kullanılır: bir tahminle başla, sadece matrix × vector çarpımlarıyla tahmini adım adım iyileştir. Conjugate gradient (positive definite matrix'ler için) ve GMRES en bilinenleridir.

**Power iteration** en büyük eigenvalue'yu bulmanın en basit yoludur: bir vector'ü tekrar tekrar matrix ile çarp ve uzunluğunu 1'e getir. En büyük eigenvalue'nun yönü her adımda biraz daha baskın hâle gelir.

**Elle örnek:** $A = \begin{bmatrix} 2 & 1 \\ 1 & 2 \end{bmatrix}$, başlangıç $(1, 0)$:

$(1, 0) \to (2, 1) \to (5, 4) \to (14, 13) \to \dots$. Oran 1'e yaklaşıyor: vector $(1, 1)$ yönüne dönüyor, uzunluk her adımda yaklaşık **3** katına çıkıyor. En büyük eigenvalue 3, eigenvector'ü $(1, 1)/\sqrt{2}$.

> **Gerçek hayatta:** Bir arama motorunun sayfaları sıralamak için kullandığı PageRank, milyarlarca sayfanın link matrix'ine uygulanan bir power iteration'dır. Matrix devasa ama çok sparse (her sayfa sadece birkaç sayfaya link verir); sadece matrix × vector çarpımı yapılarak birkaç düzine adımda sonuç bulunur. (Graph theory bölümünde ayrıntılı.)

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. Ill-conditioning (yüksek condition number).**
- *Fark etme:* `np.linalg.cond(X)` büyük ($10^6$'dan fazlası tehlike işaretidir); katsayılar küçük veri değişikliklerinde çok oynuyor; ölçeklenmemiş feature'lar (TL cinsinden gelir ve yaş yan yana); yüksek dereceli polynomial'lar. Örneğin 0–1 arasında 10 noktalı, 9. dereceden bir polynomial'ın matrix'inin condition number'ı $1{,}5 \times 10^7$, $X^TX$'inki $2{,}3 \times 10^{14}$.
- *Çözüm:* feature'ları standardize et; birbirinin tekrarı olan feature'ları çıkar ya da birleştir; ridge regularization; normal equations yerine QR/SVD (`lstsq`); polynomial yerine orthogonal polynomial ya da spline.

**2. Sparse veriyi yanlışlıkla dense'e çevirmek.**
- *Fark etme:* bellek hatası (MemoryError) ya da çok yavaşlama; `X.toarray()`, `pd.get_dummies` sonrası dev DataFrame'ler; `StandardScaler` (merkezleme sıfırları sıfır olmaktan çıkarır).
- *Çözüm:* `scipy.sparse` formatında kal; `OneHotEncoder(sparse_output=True)`; merkezlemeyen ölçekleme (`StandardScaler(with_mean=False)`, `MaxAbsScaler`); sparse girdiyi kabul eden modeller (linear modeller, LightGBM/XGBoost).

**3. Pseudo-inverse'te küçük singular value'lar gürültüyü büyütüyor.**
$\sigma = 10^{-12}$ gibi bir değerin tersi $10^{12}$'dir; neredeyse sıfır olan bir yön cevabı ele geçirir.
- *Fark etme:* `np.linalg.svd` çıktısında büyükler ile çok küçükler arasında büyük uçurum; çözümün norm'u anlamsız büyük.
- *Çözüm:* bir eşiğin altındaki singular value'ları sıfır kabul et (`np.linalg.pinv(A, rcond=1e-10)`, truncated SVD) ya da ridge (Tikhonov) kullan.

**4. Yanlış norm seçimi.**
- *Fark etme:* outlier'lı veride MSE ile eğitilen modelin birkaç nokta yüzünden kayması; farklı birimdeki feature'larla L2 uzaklığında birinin diğerlerini ezmesi.
- *Çözüm:* outlier varsa MAE ya da Huber loss; uzaklık hesaplamadan önce ölçekleme; problemin doğasına uygun norm (en kötü durum önemliyse L∞).

## Python

```python
import numpy as np
from scipy import sparse

x = np.array([3., -4.])
print(np.linalg.norm(x, 1), np.linalg.norm(x), np.linalg.norm(x, np.inf))   # 7 5 4

A = np.array([[1., 2.], [3., 4.]])
print(np.linalg.norm(A, 'fro'), np.linalg.norm(A, 2))   # 5.477 5.465

# Condition number
B = np.array([[1, 1], [1, 1.0001]])
print(np.linalg.cond(B))                                 # ~40002
print(np.linalg.solve(B, [2, 2.0001]))                   # [1, 1]
print(np.linalg.solve(B, [2, 2.0002]))                   # [0, 2]

# Pseudo-inverse
print(np.linalg.pinv(np.array([[1.], [2.]])) @ [3, 4])   # [2.2]
print(np.linalg.pinv(np.array([[1., 1.]])) @ [2])        # [1, 1]

# Sparse matrix
R = sparse.random(10_000, 5_000, density=0.001, format='csr', random_state=0)
print(R.nnz, R.data.nbytes + R.indices.nbytes + R.indptr.nbytes, 10_000 * 5_000 * 8)

# Power iteration
M = np.array([[2., 1.], [1., 2.]]); v = np.array([1., 0.])
for _ in range(20):
    w = M @ v; lam = np.linalg.norm(w); v = w / lam
print(lam, v)                                            # 3.0 [0.707 0.707]
```

## Sık yapılan hatalar

- **"Küçük determinant = ill-conditioned" sanmak.** Determinant ölçeğe bağlıdır: $0{,}1 I$ (100×100) matrix'inin determinant'ı $10^{-100}$ ama condition number'ı 1. Condition number'a bak.
- **`np.linalg.inv` ile denklem çözmek.** Inverse'ü açıkça hesaplamak hem daha yavaş hem daha az doğrudur. `solve` ya da `lstsq` kullan.
- **L1 ve L2 regularization'ın etkisini aynı sanmak.** L2 weight'leri küçültür ama nadiren sıfırlar; L1 tam sıfırlar üretir.
- **Sparse veriyi merkezlemek.** Ortalamayı çıkarmak bütün sıfırları sıfır olmayan sayılara çevirir ve matrix'i dense yapar.

## Kendini test et

<details><summary><b>1. x = (1, −2, 2) için L1, L2 ve L∞ norm'larını bul.</b></summary>

L1 = 1 + 2 + 2 = 5. L2 = √(1 + 4 + 4) = 3. L∞ = 2. Sıralama: 2 ≤ 3 ≤ 5. ✓
</details>

<details><summary><b>2. Bir matrix'in singular value'ları 50 ve 0,005. Verinde 4 anlamlı basamak var. Çözüme güvenebilir misin?</b></summary>

$\kappa = 50 / 0{,}005 = 10^4$: yaklaşık 4 basamak kaybedersin. 4 anlamlı basamakla başladığın için çözümde neredeyse hiç güvenilir basamak kalmaz. Regularization, feature düzenleme ya da daha hassas ölçüm gerekir.
</details>

<details><summary><b>3. 1 milyon kullanıcı × 100.000 ürünlük bir tıklama matrix'inde her kullanıcı ortalama 50 ürüne tıklamış. Dense ve CSR hâlinin belleğini (float64 değer, int32 indeks) kabaca hesapla.</b></summary>

Dense: $10^6 \times 10^5 \times 8$ byte = 800 GB. Sıfır olmayan: $5 \times 10^7$. CSR: değerler 400 MB + sütun indeksleri 200 MB + satır başlangıçları yaklaşık 4 MB ≈ **0,6 GB**. Yaklaşık 1.300 kat tasarruf.
</details>

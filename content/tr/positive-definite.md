## Neden bu konu?

Bir matrix'e "kâse misin?" diye sorabilirsin. Cevap evetse ona **positive definite** denir ve hayatın kolaylaşır: tek bir en düşük nokta vardır, gradient descent oraya güvenle yuvarlanır, Cholesky ile çok hızlı çözülür, bir olasılık dağılımının covariance'ı olabilir.

ML'de bu soru her yerde karşına çıkar:

- Bir loss fonksiyonunun Hessian'ı positive definite ise bulduğun nokta gerçekten bir **minimum**dur, eyer noktası değil.
- Her **covariance matrix** en azından positive semidefinite'tir. Değilse bir yerde hata vardır.
- Linear regression'daki $X^TX$, SVM ve Gaussian process'teki **kernel matrix**'ler, ridge'deki $X^TX + \lambda I$ hep bu ailedendir.

## Quadratic form: bir matrix'i yüzey olarak görmek

Simetrik bir $A$ matrix'i ve bir $x$ vector'ü için tek bir sayı üretebiliriz:

$$f(x) = x^T A x$$

2×2'de, $A = \begin{bmatrix} a & b \\ b & c \end{bmatrix}$ için bu $f(x, y) = ax^2 + 2bxy + cy^2$ demektir. Bu fonksiyonu bir arazi gibi düşün: her $(x, y)$ noktasında bir yükseklik.

Üç temel şekil vardır:

| Şekil | Anlamı | Adı |
|---|---|---|
| Kâse: her yöne yukarı | $x \neq 0$ ise $x^TAx > 0$ | Positive definite |
| Oluk: bir yön düz | $x^TAx \ge 0$, bazı yönlerde $= 0$ | Positive semidefinite |
| Eyer: bir yön yukarı, öbürü aşağı | Bazı $x$ için pozitif, bazıları için negatif | Indefinite |

Tersine çevrilmiş kâse (tepe) **negative definite**'tir.

Aşağıda $a$, $b$, $c$'yi değiştir. Özellikle **Gizli eyer** düğmesine bas: köşegendeki $a$ ve $c$ ikisi de pozitif, ama yüzey bir eyerdir.

<!-- sim:quadform -->

> **Gerçek hayatta:** Bir vadide (kâse) bırakılan bilye, nereden bırakırsan bırak hep aynı en alçak noktaya yuvarlanır. Bir dağ geçidinde (eyer) ise yolun yönünde aşağıdasın ama yanlara doğru tepeler var. Bir dağcı geçitte "en alçak noktadayım" sanabilir; yanlış yöne bakıyordur. Optimization'da bir algoritmanın takıldığı nokta da böyle bir eyer olabilir.

## Positive definite olduğunu nasıl anlarız? Beş eşdeğer test

Simetrik bir $A$ için aşağıdaki beş ifade **ya hep birlikte doğru ya hep birlikte yanlıştır**. Hangisi kolaysa onu kullan.

1. **Enerji testi:** Her $x \neq 0$ için $x^T A x > 0$. (Tanımın kendisi.)
2. **Eigenvalue testi:** Bütün eigenvalue'lar pozitif.
3. **Sol üst determinant'lar (Sylvester):** Sol üst köşeden başlayan 1×1, 2×2, …, n×n alt matrix'lerin determinant'ları hep pozitif.
4. **Pivot testi:** Gaussian elimination'da satır değiştirmeden çıkan bütün pivot'lar pozitif.
5. **Cholesky testi:** $A = LL^T$ şeklinde yazılabilir ($L$ alt üçgen, köşegeni pozitif).

**Elle örnek 1:** $A = \begin{bmatrix} 2 & 1 \\ 1 & 2 \end{bmatrix}$

- Eigenvalue'lar: $\lambda^2 - 4\lambda + 3 = 0$, yani 3 ve 1. İkisi de pozitif. ✓
- Sol üst determinant'lar: $2 > 0$ ve $\det A = 4 - 1 = 3 > 0$. ✓
- Pivot'lar: 2, sonra $2 - \tfrac{1}{2} \cdot 1 = 1{,}5$. ✓
- Enerji: $2x^2 + 2xy + 2y^2 = (x+y)^2 + x^2 + y^2$. Kareler toplamı; sadece $x = y = 0$'da sıfır. ✓

Sonuç: **positive definite**. Simülasyondaki "Kâse"ye benzer.

**Elle örnek 2 (tuzak):** $B = \begin{bmatrix} 1 & 2 \\ 2 & 1 \end{bmatrix}$

Köşegen pozitif, bütün elemanlar pozitif. Kâse gibi görünüyor. Ama:

- $\det B = 1 - 4 = -3 < 0$. ✗
- Eigenvalue'lar 3 ve −1.
- $x = (1, -1)$ için: $1 - 4 + 1 = -2 < 0$. Bu yönde aşağı iniyoruz.

Sonuç: **indefinite**, bir eyer. "Bütün sayılar pozitif" positive definite demek değildir.

> **Gerçek hayatta:** Bir köprü mühendisi yapının **stiffness matrix**'ine bakar. Bu matrix positive definite ise köprüye hangi yönden kuvvet uygularsan uygula yapı biraz eğilir ve geri döner; depolanan enerji ($x^TKx$) her zaman pozitiftir. Matrix positive definite değilse, bir yönde yapı hiçbir direnç göstermez: bir mekanizma gibi çöker. Yazılım bu yüzden analizden önce Cholesky ile bu testi yapar.

## Eigenvalue'lar kâsenin şeklini söyler

Positive definite bir $A$'nın eigenvector'leri kâsenin **ana eksenleri**dir, eigenvalue'lar ise o yöndeki **dikliği** verir. Simülasyondaki sarı oklar bunlardır.

- Eigenvalue'lar eşitse kâse yuvarlaktır (eş yükseklik çizgileri çember).
- Biri çok büyük, biri çok küçükse kâse uzun ve dar bir vadidir (elips). Büyük eigenvalue / küçük eigenvalue oranı **condition number**'dır.
- Bir eigenvalue sıfırsa o yön tamamen düzdür: oluk.

Bu, optimization'daki "dar vadi" probleminin kaynağıdır: Hessian'ın condition number'ı büyükse gradient descent zikzak çizer. (Bunu Optimizer'lar konusunda görmüştük.)

## Cholesky decomposition: matrix'in karekökü

Positive definite her matrix, bir alt üçgen matrix ile onun transpose'unun çarpımı olarak yazılabilir:

$$A = L L^T$$

- $L$: alt üçgen matrix (köşegenin üstü sıfır); $L^T$ onun transpose'u, yani üst üçgen hâli.

Bu, bir pozitif sayının karekökünü almanın matrix versiyonudur. Örnek 1 için:

$$\begin{bmatrix} 2 & 1 \\ 1 & 2 \end{bmatrix} = \begin{bmatrix} 1{,}414 & 0 \\ 0{,}707 & 1{,}225 \end{bmatrix} \begin{bmatrix} 1{,}414 & 0{,}707 \\ 0 & 1{,}225 \end{bmatrix}$$

Hesap: $L_{11} = \sqrt{2}$, $L_{21} = 1/\sqrt{2}$, $L_{22} = \sqrt{2 - 1/2} = \sqrt{1{,}5}$. Karekökün içi negatif çıkarsa matrix positive definite değildir. Pratikte en hızlı positive definite testi budur: Cholesky'yi dene, başarısız olursa değil.

Neden önemli?

- LU'dan yaklaşık **iki kat hızlı** çözer, pivot seçimine gerek yoktur ve sayısal olarak kararlıdır.
- **Correlated veri üretmek** için kullanılır: bağımsız gürültü $z$'yi $L$ ile çarparsan $x = Lz$'nin covariance'ı tam $A$ olur.

<!-- fig:cholcorr -->

## Covariance matrix neden her zaman positive semidefinite?

$X$ bir rastgele vector, $\Sigma$ covariance matrix'i olsun. Herhangi bir ağırlık vector'ü $w$ ile bir kombinasyon kur: $w^TX$. Onun variance'ı:

$$\text{Var}(w^T X) = w^T \Sigma w$$

Variance negatif olamaz. O hâlde her $w$ için $w^T\Sigma w \ge 0$: covariance matrix positive semidefinite'tir. Sıfır olabilmesi, değişkenlerden birinin diğerlerinin tam bir doğrusal kombinasyonu olması demektir (örneğin hem "TL fiyat" hem "USD fiyat" sütunu).

**Elle örnek: portföy riski.** İki hisse; yıllık volatilite %20 ve %30, correlation 0,3.

$$\Sigma = \begin{bmatrix} 0{,}04 & 0{,}018 \\ 0{,}018 & 0{,}09 \end{bmatrix}, \quad w = \begin{bmatrix} 0{,}5 \\ 0{,}5 \end{bmatrix}$$

$$w^T \Sigma w = 0{,}25 \cdot 0{,}04 + 0{,}25 \cdot 0{,}09 + 2 \cdot 0{,}25 \cdot 0{,}018 = 0{,}0415$$

Portföy volatilitesi $\sqrt{0{,}0415} \approx$ **%20,4**. İki hissenin ortalama volatilitesi %25 iken portföyünki daha düşük: diversification. Bu hesabın her zaman anlamlı (negatif olmayan) bir sayı vermesini sağlayan şey, $\Sigma$'nın positive semidefinite olmasıdır.

> **Gerçek hayatta:** Bir bankanın risk ekibi yüzlerce hissenin covariance matrix'ini farklı tarihlerden, eksik verilerle parça parça tahmin ederse, matrix positive semidefinite olmayabilir. O zaman bazı portföyler için "negatif risk" çıkar. Bu imkânsızdır ve optimizer hemen o portföye bütün parayı yatırmak ister. Aşağıdaki "Sorunlar" bölümü bunun nasıl fark edilip düzeltileceğini anlatıyor.

## ML'de nerede?

| Nerede | Neden positive (semi)definite? |
|---|---|
| Hessian ve minimum | Gradient sıfır ve Hessian positive definite ise nokta bir local minimum'dur. Indefinite ise eyer |
| Convex fonksiyon | Hessian her yerde positive semidefinite ise fonksiyon convex: her local minimum global'dir |
| Linear regression | $X^TX$ positive semidefinite; sütunlar bağımsızsa positive definite ve tek çözüm var |
| Ridge regression | $X^TX + \lambda I$'nın eigenvalue'ları $\lambda_i + \lambda > 0$: her zaman positive definite, her zaman çözülür |
| Multivariate normal | Covariance matrix positive definite olmalı; yoğunlukta $\Sigma^{-1}$ ve $\det\Sigma$ var |
| Kernel method'lar (SVM, Gaussian process) | Geçerli bir kernel her veri için positive semidefinite bir matrix üretmelidir |
| Mahalanobis distance | $\sqrt{(x-\mu)^T\Sigma^{-1}(x-\mu)}$ ancak $\Sigma$ positive definite ise bir uzaklıktır |
| Newton's method | Hessian positive definite ise Newton adımı aşağı iner |

> **Gerçek hayatta:** Bir sınıfta boy ve kilo ölçüyorsun. Ortalamadan 10 cm uzun olmak, 10 kg ağır olmaktan farklı bir "uzaklık"tır; ayrıca uzun insanlar genelde daha ağırdır. Mahalanobis distance covariance matrix'i kullanarak bunları hesaba katar: 2 metre boyunda ve 50 kg biri, tek tek değerleri olağan olsa bile kombinasyon olarak çok uzak (anomali) çıkar.

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. Tahmin edilen covariance matrix positive semidefinite değil.**
Eksik verilerde her çifti ayrı ayrı (pairwise) hesaplamak, farklı kaynaklardan correlation'ları elle birleştirmek ya da yuvarlama bu duruma yol açar.
- *Fark etme:* `np.linalg.eigvalsh(S).min() < 0`; `np.linalg.cholesky(S)` hata veriyor; bazı portföylerin variance'ı negatif çıkıyor.
- *Çözüm:* negatif eigenvalue'ları sıfıra (ya da küçük bir pozitif sayıya) kırp ve matrix'i yeniden kur ("nearest PSD matrix"); mümkünse covariance'ı tam satırlardan hesapla; shrinkage (Ledoit-Wolf) kullan.

**2. Değişken sayısı gözlem sayısından fazla ($p > n$).**
Örnek covariance matrix'in rank'i en fazla $n - 1$'dir: positive semidefinite ama singular. Inverse'ü yoktur; Mahalanobis ve LDA çöker.
- *Fark etme:* `np.linalg.matrix_rank(S) < p`, en küçük eigenvalue sıfıra çok yakın, condition number çok büyük.
- *Çözüm:* shrinkage ($\hat\Sigma = (1-\alpha)S + \alpha \cdot \text{diag}$), ridge benzeri $S + \lambda I$, PCA ile boyut azaltma.

**3. Neredeyse positive definite bir matrix'te Cholesky başarısız oluyor.**
Gaussian process'lerde kernel matrix teoride positive definite, ama yakın noktalar yüzünden en küçük eigenvalue $10^{-17}$ gibi bir şey ve yuvarlama onu negatife itiyor.
- *Fark etme:* `LinAlgError: Matrix is not positive definite`; en küçük eigenvalue yaklaşık $-10^{-15}$.
- *Çözüm:* köşegene küçük bir **jitter** ekle: $K + 10^{-6} I$. scikit-learn'deki `alpha` parametresi bunu yapar.

**4. Newton's method yanlış yöne gidiyor.**
Hessian indefinite ise Newton adımı bir eyere ya da maximum'a doğru gidebilir.
- *Fark etme:* loss artıyor; Hessian'ın negatif eigenvalue'su var.
- *Çözüm:* Hessian'a $\mu I$ ekle (Levenberg-Marquardt / damping), line search kullan, ya da quasi-Newton (BFGS) gibi her zaman positive definite bir yaklaşım tutan yöntemler.

**5. "Köşegen pozitifse positive definite" yanılgısı.**
Örnek 2'deki gibi köşegeni pozitif bir matrix eyer olabilir.
- *Fark etme:* sol üst determinant'lara ya da eigenvalue'lara bak.
- *Çözüm:* her zaman tam testi yap (Cholesky en ucuzu). Tek yeterli kısa yol: köşegen her satırdaki diğer elemanların mutlak toplamından büyükse (diagonally dominant) ve pozitifse matrix positive definite'tir.

## Python

```python
import numpy as np

A = np.array([[2., 1.], [1., 2.]])
B = np.array([[1., 2.], [2., 1.]])

def is_pd(M):
    try:
        np.linalg.cholesky(M)
        return True
    except np.linalg.LinAlgError:
        return False

print(is_pd(A), is_pd(B))                 # True False
print(np.linalg.eigvalsh(A))              # [1. 3.]
print(np.linalg.eigvalsh(B))              # [-1. 3.]
print(np.linalg.cholesky(A))              # [[1.414 0], [0.707 1.225]]

# Correlated veri üretmek
Sigma = np.array([[1., .7], [.7, 1.]])
L = np.linalg.cholesky(Sigma)
z = np.random.default_rng(0).standard_normal((2, 10_000))
x = L @ z
print(np.corrcoef(x)[0, 1])               # ~0.70

# Portföy riski
S = np.array([[.04, .018], [.018, .09]]); w = np.array([.5, .5])
print(np.sqrt(w @ S @ w))                 # 0.2037

# Bozuk covariance'ı onarmak: negatif eigenvalue'ları kırp
def nearest_psd(M, eps=1e-10):
    vals, vecs = np.linalg.eigh((M + M.T) / 2)
    return vecs @ np.diag(np.clip(vals, eps, None)) @ vecs.T

# Gaussian process için jitter
K = np.ones((3, 3))                       # singular
L = np.linalg.cholesky(K + 1e-6 * np.eye(3))
```

## Sık yapılan hatalar

- **Simetrik olmayan matrix'e bu testleri uygulamak.** Positive definite kavramı genelde simetrik matrix'ler için kullanılır. Simetrik değilse önce $(A + A^T)/2$'ye bak: $x^TAx$ sadece simetrik kısma bağlıdır.
- **Sadece köşegene ya da elemanların işaretine bakmak.** Örnek 2.
- **Sol üst determinant testini semidefinite için kullanmak.** Positive semidefinite için bütün sol üst değil, **bütün principal minor**'lar ≥ 0 olmalı. Emin olmak için eigenvalue'lara bak.
- **`np.linalg.eig` ile simetrik matrix'in eigenvalue'larını almak.** Küçük sanal kısımlar çıkabilir. Simetrik matrix için `eigvalsh` / `eigh` kullan.
- **Positive definite ile "bütün elemanları pozitif" (positive matrix) kavramını karıştırmak.** Bunlar ayrı şeyler: $\begin{bmatrix} 2 & -1 \\ -1 & 2 \end{bmatrix}$ positive definite ama negatif eleman içerir.

## Kendini test et

<details><summary><b>1. A = [[4, 2], [2, 3]] positive definite mi? İki farklı testle kontrol et.</b></summary>

Sol üst determinant'lar: $4 > 0$ ve $12 - 4 = 8 > 0$. ✓ Pivot'lar: 4 ve $3 - 2 \cdot 2/4 = 2$. ✓ Evet, positive definite. Cholesky: $L = [[2, 0], [1, \sqrt{2}]]$.
</details>

<details><summary><b>2. Bir loss fonksiyonunda gradient sıfır olan bir noktada Hessian'ın eigenvalue'ları 5 ve −0,1. Burası minimum mu?</b></summary>

Hayır. Bir eigenvalue negatif, yani Hessian indefinite: bu bir **saddle point**. −0,1'e ait eigenvector yönünde biraz ilerlersen loss azalır. Deep learning'de takılınan noktaların çoğu böyle eyerlerdir.
</details>

<details><summary><b>3. Ridge regression neden X'in sütunları birbirine bağımlı olsa bile tek bir çözüm verir?</b></summary>

$X^TX$ positive semidefinite'tir; eigenvalue'ları $\ge 0$, bağımlılık varsa bazıları 0. $X^TX + \lambda I$'nın eigenvalue'ları $\lambda_i + \lambda$ olur ve $\lambda > 0$ ise hepsi pozitif. Matrix positive definite olur, inverse'ü vardır, çözüm tektir.
</details>

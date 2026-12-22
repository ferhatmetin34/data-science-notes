## Neden bu konu?

Önceki konuda bir matrix'in uzayı büktüğünü gördük: döndürür, uzatır, eğer. Ama çoğu matrix'in içinde gizli bir düzen var. Bazı yönlerdeki oklar matrix uygulanınca **hiç dönmez**, sadece uzar ya da kısalır. Bu özel yönleri bulunca karmaşık görünen bir matrix birden basit bir şeye dönüşür: "şu yönde 3 kat uzat, bu yönde olduğu gibi bırak."

Bu özel yönlere **eigenvector**, uzama oranlarına **eigenvalue** denir. Bu konunun ikinci yarısındaki **SVD** ise aynı fikri her matrix'e, kare olmayanlara bile genişletir. PCA, recommendation system'ler, görüntü sıkıştırma, Google'ın ilk sıralama algoritması: hepsinin altında bu iki araç var.

## Eigenvector: matrix'in döndüremediği yön

Bir hamur düşün. Merdaneyi sadece öne arkaya yuvarlıyorsun. Hamurun üzerine çizdiğin oklardan merdanenin yönündekiler sadece uzar, ona dik olanlar olduğu gibi kalır. Çapraz çizdiğin bir ok ise hem uzar hem yön değiştirir. İlk iki yön bu "merdane matrix'inin" eigenvector'leridir.

Matematik dilinde:

$$A v = \lambda v$$

Yani $v$'ye matrix'i uyguladığında elde ettiğin şey, $v$'nin bir sayıyla çarpılmış hâli. O sayı, $\lambda$ (lambda), eigenvalue:

- $\lambda = 3$: ok aynı yönde 3 kat uzadı.
- $\lambda = 1$: ok hiç değişmedi.
- $0 < \lambda < 1$: ok kısaldı.
- $\lambda < 0$: ok ters yöne döndü.
- $\lambda = 0$: ok sıfıra ezildi (matrix bu yöndeki bilgiyi yok ediyor, determinant da 0).

Aşağıda oku çevir. Pembe ok mavinin üzerine oturduğu anlarda bir eigenvector yakalamış olursun:

<!-- sim:eigen -->

Simulation'dan çıkan dersler:

- **Simetrik** bir matrix'te (a üstteki b ile alttaki c eşit) iki eigenvector her zaman birbirine **diktir** ve eigenvalue'lar real sayıdır. Covariance matrix tam olarak böyle bir matrix, bu yüzden PCA'da bu özellik çok işe yarar.
- **Rotate** matrix'inde hiçbir yön yerinde kalmaz: real eigenvector yok.
- **Shear** matrix'inde tek bir eigenvector yönü var: yatay eksen.
- Kesikli daire bir ellipse'e dönüşüyor. Simetrik matrix'te ellipse'in eksenleri tam eigenvector yönleri.
- Her zaman **trace = λ₁ + λ₂** ve **determinant = λ₁ · λ₂**. Determinant'ın neden "alan büyütme oranı" olduğu da buradan çıkıyor: bir yönde λ₁, diğerinde λ₂ kat uzatırsan alan λ₁λ₂ kat büyür.

> **Gerçek hayatta:** Bir köprü ya da bina, rüzgârda veya üzerinde yürüyen insanların adımlarıyla titreşir. Yapının "doğal titreşim frekansları" bir matrix'in eigenvalue'larıdır; titreşim şekilleri de eigenvector'leri. Mühendisler bunları hesaplar, çünkü dış etki bu frekanslardan birine denk gelirse titreşim büyür. Londra'daki bir yaya köprüsünün açılış günü yanlara sallanması bu yüzden oldu ve köprü sönümleyiciler eklenene kadar kapatıldı.

## Eigenvalue'yu elle bulmak

$A v = \lambda v$ demek $(A - \lambda I) v = 0$ demek. Sıfır olmayan bir $v$ bunu sağlıyorsa $A - \lambda I$ bir yönü sıfıra eziyor, yani determinant'ı sıfır:

$$\det(A - \lambda I) = 0$$

- $\lambda$: aradığımız eigenvalue; $I$: identity matrix.
- $\det$: determinant. Sıfır olması, $A - \lambda I$'nın bir yönü tamamen ezdiği anlamına gelir.

**Örnek:** $A = \begin{bmatrix} 2 & 1 \\ 1 & 2 \end{bmatrix}$

$$\det \begin{bmatrix} 2-\lambda & 1 \\ 1 & 2-\lambda \end{bmatrix} = (2-\lambda)^2 - 1 = 0 \;\Rightarrow\; \lambda_1 = 3,\; \lambda_2 = 1$$

- $\lambda_1 = 3$ için $v_1 = [1, 1]$. Kontrol: $A [1, 1] = [3, 3] = 3 \cdot [1, 1]$ ✓
- $\lambda_2 = 1$ için $v_2 = [1, -1]$. Kontrol: $A [1, -1] = [1, -1]$ ✓

Yorum: bu matrix çapraz yönü 3 kat uzatıyor, diğer çapraz yönü olduğu gibi bırakıyor. Trace $= 4 = 3 + 1$, determinant $= 3 = 3 \cdot 1$. Simulation'daki "Simetrik" butonu tam bu matrix.

## Eigendecomposition: matrix'i parçalarına ayırmak

Eigenvector'leri bir matrix'in sütunlarına ($Q$), eigenvalue'ları da bir diagonal matrix'e ($\Lambda$) koyarsak:

$$A = Q \Lambda Q^{-1}$$

Bu formül bir tarif gibi okunur: "Önce eigenvector'lerin koordinat sistemine geç ($Q^{-1}$), orada her ekseni kendi eigenvalue'su kadar uzat ($\Lambda$), sonra geri dön ($Q$)." Karmaşık bir dönüşüm, doğru açıdan bakınca sadece eksen boyunca uzatmalardan ibaret.

Büyük faydası, matrix'i **tekrar tekrar** uygulamak gerektiğinde ortaya çıkar:

$$A^n = Q \Lambda^n Q^{-1}$$

$\Lambda^n$ hesaplamak kolay, her eigenvalue'nun n'inci kuvvetini alıyorsun. $n$ büyüdükçe en büyük eigenvalue diğerlerini ezer; sistemin uzun vadede nereye gittiğini o söyler.

<!-- fig:bikes -->

> **Gerçek hayatta:** Google'ın ilk sıralama algoritması PageRank aynı fikirdir. İnternette rastgele link'lere tıklayarak gezen biri düşün. Uzun vadede hangi sayfada ne kadar zaman geçirdiği, "link matrix'inin" eigenvalue'su 1 olan eigenvector'üdür. Çok ziyaret edilen sayfa, önemli sayfa demektir. Bisiklet örneğindeki 600 / 400 dağılımı ile aynı matematik, sadece milyarlarca istasyonla.

## Covariance matrix ve PCA'ya köprü

Data'daki feature'ların birlikte nasıl değiştiğini gösteren **covariance matrix** her zaman simetriktir. Eigenvector'leri, data'nın en çok yayıldığı yönleri gösterir; eigenvalue'lar o yöndeki varyans miktarıdır.

<!-- fig:covpca -->

> **Gerçek hayatta:** Bir giyim markası müşterilerinin boy, kilo, omuz genişliği, kol uzunluğu gibi 10 ölçüsünü topladığında bunların çoğu birlikte artar. Covariance matrix'in en büyük eigenvalue'lu eigenvector'ü "genel beden" yönüdür; ikincisi çoğunlukla "ince mi geniş mi" yönü. 10 ölçü yerine bu iki sayıyla S, M, L, XL bedenleri tasarlanabilir. PCA konusunda bunu ayrıntılı göreceğiz.

## SVD: her matrix için çalışan ayrıştırma

Eigendecomposition sadece kare matrix'lerde ve her zaman çalışmaz (rotate örneğini hatırla). Gerçek data ise genelde kare değildir: 10.000 müşteri × 50 ürün gibi. **SVD (Singular Value Decomposition)** her matrix'i, istisnasız, üç basit parçaya ayırır:

$$A = U \Sigma V^T$$

- $A$: herhangi bir matrix (ör. müşteri × ürün).
- $V^T$: ilk dönüşü yapan matrix; $\Sigma$: köşegeninde singular value'ların olduğu, eksenler boyunca uzatan matrix; $U$: ikinci dönüşü yapan matrix.

Okuması yine bir tarif gibi: **döndür** ($V^T$), eksenler boyunca **uzat** ($\Sigma$), tekrar **döndür** ($U$). Bir daireye uygulanınca sonuç bir ellipse olur; ellipse'in eksen uzunlukları **singular value**'lardır ($\sigma_1 \ge \sigma_2 \ge \dots \ge 0$).

Aynı formülü bir toplam olarak da yazabiliriz:

$$A = \sigma_1 u_1 v_1^T + \sigma_2 u_2 v_2^T + \sigma_3 u_3 v_3^T + \dots$$

- $\sigma_i$: $i$'nci singular value, yani o katmanın ağırlığı.
- $u_i$: $U$'nun $i$'nci sütunu; $v_i^T$: $V$'nin $i$'nci sütununun satır hâli. $u_i v_i^T$ çarpımı, $A$ ile aynı boyutta bir "katman" matrix'idir.

Her terim bir "katman": bir sütun vector'ü çarpı bir satır vector'ü, ağırlığı da singular value. Büyük singular value'lu katmanlar matrix'in ana yapısını, küçükler ince detayı ve gürültüyü taşır. İlk $k$ katmanı tutup gerisini atmaya **low-rank approximation** denir ve bu, bilinen en iyi $k$-rank yaklaşımdır.

<!-- sim:svdimg -->

> **Gerçek hayatta:** Bir film platformunda kullanıcı × film puan tablosu düşün. Tablo devasa ve çoğu hücresi boş. SVD bu tabloyu birkaç gizli "zevk ekseni"ne ayırır: biri aksiyon mu romantik mi, biri yeni mi klasik mi gibi. Her kullanıcı ve her film bu eksenlerde birkaç sayıyla temsil edilir; izlemediğin bir filme vereceğin puan, senin zevk vector'ün ile filmin vector'ünün dot product'ı olarak tahmin edilir. Bir film platformunun düzenlediği ünlü bir tahmin yarışmasını kazanan yaklaşımın kalbinde de bu fikir vardı.

Küçük bir örnek. Puanlar 1-5, kullanıcılar ve filmler:

| | Aksiyon A | Aksiyon B | Romantik A | Romantik B |
|---|---|---|---|---|
| Ece | 5 | 5 | 1 | 1 |
| Kaan | 4 | 5 | 1 | 2 |
| Selin | 1 | 1 | 5 | 4 |
| Deniz | 2 | 1 | 4 | 5 |

SVD bu tabloda iki büyük singular value bulur, diğerleri çok küçüktür. Birinci katman "herkes ortalama kaç puan veriyor", ikinci katman "aksiyoncu mu romantikçi mi" eksenidir. 16 sayı yerine iki katman, enerjinin %99'unu taşır.

> **Gerçek hayatta:** Aynı aile başka yerlerde de karşına çıkar. Metinlerde kelime × doküman matrix'ine SVD uygulamak (latent semantic analysis) "araba" ile "otomobil" kelimelerinin aynı konuya ait olduğunu bulur. Yüz tanımanın ilk yöntemlerinden biri yüz fotoğraflarının eigenvector'lerini ("eigenfaces") kullanıyordu. Bir kayıttaki gürültüyü temizlemek için de küçük singular value'lar atılır.

### Eigenvalue ile singular value arasındaki bağ

- $A^T A$ simetrik bir matrix'tir. Onun eigenvalue'ları, $A$'nın singular value'larının kareleridir: $\lambda_i = \sigma_i^2$. $V$'nin sütunları da $A^T A$'nın eigenvector'leri.
- Simetrik ve eigenvalue'ları pozitif bir matrix'te (covariance matrix gibi) SVD ile eigendecomposition aynı şeydir.
- PCA pratikte çoğu zaman covariance matrix yerine, ortalaması çıkarılmış data matrix'ine doğrudan SVD uygulanarak hesaplanır. Sayısal olarak daha kararlıdır.

## Positive definite matrix: kase mi, eyer mi?

Simetrik bir matrix'in bütün eigenvalue'ları pozitifse ona **positive definite** denir. Ne anlama geldiğini bir yüzey üzerinden görmek en kolayı: $f(x) = x^T A x$ fonksiyonunu çiz.

- Bütün eigenvalue'lar pozitif: yüzey her yönde yukarı kıvrılan bir **kase**. Tek bir en alt nokta var.
- Bazıları pozitif, bazıları negatif: bir yönde yukarı, diğerinde aşağı kıvrılan bir **eyer** (at eyeri, ya da Pringles cipsi).
- Bazıları 0: bir yönde tamamen düz bir **oluk** (**positive semi-definite**).

Bir matrix'in positive definite olup olmadığını anlamanın birbirine denk birkaç yolu var: bütün eigenvalue'lar > 0; sol üst köşedeki bütün alt determinant'lar > 0; sıfır olmayan her $x$ için $x^T A x > 0$; ya da bağımsız sütunlu bir $R$ ile $A = R^T R$ yazılabilmesi. Örneğin $\begin{bmatrix} 2 & 1 \\ 1 & 2 \end{bmatrix}$: sol üst $2 > 0$, determinant $3 > 0$, eigenvalue'lar 3 ve 1. Kase.

> **Gerçek hayatta:** Bir modeli eğitmek, loss yüzeyinin en alt noktasını aramaktır. Bulduğun düz noktanın gerçekten bir "çukur dibi" mi yoksa eyer mi olduğunu, o noktadaki ikinci türev matrix'i (**Hessian**) söyler: positive definite ise kasenin dibindesin. Linear regression'ın loss'u her zaman bir kasedir, bu yüzden tek ve kesin bir çözümü vardır. Ayrıca bir **covariance matrix** her zaman positive semi-definite'tir; bir hesap negatif varyans çıkarıyorsa, data'da ya da kodda bir hata var demektir.

## Python

```python
import numpy as np

A = np.array([[2., 1.],
              [1., 2.]])
vals, vecs = np.linalg.eigh(A)      # simetrik matrix için eigh: [1., 3.]
vals, vecs                          # sütunlar eigenvector (uzunluk 1)

# Bisiklet örneği: Markov matrix, eigenvalue 1'in eigenvector'ü
M = np.array([[0.8, 0.3],
              [0.2, 0.7]])
w, V = np.linalg.eig(M)             # w = [1. , 0.5]
v = V[:, np.argmax(w)]
v / v.sum() * 1000                  # [600., 400.]

# Power iteration: matrix'i tekrar tekrar uygula
x = np.array([1000., 0.])
for _ in range(30):
    x = M @ x
x                                   # ~[600., 400.]

# SVD ve low-rank approximation
R = np.array([[5, 5, 1, 1],
              [4, 5, 1, 2],
              [1, 1, 5, 4],
              [2, 1, 4, 5]], dtype=float)
U, s, Vt = np.linalg.svd(R, full_matrices=False)
s                                   # singular value'lar, büyükten küçüğe
k = 2
R_k = U[:, :k] @ np.diag(s[:k]) @ Vt[:k, :]
np.round(R_k, 1)                    # orijinale çok yakın
(s[:k]**2).sum() / (s**2).sum()     # korunan "enerji" oranı

# Büyük ve seyrek matrix'ler için sadece ilk k bileşen
from sklearn.decomposition import TruncatedSVD
svd = TruncatedSVD(n_components=2).fit(R)
```

## Sık yapılan hatalar

- **Simetrik matrix'e `eig` kullanmak.** `np.linalg.eigh` simetrik matrix'ler için hem daha hızlı hem daha kararlı; ayrıca eigenvalue'ları sıralı ve real döndürür.
- **Eigenvector'ün işaretine ya da uzunluğuna anlam yüklemek.** $v$ bir eigenvector'se $-v$ ve $5v$ de öyle. Kütüphaneler uzunluğu 1 olan birini seçer, işareti farklı bir versiyonda değişebilir. PCA'da bir component'in yönünün "ters dönmesi" bu yüzdendir, hata değildir.
- **Singular value ile eigenvalue'yu karıştırmak.** Singular value'lar hep 0 ya da pozitiftir; eigenvalue negatif, hatta complex olabilir.
- **Ölçekleri farklı feature'larla eigenvector yorumlamak.** Biri TL, biri yaş olan iki sütunda en büyük eigenvector neredeyse sadece TL sütununu gösterir, çünkü varyansı devasadır. Önce standardize et.
- **Büyük matrix'te tam SVD hesaplamak.** Milyon satırlık bir tabloda bütün singular value'lara ihtiyacın yok; `TruncatedSVD` ya da randomized SVD sadece ilk k tanesini hızla bulur.

## Kendini test et

<details><summary><b>1. A = [[3, 0], [0, 0.5]] matrix'inin eigenvalue ve eigenvector'leri nedir?</b></summary>

Diagonal matrix'in eigenvalue'ları diagonal'deki sayılardır: 3 ve 0,5. Eigenvector'ler eksenlerdir: [1, 0] (3 kat uzar) ve [0, 1] (yarıya iner).
</details>

<details><summary><b>2. Bir matrix'in bir eigenvalue'su 0. Bu matrix'in inverse'ü var mı?</b></summary>

Yok. Determinant eigenvalue'ların çarpımıdır, biri 0 ise determinant da 0. Matrix o eigenvector yönünü sıfıra eziyor; ezilen bilgi geri getirilemez.
</details>

<details><summary><b>3. 1000 × 1000 bir fotoğrafı rank 50 ile saklarsan kaç sayı saklarsın?</b></summary>

Her katman için 1000 (u) + 1000 (v) + 1 (σ) = 2001 sayı, 50 katman için 100.050 sayı. Orijinal 1.000.000 sayıydı, yani yaklaşık %10'u.
</details>

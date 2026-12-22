## Neden bu konu?

Elinde bir soru var ve bu sorunun tam bir cevabı yok. On günün sıcaklığını ve satılan dondurma sayısını biliyorsun; bütün noktalardan geçen bir doğru yok. Yine de "en iyi" doğruyu istiyorsun. Linear algebra'nın bu soruya cevabı tek bir geometrik fikre dayanır: **dik açı**.

Bu konunun üç kelimesi birbirine bağlı:

- **Orthogonality (diklik):** iki vector arasında hiç "ortak yön" olmaması.
- **Projection (izdüşüm):** bir vector'ün başka bir yöndeki gölgesi.
- **Least squares:** tam çözümü olmayan bir denklem sistemine en yakın cevap. Linear regression'ın kalbi budur.

## Inner product ve diklik

İki vector'ün dot product'ı (inner product) ne kadar "aynı yöne baktıklarını" ölçer:

$$a \cdot b = a_1 b_1 + a_2 b_2 + \dots + a_n b_n = \|a\| \, \|b\| \cos\theta$$

- $a_i, b_i$: iki vector'ün $i$'nci bileşenleri; $n$ bileşen sayısı.
- $\|a\|$: $a$'nın uzunluğu; $\theta$: iki vector arasındaki açı.

- Aynı yöne bakıyorlarsa pozitif ve büyük.
- Zıt yönlere bakıyorlarsa negatif.
- **Tam dik iseler sıfır.** Buna **orthogonal** denir: $a \cdot b = 0$.

Diklik "birbirinden bağımsız bilgi" demektir. Kuzeye 3 km yürümek, doğuya ne kadar gittiğin hakkında hiçbir şey söylemez.

> **Gerçek hayatta:** Telefonundaki 4G/5G sinyali tek bir frekansta değil, yüzlerce alt frekansta (subcarrier) aynı anda veri taşır. Bu alt frekanslar matematiksel olarak birbirine **orthogonal** seçilir: birinin dot product'ı ötekiyle sıfırdır. Bu yüzden üst üste binseler bile alıcı her birini ayrı ayrı çözebilir. Aynı fikir bir müzik setinde sol ve sağ hoparlör kanallarında da var.

> **Gerçek hayatta:** Bir film öneri sisteminde her kullanıcı bir vector'dür (her filme verdiği puan). İki kullanıcının vector'leri arasındaki açının cosinüsü (**cosine similarity**) zevklerinin ne kadar benzediğini söyler. Sıfıra yakınsa (neredeyse orthogonal) zevkleri birbiriyle ilgisizdir.

**Orthogonal subspace'ler:** İki alt uzaydaki her vector çifti dikse bu alt uzaylar orthogonal'dir. En önemli örnek: bir matrix'in **row space**'i ile **null space**'i her zaman diktir. $Ax = 0$ demek, $x$'in her satırla dot product'ının sıfır olması demektir.

## Bir doğruya projection

Öğlen güneşi tam tepedeyken bir direğin yerdeki gölgesi, direğin yere **projection**'ıdır. Işık yere dik geldiği için gölge, direğe yerdeki en yakın noktaları verir.

$b$ vector'ünü $a$ yönündeki doğruya izdüşürmek için şunu soruyoruz: $a$'nın hangi katı $b$'ye en yakın? Cevap $\hat{x}\, a$ ise hata $e = b - \hat{x}a$ olur ve en yakın nokta **hatanın doğruya dik olduğu** noktadır:

$$a \cdot (b - \hat{x} a) = 0 \quad\Rightarrow\quad \hat{x} = \frac{a \cdot b}{a \cdot a}, \qquad p = \frac{a \cdot b}{a \cdot a}\, a$$

**Elle örnek:** $a = (2, 1)$, $b = (1, 3)$.

- $a \cdot b = 2 + 3 = 5$, $a \cdot a = 4 + 1 = 5$, yani $\hat{x} = 1$.
- Projection $p = (2, 1)$, hata $e = b - p = (-1, 2)$.
- Kontrol: $e \cdot a = -2 + 2 = 0$. Hata gerçekten dik.

Aşağıda pembe $b$'yi sürükle. Sarı gölge $p$ ve gri kesikli hata $e$ her zaman dik açıda buluşur.

<!-- sim:proj -->

> **Gerçek hayatta:** Rüzgârlı bir günde bisiklet sürüyorsun. Rüzgâr bir vector, senin gidiş yönün başka bir vector. Rüzgârın seni ileri ittiği ya da geri tuttuğu kısım, rüzgârın gidiş yönüne projection'ıdır. Yandan esen kısım (hata vector'ü) seni ne hızlandırır ne yavaşlatır; sadece yana iter.

**Projection matrix:** Aynı işlemi bir matrix olarak yazabiliriz: $P = \dfrac{a a^T}{a^T a}$. İki kez izdüşürmek bir kez izdüşürmekle aynıdır ($P^2 = P$): gölgenin gölgesi yine kendisidir.

## Bir alt uzaya projection

Çoğu zaman bir doğruya değil, birkaç vector'ün oluşturduğu bir düzleme ya da alt uzaya izdüşürmek isteriz. Bu vector'leri bir $A$ matrix'inin sütunlarına koy. $A$'nın column space'indeki en yakın nokta $A\hat{x}$ olsun. Yine aynı kural: hata **bütün sütunlara** dik olmalı.

$$A^T (b - A\hat{x}) = 0 \quad\Rightarrow\quad \boxed{A^T A\, \hat{x} = A^T b}$$

- $A$: sütunları alt uzayı oluşturan matrix; $A^T$ onun transpose'u (satırlar ile sütunlar yer değiştirmiş hâli).
- $b$: izdüşürmek istediğimiz vector; $\hat{x}$: en yakın noktayı veren katsayılar; $b - A\hat{x}$: hata (residual) vector'ü.
- $A^T(b - A\hat{x}) = 0$: hata, $A$'nın bütün sütunlarına diktir.

Bu denkleme **normal equations** denir. "Normal" burada "dik" anlamına gelir.

## Least squares: tam çözüm yoksa en yakın çözüm

$Ax = b$ sisteminde denklem sayısı bilinmeyen sayısından fazlaysa (10 gün, 2 parametre) genelde tam çözüm yoktur: $b$, $A$'nın column space'inin dışındadır. Least squares şunu yapar: $b$'yi column space'e izdüşür, o projection'ı tam çöz.

Bu, hatanın kareleri toplamını (**SSE**, sum of squared errors) en küçük yapmakla aynı şeydir:

$$\min_x \|Ax - b\|^2$$

- $\|Ax - b\|^2$: tahmin $Ax$ ile gerçek $b$ arasındaki farkların kareleri toplamı.
- $\min_x$: bu toplamı en küçük yapan $x$'i ara.

Neden kareler? Çünkü uzunluğun karesi Pisagor'dan gelir ve en kısa uzaklık her zaman dik olanıdır. Geometri (dik açı) ile kalkülüs (türevi sıfırla) aynı cevabı verir.

**Elle örnek:** Üç nokta: (1, 1), (2, 2), (3, 2). Bir doğru $y = b_0 + b_1 x$ arıyoruz.

$$A = \begin{bmatrix} 1 & 1 \\ 1 & 2 \\ 1 & 3 \end{bmatrix}, \quad b = \begin{bmatrix} 1 \\ 2 \\ 2 \end{bmatrix}, \quad A^T A = \begin{bmatrix} 3 & 6 \\ 6 & 14 \end{bmatrix}, \quad A^T b = \begin{bmatrix} 5 \\ 11 \end{bmatrix}$$

$A^TA$'nın determinant'ı $42 - 36 = 6$, çözüm:

$$\hat{x} = \frac{1}{6}\begin{bmatrix} 14 & -6 \\ -6 & 3 \end{bmatrix}\begin{bmatrix} 5 \\ 11 \end{bmatrix} = \begin{bmatrix} 0{,}667 \\ 0{,}5 \end{bmatrix}$$

En iyi doğru $y = 0{,}667 + 0{,}5x$. Tahminler 1,167, 1,667, 2,167; residual'lar −0,167, +0,333, −0,167. Kontrol:

- Residual'ların toplamı 0 (birinci sütuna, yani "hep 1" sütununa dik).
- Residual'ların $x$ ile dot product'ı: $-0{,}167 + 0{,}667 - 0{,}5 = 0$ (ikinci sütuna dik).
- SSE = 0,0278 + 0,111 + 0,0278 = 0,167. Hiçbir doğru bundan küçük SSE veremez.

Şimdi aynı işi kendin dene. Sıcaklık arttıkça dondurma satışı artıyor. Kaydırıcılarla doğrunun intercept ve eğimini değiştir, kırmızı kareleri (her noktanın hatasının karesi) olabildiğince küçült. Sonra **Least squares** düğmesine bas. Noktaları da sürükleyebilirsin.

<!-- sim:lsq -->

Bu veride en iyi doğru yaklaşık $\text{dondurma} = -64{,}6 + 13{,}6 \times \text{sıcaklık}$: her ek derece yaklaşık 14 dondurma daha demek.

> **Gerçek hayatta:** Excel'de bir grafiğe "trendline" eklediğinde, telefonundaki adım sayacı kalibre edildiğinde ya da GPS alıcın dört uydudan gelen ve hepsi biraz hatalı olan uzaklıkları birleştirip konumunu bulduğunda arka planda least squares çalışır. GPS'te bilinmeyen 4 (x, y, z ve saat hatası), ölçüm ise çoğu zaman 4'ten fazladır; tam çözüm yoktur, en yakın çözüm vardır.

## Orthonormal basis: işi kolaylaştıran eksenler

Eksenlerin birbirine dik ve her birinin uzunluğu 1 ise bu eksenlere **orthonormal** denir. Bunları bir $Q$ matrix'inin sütunlarına koyarsan:

$$Q^T Q = I$$

- $Q$: sütunları birbirine dik ve uzunluğu 1 olan matrix; $Q^T$ onun transpose'u.
- $I$: identity matrix (köşegeni 1, geri kalanı 0). $Q^TQ = I$, "sütunların kendileriyle dot product'ı 1, birbirleriyle 0" demektir.

Bunun pratik anlamı: orthonormal bir basis'te bir vector'ün koordinatlarını bulmak için denklem çözmen gerekmez, sadece dot product alırsın: $c_i = q_i \cdot b$. Normal equations da $\hat{x} = Q^T b$ olur; inverse almaya gerek kalmaz.

> **Gerçek hayatta:** Bir şehrin sokakları dik bir ızgaraysa (orthogonal) "3 blok doğu, 2 blok kuzey" demek yeterlidir; her yön diğerinden bağımsızdır. Sokaklar eğri ve birbirine açılıysa aynı yeri tarif etmek için bir denklem çözmen gerekir.

## Gram-Schmidt: eğri eksenleri düzeltmek

Elinde birbirine dik olmayan vector'ler varsa onları aynı alt uzayı kapsayan orthonormal vector'lere dönüştürebilirsin. Fikir: her yeni vector'den, öncekilerin yönündeki kısmı (projection'ları) çıkar, kalanı 1 uzunluğa getir.

**Elle örnek:** $v_1 = (1, 1, 0)$, $v_2 = (1, 0, 1)$.

1. $q_1 = v_1 / \|v_1\| = (1, 1, 0)/\sqrt{2} = (0{,}707;\ 0{,}707;\ 0)$.
2. $v_2$'nin $q_1$ yönündeki kısmı: $(v_2 \cdot q_1)\, q_1 = 0{,}707 \cdot q_1 = (0{,}5;\ 0{,}5;\ 0)$.
3. Kalan: $v_2 - (0{,}5;\ 0{,}5;\ 0) = (0{,}5;\ -0{,}5;\ 1)$. Kontrol: $q_1$ ile dot product'ı 0.
4. Uzunluğu $\sqrt{1{,}5} = 1{,}225$, yani $q_2 = (0{,}408;\ -0{,}408;\ 0{,}816)$.

Bu işlemi matrix olarak yazınca **QR decomposition** çıkar: $A = QR$. $Q$'nun sütunları orthonormal, $R$ üst üçgen. Least squares $R\hat{x} = Q^T b$ olur ve geri yerine koyma ile çözülür. Bilgisayar kütüphaneleri least squares'i normal equations ile değil, QR (ya da SVD) ile çözer.

> **Gerçek hayatta:** Bir anket "gelir" ve "harcama" sorularını soruyor. İkisi çok ilişkili, neredeyse aynı yöne bakıyorlar. Gram-Schmidt şunu sorar: harcamanın gelirle **açıklanamayan** kısmı ne? Bu kalan kısım ("gelirine göre fazla harcayan" bilgisi) gelire dik yeni bir değişkendir. Regression'da "diğer değişkenleri kontrol ederek" etkiyi ölçmenin geometrik anlamı budur.

## Orthogonal matrix'ler: şekli bozmayan dönüşümler

Kare bir $Q$ matrix'inin sütunları orthonormal ise ona **orthogonal matrix** denir. Özellikleri:

- $Q^{-1} = Q^T$: inverse almak bedava.
- Uzunlukları ve açıları korur: $\|Qx\| = \|x\|$. Sadece döndürür ya da aynalar.
- Determinant'ı +1 (rotation) ya da −1 (reflection).
- Condition number'ı 1: sayısal olarak en güvenli matrix'tir.

> **Gerçek hayatta:** Telefonunu yan çevirdiğinde ekrandaki fotoğraf döner ama kimsenin yüzü uzayıp kısalmaz. Bu dönüşüm bir rotation matrix'tir, yani orthogonal. PCA da veriyi yeni orthogonal eksenlere döndürür; noktalar arası uzaklıklar değişmez, sadece bakış açısı değişir.

## ML'de nerede?

| Nerede | Orthogonality'nin rolü |
|---|---|
| Linear regression | Katsayılar normal equations'ın çözümü; residual'lar her feature'a dik |
| PCA | Principal component'ler orthogonal; birbirinin tekrarı değil |
| SVD | $A = U\Sigma V^T$, $U$ ve $V$ orthogonal |
| Recommendation, NLP | Cosine similarity ile benzerlik |
| Deep learning | Orthogonal weight initialization gradient'lerin patlamasını ya da sönmesini azaltır |
| Double ML (causal) | Önce feature'ların etkisini "çıkar" (residualize), kalan dik parçalarla etkiyi ölç |
| Signal processing | Fourier basis'i orthogonal: bir ses frekanslarına ayrılabilir |

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. Normal equations sayısal olarak hassas.**
$A^TA$ oluşturmak condition number'ın karesini alır. $A$'nın condition number'ı $10^6$ ise $A^TA$'nınki $10^{12}$ olur ve 16 basamaklı hesapta yarı basamaklar kaybolur.
- *Fark etme:* `np.linalg.cond(A)` büyük (örneğin $10^6$'dan fazla); katsayılar küçük veri değişikliklerinde çok oynuyor. Yüksek dereceli polynomial fit'lerde sık olur.
- *Çözüm:* `np.linalg.lstsq` (SVD) ya da QR kullan; feature'ları ölçekle (standardize); polynomial'da $x$'i merkezle ya da orthogonal polynomial'lar kullan.

**2. Outlier'lar doğruyu kendine çeker.**
Hata kareleri alındığı için 10 birimlik bir hata 100 birim ceza verir; tek bir yanlış ölçüm bütün doğruyu çevirir.
- *Fark etme:* residual plot'ta tek başına uzak noktalar; o noktayı çıkarınca eğimin çok değişmesi (Cook's distance).
- *Çözüm:* veri hatasıysa düzelt; değilse Huber loss, RANSAC ya da quantile regression gibi robust yöntemler.

**3. Sütunlar neredeyse aynı yöne bakıyor (multicollinearity).**
İki feature neredeyse paralelse $A^TA$ neredeyse singular olur; katsayılar çok büyük ve işareti tuhaf çıkar.
- *Fark etme:* yüksek condition number, VIF > 10, katsayıların standart hatalarının çok büyük olması.
- *Çözüm:* birini çıkar ya da birleştir, PCA ile orthogonal bileşenlere geç, ya da ridge regression kullan ($A^TA + \lambda I$ her zaman tersi alınabilir).

**4. Klasik Gram-Schmidt diklikten kayar.**
Yuvarlama hataları birikir; büyük matrix'lerde çıkan $Q$'nun sütunları artık tam dik olmaz.
- *Fark etme:* `np.abs(Q.T @ Q - np.eye(k)).max()` sıfırdan belirgin büyük.
- *Çözüm:* modified Gram-Schmidt ya da Householder reflection'ları kullanan `np.linalg.qr`.

**5. Veri aralığının dışına extrapolation.**
Doğru 14–35 °C arasında öğrenildi. 45 °C'de modelin söylediği "yaklaşık 546 dondurma" güvenilir değildir: o bölgede hiç veri yok ve sıcakta insanlar dışarı çıkmayı bırakabilir.
- *Fark etme:* yeni noktanın feature değerleri eğitim aralığının dışında; leverage değeri yüksek.
- *Çözüm:* bu bölgeye tahmin verirken uyar, prediction interval'ı göster, mümkünse o bölgeden veri topla.

## Python

```python
import numpy as np

# Bir doğruya projection
a = np.array([2., 1.]); b = np.array([1., 3.])
p = (a @ b) / (a @ a) * a          # [2, 1]
e = b - p                          # [-1, 2]
print(e @ a)                       # 0.0, dik

# Least squares: dondurma örneği
D = np.array([[14,120],[17,160],[20,210],[23,230],[26,300],
              [29,320],[32,390],[35,400],[22,260],[30,330]], float)
A = np.column_stack([np.ones(len(D)), D[:, 0]])
y = D[:, 1]

x_ne = np.linalg.solve(A.T @ A, A.T @ y)        # normal equations (öğretici)
x_ls, *_ = np.linalg.lstsq(A, y, rcond=None)    # önerilen yol (SVD)
print(x_ls)                                      # [-64.6, 13.57]
r = y - A @ x_ls
print(A.T @ r)                                   # ~[0, 0]: residual'lar sütunlara dik

# QR ile
Q, R = np.linalg.qr(A)
x_qr = np.linalg.solve(R, Q.T @ y)

# Condition number karesi alınır
print(np.linalg.cond(A), np.linalg.cond(A.T @ A))

# Orthogonal matrix: 30 derece rotation
t = np.pi / 6
Qr = np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]])
print(np.allclose(Qr.T @ Qr, np.eye(2)), np.linalg.det(Qr))   # True 1.0
```

scikit-learn'deki `LinearRegression` da arka planda aynı least squares problemini çözer.

## Sık yapılan hatalar

- **"Orthogonal" ile "bağımsız"ı karıştırmak.** Her orthogonal vector kümesi linearly independent'tır, ama tersi doğru değil: (1, 0) ve (1, 1) bağımsızdır ama dik değildir. İstatistikte de "korelasyonu sıfır" (merkezlenmiş vector'ler dik) her zaman "istatistiksel olarak bağımsız" demek değildir.
- **Normal equations'ı kodda doğrudan kullanmak.** `inv(A.T @ A) @ A.T @ y` öğretici ama kırılgandır. `lstsq` kullan.
- **Intercept sütununu unutmak.** $A$'ya "hep 1" sütunu eklemezsen doğru orijinden geçmeye zorlanır ve residual'ların toplamı sıfır olmaz.
- **Least squares'in "doğru modeli" bulduğunu sanmak.** Sadece seçtiğin modelin (örneğin bir doğru) içinde en iyisini bulur. Gerçek ilişki eğriyse residual plot'ta bir desen görürsün.

## Kendini test et

<details><summary><b>1. a = (1, 1) ve b = (3, 1). b'nin a üzerine projection'ı ve hata vector'ü nedir?</b></summary>

$a \cdot b = 4$, $a \cdot a = 2$, $\hat{x} = 2$. Projection $p = (2, 2)$, hata $e = (1, -1)$. Kontrol: $e \cdot a = 1 - 1 = 0$.
</details>

<details><summary><b>2. Bir linear regression'da intercept varsa residual'ların toplamı neden tam sıfırdır?</b></summary>

Normal equations residual'ın $A$'nın her sütununa dik olmasını ister. Intercept'in sütunu "hep 1" vector'üdür. Bir vector'ün "hep 1" ile dot product'ı, elemanlarının toplamıdır. Bu yüzden toplam sıfırdır.
</details>

<details><summary><b>3. Q orthogonal bir 3×3 matrix. Qx = b sistemini en hızlı nasıl çözersin, ve ||Qx|| ile ||x|| arasında ne ilişki var?</b></summary>

$x = Q^T b$: inverse yerine transpose yeterli, denklem çözmeye gerek yok. Orthogonal matrix uzunluğu korur: $\|Qx\| = \|x\|$.
</details>

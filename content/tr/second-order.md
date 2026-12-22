## Neden bu konu?

Gradient descent sadece **eğimi** bilir: "aşağısı şu tarafta". Ama ne kadar yürüyeceğini bilmez; bu yüzden learning rate diye bir ayara ihtiyaç duyar ve basık vadilerde zikzak çizer. **Second-order** yöntemler bir bilgi daha kullanır: **eğrilik** (curvature), yani eğimin ne kadar hızlı değiştiği. Eğriliği bilen biri "dip tam şurada" diyebilir ve oraya tek hamlede zıplar.

Bu fikrin en saf hâli **Newton method**, pratikte en çok kullanılan hâli **BFGS** ve onun hafıza dostu versiyonu **L-BFGS**. scikit-learn'deki `LogisticRegression` varsayılan olarak L-BFGS ile eğitilir; yani bu konuyu fark etmeden zaten kullanıyorsun.

## Newton method: parabol oturt, dibine zıpla

Önceki konulardaki Taylor approximation'ı hatırla. Bir noktanın yakınında fonksiyon, bir parabole benzer:

$$f(x + h) \approx f(x) + f'(x)\, h + \tfrac{1}{2} f''(x)\, h^2$$

Bu parabolün en alt noktası, derivative'i sıfır yapan $h$'dir: $f'(x) + f''(x)\, h = 0$. Buradan Newton adımı çıkar:

$$x \leftarrow x - \frac{f'(x)}{f''(x)}$$

- $f'(x)$: eğim (birinci derivative); $f''(x)$: eğrilik (ikinci derivative). Adım, eğimin eğriliğe bölümüdür.

Gradient descent'teki sabit learning rate'in yerinde artık $\frac{1}{f''(x)}$ var: eğrilik büyükse (dar çukur) küçük adım, eğrilik küçükse (geniş çukur) büyük adım. Adım boyunu fonksiyonun kendisi söylüyor.

### Sayılarla: Newton ve gradient descent yan yana

$f(x) = e^x - 2x$'in minimumunu arayalım. $f'(x) = e^x - 2$, $f''(x) = e^x$; minimum $x^* = \ln 2 = 0{,}693147$'de. İkisi de $x = 0$'dan başlıyor.

**Newton'un ilk adımı, açık açık:** $f'(0) = 1 - 2 = -1$, $f''(0) = 1$. Adım $-f'/f'' = 1$, yeni $x = 1$. İkinci adım: $f'(1) = e - 2 = 0{,}718$, $f''(1) = e = 2{,}718$, yeni $x = 1 - 0{,}718/2{,}718 = 0{,}7358$.

| Adım | Newton $x$ | Newton hatası | GD ($\eta = 0{,}2$) $x$ | GD hatası |
|---|---|---|---|---|
| 0 | 0 | 0,69 | 0 | 0,69 |
| 1 | 1 | 0,31 | 0,200 | 0,49 |
| 2 | 0,7358 | 0,043 | 0,356 | 0,34 |
| 3 | 0,6940 | 0,0009 | 0,470 | 0,22 |
| 4 | 0,693148 | 0,0000004 | 0,550 | 0,14 |

Newton'un hatası 0,043 → 0,0009 → 0,0000004: her adımda kabaca **karesi** (quadratic convergence). GD'nin hatası her adımda sabit bir oranla (yaklaşık 0,65 ile çarpılarak) azalıyor: **linear convergence**; 8. adımda bile hata 0,02. İlk adımda Newton hedefi geçti (0,69 yerine 1'e gitti), çünkü $x = 0$'da fonksiyon parabolden uzak; dibe yaklaştıkça parabol yaklaşımı mükemmelleşiyor.

<!-- sim:newton1d -->

> **Gerçek hayatta:** Karanlık bir odada bir kâsenin dibini arıyorsun. Gradient descent elinle eğimi yoklayıp küçük adımlarla ilerlemek gibi. Newton ise kâsenin kenarını elleyip "eğimi bu, ne kadar hızlı düzleştiği de bu; o zaman dip 12 cm ileride" diye hesaplayıp elini doğrudan oraya koymak gibi. Kâse gerçekten parabol şeklindeyse ilk seferde bulursun.

### Neden bu kadar hızlı?

Newton, dibe yaklaştığında **quadratic convergence** gösterir: hata her adımda kabaca kendi karesine iner. Hata 0,1 ise sonraki adımda 0,01, sonra 0,0001, sonra 0,00000001. Doğru basamak sayısı her adımda ikiye katlanır. Gradient descent ise **linear convergence** gösterir: hata her adımda sabit bir oranla (örneğin yarıya) iner.

<!-- fig:sqrt -->

> **Gerçek hayatta:** Hesap makineleri ve işlemciler √ işlemini aşağı yukarı böyle yapar. Aynı yöntem 4.000 yıl önce Babil'de de kullanılıyordu: "tahminini al, sayıyı tahmine böl, ikisinin ortalamasını al." Bu, $x^2 - a = 0$ denkleminin köküne uygulanmış Newton method'dur.

## Çok boyutta: Hessian

Birden fazla parametre olduğunda ikinci derivative bir sayı değil, bir matrix olur: **Hessian** $H$. Her elemanı, iki parametreye göre ikinci partial derivative'dir:

$$H_{ij} = \frac{\partial^2 f}{\partial w_i \, \partial w_j} \qquad w \leftarrow w - H^{-1} \nabla f(w)$$

- $w$: parametre vector'ü; $w_i, w_j$: onun $i$'nci ve $j$'nci elemanları.
- $H_{ij}$: Hessian'ın $i$'nci satır, $j$'nci sütundaki elemanı; $H^{-1}$: Hessian'ın inverse'ü; $\nabla f(w)$: gradient.

Hessian eğriliği her yönde ölçer. Önceki konudaki basık vadi problemini hatırla: bir yön dik, bir yön düzdü. $H^{-1}$ ile çarpmak, dik yöndeki adımı kısaltıp düz yöndekini uzatır; basık ellipse'i yuvarlak bir kaseye çevirir. Bu yüzden Newton feature scaling'e duyarsızdır ve tam parabol şeklindeki bir loss'ta (linear regression'ın MSE'si gibi) **tek adımda** cevabı bulur.

**Örnek:** $f(x, y) = x^2 + 3y^2$, başlangıç $(1, 1)$.

$$\nabla f = [2x,\; 6y] = [2, 6] \qquad H = \begin{bmatrix} 2 & 0 \\ 0 & 6 \end{bmatrix} \qquad H^{-1} \nabla f = [1, 1]$$

Newton adımı: $(1, 1) - (1, 1) = (0, 0)$. Tek adımda minimum. Gradient descent η = 0,1 ile aynı yerden başlasaydı ilk adımda (0,8; 0,4)'e giderdi.

### Logistic regression'da Newton (IRLS), bir adım elle

Gradient descent sayfasındaki 4 müşterili örnek ($x$ = e-posta açma sayısı 1, 2, 3, 4; $y$ = 0, 0, 1, 1). Parametreler $(w, b)$, başlangıç (0, 0), herkes için $p = 0{,}5$.

- **Gradient:** $\frac1n \sum (p_i - y_i)\,[x_i, 1] = [-0{,}5,\; 0]$ (GD sayfasında elle bulmuştuk).
- **Hessian:** logistic regression'da $H = \frac1n \sum p_i (1 - p_i)\, [x_i, 1]^\top [x_i, 1]$. Herkes için $p(1-p) = 0{,}25$; $\overline{x^2} = 7{,}5$, $\bar x = 2{,}5$:

$$H = 0{,}25 \begin{pmatrix} 7{,}5 & 2{,}5 \\ 2{,}5 & 1 \end{pmatrix} = \begin{pmatrix} 1{,}875 & 0{,}625 \\ 0{,}625 & 0{,}25 \end{pmatrix}$$

- **Newton adımı:** $H^{-1} \nabla L$'yi çöz: sonuç $(-1{,}6;\ 4)$. Yeni parametreler $(0, 0) - (-1{,}6;\ 4) = (1{,}6;\ -4)$.
- **Loss:** 0,693'ten **0,229**'a. Aynı yerden GD'nin bir adımı (η = 0,5) loss'u sadece 0,625'e indirmişti.

Newton, $p(1-p)$ ağırlıklarıyla her adımda bir weighted least squares problemi çözer; bu yüzden istatistikte adı **IRLS** (iteratively reweighted least squares). statsmodels'in `Logit` ve GLM'leri böyle çalışır.

**Bir uyarı, aynı örnekten:** adımlara devam edersen $(w, b)$ = (1,6; −4) → (2,8; −7,1) → (4,5; −11,3) → (6,6; −16,4) ... sonsuza gider ve loss 0'a yaklaşır. Çünkü bu 4 nokta **tamamen ayrılabilir** ($x \le 2$ hep 0, $x \ge 3$ hep 1): her zaman daha keskin bir sigmoid daha iyi. Maximum likelihood tahmini yoktur (perfect separation). Pratikte çözüm regularization (L2 cezası): scikit-learn'ün `LogisticRegression`'ı bu yüzden varsayılan olarak C = 1 ile cezalandırır.

<!-- sim:banana -->

## Newton'un üç sorunu ve çözümleri

**1. Eğrilik negatifse ters yöne gider.** Hessian positive definite değilse (eyer noktası ya da tepe yakınında) oturtulan parabol ters döner ve Newton maksimuma doğru zıplar. Simulation'daki "İki çukur" fonksiyonunda bunu gördün.

- *Nasıl anlarım?* Adımdan sonra loss artıyorsa ya da Hessian'ın negatif eigenvalue'su varsa.
- *Nasıl çözerim?* **Line search** (adım loss'u düşürmüyorsa adımı kısalt), **damping** (Hessian'a $\lambda I$ ekleyip onu positive definite yap; Levenberg-Marquardt bu fikir) ya da trust region yöntemleri. Pratik kütüphaneler bunu içeride yapar.

**Damping, sayılarla:** Hessian $\begin{pmatrix} 2 & 0 \\ 0 & -1 \end{pmatrix}$ (bir yönde çukur, diğerinde tepe: saddle). Newton ikinci yönde yokuş yukarı gider. $\lambda = 1{,}5$ ekle: $H + 1{,}5 I = \begin{pmatrix} 3{,}5 & 0 \\ 0 & 0{,}5 \end{pmatrix}$, iki eigenvalue da pozitif. Adım artık her yönde aşağı bakar. $\lambda$ büyüdükçe adım gradient descent'e ($-\nabla f / \lambda$), küçüldükçe Newton'a benzer: Levenberg-Marquardt ikisi arasında kayar.

**2. Hessian pahalıdır.** 1 milyon parametreli bir modelde Hessian $10^6 \times 10^6 = 10^{12}$ sayılık bir matrix; saklamak bile imkânsız, tersini almak $n^3$ işlem.

- *Nasıl anlarım?* Parametre sayısı birkaç binin üstündeyse tam Newton pratik değildir.
- *Nasıl çözerim?* **Quasi-Newton** yöntemleri (aşağıda) ya da sadece Hessian-vector çarpımı kullanan Newton-CG.

**3. Gürültülü mini-batch'lerle iyi çalışmaz.** Eğrilik tahmini gürültüye çok duyarlıdır.

- *Nasıl çözerim?* Data hafızaya sığıyorsa full-batch L-BFGS; deep learning ölçeğinde Adam gibi first-order yöntemler.

## Quasi-Newton: BFGS ve L-BFGS

BFGS'in fikri zarif: Hessian'ı hiç hesaplama, **gradient'lerin nasıl değiştiğini izleyerek tahmin et**. İki adım arasında konum $s$ kadar, gradient $y$ kadar değiştiyse eğrilik kabaca $y / s$'dir. BFGS her adımda bu bilgiyle ters Hessian tahminini günceller. Birkaç adım sonra tahmin, gerçek Hessian'a epey yaklaşır ve yöntem neredeyse Newton kadar hızlı ilerler.

**BFGS'in temel fikri, tek boyutta sayılarla:** yine $f(x) = e^x - 2x$. $x_0 = 0$'da $f' = -1$, $x_1 = 1$'de $f' = 0{,}718$. Konum değişimi $s = 1$, gradient değişimi $y = 1{,}718$. Eğrilik tahmini $y / s = 1{,}718$; gerçek ikinci derivative aralığın ortasında $e^{0{,}5} = 1{,}649$. İkinci derivative'i hiç hesaplamadan, sadece iki gradient'ten %4 hatayla tahmin ettik. Buna **secant condition** denir; BFGS bunu çok boyutta, ters Hessian matrisi için yapar.

**L-BFGS** (limited-memory BFGS) bütün matrix yerine sadece son 5-20 adımın $s$ ve $y$ vector'lerini saklar. Hafıza $n^2$ yerine $n$ ile büyür; bu yüzden milyonlarca parametreli logistic regression ve CRF gibi modellerde standarttır.

> **Gerçek hayatta:** Yeni bir şehirde araba kullanıyorsun ve trafiğin haritası yok. Her kavşakta "bu yoldan geçince ne kadar hızlandım ya da yavaşladım" diye not tutuyorsun. Birkaç gün sonra şehrin trafik yapısını (Hessian) hiç ölçmeden, gözlemlerinden tahmin edebiliyorsun. L-BFGS ise sadece son birkaç günün notlarını tutan, eski defterleri atan sürücü.

## Hangi optimizer ne zaman?

| Durum | Öneri |
|---|---|
| Az parametre (< birkaç bin), düzgün fonksiyon | Newton ya da BFGS |
| Çok parametre, data hafızaya sığıyor (logistic regression, GLM) | L-BFGS |
| Deep learning, mini-batch, milyonlarca parametre | SGD + momentum ya da Adam |
| Gradient yok ya da fonksiyon gürültülü | Derivative-free yöntemler (Nelder-Mead, Bayesian optimization) |

## Python

```python
import numpy as np
from scipy.optimize import minimize, rosen, rosen_der, rosen_hess

x0 = np.array([-1.5, 2.2])

minimize(rosen, x0, method='BFGS', jac=rosen_der)                  # quasi-Newton
minimize(rosen, x0, method='L-BFGS-B', jac=rosen_der)              # az hafıza, sınır destekli
minimize(rosen, x0, method='Newton-CG', jac=rosen_der, hess=rosen_hess)
# Sonuçtaki nit (iterasyon) ve nfev (fonksiyon çağrısı) sayılarını karşılaştır

# scikit-learn'de zaten kullanıyorsun:
from sklearn.linear_model import LogisticRegression
LogisticRegression(solver='lbfgs')        # varsayılan solver
LogisticRegression(solver='newton-cg')    # Hessian-vector çarpımlı Newton

# Babil / Newton ile karekök
x, a = 1.0, 2.0
for _ in range(5):
    x = (x + a / x) / 2
x                                         # 1.4142135623730951
```

## Sık yapılan hatalar

- **Newton'u eyer noktası yakınında korumasız kullanmak.** Line search ya da damping olmadan loss artabilir. Hazır kütüphanelerin (scipy, statsmodels) korumalı versiyonlarını kullan.
- **Logistic regression "did not converge" uyarısını görmezden gelmek.** Genelde feature'lar ölçeklenmemiştir ya da `max_iter` azdır. Önce `StandardScaler` ekle, sonra `max_iter`'ı artır.
- **Deep learning'de L-BFGS denemek.** Mini-batch gürültüsü eğrilik tahminini bozar ve her adım pahalıdır; Adam/SGD daha uygun.
- **Hessian'ı sonlu farklarla elle hesaplamak.** $n^2$ fonksiyon çağrısı gerekir ve sayısal hata büyüktür. Autograd ya da quasi-Newton kullan.

## Kendini test et

<details><summary><b>1. f(x) = (x − 4)² için x = 10'dan bir Newton adımı atarsan nereye gidersin?</b></summary>

$f'(x) = 2(x - 4) = 12$, $f''(x) = 2$. Yeni $x = 10 - 12/2 = 4$. Fonksiyon parabol olduğu için tek adımda tam minimum.
</details>

<details><summary><b>2. Newton'da bir adımda hata 0,02 ise sonraki iki adımda kabaca ne olur?</b></summary>

Quadratic convergence: yaklaşık 0,0004, sonra yaklaşık 0,00000016. Doğru basamak sayısı her adımda iki katına çıkar.
</details>

<details><summary><b>3. 50.000 parametreli bir model için tam Hessian'ı saklamak kaç sayı gerektirir? L-BFGS (m = 10) kaç sayı saklar?</b></summary>

Hessian $50.000^2 = 2{,}5$ milyar sayı. L-BFGS 10 çift vector saklar: $2 \cdot 10 \cdot 50.000 = 1$ milyon sayı, yani 2.500 kat daha az.
</details>

<details><summary><b>4. Logistic regression'ı Newton ile eğitirken parametreler her iterasyonda büyüyor ve "did not converge" uyarısı geliyor. Data'da ne olabilir?</b></summary>

Büyük ihtimalle **perfect separation** (ya da neredeyse): bir feature ya da feature kombinasyonu sınıfları tamamen ayırıyor. Loss'u sıfıra yaklaştırmak için katsayılar sonsuza gider ve maximum likelihood tahmini yoktur. Çözümler: L2 regularization, sınıfları ayıran feature'ı incelemek (bazen bir leakage işaretidir: örneğin hedefle aynı bilgiyi taşıyan bir sütun), ya da Firth'in penalize edilmiş logistic regression'ı.
</details>

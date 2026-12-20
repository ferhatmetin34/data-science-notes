## Neden bu konu?

Gerçek kararlar hep bir sınırın içinde verilir. Bütçe sınırlı, fabrikanın kapasitesi sınırlı, bir modelin ağırlıklarının toplamı belli bir değeri aşmamalı, bir portföyün ağırlıkları toplamı 1 olmalı. Şimdiye kadarki optimization konularında istediğimiz yöne serbestçe yürüyebiliyorduk; burada bir **kısıt** (constraint) var ve sadece onun üzerinde dolaşabiliyoruz.

Bu konunun kahramanı **Lagrange multiplier** yöntemi. Hem kısıtlı bir problemi çözmenin genel bir yolunu verir, hem de bonus olarak bir sayı üretir: **kısıtı biraz gevşetsek ne kazanırız?** Bu sayı ekonomide shadow price, ML'de regularization'ın arkasındaki fikir, SVM'de de modelin kalbidir.

## Bir yürüyüş yolu ve dağ

Bir dağın yamacında, önceden çizilmiş bir patika üzerinde yürüyorsun. Patikadan çıkamazsın. Soru: patika üzerinde en yüksek nokta neresi?

Patikanın en yüksek noktasında patika, dağın eş yükseklik çizgilerinden (contour) birine **teğet** olur. Teğet değilse patika bir contour'u kesiyordur, yani o çizgiden bir tarafa doğru ilerlemek seni daha yukarı çıkarır; demek ki en yüksek nokta değilsin.

"Teğet" demek, iki eğrinin o noktadaki **gradient'lerinin aynı doğru üzerinde** olması demek:

$$\nabla f = \lambda \, \nabla g$$

$f$ yükseklik (maksimize etmek istediğimiz şey), $g(x, y) = c$ patika (kısıt), $\lambda$ da iki gradient arasındaki oran: **Lagrange multiplier**.

<!-- sim:lagcircle -->

## Tarif: Lagrange fonksiyonu

Problemi "f'yi maksimize et, öyle ki $g(x, y) = c$" olarak yazalım. Yeni bir fonksiyon tanımla:

$$\mathcal{L}(x, y, \lambda) = f(x, y) - \lambda \, \big(g(x, y) - c\big)$$

Bütün partial derivative'leri sıfıra eşitle:

$$\frac{\partial \mathcal{L}}{\partial x} = 0, \quad \frac{\partial \mathcal{L}}{\partial y} = 0, \quad \frac{\partial \mathcal{L}}{\partial \lambda} = 0$$

İlk ikisi $\nabla f = \lambda \nabla g$ koşulu, üçüncüsü kısıtın kendisi. Kısıtlı problemi, kısıtsız bir problemin düz noktalarını bulmaya çevirdik.

**Örnek:** Toplamı 10 olan iki pozitif sayının çarpımı en fazla ne olabilir? $f = xy$, $g = x + y = 10$.

$$\mathcal{L} = xy - \lambda (x + y - 10)$$

$$y - \lambda = 0, \qquad x - \lambda = 0, \qquad x + y = 10 \;\Rightarrow\; x = y = 5, \; \lambda = 5, \; f = 25$$

> **Gerçek hayatta:** 40 metre çitle dikdörtgen bir bahçe çevireceksin ve alanın en büyük olmasını istiyorsun. Kenarlar $x$ ve $y$, kısıt $2x + 2y = 40$. Aynı hesap: $x = y = 10$, alan 100 m². Kare, aynı çevreyle en büyük alanı veren dikdörtgendir. Ambalaj tasarımında "aynı malzemeyle en çok hacim" problemleri de Lagrange ile çözülür.

## λ ne anlatıyor? Shadow price

$\lambda$ sadece bir yardımcı değişken değil, en değerli çıktılardan biri:

$$\lambda = \frac{d f^*}{d c}$$

Yani kısıttaki sabit $c$'yi 1 birim artırırsan en iyi değer $f^*$ yaklaşık $\lambda$ kadar artar. Yukarıdaki örnekte toplam 10 yerine 11 olsaydı en büyük çarpım $5{,}5^2 = 30{,}25$ olurdu; artış 5,25, yani $\lambda = 5$'e çok yakın.

<!-- sim:lagrange -->

> **Gerçek hayatta:** Bir fabrika müdürü "bir makine saati daha kiralarsam kârım ne kadar artar?" diye soruyor. Cevap, makine saati kısıtının Lagrange multiplier'ı, yani shadow price'ıdır. Bir saatin kirası shadow price'tan düşükse kiralamak mantıklıdır. Bir kısıt hiç zorlamıyorsa (makineler zaten boş duruyorsa) shadow price sıfırdır: o kaynağı artırmak hiçbir şey kazandırmaz.

## Eşitsizlik kısıtları: KKT koşullarına ilk bakış

Gerçek kısıtlar çoğu zaman eşitlik değil, eşitsizliktir: "bütçeyi aşma" ($g \le c$), "kapasiteyi aşma". İki durum var:

- **Kısıt aktif değil:** En iyi nokta sınırın içinde kalıyor (bütçeyi tamamen harcamak gerekmiyor). O zaman kısıt yokmuş gibi çözülür ve $\lambda = 0$.
- **Kısıt aktif:** En iyi nokta tam sınırın üzerinde. O zaman eşitlik gibi davranır ve $\lambda > 0$ olur.

Bu iki durumu tek bir koşulda birleştiren kurala **complementary slackness** denir: $\lambda \cdot (g - c) = 0$. Ya kısıt sıkı ($g = c$) ya da multiplier sıfır. Bu, eşitlik koşulları ve $\lambda \ge 0$ ile birlikte **KKT (Karush-Kuhn-Tucker) koşulları** adını alır. Convex optimization konusunda ayrıntılı göreceğiz.

> **Gerçek hayatta:** Diyet yapan biri "günde en fazla 2.000 kalori" kısıtıyla en çok proteini almak istiyor. Protein kaynakları yeterince kalorili ise kısıt aktiftir: 2.000'e kadar yer, ve ek 100 kalori izni daha fazla protein demektir ($\lambda > 0$). Ama zaten 1.500 kaloride bütün protein ihtiyacını karşılıyorsa kısıt aktif değildir; sınırı gevşetmek hiçbir şey değiştirmez ($\lambda = 0$).

## ML'de nerede karşına çıkar?

- **Ridge ve Lasso regularization:** "Loss'u küçült, öyle ki ağırlıkların büyüklüğü $\le t$." Lagrange ile bu, "Loss + $\lambda \cdot$ ağırlık cezası" hâline gelir. Regularization'daki $\lambda$ tam olarak bir Lagrange multiplier'dır.
- **SVM:** Margin'i en büyük yapan sınırı, "her nokta doğru tarafta kalsın" kısıtları altında arar. Çözümde $\lambda$'sı sıfır olmayan noktalar **support vector**'lerdir; diğer noktalar modeli hiç etkilemez.
- **PCA:** "Varyansı maksimize et, öyle ki yön vector'ünün uzunluğu 1 olsun." Lagrange koşulu $\Sigma w = \lambda w$ çıkar: eigenvalue problemi! Önceki konudaki eigenvector'ler buradan gelir.
- **Maximum entropy, portföy optimizasyonu, olasılıkların toplamının 1 olması** gibi pek çok yerde.

## Python

```python
import numpy as np
import sympy as sp
from scipy.optimize import minimize

# 1) Sembolik çözüm: f = x*y, x + y = 10
x, y, lam = sp.symbols('x y lam', real=True)
Lg = x*y - lam*(x + y - 10)
sp.solve([sp.diff(Lg, v) for v in (x, y, lam)], (x, y, lam), dict=True)
# [{x: 5, y: 5, lam: 5}]

# 2) Çember üzerinde f = x^2 - y^2 (max 1, min -1)
Lg = x**2 - y**2 - lam*(x**2 + y**2 - 1)
sp.solve([sp.diff(Lg, v) for v in (x, y, lam)], (x, y, lam), dict=True)

# 3) Sayısal çözüm: bütçe kısıtlı fayda (scipy minimize eder, bu yüzden -U)
a, px, py, B = 0.5, 50, 200, 1000
U = lambda z: -(z[0]**a * z[1]**(1 - a))
cons = [{'type': 'ineq', 'fun': lambda z: B - px*z[0] - py*z[1]}]   # bütçeyi aşma
res = minimize(U, x0=[1, 1], constraints=cons, bounds=[(1e-6, None)] * 2, method='SLSQP')
res.x            # ~[10, 2.5]: bütçenin yarısı kahveye, yarısı kitaba
```

## Sık yapılan hatalar

- **Kısıtsız minimumu bulup kısıtı sonra kontrol etmek.** Kısıtsız çözüm kısıtı ihlal ediyorsa, en iyi kısıtlı nokta genelde sınırın üzerindedir ve ayrıca hesaplanmalıdır.
- **Lagrange koşulunu sağlayan her noktayı çözüm sanmak.** Koşul hem maksimumları hem minimumları hem eyerleri verir. Bütün aday noktalarda $f$'yi hesaplayıp karşılaştır (ya da ikinci derece koşullara bak).
- **λ'nın işaretini yorumlarken $\mathcal{L}$'nin nasıl yazıldığını unutmak.** $f - \lambda g$ ile $f + \lambda g$ yazımı λ'nın işaretini değiştirir; anlamı değil.
- **Eşitsizlik kısıtında aktif olup olmadığını kontrol etmemek.** Kısıt aktif değilse λ = 0 olmalıdır; değilse yanlış kola bakıyorsun.
- **scipy'da kısıt yönünü karıştırmak.** `'ineq'` tipi kısıtlar `fun(z) >= 0` anlamına gelir. "Bütçeyi aşma" için `B - harcama` yazılır, tersi değil.

## Kendini test et

<details><summary><b>1. Çevresi 24 cm olan dikdörtgenlerden alanı en büyük olanın kenarları ve alanı nedir?</b></summary>

$2x + 2y = 24$ altında $xy$ maksimize edilir: $x = y = 6$, alan 36 cm².
</details>

<details><summary><b>2. Bir problemde bütçe kısıtının λ'sı 3 çıktı. Bütçe 10 birim artarsa en iyi değer kabaca ne kadar değişir?</b></summary>

Yaklaşık $3 \cdot 10 = 30$ birim artar. λ, kısıt sabitindeki 1 birimlik artışın en iyi değere marjinal etkisidir.
</details>

<details><summary><b>3. f = x + y fonksiyonunun x² + y² = 1 çemberi üzerindeki en büyük değeri nedir ve nerede?</b></summary>

$\nabla f = [1, 1] = \lambda [2x, 2y]$ ⇒ $x = y$. Çember üzerinde $x = y = 1/\sqrt{2}$, en büyük değer $\sqrt{2} \approx 1{,}414$. Simulation'da θ = 45°.
</details>

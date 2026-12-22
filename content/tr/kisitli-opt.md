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

- $\mathcal{L}$: Lagrangian, yani kısıtı içine katılmış yeni fonksiyon.
- $f(x, y)$: büyütmek istediğimiz şey; $g(x, y) = c$: kısıt; $\lambda$: Lagrange multiplier, kısıtın ne kadar "bağladığını" ölçen sayı.

Bütün partial derivative'leri sıfıra eşitle:

$$\frac{\partial \mathcal{L}}{\partial x} = 0, \quad \frac{\partial \mathcal{L}}{\partial y} = 0, \quad \frac{\partial \mathcal{L}}{\partial \lambda} = 0$$

İlk ikisi $\nabla f = \lambda \nabla g$ koşulu, üçüncüsü kısıtın kendisi. Kısıtlı problemi, kısıtsız bir problemin düz noktalarını bulmaya çevirdik.

**Örnek:** Toplamı 10 olan iki pozitif sayının çarpımı en fazla ne olabilir? $f = xy$, $g = x + y = 10$.

$$\mathcal{L} = xy - \lambda (x + y - 10)$$

$$y - \lambda = 0, \qquad x - \lambda = 0, \qquad x + y = 10 \;\Rightarrow\; x = y = 5, \; \lambda = 5, \; f = 25$$

> **Gerçek hayatta:** 40 metre çitle dikdörtgen bir bahçe çevireceksin ve alanın en büyük olmasını istiyorsun. Kenarlar $x$ ve $y$, kısıt $2x + 2y = 40$. Aynı hesap: $x = y = 10$, alan 100 m². Kare, aynı çevreyle en büyük alanı veren dikdörtgendir. Ambalaj tasarımında "aynı malzemeyle en çok hacim" problemleri de Lagrange ile çözülür.

### Üç değişkenli bir örnek: düzleme en yakın nokta

$x + 2y + 3z = 14$ düzlemi üzerinde orijine en yakın nokta hangisi? Mesafenin karesini küçült: $f = x^2 + y^2 + z^2$.

$$\mathcal{L} = x^2 + y^2 + z^2 - \lambda (x + 2y + 3z - 14)$$

- $\partial_x$: $2x = \lambda$ → $x = \lambda / 2$
- $\partial_y$: $2y = 2\lambda$ → $y = \lambda$
- $\partial_z$: $2z = 3\lambda$ → $z = 3\lambda / 2$
- Kısıta koy: $\lambda/2 + 2\lambda + 9\lambda/2 = 7\lambda = 14$ → $\lambda = 2$.

Çözüm: $(1, 2, 3)$, $f = 1 + 4 + 9 = 14$, mesafe $\sqrt{14} \approx 3{,}74$. Dikkat: $(1, 2, 3)$ düzlemin normal vector'ü $(1, 2, 3)$ ile aynı yönde; en yakın nokta, orijinden düzleme **dik** inen doğrunun ayağıdır. Linear algebra'daki projection fikrinin Lagrange ile yeniden keşfi.

## λ ne anlatıyor? Shadow price

$\lambda$ sadece bir yardımcı değişken değil, en değerli çıktılardan biri:

$$\lambda = \frac{d f^*}{d c}$$

Yani kısıttaki sabit $c$'yi 1 birim artırırsan en iyi değer $f^*$ yaklaşık $\lambda$ kadar artar. Yukarıdaki örnekte toplam 10 yerine 11 olsaydı en büyük çarpım $5{,}5^2 = 30{,}25$ olurdu; artış 5,25, yani $\lambda = 5$'e çok yakın.

**Shadow price'ı kontrol edelim:** düzlem örneğinde sağ taraf 14 yerine $c$ olsaydı çözüm $(c/14)(1, 2, 3)$ ve $f^* = c^2 / 14$ olurdu. Türev: $df^*/dc = 2c/14 = 2$ ($c = 14$'te). Tam olarak $\lambda = 2$.

### Bir finans örneği: en düşük riskli portföy

İki yatırım: A'nın yıllık getiri standart sapması %20 (variance 0,04), B'ninki %30 (variance 0,09), aralarında korelasyon yok. Paranın tamamı bölüştürülecek: $w_A + w_B = 1$. Portföy variance'ı $f = 0{,}04\, w_A^2 + 0{,}09\, w_B^2$.

- $\partial_{w_A}$: $0{,}08\, w_A = \lambda$, $\partial_{w_B}$: $0{,}18\, w_B = \lambda$ → $w_A / w_B = 0{,}18 / 0{,}08 = 2{,}25$.
- Kısıtla: $w_A = 0{,}692$, $w_B = 0{,}308$.
- Portföy variance'ı $0{,}04 \times 0{,}479 + 0{,}09 \times 0{,}095 = 0{,}0277$, standart sapma **%16,6**.

İkisinin de tek başına riskinden (%20 ve %30) **daha düşük**: çeşitlendirmenin faydası. Daha riskli olana daha az ağırlık verildi, ama sıfır değil. Markowitz portföy teorisinin temeli bu hesaptır.

<!-- sim:lagrange -->

> **Gerçek hayatta:** Bir fabrika müdürü "bir makine saati daha kiralarsam kârım ne kadar artar?" diye soruyor. Cevap, makine saati kısıtının Lagrange multiplier'ı, yani shadow price'ıdır. Bir saatin kirası shadow price'tan düşükse kiralamak mantıklıdır. Bir kısıt hiç zorlamıyorsa (makineler zaten boş duruyorsa) shadow price sıfırdır: o kaynağı artırmak hiçbir şey kazandırmaz.

## Eşitsizlik kısıtları: KKT koşullarına ilk bakış

Gerçek kısıtlar çoğu zaman eşitlik değil, eşitsizliktir: "bütçeyi aşma" ($g \le c$), "kapasiteyi aşma". İki durum var:

- **Kısıt aktif değil:** En iyi nokta sınırın içinde kalıyor (bütçeyi tamamen harcamak gerekmiyor). O zaman kısıt yokmuş gibi çözülür ve $\lambda = 0$.
- **Kısıt aktif:** En iyi nokta tam sınırın üzerinde. O zaman eşitlik gibi davranır ve $\lambda > 0$ olur.

Bu iki durumu tek bir koşulda birleştiren kurala **complementary slackness** denir: $\lambda \cdot (g - c) = 0$. Ya kısıt sıkı ($g = c$) ya da multiplier sıfır. Bu, eşitlik koşulları ve $\lambda \ge 0$ ile birlikte **KKT (Karush-Kuhn-Tucker) koşulları** adını alır. Convex optimization konusunda ayrıntılı göreceğiz.

> **Gerçek hayatta:** Diyet yapan biri "günde en fazla 2.000 kalori" kısıtıyla en çok proteini almak istiyor. Protein kaynakları yeterince kalorili ise kısıt aktiftir: 2.000'e kadar yer, ve ek 100 kalori izni daha fazla protein demektir ($\lambda > 0$). Ama zaten 1.500 kaloride bütün protein ihtiyacını karşılıyorsa kısıt aktif değildir; sınırı gevşetmek hiçbir şey değiştirmez ($\lambda = 0$).

### KKT, sayılarla: aynı problem, iki farklı sınır

$(x - 3)^2$'yi küçült. Kısıtsız minimum $x = 3$'te.

**Durum 1: $x \le 2$.** Kısıtsız minimum (3) sınırın dışında, bu yüzden en iyi nokta sınırın üzerinde: $x = 2$, kısıt **aktif**. $\mathcal{L} = (x-3)^2 + \lambda (x - 2)$; $\partial_x$: $2(x - 3) + \lambda = 0$, $x = 2$'de $\lambda = 2 > 0$. Anlamı: sınırı biraz gevşetirsek, örneğin $x \le 2{,}1$, loss 1'den $(2{,}1 - 3)^2 = 0{,}81$'e iner: yaklaşık $\lambda \times 0{,}1 = 0{,}2$ kadar.

**Durum 2: $x \le 5$.** Kısıtsız minimum (3) zaten sınırın içinde: kısıt **aktif değil**, $x = 3$, $\lambda = 0$. Sınırı biraz oynatmak hiçbir şeyi değiştirmez.

Complementary slackness ikisini de kapsar: durum 1'de $x - 2 = 0$, durum 2'de $\lambda = 0$. Çarpım her iki durumda da sıfır.

### Kısıt mı, ceza mı? Ridge'in iki yüzü, sayılarla

Tek parametreli bir "model": $(w - 4)^2$'yi küçült (kısıtsız çözüm $w = 4$).

- **Kısıtlı yazım:** $w^2 \le 4$ (yani $|w| \le 2$). En iyi nokta sınırda: $w = 2$. KKT: $2(w - 4) + 2\lambda w = 0$ → $-4 + 4\lambda = 0$ → $\lambda = 1$.
- **Cezalı yazım:** $(w - 4)^2 + 1 \cdot w^2$'yi küçült (ceza katsayısı tam o $\lambda$). Türev: $2(w - 4) + 2w = 0$ → $w = 2$. **Aynı çözüm.**

Her kısıt sınırı $t$ için onu tutturan bir ceza katsayısı $\lambda$ vardır, ve tersi. Ridge'i "katsayıların karesi toplamı $t$'yi aşmasın" diye de, "loss + $\lambda \sum w^2$" diye de yazabilirsin; scikit-learn ikincisini kullanır (`alpha` = $\lambda$).

### Projected gradient descent: kısıtı her adımdan sonra uygula

Lagrange'ın kapalı çözümü olmayan problemlerde basit bir yol: normal bir gradient adımı at, sonra izin verilen bölgeye **geri it** (projection). Örnek: $(w - 4)^2$, kısıt $w \le 2$, $\eta = 0{,}25$, $w = 0$'dan:
- Gradient adımı: $0 - 0{,}25 \times 2(0 - 4) = 2$. Bölgede, kalıyor.
- Sonraki adım: $2 - 0{,}25 \times 2(2 - 4) = 3$. Bölgenin dışında → projection: $\min(3, 2) = 2$.
- Bundan sonra hep 2'de kalır: kısıtlı çözüm.

Negatif olmayan ağırlıklar (NMF), olasılık vektörleri (simplex) ve kutu kısıtları (her ağırlık [0, 1]'de) için projection çok ucuzdur; bu yüzden pratikte sık kullanılır.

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

<details><summary><b>4. (x − 1)² + (y − 2)²'yi x + y ≤ 2 kısıtı altında küçült. Kısıt aktif mi, çözüm ve λ ne?</b></summary>

Kısıtsız minimum (1, 2), $1 + 2 = 3 > 2$: kısıtı ihlal ediyor, yani kısıt aktif. $2(x - 1) + \lambda = 0$, $2(y - 2) + \lambda = 0$ → $x - 1 = y - 2$ → $y = x + 1$. $x + y = 2$ ile $x = 0{,}5$, $y = 1{,}5$, $\lambda = 1$. En küçük değer $0{,}25 + 0{,}25 = 0{,}5$. $\lambda > 0$: sınırı gevşetmek loss'u düşürür.
</details>

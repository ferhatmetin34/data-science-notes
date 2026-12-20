## Neden bu konu?

"Şu bilinenlerden şu bilinmeyenleri bul" problemi her yerde karşına çıkar: fişlerden fiyat bulmak, karışım oranı hesaplamak, bir devredeki akımlar, bir regression'ın coefficient'leri. Bunların hepsi bir **linear equation system**'dir ve matrix diliyle tek satırda yazılır:

$$A x = b$$

$A$ bilinen katsayılar, $b$ bilinen sonuçlar, $x$ aradığımız bilinmeyenler. Bu konu üç soruya cevap veriyor: Çözüm var mı? Kaç tane? Bilgisayar onu nasıl buluyor?

## İki resim: satırlar ve sütunlar

Basit bir sistem:

$$\begin{aligned} x + 2y &= 3 \\ x + y &= 2 \end{aligned} \qquad \Longleftrightarrow \qquad \begin{bmatrix} 1 & 2 \\ 1 & 1 \end{bmatrix} \begin{bmatrix} x \\ y \end{bmatrix} = \begin{bmatrix} 3 \\ 2 \end{bmatrix}$$

- **Satır resmi:** her denklem düzlemde bir doğru. Çözüm, iki doğrunun kesiştiği nokta: $(1, 1)$.
- **Sütun resmi:** aynı sistemi "sütunların karışımı" olarak oku: $x \cdot [1, 1] + y \cdot [2, 1] = [3, 2]$. Hangi miktarlarda karıştırırsam hedefe ulaşırım?

Satır resmi gözle görmeyi, sütun resmi ise anlamayı kolaylaştırır. Linear algebra'nın büyük kısmı sütun resminden doğar: "$b$, $A$'nın sütunlarıyla ulaşılabilecek bir yerde mi?"

<!-- sim:linsys -->

> **Gerçek hayatta:** Bir kahve dükkânı, kilosu 400 TL ve 700 TL olan iki çekirdeği karıştırıp kilosu 520 TL olan 10 kg harman yapmak istiyor. İki bilinmeyen (her çekirdekten kaç kg), iki denklem: $x + y = 10$ ve $400x + 700y = 5200$. Çözüm: 6 kg ucuz, 4 kg pahalı çekirdek. Bu, sütun resmidir: iki çekirdeğin "[ağırlık, maliyet]" vector'lerini doğru oranda karıştırıp hedef vector'e ulaşmak.

## Üç olasılık

Bir linear system için sadece üç sonuç mümkündür:

| Durum | Satır resmi | Sütun resmi | Matrix |
|---|---|---|---|
| **Tek çözüm** | Doğrular tek noktada kesişir | Sütunlar düzlemin her yerine ulaşır | $\det A \neq 0$, full rank |
| **Çözüm yok** | Doğrular paralel | Hedef, sütunların ulaşabildiği yerin dışında | $\det A = 0$, denklemler çelişiyor |
| **Sonsuz çözüm** | Doğrular üst üste | Hedef ulaşılabilir ama birden çok yoldan | $\det A = 0$, denklemlerden biri gereksiz |

"İki ya da beş çözüm" diye bir şey yoktur: iki farklı çözüm varsa, aralarındaki doğru üzerindeki her nokta da çözümdür.

## Gaussian elimination: denklemleri birbirinden çıkarmak

Okulda öğrendiğin "bir denklemi diğerinden çıkar, bir bilinmeyeni yok et" yönteminin sistematik hâli **Gaussian elimination**'dır. Bilgisayarlar büyük sistemleri hâlâ temelde böyle çözer:

1. İlk sütundaki **pivot**'u (köşegendeki sayı) seç.
2. Alttaki satırlardan, pivot satırının uygun bir katını çıkararak o sütunu sıfırla.
3. Bir sonraki sütuna geç. Sonunda matrix **üst üçgen** olur (row echelon form).
4. **Back substitution:** son satırda tek bilinmeyen kalır; onu bul, yukarı doğru yerine koy.

<!-- fig:elim -->

Pivot sıfır çıkarsa satırların yeri değiştirilir (**pivoting**). Bütün aday pivot'lar sıfırsa o sütun bağımsız değildir: matrix **singular**'dır.

## LU decomposition: eliminasyonu kaydetmek

Eliminasyon sırasında yaptığın çıkarma işlemlerinin katsayılarını bir alt üçgen matrix'e ($L$), vardığın üst üçgen matrix'i de $U$'ya yazarsan:

$$A = L U$$

Neden işe yarar? $A$ aynı kalıp $b$ değişiyorsa (aynı fabrika, her gün farklı sipariş) pahalı eliminasyonu bir kez yaparsın; sonra her yeni $b$ için sadece iki kolay üçgen sistem çözersin. $n \times n$ bir matrix'te eliminasyon yaklaşık $n^3/3$ işlem, her yeni $b$ ise sadece $n^2$ işlemdir. $n = 1.000$ için bu, 333 milyona karşı 1 milyon işlem demek.

> **Gerçek hayatta:** Bir köprünün mühendislik modelinde $A$, yapının kendisi (kirişler, bağlantılar), $b$ ise üzerindeki yüktür. Mühendis aynı köprüyü yüzlerce farklı yük senaryosuyla (kamyon konvoyu, rüzgâr, kar) test eder. $A$'yı bir kez LU'ya ayırmak, her senaryoyu neredeyse bedava hale getirir.

## Inverse: var ama nadiren hesaplanır

$A x = b$'nin çözümü kâğıt üstünde $x = A^{-1} b$'dir. Ama pratikte $A^{-1}$'i hesaplayıp $b$ ile çarpmak hem **daha yavaş** hem **daha az doğrudur**. Kural: bir sistemi çözmek için `solve` kullan, `inv` değil. Inverse'ün asıl değeri teoriktir: "bu dönüşüm geri alınabilir mi?" sorusunun cevabıdır.

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. Singular matrix (çözüm yok ya da sonsuz).**

- *Nasıl anlarım?* NumPy `LinAlgError: Singular matrix` verir; `np.linalg.matrix_rank(A)` sütun sayısından küçüktür; determinant 0'dır.
- *Nasıl çözerim?* Sebep genelde gereksiz bir değişkendir (aynı bilgiyi taşıyan iki sütun, örneğin hem TL hem USD fiyat). O sütunu çıkar. Denklem sayısı bilinmeyenden fazla ve çelişkiliyse (gerçek, gürültülü data'da hep böyledir) **least squares** ile "en yakın" çözümü bul (`np.linalg.lstsq`). Sonsuz çözüm varsa **regularization** (ridge) ya da pseudo-inverse en küçük çözümü seçer.

**2. Ill-conditioned matrix (neredeyse singular).**

- *Nasıl anlarım?* Çözüm var ama $b$'deki minik bir değişiklik $x$'i çılgınca değiştiriyor. `np.linalg.cond(A)` çok büyük (örneğin $10^{10}$ üstü).
- *Nasıl çözerim?* Feature'ları ölçekle, birbirine çok benzeyen sütunları birleştir ya da çıkar, ridge regularization ekle. Condition number konusunda ayrıntılı göreceğiz.

> **Gerçek hayatta:** GPS alıcın uydulara olan uzaklıklardan konumunu bir denklem sistemiyle bulur. Uydular gökyüzünde birbirine çok yakın durursa denklemler neredeyse aynı bilgiyi taşır, sistem ill-conditioned olur ve konum hatası büyür. GPS cihazlarının gösterdiği "DOP" değeri tam olarak bu kötü koşullanmanın ölçüsüdür; uydular gökyüzüne iyi dağılmışsa küçüktür.

## Python

```python
import numpy as np
from scipy.linalg import lu, lu_factor, lu_solve

A = np.array([[2., 1, 1],
              [1, 2, 1],
              [1, 1, 2]])
b = np.array([230., 215, 195])          # üç fiş

x = np.linalg.solve(A, b)               # [70, 55, 35]: latte, kurabiye, su
np.allclose(A @ x, b)                   # kontrol: True

# LU: bir kez ayrıştır, birçok b için çöz
P, L, U = lu(A)                         # A = P @ L @ U (P: satır değişimleri)
fac = lu_factor(A)
for b_day in ([230, 215, 195], [300, 250, 260]):
    print(lu_solve(fac, b_day))

# Sorunları teşhis et
np.linalg.matrix_rank(A)                # 3: full rank
np.linalg.cond(A)                       # küçük: iyi koşullu

S = np.array([[1., 2], [2, 4]])         # ikinci satır = 2 × birinci
np.linalg.matrix_rank(S)                # 1: singular
# np.linalg.solve(S, [3, 6])            # LinAlgError
np.linalg.lstsq(S, [3, 6], rcond=None)[0]   # en küçük normlu çözüm
```

## Sık yapılan hatalar

- **`np.linalg.inv(A) @ b` yazmak.** Daha yavaş ve sayısal olarak daha kötü. `np.linalg.solve(A, b)` kullan.
- **Singular hatasını `try/except` ile susturmak.** Hata bir şey söylüyor: gereksiz ya da çelişkili bilgi var. Rank'a bak, sebebi bul.
- **"Çözüm var" ile "çözüm güvenilir" arasındaki farkı unutmak.** Ill-conditioned bir sistemde `solve` bir cevap döner ama o cevap gürültüye aşırı duyarlıdır. `cond` değerini kontrol et.
- **Gerçek data'da $A x = b$'nin tam çözümünü beklemek.** 1.000 gözlem ve 5 parametre varsa tam çözüm neredeyse hiç yoktur; doğru soru "en iyi yaklaşım ne?" sorusudur ve cevabı least squares'tir.

## Kendini test et

<details><summary><b>1. x + y = 4 ve 2x + 2y = 9 sisteminin kaç çözümü var?</b></summary>

Hiç yok. İkinci denklem $x + y = 4{,}5$ demek; birinciyle çelişiyor. Doğrular paralel.
</details>

<details><summary><b>2. 500 × 500 bir A matrix'i için 200 farklı b ile sistem çözeceksin. LU neden avantajlı?</b></summary>

Eliminasyon ($\approx n^3/3 \approx 42$ milyon işlem) bir kez yapılır; her b için sadece iki üçgen çözüm ($\approx n^2 = 250$ bin işlem) gerekir. Her seferinde baştan çözmek 200 × 42 milyon işlem olurdu.
</details>

<details><summary><b>3. Bir regression'da `LinAlgError: Singular matrix` hatası aldın. İlk neye bakarsın?</b></summary>

Birbirinin tam katı ya da toplamı olan sütunlara (örneğin one-hot encoding'de bütün kategorileri tutup intercept de eklemek, ya da aynı ölçünün iki birimi). Rank'ı sütun sayısıyla karşılaştır, gereksiz sütunu çıkar ya da ridge kullan.
</details>

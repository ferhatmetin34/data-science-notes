# 1. Veri biliminin temelleri

## 1.1 Veri bilimi nedir?

Ham veriden anlamlı bilgi çıkarmak için araçları, istatistiksel yöntemleri ve makine öğrenmesini birlikte kullanan disiplindir.

İki yönlü bir akıl yürütme vardır:

- **Tümdengelim (olasılık):** Popülasyonu biliyorum, örneklemde ne görmeyi beklerim?
- **Tümevarım (istatistiksel çıkarım):** Örneklemi gördüm, popülasyon hakkında ne söyleyebilirim?

İstatistik hiçbir zaman yüzde yüz kesinlik vermez, belirsizliği ölçer. Bu yüzden "kanıtlar" yerine "destekler", "işaret eder" demek daha doğrudur.

## 1.2 Proje adımları

```mermaid
flowchart LR
    A[Problem tanımı] --> B[Başarı metriği]
    B --> C[Veriyi belirleme]
    C --> D[Toplama ve etiketleme]
    D --> E[Veri hazırlama]
    E --> F[Model seçimi]
    F --> G[Eğitim]
    G --> H[Değerlendirme]
    H --> I[İyileştirme]
    I --> F
    H --> J[Kullanıma sunma]
```

Metriği veri toplamadan **önce** belirle. Projenin %70-80'i genellikle veriyi hazırlamakla geçer; "garbage in, garbage out" kuralı model ne kadar gelişmiş olursa olsun geçerlidir.

## 1.3 Veri tipleri

| Tip | Sıralanır mı? | Eşit aralıklı mı? | Anlamlı sıfır? | Örnek |
|---|---|---|---|---|
| Nominal | Hayır | Hayır | Hayır | şehir, renk |
| Ordinal | Evet | Hayır | Hayır | S / M / L |
| Interval | Evet | Evet | Hayır | °C sıcaklık |
| Ratio | Evet | Evet | Evet | gelir, yaş |

**Sürekli değişken** iki değer arasında sonsuz değer alabilir (boy, yağış). **Kesikli değişken** sayılabilir değerler alır (öğrenci sayısı).

## 1.4 Keşifsel veri analizi (EDA)

Modele geçmeden önce: eksik veri, tekrar eden satır, veri tipi, aralık dışı değer, dağılım şekli, outlier.

Özet istatistikler tek başına yanıltabilir. Anscombe dörtlüsünde dört veri setinin ortalaması, varyansı, korelasyonu (0,816) ve regresyon doğrusu ($y = 3 + 0{,}5x$) neredeyse aynıdır; grafikleri ise tamamen farklıdır. **Önce çiz, sonra özetle.**

| Değişkenler | Grafik |
|---|---|
| Kategorik – kategorik | Mosaic / yığılmış çubuk |
| Kategorik – sayısal | Boxplot, yoğunluk |
| Sayısal – sayısal | Scatter |

## 1.5 Veriden gelen tuzaklar

**Bias (yanlılık):** Modelin sistematik olarak taraflı sonuç üretmesi, örneğin işe alım modelinin bir cinsiyeti kayırması. Kaynağı çoğunlukla popülasyonu temsil etmeyen veridir. Çözümün bir parçası çeşitliliktir: hem veride hem de veriyi hazırlayan ekipte.

**Survivorship bias:** Sadece "hayatta kalan" örnekleri görmek. 2. Dünya Savaşı'nda dönen uçaklardaki kurşun deliklerine bakıp oraları güçlendirmek yanlıştır; dönemeyen uçaklar başka yerden vurulmuştur.

**Confounding variable (karıştırıcı değişken):** Dondurma tüketimi ile boğulma sayısı birlikte artar. Arkadaki gizli değişken hava sıcaklığıdır.

```mermaid
flowchart TD
    S[Hava sıcaklığı] --> D[Dondurma tüketimi]
    S --> B[Boğulma sayısı]
    D -. korelasyon var, nedensellik yok .- B
```

**Simpson paradoksu:** Alt gruplarda görülen ilişki, gruplar birleşince yön değiştirebilir. Haftalık egzersiz ile hastalık riski yaş gruplarının içinde negatif, yaş göz ardı edilince pozitif ilişkili çıkabilir.

---

# 2. Betimsel istatistik

## 2.1 Merkez ölçüleri

$$\bar{x} = \frac{1}{n}\sum_{i=1}^{n} x_i$$

- **Ortalama:** outlier'lara duyarlıdır.
- **Medyan:** ortadaki değer (50. yüzdelik), outlier'lara dayanıklıdır.
- **Mod:** en sık görülen değer.

| Değişken tipi | Uygun merkez ölçüsü |
|---|---|
| Nominal | Mod |
| Ordinal | Medyan |
| Sayısal, simetrik | Ortalama |
| Sayısal, çarpık | Medyan |

**Örnek:** {4,4,5,5,5,6,6,6,7,7} için ortalama 5,5 ve medyan 5,5. Listeye 300 eklenince ortalama 32,3'e fırlar, medyan yalnızca 6 olur.

## 2.2 Çarpıklık ve boxplot

![Çarpıklık](gorseller/01_carpiklik.png)

Ortalama her zaman uzun kuyruğa doğru çekilir.

Boxplot parçaları:

- $Q_1$, $Q_2$ (medyan), $Q_3$: 25., 50. ve 75. yüzdelikler
- $IQR = Q_3 - Q_1$
- Outlier sınırları: $Q_1 - 1{,}5 \cdot IQR$ ve $Q_3 + 1{,}5 \cdot IQR$

**Örnek:** 11, 12, 13, 16, 16, 17, 18, 21, 22 ($n=9$). $Q_1$ pozisyonu $0{,}25 \cdot (9+1) = 2{,}5$, yani 2. ve 3. değerin ortası: $Q_1 = 12{,}5$.

**Okuma ipuçları:** Kısa kutu: değerler birbirine yakın. Medyan $Q_1$'e yakın: veri düşük değerlerde yığılmış, sağa çarpık. Uzun bıyık: yüksek varyans.

> Outlier ararken $\pm 3\sigma$ kuralı yanıltabilir: aşırı uç değerler $\sigma$'yı o kadar şişirir ki diğer outlier'lar gizlenir. IQR yöntemi buna daha dayanıklıdır.

## 2.3 Varyans ve standart sapma

Popülasyon ve örneklem varyansı:

$$\sigma^2 = \frac{1}{N}\sum (x_i-\mu)^2 \qquad s^2 = \frac{1}{n-1}\sum (x_i-\bar{x})^2$$

**Neden kare?** Farkların toplamı sıfır çıkar; kare alınca hep pozitif olur, büyük sapmalar vurgulanır ve fonksiyon türevlenebilir kalır.

**Neden $n-1$?** (Bessel düzeltmesi) Gözlemler örneklem ortalamasına popülasyon ortalamasından daha yakın durur. $n$'e bölmek varyansı düşük tahmin eder. Ortalamayı hesaplarken bir serbestlik derecesi harcanmıştır.

Farklı ölçekteki yayılımları kıyaslamak için varyasyon katsayısı: $CV = s / \bar{x}$.

## 2.4 Kovaryans ve korelasyon

$$\text{Cov}(X,Y) = \frac{\sum (x_i-\bar{x})(y_i-\bar{y})}{n-1} \qquad r = \frac{\text{Cov}(X,Y)}{s_X\, s_Y}$$

- **Kovaryans** iki değişkenin birlikte değişim yönünü gösterir. Birime bağlı olduğu için büyüklüğü yorumlanamaz (kg ile km).
- **Korelasyon** kovaryansın standartlaştırılmış halidir, $-1 \le r \le 1$ arasındadır ve birimsizdir.
- Bir değişkenin kendisiyle kovaryansı varyansıdır.

![Korelasyon](gorseller/06_korelasyon.png)

Son panele dikkat: Pearson yalnızca **doğrusal** ilişkiyi ölçer. $r \approx 0$ "ilişki yok" demek değildir.

| Değişkenler | Yöntem |
|---|---|
| Sürekli – sürekli, doğrusal | Pearson |
| Monoton ama doğrusal değil / ordinal / outlier var | Spearman (sıralar üzerinden) |
| Sürekli – ikili | Point-biserial |
| İkili – ikili | Phi (= MCC) |
| Çok kategorili | Cramér's V |

$$\rho_{Spearman} = 1 - \frac{6\sum d_i^2}{n(n^2-1)} \qquad V = \sqrt{\frac{\chi^2}{N \cdot \min(r-1,\,c-1)}}$$

Spearman'ın bu kısa formülü sıralarda eşitlik yoksa geçerlidir; eşitlik varsa sıralara Pearson uygulanır.

**Korelasyon nedensellik değildir.** Maine'deki boşanma oranı ile margarin tüketimi arasında $r = 0{,}99$ korelasyon bulunmuştur.

---

# 3. Olasılık ve dağılımlar

## 3.1 Koşullu olasılık ve Bayes teoremi

$$P(A \mid B) = \frac{P(A \cap B)}{P(B)} \qquad P(Y \mid X) = \frac{\overbrace{P(X \mid Y)}^{likelihood}\;\overbrace{P(Y)}^{prior}}{\underbrace{P(X)}_{evidence}}$$

$P(Y \mid X)$: **posterior**. Kanıtı gördükten sonra güncellenmiş inanç.

**Örnek – nadir hastalık testi.** Hastalık 1000 kişide 1 görülüyor. Test hastaların %99'unu yakalıyor, sağlıklıların %1'ine yanlışlıkla pozitif diyor. Pozitif çıkan biri gerçekten hasta mı?

$$P(H \mid +) = \frac{0{,}99 \cdot 0{,}001}{0{,}99 \cdot 0{,}001 + 0{,}01 \cdot 0{,}999} \approx 0{,}09$$

Yalnızca %9. Çünkü sağlıklı insan sayısı çok fazla, %1'lik hata bile çok sayıda yanlış alarm üretir. İkinci bağımsız test de pozitif çıkarsa yeni prior %9 olur ve sonuç yaklaşık %91'e yükselir. Aynı mantık fraud modellerinde düşük precision'ı açıklar.

## 3.2 PMF, PDF, CDF

| | Hangi değişken | Ne verir |
|---|---|---|
| **PMF** | Kesikli | $P(X = x)$, doğrudan olasılık |
| **PDF** | Sürekli | Yoğunluk. Olasılık, eğrinin altındaki **alandır** |
| **CDF** | İkisi de | $F(x) = P(X \le x)$ |

- PDF'te tek bir noktanın olasılığı sıfırdır. PDF değeri 1'den büyük olabilir, toplam alan 1'dir.
- CDF örneği: $F(180) = 0{,}8$ ise rastgele birinin 180 cm veya daha kısa olma olasılığı %80'dir.

## 3.3 Binom dağılımı

$n$ bağımsız denemede $k$ başarı:

$$P(X=k) = \binom{n}{k} p^k (1-p)^{n-k} \qquad \mu = np \qquad \sigma^2 = np(1-p)$$

**Örnek:** Hastalık oranı %8, 10 kişi seçildi.

- Hiç hasta yok: $0{,}92^{10} = 0{,}434$
- Tam 2 hasta: $45 \cdot 0{,}08^2 \cdot 0{,}92^8 = 0{,}148$
- En az 2 hasta: $1 - 0{,}434 - 0{,}378 = 0{,}188$

**Para hileli mi?** 30 atışta 22 veya daha fazla tura gelme olasılığı, para adilse yalnızca %0,8'dir.

## 3.4 Normal dağılım ve Z skoru

$$f(x) = \frac{1}{\sigma\sqrt{2\pi}}\, e^{-\frac{(x-\mu)^2}{2\sigma^2}} \qquad Z = \frac{x-\mu}{\sigma}$$

![Normal dağılım](gorseller/02_normal.png)

Z skoru, gözlemin ortalamadan kaç standart sapma uzakta olduğunu söyler ve farklı ölçekleri kıyaslanabilir yapar.

**Örnek:** Ayşe matematikten 80 (ort. 83, sapma 10), istatistikten 68 (ort. 62, sapma 6) aldı.

$$Z_{mat} = \frac{80-83}{10} = -0{,}3 \qquad Z_{ist} = \frac{68-62}{6} = 1$$

Puanı düşük olsa da istatistikte daha başarılı: sınıf ortalamasının 1 standart sapma üstünde.

## 3.5 Bayesian ve frequentist yaklaşım

| | Frequentist | Bayesian |
|---|---|---|
| Olasılık nedir? | Uzun vadedeki sıklık | İnanç derecesi |
| Parametre | Sabit, bilinmiyor | Dağılımı var |
| Ön bilgi | Kullanılmaz | Prior olarak girer |
| Aralık | Güven aralığı | Credible interval |

**Doktor benzetmesi:** Karın ağrısında Bayesian doktor tecrübesine dayanıp "mide" der, yeni hastalar geldikçe fikrini günceller. Frequentist doktor ön kabulle başlamaz, sonuca eldeki tahlillerden varır.

## 3.6 Değişken türleri ve Markov zinciri

- **Observable:** doğrudan gözlemlenen.
- **Latent / hidden:** gözlemlenemeyen ama gözlemleri etkileyen.
- **Stochastic:** rastgele oluşan.

**Markov özelliği (hafızasızlık):** Gelecek yalnızca şu ana bağlıdır.

$$P(X_{t+1} \mid X_t, X_{t-1}, \dots) = P(X_{t+1} \mid X_t)$$

Yazı gelirse 1 dolar kazanıp tura gelirse kaybediyorum. Cebimde 13 dolar varsa sonraki adım 14 veya 12'dir. 13'e nasıl geldiğim önemli değildir.

**Hidden Markov Model:** Durumlar ($x$) gizlidir, yalnızca ürettikleri gözlemleri ($y$) görürüz. Geçiş olasılıkları $a_{ij}$, gözlem (emisyon) olasılıkları $b_{ij}$ ile gösterilir.

```mermaid
flowchart LR
    X1((x1)) -- a12 --> X2((x2))
    X2 -- a21 --> X1
    X2 -- a23 --> X3((x3))
    X1 -- b11 --> Y1[y1]
    X2 -- b22 --> Y2[y2]
    X3 -- b33 --> Y3[y3]
```

**Bayesian network:** Değişkenler arası koşullu bağımlılıkları yönlü grafla gösterir. Klasik örnek: yağmur hem fıskiyeyi hem çimin ıslaklığını, fıskiye de çimi etkiler.

$$P(Y, F, C) = P(Y)\,P(F \mid Y)\,P(C \mid F, Y)$$

---

# 4. Çıkarımsal istatistik

## 4.1 Örnekleme

| Yöntem | Nasıl |
|---|---|
| Basit rastgele | Herkesin seçilme şansı eşit |
| Sistematik | Rastgele başlangıç + sabit aralık |
| Küme (cluster) | Önce grupları, sonra içinden kişileri seç |
| Tabakalı (stratified) | Her alt gruptan oranı kadar seç |

Dengesiz veride train/test ayrımı **stratified** olmalıdır: %5 fraud oranı iki tarafta da korunur.

**İyi bir tahmin edici:** yansız (unbiased), düşük varyanslı, etkin (en düşük MSE) ve tutarlıdır ($n$ büyüdükçe gerçek değere yaklaşır).

## 4.2 Büyük sayılar yasası ve merkezi limit teoremi

**Büyük sayılar yasası:** Deneme sayısı arttıkça gözlenen oran gerçek olasılığa yaklaşır.

**Merkezi limit teoremi:** Sonlu varyanslı herhangi bir popülasyondan yeterince büyük örneklemler alınırsa örneklem **ortalamalarının** dağılımı normale yaklaşır. Popülasyonun normal olması gerekmez.

$$\bar{X} \approx N\!\left(\mu,\; \frac{\sigma^2}{n}\right)$$

![Merkezi limit teoremi](gorseller/03_merkezi_limit.png)

$n \ge 30$ yaygın bir pratik kuraldır, garanti değildir. Çok çarpık dağılımlarda daha fazlası gerekir.

## 4.3 Standart sapma ve standart hata

$$SE = \frac{s}{\sqrt{n}}$$

| Standart sapma (s) | Standart hata (SE) |
|---|---|
| Verinin ortalama etrafındaki yayılımı | Örneklem ortalamasının yayılımı |
| Tek örneklemin içindeki değişkenlik | Örneklemden örnekleme değişkenlik |
| $n$ artınca belirli bir değere oturur | $n$ artınca küçülür |

**Örnek:** 312 teslimatın ortalaması 3,8 gün, $s = 1{,}43$. $SE = 1{,}43/\sqrt{312} = 0{,}08$ gün.

## 4.4 Güven aralıkları

$$\bar{X} \pm z_{\alpha/2}\frac{\sigma}{\sqrt{n}} \qquad\text{veya}\qquad \bar{X} \pm t_{\alpha/2,\,n-1}\frac{s}{\sqrt{n}}$$

| Güven | $z_{\alpha/2}$ |
|---|---|
| %90 | 1,645 |
| %95 | 1,96 |
| %99 | 2,58 |

![Güven aralığı](gorseller/04_guven_araligi.png)

**Doğru yorum:** Aynı popülasyondan 100 örneklem alıp 100 aralık kursak yaklaşık 95'i gerçek parametreyi içerir.

**Yanlış yorum:** "$\mu$'nün [170, 180] aralığında olma olasılığı %95." Aralık bir kez hesaplandıysa $\mu$ ya içindedir ya değildir.

**Örnek:** 90 müşterinin ortalama harcaması 35 TL, $\sigma = 7$. Hata payı $1{,}96 \cdot 7/\sqrt{90} = 1{,}45$, aralık [33,55 ; 36,45].

Aralık şu durumlarda genişler: $\sigma$ büyük, $n$ küçük, güven düzeyi yüksek.

## 4.5 t dağılımı

$\sigma$ bilinmiyorsa yerine $s$ koyarız ve ek bir belirsizlik girer. t dağılımı bunu **kalın kuyruklarla** karşılar. Ortalaması 0'dır, simetriktir, $df = n-1$ ile belirlenir ve $df$ arttıkça normale yaklaşır. Guinness'te çalışan W. S. Gosset tarafından küçük örneklemler için geliştirilmiştir.

```mermaid
flowchart TD
    A{σ biliniyor mu?} -- Evet --> B{Normal dağılım veya n ≥ 30?}
    B -- Evet --> Z[z testi]
    B -- Hayır --> N[Parametrik olmayan test / bootstrap]
    A -- Hayır --> T[t testi]
```

## 4.6 Bootstrap

Elimizdeki örneklemden **yerine koyarak** tekrar tekrar örneklem çekip istatistiğin dağılımını deneysel olarak bulma yöntemidir. Dağılım varsayımı gerektirmez. Çok küçük örneklemlerde zayıftır.

```python
import numpy as np
rng = np.random.default_rng(42)
x = np.array([12, 15, 9, 22, 17, 14, 30, 11, 16, 13])
boot = rng.choice(x, size=(10_000, len(x)), replace=True).mean(axis=1)
np.percentile(boot, [2.5, 97.5])   # %95 bootstrap güven aralığı
```

---

# 5. Hipotez testleri ve A/B testi

## 5.1 Beş adım

1. $H_0$ (fark yok) ve $H_A$ (fark var) hipotezlerini kur.
2. Uygun test istatistiğini seç.
3. Anlamlılık düzeyi $\alpha$'yı **veriyi görmeden** belirle (genelde 0,05).
4. p-değerini hesapla.
5. $p \le \alpha$ ise $H_0$'ı reddet, değilse **reddedemedin**.

> "$H_0$'ı kabul ettik" denmez. Mahkemedeki gibi: yeterli delil olmaması masumiyetin kanıtı değildir.

**p-değeri:** $H_0$ doğruyken, gözlediğimiz kadar veya daha uç bir sonuç görme olasılığı. $H_0$'ın doğru olma olasılığı **değildir**.

## 5.2 Çözümlü örnek

Ampullerin ömrü 1200 saat, $\sigma = 300$. Yeni üretimden 100 ampulün ortalaması 1265 saat. Gerçekten daha mı iyi?

$$H_0: \mu = 1200 \qquad H_A: \mu > 1200 \qquad Z = \frac{1265-1200}{300/\sqrt{100}} = 2{,}17 \;\Rightarrow\; p = 0{,}015$$

$0{,}015 < 0{,}05$, $H_0$ reddedilir. Aynı sonuca üç yoldan ulaşılır: test istatistiği ile kritik değer, p-değeri ile $\alpha$, güven aralığının $\mu_0$'ı içerip içermemesi.

## 5.3 Tip I, Tip II hata ve güç

| | $H_0$ doğru | $H_0$ yanlış |
|---|---|---|
| **Reddedemedik** | Doğru karar ($1-\alpha$) | **Tip II** hata, $\beta$ (FN) |
| **Reddettik** | **Tip I** hata, $\alpha$ (FP) | Doğru karar, güç $1-\beta$ |

![Hipotez testi](gorseller/05_hipotez_testi.png)

**Gücü artıranlar:** büyük $n$, düşük varyans, büyük $\alpha$, büyük etki, yönü doğru seçilmiş tek kuyruklu test.

Gerekli örneklem büyüklüğü (tek kuyruk):

$$n = \left(\frac{(z_{1-\alpha}+z_{1-\beta})\,\sigma}{\mu_A-\mu_0}\right)^2$$

65 saatlik farkı %90 güçle yakalamak için: $\left(\frac{(1{,}645+1{,}282)\cdot 300}{65}\right)^2 \approx 183$ ampul.

## 5.4 Hangi testi seçmeliyim?

**Tahmin edici ve hedefin tipine göre:**

| Tahmin edici | Hedef kategorik | Hedef sürekli |
|---|---|---|
| Tek, kategorik | Ki-kare, Cramér's V, lojistik regresyon | Tek yönlü ANOVA, regresyon, point-biserial |
| Tek, sürekli | Lojistik regresyon | Pearson, Spearman, basit regresyon |
| Çok, kategorik | Lojistik regresyon | Çok yönlü ANOVA, çoklu regresyon |
| Çok, sürekli | Lojistik regresyon | Çoklu regresyon |

**İki ortalamayı kıyaslarken:**

| Durum | Test | scipy |
|---|---|---|
| Örneklem ile referans değer | Tek örneklem t | `ttest_1samp` |
| Aynı kişiler, önce/sonra | Eşleştirilmiş t | `ttest_rel` |
| İki bağımsız grup | Bağımsız t | `ttest_ind` |
| Varyanslar eşit değil | Welch t | `ttest_ind(equal_var=False)` |
| Normallik bozuk, küçük örneklem | Mann-Whitney U | `mannwhitneyu` |
| 3 veya daha fazla grup | ANOVA | `f_oneway` |

Pratikte Welch testini varsayılan kullanmak güvenlidir.

## 5.5 Ki-kare testi

$$\chi^2 = \sum \frac{(O_i-E_i)^2}{E_i}$$

**Uyum iyiliği (goodness of fit):** Zar 600 kez atıldı: 111, 90, 81, 102, 124, 92. Beklenen her yüz için 100. $\chi^2 = 12{,}26$, $df = 5$, $p = 0{,}031$. Zar adil değil.

**Bağımsızlık:** Cinsiyet ile kahve tercihi ilişkili mi?

| | Latte | Espresso | Cappuccino | Toplam |
|---|---|---|---|---|
| Erkek | 80 (105) | 80 (75) | 60 (40) | 220 |
| Kadın | 340 (315) | 220 (225) | 100 (120) | 660 |

Parantez içi beklenen: $\text{satır toplamı} \times \text{sütun toplamı} / N$. $df = (r-1)(c-1) = 2$, $\chi^2 = 21{,}71$, $p \approx 0{,}00002$. İlişki var.

Beklenen frekans 5'in altına düşerse 2×2 tabloda Fisher'ın kesin testini kullan.

## 5.6 ANOVA ve çoklu karşılaştırma

$$F = \frac{\text{gruplar arası varyans}}{\text{grup içi varyans}}$$

ANOVA "en az bir grup farklı" der, hangisi olduğunu söylemez. Bunun için post-hoc test gerekir.

**Neden tek tek t-testi yapmıyoruz?** Her testte %5 yanlış alarm riski birikir: 3 testte $1 - 0{,}95^3 = 0{,}143$. **Bonferroni düzeltmesi:** $\alpha$'yı test sayısına böl.

## 5.7 A/B testi

```mermaid
flowchart LR
    T[Trafik] --> R{Rastgele ayır}
    R -- %50 --> A[Kontrol]
    R -- %50 --> B[Varyant]
    A --> M[Metriği topla]
    B --> M
    M --> S[Test et ve karar ver]
```

| Metrik | Formül | Test |
|---|---|---|
| CTR | tıklama / gösterim | İki oran z testi |
| Conversion rate | dönüşüm / ziyaretçi | İki oran z testi |
| CPA | maliyet / aksiyon | Ortalama karşılaştırma, bootstrap |
| Sepet tutarı | – | t / Welch / Mann-Whitney |

Örnekler: 3000 TL bütçeyle 75 TV satıldıysa $CPA = 40$ TL. 200 ziyaretçiden 50 satış: dönüşüm %25.

**İki oran z testi:**

$$z = \frac{\hat{p}_1-\hat{p}_2}{\sqrt{\hat{p}(1-\hat{p})\left(\frac{1}{n_1}+\frac{1}{n_2}\right)}} \qquad \hat{p} = \frac{x_1+x_2}{n_1+n_2}$$

**Örnek:** Kenar mesajı 14.000 gösterimde 105 tıklama (%0,75), büyük mesaj 19.500'de 110 tıklama (%0,56). $z = 2{,}10$, $p = 0{,}036$. Fark anlamlı.

```python
from statsmodels.stats.proportion import proportions_ztest
z, p = proportions_ztest([105, 110], [14000, 19500])
```

**Dikkat:**

- Testi p-değerine bakıp erken bitirme (peeking).
- Kontrol ve varyantı **aynı anda** çalıştır.
- Örneklem büyüklüğünü baştan hesapla.
- İstatistiksel anlamlılık iş açısından önemli demek değildir; etki büyüklüğüne ve güven aralığına da bak.

---

# 6. Veri hazırlama

## 6.1 Eksik veri mekanizmaları

| Tür | Anlamı | Örnek |
|---|---|---|
| **MCAR** | Eksiklik tamamen rastgele | Sensör ara sıra veri kaçırıyor |
| **MAR** | Eksiklik **gözlenen** değişkenlere bağlı | Kadınlar kilosunu daha az paylaşıyor, cinsiyet elimizde |
| **MNAR** | Eksiklik **eksik değerin kendisine** bağlı | Yüksek maaşlılar maaşını yazmıyor; fraud yapan belge veremiyor |

MNAR'da eksikliğin kendisi bilgidir. Sadece ortalama ile doldurmak bu sinyali yok eder.

## 6.2 Doldurma yöntemleri

| Yöntem | Ne zaman | Dezavantaj |
|---|---|---|
| Satırı silme (complete case) | MCAR ve eksik < %5 | Bilgi kaybı, bias riski |
| Ortalama / medyan | MCAR, < %5 | Varyansı ve korelasyonu bozar |
| Sabit değer (0, −999, "missing") | MNAR, ağaç modelleri | Dağılımı bozar |
| Dağılım ucu (ort ± 3σ veya IQR sınırı) | MNAR | Yapay outlier |
| En sık kategori | MCAR, < %5 | Çoğunluğu şişirir |
| Rastgele örnek | MCAR, < %5 | Canlıda train verisini saklamak gerekir, seed şart |
| Eksiklik göstergesi (0/1) | MAR / MNAR | Başka yöntemle birlikte kullanılır, sütun sayısı artar |
| kNN ile doldurma | Değişkenler ilişkiliyse | Yavaş, ölçekleme gerekir |

**Altın kural:** Doldurma değeri yalnızca train'den öğrenilir. Train medyanı 70 ise test de 70 ile doldurulur.

## 6.3 Ölçekleme

$$x_{minmax} = \frac{x-x_{min}}{x_{max}-x_{min}} \qquad x_{std} = \frac{x-\mu}{\sigma}$$

| Model grubu | Gerekli mi? | Neden |
|---|---|---|
| Gradient descent kullananlar (regresyon, sinir ağı) | Evet | Adım büyüklüğü $x$'e bağlı, yakınsama hızlanır |
| Uzaklık kullananlar (kNN, K-Means, SVM) | Evet | Büyük ölçekli değişken uzaklığı domine eder |
| L1/L2 cezalı modeller, PCA | Evet | Ceza ve varyans ölçeğe bağlı |
| Ağaç tabanlılar | Hayır | Sıralama aynı kalır, split değişmez |

## 6.4 Data leakage

Test bilgisinin eğitime sızmasıdır. Belirtisi: "gerçek olamayacak kadar iyi" skor.

Tipik hatalar: ayırmadan önce ölçeklemek, tüm veride feature selection yapmak, CV'den önce oversampling, hedefin sonucunda oluşan bir değişkeni kullanmak.

**Çözüm: pipeline.** Dönüşümler her fold'un yalnızca eğitim kısmında öğrenilir.

```python
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GridSearchCV

pipe = Pipeline([
    ("imputer", SimpleImputer(strategy="median")),
    ("scaler", StandardScaler()),
    ("clf", LogisticRegression(max_iter=1000)),
])
grid = GridSearchCV(pipe, {"clf__C": [0.01, 0.1, 1, 10]}, cv=5, scoring="roc_auc")
grid.fit(X_train, y_train)
```

## 6.5 Subsampling

Büyük veride denemeleri örneklemle yapıp en iyi modeli tüm veriyle eğitebilirsin. Örneklemin yeterli olup olmadığını anlamak için farklı örneklemlerle skor al: sonuçlar yakınsa örneklem tutarlıdır.

```python
idx = np.random.default_rng(0).permutation(len(X_train))[:3000]
X_sub, y_sub = X_train.iloc[idx], y_train.iloc[idx]
```

Random forest'ta her ağacın göreceği satır sayısı `max_samples` ile ayarlanır.

## 6.6 Feature selection

| | Filter | Wrapper | Embedded |
|---|---|---|---|
| Mantık | İstatistiksel skor | Alt kümelerle model dene | Eğitim sırasında seç |
| Hız | Çok hızlı | Yavaş | Orta |
| Overfit riski | Düşük | Yüksek | Orta |
| Etkileşimi yakalar mı? | Hayır | Evet | Kısmen |
| Örnek | Korelasyon, ANOVA, ki-kare, variance threshold | Forward, backward, RFE | Lasso, ağaç importance |

Filter yöntemleri modelden bağımsızdır. Bu yüzden seçilen set, kullanacağın algoritma için en iyi set olmayabilir.

---

# 7. Regresyon

## 7.1 Basit doğrusal regresyon

$$y = \beta_0 + \beta_1 x + \varepsilon$$

En küçük kareler (OLS) artıkların kareleri toplamını en aza indirir:

$$\min \sum (y_i - b_0 - b_1 x_i)^2 \;\Rightarrow\; b_1 = \frac{\sum (x_i-\bar{x})(y_i-\bar{y})}{\sum (x_i-\bar{x})^2} \qquad b_0 = \bar{y}-b_1\bar{x}$$

Matris formu: $\hat{\beta} = (X^TX)^{-1}X^Ty$

**Neden mutlak değer değil kare?** $|y-\hat{y}|$ sıfır noktasında türevlenemez; kare türevlenebilir ve kapalı çözüm verir.

**Örnek – reklam ve satış (2001-2007):**

| Reklam (x) | 7 | 11 | 15 | 22 | 26 | 28 | 31 |
|---|---|---|---|---|---|---|---|
| Satış (y) | 223 | 215 | 233 | 264 | 305 | 316 | 320 |

![Regresyon](gorseller/09_regresyon.png)

Reklam gideri 1 birim artınca satış ortalama 4,81 birim artar. Sonucu gözlenen aralığın (7-31) dışına taşımak risklidir.

## 7.2 Çoklu regresyon: gazete örneği

| | Katsayı | Std. hata | t | p |
|---|---|---|---|---|
| Sabit | 2,939 | 0,3119 | 9,42 | < 0,0001 |
| TV | 0,046 | 0,0014 | 32,81 | < 0,0001 |
| Radyo | 0,189 | 0,0086 | 21,89 | < 0,0001 |
| Gazete | −0,001 | 0,0059 | −0,18 | **0,8599** |

Gazete tek başına satışla ilişkili görünür ($r = 0{,}23$) ama radyo ve TV modele girince etkisi kaybolur. Çünkü gazete radyoyla ilişkilidir ($r = 0{,}35$) ve radyonun etkisini ödünç almıştır. **Katsayı, diğer değişkenler sabitken geçerli etkidir.**

**Kategorik değişken:** $k$ seviye için $k-1$ dummy kullan. Hepsini sabit terimle birlikte koymak tam çoklu bağlantı yaratır (dummy trap).

## 7.3 Varsayımlar

| Varsayım | Kontrol | Bozulursa |
|---|---|---|
| Doğrusallık | Artık – tahmin grafiği | Dönüşüm ($\log$, kare) |
| Artıklar bağımsız | Durbin-Watson ≈ 2 | Lag ekle, zaman serisi modeli |
| Sabit varyans | Huni şekli, Breusch-Pagan | $\log y$, ağırlıklı EKK, robust SE |
| Artıklar normal | Q-Q, Jarque-Bera | Büyük $n$'de daha az önemli |
| Çoklu bağlantı yok | VIF | Değişken at/birleştir, Ridge, PCA/PLS |

Normallik varsayımı **artıklar** içindir, değişkenlerin kendisi için değil.

## 7.4 R² ve düzeltilmiş R²

$$R^2 = 1 - \frac{\sum (y_i-\hat{y}_i)^2}{\sum (y_i-\bar{y})^2} \qquad R^2_{adj} = 1-(1-R^2)\frac{n-1}{n-p-1}$$

Modelini "her zaman ortalamayı tahmin eden" modelle kıyaslar:

- $R^2 = 0$: ortalama model kadar iyi
- $R^2 < 0$: ortalama modelden kötü
- $R^2 = 1$: kusursuz

Değer aralığı $(-\infty, 1]$. Değişken ekledikçe $R^2$ düşmez, işe yaramayan değişkende bile. Bu yüzden düzeltilmiş $R^2$'ye bak. Yüksek $R^2$ tek başına iyi model demek değildir, artık grafiğini de incele.

## 7.5 OLS çıktısını okumak

| Alan | Ne anlatır |
|---|---|
| R-squared / Adj. | Açıklanan varyans oranı |
| F-statistic, Prob(F) | Model bir bütün olarak anlamlı mı |
| coef | Diğerleri sabitken etki |
| std err | Katsayı tahmininin belirsizliği |
| t, P>\|t\| | $H_0$: katsayı = 0 |
| [0.025, 0.975] | %95 güven aralığı. 0'ı içeriyorsa anlamsız |
| AIC / BIC | Model kıyası, düşük iyi |
| Omnibus, Jarque-Bera | $H_0$: artıklar normal |
| Skew / Kurtosis | Normal dağılımda 0 / 3 |
| Durbin-Watson | 0-4 arası, 2 = otokorelasyon yok |
| Cond. No. | Yüksekse çoklu bağlantı şüphesi |

**Notlardaki çıktı:** $\text{satış} = 7{,}03 + 0{,}0475 \cdot TV$, $R^2 = 0{,}612$. Prob(JB) = 1,44e-33 olduğu için artıkların normal olduğu hipotezi **reddedilir**.

## 7.6 VIF

$$VIF_k = \frac{1}{1-R_k^2}$$

$R_k^2$: $k$. değişkenin diğer değişkenlerle regresyonundan gelen $R^2$. VIF = 1,9 ise katsayının varyansı, çoklu bağlantı olmasaydı olacağından %90 büyüktür.

| VIF | Yorum |
|---|---|
| 1 | İlişki yok |
| 1 – 5 | Orta |
| 5 – 10 | Yüksek |
| > 10 | Ciddi sorun |

Yüksek VIF her zaman sorun değildir: $x$ ile $x^2$ birlikteyse, 3+ seviyeli dummy'lerde veya yalnızca tahminle ilgileniyorsan genelde göz ardı edilebilir.

## 7.7 AIC ve BIC

$$AIC = 2k - 2\ln(\hat{L}) \qquad BIC = k\ln(n) - 2\ln(\hat{L})$$

Normal hatalı regresyonda: $AIC = n\ln(SSE/n) + 2k$ (sabitler hariç).

İkisi de uyumu ödüllendirir, parametre sayısını cezalandırır. **Düşük olan seçilir.** BIC, $n \ge 8$ olduğunda daha ağır ceza verir ve daha sade modelleri tercih eder. Değerler yalnızca aynı veri üzerindeki modeller arasında kıyaslanır.

## 7.8 Regularization

| | Ceza | Etki |
|---|---|---|
| Ridge (L2) | $\lambda\sum\beta_j^2$ | Katsayıları küçültür, çoklu bağlantıya iyi gelir |
| Lasso (L1) | $\lambda\sum\lvert\beta_j\rvert$ | Bazılarını tam sıfır yapar, değişken seçer |
| Elastic Net | İkisi | Korelasyonlu değişken gruplarında dengeli |

Öncesinde mutlaka ölçekle. scikit-learn lojistik regresyonunda $C = 1/\lambda$: küçük C, güçlü ceza.

## 7.9 Regresyon metrikleri

$$MAE = \frac{1}{n}\sum|y_i-\hat{y}_i| \qquad RMSE = \sqrt{\frac{1}{n}\sum(y_i-\hat{y}_i)^2} \qquad RMSLE = \sqrt{\frac{1}{n}\sum\big(\ln(\hat{y}_i+1)-\ln(y_i+1)\big)^2}$$

| Metrik | Ne zaman |
|---|---|
| MAE | Outlier'a dayanıklı, yorumu kolay |
| RMSE | Büyük hatalar çok pahalıysa |
| RMSLE | Oransal hata önemliyse, hedef geniş aralıktaysa |

**RMSLE oransaldır:** gerçek 100 tahmin 90 ile gerçek 10.000 tahmin 9.000 neredeyse aynı cezayı alır (0,104 ve 0,105).

**Düşük tahmini daha çok cezalandırır:** gerçek 100 iken 90 demek 0,104; 110 demek 0,094. İlaç teslimatı örneği: "7 günde gelir" deyip 10 günde getirmek, erken getirmekten çok daha tehlikelidir.

---

# 8. Sınıflandırma

## 8.1 Lojistik regresyon

Doğrusal regresyon olasılık için uygun değildir: çıktısı $(-\infty, \infty)$ arasındadır. Çözüm, **odds**'un logaritmasını modellemektir:

$$\text{odds} = \frac{p}{1-p} \qquad \ln\frac{p}{1-p} = \beta_0+\beta_1x \qquad p = \frac{1}{1+e^{-(\beta_0+\beta_1x)}}$$

![Lojistik regresyon](gorseller/10_lojistik.png)

- Logit $x$'te doğrusaldır, olasılık değildir. Bu yüzden "genelleştirilmiş doğrusal model" denir.
- **Katsayı yorumu:** $x$ 1 birim artınca odds $e^{\beta_1}$ katına çıkar. $\beta_1 = 0{,}7$ ise yaklaşık 2 katına.
- Katsayılar EKK ile değil **maximum likelihood** ile bulunur. Minimize edilen fonksiyon log-loss'tur:

$$J = -\frac{1}{n}\sum\big[y_i\ln p_i+(1-y_i)\ln(1-p_i)\big]$$

**Aranmayanlar:** artıkların normalliği, sabit varyans. **Arananlar:** bağımsız gözlemler, düşük çoklu bağlantı, logit ile doğrusallık, yeterli örneklem (kabaca değişken başına en az 10-15 gözlem).

Sınıflar kusursuz ayrılıyorsa katsayılar sonsuza gider; regularization şarttır.

## 8.2 Naive Bayes

Değişkenlerin sınıf verildiğinde **bağımsız** olduğunu varsayar ("naive" kısmı):

$$P(c \mid x_1,\dots,x_n) \propto P(c)\prod_{i=1}^{n}P(x_i \mid c)$$

**Örnek – memeli mi?** Doğuruyor, uçmuyor, suda yaşıyor, bacağı yok. Veride 7 memeli, 13 memeli olmayan var.

$$P(A \mid M)P(M) = \tfrac{6}{7}\cdot\tfrac{6}{7}\cdot\tfrac{2}{7}\cdot\tfrac{2}{7}\cdot\tfrac{7}{20} = 0{,}021$$

$$P(A \mid N)P(N) = \tfrac{1}{13}\cdot\tfrac{10}{13}\cdot\tfrac{3}{13}\cdot\tfrac{4}{13}\cdot\tfrac{13}{20} = 0{,}0027$$

$0{,}021 > 0{,}0027$: **memeli**.

| Tür | Veri |
|---|---|
| GaussianNB | Sürekli |
| BernoulliNB | İkili |
| MultinomialNB | Sayım (kelime frekansı) |
| CategoricalNB | Kategorik |

**Sıfır frekans sorunu:** Eğitimde hiç görülmeyen bir değer tüm çarpımı sıfırlar. Çözüm **Laplace smoothing**: $P(w \mid c) = \frac{\text{sayı}(w,c)+1}{\text{toplam}(c)+|V|}$

**Artı:** hızlı, az veriyle çalışır, metinde güçlü. **Eksi:** korelasyonlu değişkenleri iki kez sayar, olasılıkları iyi kalibre değildir.

## 8.3 k-NN

Yeni noktaya en yakın $k$ komşunun oyuyla karar verir. Eğitimi yoktur (lazy learner), tahmin zamanı pahalıdır.

$$d_{Öklid} = \sqrt{\sum(a_i-b_i)^2} \qquad d_{Manhattan} = \sum|a_i-b_i| \qquad \cos\theta = \frac{A\cdot B}{\|A\|\,\|B\|}$$

| Uzaklık | Ne zaman |
|---|---|
| Öklid | Sürekli, düşük boyut |
| Manhattan | Çok boyut, ızgara yapısı |
| Kosinüs | Metin, embedding: yön önemli, büyüklük değil |
| Hamming | Kategorik |
| Jaccard | Küme / çok değerli kategori |
| Gower | Karışık tipler |

- **Küçük k:** gürültüye duyarlı, overfit. **Büyük k:** aşırı düzleşir, underfit. $k$'yı CV ile seç, ikili sınıfta tek sayı kullan.
- Ölçekleme şart. Aksi halde 10 TL maaş farkı ile 10 yaş farkı aynı ağırlıkta olur.

## 8.4 Karar ağaçları

Her düğümde veriyi en "saf" parçalara ayıran soruyu seçer.

$$H = -\sum p_i\log_2 p_i \qquad Gini = 1-\sum p_i^2 \qquad Gain = H(D)-\sum_i\frac{|D_i|}{|D|}H(D_i)$$

![Entropi ve Gini](gorseller/11_entropi_gini.png)

Herkes aynı sınıftaysa entropi 0'dır, sınıflar eşit dağılmışsa maksimumdur. İki sınıfta ($\log_2$) en fazla 1, $k$ sınıfta $\log_2 k$ olur.

**Çözümlü örnek – beden tahmini.** 15 kişi: 8 orta, 4 küçük, 3 büyük. Değişkenler: cinsiyet, kilo grubu, boy grubu. ($\log_{10}$ ile)

$$H(D) = \tfrac{4}{15}\log\tfrac{15}{4}+\tfrac{8}{15}\log\tfrac{15}{8}+\tfrac{3}{15}\log\tfrac{15}{3} = 0{,}4385$$

| Değişken | Gain (ID3) | Ayırma bilgisi | Gain ratio (C4.5) | Bölünmüş Gini |
|---|---|---|---|---|
| Cinsiyet | 0,0264 | 0,3001 | 0,088 | 0,5595 |
| Kilo | 0,1252 | 0,6470 | 0,194 | 0,4822 |
| **Boy** | **0,2648** | 0,6490 | **0,408** | **0,2667** |

Üç ölçüt de kökte **boy**'u seçer (gain ve gain ratio'da en büyük, Gini'de en küçük).

| Algoritma | Ölçüt | Özellik |
|---|---|---|
| ID3 | Information gain | Çok seviyeli değişkenleri kayırır |
| C4.5 / C5.0 | Gain ratio | Eksik veriyi yönetir, budama yapar |
| CART | Gini / varyans | Hep ikili bölme, regresyon da yapar |
| SLIQ | Gini | Önceden sıralama, genişlik öncelikli |
| SPRINT | Gini | Her değişken için ayrı liste, büyük veri |

CART'ın bir diğer ölçütü: $\Psi(s \mid t) = 2P_LP_R\sum_j|P(C_j \mid t_L)-P(C_j \mid t_R)|$. Aynı veride en yüksek değeri "boy ≥ 4" bölmesi alır (0,587).

**Budama:** Alt ağacı yaprağa dönüştürmek hatayı artırmıyorsa sadeleştir. Budanmamış ağaç kolayca overfit olur.

## 8.5 Lift

$$Lift = \frac{\text{gruptaki oran}}{\text{genel oran}}$$

**Örnek – müşteri terki:** 9 müşterinin 4'ü terk etmiş. Üyelik süresi 6-15 olan 4 kişiden 3'ü terk etmiş.

$$Lift = \frac{3/4}{4/9} = 1{,}69$$

Kampanyayı rastgele yerine bu kurala göre hedeflersek terk edecek müşteriye ulaşma şansımız 1,69 katına çıkar.

---

# 9. Ensemble yöntemleri

## 9.1 Bagging ve boosting

| | Bagging | Boosting |
|---|---|---|
| Ağaçlar | Paralel, bağımsız | Sıralı, öncekinin hatasını düzeltir |
| Azalttığı | Varyans | Bias (ve varyans) |
| Temel öğrenici | Derin ağaç | Sığ ağaç |
| Fazla ağaç | Overfit riski düşük | Overfit olabilir, early stopping gerekir |
| Örnek | Random Forest | AdaBoost, GBM, XGBoost, LightGBM |

**Bootstrap + aggregating = bagging.** Ağaçlar verinin farklı (yerine koyarak çekilmiş) örneklerini görür. Hataları ne kadar az ilişkiliyse ortalamada o kadar birbirini götürür:

$$Var(\bar{T}) = \rho\sigma^2+\frac{1-\rho}{B}\sigma^2$$

$B$ ağaç sayısı, $\rho$ ağaçlar arası korelasyon. Ağaç eklemek ikinci terimi, ağaçları çeşitlendirmek birinci terimi küçültür.

## 9.2 Random Forest

- Gözlemler **bootstrap** ile, her düğümdeki aday değişkenler **random subspace** ile seçilir.
- Klasik öneri: sınıflandırmada $\sqrt{p}$, regresyonda $p/3$ değişken.
- Her ağaç verinin yaklaşık %63'ünü görür. Kalan **out-of-bag** (~%37) kısım bedava bir validasyon setidir.
- Sonuç: sınıflandırmada oylama, regresyonda ortalama.

**Extrapolation sorunu:** Ağaçlar eğitimde gördükleri aralığın dışına çıkamaz. En yüksek 20.000 TL gördüyse 25.000'lik ürüne de en fazla ~20.000 der.

**Hangi sütunlar sorunlu? (adversarial validation)** Train'e 0, test'e 1 etiketi ver, birleştir ve bu etiketi tahmin eden model kur. AUC 0,5'e yakınsa dağılımlar benzerdir. Yüksekse en önemli değişkenler kaymanın kaynağıdır.

## 9.3 Gradient Boosting adım adım

![Boosting](gorseller/12_boosting.png)

$$F_m(x) = F_{m-1}(x)+\eta\cdot h_m(x)$$

$h_m$: kaybın negatif gradyanına (karesel kayıpta **artıklara**) kurulan ağaç, $\eta$: learning rate.

**Örnek – ev fiyatı:** 480, 1090, 350, 1310, 400, 500.

1. **İlk tahmin ortalama:** $F_0 = 688$
2. **Artıklar:** −208, 402, −338, 622, −288, −188
3. **Artıkları tahmin eden ağacı kur.** Bir yaprağa −338 ve −288 düştüyse yaprak değeri ortalamaları: −313
4. **Güncelle** ($\eta = 0{,}1$): $688+0{,}1\cdot(-313) = 656{,}7$
5. Üçüncü ev için yeni artık: $350-656{,}7 = -306{,}7$ (önceki −338'den küçük)
6. Yeni artıklara yeni ağaç kur, tekrarla.

## 9.4 LightGBM ayarları

- **Leaf-wise** büyür: en çok kazanç getiren yaprağı böler. Hızlı yakınsar ama overfit'e yatkındır. XGBoost varsayılan olarak depth-wise büyür.
- Kabaca 10.000 satırın altında dikkatli kullan.
- **gbdt:** klasik. **dart:** ağaçlara dropout uygular. **goss:** büyük gradyanlı gözlemleri tutar, küçükleri örnekler.

| Parametre | Varsayılan | Etkisi |
|---|---|---|
| `num_leaves` | 31 | Ana karmaşıklık ayarı. $2^{max\_depth}$'ten küçük tut |
| `max_depth` | −1 | Derinlik sınırı |
| `learning_rate` | 0,1 | Küçült + ağaç sayısını artır |
| `num_iterations` | 100 | Early stopping ile belirle |
| `min_data_in_leaf` | 20 | Artır: overfit azalır |
| `feature_fraction` | 1,0 | 0,6 ise her ağaçta değişkenlerin %60'ı |
| `bagging_fraction` + `bagging_freq` | 1,0 / 0 | İkisi birlikte ayarlanmalı |
| `lambda_l1`, `lambda_l2` | 0 | Regularization |
| `max_bin` | 255 | Küçük: hızlı. Büyük: daha hassas |

- **`categorical_feature`:** Kategorileri gradyan istatistiğine göre sıralayıp böler (Fisher yöntemi). Çoğu zaman one-hot'tan iyidir.
- **Dengesiz veri:** `is_unbalance=True` **veya** `scale_pos_weight = negatif / pozitif`. İkisini birlikte kullanma. Bu ayarlar olasılıkları kaydırır; olasılığın kendisi lazımsa kalibre et.

---

# 10. Model değerlendirme

## 10.1 Bias-variance dengesi

$$E\big[(y-\hat{f}(x))^2\big] = \text{Bias}^2+\text{Varyans}+\sigma^2_{\varepsilon}$$

![Bias ve varyans](gorseller/07_bias_varyans.png)

Son terim gürültüdür, hiçbir model azaltamaz.

| | Train hatası | Validasyon hatası | Ne yapmalı |
|---|---|---|---|
| **Underfit** (yüksek bias) | Yüksek | Yüksek | Daha karmaşık model, yeni değişken. Daha çok veri **işe yaramaz** |
| **Overfit** (yüksek varyans) | Düşük | Yüksek | Daha çok veri, regularization, sadeleştirme, early stopping |
| **İyi** | Düşük | Biraz yüksek | – |

Train kötü, test iyiyse: şans, çok küçük test seti veya leakage araştır.

## 10.2 Cross validation

![K-fold](gorseller/08_kfold.png)

- **Train:** modeli eğit. **Validasyon:** modeli ve hiperparametreyi seç. **Test:** en sonda bir kez ölç.
- $k$ genelde 5 veya 10'dur. $k$ büyürse bias azalır, maliyet artar.

| Yöntem | Ne zaman |
|---|---|
| K-Fold | Genel amaç |
| Stratified | Dengesiz sınıf |
| Group | Aynı müşterinin birden çok satırı varsa |
| TimeSeriesSplit | Zaman sırası önemliyse, gelecekle geçmişi tahmin etme |
| Repeated | Skorun kararlılığını ölçmek için |
| LOOCV | Çok küçük veri |
| Nested | Hem ayar hem yansız performans tahmini |
| Tek ayırma | Milyonlarca satır |

## 10.3 Confusion matrix metrikleri

| | Tahmin: Var | Tahmin: Yok |
|---|---|---|
| **Gerçek: Var** | TP = 200 | FN = 10 |
| **Gerçek: Yok** | FP = 20 | TN = 100 |

- **FP (Tip I):** yoka var demek. **FN (Tip II):** vara yok demek.

| Metrik | Formül | Örnek | Sorusu |
|---|---|---|---|
| Accuracy | $(TP+TN)/N$ | 0,91 | Genel isabet |
| Precision | $TP/(TP+FP)$ | 0,91 | Var dediklerimin kaçı doğru? |
| Recall (TPR) | $TP/(TP+FN)$ | 0,95 | Gerçek varların kaçını yakaladım? |
| Specificity | $TN/(TN+FP)$ | 0,83 | Yokların kaçına yok dedim? |
| FPR | $FP/(FP+TN)$ | 0,17 | Yanlış alarm oranı |
| F1 | $2PR/(P+R)$ | 0,93 | Precision-recall dengesi |
| MCC | aşağıda | 0,80 | Dört hücreyi birden dikkate alır |
| Prevalence | $(TP+FN)/N$ | 0,64 | Varların oranı |

$$MCC = \frac{TP\cdot TN-FP\cdot FN}{\sqrt{(TP+FP)(TP+FN)(TN+FP)(TN+FN)}}$$

MCC −1 ile 1 arasındadır, 0 rastgele tahmin demektir.

**Accuracy paradoksu:** 1300 mailin 150'si spam. Hepsine "spam değil" diyen model %88,5 doğru olur ama hiçbir işe yaramaz.

**Hangi hata pahalı?** Kanser taraması: FN pahalı, recall. Spam filtresi: FP pahalı, precision. Ağırlık vermek için $F_\beta$: $\beta = 2$ recall'u, $\beta = 0{,}5$ precision'ı öne çıkarır.

## 10.4 ROC ve precision-recall eğrileri

![ROC ve PR](gorseller/16_roc_pr.png)

İki grafik de **aynı modele** ait, pozitif oranı yalnızca %3,5. ROC çok iyi görünüyor, PR gerçeği gösteriyor.

- **AUC anlamı:** rastgele bir pozitifin skorunun rastgele bir negatiften yüksek olma olasılığı. 0,5 rastgele, 1 kusursuz.
- **Dengesiz veride PR'a bak.** TN çok büyük olduğunda FPR, FP'leri gizler.

10 pozitif ve 100.000 negatifte A modeli 900, B modeli 90 kişiyi işaretliyor; ikisi de 9 pozitifi yakalıyor. TPR aynı (0,9), FPR ikisinde de sıfıra yakın; ama precision 0,01'e karşı 0,1. B on kat daha iyi.

## 10.5 Kalibrasyon ve Brier skoru

Kalibre bir model "%70" dediğinde, o grubun gerçekten %70'i pozitif çıkar.

$$Brier = \frac{1}{n}\sum(p_i-y_i)^2 \qquad ECE = \sum_{m=1}^{M}\frac{|B_m|}{n}\,\big|acc(B_m)-conf(B_m)\big|$$

![Kalibrasyon](gorseller/17_kalibrasyon.png)

Brier 0-1 arasındadır, düşük iyidir. MCE aynı farkın en büyüğünü alır.

| Yöntem | Özellik |
|---|---|
| Platt scaling | Skora sigmoid uydurur, az veride iyi |
| Isotonic regression | Parametrik olmayan, monoton. Daha çok veri ister |

Kalibrasyonu modelin eğitildiği veride **yapma**. Ayrı bir kalibrasyon seti veya CV kullan; performansı da üçüncü bir sette ölç. Olasılığı parayla çarpacağın işlerde (beklenen kayıp, beklenen gelir) kalibrasyon AUC kadar önemlidir.

## 10.6 Cost-sensitive learning

Klasik öğrenme hata **sayısını**, maliyete duyarlı öğrenme hatanın **maliyetini** en aza indirir.

| Maliyet türü | Örnek |
|---|---|
| Sabit hata | FP = FN = 1 |
| Koşullu | Fraud, tıbbi tanı |
| Zamana bağlı | Sensör arızası |
| Hesaplama | Saklama, eğitim süresi, CO₂ |
| Veri | Etiketleme, veri satın alma |
| İnsan | Analist, mühendis, alan uzmanı |

**Yaklaşımlar:** doğrudan (maliyeti kayıp fonksiyonuna koy) ve meta-learning (ön işlemede under/over sampling, son işlemede eşik ayarı).

Kalibre olasılıkta en uygun eşik: $t^* = \frac{C_{FP}}{C_{FP}+C_{FN}}$. FN, FP'den 9 kat pahalıysa eşik 0,1 olur.

## 10.7 Hiperparametre optimizasyonu

**Parametre** veriden öğrenilir (katsayı, ağırlık). **Hiperparametre** eğitimden önce verilir (learning rate, derinlik).

| | Grid | Random | Bayesian |
|---|---|---|---|
| Değerler | Elle | Dağılımdan | Önceki sonuçlara göre |
| Çok boyut | Zayıf | İyi | İyi |
| Sürekli parametre | Zayıf | İyi | İyi |
| Paralelleştirme | Kolay | Kolay | Kısmen |

**Bayesian optimizasyon** skor fonksiyonu hakkında bir prior tutar, her denemeden sonra Bayes kuralıyla günceller ve en umut verici noktayı dener (ör. Optuna).

En iyi skoru seçtiğin set artık yansız değildir. Son performans için dokunulmamış test seti gerekir.

## 10.8 McNemar testi ile iki modeli kıyaslama

Aynı test setinde yalnızca **birinin doğru** bildiği örneklere bakar:

$$\chi^2 = \frac{(|b-c|-1)^2}{b+c}$$

$b$: yalnız 1. modelin, $c$: yalnız 2. modelin doğru bildiği örnekler. $H_0$: iki model eşit.

---

# 11. Kümeleme

## 11.1 K-Means

Amaç küme içi kareler toplamını en aza indirmek:

$$E = \sum_{k=1}^{K}\sum_{x\in C_k}\|x-\mu_k\|^2$$

```mermaid
flowchart LR
    A[k seç] --> B[Başlangıç merkezleri]
    B --> C[Her noktayı en yakın merkeze ata]
    C --> D[Merkezleri yeniden hesapla]
    D --> E{Atama değişti mi?}
    E -- Evet --> C
    E -- Hayır --> F[Bitir]
```

**Çözümlü örnek, k = 2.** x1(4,2), x2(6,4), x3(5,1), x4(10,6), x5(11,8). Rastgele başlangıç: C1 = {x1, x2, x4}, C2 = {x3, x5}.

**1. tur:** $M_1 = (6{,}67;\,4)$, $M_2 = (8;\,4{,}5)$. $E = 26{,}67+42{,}5 = 69{,}17$

| | M1'e uzaklık | M2'ye uzaklık | Yeni küme |
|---|---|---|---|
| x1 | 3,33 | 4,72 | C1 |
| x2 | 0,67 | 2,06 | C1 |
| x3 | 3,43 | 4,61 | C1 |
| x4 | 3,89 | 2,50 | C2 |
| x5 | 5,90 | 4,61 | C2 |

**2. tur:** $M_1 = (5;\,2{,}33)$, $M_2 = (10{,}5;\,7)$. $E = 9{,}33+2{,}5 = 11{,}83$. Atamalar değişmedi, algoritma durur.

**Dikkat:** önce ölçekle; başlangıca duyarlıdır (`k-means++` ve `n_init` kullan); yuvarlak ve benzer boyutlu kümeler varsayar; outlier'dan etkilenir.

## 11.2 Hiyerarşik kümeleme

Her nokta ayrı küme olarak başlar, her adımda en yakın iki küme birleşir. Aynı veriyle **tek bağlantı** (en yakın komşu):

| Adım | Uzaklık | Birleşen |
|---|---|---|
| 1 | 1,41 | {1, 3} |
| 2 | 2,24 | {4, 5} |
| 3 | 2,83 | {1, 2, 3} |
| 4 | 4,47 | {1, 2, 3, 4, 5} |

![Kümeleme](gorseller/13_kumeleme.png)

Dendrogramı en uzun dikey boşluktan kes: iki küme. K-Means ile aynı sonuç.

| Bağlantı | Küme uzaklığı | Karakter |
|---|---|---|
| Single | En yakın çift | Zincirleme yapabilir |
| Complete | En uzak çift | Sıkı kümeler |
| Average | Ortalama | Dengeli |
| Ward | Varyans artışı | Benzer boyutlu kümeler |

## 11.3 Küme sayısı ve kalite

$$s(i) = \frac{b(i)-a(i)}{\max\{a(i),b(i)\}}$$

$a(i)$: kendi kümesindekilere ortalama uzaklık. $b(i)$: en yakın **diğer** kümeye ortalama uzaklık.

![Küme sayısı](gorseller/14_kume_sayisi.png)

| Silhouette | Yorum |
|---|---|
| 1'e yakın | Doğru kümede |
| 0 civarı | İki kümenin sınırında |
| Negatif | Muhtemelen yanlış kümede |

**Örnek:** A = {1,2,3}, B = {4,5,6}. 1. kayıt için $a = (15{,}1+7{,}8)/2 = 11{,}45$, $b = (96{,}4+88{,}9+84{,}1)/3 = 89{,}8$, $s = (89{,}8-11{,}45)/89{,}8 = 0{,}872$. İyi yerleşmiş.

**Jaccard indeksi** (gerçek sınıflar biliniyorsa): nokta çiftleri üzerinden $J = \frac{a}{a+b+c}$. $a$: hem sınıfı hem kümesi aynı, $b$: sınıfı aynı kümesi farklı, $c$: kümesi aynı sınıfı farklı çiftler. 1 = birebir uyum.

---

# 12. Boyut indirgeme

## 12.1 PCA

Veriyi en çok yayıldığı yönlere döndürür ve az yayılan yönleri atar.

1. Merkezle (ölçekler farklıysa standartlaştır; bu, korelasyon matrisi kullanmaya eşdeğerdir).
2. Kovaryans matrisini hesapla.
3. Özdeğer ve özvektörleri bul: $\Sigma v = \lambda v$
4. En büyük $k$ özdeğerin özvektörlerini seç, veriyi çarp: $Z = XV_k$

**Özvektör:** dönüşümde yönü değişmeyen vektör. **Özdeğer:** o yöndeki varyans.

$$\begin{bmatrix}2&3\\2&1\end{bmatrix}\begin{bmatrix}3\\2\end{bmatrix} = \begin{bmatrix}12\\8\end{bmatrix} = 4\begin{bmatrix}3\\2\end{bmatrix}$$

**Çözümlü örnek:** x = 12, 45, 65, 32, 78 (ort. 46,4); y = 10, 41, 62, 32, 81 (ort. 45,2).

$$\Sigma = \begin{bmatrix}684{,}3&712{,}65\\712{,}65&748{,}7\end{bmatrix} \qquad \lambda_1 = 1429{,}9 \quad \lambda_2 = 3{,}1$$

![PCA](gorseller/15_pca.png)

Tek bileşen varyansın %99,8'ini tutar, iki sütun yerine bir sütun yeter.

**Bileşen sayısı:** açıklanan toplam varyans %90-95'e ulaşana kadar veya scree grafiğindeki dirsek. **Dezavantaj:** bileşenlerin yorumu zordur, yalnızca doğrusal yapıyı yakalar.

## 12.2 Random projection

Çok yüksek boyutta kovaryans hesaplamak pahalıysa veriyi **rastgele** bir matrisle çarpıp daha düşük boyuta indirebilirsin. Yüksek boyutta rastgele vektörler neredeyse diktir, bu yüzden uzaklıklar yaklaşık korunur.

**Johnson-Lindenstrauss lemması:** $n$ nokta, uzaklıklar $(1\pm\varepsilon)$ oranında korunarak şu boyuta indirilebilir:

$$k \ge \frac{4\ln n}{\varepsilon^2/2-\varepsilon^3/3}$$

Gerekli boyut orijinal boyuta değil, yalnızca örnek sayısına ve toleransa bağlıdır.

- **Gaussian:** yoğun rastgele matris.
- **Sparse:** çoğu sıfır olan matris. Benzer kalite, daha az bellek, daha hızlı.

---

# 13. Birliktelik kuralları (Apriori)

$$Support(X) = \frac{\sigma(X)}{N} \qquad Confidence(X\to Y) = \frac{\sigma(X\cup Y)}{\sigma(X)} \qquad Lift = \frac{Confidence(X\to Y)}{Support(Y)}$$

| Metrik | Formül | Yorum |
|---|---|---|
| Coverage | $P(X)$ | Kural ne sıklıkta uygulanabilir |
| Leverage | $P(X,Y)-P(X)P(Y)$ | Bağımsızlığa göre fazladan birliktelik, 0 = bağımsız |
| Conviction | $\frac{1-Support(Y)}{1-Confidence}$ | 1 = bağımsız, büyük = güçlü |
| All-confidence | $\frac{P(Z)}{\max_{z\in Z}P(z)}$ | En zayıf kuralın güveni |

**Lift > 1:** birlikte alınma beklenenden sık. **= 1:** bağımsız. **< 1:** birbirini dışlıyor.

**Çözümlü örnek, minimum destek %60** (5 alışverişte en az 3):

| No | Sepet |
|---|---|
| 1 | Ekmek, süt |
| 2 | Ekmek, çay, kahve, yumurta |
| 3 | Süt, çay, kahve, kola |
| 4 | Ekmek, süt, çay, kahve |
| 5 | Ekmek, süt, çay, kola |

1. **Tekliler:** ekmek 4, süt 4, çay 4, kahve 3. Elenenler: kola 2, yumurta 1.
2. **İkililer:** ekmek-süt 3, ekmek-çay 3, süt-çay 3, çay-kahve 3. Elenenler: ekmek-kahve 2, süt-kahve 2.
3. **Üçlüler:** ekmek-süt-çay 2, elenir. Algoritma biter.

**Kural {süt, çay} → kahve:** support 2/5 = 0,4; confidence 2/3 = 0,67; lift 0,67/0,6 = 1,11.

**Apriori ilkesi:** Bir küme sık değilse onu içeren hiçbir küme sık olamaz. $n$ üründen $2^n-1$ küme çıkabildiği için bu budama şarttır.

---

# 14. Sinir ağları

## 14.1 Gradient descent

Gradyan, ağırlıkları biraz değiştirince kaybın ne kadar değiştiğini söyler. Her adımda ters yönde ilerlenir:

$$w \leftarrow w-\eta\,\frac{\partial L}{\partial w}$$

![Gradient descent](gorseller/18_gradient_descent.png)

| Tür | Adım başına veri |
|---|---|
| Batch | Tümü. Kararlı, yavaş |
| Stochastic | 1 örnek. Hızlı, gürültülü |
| Mini-batch | 32-512. Pratikteki standart |

## 14.2 Eğitim kavramları

**Epoch:** tüm verinin ağdan bir kez geçmesi. **Iterasyon:** bir batch'in işlenmesi.

$$\text{iterasyon / epoch} = \lceil \text{satır}/\text{batch size} \rceil$$

1000 satır, batch 500: 2 iterasyon. 8000 satır, batch 32: 250 iterasyon.

**Batch size:** büyük batch daha doğru gradyan verir ama bellek ister ve çoğu zaman daha kötü genelleşir. 2'nin katları donanım verimliliği için yaygındır, zorunlu değildir.

**Momentum:** önceki adımların üstel ortalamasını tutarak salınımı azaltır:

$$v_t = \beta v_{t-1}+(1-\beta)\nabla L \qquad w \leftarrow w-\eta v_t$$

$\beta$ genelde 0,9 civarıdır.

**Ağırlık başlatma:** Hepsi sıfır (veya eşit) olursa aynı katmandaki nöronlar aynı gradyanı alır ve hep aynı şeyi öğrenir (**simetri sorunu**). Çok küçük veya çok büyük değerler gradyanı söndürür ya da patlatır. Pratikte Xavier (tanh/sigmoid) veya He (ReLU) kullanılır; diğer seçenek önceden eğitilmiş ağırlıklardır.

**Dropout:** Eğitimde nöronların rastgele bir kısmı (ör. %50) her adımda kapatılır. Ağ tek bir nörona güvenemez, overfit azalır. Tahminde tüm nöronlar açıktır. Oran katmandan katmana değişebilir.

## 14.3 Convolutional Neural Network

64×64×3 bir görselde 64×64 yükseklik ve genişlik, 3 renk kanalıdır (RGB).

```mermaid
flowchart LR
    I[Görsel 64×64×3] --> C1[Conv + ReLU]
    C1 --> P1[Pooling]
    P1 --> C2[Conv + ReLU]
    C2 --> P2[Pooling]
    P2 --> F[Flatten]
    F --> D[Fully connected]
    D --> S[Softmax]
```

| Kavram | Görevi |
|---|---|
| Convolution | Küçük bir filtreyi görselde kaydırıp çarpım toplamı alır |
| Edge detection | İlk katmanlardaki filtreler kenarları yakalar |
| Padding | Kenara piksel ekler, boyut küçülmez, kenar bilgisi korunur |
| Stride | Filtrenin adım uzunluğu, büyüdükçe çıktı küçülür |
| Pooling | Bölgenin max veya ortalamasını alır, boyutu düşürür |
| Çok kanal | Filtrenin derinliği girdinin kanal sayısına eşittir |

Çıktı boyutu ($n$ girdi, $f$ filtre, $p$ padding, $s$ stride):

$$\left\lfloor\frac{n+2p-f}{s}\right\rfloor+1$$

**Örnek:** 64×64 girdi, 3×3 filtre, $p=0$, $s=1$: 62×62. 2×2 pooling ($s=2$): 31×31.

**Dikey kenar filtresi:** aşağıdaki filtre solu parlak sağı koyu bölgelerde büyük değer üretir.

$$\begin{bmatrix}1&0&-1\\1&0&-1\\1&0&-1\end{bmatrix}$$

**Parametre sayısı:** $(f\cdot f\cdot \text{kanal}+1)\cdot\text{filtre sayısı}$. 3×3×3 boyutlu 10 filtre: $(27+1)\cdot10 = 280$. Girdi büyüse de değişmez.

---

# 15. Zaman serileri

## 15.1 Bileşenler

![Ayrıştırma](gorseller/19_ayristirma.png)

- **Trend:** uzun vadeli yön. **Seasonality:** sabit periyotlu tekrar. **Residual:** kalan rastgele kısım; içinde desen görünüyorsa model bir şey kaçırmıştır.

| Model | Formül | Ne zaman |
|---|---|---|
| Additive | $O_t = T_t+S_t+R_t$ | Mevsimsel dalga sabit büyüklükte |
| Multiplicative | $O_t = T_t\cdot S_t\cdot R_t$ | Dalga trendle birlikte büyüyor |
| Pseudoadditive | $O_t = T_t\,(S_t+R_t-1)$ | Multiplicative gerekli ama seride sıfıra yakın değer var |

## 15.2 Durağanlık

Durağan serinin ortalaması, varyansı ve otokorelasyon yapısı zamanla değişmez; trend ve mevsimsellik içermez.

**Neden önemli?** İki trendli seri birbirleriyle ilgisiz olsa bile yüksek $R^2$ verir (**sahte regresyon**).

**Kontrol:** run-sequence grafiği, parçalara ayırıp ortalama/varyans kıyaslama, histogram, ACF, **ADF testi** ($H_0$: seri durağan **değil**; $p < 0{,}05$ ise durağan kabul edilir).

**Durağanlaştırma:** fark alma $y'_t = y_t-y_{t-1}$, mevsimsel fark $y_t-y_{t-m}$, varyans büyüyorsa önce $\log$.

## 15.3 Otokorelasyon

Serinin kendi geçmişiyle korelasyonudur; aradaki mesafeye **lag** denir.

- **ACF:** lag $k$ ile toplam ilişki. **PACF:** aradaki lag'lerin etkisi çıkarılmış ilişki.

![ACF ve PACF](gorseller/20_acf_pacf.png)

| | ACF | PACF |
|---|---|---|
| **AR(p)** | Yavaşça söner | $p$'den sonra kesilir |
| **MA(q)** | $q$'dan sonra kesilir | Yavaşça söner |
| **ARMA** | Söner | Söner |

## 15.4 Smoothing

**Eşit ağırlıklı hareketli ortalama:** son $m$ değerin ortalaması. **Üstel ağırlıklı:** yakın geçmişe daha çok ağırlık.

$$\ell_t = \alpha y_t+(1-\alpha)\ell_{t-1}$$

| Yöntem | Trend | Mevsimsellik |
|---|---|---|
| Single exponential | Yok | Yok |
| Double (Holt) | Var | Yok |
| Triple (Holt-Winters) | Var | Var |

Holt-Winters (additive):

$$\ell_t = \alpha(y_t-s_{t-m})+(1-\alpha)(\ell_{t-1}+b_{t-1})$$

$$b_t = \beta(\ell_t-\ell_{t-1})+(1-\beta)b_{t-1} \qquad s_t = \gamma(y_t-\ell_{t-1}-b_{t-1})+(1-\gamma)s_{t-m}$$

$$\hat{y}_{t+h} = \ell_t+h\,b_t+s_{t+h-m} \quad (h\le m)$$

## 15.5 ARMA, ARIMA, SARIMA

$$y_t = c+\underbrace{\phi_1y_{t-1}+\dots+\phi_py_{t-p}}_{AR(p)}+\underbrace{\theta_1\varepsilon_{t-1}+\dots+\theta_q\varepsilon_{t-q}}_{MA(q)}+\varepsilon_t$$

- **p:** kaç geçmiş değer, **d:** kaç kez fark, **q:** kaç geçmiş hata.
- **SARIMA(p,d,q)(P,D,Q)m:** aynı yapıyı $m$ periyotluk mevsimsel lag'lere de uygular.

**ARMA(1,1) örneği:** $c = 1$, $\phi = 0{,}9$, $\theta = 0{,}5$. Bugünkü değer 13, bugünkü tahmin hatası 2: $1+0{,}9\cdot13+0{,}5\cdot2 = 13{,}7$

**Box-Jenkins adımları:**

```mermaid
flowchart LR
    A[Grafiği çiz] --> B{Durağan mı?}
    B -- Hayır --> C[Fark al / log]
    C --> B
    B -- Evet --> D[ACF ve PACF ile p, q]
    D --> E[Modeli kur]
    E --> F{Artıklar white noise mu?}
    F -- Hayır --> D
    F -- Evet --> G[Tahmin]
```

- Pratik kurallar: en az 50, tercihen 100 gözlem; $p+q \le 3$ ile başla; adayları AIC ile kıyasla.
- Artıklarda otokorelasyon kalmamalı (Ljung-Box testi).

---

# 16. Deployment ve MLOps

## 16.1 Temel kavramlar

**MLOps:** ML modellerini güvenilir şekilde üretime almak, dağıtmak ve sürdürmek için gereken pratikler bütünüdür.

Yalnızca modeli değil, **tüm pipeline'ı** canlıya alırsın; canlıda ham veri gelir ve aynı dönüşümlerden geçmelidir.

Geleneksel yazılım gereksinimleri (güvenilirlik, yeniden kullanım, bakım, esneklik) ML'de de geçerlidir. Üzerine **reproducibility** eklenir: aynı ham veriyle aynı çıktı.

## 16.2 Reproducibility

| Aşama | Sorun | Çözüm |
|---|---|---|
| Veri toplama | Tablolar güncelleniyor, SQL sırası rastgele | Snapshot veya zaman damgalı kaynak, `ORDER BY` |
| Feature üretimi | Rastgele doldurma, veriye bağlı parametreler | Kodu versiyonla, parametreyi sakla, seed |
| Eğitim | Rastgele başlatma, sütun sırası | Seed, sütun sırası ve hiperparametre kaydı |
| Deployment | Farklı sürüm/dil, canlıda olmayan değişken | Container, sabit sürümler, aynı dil |

## 16.3 Mimari seçenekleri

| Mimari | Tahmin | Artı | Eksi |
|---|---|---|---|
| Uygulamaya gömülü | Anlık | Basit, düşük gecikme | Model değişince uygulama yeniden dağıtılır |
| Ayrı model API'si | Anlık | Bağımsız ölçeklenir ve güncellenir | Ağ gecikmesi, ek servis |
| Veri olarak yayın (Kafka, Pulsar) | Anlık | Dağıtım yapmadan güncelleme | Karmaşık |
| Offline batch | Önceden | Basit, hataya toleranslı | Güncel değil |

Müşteri skorlama gibi günlük kullanılan çıktılarda batch çoğu zaman yeterlidir.

**Model formatları:** pickle/joblib (yalnız Python, güvenmediğin dosyayı açma), ONNX ve PMML (dilden bağımsız), MLflow (paketleme ve kayıt).

## 16.4 Test ve izleme

Kötü bir model hata kodu üretmez, sessizce yanlış tahmin yapar. Bu yüzden klasik testler yetmez.

- **Test:** feature kodu için unit test, pipeline için integration test, canlıdan önce kalite eşiği.
- **Versiyonlama:** hangi veri, hangi kod, hangi model.
- **Shadow deployment:** yeni model canlı trafikte tahmin üretir ama kullanılmaz, yalnızca kıyaslanır.
- **Canary release:** yeni model önce küçük bir gruba açılır.
- **Rollback:** önceki sürüme hızla dönülebilmeli.
- **İzle:** girdi dağılımı (data drift), skor dağılımı, gerçek performans, gecikme, eksik değer oranı.

$$PSI = \sum(a_i-e_i)\ln\frac{a_i}{e_i}$$

Yaygın eşikler: < 0,10 kararlı, 0,10-0,25 izle, > 0,25 ciddi kayma.

## 16.5 Docker

```mermaid
flowchart LR
    D[Dockerfile] -- build --> I[Image]
    I -- run --> C[Container]
    I -- push --> R[(Registry)]
    R -- pull --> I
```

- **Image:** ortamın değişmez, katmanlı "fotoğrafı". **Container:** image'ın çalışan hali; içindeki değişiklik image'ı etkilemez.
- **Registry:** image deposu (Docker Hub, AWS ECR). **Client:** terminal veya API.

```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["uvicorn", "api:app", "--host", "0.0.0.0", "--port", "8000"]
```

## 16.6 Bulut hizmet modelleri

| Model | Sen verirsin | Sağlayıcı yönetir |
|---|---|---|
| IaaS (Infrastructure) | İşletim sistemi ve üstü | Sunucu, ağ, disk |
| CaaS (Container) | Container image | Çalıştırma, ölçekleme |
| PaaS (Platform) | Kaynak kod | Çalışma ortamı, ölçekleme |
| FaaS (Function) | Tek fonksiyon | Geri kalan her şey |
| SaaS (Software) | Sadece kullanırsın | Uygulamanın tamamı |

---

# 17. LLM ve üretken yapay zekâ

## 17.1 Bir LLM nasıl çalışır?

```mermaid
flowchart LR
    A[Metin] --> B[Tokenization]
    B --> C[Embedding]
    C --> D[Attention + FFN katmanları]
    D --> E[Sonraki token olasılıkları]
    E --> F[Token seç]
    F --> D
```

- **Token:** modelin gördüğü birim. Kelime, kelime parçası veya noktalama olabilir. Bağlam sınırı token ile ölçülür.
- **Tokenization:** sık geçen parçalardan sözlük kurulur, metin bu parçalara bölünüp sayılara çevrilir.
- **Embedding:** anlamca yakın parçalar yakın vektörler alır. Yakınlık kosinüs benzerliği ile ölçülür.
- **Attention:** her token diğerlerinden bilgi toplar. Query (ne arıyorum?), Key (ben neyim?), Value (ne aktarırım?).

$$Attention(Q,K,V) = softmax\!\left(\frac{QK^T}{\sqrt{d_k}}\right)V$$

- **Transformer:** attention ve feedforward katmanlarının üst üste dizilmesi. Standart attention'ın maliyeti metin uzunluğunun **karesiyle** artar.

## 17.2 Modeli uyarlamak

| İhtiyaç | Yöntem |
|---|---|
| Talimatı netleştirmek | Prompt |
| Değişen veya kuruma özel bilgi | **RAG** |
| Üslup, biçim, davranış | **Fine-tuning** (ör. LoRA) |
| Benzer görevden bilgi taşımak | Transfer learning |

**RAG akışı:**

```mermaid
flowchart LR
    subgraph Hazırlık
    A[Belge] --> B[Parçala] --> C[Vektöre çevir] --> D[(Vektör DB)]
    end
    S[Soru] --> E[Vektöre çevir] --> F[En yakın k parça]
    D --> F
    F --> G[Talimat + parçalar + soru]
    G --> H[LLM] --> I[Kaynaklı cevap]
```

RAG'ın temeli **semantik arama**dır: kelime değil anlam eşleşir. Arama kalitesini cevaptan **ayrı** ölç; doğru parça gelmiyorsa model doğru cevap veremez.

## 17.3 Prompt yapısı

| Bileşen | Örnek |
|---|---|
| Rol | Bir enstitü asistanısın; muhatabın öğrenci |
| Görev | Soruyu yönetmeliğe göre yanıtla |
| Bağlam | Aşağıdaki maddeler: [Madde 9] … |
| Kısıt | Yalnızca bu maddelere dayan, bulamazsan "bulamadım" de |
| Biçim | En fazla iki cümle, madde numarasını belirt |

## 17.4 Ajanlar, MCP ve güvenlik

- **Ajan:** model adımı seçer, uygulama çalıştırır. Sınır, kayıt ve insan onayı gerekir.
- **MCP:** yapay zekâ uygulamalarını dış veri ve araçlara bağlamak için açık standart. Aracı bir kez yaz, her uygulamaya bağla.
- **Plugin:** skill + MCP + komut paketi. Paket ürüne özgü, parçalar taşınabilir.
- **Antigravity:** Google'ın ajanlarla yazılım geliştirme platformu.
- **Prompt injection:** modelin okuduğu içeriğe gizlenen kötü niyetli talimat. Önlem: dış içeriği talimat değil veri say, yetkiyi kıs, riskli adımda onay iste.

**İşletme kontrol listesi:** sürüm, test seti, yayın kapısı, izleme, maliyet.

$$\text{maliyet} = \text{girdi token}\times\text{girdi fiyatı}+\text{çıktı token}\times\text{çıktı fiyatı}$$

---

# 18. SQL ve algoritma notları

## 18.1 SQL

```sql
SELECT * FROM customers WHERE name LIKE 'a%';       -- a ile başlayan
SELECT * FROM customers WHERE name LIKE '%a';       -- a ile biten

-- Yalnızca SQL Server / Access:
SELECT * FROM customers WHERE name LIKE '[asf]%';   -- a, s veya f ile başlayan
SELECT * FROM customers WHERE name LIKE '[a-f]%';   -- a-f arası ile başlayan
SELECT * FROM customers WHERE name LIKE '[^acf]%';  -- a, c, f ile başlamayan (Access'te [!acf])

-- Oracle ve Trino karşılığı:
SELECT * FROM customers WHERE REGEXP_LIKE(name, '^[asf]');

SELECT COALESCE(kds_lom_o3103, 0) FROM t;           -- NULL yerine 0
```

SQL Server'da `SET STATISTICS IO ON` sorgunun okuma maliyetini, `EXEC sp_spaceused 'tablo'` tablo boyutunu gösterir.

| JOIN | Dönen satırlar |
|---|---|
| INNER | Yalnızca iki tabloda da eşleşenler |
| LEFT | Solun tamamı + eşleşen sağ |
| RIGHT | Sağın tamamı + eşleşen sol |
| FULL OUTER | İki tablonun tamamı |

> LEFT JOIN'de sağ tablonun koşulunu `WHERE`'e yazmak eşleşmeyen satırları eler ve sorguyu fiilen INNER JOIN'e çevirir. Koşulu `ON` içine yaz.

## 18.2 Zaman karmaşıklığı

![Karmaşıklık](gorseller/21_karmasiklik.png)

$$2^n > n^3 > n^2 > n\log n > n > \log n > c$$

| Sıralama | En iyi | Ortalama | En kötü | Ek bellek |
|---|---|---|---|---|
| Quick | $n\log n$ | $n\log n$ | $n^2$ | $\log n$ |
| Merge | $n\log n$ | $n\log n$ | $n\log n$ | $n$ |
| Bubble | $n$ | $n^2$ | $n^2$ | 1 |
| Insertion | $n$ | $n^2$ | $n^2$ | 1 |
| Selection | $n^2$ | $n^2$ | $n^2$ | 1 |

---

# 19. Hızlı tekrar soruları

<details><summary><b>1. Accuracy %97. Model iyi mi?</b></summary>

Bilinemez. Pozitif oranı %3 ise herkese "negatif" diyen model de %97 alır. Precision, recall ve PR-AUC'ye bak.
</details>

<details><summary><b>2. p = 0,03 ise H₀'ın doğru olma olasılığı %3 mü?</b></summary>

Hayır. H₀ doğru olsaydı bu kadar uç bir sonucu görme olasılığı %3'tür.
</details>

<details><summary><b>3. Train hatası %2, validasyon hatası %15. Ne yaparsın?</b></summary>

Overfit. Daha çok veri, regularization, daha sade model, early stopping; leakage ihtimalini de kontrol et.
</details>

<details><summary><b>4. Random Forest'ta ölçekleme gerekir mi?</b></summary>

Hayır. Split yalnızca sıralamaya bakar, ölçek sıralamayı değiştirmez.
</details>

<details><summary><b>5. Merkezi limit teoremi neyin normal dağıldığını söyler?</b></summary>

Verinin değil, örneklem ortalamalarının.
</details>

<details><summary><b>6. Standart sapma ile standart hata farkı?</b></summary>

Standart sapma verinin, standart hata tahminin (ortalamanın) yayılımıdır. SE = s/√n.
</details>

<details><summary><b>7. ROC mu PR mı?</b></summary>

Dengesiz veride ve pozitif sınıf önemliyse PR. Sınıflar dengeliyse ve ikisi de önemliyse ROC.
</details>

<details><summary><b>8. Bagging ile boosting farkı?</b></summary>

Bagging paralel kurulur ve varyansı düşürür. Boosting sıralı kurulur ve önceki hataları düzeltir.
</details>

<details><summary><b>9. Bir değişkenin VIF'i 15. Ne yaparsın?</b></summary>

Amaç yalnızca tahminse sorun olmayabilir. Yorum gerekiyorsa ilişkili değişkenlerden birini çıkar, birleştir veya Ridge kullan.
</details>

<details><summary><b>10. RAG mi fine-tuning mi?</b></summary>

Bilgi değişiyorsa RAG, davranış veya üslup değişecekse fine-tuning.
</details>

---


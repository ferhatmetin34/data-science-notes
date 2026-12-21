## Bu konu neden var?

Önceki sayfalardaki yöntemlerin çoğu uzaklığa dayanır: bir noktanın komşularından ne kadar uzak olduğu, kümesinin merkezinden ne kadar saptığı ya da yerel yoğunluğu. Bu yöntemler birkaç değişkenli veride iyi çalışır, ama müşteri, sensör ya da işlem verisinde onlarca, bazen yüzlerce değişken vardır. **Yüksek boyutlu anomali tespiti**, değişken sayısı arttığında uzaklık tabanlı skorların anlamını yitirmesi sorununu ve bu soruna karşı geliştirilen yöntemleri kapsar. Bu sayfa önce sorunun kendisini, yani boyut lanetini açıklar; sonra iki çözüm yolunu ele alır: aykırılığın görüldüğü **alt uzayları** aramak ve uzaklık kullanmadan aykırılığı ölçen **Isolation Forest**.

**Kısaca:** boyut sayısı arttıkça uzaklıklar birbirine benzer ve aykırılık birkaç değişkende saklı kalır; çözüm ya doğru alt uzayları bulmak ya da uzaklık yerine yalnızlaştırma kolaylığını ölçmektir.

## Boyut laneti

**Boyut laneti**, boyut sayısı arttıkça verinin uzayı seyrek doldurması ve uzaklıkların ayırt edici gücünü yitirmesi olgusunun genel adıdır. Anomali tespiti açısından en önemli sonucu **uzaklıkların yoğunlaşmasıdır**: Beyer ve arkadaşları (1999), değişkenler bağımsız ve benzer dağılımlı olduğunda, bir sorgu noktasına en uzak ve en yakın noktanın uzaklıkları arasındaki göreli farkın boyut arttıkça sıfıra gittiğini gösterir:

$$\lim_{d \to \infty} \frac{D_{\max} - D_{\min}}{D_{\min}} = 0$$

**Terimler:**
- $d$: boyut (değişken) sayısı.
- $D_{\max}$, $D_{\min}$: veri noktalarından bir sorgu noktasına en büyük ve en küçük uzaklık.

Sezgisi şudur: Öklid uzaklığının karesi her boyuttaki farkların karelerinin toplamıdır. Boyut sayısı arttıkça bu toplam büyür, ama büyük sayılar yasası gereği göreli dalgalanması küçülür; bütün noktalar sorgu noktasından aşağı yukarı aynı uzaklıkta görünür. Aşağıdaki deneyde 500 rastgele noktada bu oran 2 boyutta 40,7 iken 1000 boyutta 0,11'e düşüyor.

Anomali tespiti için ikinci ve daha önemli sorun, **ilgisiz değişkenlerin** etkisidir. Bir makinenin arızası yalnızca iki sensörün birlikte hareketini bozuyorsa, diğer 50 sensörün sıradan gürültüsü uzaklığa eklenir ve iki sensördeki sapmayı boğar. Aggarwal (2017) bunu "aykırılık alt uzaylarda saklıdır" diye özetler: bir nokta bütün değişkenlere birlikte bakınca sıradan, ama doğru iki ya da üç değişkene bakınca açıkça aykırı olabilir. Farklı aykırı noktalar farklı alt uzaylarda görünebilir; bu yüzden tek bir boyut indirgeme (örneğin PCA) her zaman yeterli değildir.

**Kısaca:** boyut arttıkça uzaklıklar birbirine yaklaşır ve ilgisiz değişkenler aykırılığı gizler; aykırılık çoğunlukla değişkenlerin küçük bir alt kümesinde görünür.

## Alt uzay yöntemleri

**Alt uzay anomali tespiti**, aykırılık skorunu bütün değişkenler yerine değişkenlerin seçilmiş alt kümelerinde hesaplayan ve sonuçları birleştiren yöntemlerin genel adıdır. $d$ değişkenin $2^d - 1$ alt kümesi olduğundan hepsini denemek imkânsızdır; yöntemler alt uzayları ya rastgele seçer ya da akıllıca arar.

**Feature bagging** (Lazarevic ve Kumar, 2005) en basit yoldur: her turda $d/2$ ile $d - 1$ arasında rastgele sayıda değişken seçilir, bu alt uzayda LOF hesaplanır, turların skorları birleştirilir. Birleştirme ya skorların (standartlaştırılarak) toplanmasıyla ya da her noktanın turlardaki en iyi sırasıyla yapılır. Fikir [bagging](#bagging) ile aynıdır: tek tek gürültülü olan dedektörlerin ortalaması daha kararlıdır ve bazı turlar ilgisiz değişkenlerin bir kısmını dışarıda bırakır.

**HiCS** (Keller ve arkadaşları, 2012), değişkenleri rastgele seçmek yerine **yüksek kontrastlı** alt uzayları arar: bir alt uzaydaki değişkenler birbirine bağımlıysa (birinin koşullu dağılımı diğerlerine göre belirgin biçimde değişiyorsa), o alt uzay ilişki taşır ve ilişkiyi bozan noktalar orada görünür. **SOD** (subspace outlier degree, Kriegel ve arkadaşları, 2009) her nokta için komşularının en az dağıldığı eksenleri bulur ve noktanın bu eksenlerdeki sapmasını ölçer. **ABOD** (angle-based outlier detection, Kriegel ve arkadaşları, 2008) ise uzaklık yerine açılara bakar: kümenin içindeki bir noktadan diğer noktalara çizilen vektörler her yöne dağılır ve aralarındaki açılar çok değişkendir; kenardaki bir aykırı noktadan bakınca bütün noktalar dar bir koni içinde görünür ve açıların varyansı küçüktür. Açılar yüksek boyutta uzaklıklar kadar hızlı yoğunlaşmaz.

**Kısaca:** alt uzay yöntemleri skoru değişkenlerin alt kümelerinde hesaplar; feature bagging rastgele alt kümelerin skorlarını birleştirir, HiCS bağımlı değişken gruplarını arar, SOD ve ABOD ise her noktanın kendi yerel eksenlerine ya da açılarına bakar.

## Isolation Forest

**Isolation Forest** (Liu, Ting ve Zhou, 2008), normal noktaları modellemek yerine aykırı noktaları doğrudan **yalnızlaştırmaya** dayanan bir anomali tespiti yöntemidir. Temel gözlem şudur: aykırı noktalar hem az sayıdadır hem de diğerlerinden farklı değerlere sahiptir; bu yüzden veriyi rastgele bölmeler, aykırı bir noktayı diğerlerinden çok daha az adımda ayırır. Yöntem uzaklık ya da yoğunluk hesaplamaz.

Her **yalnızlaştırma ağacı** şöyle kurulur: veriden ψ büyüklüğünde rastgele bir alt örnek alınır; rastgele bir değişken ve o değişkenin bu düğümdeki en küçük ve en büyük değeri arasında rastgele bir bölme noktası seçilir; veri ikiye ayrılır ve her parçada aynı işlem, her nokta yalnız kalana ya da derinlik sınırı $\lceil \log_2 \psi \rceil$'ye ulaşılana kadar tekrarlanır. Bir noktanın kökten yaprağa kadar geçtiği bölme sayısına **yol uzunluğu** $h(x)$ denir. Skor, $t$ ağacın ortalama yol uzunluğundan hesaplanır:

$$s(x, \psi) = 2^{-\frac{\mathbb{E}[h(x)]}{c(\psi)}}, \qquad c(n) = 2H(n - 1) - \frac{2(n - 1)}{n}, \qquad H(i) \approx \ln i + 0{,}5772$$

**Terimler:**
- $h(x)$: $x$'in bir ağaçta yalnız kalana kadar geçtiği bölme sayısı. Derinlik sınırında bırakılan yapraklarda, yapraktaki nokta sayısı $m$ ise $c(m)$ eklenir; yani henüz ayrılmamış noktaların ortalama ek yolu tahmin edilir.
- $\mathbb{E}[h(x)]$: bütün ağaçlardaki yol uzunluklarının ortalaması.
- $c(n)$: $n$ noktalık bir ağaçta başarısız bir aramanın ortalama yol uzunluğu; ikili arama ağaçları teorisinden gelir ve skoru ψ'den bağımsız hâle getiren normalleştiricidir. $c(256) = 10{,}24$'tür.
- $H(i)$: harmonik sayı; 0,5772 Euler–Mascheroni sabitidir.
- $s$: 0 ile 1 arasında skor. Ortalama yol $c(\psi)$'ye eşitse $s = 0{,}5$ olur; yol sıfıra yaklaştıkça $s$ 1'e, ağacın derinliğine yaklaştıkça 0'a gider. 1'e yakın değerler belirgin aykırılık, bütün noktalarda 0,5 civarı değerler ise belirgin bir aykırı olmadığı anlamına gelir.

### Çözümlü örnek

Tek boyutta 1, 2, 3, 4 ve 10 noktaları olsun. İlk bölme noktası 1 ile 10 arasından düzgün rastgele seçilir. Bölme 4 ile 10 arasına düşerse 10 tek bölmede yalnız kalır; bunun olasılığı $(10 - 4)/(10 - 1) = 6/9 = 0{,}67$'dir. 2'nin tek bölmede yalnız kalması ise imkânsızdır, çünkü iki yanında da nokta vardır; en az iki bölme gerekir. Uç ve uzak noktaların yolu bu yüzden kısadır. Aşağıdaki deneyde 100 bin rastgele bölmede 10'un ilk bölmede yalnız kalma oranı 0,666 çıkıyor.

### Neden alt örnekleme?

Isolation Forest'in ağaçları bütün veriyi değil küçük bir alt örneği görür; önerilen değerler ψ = 256 ve t = 100'dür. Bunun iki yararı vardır. Birincisi hız: her ağacın boyu ψ'ye bağlıdır, toplam eğitim maliyeti $O(t\,\psi\log\psi)$, skorlama maliyeti nokta başına $O(t\log\psi)$'dir ve veri büyüklüğüyle doğrusal artar. İkincisi **maskeleme** ve **sürükleme (swamping)** etkilerinin azalmasıdır. Aykırı noktalar sıkı bir grup oluşturuyorsa, bütün veride grubu yalnızlaştırmak için çok bölme gerekir (maskeleme); normal noktalar aykırı noktalara çok yakınsa yanlışlıkla aykırı görünebilir (sürükleme). Küçük bir alt örnekte grubun ancak birkaç noktası bulunur ve bunlar kolayca ayrılır. Aşağıdaki deneyde 60 noktalık sıkı bir aykırı grupta AUC, ψ = 16–64'te 1,000 iken ψ bütün veriye (2060) eşit olduğunda 0,973'e düşüyor.

### Sınırlar ve extended Isolation Forest

Standart Isolation Forest'in bölmeleri eksenlere paraleldir. Bu, skor haritasında kümelerin hizasında yatay ve dikey "gölge" şeritler oluşturur: iki kümenin arasındaki boş bir bölge, her iki kümeyle aynı x ya da y aralığını paylaştığı için olması gerekenden düşük skor alır. Hariri ve arkadaşlarının (2019) **extended Isolation Forest** yöntemi bölmeleri rastgele eğimli hiper düzlemlerle yapar ve bu yapay şeritleri giderir.

Isolation Forest'in ikinci sınırı, yalnızlaştırılması zor olan aykırılardır. Halkanın ortası gibi her yönden normal verilerle çevrili bir boşluktaki nokta ya da yalnızca değişkenler arası ilişkiyi bozan bir nokta, rastgele bölmelerle kolayca ayrılmaz. Yüksek boyutta ise rastgele seçilen değişkenlerin çoğu ilgisiz olabilir ve ağaçlar bölmelerini aykırılığın görünmediği değişkenlerde harcar; bu durumda Isolation Forest de uzaklık tabanlı yöntemler kadar zorlanır. scikit-learn'deki `IsolationForest`'in `max_features` parametresi her ağaca değişkenlerin bir alt kümesini vererek feature bagging ile birleştirmeye izin verir.

**Kısaca:** Isolation Forest rastgele bölmelerle noktaları yalnızlaştırır ve kısa yollu noktaları aykırı sayar; alt örnekleme onu hızlı ve maskelemeye dayanıklı yapar, eksene paralel bölmelerin yapay şeritlerini extended sürüm giderir, ama çevrelenmiş boşluklar ve yalnızca ilişkiyi bozan aykırılar zor durumlardır.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Boyut lanetinin etkisi | Beyer ve arkadaşlarının sonucu bağımsız ve benzer dağılımlı değişkenler içindir; gerçek veride değişkenler bağımlı olduğundan bazı kaynaklar sorunun abartıldığını söyler | Etkili boyut sayısı düşükse uzaklıklar anlamlı kalır; asıl tehlike ilgisiz değişkenlerdir |
| Isolation Forest skor eşiği | Özgün makalede 0,5 civarı "aykırı yok", 1'e yakın "aykırı" olarak yorumlanır; scikit-learn `score_samples` skorun eksi işaretlisini, `decision_function` ise eşiğe göre kaydırılmış hâlini verir | Kütüphanenin işaret ve kaydırma kuralına bak; sıralamayı kullan |
| ψ ve t | Özgün öneri ψ = 256, t = 100'dür; bazı uygulamalar ψ'yi bütün veri yapar | Büyük veride 256 ile başla; aykırılar sıkı gruplar oluşturuyorsa ψ'yi küçült |
| `contamination` | scikit-learn'de yalnızca etiket eşiğini belirler; bazı anlatımlar modeli değiştirdiğini söyler | Skorlar `contamination`'dan bağımsızdır; eşiği bilinçli seç |
| Alt uzay seçimi | Feature bagging rastgele, HiCS bağımlılığa göre, SOD noktaya göre seçer | Değişkenler arası ilişkiler belirginse HiCS ya da SOD, değilse feature bagging ile başla |

**Kısaca:** boyut lanetinin şiddeti, Isolation Forest skorunun işareti ve eşiği, ψ'nin değeri ve alt uzay seçim stratejisi kaynaktan kaynağa değişir.

## Simülasyon: yalnızlaştırma skor haritası

Simülasyon iki boyutlu veride Isolation Forest'i baştan kurar ve her konumun skorunu arka plan rengiyle gösterir. Ağaç sayısı, alt örnek büyüklüğü ve bölme türü değiştirilebilir.

<!-- sim -->

Denemeye değer birkaç şey:

- **Tek küme:** en yüksek 6 skordaki gerçek aykırı sayısı 4–5, AUC 0,99'dur; aykırıların ortalama skoru 0,67, normallerinki 0,45–0,47'dir.
- **İki küme, eksene paralel ve eğik bölme:** eksene paralel bölmede kümelerin hizasındaki gölge şeritler görülür ve en yüksek 6 skorda 2–4 gerçek aykırı vardır. Eğik bölmede şeritler kaybolur ve her denemede 4 aykırı en üste çıkar.
- **Halka:** halkanın ortasındaki aykırılar her iki bölme türünde de zor yakalanır; en yüksek 6 skorda yalnızca 1 gerçek aykırı bulunur ve AUC 0,74–0,97 arasında kalır.
- **Ağaç sayısını 3'e indir:** skor haritası gürültülü olur ve en üstteki 6 noktada gerçek aykırı sayısı 0–2'ye düşer.
- **ψ'yi 16'ya indir:** ağaçlar verinin biçimini kaba görür ve AUC 0,84–0,87'ye düşer; ψ = 256'da 0,99'dur.

**Kısaca:** Isolation Forest tek kümede ve ayrık kümelerde iyi çalışır, eğik bölmeler eksen hizası şeritlerini giderir, çevrelenmiş boşluklar ise yöntemin zayıf noktasıdır.

## Python ile

Dört deney yaptık: rastgele veride uzaklıkların boyutla yoğunlaşması; arızanın yalnızca iki sensörde göründüğü ve diğer sensörlerin gürültü olduğu bir makine verisinde kNN, LOF, Isolation Forest, feature bagging ve yalnızca doğru iki sensöre bakan ideal bir modelin karşılaştırılması; sıkı bir aykırı grupta ψ'nin etkisi; elle çözülen örneğin ve $c(\psi)$'nin doğrulanması.

```python
import numpy as np, pandas as pd
from sklearn.neighbors import NearestNeighbors, LocalOutlierFactor
from sklearn.ensemble import IsolationForest
from sklearn.metrics import roc_auc_score

# 1) Uzaklıkların yoğunlaşması: en uzak ve en yakın komşu arasındaki göreli fark
r = np.random.default_rng(0); satir = []
for d in [2, 10, 100, 1000]:
    X = r.uniform(size=(500, d)); q = r.uniform(size=d)
    dist = np.linalg.norm(X - q, axis=1)
    satir.append([d, f"{dist.min():.2f}", f"{dist.max():.2f}", f"{(dist.max() - dist.min()) / dist.min():.2f}"])
print("1) 500 rastgele noktada bir sorgu noktasına uzaklıklar")
print(pd.DataFrame(satir, columns=["boyut", "en yakın", "en uzak", "(en uzak - en yakın) / en yakın"]).to_string(index=False))

# 2) Aykırılık yalnızca 2 değişkende, diğerleri gürültü: makine sensörleri
def veri(gurultu, r):
    n, m = 1000, 20
    z = r.normal(size=n); A = np.c_[z, z + 0.3 * r.normal(size=n)]          # birlikte hareket eden 2 sensör
    a = r.choice([-1, 1], m) * r.uniform(1, 2, m); B = np.c_[a, -a]          # ilişkiyi bozan arızalar
    X = np.r_[A, B]; G = r.normal(size=(n + m, gurultu))                      # ilgisiz sensörler
    return np.c_[X, G], np.r_[np.zeros(n), np.ones(m)]
def knn(X, k=10): return NearestNeighbors(n_neighbors=k + 1).fit(X).kneighbors(X)[0][:, -1]
def lof(X, k=20): return -LocalOutlierFactor(n_neighbors=k).fit(X).negative_outlier_factor_
def iforest(X): return -IsolationForest(n_estimators=200, random_state=0).fit(X).score_samples(X)
def dogru_alt_uzay(X): return lof(X[:, :2])      # yalnızca ilgili 2 sensöre bakan (bilinmez) ideal model
def bagging(X, T=25, rr=np.random.default_rng(7)):    # Lazarevic ve Kumar: rastgele alt uzaylarda LOF, skorlar toplanır
    d = X.shape[1]; s = np.zeros(len(X))
    for _ in range(T):
        f = rr.choice(d, rr.integers(d // 2, d) if d > 2 else d, replace=False)
        v = lof(X[:, f]); s += (v - v.mean()) / v.std()
    return s
satir = []
for g in [0, 5, 20, 50, 100]:
    X, y = veri(g, np.random.default_rng(1))
    satir.append([g + 2] + [f"{roc_auc_score(y, f(X)):.3f}" for f in (knn, lof, iforest, bagging, dogru_alt_uzay)])
print("\n2) 2 ilgili + gürültü sensör, 20 arıza: AUC")
print(pd.DataFrame(satir, columns=["boyut", "kNN", "LOF", "Isolation Forest", "feature bagging + LOF", "LOF, doğru 2 sensör"]).to_string(index=False))

# 3) Isolation Forest: alt örnek büyüklüğü ψ ve sıkı bir aykırı grup (maskeleme)
r = np.random.default_rng(2)
N = r.normal(size=(2000, 2)); grup = r.normal([4, 4], 0.1, size=(60, 2))
X3 = np.r_[N, grup]; y3 = np.r_[np.zeros(2000), np.ones(60)]
satir = []
for psi in [16, 64, 256, 1024, 2060]:
    s = -IsolationForest(n_estimators=200, max_samples=psi, random_state=0).fit(X3).score_samples(X3)
    satir.append([psi, f"{roc_auc_score(y3, s):.3f}", f"{s[2000:].mean():.3f}", f"{s[:2000].mean():.3f}"])
print("\n3) 60 noktalık sıkı aykırı grup: ψ'nin etkisi (skor = 2^(-E[h]/c(ψ)))")
print(pd.DataFrame(satir, columns=["ψ", "AUC", "grubun ort. skoru", "normallerin ort. skoru"]).to_string(index=False))

# 4) Elle örnek: 1, 2, 3, 4, 10 noktalarında ilk rastgele bölmenin 10'u yalnız bırakma olasılığı
r = np.random.default_rng(3); x = np.array([1, 2, 3, 4, 10.]); t = r.uniform(1, 10, 100000)
print(f"\n4) İlk bölmede 10'un yalnız kalma oranı: {np.mean(t > 4):.3f} (formül 6/9 = {6/9:.3f})")
H = lambda i: np.log(i) + 0.5772156649
c = lambda n: 2 * H(n - 1) - 2 * (n - 1) / n
print(f"   c(256) = {c(256):.2f}, c(5) = {c(5):.2f}")
```

Çıktı:

```
1) 500 rastgele noktada bir sorgu noktasına uzaklıklar
 boyut en yakın en uzak (en uzak - en yakın) / en yakın
     2     0.03    1.27                           40.73
    10     0.34    1.91                            4.65
   100     3.39    4.60                            0.36
  1000    12.32   13.63                            0.11

2) 2 ilgili + gürültü sensör, 20 arıza: AUC
 boyut   kNN   LOF Isolation Forest feature bagging + LOF LOF, doğru 2 sensör
     2 0.995 0.999            0.977                 0.999               0.999
     7 0.935 0.974            0.775                 0.929               0.999
    22 0.669 0.690            0.545                 0.765               0.999
    52 0.635 0.624            0.608                 0.640               0.999
   102 0.642 0.644            0.631                 0.632               0.999

3) 60 noktalık sıkı aykırı grup: ψ'nin etkisi (skor = 2^(-E[h]/c(ψ)))
   ψ   AUC grubun ort. skoru normallerin ort. skoru
  16 1.000             0.674                  0.492
  64 1.000             0.739                  0.466
 256 0.999             0.678                  0.452
1024 0.979             0.614                  0.449
2060 0.973             0.587                  0.445

4) İlk bölmede 10'un yalnız kalma oranı: 0.666 (formül 6/9 = 0.667)
   c(256) = 10.24, c(5) = 2.33
```

Sonuçlardan çıkanlar:

- **Yoğunlaşma:** en uzak ve en yakın noktanın göreli farkı 2 boyutta 40,7, 10 boyutta 4,7, 100 boyutta 0,36, 1000 boyutta 0,11'dir. 1000 boyutta en yakın nokta 12,3, en uzak nokta 13,6 birim uzaktadır.
- **İlgisiz sensörler:** yalnızca iki ilgili sensör varken bütün yöntemlerin AUC'si 0,98–1,00'dır. 20 gürültü sensörü eklenince (22 boyut) kNN 0,67, LOF 0,69, Isolation Forest 0,55, feature bagging 0,77'ye düşer. 100 gürültü sensöründe hepsi 0,63–0,64 civarındadır. Yalnızca doğru iki sensöre bakan model ise her boyutta 0,999'dur. Sorun yöntemlerin kendisi değil, aykırılığın gizlendiği alt uzaydır; feature bagging biraz yardımcı olur ama doğru alt uzayı bulmanın yerini tutmaz.
- **ψ ve maskeleme:** 60 noktalık sıkı grupta ψ = 16 ile 256 arasında AUC 0,999–1,000'dır; ψ = 1024'te 0,979'a, bütün veride (2060) 0,973'e düşer. Grubun ortalama skoru da ψ = 64'te 0,74 iken bütün veride 0,59'a iner.
- **Elle örnek:** 10'un ilk bölmede yalnız kalma oranı 0,666'dır (formül 0,667). $c(256) = 10{,}24$, $c(5) = 2{,}33$'tür.

**Kısaca:** boyut arttıkça uzaklıklar ayırt ediciliğini kaybeder, ilgisiz değişkenler bütün yöntemleri zorlar ve en büyük kazanç doğru alt uzayı bulmaktan gelir; Isolation Forest'te küçük alt örnek maskelemeyi azaltır.

## Sık görülen sorunlar ve nasıl çözülür?

**Değişken eklendikçe anomali tespiti kötüleşiyor.** İlgisiz değişkenler aykırılığı boğuyordur. Alan bilgisiyle değişken seç, değişkenler arası bağımlılığa göre alt uzay ara (HiCS), feature bagging ya da `max_features` ile rastgele alt uzayları birleştir.

**Bütün noktaların skoru birbirine çok yakın.** Uzaklıklar yoğunlaşmıştır. Etkili boyutu PCA ya da [autoencoder](#autoencoder) ile düşür, ya da açıya dayalı (ABOD) veya alt uzay yöntemlerine geç.

**Isolation Forest kümelerin arasındaki boşluktaki noktaları kaçırıyor.** Eksene paralel bölmelerin gölge şeritleri bu noktaları normal gösterir. Extended Isolation Forest kullan ya da değişkenleri PCA ile döndürdükten sonra uygula.

**Isolation Forest değişkenler arası ilişkiyi bozan aykırıları bulmuyor.** Bu tür aykırılar tek değişkenlerde sıradandır ve rastgele bölmelerle kolay yalnızlaşmaz. [PCA yeniden kurma hatası](#anomali-dogrusal) ya da Mahalanobis uzaklığı gibi ilişkiyi modelleyen bir yöntemle birlikte kullan.

**Sıkı bir aykırı grup düşük skor alıyor.** Maskeleme vardır. ψ'yi küçült (örneğin 64–256); yerel yöntemlerde k'yı grubun boyundan büyük seç.

**Kategorik ve sayısal değişkenler karışık.** Uzaklık ve rastgele bölme sayısal ölçek ister. Kategorik değişkenleri uygun biçimde kodla, ölçekleri dengele ya da kategorik değişkenler için ayrı bir frekans tabanlı skor kullanıp birleştir.

**Kısaca:** ilgisiz değişkenlere karşı alt uzay ara, yoğunlaşmaya karşı boyutu düşür, Isolation Forest'in eksen şeritlerine karşı extended sürümü kullan, ilişki bozan aykırılar için ilişkiyi modelleyen bir yöntem ekle.

## Kendini sına

<details><summary>1. Boyut sayısı arttıkça en yakın ve en uzak komşu uzaklıklarının oranı neden 1'e yaklaşır?</summary>

Uzaklığın karesi her boyuttaki farkların karelerinin toplamıdır. Boyut arttıkça toplam büyür ama büyük sayılar yasası gereği göreli dalgalanması küçülür; bütün noktalar aşağı yukarı aynı uzaklıkta görünür. Bu sonuç değişkenler bağımsız ve benzer dağılımlıyken geçerlidir.
</details>

<details><summary>2. Bir arıza 60 sensörden yalnızca ikisinin birlikte hareketini bozuyor. Bütün sensörlerle LOF neden zorlanır? Ne yapılabilir?</summary>

Diğer 58 sensörün gürültüsü uzaklığa eklenir ve iki sensördeki sapmayı boğar. Alan bilgisiyle ilgili sensörleri seçmek, bağımlı sensör gruplarını arayan HiCS gibi bir alt uzay yöntemi kullanmak ya da feature bagging ile rastgele alt uzaylardaki skorları birleştirmek gerekir.
</details>

<details><summary>3. Isolation Forest'te ortalama yol uzunluğu $c(\psi)$'ye eşit olan bir noktanın skoru kaçtır? Bu ne anlama gelir?</summary>

$s = 2^{-1} = 0{,}5$. Nokta, ψ noktalık bir ağaçta rastgele bir noktanın ortalama yol uzunluğunda yalnız kalıyordur; belirgin bir aykırılık yoktur.
</details>

<details><summary>4. 1, 2, 3, 4 ve 10 noktalarında ilk rastgele bölmenin 1'i yalnız bırakma olasılığı kaçtır?</summary>

Bölme 1 ile 2 arasına düşmelidir: $(2 - 1)/(10 - 1) = 1/9 \approx 0{,}11$. 10 için bu olasılık 6/9'dur; uzak noktanın yolu bu yüzden kısadır.
</details>

<details><summary>5. Isolation Forest neden bütün veri yerine küçük alt örneklerle ağaç kurar?</summary>

Hız için (maliyet ψ'ye bağlıdır ve veri büyüklüğüyle doğrusal artar) ve maskeleme ile sürüklemeyi azaltmak için: küçük bir örnekte sıkı bir aykırı grubun ancak birkaç noktası bulunur ve bunlar kolayca yalnızlaşır.
</details>

<details><summary>6. Extended Isolation Forest standart sürümün hangi sorununu giderir?</summary>

Eksene paralel bölmelerin skor haritasında kümelerin hizasında bıraktığı yapay şeritleri. Rastgele eğimli bölmeler, kümelerle aynı x ya da y aralığını paylaşan boş bölgelerin olması gerekenden düşük skor almasını önler.
</details>

## Bu konu neden var?

Bir okulda 2.000 öğrencinin boy ölçüsünü düşünelim. "En iyi bölme noktası 152,3 cm mi, 152,4 cm mi?" sorusu pratikte önemsizdir; boyları 5 santimlik gruplara ayırıp her grupta kaç öğrenci olduğunu saymak, bölme noktasını aramak için çoğu zaman yeterlidir. 2.000 farklı değeri tek tek denemek yerine 30 civarında grup sınırını denemek çok daha hızlıdır ve sonuç neredeyse aynıdır.

[Gradient boosting](#boosting) her ağacın her düğümünde, her özellik için "en iyi bölme noktası neresi?" diye sorar. Klasik uygulama, her özelliğin bütün farklı değerlerini sıralayıp her iki komşu değerin arasını tek tek dener. Yüz binlerce satır ve onlarca özellik olduğunda, yüzlerce ağaç boyunca bu arama çok yavaşlar. **Histogram tabanlı gradient boosting** bu sorunu basit bir fikirle çözer: eğitimden önce her özelliğin değerlerini en fazla 255 kutuya (bin) ayırır ve bölme ararken sadece kutu sınırlarını dener. LightGBM bu yaklaşımı yaygınlaştırdı; scikit-learn'ün `HistGradientBoostingRegressor` ve `HistGradientBoostingClassifier` sınıfları da LightGBM'den esinlenmiştir.

> **Gerçek hayatta:** bir e-ticaret şirketi her gece 5 milyon satırlık sipariş verisiyle teslimat süresi modelini yeniden eğitiyor. Klasik gradient boosting bu iş için saatler sürerken, histogram tabanlı bir uygulama aynı doğrulukta modeli dakikalar içinde eğitiyor; böylece model her sabah güncel verilerle hazır oluyor.

**Kısaca:** histogram tabanlı boosting, özellikleri baştan kutulara ayırıp bölme ararken sadece kutu sınırlarını dener; neredeyse aynı doğrulukla çok daha hızlı eğitilir.

## Kutulara ayırmak: neden bu kadar hızlı?

Kutulama (binning) eğitimin başında bir kez yapılır. scikit-learn her özellik için kutu sınırlarını **kantillere** göre seçer: veri, her kutuda yaklaşık aynı sayıda gözlem olacak şekilde bölünür. Varsayılan `max_bins` 255'tir; eksik değerler için ayrıca bir kutu ayrılır. Bundan sonra her gözlemin her özelliği gerçek değeri yerine 0 ile 254 arasında bir **kutu numarasıyla** temsil edilir; bu tek bir byte'a sığar ve bellekte de çok yer kazandırır.

Bölme ararken her düğümde her özellik için bir **histogram** kurulur: her kutu için iki toplam tutulur. Gradient boosting'in modern uygulamaları bölme kazancını gradyan ve hessian toplamlarıyla hesaplar:

$$\text{Kazanç} = \frac12\left[\frac{G_L^2}{H_L + \lambda} + \frac{G_R^2}{H_R + \lambda} - \frac{(G_L + G_R)^2}{H_L + H_R + \lambda}\right]$$

**Terimler:**
- $g_i$: gözlem $i$ için kaybın mevcut tahmine göre gradyanı. Karesel hata $\frac12(y - F)^2$ için $g_i = F_{m-1}(x_i) - y_i$, yani artığın eksi işaretlisi.
- $h_i$: kaybın ikinci türevi (hessian). Karesel hatada her gözlem için 1'dir; log-loss'ta $p_i(1-p_i)$'dir.
- $G_L, H_L$: sol çocuğa düşen gözlemlerin gradyan ve hessian toplamları; $G_R, H_R$ sağ çocuğunkiler. Karesel hatada $H$ sadece gözlem sayısıdır.
- $\lambda$: L2 düzenlileştirme (scikit-learn'de `l2_regularization`); büyük değerler küçük yaprakların aşırı uç tahminler yapmasını engeller. Aşağıdaki örnekte 0.
- Kazanç ne kadar büyükse bölme kaybı o kadar çok azaltır. Karesel hatada ve $\lambda = 0$ iken kazanç, bölmenin hata kareleri toplamında (SSE) yaptığı azalmanın tam yarısıdır.

Kazancı hesaplamak için sadece $G$ ve $H$ toplamları gerektiğinden, histogram bir kez kurulunca soldan sağa kutuları gezip toplamları biriktirmek ve her kutu sınırında kazancı hesaplamak yeterlidir. Klasik yöntemde ise her düğümde $n$ değer üzerinde tarama gerekir. Kutu sayısı $n$'den çok küçük olduğu için arama birkaç yüz işleme iner.

**El örneği.** Bir teslimat şirketinden 10 sipariş: mesafeler (km) 1,2, 2,5, 3,1, 4,0, 4,8, 6,0, 7,5, 9,0, 11,0, 14,0; teslimat süreleri (dk) 18, 22, 21, 27, 26, 31, 35, 38, 44, 52. Model ortalamayla başlar: $F_0 = 31{,}4$. Gradyanlar $g_i = 31{,}4 - y_i$: 13,4, 9,4, 10,4, 4,4, 5,4, 0,4, −3,6, −6,6, −12,6, −20,6. Karesel hatada her $h_i = 1$.

*Tam arama* her iki komşu değerin arasını dener: dokuz eşik. En iyisi 6,75 km'dir: solda 6 sipariş ($G_L = 43{,}4$), sağda 4 ($G_R = -43{,}4$), kazanç $\frac12(43{,}4^2/6 + 43{,}4^2/4 - 0) \approx 392{,}4$. Bu, SSE'deki 784,8 dakika²'lik azalmanın yarısıdır.

*Histogram araması* mesafeyi kantillere göre 4 kutuya ayırır (sınırlar 3,325, 5,4 ve 8,625 km):

| Kutu | Siparişler (km) | $H$ (sayı) | $G$ (gradyan toplamı) |
|---|---|---|---|
| 0 | 1,2, 2,5, 3,1 | 3 | 33,2 |
| 1 | 4,0, 4,8 | 2 | 9,8 |
| 2 | 6,0, 7,5 | 2 | −3,2 |
| 3 | 9,0, 11,0, 14,0 | 3 | −39,8 |

Sadece üç kutu sınırı denenir: kutu 0'dan sonra kazanç 262,4, kutu 1'den sonra 369,8, kutu 2'den sonra 377,2. En iyi histogram bölmesi kutu 2'den sonradır (8,625 km) ve tam aramanın en iyi kazancının yaklaşık %96'sına ulaşır. Tam aramanın bulduğu 6,75 km eşiği kutu 2'nin ortasında kaldığı için denenmedi; bu, kutulamanın küçük bedelidir. 255 kutuyla bu 10 siparişin her biri kendi kutusuna düşerdi ve sonuç tam aramayla aynı olurdu.

**Kısaca:** histogram yönteminde her kutu için sadece gradyan ve hessian toplamları tutulur ve kazanç bu toplamlardan hesaplanır; aranan eşik sayısı gözlem sayısından kutu sayısına iner, kaybedilen doğruluk genellikle çok küçüktür.

## Histogram çıkarma hilesi

Bir düğüm bölündüğünde iki çocuk için de yeni histogramlar gerekir. Ama bir gözlem ya sola ya sağa gittiği için, ebeveyn histogramı iki çocuğun histogramlarının toplamıdır. Bu yüzden sadece **küçük çocuğun** histogramını verilerden hesaplamak, büyük çocuğunkini ise ebeveynden çıkararak bulmak yeterlidir:

$$G_{\text{büyük}}[b] = G_{\text{ebeveyn}}[b] - G_{\text{küçük}}[b], \qquad H_{\text{büyük}}[b] = H_{\text{ebeveyn}}[b] - H_{\text{küçük}}[b]$$

**Terimler:**
- $b$: kutu numarası; çıkarma her kutu için ayrı yapılır.
- Küçük çocuk: daha az gözlem içeren çocuk. Histogramını kurmak için sadece onun gözlemleri taranır.
- Büyük çocuğun histogramı hiçbir gözleme dokunmadan, kutu sayısı kadar çıkarma işlemiyle bulunur.

Örnekte kökte $G = 0$, $H = 10$. Kutu 2'den sonra bölünce sol çocukta 7 sipariş ($G = 39{,}8$), sağda 3 ($G = -39{,}8$). Sağ çocuk küçük olduğu için onun histogramı hesaplanır, solunki çıkarmayla bulunur. Bu numara LightGBM makalesinde (Ke ve arkadaşları, 2017) anlatılır ve ağaç kurma işini kabaca yarıya indirir.

**Kısaca:** ebeveyn histogramı iki çocuğun toplamı olduğu için sadece küçük çocuğun histogramı hesaplanır, büyük çocuğunki çıkarmayla bulunur.

## Eksik değerler ve kategorik özellikler

**Eksik değerler.** Klasik gradient boosting eksik değerleri kabul etmez; önce doldurmak gerekir. Histogram tabanlı uygulamalarda eksik değerler kendi kutusuna konur ve her bölmede **hem sola hem sağa** gönderilerek denenir; kazancı yüksek olan yön o bölme için öğrenilir. XGBoost bu fikre "sparsity-aware split finding" (seyreklik farkında bölme) adını verir ve öğrenilen yöne **varsayılan yön** der.

Teslimat örneğine mesafesi bilinmeyen iki sipariş daha ekleyelim; gradyanları −10 ve −12 olsun (yani uzun süren teslimatlar). Kutu 2'den sonraki bölmede bu iki sipariş sola gönderilirse kazanç 261,4, sağa gönderilirse 474,9 olur. Model eksik mesafeli siparişleri uzak tarafa göndermeyi öğrenir; bu mantıklıdır, çünkü bu şirkette mesafe bilgisi çoğunlukla uzak teslimatlarda eksik kalıyor. Medyanla doldurma ise bu bilgiyi yok eder ve eksik siparişleri ortadaki mesafelerle karıştırır. scikit-learn belgelerine göre eğitimde bir özellikte hiç eksik değer görülmemişse, tahmin sırasında gelen eksik değerler en çok gözlemi alan çocuğa gönderilir.

**Kategorik özellikler.** Bir kategorik özelliği (örneğin 30 ilçe) sayılara çevirip (ilçe 1, ilçe 2, ...) sıradan bir sayı gibi vermek, ağaca anlamsız bir sıra dayatır: "ilçe numarası 14'ten küçük mü?" sorusu hiçbir şey ifade etmez. One-hot kodlama ise her ilçe için ayrı bir sütun açar ve ağaç her seferinde sadece bir ilçeyi ayırabilir. Histogram tabanlı uygulamalar kategorileri doğal olarak destekler: her bölmede kategoriler gradyan ortalamalarına ($G/H$) göre sıralanır ve bu sıralamada en iyi bölme aranır; böylece "bu 12 ilçe bir tarafa, kalan 18'i diğer tarafa" gibi gruplar tek bölmede kurulabilir. Bu fikir Fisher'ın 1958'deki bir sonucuna dayanır ve LightGBM'de de kullanılır. scikit-learn'de `categorical_features="from_dtype"` ile pandas'ın `category` türündeki sütunlar otomatik tanınır.

**Kısaca:** histogram tabanlı boosting eksik değerler için her bölmede en iyi yönü öğrenir ve kategorik özellikleri sıralayıp gruplayarak doğal biçimde işler; doldurma veya sayıya çevirme ile kaybolan bilgiyi korur.

## scikit-learn'de kullanım ve early stopping

`HistGradientBoostingRegressor` ve `HistGradientBoostingClassifier`, klasik sınıflara benzer parametreler kullanır ama adları biraz farklıdır: ağaç sayısı `max_iter`, yaprak sayısı sınırı `max_leaf_nodes` (varsayılan 31), yapraktaki en az gözlem `min_samples_leaf` (varsayılan 20), düzenlileştirme `l2_regularization`. Önemli bir fark ağaçların büyütülme biçimidir: derinlik sınırı yerine yaprak sayısı sınırı varsayılandır ve ağaç en çok kazandıran yaprağı bölerek büyür.

**Early stopping varsayılan olarak açık olabilir.** `early_stopping="auto"` varsayılanı, eğitim verisi 10.000 satırdan büyükse early stopping'i açar: verinin %10'u doğrulama için ayrılır ve doğrulama skoru 10 tur boyunca iyileşmezse eğitim durur. Bu kullanışlıdır ama iki sonucu vardır: modeliniz verinin %10'u ile daha az eğitilir ve ayrılan kısım rastgele seçildiği için `random_state` verilmezse sonuçlar çalıştırmadan çalıştırmaya değişir. Python örneğinde 15.000 satırlık veriyle varsayılan ayar early stopping'i açtı ve model 100 yerine 45 ağaçta durdu. Tekrarlanabilir sonuç için `random_state` vermek ya da `early_stopping` değerini açıkça belirtmek gerekir.

**Kısaca:** scikit-learn'ün histogram sınıfları yaprak sayısıyla büyüyen ağaçlar kullanır ve 10.000 satırın üstünde early stopping'i kendiliğinden açar; tekrarlanabilirlik için `random_state` verilmelidir.

## Simülasyon: kutu sayısı ne kadar önemli?

<!-- sim -->

**Grafikler nasıl okunur?** Üstteki grafikte yatay eksen mesafe (km), dikey eksen her siparişin artığıdır (gerçek süre eksi ortalama, dakika). Gri noktalar siparişler, ince mavi dikey çizgiler kutu sınırları, kalın mavi yatay parçalar her kutunun ortalama artığıdır. Kırmızı kısa çizgi (sağ kenarda) mesafesi eksik siparişlerin ortalama artığını gösterir. Gri kesikli dikey çizgi tam aramanın, turuncu dikey çizgi histogram aramasının bulduğu en iyi eşiktir.

Alttaki grafikte yatay eksen denenen eşik, dikey eksen bölme kazancıdır. Gri çizgi tam aramada her eşiğin kazancı, mavi noktalar sadece kutu sınırlarında hesaplanan kazançlardır; turuncu halka histogramın, gri nokta tam aramanın en iyisidir. Kutucuklarda histogram kazancının tam aramaya oranı, iki en iyi eşik, denenen eşik sayıları ve eksik siparişlerin öğrenilen yönü yazar.

Varsayılan ayarlarda (400 sipariş, 8 kutu) histogram 387 yerine sadece 7 eşik deneyip en iyi kazancın %99,4'üne ulaşıyor. Kutu sayısını 4'e indir: oran %89,8'e düşüyor. 255'e çıkar: oran %100 oluyor. Eksik olasılığını artırınca eksik siparişlerin sağa, yani uzak tarafa gönderildiğini gör.

## Sık görülen sorunlar ve nasıl çözülür?

**Çok az kutu.** Kutu sayısı çok düşük tutulursa önemli eşikler kutuların içinde kalır. Python örneğinde `max_bins=4` ile test MSE 3,855, 16 ile 1,283, 64 ile 1,133, 255 ile 1,158 çıktı. *Çözüm:* varsayılan 255 neredeyse her zaman yeterlidir; çok hassas eşiklerin önemli olduğu özelliklerde (örneğin bir sınav notunun 50 baraj puanı) özelliği ayrıca dönüştürmek veya eşiğin kendisini bir özellik olarak eklemek.

**Yüksek kardinaliteli kategoriler.** Yüzlerce kategoriye sahip bir özellikte doğal kategori desteği, az gözlemli kategorilere göre aşırı uyabilir; scikit-learn ayrıca bir özellikte en fazla `max_bins` kadar kategori kabul eder. *Çözüm:* `min_samples_leaf` ve `l2_regularization` ile modeli sınırlamak, seyrek kategorileri "diğer" altında toplamak veya çapraz doğrulama içinde hesaplanan [target encoding](#kodlama) kullanmak.

**İş mantığına aykırı tahminler.** Gürültülü veride model, örneğin fiyat arttıkça talebin bazı aralıklarda arttığını öğrenebilir. *Çözüm:* `monotonic_cst` parametresiyle bir özelliğin etkisini artan veya azalan olmaya zorlamak; `interaction_cst` ile hangi özelliklerin birbiriyle etkileşebileceğini sınırlamak.

**Tekrarlanamayan sonuçlar.** Otomatik early stopping ve alt örnekleme rastgelelik getirir. *Çözüm:* `random_state` vermek ve early stopping kullanılıyorsa doğrulama kümesini bilinçli seçmek.

**Ekstrapolasyon ve aykırı değerler.** Histogram tabanlı boosting de ağaçlardan oluşur; eğitim aralığının dışına çıkamaz ve karesel kayıpta aykırı değerlere duyarlıdır. *Çözüm:* [boosting](#boosting) ve [bagging](#bagging) sayfalarındaki çözümler burada da geçerlidir (hedef dönüşümü, trendi ayırma, `loss="absolute_error"` veya `"quantile"`).

**Kısaca:** histogram boosting'in sorunları genellikle çok az kutu, seyrek kategoriler, iş mantığına aykırı ilişkiler ve rastgelelikten gelir; varsayılan kutu sayısı, düzenlileştirme, monoton kısıtlar ve sabit `random_state` bunları çözer.

## Python ile

Aşağıdaki kod üç şeyi gösteriyor: aynı sayıda ağaçla klasik ve histogram tabanlı gradient boosting'in hızı ve doğruluğu, kutu sayısının etkisi, ve eksik mesafe ile kategorik ilçe bilgisi içeren bir teslimat süresi verisinde doğal desteğin, ilçeyi sayıya çevirmenin ve eksikleri medyanla doldurmanın karşılaştırması.

```python
import time
import numpy as np
import pandas as pd
from sklearn.datasets import make_friedman1
from sklearn.model_selection import train_test_split
from sklearn.ensemble import GradientBoostingRegressor, HistGradientBoostingRegressor
from sklearn.metrics import mean_squared_error

# 1) Hız: tam bölmeli gradient boosting ile histogram tabanlı, aynı ağaçlar
X, y = make_friedman1(n_samples=60000, n_features=10, noise=1.0, random_state=0)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.25, random_state=0)
for name, mdl in [("GradientBoosting", GradientBoostingRegressor(n_estimators=200, max_depth=3, learning_rate=0.1, random_state=0)),
                  ("HistGradientBoosting", HistGradientBoostingRegressor(max_iter=200, max_depth=3, learning_rate=0.1,
                                                                         early_stopping=False, random_state=0))]:
    t = time.perf_counter(); mdl.fit(X_tr, y_tr); sec = time.perf_counter() - t
    print(f"{name:21s} fit {sec:6.1f} s   test MSE {mean_squared_error(y_te, mdl.predict(X_te)):.3f}")

# 2) Kutular ne kadar kaba olabilir?
for b in [4, 16, 64, 255]:
    m = HistGradientBoostingRegressor(max_iter=200, max_depth=3, max_bins=b, early_stopping=False, random_state=0).fit(X_tr, y_tr)
    print(f"max_bins={b:3d}  test MSE {mean_squared_error(y_te, m.predict(X_te)):.3f}")

# 3) Teslimat süreleri: eksik mesafeler ve kategorik ilçe, doğal destekle
rng = np.random.default_rng(3)
n = 20000
district = rng.choice([f"D{k:02d}" for k in range(30)], n)
d_effect = dict(zip([f"D{k:02d}" for k in range(30)], rng.normal(0, 6, 30)))
dist = rng.gamma(2, 2.5, n)
minutes = 12 + 3 * dist + np.array([d_effect[d] for d in district]) + rng.normal(0, 4, n)
dist_obs = dist.copy(); dist_obs[(dist > 8) & (rng.random(n) < 0.6)] = np.nan          # uzak siparişlerde mesafe sık eksik
df = pd.DataFrame({"distance": dist_obs, "district": pd.Categorical(district), "hour": rng.integers(10, 23, n)})
D_tr, D_te, m_tr, m_te = train_test_split(df, minutes, test_size=0.25, random_state=0)
print("share of missing distance:", round(df.distance.isna().mean(), 3))

opts = dict(max_iter=100, max_depth=3, early_stopping=False, random_state=0)
native = HistGradientBoostingRegressor(categorical_features="from_dtype", **opts).fit(D_tr, m_tr)
as_number = HistGradientBoostingRegressor(**opts).fit(D_tr.assign(district=D_tr.district.cat.codes), m_tr)
filled = HistGradientBoostingRegressor(categorical_features="from_dtype", **opts).fit(
    D_tr.assign(distance=D_tr.distance.fillna(D_tr.distance.median())), m_tr)
print("native NaN + native categorical  MSE", round(mean_squared_error(m_te, native.predict(D_te)), 2))
print("district as arbitrary number     MSE", round(mean_squared_error(m_te, as_number.predict(D_te.assign(district=D_te.district.cat.codes))), 2))
print("NaN filled with the median       MSE", round(mean_squared_error(m_te, filled.predict(D_te.assign(distance=D_te.distance.fillna(D_tr.distance.median())))), 2))
auto = HistGradientBoostingRegressor(categorical_features="from_dtype", random_state=0).fit(D_tr, m_tr)
print("default early_stopping='auto' with", len(D_tr), "rows: on =", auto.do_early_stopping_, " trees used:", auto.n_iter_)
```

Bu sayfayı hazırladığım makinede 45.000 satır ve 200 ağaçla klasik `GradientBoostingRegressor` yaklaşık 23 saniyede, `HistGradientBoostingRegressor` 0,2 ile 0,3 saniyede eğitildi; test MSE'leri 1,137 ve 1,158. Yani 75 ile 100 kat arası bir hızlanmaya karşı doğrulukta önemsiz bir fark var (süreler makineye göre değişir, oran benzer kalır). Kutu sayısı 4 iken test MSE 3,855, 16 iken 1,283, 64 iken 1,133, 255 iken 1,158. Teslimat verisinde mesafelerin %10,2'si eksik. Doğal eksik değer ve kategori desteğiyle test MSE 25,67; ilçeyi sıradan bir sayı gibi verince 27,35; eksik mesafeleri medyanla doldurunca 26,31. (Gürültünün varyansı 16 olduğu için hiçbir model bunun altına inemez; eksik mesafeler ise geri getirilemeyen bir bilgi kaybıdır.) Son satır, 15.000 satırlık eğitim verisinde varsayılan ayarın early stopping'i açtığını ve modelin 45 ağaçta durduğunu gösteriyor.

## Kendini sına

<details><summary>1. 1 milyon satır ve 50 özellik var. max_bins = 255 ile bir düğümde en fazla kaç eşik denenir? Klasik yöntemde bu sayı neye bağlıdır?</summary>

Her özellik için en fazla 254 kutu sınırı, toplam yaklaşık $50 \times 254 = 12.700$ eşik. Klasik yöntemde her özelliğin düğümdeki farklı değer sayısı kadar eşik denenir; bu, satır sayısıyla büyür ve milyonlara ulaşabilir.
</details>

<details><summary>2. Bir düğümde 1.000 gözlem var; sol çocuğa 150, sağa 850 gidiyor. Hangi çocuğun histogramı verilerden hesaplanır, diğeri nasıl bulunur?</summary>

Küçük olan sol çocuğun (150 gözlem). Sağ çocuğun histogramı, her kutuda ebeveyn histogramından sol çocuğunkini çıkararak bulunur; 850 gözlemi taramaya gerek kalmaz.
</details>

<details><summary>3. Karesel hatada bir bölmenin solunda 4 gözlem ve G = 20, sağında 6 gözlem ve G = −20 var (λ = 0). Kazanç nedir?</summary>

$\frac12(20^2/4 + (-20)^2/6 - 0^2/10) = \frac12(100 + 66{,}7) \approx 83{,}3$. Bu, SSE'deki 166,7'lik azalmanın yarısıdır.
</details>

<details><summary>4. Bir özellikte eğitim verisinde eksik değer yok ama canlı sistemde eksik değerler geliyor. HistGradientBoosting ne yapar, ve bu neden riskli olabilir?</summary>

Eksik değerleri her bölmede en çok gözlemi alan çocuğa gönderir. Eksikliğin kendisi bir bilgi taşıyorsa (örneğin sadece belirli müşterilerde eksik) bu varsayılan yanlış olabilir. Çözüm, eğitim verisinde de gerçekçi eksiklikleri temsil etmek ve canlıdaki eksik oranını [izlemektir](#izleme).
</details>

<details><summary>5. 30 ilçeyi 1'den 30'a kadar sayılarla kodlayıp sayısal özellik olarak vermek neden kötü bir fikirdir?</summary>

Ağaç "ilçe numarası 14'ten küçük mü?" gibi anlamsız sıralı sorular sormak zorunda kalır; benzer ilçeleri bir araya getirmek için çok sayıda bölme gerekir. Doğal kategori desteği, kategorileri hedefle ilişkilerine göre sıralayıp tek bölmede gruplayabilir.
</details>

<details><summary>6. Aynı kodu iki kez çalıştırdın, test sonuçları biraz farklı çıktı. Olası neden nedir?</summary>

Eğitim verisi 10.000 satırdan büyükse varsayılan `early_stopping="auto"` doğrulama için rastgele bir %10 ayırır; `random_state` verilmezse bu ayrım her çalıştırmada değişir. Çözüm `random_state` vermek veya early stopping'i açıkça ayarlamaktır.
</details>

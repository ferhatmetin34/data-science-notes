## Bu konu neden var?

Bir modeli 1.000 örnekle eğittin ve eğitim hatası %3. Yeni veride de yaklaşık %3 hata yapacağına neden inanalım? Sonlu bir örnekten, hiç görmediğimiz bir dünya hakkında genelleme yapıyoruz. **İstatistiksel öğrenme teorisi** bunun ne zaman güvenilir olduğunu matematikle cevaplar:

- Gözlenen hata ile gerçek hata arasındaki fark (**generalization gap**) ne kadar büyük olabilir?
- Bu fark neye bağlı? Veri miktarına ve modelin **ne kadar esnek** olduğuna.
- Bir hedef doğruluğa ulaşmak için kaç örnek gerekir?

Sonuçların çoğu kaba üst sınırlardır ve pratikte doğrudan sayı olarak kullanılmaz. Ama verdikleri sezgiler her gün işe yarar: neden aynı validation setinde 1.000 model denemek tehlikelidir, neden karmaşık modeller daha çok veri ister, neden test seti bir kez kullanılır.

> **Gerçek hayatta:** Kaggle yarışmalarında katılımcılar herkese açık sıralama tablosuna (public leaderboard) göre yüzlerce deneme yapar. Yarışma bitip sonuçlar gizli test setinde hesaplandığında sıralamanın büyük ölçüde değiştiği ve tabloda zirvede olanların düştüğü sık görülür ("leaderboard shake-up"). Sebep bu sayfanın konusu: aynı veri üzerinde çok sayıda model denemek, o veride şans eseri iyi görünen modeli seçmek demektir.

## Tek bir model için: Hoeffding eşitsizliği

Bir modeli eğitim sürecine hiç katılmamış $n$ test örneğinde değerlendirdik. Gözlenen hata $\hat R$, gerçek hata $R$. Hoeffding eşitsizliği:

$$P\big(|R - \hat R| > \varepsilon\big) \le 2 e^{-2 n \varepsilon^2}$$

**Örnek:** $n = 1.000$, $\varepsilon = 0{,}05$: $2 e^{-2 \cdot 1000 \cdot 0{,}0025} = 2 e^{-5} = $ **0,013**. Yani gözlenen hata ile gerçek hata en az %98,7 olasılıkla 5 puandan daha yakın.

Ters çevirirsek, $\pm\varepsilon$ hassasiyet ve $1 - \delta$ güven için gereken örnek sayısı:

$$n \ge \frac{\ln(2/\delta)}{2\varepsilon^2}$$

$\varepsilon = 0{,}02$, $\delta = 0{,}05$: $n \ge \ln 40 / 0{,}0008 = 3{,}69 / 0{,}0008 \approx$ **4.611** test örneği.

Bu sınır **tek bir, önceden seçilmiş** model için geçerli. Sorun, modeli aynı veriye bakarak seçtiğimizde başlar.

## Çok sayıda model: union bound

$|\mathcal H|$ tane aday modelin **hepsi** için gözlenen ve gerçek hatanın yakın olmasını istiyoruz (çünkü en iyi görüneni seçeceğiz). Her birinin kötü olma olasılıklarını toplarsak:

$$P\big(\exists h \in \mathcal H: |R(h) - \hat R(h)| > \varepsilon\big) \le 2|\mathcal H| e^{-2n\varepsilon^2} \quad\Rightarrow\quad \varepsilon = \sqrt{\frac{\ln|\mathcal H| + \ln(2/\delta)}{2n}}$$

$n = 1.000$, $\delta = 0{,}05$ için garanti edilen hassasiyet:

| Denenen model sayısı $\lvert\mathcal H\rvert$ | 1 | 1.000 | 1.000.000 |
|---|---|---|---|
| $\varepsilon$ | ±4,3 puan | ±7,3 puan | ±9,4 puan |

Aynı validation setinde 1.000 hiperparametre kombinasyonu denediysen, en iyisinin validation skoru gerçek performansını 4,3 değil 7,3 puana kadar abartıyor olabilir. Bu, [çoklu test](#coklu-test) problemiyle aynı şeydir. Pratik sonuç: hiperparametreleri validation setinde seç, son performansı **hiç dokunulmamış** bir test setinde bir kez ölç ([Cross-validation](#capraz-dogrulama)).

İyi haber: model sayısı $\ln|\mathcal H|$ olarak giriyor. 1.000 kat daha fazla model, gereken veriyi 1.000 kat değil, $\ln 1000 \approx 7$ birim artırıyor.

## PAC öğrenme

**Probably Approximately Correct:** bir öğrenme yöntemi, yeterince veri verildiğinde **yüksek olasılıkla** ($1 - \delta$) **yaklaşık doğru** (hatası en fazla $\varepsilon$) bir model buluyorsa PAC öğrenebilir. "Kesin doğru" değil (sonlu veri), "her zaman" değil (şanssız bir örnek gelebilir).

Sonlu bir model ailesinde ve gerçek ilişki ailenin içindeyse (hatasız bir model var) yeterli örnek sayısı:

$$n \ge \frac{1}{\varepsilon}\left(\ln|\mathcal H| + \ln\frac{1}{\delta}\right)$$

**Örnek:** 10 evet/hayır özelliğin "VE" bağlaçları (her özellik ya "1 olmalı", ya "0 olmalı", ya "önemsiz": $3^{10} = 59.049$ kural). $\varepsilon = 0{,}05$, $\delta = 0{,}05$: $n \ge (10{,}99 + 3{,}00)/0{,}05 \approx$ **280** örnek yeter. 59 bin aday kuralın en iyisini 280 örnekle güvenle bulabiliyoruz, çünkü sayı logaritmik giriyor.

## Sonsuz aileler: VC boyutu

Doğrular, polinomlar, sinir ağları: aday sayısı sonsuz, $\ln|\mathcal H|$ işe yaramaz. **VC boyutu** (Vapnik-Chervonenkis) bir ailenin esnekliğini farklı bir yolla ölçer: "Bu aile, kaç noktayı her türlü etiketlemeyle ayırabilir?"

- $m$ nokta $2^m$ farklı biçimde + / − etiketlenebilir. Aile bu etiketlemelerin **hepsini** hatasız ayırabiliyorsa bu noktaları **parçalar** (shatter).
- **VC boyutu**, ailenin parçalayabildiği en büyük nokta kümesinin büyüklüğüdür.

| Model ailesi | VC boyutu | Neden? |
|---|---|---|
| Doğru üzerinde eşik ($x \ge t$ ise +) | 1 | İki noktada "sol +, sağ −" yapılamaz |
| Doğru üzerinde aralık | 2 | Üç noktada "+ − +" yapılamaz |
| Düzlemde doğrular | 3 | 3 noktayı (üçgen) parçalar; 4 noktada XOR yapılamaz |
| $d$ boyutta doğrusal sınıflandırıcı | $d + 1$ | Parametre sayısı kadar |
| Eksenlere paralel dikdörtgenler | 4 | Elmas biçimindeki 4 noktayı parçalar, 5'i parçalayamaz |

**Elle kontrol (düzlemde doğrular, 3 nokta):** üçgen köşesindeki 3 nokta için 8 etiketleme var. Hepsi + ya da hepsi −: doğru bütün noktaların bir tarafında. Biri farklı (6 durum): o noktayı diğer ikisinden ayıran bir doğru çizilir. 8/8: parçalanıyor. 4 nokta karenin köşelerindeyse çaprazlar aynı etiketi aldığında (XOR) tek doğru yetmez ([MLP](#mlp) sayfasındaki XOR problemi).

<!-- sim -->

**VC genelleme sınırı:** $1 - \delta$ olasılıkla, VC boyutu $d$ olan her model için:

$$R(h) \le \hat R(h) + \sqrt{\frac{d\left(\ln\frac{2n}{d} + 1\right) + \ln\frac{4}{\delta}}{n}}$$

10 özellikli doğrusal bir sınıflandırıcı ($d = 11$), $\delta = 0{,}05$:

| $n$ | 1.000 | 10.000 | 100.000 |
|---|---|---|---|
| Ek terim | 0,27 | 0,10 | 0,035 |

Sezgi: gap, $\sqrt{d / n}$ gibi küçülür. Kaba bir pratik kural: örnek sayısı VC boyutunun **en az 10 katı** olsun.

## Teorinin sınırları

- **Sınırlar çok kaba:** gerçek generalization gap genelde sınırın çok altındadır.
- **Derin ağlar bulmacası:** milyonlarca parametreli bir sinir ağının VC boyutu, eğitim örneği sayısından çok büyüktür; ağ rastgele etiketleri bile ezberleyebilir. VC sınırı hiçbir şey söylemez, ama bu ağlar gerçek veride iyi genelleşir. Daha yeni açıklamalar: **margin** tabanlı sınırlar, **Rademacher karmaşıklığı**, **PAC-Bayes**, SGD'nin örtük regularization'ı ve "düz" minimumlar, [double descent](#bias-varyans).
- **No free lunch:** bütün olası problemler üzerinden ortalama alındığında hiçbir öğrenme algoritması diğerinden iyi değildir. Bir algoritmanın başarısı, yaptığı varsayımların (**inductive bias**: pürüzsüzlük, doğrusallık, yerellik) gerçek probleme uymasından gelir. Bu yüzden "her zaman en iyi model" yoktur.

## Pratikte ne kalır?

1. **Test seti kutsaldır:** tek, önceden seçilmiş bir model için test skoru güvenilir bir tahmindir. Test setine bakarak karar verdiğin anda bu garanti kaybolur.
2. **Çok deneme, çok iyimserlik:** ne kadar çok modeli aynı veride karşılaştırırsan, en iyisinin skoru o kadar abartılıdır.
3. **Esneklik veri ister:** daha esnek model ailesi (daha yüksek VC boyutu) aynı güvenilirlik için daha çok veri gerektirir; regularization etkili esnekliği azaltır ([Regularization](#regularization)).
4. **Hassasiyet veri ister:** test hatasını ±1 puan hassasiyetle bilmek için binlerce örnek gerekir. Küçük test setinde iki model arasındaki 0,5 puanlık fark gürültü olabilir.

## Python

```python
import numpy as np

# Hoeffding: tek model için gereken test örneği
eps, delta = 0.02, 0.05
np.ceil(np.log(2 / delta) / (2 * eps ** 2))           # 4612

# Çok model: n = 1000'de garanti edilen hassasiyet
n = 1000
for H in [1, 1_000, 1_000_000]:
    print(H, np.sqrt((np.log(H) + np.log(2 / delta)) / (2 * n)).round(3))   # 0.043, 0.073, 0.094

# VC sınırının ek terimi
def vc_term(d, n, delta=0.05):
    return np.sqrt((d * (np.log(2 * n / d) + 1) + np.log(4 / delta)) / n)
[round(vc_term(11, n), 3) for n in [1_000, 10_000, 100_000]]      # 0.269, 0.099, 0.035

# Validation'da en iyi görünen modelin iyimserliği: 200 model, hepsi gerçekte %50 doğru
rng = np.random.default_rng(0)
val_acc = rng.binomial(1000, 0.5, size=200) / 1000
val_acc.max()          # ≈ 0.55: şans eseri 5 puan "iyi"
```

## Sık yapılan hatalar

- **Hiperparametre seçimi ve raporlamayı aynı veride yapmak:** raporlanan skor iyimser.
- **Küçük test setinde küçük farklara güvenmek:** 500 örnekte %85 ile %86 arasındaki fark büyük ihtimalle gürültü.
- **"Teori der ki milyon parametreli ağ genelleşmez" demek:** klasik sınırlar kaba; modern ağların davranışı başka açıklamalar gerektirir.
- **Esnek modeli az veriyle eğitip validation'a bakmadan güvenmek:** VC sezgisi tam bunu söyler.

## Kendini test et

<details><summary><b>1. 400 örneklik bir test setinde hata %10. Hoeffding ile, gerçek hatanın %5 ile %15 arasında olma olasılığı en az kaçtır?</b></summary>

$\varepsilon = 0{,}05$, $n = 400$: $2 e^{-2 \cdot 400 \cdot 0{,}0025} = 2 e^{-2} = 0{,}27$. Olasılık en az **%73**. (Gerçekte binom dağılımıyla hesaplanan güven aralığı çok daha dardır; Hoeffding kaba bir sınırdır.)
</details>

<details><summary><b>2. Düzlemde doğruların VC boyutu 3. Bu, her 3 noktalık kümenin parçalanabileceği anlamına mı gelir?</b></summary>

**Hayır.** Bir doğru üzerindeki 3 nokta parçalanamaz ("+ − +" yapılamaz). VC boyutu 3, parçalanabilen **en az bir** 3 noktalık küme olduğunu ve **hiçbir** 4 noktalık kümenin parçalanamadığını söyler.
</details>

<details><summary><b>3. Aynı validation setinde 10 model yerine 10.000 model denemeye karar verdin (n = 2.000, δ = 0,05). Garanti edilen hassasiyet nasıl değişir?</b></summary>

$\varepsilon = \sqrt{(\ln|\mathcal H| + \ln 40)/4000}$. 10 model: $\sqrt{(2{,}30 + 3{,}69)/4000} = $ **0,039**. 10.000 model: $\sqrt{(9{,}21 + 3{,}69)/4000} = $ **0,057**. Bin kat daha çok model, hassasiyeti sadece yaklaşık 1,5 kat kötüleştiriyor; ama en iyisinin skorunu daha çok abartma riski artıyor.
</details>

<details><summary><b>4. 50 özellikli doğrusal bir sınıflandırıcı için kaba kurala göre en az kaç örnek gerekir?</b></summary>

VC boyutu $d + 1 = 51$. Kaba kural: en az **yaklaşık 510** örnek. Daha esnek modeller (etkileşimler, polinomlar, ağaçlar) daha fazlasını ister.
</details>

<details><summary><b>5. No free lunch teoremi "algoritma seçmek boşuna" demek mi?</b></summary>

**Hayır.** Bütün olası problemler üzerinden ortalama alındığında hiçbir algoritma üstün değildir; ama gerçek dünya problemleri rastgele değildir: pürüzsüzlük, yerellik, hiyerarşi gibi yapıları vardır. Bu yapılara uyan varsayımları yapan algoritma o problem ailesinde daha iyi çalışır. Teorem, algoritma seçiminin **probleme göre** yapılması gerektiğini söyler.
</details>

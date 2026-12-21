## Bu konu neden var?

Bir tahmin modelinin ne kadar iyi olduğunu, onu gerçekte kullanacağımız koşullarda sınayarak öğreniriz: bugün elimizdeki veriyle geleceği tahmin etmek. Sıradan makine öğrenmesinde kullanılan rastgele k-katlı çapraz doğrulama bu koşulu bozar. Gözlemler karıştırılınca model, bazı katlarda tahmin edeceği dönemden **sonraki** verilerle eğitilir; zaman serisinde komşu gözlemler birbirine çok benzediği için test hatası gerçekte olacağından çok küçük çıkar.

**Geriye dönük test** (backtesting), bu sorunu modeli geçmişte birçok tarihte "durdurup" o tarihe kadarki veriyle eğiterek ve sonraki dönemi tahmin ettirerek çözer. Bu sayfa doğru değerlendirme şemalarını, **sızıntının** (leakage) yaygın biçimlerini, tahmin hatası ölçütlerinin her birinin neyi ödüllendirdiğini ve iki modelin farkının anlamlı olup olmadığının nasıl sınandığını anlatıyor. Önceki sayfalarda ([Prophet](#prophet), [Kalman](#kalman), [gizli Markov modelleri](#hmm)) değerlendirmenin bu ilkelere uyması gerektiğini birkaç kez not etmiştik.

**Kısaca:** Zaman serisi modeli, geçmişte durup geleceği tahmin ederek değerlendirilir; rastgele karıştırma ve geleceği içeren özellikler başarıyı olduğundan iyi gösterir.

## Değerlendirme şemaları

**Tek bölme (holdout).** Serinin son kısmı test olarak ayrılır, model öncesiyle eğitilir. Basittir ama sonuç tek bir dönemin özelliklerine bağlıdır; test dönemi olağandışıysa yanıltır.

**İleriye yürüyen değerlendirme (walk-forward, rolling origin).** Tahmin başlangıç noktası (origin) adım adım ileri kaydırılır. Her başlangıç noktası $\tau$ için model $y_1, \dots, y_\tau$ ile eğitilir ve $y_{\tau+1}, \dots, y_{\tau+h}$ tahmin edilir. Bütün başlangıç noktalarının hataları birleştirilir:

$$\text{MAE}(h) = \frac{1}{|\mathcal T|}\sum_{\tau \in \mathcal T}\bigl|\,y_{\tau+h} - \hat y_{\tau+h|\tau}\,\bigr|$$

**Terimler:**
- $\tau$: tahmin başlangıç noktası; modelin "bugün" olarak gördüğü son an.
- $\mathcal T$: değerlendirmede kullanılan başlangıç noktalarının kümesi.
- $\hat y_{\tau+h|\tau}$: $\tau$ anına kadarki bilgiyle yapılan $h$ adım ilerisi tahmini.
- $h$: tahmin ufku; hata genellikle ufukla büyüdüğü için her ufuk ayrı raporlanır.

İki türü vardır. **Genişleyen pencerede** eğitim her zaman serinin başından başlar ve büyür; veri az olduğunda ya da süreç kararlı olduğunda uygundur. **Kayan pencerede** eğitim sabit uzunluktadır ve başlangıcı da ileri kayar; süreç zamanla değişiyorsa eski verinin etkisini sınırlar. scikit-learn'ün `TimeSeriesSplit` sınıfı genişleyen pencereyi, `max_train_size` verilince kayan pencereyi uygular.

**Boşluk (gap, embargo).** Eğitimin sonu ile testin başı arasına birkaç dönemlik bir aralık bırakmaktır. İki durumda gerekir: veri gecikmeli geliyorsa (bu ayın verisi ancak gelecek ayın ortasında kesinleşiyorsa) ve özellikler ya da hedef birkaç dönemi kapsıyorsa (örneğin 7 günlük toplam satışı tahmin ederken ardışık hedefler örtüşür). Boşluk, gerçek kullanımdaki bilgi gecikmesini taklit eder.

**Kısaca:** İleriye yürüyen değerlendirme, modeli geçmişte birçok noktada durdurup sonraki $h$ dönemi tahmin ettirir; genişleyen ya da kayan pencere kullanılabilir ve gerektiğinde eğitim ile test arasına boşluk konur.

## Sızıntı nereden gelir?

**Sızıntı**, modelin eğitimde ya da değerlendirmede, gerçek kullanım anında sahip olamayacağı bir bilgiyi kullanmasıdır. Zaman serisinde en sık görülen biçimleri şunlardır:

- **Rastgele karıştırma.** k-katlı çapraz doğrulama, test gözlemlerinin hem öncesini hem sonrasını eğitime koyar. Model, test gününün bir gün öncesini ve bir gün sonrasını bilerek tahmin yapar.
- **Geleceği içeren özellikler.** Ortalanmış hareketli ortalama ($t-3$ ile $t+3$ arası), bütün seri üzerinden hesaplanmış ölçekleme ya da hedef kodlama (target encoding), sonradan düzeltilmiş veriler.
- **Tahmin edilmesi gereken açıklayıcı değişkenler.** Gerçekleşmiş hava sıcaklığı ya da gerçekleşmiş döviz kuru, gelecek için bilinmez; testte gerçek değerleriyle kullanılırsa model fazla iyi görünür.
- **Düzleştirilmiş tahminler.** [Kalman](#kalman) düzleştiricisi ve [gizli Markov modellerindeki](#hmm) düzleştirilmiş olasılıklar sonraki gözlemleri kullanır; geriye dönük testte yalnızca süzülmüş değerler kullanılmalıdır.
- **Hiperparametre seçimi.** Model, test dönemi üzerinde ayarlanıp aynı dönemde raporlanırsa test artık bağımsız değildir.

Sızıntının sinsi tarafı, değerlendirme şemasının bazı türlerini yakalayamamasıdır. Rastgele karıştırmayı zamana saygılı bölme düzeltir; ama özelliğin kendisi geleceği içeriyorsa, zamana saygılı değerlendirme de aynı yanılgıyı tekrarlar. Python deneyinde ortalanmış hareketli ortalamayı özellik olarak ekleyince doğrusal modelin hatası her şemada düşüyor (zamana saygılı CV'de 1,009'dan 0,687'ye, testte 1,069'dan 0,721'e); oysa gerçek kullanımda bu özellik hesaplanamaz, çünkü önümüzdeki üç günü gerektirir.

**Kısaca:** Sızıntı, gerçek kullanımda bulunmayacak bilginin modele girmesidir; karıştırmadan, geleceği içeren özelliklerden, gerçekleşmiş açıklayıcılardan ve düzleştirmeden gelebilir. Doğru bölme yalnızca ilkini önler.

## Hata ölçütleri

Bir tahmin hatası $e_t = y_t - \hat y_t$ olsun. Ölçütler bu hataları farklı biçimlerde özetler ve her biri farklı bir tahmini "en iyi" sayar.

$$\text{MAE} = \frac1n\sum|e_t|, \qquad \text{RMSE} = \sqrt{\frac1n\sum e_t^2}$$

**Terimler:**
- MAE (ortalama mutlak hata): hataların ortalama büyüklüğü; serinin biriminde yorumlanır.
- RMSE (kök ortalama kare hata): büyük hatalara daha fazla ağırlık verir; RMSE ≥ MAE her zaman geçerlidir ve ikisi arasındaki fark, hataların ne kadar düzensiz olduğunu gösterir.

Önemli bir teorik sonuç: MAE'yi en küçükleyen sabit tahmin dağılımın **ortancası**, RMSE'yi en küçükleyen ise **ortalamasıdır**. Talep gibi sağa çarpık serilerde bu ikisi belirgin biçimde farklıdır; hangi ölçütü seçtiğimiz, hangi tahmini ürettiğimizi belirler. Stok planlamada tahminin ortalamayı mı ortancayı mı hedeflemesi gerektiği ölçüt seçiminden önce kararlaştırılmalıdır.

$$\text{MAPE} = \frac{100}{n}\sum\left|\frac{e_t}{y_t}\right|, \qquad \text{sMAPE} = \frac{100}{n}\sum\frac{2\,|e_t|}{|y_t| + |\hat y_t|}$$

**Terimler:**
- MAPE (ortalama mutlak yüzde hata): birimden bağımsızdır, bu yüzden farklı ölçekteki seriler karşılaştırılabilir.
- sMAPE (simetrik MAPE): paydada gerçek ve tahmin değerlerinin ortalamasını kullanır; 0 ile 200 arasında değer alır.

MAPE'nin iki ciddi sorunu vardır. Birincisi, $y_t$ sıfıra yakınsa sonsuza gider; sıfır satışlı günleri olan bir seride kullanılamaz. İkincisi, düşük tahminleri kayırır: tahmin 0 olsa hata en fazla %100'dür, ama yukarı yönde sınır yoktur. Bu yüzden MAPE'yi en küçükleyen tahmin, ortancanın da altındadır. Python deneyindeki çarpık talep verisinde ortanca 20,2, ortalama 24,2 iken MAPE'yi en küçükleyen sabit tahmin 14,1'dir. sMAPE bu deneyde ortancaya çok yakın bir tahmini ödüllendiriyor, ama o da asimetriktir ve sıfıra yakın değerlerde kararsızdır.

$$\text{MASE} = \frac{\text{MAE}}{\dfrac{1}{T - m}\displaystyle\sum_{t=m+1}^{T}|y_t - y_{t-m}|}$$

**Terimler:**
- Pay: değerlendirilen modelin tahmin hatası (MAE).
- Payda: **eğitim** verisinde mevsimsel naif yöntemin ($\hat y_t = y_{t-m}$) bir adımlık ortalama mutlak hatası; $m$ mevsim uzunluğudur (mevsim yoksa $m = 1$, yani naif yöntem).
- MASE < 1: model, eğitim verisindeki naif ölçüt kadar ya da ondan iyi; MASE > 1: daha kötü.

Hyndman ve Koehler'in (2006) önerdiği MASE, birimden bağımsızdır, sıfır değerlerde tanımlıdır ve yorumu sezgiseldir: "naif yöntemin hatasının kaçta kaçı". Bu yüzden farklı serileri karşılaştırırken en güvenilir ölçüt olarak önerilir.

**Çözümlü örnek.** Bir pastanenin dört haftalık satışı 120, 135, 128, 150; tahminler 110, 140, 130, 135. Hatalar 10, $-5$, $-2$, 15'tir.

- MAE $= (10 + 5 + 2 + 15)/4 = 8{,}0$.
- RMSE $= \sqrt{(100 + 25 + 4 + 225)/4} = \sqrt{88{,}5} = 9{,}41$.
- MAPE $= (10/120 + 5/135 + 2/128 + 15/150)/4 \times 100 = \%5{,}90$.
- Eğitim verisi 100, 112, 105, 118, 121 ise naif yöntemin bir adımlık hataları 12, 7, 13, 3 ve ortalaması 8,75'tir; MASE $= 8{,}0/8{,}75 = 0{,}914$. Model, eğitimdeki naif yöntemden biraz daha iyidir.

**Kısaca:** MAE ortancayı, RMSE ortalamayı hedefler; MAPE sıfırda tanımsızdır ve düşük tahminleri kayırır; MASE hatayı eğitimdeki naif yöntemin hatasına böler ve seriler arası karşılaştırma için en güvenilir ölçüttür.

## İki model arasındaki fark anlamlı mı?

İki modelin test hataları farklı çıktığında, farkın rastlantı olup olmadığını sormak gerekir. **Diebold-Mariano testi** bunu sınar. İki modelin kayıp farkı $d_t = L(e_{1t}) - L(e_{2t})$ olsun (örneğin kare hata farkı). Sıfır hipotezi, beklenen farkın sıfır olmasıdır:

$$\text{DM} = \frac{\bar d}{\sqrt{\hat V(\bar d)}}$$

**Terimler:**
- $\bar d$: kayıp farklarının ortalaması.
- $\hat V(\bar d)$: ortalamanın varyans tahmini. $h > 1$ adımlık tahminlerde hatalar $h - 1$ gecikmeye kadar otokorelasyonlu olduğundan, bu varyans otokovaryansları da içerecek biçimde (Newey-West türü) hesaplanır; bir adımlık tahminde sıradan örnek varyansı yeterlidir.
- Sıfır hipotezi altında DM yaklaşık standart normal dağılıma uyar; küçük örnekler için Harvey, Leybourne ve Newbold'un t dağılımlı düzeltmesi önerilir.

Bu test önemlidir, çünkü geriye dönük testlerde fark çoğu zaman küçüktür ve test dönemi kısadır. "Model A'nın RMSE'si model B'ninkinden %4 düşük" sonucu, birkaç olağandışı dönemin eseri olabilir.

**Kısaca:** İki modelin hata farkı, kayıp farklarının ortalamasını kendi standart hatasına bölen Diebold-Mariano testiyle sınanır; çok adımlı tahminde hataların otokorelasyonu hesaba katılmalıdır.

## Sınırlamalar ve nasıl çözülür?

- **Az sayıda başlangıç noktası.** Seri kısaysa yalnızca birkaç kat oluşturulabilir ve sonuçlar oynaktır. *Nasıl çözülür:* Başlangıç noktalarını birer dönem kaydırmak (her dönemi başlangıç saymak), ufuk başına sonuç raporlamak, birden fazla benzer seriyi birlikte değerlendirmek.
- **Yeniden eğitim maliyeti.** Her başlangıç noktasında modeli yeniden eğitmek pahalıdır. *Nasıl çözülür:* Parametreleri belirli aralıklarla yeniden tahmin edip arada yalnızca durumu güncellemek (durum uzayı modellerinde filtreyi yeni veriyle çalıştırmak); bu, gerçek kullanımdaki yeniden eğitim sıklığına uyacak biçimde seçilmelidir.
- **Geçmiş, geleceği temsil etmeyebilir.** Yapısal kırılma sonrası dönemde geçmiş katlar yanıltıcıdır. *Nasıl çözülür:* Kayan pencere kullanmak, sonuçları döneme göre ayrıştırmak, son katlara daha fazla ağırlık vermek.
- **Nokta tahmini yeterli değil.** Karar belirsizliğe bağlıysa (stok, risk) yalnızca nokta hatası yanıltıcıdır. *Nasıl çözülür:* Tahmin aralıklarının kapsamasını ve genişliğini, nicel kaybı (pinball) ya da sürekli sıralı olasılık skorunu (CRPS) raporlamak.

## Kaynaklar nerede ayrışıyor?

| Konu | Hyndman ve Athanasopoulos (FPP) | scikit-learn belgeleri | Bergmeir, Hyndman ve Koo (2018) | Finans literatürü (López de Prado) |
|---|---|---|---|---|
| Çapraz doğrulama | İleriye yürüyen değerlendirmeyi (tsCV) önerir | `TimeSeriesSplit`; genişleyen pencere, boşluk ve en büyük eğitim uzunluğu | Saf otoregresif modellerde, kalıntılar otokorelasyonsuzsa standart k-katlı CV'nin de geçerli olduğunu gösterir | Örtüşen etiketler için "arındırma" (purging) ve "ambargo" önerir |
| Hata ölçütü | MASE'yi önerir, MAPE'nin sorunlarını vurgular | Genel regresyon ölçütleri | Ölçütten bağımsız | Getiri ve risk ayarlı ölçütler |
| Model karşılaştırma | Diebold-Mariano | Yok | Yok | Çoklu test ve aşırı uyumlu geriye dönük test olasılığı |

Bergmeir ve arkadaşlarının sonucu, bu sayfadaki uyarıyla çelişiyor gibi görünür ama koşulu dar tutar: model yalnızca gecikmeli değerleri kullanıyor ve kalıntılar beyaz gürültüyse, karıştırılmış katlar da tutarlı hata tahmini verir. Python deneyimizdeki doğrusal model bu durumdadır (rastgele CV 0,983, zamana saygılı CV 1,009); rastgele orman ise değildir, çünkü test dönemi eğitimde görülmemiş değerlere ulaşır.

## Simülasyon: değerlendirme şemaları

<!-- sim -->

Denemeye değer birkaç şey:

- Varsayılan ayarlarda (genişleyen pencere, 5 kat, $h = 12$) naif yöntemin MASE'si 1,40, mevsimsel naifinki 0,96, trendli mevsimsel naifinki 0,62'dir.
- Şemayı "rastgele k-katlı" yap: naif yöntemin MAE'si 10,96'dan 6,72'ye düşer ve naif yöntem mevsimsel naiften iyi görünür (6,72'ye karşı 9,77). Doğru şemada sıralama terstir.
- Ufku 24 aya çıkar: mevsimsel naifin MASE'si 1,35'e yükselir, trendli sürüm 0,65'te kalır. Ufuk değişince yöntemlerin sıralaması değişebilir.

## Python ile

Dört deney yaptık: pastane örneğindeki ölçütlerin doğrulanması; rastgele yürüyen bir seride rastgele k-katlı çapraz doğrulama, zamana saygılı çapraz doğrulama ve gerçek gelecek testinin karşılaştırılması (geleceği içeren bir özellikle birlikte); çarpık bir talep dağılımında her ölçütü en küçükleyen sabit tahminin bulunması; son olarak CO₂ serisinde son 48 ayda ileriye yürüyen bir adımlık tahminlerin MASE ve Diebold-Mariano testiyle karşılaştırılması.

```python
import warnings
import numpy as np, pandas as pd
import statsmodels.api as sm
from statsmodels.tsa.statespace.sarimax import SARIMAX
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import KFold, TimeSeriesSplit, cross_val_score
from scipy import stats
warnings.filterwarnings("ignore")
pd.set_option("display.width", 120)

# 1) Elle çözülen örnek: bir pastanenin 4 haftalık satışı ve tahminleri
y = np.array([120, 135, 128, 150]); f = np.array([110, 140, 130, 135]); e = y - f
egitim = np.array([100, 112, 105, 118, 121]); olcek = np.abs(np.diff(egitim)).mean()   # naif tahminin eğitimdeki MAE'si
print("1) MAE", np.abs(e).mean(), " RMSE", round(np.sqrt((e ** 2).mean()), 3), " MAPE %", round(100 * np.mean(np.abs(e) / y), 3),
      " sMAPE %", round(100 * np.mean(2 * np.abs(e) / (np.abs(y) + np.abs(f))), 3), " ölçek", olcek, " MASE", round(np.abs(e).mean() / olcek, 3))

# 2) Sızıntı: rastgele yürüyüş, 5 gecikme özelliği; rastgele k-katlı, zamana saygılı CV ve gerçek gelecek
rng = np.random.default_rng(12); n = 1200
df = pd.DataFrame({"y": 100 + np.cumsum(rng.normal(0, 1, n))})
for k in range(1, 6): df[f"g{k}"] = df.y.shift(k)
df["merkezi_ort"] = df.y.rolling(7, center=True).mean()     # sızdıran özellik: t+3'e kadar geleceği içerir
df = df.dropna().reset_index(drop=True); G = [f"g{k}" for k in range(1, 6)]; Y = df.y.values; cut = 900
rmse = lambda a, b: round(float(np.sqrt(np.mean((a - b) ** 2))), 3)
cv = lambda mdl, X, s: round(-cross_val_score(mdl, X[:cut], Y[:cut], cv=s, scoring="neg_root_mean_squared_error").mean(), 3)
rf = lambda: RandomForestRegressor(200, min_samples_leaf=3, random_state=0, n_jobs=-1)
satir = []
for ad, mdl, cols in [("rastgele orman, gecikmeler", rf(), G), ("doğrusal regresyon, gecikmeler", LinearRegression(), G),
                      ("doğrusal regresyon, gecikmeler + merkezi ortalama", LinearRegression(), G + ["merkezi_ort"])]:
    X = df[cols].values; m = mdl.fit(X[:cut], Y[:cut])
    satir.append([ad, cv(mdl, X, KFold(5, shuffle=True, random_state=0)), cv(mdl, X, TimeSeriesSplit(5)), rmse(m.predict(X[cut:]), Y[cut:])])
print("\n2) RMSE: rastgele 5 katlı CV, zamana saygılı 5 katlı CV ve son 295 günde gerçek test (naif tahmin:", rmse(df.g1.values[cut:], Y[cut:]), ")")
print(pd.DataFrame(satir, columns=["model", "rastgele CV", "zamana saygılı CV", "gerçek gelecek"]).to_string(index=False))
print("   eğitim aralığı:", round(Y[:cut].min(), 1), "-", round(Y[:cut].max(), 1), "  test aralığı:", round(Y[cut:].min(), 1), "-", round(Y[cut:].max(), 1))

# 3) Hangi metrik hangi tahmini ödüllendirir? Sağa çarpık talep (lognormal), en iyi sabit tahmin
d = rng.lognormal(3, 0.6, 20000); izgara = np.linspace(5, 60, 1101)
olcutler = {"MAE": lambda c: np.abs(d - c).mean(), "RMSE": lambda c: np.sqrt(((d - c) ** 2).mean()),
            "MAPE": lambda c: np.mean(np.abs(d - c) / d), "sMAPE": lambda c: np.mean(2 * np.abs(d - c) / (d + c))}
print("\n3) Ortanca", round(np.median(d), 2), " ortalama", round(d.mean(), 2), "  her metriği en küçükleyen sabit tahmin:",
      {k: round(float(izgara[np.argmin([fn(c) for c in izgara])]), 2) for k, fn in olcutler.items()})

# 4) CO2: son 48 ayda ileriye yürüyen bir adımlık tahmin (parametreler yalnızca eğitimden), MASE ve Diebold-Mariano
co2 = sm.datasets.co2.load_pandas().data["co2"].resample("MS").mean().interpolate()["1975":"2001"]
tr, te = co2[:-48], co2[-48:]
olc = np.abs(tr.values[12:] - tr.values[:-12]).mean()                     # eğitimde mevsimsel naifin MAE'si
hata = {}
for ad, kw in [("SARIMA(0,1,1)(0,1,1)12", dict(order=(0, 1, 1), seasonal_order=(0, 1, 1, 12))),
               ("SARIMA(1,1,0)(0,1,1)12", dict(order=(1, 1, 0), seasonal_order=(0, 1, 1, 12)))]:
    r = SARIMAX(tr, **kw).fit(disp=False).apply(co2)                     # aynı parametrelerle bütün seriye filtre
    hata[ad] = te.values - r.predict(start=len(tr), end=len(co2) - 1).values
hata["mevsimsel naif"] = te.values - co2.values[len(tr) - 12:len(co2) - 12]
print("\n4) CO2 bir adımlık tahminler, son 48 ay (MASE ölçeği: eğitimde mevsimsel naifin MAE'si =", round(olc, 3), ")")
print(pd.DataFrame({ad: [round(np.abs(h).mean(), 3), round(np.sqrt((h ** 2).mean()), 3), round(np.abs(h).mean() / olc, 3)] for ad, h in hata.items()},
                   index=["MAE", "RMSE", "MASE"]).T.to_string())
def dm(e1, e2):                               # Diebold-Mariano, h = 1, kare hata kaybı
    dd = e1 ** 2 - e2 ** 2; t = dd.mean() / np.sqrt(dd.var(ddof=1) / len(dd)); return round(float(t), 3), round(float(2 * stats.t.sf(abs(t), len(dd) - 1)), 4)
a, b, c = hata.values()
print("   DM (havayolu modeli ile AR'li model): t, p =", dm(a, b), "   DM (havayolu ile mevsimsel naif): t, p =", dm(a, c))
```

Çıktı:

```
1) MAE 8.0  RMSE 9.407  MAPE % 5.9  sMAPE % 6.102  ölçek 8.75  MASE 0.914

2) RMSE: rastgele 5 katlı CV, zamana saygılı 5 katlı CV ve son 295 günde gerçek test (naif tahmin: 1.059 )
                                            model  rastgele CV  zamana saygılı CV  gerçek gelecek
                       rastgele orman, gecikmeler        1.047              1.838           4.672
                   doğrusal regresyon, gecikmeler        0.983              1.009           1.069
doğrusal regresyon, gecikmeler + merkezi ortalama        0.675              0.687           0.721
   eğitim aralığı: 95.8 - 125.3   test aralığı: 109.0 - 137.0

3) Ortanca 20.23  ortalama 24.22   her metriği en küçükleyen sabit tahmin: {'MAE': 20.25, 'RMSE': 24.2, 'MAPE': 14.1, 'sMAPE': 20.25}

4) CO2 bir adımlık tahminler, son 48 ay (MASE ölçeği: eğitimde mevsimsel naifin MAE'si = 1.483 )
                          MAE   RMSE   MASE
SARIMA(0,1,1)(0,1,1)12  0.210  0.269  0.142
SARIMA(1,1,0)(0,1,1)12  0.201  0.263  0.136
mevsimsel naif          1.788  1.977  1.206
   DM (havayolu modeli ile AR'li model): t, p = (0.835, 0.4079)    DM (havayolu ile mevsimsel naif): t, p = (-7.437, 0.0)
```

Sonuçlardan çıkanlar:

- **Elle yapılan hesaplar doğrulanıyor.** MAE 8,0, RMSE 9,407, MAPE %5,9, MASE 0,914.
- **Rastgele CV rastgele ormanı olduğundan dört kat iyi gösteriyor.** Rastgele 5 katlı CV'de RMSE 1,047, yani naif tahmin (1,059) kadar iyi; zamana saygılı CV 1,838 ile uyarıyor; gerçek gelecekte hata 4,672. Nedeni, test döneminin değerlerinin (109-137) eğitimde görülmemiş bir aralığa (95,8-125,3) çıkması ve ağaç modellerinin eğitim aralığının dışına tahmin yapamaması. Rastgele karıştırmada her test gününün komşuları eğitimde olduğu için bu sorun görünmez.
- **Doğrusal modelde şemalar uyumlu, ama özellik sızıntısını hiçbiri yakalamıyor.** Yalnızca gecikmeler kullanan doğrusal modelde üç sonuç birbirine yakın (0,983, 1,009, 1,069); Bergmeir ve arkadaşlarının koşulu burada sağlanıyor. Ortalanmış hareketli ortalama eklenince hata her üç sütunda da düşüyor (0,675, 0,687, 0,721), çünkü özellik geleceği içeriyor ve test verisinde de aynı biçimde hesaplanıyor.
- **Ölçüt, hangi tahmini ürettiğimizi belirliyor.** Çarpık talepte MAE ortancayı (20,25), RMSE ortalamayı (24,2) ödüllendiriyor; MAPE ise ikisinin de çok altında bir tahmini (14,1).
- **CO₂'de havayolu modeli ile AR'li model ayırt edilemiyor.** İki SARIMA modelinin MASE değerleri 0,142 ve 0,136; Diebold-Mariano testi farkın anlamlı olmadığını söylüyor ($p = 0{,}41$). Mevsimsel naif ise belirgin biçimde kötü (MASE 1,206, $p < 0{,}0001$). Bu seride mevsimsel naifin MASE'sinin 1'in üstünde olması, test döneminde trendin eğitimdekinden hızlı olmasından geliyor: yıllık artış eğitimde ortalama 1,48 ppm, testte 1,79 ppm.

## Sık görülen sorunlar ve nasıl çözülür?

**Çapraz doğrulama sonucu canlı performanstan çok iyi.** Büyük olasılıkla bir sızıntı var. *Nasıl çözülür:* Bölmeyi zamana saygılı yapmak; her özelliğin, tahmin anında gerçekten bilinip bilinmeyeceğini tek tek sormak; ölçekleme ve kodlama gibi dönüşümleri yalnızca eğitim katında öğrenip test katına uygulamak (scikit-learn `Pipeline` bunu otomatik yapar).

**Model bir test döneminde çok iyi, diğerinde çok kötü.** Tek bir bölme yanıltıcıdır. *Nasıl çözülür:* Birçok başlangıç noktasıyla ileriye yürüyen değerlendirme yapmak ve hataların dağılımını raporlamak.

**MAPE sonsuz ya da çok büyük çıkıyor.** Seride sıfır ya da sıfıra yakın değerler vardır. *Nasıl çözülür:* MASE ya da ağırlıklı MAPE (toplam mutlak hatanın toplam gerçek değere oranı, WAPE) kullanmak.

**Model sistematik olarak düşük tahmin yapıyor.** Model MAPE ile ayarlanmış olabilir; MAPE düşük tahminleri ödüllendirir. *Nasıl çözülür:* İş ihtiyacına uygun ölçütü seçmek: ortalama için RMSE, ortanca için MAE, belirli bir nicelik için nicel kayıp.

**Çok adımlı tahminde model karşılaştırması güvenilmez.** Ardışık başlangıç noktalarının $h$ adımlık hataları örtüşür ve otokorelasyonludur. *Nasıl çözülür:* Diebold-Mariano testinde varyansı otokovaryanslarla hesaplamak ya da başlangıç noktalarını $h$ dönem arayla seçmek.

**Hiperparametreler test dönemine göre seçilmiş.** *Nasıl çözülür:* İç içe değerlendirme: ayarlamayı eğitim katının içinde ayrı bir ileriye yürüyen bölmeyle yapmak, test katını yalnızca son raporlama için kullanmak.

## Kendini sına

<details><summary>1. Rastgele k-katlı çapraz doğrulama zaman serisinde neden genellikle iyimser sonuç verir?</summary>

Karıştırma, her test gözleminin hem öncesini hem sonrasını eğitime koyar. Zaman serisinde komşu gözlemler birbirine çok benzediği için model, test gününü onun bir gün öncesi ve sonrasından neredeyse kopyalayarak tahmin eder. Gerçek kullanımda gelecek bilinmediği için bu bilgi yoktur. Deneyimizde rastgele orman için rastgele CV hatası 1,05, gerçek gelecekteki hata 4,67 çıktı.
</details>

<details><summary>2. Bir modelin MASE değeri 0,8. Bu ne anlama gelir?</summary>

Modelin ortalama mutlak hatası, eğitim verisinde (mevsimsel) naif yöntemin bir adımlık ortalama mutlak hatasının %80'i kadardır. Yani model, "son gözlemi (ya da geçen yılın aynı dönemini) tekrarla" ölçütünden %20 daha küçük hata yapmaktadır.
</details>

<details><summary>3. Talep çok çarpıksa ve model MAPE ile ayarlanırsa ne olur?</summary>

MAPE düşük tahminlerde en fazla %100 hata verir ama yüksek tahminlerde sınırsızdır; bu yüzden MAPE'yi en küçükleyen tahmin ortancanın da altındadır. Deneyimizde ortanca 20,2 iken MAPE'yi en küçükleyen tahmin 14,1 oldu. Böyle bir model sistematik olarak düşük tahmin yapar ve stok yetersizliğine yol açar.
</details>

<details><summary>4. Zamana saygılı bölme, ortalanmış hareketli ortalama özelliğinin yarattığı sızıntıyı neden yakalamaz?</summary>

Çünkü sızıntı bölmeden değil, özelliğin tanımından gelir: $t$ günündeki özellik $t+1$, $t+2$ ve $t+3$ günlerinin değerlerini içerir. Bu özellik test katında da aynı biçimde hesaplanabildiği için model test katında da geleceği "görür". Yalnızca özelliğin tahmin anında hesaplanabilir olup olmadığını sormak bu sızıntıyı ortaya çıkarır.
</details>

<details><summary>5. İki modelin test RMSE değerleri 0,269 ve 0,263. Hangisinin daha iyi olduğunu söyleyebilir miyiz?</summary>

Tek başına bu farkla söyleyemeyiz. Diebold-Mariano testi kayıp farkının ortalamasını kendi standart hatasıyla karşılaştırır; CO₂ deneyinde bu iki model için $p = 0{,}41$ çıktı, yani fark rastlantıyla açıklanabilir. Bu durumda daha basit ya da daha yorumlanabilir model tercih edilebilir.
</details>

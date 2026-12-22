## Bu konu neden var?

Bütün **population**'ı (bütün müşteriler, bütün seçmenler, olacak bütün işlemler) neredeyse hiçbir zaman göremeyiz. Bir **sample** (örneklem) görürüz ve onu kullanarak population hakkında bir şey söyleriz. Inferential statistics budur: parçadan bütüne gitmek.

Örneklemin nasıl seçildiği, bu adımın atılıp atılamayacağına karar verir. Çok büyük ama kötü seçilmiş bir örneklem, küçük ama iyi seçilmiş bir örneklemden daha kötü olabilir. Bu konu örneklem seçmenin yolları, her birinin maliyeti ve her birinin ne kadar isabetli olduğu hakkında.

Önce birkaç terim:

| Terim | Anlamı | Örnek |
|---|---|---|
| **Population** | Hakkında konuşmak istediğin herkes/her şey | Bir bankanın 2 milyon müşterisinin hepsi |
| **Sample** | Gerçekte gözlediğin kısım | Bir anketi cevaplayan 1.000 müşteri |
| **Parameter** | Population'ı anlatan bir sayı (genelde bilinmez) | Gerçek ortalama memnuniyet μ |
| **Statistic / estimate** | Aynı sayının örneklemde hesaplanmış hâli | Örneklem ortalaması $\bar{x}$ |
| **Sampling frame** | Gerçekte içinden seçim yaptığın liste | Bankanın müşteri veritabanı (telefonu olmayanlar eksik mi?) |

> **Gerçek hayatta:** Bir aşçı bütün tencereye karar vermek için tek bir kaşık çorba tadar. Bu sadece önce **karıştırdığı** için işe yarar. Karıştırmadan, üstten alınan kaşık dibe çökmüş tuz hakkında hiçbir şey söylemez. Rastgele örnekleme, istatistikçinin karıştırmasıdır.

## Probability sampling yöntemleri

**Probability sampling**'de population'ın her üyesinin seçilme şansı bilinir ve sıfırdan büyüktür. Standard error'ları ve confidence interval'ları geçerli kılan budur.

### Simple random sampling (SRS)

Her üyenin şansı eşittir, ve n büyüklüğündeki her olası örneklem eşit olasılıklıdır. İyi karıştırılmış bir torbadan isim çekmek gibi.

- **Artıları:** basit, unbiased, bütün formüllerin temeli.
- **Eksileri:** population'ın tam bir listesini ister; şanssızlıkla küçük bir grubu az temsil edebilir; sahada pahalı olabilir (insanlar her yere dağılmış).

> **Gerçek hayatta:** Bir kalite ekibi geçen ayın 50.000 siparişinden rastgele 200 sipariş numarası seçer ve her birini paketleme hatası için kontrol eder.

### Systematic sampling

Rastgele bir başlangıç seç, sonra listenin her k. üyesini al ($k = N/n$).

- **Artıları:** pratikte çok kolay (kapıdan giren her 10. müşteri, üretim hattındaki her 100. ürün).
- **Tuzak:** **periyodiklik**. Listede k ile çakışan bir döngü varsa örneklem yanlı olur. Günlük bir listenin her 7. günü hep aynı haftanın günüdür; 10 kafalı bir makineden gelen her 10. ürün hep aynı kafadan gelir.

### Stratified sampling

Population'ı **strata**'lara (birbirinden farklı gruplar: bölgeler, yaş bantları, müşteri segmentleri) böl, sonra **her stratum'un içinden** rastgele bir örneklem çek.

- **Proportional allocation:** her stratum, population'daki payı kadar örneklem payı alır.
- **Optimal (Neyman) allocation:** daha büyük ya da daha değişken strata örneklemden daha çok pay alır: $n_h \propto N_h \sigma_h$.
- **Artıları:** strata birbirinden farklıysa SRS'ten daha isabetli (strata arasındaki fark artık şansa bırakılmıyor); küçük grupların temsil edilmesini garanti eder; her stratum için ayrı tahmin verir.
- **Eksileri:** her üyenin hangi stratum'da olduğunu önceden bilmeyi gerektirir.

Tahmin, stratum ortalamalarını **population** ağırlıklarıyla birleştirir:

$$\bar{x}_{st} = \sum_h W_h \, \bar{x}_h, \qquad W_h = \frac{N_h}{N}$$

- $h$: stratum (katman) numarası; $\bar{x}_h$: o katmandaki örneklem ortalaması.
- $N_h$: katmanın population'daki büyüklüğü; $N$: toplam population; $W_h$: katmanın population içindeki payı.

**Çözümlü örnek.** Bir şehir: hanelerin %40'ı batıda, %35'i ortada, %25'i doğuda. Örneklemdeki gelir ortalamaları: 20, 33 ve 61 bin TL. Stratified tahmin: $0{,}40 \times 20 + 0{,}35 \times 33 + 0{,}25 \times 61 = 8 + 11{,}55 + 15{,}25 = $ **34,8** bin TL. Örneklemdeki hanelerin yarısı kazara doğudan gelseydi, düz örneklem ortalaması çok yüksek çıkardı; ağırlıklar bunu düzeltir.

> **Gerçek hayatta:** Bir anket şirketi seçim sonuçlarını tahmin etmek istiyor. 81 ilin her birinden seçmen sayısıyla orantılı örneklem alıyor, böylece rastgele bir çekiliş kazara koca bir bölgeyi dışarıda bırakamıyor.

### Cluster sampling

Population doğal gruplar (**cluster**) hâlinde gelir: okullar, köyler, şehir blokları, mağazalar. Rastgele **bazı cluster'ları** seç, sonra içlerindeki **herkesi** (tek aşamalı) ya da rastgele bir alt kümeyi (iki aşamalı) incele.

- **Artıları:** ucuz ve pratik. Anketör 1.000 dağınık adres yerine 20 köye gider. Bütün bireylerin değil, sadece cluster'ların listesi gerekir.
- **Eksileri:** daha az isabetli. Aynı cluster'ın üyeleri birbirine benzer (aynı mahalle, aynı öğretmen), o yüzden tek bir bloktan 25 kişi, 25 bağımsız kişiden daha az bilgi taşır.

Kayıp **design effect** ile ölçülür:

$$\text{DEFF} = 1 + (m - 1)\,\rho$$

Burada $m$ cluster büyüklüğü, $\rho$ ise **intraclass correlation** (bir cluster'ın üyelerinin birbirine ne kadar benzediği). $m = 25$ ve $\rho = 0{,}1$ ile: DEFF = 3,4. 100 kişilik bir cluster örneklemi, sadece 100 / 3,4 ≈ **29** kişilik bir simple random sample kadar isabetlidir.

| | Stratified | Cluster |
|---|---|---|
| Gruplar… | birbirinden farklı, içleri benzer | birbirine benzer, içleri karışık (ideal olarak) |
| Örneklem… | **her** gruptan | sadece **bazı** gruplardan |
| Ana amaç | isabet | maliyet |

## Dene: dört yöntem, tek şehir

<!-- sim:sampdesign -->

Dikkat edilecekler:
- Dört histogramın da merkezi μ'de: burada dört yöntem de **unbiased**.
- Stratified en dar. Cluster en geniş.
- n'i 100'den 200'e çıkarmak yayılımı yarıya indirmiyor: yaklaşık $\sqrt{2}$ kat küçültüyor (standard error, sonraki konular).

## Non-probability sampling

Bazen liste de rastgelelik de yoktur: **convenience** örneklemler (kime kolay ulaşılıyorsa), **voluntary response** (online anketler, yorumlar), **snowball** (katılımcılar arkadaşlarını getirir), **quota** (grup başına sabit sayıları doldur, ama rastgele olmadan).

Ucuzdurlar ve bazen tek seçenektirler (ör. ulaşılması zor gruplar), ama geçerli bir standard error yoktur: sonucun ne kadar yanlış olduğunu bilemezsin. Sonuçları keşif amaçlı say ve bilinen population sayılarıyla karşılaştır.

> **Gerçek hayatta:** Online ürün yorumları bir voluntary response örneklemidir: çok iyi ya da çok kötü deneyimi olanlar yorum yazar, memnun ama ilgisiz çoğunluk yazmaz. Yorum dağılımlarının çoğu zaman "U şeklinde" (çok sayıda 5 ve çok sayıda 1) olmasının sebebi budur.

## Örneklem ne kadar büyük olmalı?

Bir ortalamanın isabeti, population büyüklüğü N'den çok daha fazla **örneklem büyüklüğü** n'e bağlıdır:

$$SE(\bar{x}) = \frac{\sigma}{\sqrt{n}}\sqrt{\frac{N - n}{N - 1}}$$

- $\sigma$: population'daki standard deviation; $n$: örneklem büyüklüğü; $N$: population büyüklüğü.

İkinci çarpan (**finite population correction**), örneklem population'ın büyük bir kısmı (~%5'ten fazlası) olmadıkça 1'e yakındır. Yani iyi seçilmiş 1.000 kişilik bir örneklem, 85 milyonluk bir ülke için de 1 milyonluk bir şehir için de yaklaşık aynı isabettedir.

$\sqrt{n}$ yüzünden isabet pahalıdır: hatayı yarıya indirmek için **4 kat** gözlem gerekir.

## Sampling bias: örneklem population değilse

| Bias | Ne olur | Örnek |
|---|---|---|
| **Undercoverage** | Population'ın bir kısmı sampling frame'de yok | Telefon anketi telefonu olmayanları kaçırır |
| **Non-response** | Seçilenler cevap vermez, ve cevap verenlerden farklıdırlar | Meşgul, yüksek gelirli insanlar anketleri görmezden gelir |
| **Voluntary response** | İnsanlar kendilerini seçer | Online anketler, müşteri yorumları |
| **Survivorship** | Sadece bir süreçten "sağ çıkanlar" görünür | Sadece mevcut müşterilerle churn analizi |
| **Convenience** | En kolay ulaşılanlar seçilir | Kendi sınıfındaki öğrencilere anket yapmak |

**Daha çok veri bias'ı düzeltmez.** 1 milyonluk yanlı bir örneklem kesin bir şekilde yanlıştır: confidence interval yanlış değerin etrafında daralır.

**Nasıl fark edilir:** örneklemi bilinen population rakamlarıyla karşılaştır (resmî istatistiklerden ya da tam müşteri veritabanından yaş, cinsiyet, bölge); gruplara göre cevap oranlarına bak.

**Nasıl düzeltilir:** tasarımı düzelt (daha iyi bir frame, cevap vermeyenlere tekrar ulaşma, rastgele seçim); olaydan sonra örneklemi population'a uyacak şekilde **ağırlıklandır** (**post-stratification**, **raking**). Ağırlıklandırma sadece ağırlıklandırdığın değişkenleri düzeltir.

- *Örnek:* bir ankette kadınlar %60, population'da %50. Her kadını 0,50 / 0,60 = 0,83, her erkeği 0,50 / 0,40 = 1,25 ile ağırlıklandır. Memnuniyet kadınlarda %80, erkeklerde %60 ise ham tahmin %72, ağırlıklı tahmin %70.

## ML'de nerede çıkar?

| Yer | Örnekleme fikri |
|---|---|
| Train/test split | Rastgele split bir SRS'tir. Dengesiz sınıflarda iki tarafın da aynı sınıf oranını koruması için **stratified** split kullan (`stratify=y`) |
| Gruplu veri | Aynı müşteriden/hastadan gelen satırlar bir cluster'dır: gruba göre split et (`GroupKFold`), yoksa test skoru çok iyimser çıkar |
| Zaman serisi | Asla rastgele split etme; zamana göre split et (gelecek, geçmişin rastgele bir örneklemi değildir) |
| Büyük veri | Rastgele bir örneklem üzerinde eğit ya da keşfet; nadir segmentleri korumak için stratify et |
| Class imbalance | Çoğunluk sınıfını undersample etmek, eşit olmayan oranlarla stratified sampling'dir; tahmin edilen olasılıklar sonradan düzeltilmeli |
| Negative sampling | Word2vec ve recommender'lar hepsini kullanmak yerine birkaç "negatif" öğe örnekler |
| Production verisi | Tek bir kanaldan/dönemden gelen training verisi, gelecekteki trafiğin bir convenience örneklemidir: drift'e dikkat |

## Python

```python
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split, GroupKFold, StratifiedKFold

df = pd.DataFrame({"district": np.repeat(["west", "middle", "east"], [800, 700, 500]),
                   "income": np.r_[np.random.default_rng(0).lognormal(np.log(18), .3, 800),
                                   np.random.default_rng(1).lognormal(np.log(32), .3, 700),
                                   np.random.default_rng(2).lognormal(np.log(60), .3, 500)]})

# Simple random sample
srs = df.sample(n=100, random_state=42)

# Systematic: rastgele başlangıç, her k.
k = len(df) // 100; start = np.random.default_rng(1).integers(k)
sys_sample = df.iloc[start::k]

# Stratified, proportional allocation
strat = df.groupby("district", group_keys=False).sample(frac=100 / len(df), random_state=42)
W = df.district.value_counts(normalize=True)
est = (strat.groupby("district").income.mean() * W).sum()
print(srs.income.mean(), est, df.income.mean())

# ML: stratified split ve gruba duyarlı CV
X, y = np.random.rand(1000, 3), (np.random.rand(1000) < 0.05).astype(int)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=0)
print(y_tr.mean(), y_te.mean())               # ikisi de ~%5
groups = np.random.randint(0, 200, 1000)      # ör. müşteri id
for tr, te in GroupKFold(n_splits=5).split(X, y, groups):
    assert set(groups[tr]).isdisjoint(groups[te])

# Post-stratification ağırlıkları
sample_share = pd.Series({"F": 0.6, "M": 0.4}); pop_share = pd.Series({"F": 0.5, "M": 0.5})
print(pop_share / sample_share)                # F 0.83, M 1.25
```

## Sık yapılan hatalar

- **Daha büyük örneklemin bias'ı yok ettiğini sanmak.** Sadece rastgele hatayı azaltır.
- **Cluster yapısını görmezden gelmek:** 10 sınıfın her birinden 30 öğrenciyi 300 bağımsız gözlem saymak standard error'ları çok küçük çıkarır.
- **ML'de gruplu ya da zaman sıralı veride rastgele split.**
- **Örnekleme oranları eşit olmayan stratified bir örneklemden ağırlıksız ortalama almak.**
- **Döngüsü olan bir listede systematic sampling** (haftanın günleri, makine kafaları, vardiyalar).
- **Convenience örneklemden** rastgeleymiş gibi genelleme yapmak.

## Kendini test et

<details><summary><b>1. Bir üniversite haftalık ortalama ders çalışma saatini tahmin etmek istiyor. Birbirinden çok farklı 40 bölümü var. A seçeneği: rastgele 5 bölüm seç ve bütün öğrencilerine anket yap. B seçeneği: aynı toplam büyüklükte bir örneklemi her bölümden rastgele çek. Hangisi hangi tasarım, hangisi daha isabetli?</b></summary>

A **cluster** sampling (bölümler cluster). B **stratified** sampling (bölümler strata). Bölümler birbirinden çok farklı olduğu için (ve bir bölümün öğrencileri birbirine benzediği için) B çok daha isabetlidir: A'nın sonucu büyük ölçüde hangi 5 bölümün seçildiğine bağlıdır. A'yı organize etmek daha ucuz olabilir.
</details>

<details><summary><b>2. 400 kişilik bir anket ±5 puanlık bir hata payı veriyor. Müşteri ±2,5 istiyor. Kaç kişi gerekir? Ülkenin nüfusu 10 kat fazla olsaydı cevap değişir miydi?</b></summary>

Hata payı $1/\sqrt{n}$ ile orantılıdır. Yarıya indirmek 4 kat örneklem gerektirir: **1.600** kişi. Örneklem population'ın küçük bir kısmı olduğu sürece population büyüklüğü neredeyse önemsizdir (finite population correction ≈ 1), yani 10 kat büyük bir ülke de yaklaşık aynı 1.600 kişiyi gerektirir.
</details>

<details><summary><b>3. Bir fraud veri setinde %0,2 fraud var. Stratify etmeden rastgele 80/20 split yapıyorsun, ve test set'te fraud %0,13 çıkıyor. Bu neden önemli, ne yapmalısın? Aynı kart birçok kez geçiyorsa ne olur?</b></summary>

Bu kadar az pozitifle, rastgele bir split test set'e kolayca belirgin şekilde daha az (ya da daha çok) fraud verebilir; recall ve precision tahminleri kararsız olur ve training ile karşılaştırılamaz. İki tarafın da %0,2'yi koruması için **stratified** split kullan (`stratify=y`). Aynı kartın birçok işlemi varsa bu satırlar bir cluster'dır: karta göre split et (`GroupShuffleSplit`/`StratifiedGroupKFold`), böylece model training'de gördüğü kartlar üzerinde test edilmez; yoksa test skoru çok iyimser çıkar.
</details>

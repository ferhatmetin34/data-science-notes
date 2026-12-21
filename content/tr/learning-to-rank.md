## Bu konu neden var?

Arama motoru bir sorguya binlerce sonuç bulur, ama kullanıcı yalnızca ilk birkaçına bakar. Bir e-ticaret sitesi "kışlık bot" araması için yüzlerce ürün gösterebilir; bir banka bir müşteriye on ürün önerebilir ama ekranda ancak üçünü öne çıkarabilir. Bu problemlerde önemli olan her sonucun tek başına doğru tahmin edilmesi değil, **sonuçların doğru sıraya konmasıdır**. **Learning to rank (LTR)**, bir sorgu ya da bağlam için aday nesnelere skor veren ve bu skorla oluşan sıralamanın kalitesini en yüksek yapmayı öğrenen makine öğrenmesi yöntemlerinin genel adıdır.

Veri yapısı sıradan supervised learning'den farklıdır. Gözlemler **sorgulara (query)** göre gruplanır; her sorguda birkaç aday **doküman** (ürün, sayfa, öneri) ve her dokümanın o sorgu için bir **alaka derecesi (relevance label)** vardır, örneğin 0 (alakasız) ile 3 (çok alakalı) arası. Özellikler üç türdür: yalnızca dokümana ait olanlar (ürünün puanı, fiyatı), yalnızca sorguya ait olanlar (sorgunun uzunluğu, kategorisi) ve ikisinin etkileşimi (sorgu kelimelerinin ürün başlığında geçme sayısı, BM25 skoru). Karşılaştırma yalnızca **aynı sorgunun** dokümanları arasında anlamlıdır: "kışlık bot" sorgusundaki 2. ürün ile "kahve makinesi" sorgusundaki 5. ürünü karşılaştırmanın anlamı yoktur.

**Kısaca:** learning to rank, sorgu başına aday listesini doğru sıraya koymayı öğrenir; veri sorgulara göre gruplanır ve kalite sıralamanın tepesine göre ölçülür.

## Sıralama metrikleri: DCG ve NDCG

**DCG (discounted cumulative gain)**, sıralamadaki her dokümanın alakasını bir kazanca çevirip bu kazancı sırası ilerledikçe azalan bir indirimle toplayan metriktir. İki varsayıma dayanır: daha alakalı doküman daha değerlidir ve kullanıcı aşağı indikçe sonuçlara bakma olasılığı azalır. **NDCG**, DCG'nin aynı sorgu için mümkün olan en iyi sıralamanın DCG'sine (IDCG) bölünmüş hâlidir ve 0 ile 1 arasındadır; bu yüzden farklı sorgular arasında ortalama alınabilir:

$$\text{DCG@}k = \sum_{i=1}^{k} \frac{2^{\text{rel}_i} - 1}{\log_2(i + 1)}, \qquad \text{NDCG@}k = \frac{\text{DCG@}k}{\text{IDCG@}k}$$

**Terimler:**
- $\text{rel}_i$: modelin $i$. sıraya koyduğu dokümanın gerçek alaka derecesi.
- $2^{\text{rel}_i} - 1$: kazanç (gain). Üstel olduğu için 3. derece bir doküman, 1. derece bir dokümanın 7 katı değerlidir. Bazı kaynaklar doğrusal kazanç ($\text{rel}_i$) kullanır.
- $\log_2(i + 1)$: konum indirimi (discount); 1. sırada 1, 3. sırada 2, 7. sırada 3'tür.
- $k$: değerlendirilen sıra sayısı; kullanıcının gerçekten baktığı derinlik.
- $\text{IDCG@}k$: dokümanlar alakaya göre azalan sırada dizildiğinde elde edilen DCG.

### Çözümlü örnek: adım tablosu

Bir aramada model beş ürünü şu sırayla göstermiş olsun; gerçek alaka dereceleri ikinci sütunda:

| Sıra $i$ | Alaka | Kazanç $2^{\text{rel}} - 1$ | İndirim $\log_2(i+1)$ | Katkı |
|---|---|---|---|---|
| 1 | 2 | 3 | 1,000 | 3,000 |
| 2 | 3 | 7 | 1,585 | 4,416 |
| 3 | 0 | 0 | 2,000 | 0,000 |
| 4 | 1 | 1 | 2,322 | 0,431 |
| 5 | 2 | 3 | 2,585 | 1,161 |
| | | | **DCG@5** | **9,008** |

İdeal sıra 3, 2, 2, 1, 0'dır ve onun DCG'si (IDCG@5) 10,823'tür. NDCG@5 $= 9{,}008 / 10{,}823 = 0{,}832$'dir. En büyük kayıp, en alakalı ürünün 1. yerine 2. sıraya konmasından gelir: 7 birimlik kazanç 1,585'e bölünmüştür.

Başka iki metrik de yaygındır. **MRR (mean reciprocal rank)**, ilk alakalı dokümanın sırasının tersinin sorgular üzerindeki ortalamasıdır; yalnızca tek bir doğru cevabın önemli olduğu durumlar (soru cevaplama, bilinen bir ürünün aranması) için uygundur. **MAP (mean average precision)** ikili alakada her alakalı dokümanın sırasındaki precision'ı ortalar ([anomali değerlendirmesi](#anomali-degerlendirme) sayfasındaki AP'nin sorgulara genişletilmiş hâli).

**Kısaca:** NDCG alakalı dokümanları yukarıda gösteren sıralamayı ödüllendirir; kazanç ve konum indirimi bu ödülün biçimini belirler.

## Üç yaklaşım: pointwise, pairwise, listwise

Sıralama doğrudan bir hedef değişken değildir; LTR yöntemleri onu öğrenmenin üç farklı yolunu kullanır. Üçü de her doküman için bir skor fonksiyonu $f(x)$ öğrenir ve dokümanları bu skora göre sıralar; fark, eğitimde neyin cezalandırıldığındadır.

**Pointwise** yaklaşım her dokümanı ayrı bir örnek gibi ele alır ve alaka derecesini regresyon ya da sınıflandırmayla tahmin eder. En basit ve en hızlı yoldur, mevcut her modelle uygulanabilir. Zayıf yanı, sorgu yapısını görmemesidir: amaç aynı sorgudaki dokümanların göreli sırası olduğu hâlde, model mutlak etiketleri tutturmaya çalışır. Bir sorgudaki bütün dokümanların özellikleri ortak bir ölçekte kayarsa (örneğin pahalı bir kategorideki bütün ürünlerin fiyatı yüksekse), pointwise model bu kaymayı alaka sanabilir.

**Pairwise** yaklaşım aynı sorgudaki doküman çiftlerine bakar ve daha alakalı dokümanın daha yüksek skor alıp almadığını cezalandırır. **RankNet** (Burges ve arkadaşları, 2005) bunu olasılıksal bir modelle kurar:

$$P(i \succ j) = \sigma\big(f(x_i) - f(x_j)\big) = \frac{1}{1 + e^{-(s_i - s_j)}}, \qquad \mathcal{L} = -\sum_{(i,j):\,\text{rel}_i > \text{rel}_j} \log P(i \succ j)$$

**Terimler:**
- $s_i = f(x_i)$: modelin $i$. dokümana verdiği skor.
- $P(i \succ j)$: modelin $i$'yi $j$'den daha alakalı bulma olasılığı; skor farkının lojistik fonksiyonudur.
- $\mathcal{L}$: alakası farklı bütün çiftler üzerinde cross-entropy kaybı. Yalnızca skor farkları önemli olduğu için sorguya özgü ölçek kaymaları sonucu etkilemez.

RankSVM aynı fikri hinge kaybıyla kurar. Pairwise yaklaşımın zayıf yanı, bütün çiftleri eşit önemde saymasıdır: 1. ile 2. sıradaki iki dokümanın yer değiştirmesi ile 49. ile 50. sıradakilerin yer değiştirmesi aynı kaybı üretir, oysa kullanıcı için ilki çok daha önemlidir.

**Listwise** yaklaşım bütün listeyi birlikte değerlendirir ve doğrudan bir sıralama metriğine yaklaşmaya çalışır. **ListNet** (Cao ve arkadaşları, 2007), skorların softmax'ını bir "ilk sırada olma" olasılığı dağılımı olarak yorumlar ve bu dağılımı gerçek alakalardan elde edilen dağılıma cross-entropy ile yaklaştırır.

**Kısaca:** pointwise etiketleri tek tek tahmin eder, pairwise çiftlerin göreli sırasını, listwise bütün listenin kalitesini optimize eder; metriğe yaklaştıkça yöntem karmaşıklaşır ama sorgu yapısını daha iyi kullanır.

## LambdaRank ve LambdaMART

NDCG'yi doğrudan optimize etmek zordur, çünkü NDCG skorların değil sıralamanın fonksiyonudur. Skorlar biraz değişince sıralama çoğu zaman değişmez ve NDCG sabit kalır; iki dokümanın sırası yer değiştirdiğinde ise aniden sıçrar. Bu yüzden NDCG'nin türevi neredeyse her yerde sıfırdır ve gradyan tabanlı yöntemler onu doğrudan kullanamaz.

**LambdaRank** (Burges ve arkadaşları, 2006) bu sorunu kaybı tanımlamadan çözer: yalnızca her dokümanın skoruna uygulanacak **gradyanı** tanımlar. RankNet'in çift gradyanını, o iki doküman yer değiştirseydi NDCG'nin ne kadar değişeceğiyle çarpar:

$$\lambda_{ij} = \frac{-\sigma'}{1 + e^{\sigma(s_i - s_j)}}\,\big|\Delta \text{NDCG}_{ij}\big|, \qquad \lambda_i = \sum_{j} \lambda_{ij} - \sum_{j} \lambda_{ji}$$

**Terimler:**
- $\lambda_{ij}$: $i$ daha alakalıyken $i$ ile $j$ çiftinin skorlara uyguladığı "kuvvet"; $i$'yi yukarı, $j$'yi aşağı iter.
- $|\Delta \text{NDCG}_{ij}|$: yalnızca $i$ ile $j$ yer değiştirseydi NDCG'nin değişim miktarı. Listenin tepesindeki çiftlerde büyük, dibindekilerde küçüktür.
- $\lambda_i$: dokümanın bütün çiftlerinden gelen toplam kuvvet; ağacın ya da ağın bu doküman için izlediği gradyandır.

Böylece model, NDCG'yi en çok etkileyecek hatalara, yani listenin tepesindeki yanlış sıralamalara odaklanır. Burges ve arkadaşları bu gradyanların gerçekten NDCG'yi iyileştiren bir yöne işaret ettiğini deneysel olarak gösterir. **LambdaMART** ise bu lambda gradyanlarını [gradient boosting](#boosting) ile karar ağaçlarına öğretir. LightGBM, XGBoost ve CatBoost'taki `lambdarank` objective'leri bunun uygulamalarıdır ve LambdaMART, Yahoo! Learning to Rank Challenge (2010) dahil birçok yarışmayı kazanmış, uzun süre endüstri standardı olmuştur.

**Kısaca:** NDCG sıralamaya bağlı olduğu için türevlenemez; LambdaRank kaybı değil gradyanı tanımlar ve her çifti NDCG'ye etkisiyle ağırlıklandırır, LambdaMART bunu gradient boosting ile uygular.

## Tıklama verisi ve position bias

Alaka etiketlerini insanlara verdirmek pahalıdır, bu yüzden pratikte çoğu zaman **tıklama verisi** kullanılır. Tıklama ise alakanın yanlı bir göstergesidir: kullanıcı üst sıralardaki sonuçlara daha çok bakar, bu yüzden üst sıradaki bir sonuç alakası düşük olsa bile daha çok tıklanır. Buna **position bias** denir. Yanlı tıklamalarla eğitilen yeni model, eski modelin sıralamasını öğrenir ve onun hatalarını tekrarlar.

**İnceleme hipotezi (examination hypothesis)**, bir tıklamanın iki olayın birlikte gerçekleşmesi olduğunu varsayar: kullanıcı sonuca bakar ve sonuç alakalıdır. $P(\text{tık}) = P(\text{bak} \mid \text{sıra})\,P(\text{alakalı} \mid x)$. Joachims ve arkadaşları (2017), bakma olasılığı (propensity) bilinirse tıklamayı bu olasılığa bölmenin alakanın yansız bir tahminini verdiğini gösterir; buna **inverse propensity weighting (IPW)** denir. Propensity, sonuçların sırasının rastgele değiştirildiği küçük deneylerle tahmin edilir. Aşağıdaki deneyde eski sıralayıcı alakayla ters ilişkili bir özelliği öne çıkarıyor; tıklamaları doğrudan alaka sayan model test NDCG@5'te 0,651, tıklamayı propensity'ye bölen model 0,762 alıyor (gerçek etiketlerle 0,902).

**Kısaca:** tıklamalar konuma göre yanlıdır; inceleme hipotezi ve IPW, tıklamayı bakma olasılığına bölerek bu yanlılığı düzeltir.

## Fayda, zarar ve kullanım alanları

| Yaklaşım | Fayda | Zarar | Ne zaman? |
|---|---|---|---|
| Pointwise | Basit, hızlı, her modelle çalışır; skorlar mutlak anlam taşır (örneğin tıklama olasılığı) | Sorgu yapısını görmez; sorguya özgü ölçek kaymalarına duyarlı; listenin tepesine özel önem vermez | Skorun kendisi de kullanılacaksa (eşik, fiyatlama), az sorgu ve çok doküman varsa |
| Pairwise (RankNet, RankSVM) | Göreli sırayı öğrenir; ölçek kaymalarına dayanıklı | Bütün çiftler eşit önemde; çift sayısı sorgu başına karesel artar | Etiketler yalnızca tercih biçimindeyse (A, B'den iyi) |
| Listwise / LambdaMART | NDCG gibi metriğe doğrudan yaklaşır; listenin tepesine odaklanır | Skorlar yalnızca sorgu içinde anlamlı, olasılık değil; ayarı daha zor | Arama, e-ticaret sıralaması, öneri sistemlerinde yeniden sıralama (re-ranking) |

Yaygın kullanım alanları arama motorları, e-ticaret ürün listeleri, öneri sistemlerinde aday listenin yeniden sıralanması, reklam sıralaması, bankacılıkta müşteriye gösterilecek ürün ya da kampanyaların sıralanması ve iş ilanı eşleştirmedir. Pratikte iki aşamalı bir mimari kullanılır: hızlı bir yöntem (ör. BM25 ya da vektör araması) binlerce adaydan birkaç yüzünü seçer, LambdaMART ya da bir sinir ağı bu adayları yeniden sıralar.

**Kısaca:** skorun mutlak anlamı gerekiyorsa pointwise, sadece sıralama önemliyse ve etiketler dereceliyse LambdaMART seç; büyük sistemlerde LTR genellikle ikinci aşamada yeniden sıralama için kullanılır.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| DCG kazancı | Bazı kaynaklar $2^{\text{rel}} - 1$, bazıları $\text{rel}$ kullanır; sonuçlar karşılaştırılamaz | Hangi kazancın kullanıldığını yaz; derece farkının önemi büyükse üstel kazanç kullan |
| ListNet ve LambdaRank'in sınıflandırması | LambdaRank bazı kaynaklarda pairwise, bazılarında listwise sayılır | Çiftler üzerinden hesaplanır ama NDCG'yi hedefler; ikisinin arasında düşün |
| Tıklamalar | Bazı kaynaklar tıklamayı doğrudan etiket sayar; Joachims ve sonraki çalışmalar position bias düzeltmesini şart görür | Propensity'yi tahmin et ve IPW uygula; mümkünse sonuç sırasını rastgeleleştiren küçük deneyler yap |
| NDCG'de bağlar ve boş sorgular | Bütün dokümanları 0 olan sorgularda NDCG'yi 0, 1 sayan ya da dışarıda bırakan uygulamalar var | Bu sorguları açıkça ele al; kütüphaneler arasında karşılaştırırken kuralı eşitle |

**Kısaca:** kazanç fonksiyonu, yöntemlerin sınıflandırması, tıklamaların kullanımı ve NDCG'deki özel durumlar kaynaktan kaynağa değişir.

## Simülasyon: skor yönünü döndürmek

Simülasyonda tek bir sorgu için 10 ürün var. Doğrusal bir skor fonksiyonunun yönü değiştirilerek sıralama, NDCG, ters sıralanmış çift sayısı ve MRR izlenebiliyor.

<!-- sim -->

Denemeye değer birkaç şey:

- **Oku en iyi yöne çevir:** ilk veride en iyi yön 95° civarındadır ve NDCG@5 0,965'e çıkar; θ = 20°'de bu değer 0,295'tir ve 35 çiftin 19'u ters sıralanmıştır.
- **NDCG ile pairwise kayıp her zaman aynı şeyi söylemez:** ilk veride θ = 150° iken NDCG@5 0,962'dir, ama 35 çiftin 8'i ters sıralanmıştır. Hataların hepsi listenin altında olduğu için NDCG@5 onları görmez.
- **k = 1:** NDCG yalnızca ilk sırayı değerlendirir. İlk veride θ = 65°'de ters sıralanmış çift sayısı 4 olduğu hâlde NDCG@1 0,143'tür, çünkü en alakalı ürün ilk sırada değildir.
- **Kazancı doğrusal yap:** üst sıradaki hataların cezası azalır ve NDCG değerleri birbirine yaklaşır.

**Kısaca:** NDCG listenin tepesine odaklanır ve skor değiştikçe sıçramalarla değişir; bu iki özellik LambdaRank'in neden gradyanı NDCG değişimiyle ağırlıklandırdığını açıklar.

## Python ile

Üç deney yaptık: DCG adım tablosunun doğrulanması; sorgu başına 20 ürünlük sentetik arama verisinde pointwise regresyon, listwise (XE-NDCG) ve LambdaMART'ın sorguya özgü ölçek kayması olan ve olmayan durumlarda karşılaştırılması; position bias'lı tıklama verisinden naif ve IPW ile öğrenme.

```python
import numpy as np, pandas as pd, warnings
from lightgbm import LGBMRegressor, LGBMRanker
warnings.filterwarnings("ignore")

def dcg(rel, k): rel = np.asarray(rel)[:k]; return np.sum((2**rel - 1) / np.log2(np.arange(2, len(rel) + 2)))
def ndcg(rel, k): ideal = dcg(sorted(rel, reverse=True), k); return dcg(rel, k) / ideal if ideal > 0 else 0.0

# 1) Elle örnek: bir aramada modelin sıraladığı 5 ürün ve gerçek alaka dereceleri (0-3)
rel = [2, 3, 0, 1, 2]
t = pd.DataFrame({"sıra i": range(1, 6), "alaka": rel, "kazanç 2^alaka - 1": [2**r - 1 for r in rel],
                  "indirim log2(i+1)": np.log2(np.arange(2, 7)).round(3)})
t["katkı"] = (t["kazanç 2^alaka - 1"] / t["indirim log2(i+1)"]).round(3)
print("1) DCG adım tablosu"); print(t.to_string(index=False))
print(f"DCG@5 = {dcg(rel, 5):.3f}, ideal sıra {sorted(rel, reverse=True)} ile IDCG@5 = {dcg(sorted(rel, reverse=True), 5):.3f}, NDCG@5 = {ndcg(rel, 5):.3f}")

# Sentetik arama verisi: her sorguda 20 ürün; alaka sorgu içindeki göreli konuma bağlı
def veri(nq, r, kayma=True):
    X, y, g = [], [], []
    for q in range(nq):
        f = r.normal(size=(20, 5)); gizli = f @ np.array([1.0, 0.8, -0.5, 0.3, 0.0]) + 0.5 * r.normal(size=20)
        if kayma: f[:, :3] += r.normal(scale=2.0, size=3)        # sorgudan sorguya değişen ölçek (ör. kategori fiyat düzeyi)
        sira = gizli.argsort().argsort()                          # sorgu içindeki göreli sıra
        lab = np.digitize(sira, [10, 15, 18])                     # 0: alt 10, 1, 2, 3: en iyi 2
        X.append(f); y.append(lab); g.append(20)
    return np.vstack(X), np.concatenate(y), np.array(g)
def ort_ndcg(skor, y, g, k=5):
    out, s = [], 0
    for n in g: o = np.argsort(-skor[s:s + n]); out.append(ndcg(y[s:s + n][o], k)); s += n
    return np.mean(out)

satir = []
for kayma in [False, True]:
    r = np.random.default_rng(0)
    Xtr, ytr, gtr = veri(400, r, kayma); Xte, yte, gte = veri(200, r, kayma)
    pw = LGBMRegressor(n_estimators=300, learning_rate=0.05, verbose=-1).fit(Xtr, ytr)
    pair = LGBMRanker(objective="rank_xendcg", n_estimators=300, learning_rate=0.05, verbose=-1).fit(Xtr, ytr, group=gtr)
    lam = LGBMRanker(objective="lambdarank", n_estimators=300, learning_rate=0.05, verbose=-1).fit(Xtr, ytr, group=gtr)
    rast = np.random.default_rng(1).random(len(yte))
    satir.append(["var" if kayma else "yok", f"{ort_ndcg(rast, yte, gte):.3f}", f"{ort_ndcg(pw.predict(Xte), yte, gte):.3f}",
                  f"{ort_ndcg(pair.predict(Xte), yte, gte):.3f}", f"{ort_ndcg(lam.predict(Xte), yte, gte):.3f}"])
print("\n2) Test sorgularında ortalama NDCG@5")
print(pd.DataFrame(satir, columns=["sorguya özgü ölçek kayması", "rastgele", "pointwise (regresyon)", "listwise (XE-NDCG)", "LambdaMART"]).to_string(index=False))

# 3) Tıklama verisi ve position bias: kullanıcı i. sıraya 1/i olasılıkla bakar
r = np.random.default_rng(2); Xtr, ytr, gtr = veri(3000, r, False); Xte, yte, gte = veri(200, r, False)
eski = Xtr[:, 2] + 0.5 * Xtr[:, 0]                                       # eski sıralayıcı: alakayla ters ilişkili 3. özelliği öne çıkarıyor
klik, agirlik, s = np.zeros(len(ytr)), np.ones(len(ytr)), 0
for n in gtr:
    o = np.argsort(-eski[s:s + n]); poz = np.empty(n); poz[o] = np.arange(1, n + 1)
    bak = r.random(n) < 1 / poz                                           # inceleme olasılığı (propensity) 1/sıra
    klik[s:s + n] = bak & (r.random(n) < ytr[s:s + n] / 3)                # incelenirse alaka oranında tıklama
    agirlik[s:s + n] = poz                                                # IPW: 1 / propensity
    s += n
naif = LGBMRegressor(n_estimators=300, learning_rate=0.05, verbose=-1).fit(Xtr, klik)
ipw = LGBMRegressor(n_estimators=300, learning_rate=0.05, verbose=-1).fit(Xtr, klik * agirlik)   # hedef: tıklama / propensity, beklenen değeri alaka/3
tam = LGBMRegressor(n_estimators=300, learning_rate=0.05, verbose=-1).fit(Xtr, ytr)
print(f"\n3) Tıklamalardan öğrenme (tıklama oranı {klik.mean():.3f})")
print(pd.DataFrame([["tıklama = alaka (naif)", f"{ort_ndcg(naif.predict(Xte), yte, gte):.3f}"],
                    ["tıklama / propensity (IPW hedefi)", f"{ort_ndcg(ipw.predict(Xte), yte, gte):.3f}"],
                    ["gerçek alaka etiketleri (üst sınır)", f"{ort_ndcg(tam.predict(Xte), yte, gte):.3f}"]],
                   columns=["eğitim", "test NDCG@5"]).to_string(index=False))
```

Çıktı:

```
1) DCG adım tablosu
 sıra i  alaka  kazanç 2^alaka - 1  indirim log2(i+1)  katkı
      1      2                   3              1.000  3.000
      2      3                   7              1.585  4.416
      3      0                   0              2.000  0.000
      4      1                   1              2.322  0.431
      5      2                   3              2.585  1.161
DCG@5 = 9.008, ideal sıra [3, 2, 2, 1, 0] ile IDCG@5 = 10.823, NDCG@5 = 0.832

2) Test sorgularında ortalama NDCG@5
sorguya özgü ölçek kayması rastgele pointwise (regresyon) listwise (XE-NDCG) LambdaMART
                       yok    0.271                 0.880              0.876      0.890
                       var    0.262                 0.605              0.865      0.857

3) Tıklamalardan öğrenme (tıklama oranı 0.051)
                             eğitim test NDCG@5
             tıklama = alaka (naif)       0.651
  tıklama / propensity (IPW hedefi)       0.762
gerçek alaka etiketleri (üst sınır)       0.902
```

Sonuçlardan çıkanlar:

- **Adım tablosu:** kod DCG@5'i 9,008, IDCG@5'i 10,823 ve NDCG@5'i 0,832 olarak hesaplar; tablodaki elle hesapla aynıdır.
- **Ölçek kayması:** kayma yokken üç yöntem birbirine yakındır (pointwise 0,880, XE-NDCG 0,876, LambdaMART 0,890). Her sorgunun özelliklerine ortak bir kayma eklenince pointwise model 0,605'e düşer, sıralama amaçlı iki yöntem ise 0,857–0,865'te kalır. Pointwise model kaymayı alaka sanmıştır; sıralama yöntemleri yalnızca aynı sorgudaki farklara baktığı için etkilenmez. Rastgele sıralama 0,26–0,27'dir.
- **Tıklamalar:** tıklama oranı yalnızca %5,1'dir. Tıklamayı alaka sayan naif model 0,651'de kalır, çünkü eski sıralayıcının öne çıkardığı ürünler daha çok görülüp daha çok tıklanmıştır. Tıklamayı propensity'ye bölen model 0,762'ye çıkar; gerçek etiketlerle eğitilen model 0,902'dir. IPW yanlılığı azaltır ama varyansı artırdığı için gerçek etiketlerin yerini tam tutmaz.

**Kısaca:** sorgu yapısını kullanan yöntemler sorguya özgü kaymalara dayanıklıdır; tıklama verisinde position bias düzeltilmezse model eski sistemin hatalarını öğrenir.

## Sık görülen sorunlar ve nasıl çözülür?

**Model offline NDCG'de iyi, canlı sistemde tıklamalar artmıyor.** Etiketler tıklamalardan gelmiş ve position bias taşıyor olabilir; ya da offline değerlendirme eski sıralamanın gösterdiği dokümanlarla sınırlıdır. Propensity düzeltmesi yap ve sonucu A/B testiyle doğrula.

**Pointwise model bazı sorgularda çok kötü sıralıyor.** Sorguya özgü ölçek farkları vardır. Özellikleri sorgu içinde normalleştir (sorgu ortalamasından farkı ya da sorgu içi sırayı kullan) ya da pairwise/listwise yönteme geç.

**Eğitim ve test sorguları karışmış.** Aynı sorgunun dokümanları hem eğitimde hem testte varsa sonuç iyimser çıkar. Bölmeyi doküman değil sorgu düzeyinde yap.

**Çoğu sorguda alakalı doküman yok.** Bu sorgular NDCG'yi tanımsız ya da sıfır yapar ve öğrenmeye katkı vermez. Değerlendirmede ayrı raporla, eğitimde ağırlığını azalt ya da dışarıda bırak.

**Model popüler ürünleri her sorguda üste koyuyor.** Doküman düzeyindeki özellikler sorgu–doküman eşleşmesini bastırıyordur. Etkileşim özellikleri ekle (sorgu ile dokümanın metin benzerliği, kategori uyumu) ve popülerliği yeniden sıralamada ayrı bir terim olarak kontrol et.

**Skorlar eşik için kullanılamıyor.** LambdaMART skorları yalnızca sorgu içinde sıralama için anlamlıdır. Mutlak bir olasılık gerekiyorsa ayrı bir pointwise model ya da kalibrasyon katmanı ekle.

**Kısaca:** tıklamalarda position bias'ı düzelt, özellikleri sorgu içinde normalleştir, bölmeyi sorgu düzeyinde yap, boş sorguları ayrı ele al ve LambdaMART skorlarını olasılık sanma.

## Kendini sına

<details><summary>1. Bir sıralamada alaka dereceleri sırasıyla 3, 0, 2 ise DCG@3 kaçtır (üstel kazanç)?</summary>

$7/1 + 0/1{,}585 + 3/2 = 7 + 0 + 1{,}5 = 8{,}5$.
</details>

<details><summary>2. Aynı örnekte ideal sıra nedir, NDCG@3 kaçtır?</summary>

İdeal sıra 3, 2, 0'dır: $7/1 + 3/1{,}585 + 0 = 8{,}893$. NDCG@3 $= 8{,}5 / 8{,}893 \approx 0{,}956$.
</details>

<details><summary>3. Pointwise bir model neden sorguya özgü ölçek kaymalarına duyarlıdır, pairwise bir model neden değildir?</summary>

Pointwise model mutlak etiketleri tahmin eder ve bütün sorguları ortak bir ölçekte karşılaştırır; bir sorgunun özelliklerindeki ortak kaymayı alaka farkı sanabilir. Pairwise model yalnızca aynı sorgudaki iki dokümanın skor farkına bakar; ortak bir kayma bu farkı değiştirmez.
</details>

<details><summary>4. NDCG neden doğrudan gradient descent ile optimize edilemez? LambdaRank bunu nasıl aşar?</summary>

NDCG sıralamaya bağlıdır; skorlar küçük miktarda değişince sıralama genellikle değişmez, bu yüzden türev neredeyse her yerde sıfırdır. LambdaRank bir kayıp fonksiyonu yazmak yerine her doküman için doğrudan bir gradyan tanımlar: RankNet'in çift gradyanını, iki doküman yer değiştirseydi NDCG'nin ne kadar değişeceğiyle çarpar.
</details>

<details><summary>5. Bir sonuç 4. sırada gösteriliyor ve kullanıcıların bu sıraya bakma olasılığı 0,25. Bu sonuç tıklanırsa IPW hedefinde hangi değeri alır? Neden?</summary>

$1/0{,}25 = 4$. Sonuç yalnızca dörtte bir olasılıkla görüldüğü için, görülen her tıklama dört kat ağırlıkla sayılır; böylece beklenen değer, sonucun görülseydi tıklanma olasılığına, yani alakasına eşit olur.
</details>

<details><summary>6. Bir bankada müşteriye gösterilecek beş kampanyayı sıralamak istiyorsun; ama kampanyanın kabul olasılığını bütçe hesabı için de kullanacaksın. Hangi yaklaşım daha uygun?</summary>

Pointwise bir model (ör. kabul olasılığını tahmin eden kalibre bir sınıflandırıcı). LambdaMART'ın skorları yalnızca sıralama için anlamlıdır, olasılık değildir. İstenirse pointwise olasılıklarla aday seçilip LambdaMART ile yeniden sıralanabilir.
</details>

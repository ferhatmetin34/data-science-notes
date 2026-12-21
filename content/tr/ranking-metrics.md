## Bu konu neden var?

Bir kütüphanenin arama kutusuna "Osmanlı mimarisi" yazdığımızı düşünelim. Sistem 500 kitap buluyor, ama biz sadece ilk sayfadaki 10 sonuca bakıyoruz; çoğu zaman da ilk üçüne. Aradığımız kitap 47. sıradaysa, sistemin onu "bulmuş" olması bizim için hiçbir şey ifade etmez. Bir müzik uygulamasının "senin için" listesi, bir e-ticaret sitesinin "bunları da beğenebilirsin" satırı ve bir haber uygulamasının akışı da aynı mantıkla çalışır: kullanıcı listenin başına bakar ve gerisini görmez.

[Confusion matrix](#confusion) ve [ROC](#roc-pr) metrikleri her tahmini bağımsız sayar; "doğru" bir tahminin listenin birinci ya da yüzüncü sırasında olması fark etmez. **Ranking (sıralama) metrikleri** ise sıraya önem verir: iyi sonuçların ne kadar **yukarıda** olduğunu ölçerler. Bu sayfa en yaygın beşini anlatıyor: precision@k ve recall@k, hit rate, MRR, MAP ve NDCG. Sonra liste kalitesinin bu sayılarla ölçülemeyen yanlarına (kapsama, çeşitlilik, yenilik) ve çevrimdışı ölçümün sınırlarına bakıyor.

> **Gerçek hayatta:** bir podcast uygulaması, her kullanıcının ana sayfasında 10 programlık bir "sana özel" satırı gösteriyor. Yeni bir öneri modeli canlıya alınmadan önce, kullanıcıların son iki haftada dinlediği programlar saklanıp model geçmiş veriyle eğitiliyor ve önerdiği 10 programın kaçının gerçekten dinlendiği ölçülüyor (NDCG@10 ve hit rate@10). Çevrimdışı skorlar iyiyse model, kullanıcıların %5'ine gösterilip dinleme süresi bir A/B testiyle ölçülüyor.

**Kısaca:** kullanıcılar sadece listenin başına baktığı için arama ve öneri sistemlerinde iyi sonuçların sırası önemlidir; ranking metrikleri bu sırayı ölçer.

## Örnek: bir tarif sitesinde arama

Bir tarif sitesinde "kolay vegan tatlı" araması 8 sonuç gösteriyor. Uzmanlar her tarife 0 ile 3 arasında bir **ilgililik derecesi** (relevance grade) vermiş: 3 tam aranan şey, 2 iyi, 1 kısmen uygun, 0 ilgisiz (örneğin vegan değil). Katalogda listede görünmeyen ve derecesi 1 olan bir tarif daha var; yani bu arama için toplam 5 ilgili tarif bulunuyor.

| Sıra | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Tarif | Fırında elmalı yulaf | Çikolatalı mus | Hurmalı toplar | Kremalı pasta | Muzlu dondurma | Sütlaç | Baklava | Chia puding |
| Derece | 3 | 0 | 2 | 0 | 1 | 0 | 0 | 2 |

Precision, recall, MRR ve MAP için dereceleri "ilgili" (derece 1 ve üstü) ve "ilgisiz" diye ikiye ayırırız; NDCG ise derecelerin kendisini kullanır.

## Precision@k, recall@k ve hit rate

Listenin sadece ilk $k$ sonucuna bakıp [confusion matrix](#confusion) metriklerini orada hesaplarız:

$$\text{P@}k = \frac{\text{ilk } k \text{ sonuçtaki ilgili sayısı}}{k}, \qquad \text{R@}k = \frac{\text{ilk } k \text{ sonuçtaki ilgili sayısı}}{\text{toplam ilgili sayısı}}$$

**Terimler:**
- $k$: kullanıcının baktığı varsayılan sonuç sayısı; ekranın ilk satırı, ilk sayfa ya da öneri satırının uzunluğu. Örnekte 3.
- İlk $k$ sonuçtaki ilgili sayısı: örnekte ilk 3 sonucun 2'si ilgili (elmalı yulaf ve hurmalı toplar).
- Toplam ilgili sayısı: katalogdaki bütün ilgili öğeler, listede görünmeyenler dahil; örnekte 5.
- Örnekte P@3 $= 2/3 = 0{,}667$, R@3 $= 2/5 = 0{,}40$. Listenin tamamında P@8 $= 4/8 = 0{,}50$, R@8 $= 4/5 = 0{,}80$.

**Hit rate@k** (isabet oranı), ilk $k$ sonuçta **en az bir** ilgili öğe olup olmadığını sorar: varsa 1, yoksa 0. Birçok kullanıcı ya da sorgu üzerinden ortalaması, "kullanıcıların yüzde kaçı listede işine yarar en az bir şey gördü?" sorusunu cevaplar. Öneri sistemlerinde kullanıcı başına sadece bir "doğru" öğe saklanarak yapılan değerlendirmelerde çok kullanılır.

Bu üç metriğin ortak eksiği, ilk $k$'nın **içindeki** sırayı görmemeleridir: ilgili iki tarifin 1. ve 2. sırada ya da 2. ve 3. sırada olması P@3'ü değiştirmez.

**Kısaca:** precision@k ilk k sonucun ne kadarının ilgili olduğunu, recall@k ilgililerin ne kadarının ilk k'ya girdiğini, hit rate ilk k'da en az bir ilgili olup olmadığını ölçer; hiçbiri ilk k'nın içindeki sırayı görmez.

## MRR: ilk doğru cevap nerede?

Bazı aramalarda kullanıcının tek bir doğru cevaba ihtiyacı vardır: bir şirketin web sitesi, bir sorunun yanıtı, bir ürünün kodu. Burada önemli olan, **ilk** ilgili sonucun ne kadar yukarıda olduğudur. **Reciprocal rank** (RR), ilk ilgili sonucun sırasının tersidir; **MRR** (mean reciprocal rank), bunun sorgular üzerinden ortalamasıdır:

$$\text{MRR} = \frac{1}{|Q|}\sum_{q \in Q} \frac{1}{\text{sıra}_q}$$

**Terimler:**
- $Q$: değerlendirilen sorgular (ya da kullanıcılar) kümesi, $|Q|$ sayısı.
- $\text{sıra}_q$: sorgu $q$'da ilk ilgili sonucun sırası. Hiç ilgili sonuç yoksa terim 0 sayılır.
- $1/\text{sıra}_q$: ilk ilgili sonuç 1. sıradaysa 1, 2. sıradaysa 0,5, 3. sıradaysa 0,333, 10. sıradaysa 0,1.

**Örnek: üç arama.** Tarif aramasında ilk sonuç ilgili: RR 1. İkinci bir arama ("glutensiz kahvaltı") ilk ilgili sonucu 3. sırada gösteriyor: RR 0,333. Üçüncü bir aramada ("15 dakikalık akşam yemeği") ilk sonuç ilgili: RR 1. MRR $= (1 + 0{,}333 + 1)/3 = 0{,}778$.

MRR basit ve sezgiseldir ama ilk ilgili sonuçtan sonrasına hiç bakmaz: ilk sonuç ilgiliyse geri kalan 9 sonucun hepsi ilgisiz olsa bile RR 1'dir. Birden çok iyi sonucun önemli olduğu durumlarda yetersizdir.

**Kısaca:** MRR ilk ilgili sonucun sırasının tersinin ortalamasıdır; tek bir doğru cevabın arandığı durumlar için uygundur, gerisini görmez.

## MAP: bütün ilgili sonuçların ortalama precision'ı

**Average precision** (AP), her ilgili sonucun bulunduğu sırada precision'ı hesaplayıp bunların ortalamasını alır. [PR eğrisi sayfasındaki](#roc-pr) AP'nin sıralama versiyonudur. **MAP** (mean average precision) AP'nin sorgular üzerinden ortalamasıdır.

$$\text{AP} = \frac{1}{\text{toplam ilgili}}\sum_{i=1}^{n} \text{P@}i \cdot \text{rel}_i, \qquad \text{MAP} = \frac{1}{|Q|}\sum_{q \in Q} \text{AP}_q$$

**Terimler:**
- $n$: listenin uzunluğu; örnekte 8.
- $\text{rel}_i$: $i$. sıradaki sonuç ilgiliyse 1, değilse 0. Böylece sadece ilgili sonuçların bulunduğu sıralardaki precision toplanır.
- $\text{P@}i$: o sıraya kadarki precision.
- Toplam ilgili: katalogdaki bütün ilgili öğeler (örnekte 5). Bazı kaynaklar ve kütüphaneler burada sadece listede bulunan ilgilileri sayar; o zaman listede görünmeyen ilgili tarif cezalandırılmaz.

**Örnekte** ilgili sonuçlar 1., 3., 5. ve 8. sıralarda. Bu sıralardaki precision değerleri $1/1 = 1$, $2/3 = 0{,}667$, $3/5 = 0{,}60$ ve $4/8 = 0{,}50$. Toplamları 2,767; 5 ilgili olduğu için AP $= 0{,}553$. Listede bulunmayan ilgili tarif paydada kaldığı için AP'yi düşürür: bulunamayan bir ilgili, sonsuz uzaklıkta bulunmuş gibi sayılır. Murphy'nin kitabındaki küçük örnekte (ilgililik 1, 0, 1, 0, 1) AP $(1 + 2/3 + 3/5)/3 \approx 0{,}76$'dır; yapı aynıdır.

Üç arama için: tarif araması 0,553; glutensiz kahvaltı (2 ilgili, 3. ve 6. sıralarda) $(1/3 + 2/6)/2 = 0{,}333$; akşam yemeği (2 ilgili, 1. ve 2. sıralarda) 1. MAP $= (0{,}553 + 0{,}333 + 1)/3 = 0{,}629$.

**Kısaca:** AP her ilgili sonucun bulunduğu sıradaki precision'ın ortalamasıdır, bütün ilgilileri ve sıralarını hesaba katar; MAP bunun sorgular üzerinden ortalamasıdır.

## DCG ve NDCG: dereceli ilgililik

Şimdiye kadarki metrikler bir sonucu sadece "ilgili" ya da "ilgisiz" saydı. Oysa tam aranan tarif (derece 3) ile kısmen uygun bir tarif (derece 1) aynı değerde değildir. **DCG** (discounted cumulative gain, indirimli birikimli kazanç), her sonucun derecesini bir **kazanç** sayar ve sırası aşağı indikçe bu kazancı bir **indirimle** küçültür. **NDCG**, DCG'yi aynı listenin en iyi sıralamasının DCG'sine (IDCG) bölerek 0 ile 1 arasına getirir (Järvelin ve Kekäläinen, 2002).

$$\text{DCG@}k = \sum_{i=1}^{k} \frac{\text{rel}_i}{\log_2(i + 1)}, \qquad \text{NDCG@}k = \frac{\text{DCG@}k}{\text{IDCG@}k}$$

**Terimler:**
- $\text{rel}_i$: $i$. sıradaki sonucun derecesi (0 ile 3 arası); kazanç budur.
- $1/\log_2(i + 1)$: indirim. 1. sırada 1, 2. sırada 0,631, 3. sırada 0,5, 5. sırada 0,387, 8. sırada 0,315. Logaritma yavaş büyüdüğü için indirim yumuşaktır: 8. sıradaki bir sonuç hâlâ 1. sıradakinin üçte biri kadar değerlidir.
- $\text{IDCG@}k$: ideal DCG, yani bütün ilgili öğeler (katalogdakiler dahil) dereceye göre büyükten küçüğe sıralansaydı elde edilecek DCG.
- NDCG: 0 ile 1 arası; 1 kusursuz sıralamadır.

**Örnekte** ilk 3 sonucun katkıları: $3/1 = 3$, $0$, $2/2 = 1$; DCG@3 $= 4{,}0$. İdeal sıralama 3, 2, 2, 1, 1 olurdu ve ilk üçü $3 + 2/1{,}585 + 2/2 = 5{,}262$ verirdi. NDCG@3 $= 4{,}0/5{,}262 = 0{,}760$. Listenin tamamı için DCG@8 $= 3 + 1 + 0{,}387 + 0{,}631 = 5{,}018$, IDCG@8 $= 6{,}079$, NDCG@8 $= 0{,}825$.

**Kaynaklar NDCG'yi farklı tanımlar ve sonuçlar değişir.** Üç fark yaygındır:

1. **Kazanç:** yukarıdaki tanım derecenin kendisini kullanır (doğrusal kazanç; scikit-learn'ün `ndcg_score` fonksiyonu da böyledir). Burges ve arkadaşlarının (2005) arama motoru çalışmalarından yayılan tanım ise $2^{\text{rel}_i} - 1$ kullanır; bu, yüksek dereceleri çok daha fazla ödüllendirir (derece 3 = 7 puan, derece 1 = 1 puan). Örnekte bu tanımla NDCG@3 0,818, NDCG@8 0,877 olur.
2. **İndirim:** Murphy'nin kitabındaki tanım ilk sonucu indirimsiz alır ve sonrakileri $\log_2 i$ ile böler; 2. sıra burada hiç indirim almaz. Bu tanımla örnekteki NDCG@8 0,745 olur.
3. **İdeal liste:** IDCG katalogdaki bütün ilgili öğelerle mi, yoksa sadece gösterilen listedeki öğelerle mi hesaplanıyor? scikit-learn'ün `ndcg_score` fonksiyonu sadece verilen listeyi bilir; listede olmayan ilgili tarifi göremediği için örnekte NDCG@8'i 0,825 yerine 0,881 verir.

Aynı sistemin NDCG'si bu üç seçime göre 0,745 ile 0,881 arasında değişebilir. İki sistemi karşılaştırırken aynı tanımı kullanmak ve raporda hangisinin kullanıldığını yazmak şarttır.

**Kısaca:** NDCG dereceli ilgililiği ve sırayı birlikte değerlendirir, ideal sıralamaya göre normalleştirilir; kazanç, indirim ve ideal liste tanımı kaynaklar arasında farklıdır ve sonucu belirgin biçimde değiştirir.

## Simülasyon: listeyi yeniden sırala

<!-- sim -->

**Simülasyon nasıl okunur?** Soldaki tabloda tarifler gösterildikleri sırayla listelenir; renkli kutudaki sayı ilgililik derecesidir (koyu yeşil 3, açık gri 0). Ok tuşlarıyla bir tarifi yukarı ya da aşağı taşıyabilirsin; turuncu kesikli çizgi ilk $k$ sonucun sınırıdır. Sağdaki grafikte yatay eksen sıra, dikey eksen her sonucun DCG'ye katkısıdır (derece çarpı indirim). Renkli çubuklar gerçek katkılardır, gri kesikli çerçeveler indirim olmasaydı alınacak katkıyı, aradaki boşluk indirim yüzünden kaybedileni gösterir; turuncu eğri derecesi 3 olan bir sonucun her sırada ne kadar katkı vereceğidir. Kutucuklar seçili $k$ için precision ve recall'u, RR'yi, AP'yi ve NDCG'yi gösterir.

Başlangıç sıralamasında P@3 0,667, RR 1, AP 0,553, NDCG@3 0,760. "En iyi sıralama" düğmesi NDCG@8'i 0,937'ye taşır ama 1'e ulaştıramaz, çünkü katalogdaki bir ilgili tarif listede yok; AP de aynı nedenle 0,80'de kalır. Sütlacı birinci sıraya taşıyınca RR 0,5'e düşer; P@8 ve R@8 ise değişmez, çünkü listenin içindeki düzene bakmazlar. Derecesi 3 olan elmalı yulafı derecesi 2 olan bir tariften sonraya alınca P, R, RR ve AP neredeyse hiç değişmezken NDCG düşer: dereceler arasındaki farkı sadece NDCG görür.

## Öneri sistemlerinde çevrimdışı değerlendirme

Arama motorlarında ilgililik dereceleri genellikle insanlar tarafından verilir. Öneri sistemlerinde ise "ilgili" öğeler kullanıcının **gelecekte** etkileşimde bulunduğu öğelerdir: geçmiş veriyle eğitilen model, saklanan dönemdeki dinlemeleri, tıklamaları ya da satın almaları ne kadar iyi tahmin ediyor? Python bölümündeki deney bunu bir podcast uygulamasında yapıyor: 2.000 dinleyici, 500 program, her dinleyicinin dinlediklerinin %20'si test için saklandı. Üç öneri yöntemi karşılaştırıldı.

| Yöntem | HR@10 | P@10 | R@10 | MRR | MAP@10 | NDCG@10 | Kapsama | Yenilik |
|---|---|---|---|---|---|---|---|---|
| Rastgele | 0,121 | 0,013 | 0,021 | 0,038 | 0,007 | 0,018 | 1,00 | 4,98 |
| En popüler | 0,473 | 0,064 | 0,114 | 0,173 | 0,042 | 0,094 | 0,04 | 2,41 |
| Zevk modeli | 0,860 | 0,245 | 0,390 | 0,638 | 0,266 | 0,403 | 0,99 | 3,98 |

Tablo nasıl okunur: ilk altı sütun ranking metrikleridir, yüksek değer iyidir. **Kapsama** (catalogue coverage), en az bir kullanıcıya önerilen programların kataloğa oranıdır. **Yenilik** (novelty), önerilen programların ne kadar az bilindiğini ölçer: popülerliğin negatif logaritması; büyük değer, kullanıcıya daha az bilinen şeylerin önerildiği anlamına gelir.

"En popüler" yöntemi, herkese aynı 10 programı (dinlemedikleri arasından) önerir. Kullanıcıların yarısına yakınına işe yarar en az bir şey gösterir (HR 0,473), ama kataloğun sadece %4'ünü kullanır ve hep bilinen şeyleri önerir. Zevk modeli bütün ranking metriklerinde açık ara önde ve kataloğun %99'unu kullanıyor. Rastgele öneri en yüksek kapsamaya ve yeniliğe sahip ama işe yaramıyor: bu iki ölçü tek başına bir hedef değil, ranking metriklerinin **yanında** okunması gereken dengelerdir.

**Çevrimdışı skorların sınırları.** Kaminskas ve Bridge (2016) ve öneri sistemleri literatürü üç uyarıyı tekrarlar. Birincisi, geçmiş veri mevcut sistemin önerdikleriyle şekillenmiştir: kullanıcılar sadece gösterilenleri dinleyebilmiştir; yeni bir modelin önerdiği ama kimsenin görmediği iyi bir program "ilgisiz" sayılır. İkincisi, popülerlik yanlılığı: popüler öğeler testte de çok görüldüğü için popülerliğe yaslanan modeller çevrimdışı ölçümde olduğundan iyi görünür. Üçüncüsü, kullanıcının asıl tepkisi (ne kadar dinledi, geri geldi mi) çevrimdışı ölçülemez. Bu yüzden çevrimdışı metrikler aday modelleri elemek için kullanılır, son karar [A/B testiyle](#ab-testi) verilir.

**Ranking metrikleri neden doğrudan optimize edilmez?** Murphy'nin belirttiği gibi, bu metrikler sıralamaya bağlı olduğu için modelin parametrelerine göre türevlenemez: bir skoru biraz değiştirmek ya sıralamayı hiç değiştirmez ya da sıçramalı biçimde değiştirir. Bu yüzden modeller türevlenebilir **vekil kayıplarla** eğitilir: tek tek öğelerin ilgililiğini tahmin eden noktasal (pointwise), iki öğeden hangisinin üstte olması gerektiğini öğrenen ikili (pairwise, örneğin RankNet) ya da bütün listeyi dikkate alan listesel (listwise) kayıplar. LambdaMART gibi yöntemler, ikili kayıpların gradyanlarını her çift değiştirildiğinde NDCG'nin ne kadar değişeceğiyle ağırlıklandırır. LightGBM ve XGBoost'un `lambdarank` amaç fonksiyonu bu yaklaşımı kullanır.

**Kısaca:** öneri sistemlerinde ranking metrikleri saklanan gelecek etkileşimlerle hesaplanır, kapsama ve yenilikle birlikte okunur; çevrimdışı skorlar mevcut sistemin ve popülerliğin yanlılığını taşır, son karar A/B testiyle verilir.

## Hangi metrik ne zaman?

| Durum | Uygun metrik |
|---|---|
| Kullanıcı tek bir doğru cevap arıyor (navigasyon araması, soru-cevap) | MRR, hit rate@1 ya da @3 |
| Birden çok ilgili sonuç var ve hepsi eşit değerde | MAP, precision@k, recall@k |
| İlgililik dereceli (tam uygun, kısmen uygun) | NDCG@k |
| Ekran sabit sayıda öğe gösteriyor (10'luk satır) | @k versiyonları, k = ekrandaki öğe sayısı |
| Kullanıcı başına tek bir saklanmış öğe var | Hit rate@k, MRR |
| Katalog sağlığı ve keşif önemli | Ranking metriklerinin yanında kapsama, yenilik, çeşitlilik |

## Python ile

Kod önce metrikleri sıfırdan yazıp tarif örneğindeki sayıları doğruluyor, sonra sentetik bir podcast uygulamasında üç öneri yöntemini karşılaştırıyor. Veri, her dinleyicinin ve her programın gizli "zevk" vektörleriyle ve programların popülerliğiyle üretiliyor; zevk modeli bu vektörleri gürültülü biçimde biliyor.

```python
import numpy as np, pandas as pd

def precision_at_k(rec, rel, k): return len(set(rec[:k]) & rel) / k
def recall_at_k(rec, rel, k): return len(set(rec[:k]) & rel) / len(rel)
def rr(rec, rel): return next((1 / (i + 1) for i, x in enumerate(rec) if x in rel), 0.0)
def ap_at_k(rec, rel, k):
    hits, s = 0, 0.0
    for i, x in enumerate(rec[:k]):
        if x in rel:
            hits += 1; s += hits / (i + 1)
    return s / min(len(rel), k)
def ndcg_at_k(rec, grade, k):                      # grade: öğe -> derece (yoksa 0)
    gains = np.array([grade.get(x, 0) for x in rec[:k]], float)
    disc = 1 / np.log2(np.arange(2, k + 2))
    ideal = np.sort(np.array(list(grade.values()), float))[::-1][:k]
    return (gains * disc[:len(gains)]).sum() / (ideal * disc[:len(ideal)]).sum()

# 1) El örneği: tek bir tarif araması, dereceler 0-3, katalogda 5 ilgili tarif
ranked = ["r1", "r2", "r3", "r4", "r5", "r6", "r7", "r8"]
grade = {"r1": 3, "r3": 2, "r5": 1, "r8": 2, "r9": 1}            # r9 ilgili ama listede gösterilmedi
rel = set(grade)
res = {"P@3": precision_at_k(ranked, rel, 3), "R@3": recall_at_k(ranked, rel, 3), "RR": rr(ranked, rel),
       "AP@8": ap_at_k(ranked, rel, 8), "NDCG@3": ndcg_at_k(ranked, grade, 3), "NDCG@8": ndcg_at_k(ranked, grade, 8)}
print({key: round(float(v), 3) for key, v in res.items()})

# 2) Podcast uygulaması: 2.000 dinleyici, 500 program; üç öneri yöntemini çevrimdışı karşılaştırmak
rng = np.random.default_rng(3)
U, I, d = 2000, 500, 8
pop = rng.zipf(1.6, I).clip(max=200).astype(float)                     # birkaç program çok popüler
uf, itf = rng.normal(size=(U, d)), rng.normal(size=(I, d))
affinity = uf @ itf.T + 0.6 * np.log(pop)                              # zevk + popülerlik
listened = affinity + rng.gumbel(size=(U, I)) > np.quantile(affinity, 0.97)   # yaklaşık %3 dinlenmiş
train = listened & (rng.random((U, I)) < 0.8)                          # geçmişin %80'i eğitim için
test = listened & ~train                                                # tahmin edilecek saklanan dinlemeler
users = np.where(test.sum(1) > 0)[0]
k = 10
recs = {
    "random": lambda u: rng.permutation(I),
    "most popular": lambda u: np.argsort(-train.sum(0)),
    "taste model": lambda u: np.argsort(-(uf[u] @ itf.T + 0.6 * np.log(pop) + rng.normal(0, 1.5, I))),
}
item_pop = train.mean(0)
rows = []
for name, f in recs.items():
    m, shown = [], set()
    for u in users:
        ranked = [i for i in f(u) if not train[u, i]][:k]                # dinlediğini bir daha önerme
        rel_u = set(np.where(test[u])[0])
        shown |= set(ranked)
        m.append((len(set(ranked) & rel_u) > 0, precision_at_k(ranked, rel_u, k), recall_at_k(ranked, rel_u, k),
                  rr(ranked, rel_u), ap_at_k(ranked, rel_u, k), ndcg_at_k(ranked, {i: 1 for i in rel_u}, k),
                  np.mean(-np.log2(item_pop[ranked] + 1e-6))))
    m = np.array(m, float).mean(0)
    rows.append(dict(model=name, HR=m[0], **{"P@10": m[1], "R@10": m[2], "MRR": m[3], "MAP@10": m[4],
                     "NDCG@10": m[5]}, coverage=len(shown) / I, novelty=m[6]))
print(f"users evaluated: {len(users)}")
print(pd.DataFrame(rows).round(3).to_string(index=False))
```

Çıktı:

```
{'P@3': 0.667, 'R@3': 0.4, 'RR': 1.0, 'AP@8': 0.553, 'NDCG@3': 0.76, 'NDCG@8': 0.825}
users evaluated: 1943
       model    HR  P@10  R@10   MRR  MAP@10  NDCG@10  coverage  novelty
      random 0.121 0.013 0.021 0.038   0.007    0.018      1.00    4.981
most popular 0.473 0.064 0.114 0.173   0.042    0.094      0.04    2.414
 taste model 0.860 0.245 0.390 0.638   0.266    0.403      0.99    3.975
```

Kodun önemli noktaları: öneri listesinden kullanıcının eğitim döneminde dinlediği programlar çıkarıldı, yoksa model zaten bilinen şeyleri önerip yüksek skor alırdı. Bu kodda MAP@10 paydası $\min(\text{toplam ilgili}, k)$'dır; bu, listede en fazla $k$ ilgili gösterilebileceği için yaygın bir uyarlamadır ve el örneğindeki "toplam ilgili" tanımından farklıdır. Dinlemeler ikili olduğu için NDCG'de bütün ilgililere derece 1 verildi. Gerçek projelerde bu fonksiyonlar `scikit-learn` (`ndcg_score`, `top_k_accuracy_score`), `ranx` ya da `recmetrics` gibi kütüphanelerden alınabilir; ama yukarıda görüldüğü gibi tanımların ince farklarını bilmek gerekir.

## Sık görülen sorunlar ve nasıl çözülür?

**Farklı NDCG tanımlarıyla karşılaştırma yapmak.** Kazanç, indirim ve ideal liste seçimi aynı sistemin NDCG'sini 0,745 ile 0,881 arasında oynattı. *Çözüm:* bütün sistemleri aynı kodla değerlendirmek ve kullanılan tanımı raporlamak.

**Sadece listede görünen ilgilileri saymak.** IDCG ya da AP paydası sadece listedeki ilgililerle hesaplanırsa, ilgili öğeleri hiç getiremeyen sistem cezalandırılmaz. *Çözüm:* mümkünse katalogdaki bütün ilgili öğeleri bilen bir değerlendirme kümesi kullanmak; değilse bu sınırlamayı raporda yazmak.

**Kullanıcının zaten bildiği öğeleri önermek.** Eğitim döneminde etkileşilen öğeler önerilerde kalırsa skorlar şişer. *Çözüm:* bilinen öğeleri listeden çıkarmak ya da açıkça "tekrar öneri" senaryosunu ayrı değerlendirmek.

**Rastgele bölme ile zamanı karıştırmak.** Etkileşimler rastgele bölünürse model geleceği görerek geçmişi tahmin eder. *Çözüm:* zamana göre bölmek (belirli bir tarihten sonraki etkileşimleri saklamak); [zaman serisi backtest](#ts-backtest) mantığı burada da geçerlidir.

**Popülerlik yanlılığı.** Testte popüler öğeler çok görüldüğü için en popüler listesi bile iyi görünür ve popüler öğelere yaslanan modeller ödüllendirilir. *Çözüm:* her zaman "en popüler" taban çizgisini tabloya koymak; kapsama ve yenilikle birlikte okumak; gerekirse popülerliğe göre ağırlıklandırılmış (ters eğilim skorlu) metrikler kullanmak.

**Çevrimdışı skoru nihai karar saymak.** Çevrimdışı iyileşme canlıda her zaman görülmez. *Çözüm:* çevrimdışı metrikleri eleme için kullanmak, son kararı kullanıcı davranışını ölçen bir A/B testiyle vermek.

**Az sayıda sorguyla karar vermek.** 20 sorguluk bir değerlendirmede MRR'deki 0,05'lik fark şans olabilir. *Çözüm:* sorgu ya da kullanıcı düzeyinde bootstrap güven aralığı, eşleştirilmiş testler (aynı sorgularda iki sistemin farkı).

**Kısaca:** ranking metriklerinin sık sorunları tanım farkları, eksik ilgili öğeler, bilinen öğeleri önermek, zamana aykırı bölme, popülerlik yanlılığı, çevrimdışı skora fazla güvenmek ve az sorguyla karar vermektir.

## Kendini sına

<details><summary>1. İlgililik dizisi 0, 0, 1, 0, 1 (toplam 2 ilgili). RR, P@3, R@3 ve AP nedir?</summary>

RR $= 1/3 = 0{,}333$. P@3 $= 1/3$. R@3 $= 1/2$. AP: ilgililer 3. ve 5. sırada, precision değerleri $1/3$ ve $2/5$; AP $= (0{,}333 + 0{,}4)/2 = 0{,}367$.
</details>

<details><summary>2. İki sistemin P@5'i aynı. Biri ilgili sonuçları 1-2-3. sıralarda, diğeri 3-4-5. sıralarda gösteriyor. Hangi metrikler farkı görür?</summary>

P@5 ve R@5 görmez. MRR (1'e karşı 0,333), AP ve NDCG görür; hepsi ilk sistemi daha iyi bulur.
</details>

<details><summary>3. Dereceler 2, 0, 1 olan bir liste için DCG@3'ü doğrusal kazançla hesapla.</summary>

$2/1 + 0/1{,}585 + 1/2 = 2{,}5$.
</details>

<details><summary>4. Bir haber uygulamasında kullanıcının gerçekten okuduğu tek haber saklanarak değerlendirme yapılıyor. Hangi metrikler anlamlıdır?</summary>

Kullanıcı başına tek ilgili öğe olduğu için hit rate@k ve MRR doğal seçimlerdir; NDCG@k de kullanılabilir (tek ilgilide $1/\log_2(\text{sıra}+1)$'e eşittir). Precision@k en fazla $1/k$ olabileceği için yorumu zordur.
</details>

<details><summary>5. Bir öneri modeli bütün ranking metriklerinde "en popüler" listesini geçiyor ama kapsaması %3. Ne düşünmeli?</summary>

Model büyük olasılıkla popüler öğelerin küçük bir alt kümesine yaslanıyor; katalogdaki öğelerin çoğu hiç önerilmiyor. Bu, kısa vadede iyi skor ama uzun vadede keşif eksikliği ve satıcı ya da içerik üreticileri için dengesizlik demektir. Yenilik ve çeşitlilik ölçüleri eklenmeli, çevrimdışı popülerlik yanlılığı kontrol edilmeli ve sonuç bir A/B testiyle doğrulanmalıdır.
</details>

<details><summary>6. Ranking metrikleri neden doğrudan gradyan inişiyle optimize edilemez?</summary>

Metrikler sıralamaya bağlıdır; skorlardaki küçük bir değişiklik ya sıralamayı hiç değiştirmez (gradyan sıfır) ya da iki öğenin yer değiştirmesiyle sıçramalı biçimde değiştirir (türev yok). Bu yüzden modeller türevlenebilir vekil kayıplarla (pointwise, pairwise, listwise; örneğin LambdaRank) eğitilir.
</details>

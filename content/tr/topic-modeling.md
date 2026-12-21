## Bu konu neden var?

Bir bankaya her ay binlerce şikâyet metni gelir; bir şirketin müşteri anketinde yüzlerce açık uçlu cevap birikir; bir haber sitesi her gün yüzlerce makale yayımlar. Bunları tek tek okumak mümkün değildir, ama "insanlar en çok neden bahsediyor?" sorusu önemlidir. **Topic modeling**, büyük bir metin koleksiyonunda (corpus) tekrar eden temaları etiket kullanmadan bulan ve her belgenin bu temalardan hangilerini ne oranda içerdiğini çıkaran unsupervised learning yöntemlerinin genel adıdır. Bulunan her **topic**, birlikte geçme eğiliminde olan kelimelerin bir listesidir; örneğin "kart, aidat, ücret, iade" bir konu, "uygulama, şifre, giriş, hata" başka bir konu olabilir.

Topic modeling'in iki temel kullanımı vardır. **Keşif**: koleksiyonda hangi temaların olduğunu ve zaman içinde nasıl değiştiğini görmek (örneğin bir güncellemeden sonra "uygulama hatası" şikâyetlerinin artması). **Özellik çıkarma**: her belgenin konu oranlarını başka bir modelde girdi olarak kullanmak (örneğin şikâyet metninin konu oranlarını bir churn ya da şikâyet tekrarı modeline eklemek).

**Kısaca:** topic modeling, etiketsiz metin koleksiyonlarında birlikte geçen kelime gruplarını (konuları) ve her belgenin konu karışımını bulur.

## Temel fikir: belge bir konu karışımıdır

Topic modeling metni **bag-of-words** olarak ele alır: kelimelerin sırası atılır, yalnızca hangi kelimenin kaç kez geçtiği tutulur. Böylece koleksiyon bir **document-term matrix** olur: satırlar belgeler, sütunlar kelimeler, hücreler kelime sayılarıdır. Bu matris çok büyük ve çok seyrektir.

Topic modeling bu matrisi iki küçük matrisin çarpımı olarak açıklamaya çalışır. Her **konu**, sözlükteki kelimeler üzerinde bir olasılık dağılımıdır ($\phi_k$). Her **belge**, konular üzerinde bir olasılık dağılımıdır ($\theta_d$). Bir belgede bir kelimenin görülme olasılığı, belgenin konu oranlarıyla konuların kelime olasılıklarının ağırlıklı toplamıdır:

$$P(w \mid d) = \sum_{k=1}^{K} \theta_{d,k}\,\phi_{k,w}$$

**Terimler:**
- $K$: konu sayısı; kullanıcı seçer.
- $\theta_{d,k}$: $d$ belgesinin ne kadarının $k$ konusundan oluştuğu; bir belgenin konu oranları toplamı 1'dir.
- $\phi_{k,w}$: $k$ konusunda $w$ kelimesinin olasılığı; bir konunun kelime olasılıkları toplamı 1'dir.

Bu, document-term matrix'in bir **matrix factorization**'ıdır: (belge × kelime) ≈ (belge × konu) × (konu × kelime). Aynı fikrin üç ünlü biçimi vardır. **LSA (latent semantic analysis)** bu ayrıştırmayı SVD ile yapar ([matris ayrıştırma](#matris-ayristirma)); sonuçta negatif değerler çıkabildiği için konuları yorumlamak zordur. **NMF (non-negative matrix factorization)** bütün değerleri negatif olmamaya zorlar ve genellikle TF-IDF matrisine uygulanır; konular toplamsal parçalar olarak yorumlanabilir. **LDA** ise aynı yapıyı olasılıksal bir üretim modeli olarak kurar ve önsel dağılımlar ekler.

**Kısaca:** her konu bir kelime dağılımı, her belge bir konu dağılımıdır; topic modeling document-term matrix'i bu iki dağılımın çarpımına ayırır.

## LDA: üretim hikâyesi

**LDA (latent Dirichlet allocation)**, Blei, Ng ve Jordan'ın (2003) önerdiği, her belgenin bir konu karışımından, her kelimenin de seçilen konunun kelime dağılımından üretildiğini varsayan olasılıksal bir modeldir. LDA'yı anlamanın en kolay yolu, verinin nasıl üretildiğini varsaydığı hikâyeyi adım adım izlemektir:

```mermaid
flowchart LR
  A["Her konu k için<br/>kelime dağılımı φk ~ Dirichlet(β)"] --> C
  B["Her belge d için<br/>konu oranları θd ~ Dirichlet(α)"] --> C
  C["Belgedeki her kelime için:<br/>1. konu seç: z ~ θd<br/>2. kelime seç: w ~ φz"] --> D["Gözlenen kelimeler"]
```

Örneğin bir şikâyet belgesinin konu oranları %70 "kart ücreti", %30 "mobil uygulama" olsun. Her kelime için önce bu oranlarla bir konu seçilir, sonra o konunun kelime dağılımından bir kelime çekilir. Biz yalnızca son adımın sonucunu, yani kelimeleri görürüz. LDA'nın işi tersini yapmaktır: gözlenen kelimelerden konu dağılımlarını ($\phi$), belge oranlarını ($\theta$) ve her kelimenin hangi konudan geldiğini ($z$) tahmin etmek.

### Dirichlet önseli ve α'nın anlamı

**Dirichlet dağılımı**, toplamı 1 olan olasılık vektörleri üzerinde bir dağılımdır; yani bir "olasılık dağılımlarının dağılımı"dır. Parametresi α, üretilen vektörlerin ne kadar seyrek olacağını belirler:

| α değeri | Üretilen konu oranları | Yorum |
|---|---|---|
| Küçük (ör. 0,05) | (0,96; 0,02; 0,01; 0,01) gibi | Her belge neredeyse tek bir konudan oluşur |
| 1 | Simplex üzerinde düzgün | Her karışım eşit olasılıklı |
| Büyük (ör. 5) | (0,26; 0,24; 0,25; 0,25) gibi | Her belge bütün konuları eşit ölçüde içerir |

β (bazı kaynaklarda η) aynı rolü konuların kelime dağılımı için oynar: küçük β, her konunun az sayıda kelimeye yoğunlaştığı keskin konular üretir. Kısa metinlerde (tweet, kısa şikâyet) küçük α uygundur, çünkü kısa bir metin genellikle tek bir konudan bahseder.

**Kısaca:** LDA her belgenin bir konu karışımından, her kelimenin bir konudan üretildiğini varsayar; α belgelerin kaç konuya yayıldığını, β konuların kaç kelimeye yayıldığını belirler.

## LDA'nın öğrenilmesi: collapsed Gibbs sampling

Gözlenen kelimeler verildiğinde gizli değişkenlerin sonsal dağılımı doğrudan hesaplanamaz, bu yüzden yaklaşık yöntemler kullanılır. En sezgisel olanı Griffiths ve Steyvers'ın (2004) **collapsed Gibbs sampling** yöntemidir. Bütün kelimelere rastgele birer konu atanarak başlanır. Sonra her kelime sırayla ele alınır: kelimenin mevcut ataması sayımlardan çıkarılır ve yeni konusu şu olasılıkla yeniden çekilir:

$$P(z_i = k \mid \text{diğer atamalar}) \;\propto\; \underbrace{(n_{d,k} + \alpha)}_{\text{belge bu konuyu ne kadar kullanıyor}} \times \underbrace{\frac{n_{k,w} + \beta}{n_k + V\beta}}_{\text{bu konu bu kelimeyi ne kadar kullanıyor}}$$

**Terimler:**
- $n_{d,k}$: $d$ belgesinde (bu kelime hariç) $k$ konusuna atanmış kelime sayısı.
- $n_{k,w}$: bütün koleksiyonda $w$ kelimesinin $k$ konusuna atanma sayısı.
- $n_k$: $k$ konusuna atanmış toplam kelime sayısı; $V$ sözlük büyüklüğü.
- "Collapsed": $\theta$ ve $\phi$ integralle modelden çıkarılmıştır; yalnızca atamalar ($z$) örneklenir.

Bu formül LDA'nın neden işe yaradığını gösterir: bir kelime, belgesinde zaten çok kullanılan **ve** o kelimeyi zaten çok içeren konulara çekilir. Birlikte geçen kelimeler böylece zamanla aynı konuda toplanır.

### Çözümlü örnek: tek bir Gibbs adımı

Bir şikâyet belgesinde "aidat" kelimesinin konusu yeniden örnekleniyor olsun. İki konu var, α = 0,5, β = 0,1 ve sözlükte 6 kelime var. Sayımlar (bu kelime hariç) şöyle:

| | Konu 1 | Konu 2 |
|---|---|---|
| Belgede bu konuya atanmış kelime $n_{d,k}$ | 3 | 1 |
| "aidat" kelimesinin bu konuya atanma sayısı $n_{k,w}$ | 5 | 1 |
| Konuya atanmış toplam kelime $n_k$ | 20 | 18 |
| Belge terimi $n_{d,k} + \alpha$ | 3,5 | 1,5 |
| Kelime terimi $(n_{k,w} + \beta)/(n_k + V\beta)$ | 5,1 / 20,6 = 0,2476 | 1,1 / 18,6 = 0,0591 |
| Çarpım | 0,8665 | 0,0887 |
| **Normalleştirilmiş olasılık** | **0,907** | **0,093** |

"aidat" büyük olasılıkla Konu 1'e atanır, çünkü hem belge bu konuyu daha çok kullanıyor hem de bu konu "aidat" kelimesini zaten sık içeriyor. Ama %9,3 olasılıkla Konu 2'ye de atanabilir; bu rastgelelik zincirin yerel bir çözüme takılmasını önler.

Pratikte kütüphaneler (scikit-learn, gensim) çoğunlukla **variational Bayes** kullanır: sonsal dağılım, daha basit ve bağımsız parçalardan oluşan bir dağılımla yaklaşık olarak temsil edilir ve bu yaklaşım optimize edilir. Gibbs sampling'e göre daha hızlıdır ve online sürümüyle (Hoffman ve arkadaşları, 2010) çok büyük koleksiyonlara ölçeklenir.

**Kısaca:** collapsed Gibbs sampling her kelimenin konusunu, belgenin o konuyu ne kadar kullandığı ile konunun o kelimeyi ne kadar kullandığının çarpımına göre yeniden çeker; birlikte geçen kelimeler zamanla aynı konuda toplanır.

## Konu sayısı ve değerlendirme

Konu sayısı K kullanıcı tarafından seçilir ve sonuçları en çok etkileyen karardır. İki tür ölçü kullanılır. **Perplexity**, modelin görmediği belgelerdeki kelimeleri ne kadar iyi tahmin ettiğini ölçer; düşük perplexity daha iyi bir olasılık modeli demektir. **Topic coherence** ise bir konunun en olası kelimelerinin gerçek metinlerde birlikte geçme eğilimini ölçer. UMass coherence, bir konunun en olası kelime çiftleri için $\log\frac{D(w_i, w_j) + 1}{D(w_j)}$ değerlerini toplar; burada $D(w_i, w_j)$ iki kelimenin birlikte geçtiği belge sayısı, $D(w_j)$ ise $w_j$'nin geçtiği belge sayısıdır. Değer sıfıra yaklaştıkça konu daha tutarlıdır. NPMI tabanlı coherence ise dış bir corpus kullanabilir.

Chang ve arkadaşları (2009), insanlara konular gösterip araya karıştırılmış yabancı kelimeyi buldurdukları deneylerde, perplexity'si daha iyi modellerin insanlar için **daha az** yorumlanabilir konular üretebildiğini gösterir. Bu yüzden K seçilirken coherence'a, konuların insanlar tarafından okunup isimlendirilebilmesine ve kullanım amacına birlikte bakılır.

**Kısaca:** perplexity tahmin gücünü, coherence yorumlanabilirliği ölçer ve ikisi her zaman uyuşmaz; K seçimi sonunda insan gözüyle kontrol edilmelidir.

## Embedding tabanlı yöntemler: BERTopic

LDA bag-of-words kullandığı için kelimelerin anlamını bilmez: "şifre" ile "parola" onun için iki ayrı kelimedir ve kısa metinlerde birlikte geçme bilgisi azdır. **Embedding tabanlı topic modeling**, belgeleri önce bir dil modeliyle anlam taşıyan yoğun vektörlere (embedding) çevirir, sonra bu vektörleri kümeleyip her kümeyi bir konu olarak yorumlar. En yaygın örnek Grootendorst'un (2022) **BERTopic** yöntemidir:

```mermaid
flowchart LR
  A["Belgeler"] --> B["Embedding<br/>(sentence-transformer)"]
  B --> C["Boyut indirgeme<br/>(UMAP)"]
  C --> D["Kümeleme<br/>(HDBSCAN)"]
  D --> E["Her kümenin kelimeleri<br/>(c-TF-IDF)"]
  E --> F["Konu: en ayırt edici kelimeler"]
```

Son adımdaki **c-TF-IDF**, bir kümedeki bütün belgeleri tek bir büyük belge gibi birleştirir ve her kelimenin o kümede ne kadar ayırt edici olduğunu ölçer: $W_{t,c} = \text{tf}_{t,c} \cdot \log\left(1 + \frac{A}{f_t}\right)$. Burada $\text{tf}_{t,c}$ kelimenin kümedeki sıklığı, $f_t$ bütün kümelerdeki toplam sıklığı, $A$ ise küme başına ortalama kelime sayısıdır. Boyut indirgeme [manifold learning](#manifold), kümeleme [HDBSCAN](#hiyerarsik) sayfalarında anlatılıyor.

Embedding tabanlı yöntemlerin LDA'dan iki önemli farkı vardır. Birincisi anlamı kullanırlar; kısa metinlerde ve eş anlamlılarda çok daha iyidirler. İkincisi her belgeyi genellikle **tek bir** konuya atarlar; LDA'daki gibi bir belgenin birden fazla konunun karışımı olması doğal olarak modellenmez. HDBSCAN ayrıca hiçbir kümeye uymayan belgeleri "aykırı" (topic −1) olarak bırakır ve bu oran yüksek olabilir.

**Kısaca:** BERTopic belgeleri embedding'e çevirip kümeler ve her kümeyi c-TF-IDF ile en ayırt edici kelimeleriyle adlandırır; anlamı kullanır ama belgeleri karışım olarak değil tek konuya atar.

## Fayda, zarar ve kullanım alanları

| Yöntem | Fayda | Zarar | Ne zaman? |
|---|---|---|---|
| LDA | Belge = konu karışımı; olasılıksal ve yorumlanabilir; hafif, GPU gerektirmez | Kelime anlamını bilmez; kısa metinlerde zayıf; ön işleme (stop word, lemmatization) ve K'ye duyarlı | Uzun belgeler, birden fazla tema içeren metinler, konu oranlarını başka modele girdi yapmak |
| NMF | Hızlı, deterministik, TF-IDF ile keskin konular | Olasılıksal yorum yok; kelime anlamını bilmez | Hızlı keşif, orta uzunlukta metinler |
| BERTopic | Anlamı kullanır; kısa metinlerde ve eş anlamlılarda güçlü; K'yi kendisi bulabilir | Belgeye tek konu; embedding modeli ve hesaplama maliyeti; çok sayıda "aykırı" belge çıkabilir | Kısa metinler (şikâyet, yorum, tweet), çok dilli ya da anlam ağırlıklı koleksiyonlar |

Tipik kullanım alanları müşteri şikâyetlerinin ve çağrı merkezi notlarının temalara ayrılması, anket açık uçlu cevaplarının özetlenmesi, ürün yorumlarında öne çıkan şikâyet ve övgülerin bulunması, haber ve makale arşivlerinin düzenlenmesi ve konuların zaman içindeki değişiminin izlenmesidir.

**Kısaca:** uzun ve çok temalı metinlerde LDA, kısa ve anlam ağırlıklı metinlerde BERTopic öne çıkar; her durumda konuların insan gözüyle isimlendirilmesi gerekir.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Önsel parametre adları | Bazı kaynaklar konu-kelime önseline β, bazıları η der; scikit-learn `doc_topic_prior` ve `topic_word_prior` kullanır | Hangi parametrenin hangi dağılıma ait olduğunu kontrol et |
| K seçimi | Bazı kaynaklar perplexity'yi, Chang ve arkadaşları ile sonraki çalışmalar coherence ve insan değerlendirmesini önerir | Coherence'la aday K'leri daralt, sonra konuları oku |
| Ön işleme | LDA için stop word temizleme ve lemmatization şart sayılır; BERTopic belgelerin olduğu gibi verilmesini önerir | Yöntemine göre ön işle; BERTopic'te temizliği yalnızca c-TF-IDF adımına uygula |
| Coherence ölçüsü | UMass, UCI, NPMI ve C_v farklı değer aralıkları verir | Aynı ölçüyle karşılaştır; mutlak değeri değil sıralamayı yorumla |

**Kısaca:** parametre adları, K seçim ölçütü, ön işleme ve coherence ölçüsü kaynaktan kaynağa değişir.

## Simülasyon: LDA'nın konuları geri bulması

Simülasyon, Griffiths ve Steyvers'ın klasik "çubuk" deneyini canlandırıyor: 25 kelimelik bir sözlük 5 × 5'lik bir ızgara olarak çiziliyor ve gerçek konular bu ızgaranın satırları ve sütunları. Collapsed Gibbs sampling tarayıcıda baştan çalışıyor.

<!-- sim -->

Denemeye değer birkaç şey:

- **Varsayılan ayarlar (K = 10, 150 iterasyon):** üç denemede 10 gerçek konunun 8–10'u kosinüs benzerliği 0,9'un üstünde geri bulunur.
- **İterasyonu 5'e indir:** zincir dengeye ulaşmamıştır ve hiçbir konu geri bulunamaz; ızgaralar bulanık görünür.
- **K = 6:** gerçek konu sayısından az konu istenince çubuklar birleşir ve yalnızca 1–3 konu temiz biçimde bulunur.
- **K = 14:** fazla konu istenince yine 8–9 gerçek konu bulunur, ama bazı konular dağınık ya da bölünmüş görünür.
- **β = 0,9:** konular düzleşir ve geri bulunan konu sayısı 6–7'ye iner.
- **α = 0,05:** veri her belgede birçok konuyla üretildiği hâlde model belgeleri az konuya sıkıştırmaya zorlanır; belge başına ortalama konu sayısı 3,3–3,6'dan 2,5'e düşer ve yalnızca 1–4 konu bulunur. Önselin veriye uymaması sonucu bozar.

**Kısaca:** LDA birlikte geçme bilgisinden konuları geri bulabilir; ama yeterli iterasyon, uygun K ve veriye uyan α ile β gerekir.

## Python ile

Banka müşteri şikâyetlerini taklit eden sentetik bir koleksiyon ürettik: 4 gerçek konu ("kart ücreti", "kredi başvurusu", "mobil uygulama", "şube hizmeti") ve her konuda ortak kelimeler. Dört deney yaptık: elle çözülen Gibbs adımının doğrulanması; LDA ve NMF'nin gerçek konuları ne kadar geri bulduğu; farklı K'lerde test perplexity ve UMass coherence; α'nın belge başına konu sayısına etkisi.

```python
import numpy as np, pandas as pd, warnings
from sklearn.decomposition import LatentDirichletAllocation, NMF
from sklearn.feature_extraction.text import CountVectorizer, TfidfVectorizer
warnings.filterwarnings("ignore")

# Banka müşteri şikâyetleri: 4 gerçek konu, her konu kendi kelimelerine ağırlık verir
konular = {"kart ücreti": "kart aidat ücret iade yıllık kesinti limit",
           "kredi başvurusu": "kredi başvuru faiz onay ret taksit belge",
           "mobil uygulama": "uygulama giriş şifre hata güncelleme ekran donma",
           "şube hizmeti": "şube bekleme sıra personel randevu kuyruk ilgisiz"}
ortak = "banka müşteri hizmet sorun talep işlem".split()
kel = sorted({w for v in konular.values() for w in v.split()} | set(ortak)); V = len(kel); ix = {w: i for i, w in enumerate(kel)}
phi = np.full((4, V), 0.02)
for k, v in enumerate(konular.values()):
    for w in v.split(): phi[k, ix[w]] += 1.0
    for w in ortak: phi[k, ix[w]] += 0.4
phi /= phi.sum(1, keepdims=True)
r = np.random.default_rng(0)
def belge_uret(n, alfa):
    docs, thetas = [], []
    for _ in range(n):
        th = r.dirichlet([alfa] * 4); L = r.integers(15, 40)
        z = r.choice(4, L, p=th); docs.append(" ".join(kel[r.choice(V, p=phi[k])] for k in z)); thetas.append(th)
    return docs, np.array(thetas)
docs, theta = belge_uret(1500, 0.3)

# 1) Elle örnek: collapsed Gibbs sampling'in bir adımı (K = 2, α = 0,5, β = 0,1, V = 6)
n_dk = np.array([3, 1]); n_kw = np.array([5, 1]); n_k = np.array([20, 18]); a, b, Vs = 0.5, 0.1, 6
p = (n_dk + a) * (n_kw + b) / (n_k + Vs * b)
print("1) Gibbs adımı: 'aidat' kelimesi için konu olasılıkları")
print(pd.DataFrame({"konu": [1, 2], "n_dk + α": n_dk + a, "(n_kw + β)/(n_k + Vβ)": ((n_kw + b) / (n_k + Vs * b)).round(4),
                    "çarpım": p.round(4), "olasılık": (p / p.sum()).round(3)}).to_string(index=False))

# 2) LDA ve NMF: gerçek konuları ne kadar geri buluyor?
cv = CountVectorizer(token_pattern=r"\S+"); X = cv.fit_transform(docs); voc = np.array(cv.get_feature_names_out())
lda = LatentDirichletAllocation(4, learning_method="batch", max_iter=50, random_state=0).fit(X)
tf = TfidfVectorizer(token_pattern=r"\S+").fit(docs); nmf = NMF(4, random_state=0, max_iter=500).fit(tf.transform(docs))
def eslestir(comp, voc_):
    P = np.zeros((4, V)); order = [ix[w] for w in voc_]
    P[:, order] = comp / comp.sum(1, keepdims=True)
    cos = (phi @ P.T) / np.outer(np.linalg.norm(phi, axis=1), np.linalg.norm(P, axis=1))
    return cos.max(1)
satir = []
for ad, m, vv in [("LDA", lda, voc), ("NMF (TF-IDF)", nmf, np.array(tf.get_feature_names_out()))]:
    tops = [" ".join(vv[np.argsort(-c)[:4]]) for c in m.components_]
    satir.append([ad, f"{eslestir(m.components_, vv).mean():.3f}", " | ".join(tops)])
print("\n2) Gerçek konulara benzerlik (en iyi eşleşmenin kosinüsü, ortalama) ve en sık 4 kelime")
print(pd.DataFrame(satir, columns=["yöntem", "benzerlik", "konuların en olası kelimeleri"]).to_string(index=False))

# 3) Konu sayısı K: perplexity ve coherence (UMass)
Xb = (X > 0).astype(int); D = Xb.T @ Xb; df = np.asarray(Xb.sum(0)).ravel(); D = D.toarray()
def umass(comp, top=6):
    sk = []
    for c in comp:
        t = np.argsort(-c)[:top]; s = 0
        for i in range(1, top):
            for j in range(i): s += np.log((D[t[i], t[j]] + 1) / df[t[j]])
        sk.append(s)
    return np.mean(sk)
Xtr, Xte = X[:1200], X[1200:]; satir = []
for K in [2, 3, 4, 6, 8, 12]:
    m = LatentDirichletAllocation(K, learning_method="batch", max_iter=50, random_state=0).fit(Xtr)
    satir.append([K, f"{m.perplexity(Xte):.1f}", f"{umass(m.components_):.2f}"])
print("\n3) K seçimi (test perplexity düşük iyi, UMass coherence 0'a yakın iyi)")
print(pd.DataFrame(satir, columns=["K", "test perplexity", "UMass coherence"]).to_string(index=False))

# 4) α'nın etkisi: belge başına kaç konu?
satir = []
for alfa in [0.01, 0.3, 1.0]:
    m = LatentDirichletAllocation(4, doc_topic_prior=alfa, learning_method="batch", max_iter=50, random_state=0).fit(X)
    th = m.transform(X)
    satir.append([alfa, f"{(th.max(1) > 0.8).mean():.2f}", f"{(th > 0.1).sum(1).mean():.2f}"])
print("\n4) Belge-konu önseli α (veri α = 0,3 ile üretildi)")
print(pd.DataFrame(satir, columns=["α", "tek konuya %80+ ağırlık veren belge oranı", "belge başına ortalama konu sayısı (> 0,1)"]).to_string(index=False))
```

Çıktı:

```
1) Gibbs adımı: 'aidat' kelimesi için konu olasılıkları
 konu  n_dk + α  (n_kw + β)/(n_k + Vβ)  çarpım  olasılık
    1       3.5                 0.2476  0.8665     0.907
    2       1.5                 0.0591  0.0887     0.093

2) Gerçek konulara benzerlik (en iyi eşleşmenin kosinüsü, ortalama) ve en sık 4 kelime
      yöntem benzerlik                                                                                         konuların en olası kelimeleri
         LDA     0.999 donma uygulama ekran güncelleme | kesinti kart aidat iade | taksit başvuru ret faiz | personel randevu kuyruk bekleme
NMF (TF-IDF)     0.994    donma güncelleme hata uygulama | faiz taksit başvuru kredi | ücret aidat kart iade | bekleme randevu personel şube

3) K seçimi (test perplexity düşük iyi, UMass coherence 0'a yakın iyi)
 K test perplexity UMass coherence
 2            30.6           -9.76
 3            28.9           -8.89
 4            26.4           -6.63
 6            28.3           -7.35
 8            29.6           -8.63
12            31.9           -8.05

4) Belge-konu önseli α (veri α = 0,3 ile üretildi)
   α tek konuya %80+ ağırlık veren belge oranı belge başına ortalama konu sayısı (> 0,1)
0.01                                      0.40                                      1.98
0.30                                      0.23                                      2.19
1.00                                      0.11                                      2.43
```

Sonuçlardan çıkanlar:

- **Gibbs adımı:** kod, tablodaki olasılıkları (0,907 ve 0,093) aynen verir.
- **LDA ve NMF:** iki yöntem de 4 gerçek konuyu neredeyse kusursuz geri bulur (ortalama kosinüs LDA'da 0,999, NMF'de 0,994). En olası kelimeler konuları açıkça adlandırmaya yeter: "donma, uygulama, ekran, güncelleme" mobil uygulama, "taksit, başvuru, ret, faiz" kredi başvurusu konusudur. Ortak kelimeler ("banka", "müşteri") hiçbir konunun en olası kelimeleri arasına girmez.
- **K seçimi:** test perplexity (26,4) ve UMass coherence (−6,63) gerçek konu sayısı olan K = 4'te en iyidir. K büyüdükçe perplexity yeniden kötüleşir ve coherence düşer; fazladan konular gerçek konuların bölünmüş, daha az tutarlı parçalarıdır. Gerçek veride iki ölçü bu kadar net uyuşmayabilir.
- **α:** α küçüldükçe tek bir konuya %80'den fazla ağırlık veren belgelerin oranı 0,11'den 0,40'a çıkar, belge başına ortalama konu sayısı 2,43'ten 1,98'e iner. α, modelin belgeleri ne kadar "tek konulu" gördüğünü doğrudan belirler.

**Kısaca:** basit, iyi ayrışmış konularda LDA ve NMF konuları neredeyse kusursuz bulur; K'yi coherence ve perplexity ile daraltmak ve α'yı metin uzunluğuna göre seçmek gerekir.

## Sık görülen sorunlar ve nasıl çözülür?

**Konuların en olası kelimeleri "ve, bir, için, müşteri" gibi her yerde geçen kelimeler.** Stop word'ler ve çok sık kelimeler temizlenmemiştir. Stop word listesi kullan, belgelerin çok büyük bir kısmında geçen kelimeleri (`max_df`) ve çok nadir kelimeleri (`min_df`) çıkar.

**Aynı konu birkaç kez farklı küçük farklarla çıkıyor.** K çok büyüktür. Coherence'a bakarak K'yi küçült ya da benzer konuları birleştir.

**Konular kısa metinlerde anlamsız.** Kısa metinlerde birlikte geçme bilgisi azdır. α'yı küçült, kısa metinleri (ör. aynı müşterinin şikâyetleri) birleştir ya da BERTopic gibi embedding tabanlı bir yönteme geç.

**Her çalıştırmada farklı konular çıkıyor.** LDA'nın amaç fonksiyonu birçok yerel optimuma sahiptir. Birkaç tohumla çalıştırıp konuların kararlılığına bak, iterasyon sayısını artır, raporda en kararlı konuları kullan.

**"şifre" ve "parola" farklı konulara düşüyor.** Bag-of-words eş anlamlıları bilmez. Lemmatization ve eş anlamlı sözlüğü kullan ya da embedding tabanlı yönteme geç.

**BERTopic'te belgelerin çoğu "aykırı" (−1) konuda.** HDBSCAN'in minimum küme boyutu büyüktür ya da embedding'ler ayrışmıyordur. `min_cluster_size`'ı küçült, aykırı belgeleri en yakın konuya atayan azaltma adımını kullan ya da kümeleme yöntemini değiştir.

**Kısaca:** stop word'leri ve aşırı sık/nadir kelimeleri temizle, K'yi coherence ile seç, kısa metinlerde α'yı küçült ya da embedding tabanlı yönteme geç, sonuçların kararlılığını birkaç tohumla kontrol et.

## Kendini sına

<details><summary>1. Bir belgenin konu oranları θ = (0,6; 0,4), iki konuda "faiz" kelimesinin olasılığı 0,05 ve 0,20. Bu belgede "faiz" kelimesinin görülme olasılığı kaçtır?</summary>

$0{,}6 \times 0{,}05 + 0{,}4 \times 0{,}20 = 0{,}03 + 0{,}08 = 0{,}11$.
</details>

<details><summary>2. Kısa müşteri yorumları (ortalama 10 kelime) için α'yı küçük mü büyük mü seçersin? Neden?</summary>

Küçük. Kısa bir yorum genellikle tek bir konudan bahseder; küçük α, belgelerin az sayıda konuya yoğunlaşmasını sağlayan önseldir.
</details>

<details><summary>3. Gibbs adımında bir kelimenin bir konuya atanma olasılığını hangi iki şey belirler?</summary>

Belgenin o konuyu ne kadar kullandığı ($n_{d,k} + \alpha$) ve konunun o kelimeyi ne kadar kullandığı ($(n_{k,w} + \beta)/(n_k + V\beta)$). Kelime, belgesinde baskın olan ve o kelimeyi zaten sık içeren konuya çekilir.
</details>

<details><summary>4. Bir LDA modelinin perplexity'si daha iyi ama konuları insanlar için daha zor yorumlanıyor. Bu mümkün mü? Hangisine göre karar verirsin?</summary>

Mümkündür; Chang ve arkadaşları (2009) bunu deneysel olarak gösterir. Perplexity tahmin gücünü, coherence ve insan değerlendirmesi yorumlanabilirliği ölçer. Amaç keşif ve raporlamaysa coherence ve insan değerlendirmesine, amaç başka bir modele girdi üretmekse aşağı akıştaki modelin başarısına göre karar verilir.
</details>

<details><summary>5. LDA ile BERTopic arasındaki iki temel fark nedir?</summary>

LDA bag-of-words kullanır ve kelime anlamını bilmez; BERTopic embedding'lerle anlamı kullanır. LDA her belgeyi bir konu karışımı olarak modeller; BERTopic her belgeyi genellikle tek bir kümeye (konuya) atar.
</details>

<details><summary>6. Bir bankada şikâyet konularının aylık değişimini izlemek istiyorsun. Konu modelini her ay yeniden mi eğitirsin? Neden?</summary>

Her ay sıfırdan eğitmek konuların numaralarını ve içeriklerini değiştirir, aylar arası karşılaştırmayı zorlaştırır. Daha iyi yol, sabit bir modelle yeni ayları skorlamak ve belirli aralıklarla modeli yeniden eğitip konuları eski konularla eşleştirmektir; BERTopic'in dinamik konu modellemesi ya da LDA'nın zaman serisi uzantıları (dynamic topic models) bu amaçla geliştirilmiştir.
</details>

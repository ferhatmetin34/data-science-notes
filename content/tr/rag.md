## Bu konu neden var?

Bir LLM'in bildiği her şey eğitim verisinden gelir ve ağırlıklarının içine dağılmış hâldedir. Bu bilginin üç sınırı vardır: eğitimin bittiği tarihten sonrasını içermez, kuruma özel belgeleri (iç yönetmelikler, ürün kılavuzları, sözleşmeler) hiç görmemiştir ve model bir şeyi bilmediğinde bunu söylemek yerine akıcı ama yanlış bir cevap üretebilir. Modeli yeni bilgiyle yeniden eğitmek pahalıdır ve bilginin kaynağını göstermez.

**RAG (Retrieval-Augmented Generation, getirmeyle zenginleştirilmiş üretim)**, bir soruya cevap üretmeden önce ilgili belge parçalarını bir arama sistemiyle bulup modelin bağlamına ekleyen ve modelden cevabı bu parçalara dayanarak vermesini isteyen bir mimaridir. Lewis ve arkadaşlarının (2020) ifadesiyle model, ağırlıklarındaki **parametrik belleğe** ek olarak, istendiğinde güncellenebilen ve kaynağı gösterilebilen **parametrik olmayan bir bellek** kullanır. Bilgi değiştiğinde modeli değil dizini güncellemek yeter.

```mermaid
flowchart LR
    subgraph Hazırlık
    A[Belgeler] --> B[Parçala] --> C[Embedding] --> D[(Vektör dizini)]
    A --> E[(Kelime dizini, BM25)]
    end
    S[Soru] --> F[Sorgu embedding'i]
    F --> D --> G[Aday parçalar]
    S --> E --> G
    G --> H[Yeniden sıralama] --> I[İlk k parça]
    I --> J[Talimat + parçalar + soru] --> K[LLM] --> L[Kaynaklı cevap]
```

Bu sayfanın ana fikri şudur: RAG'ın kalitesi büyük ölçüde getirme adımının kalitesiyle sınırlıdır. Doğru parça bağlama gelmezse en iyi model bile doğru cevabı veremez; yanlış parçalar gelirse model onlara dayanarak güvenle yanlış cevap verir. Bu yüzden önce aramayı, sonra üretimi ayrı ayrı ölçeceğiz.

**Kısaca:** RAG, soruya ilgili belge parçalarını arayıp bulan ve LLM'in cevabı bu parçalara dayandırmasını sağlayan bir mimaridir; bilgi güncel tutulabilir, kaynak gösterilebilir ve kalite her şeyden önce getirmenin kalitesine bağlıdır.

## RAG'ın olasılık çerçevesi

RAG'ı bir olasılık modeli olarak yazmak, neyin neden önemli olduğunu netleştirir. Soru $x$, cevap $y$ ve getirilen belge parçası $z$ olsun. Orijinal RAG modeli cevabın olasılığını olası belgeler üzerinden toplar:

$$P(y \mid x) = \sum_{z \in \text{top-}k(x)} P_\eta(z \mid x)\; P_\theta(y \mid x, z)$$

**Terimler:**
- $P_\eta(z \mid x)$: **getirici (retriever)** modelin, $z$ parçasının bu soru için ilgili olma olasılığı; genellikle sorgu ve belge embedding'lerinin benzerlik puanlarına softmax uygulanarak elde edilir. $\eta$ getiricinin parametreleridir.
- $P_\theta(y \mid x, z)$: **üretici (generator)** LLM'in, soru ve parça verildiğinde cevabı üretme olasılığı.
- $\text{top-}k(x)$: getiricinin bulduğu en iyi $k$ parça; toplam bütün derlem yerine bunlar üzerinden yaklaşık alınır.

Bu formül bir karışım modelidir: cevap, her belgeye göre üretilen cevapların, belgelerin ilgililik olasılıklarıyla ağırlıklandırılmış ortalamasıdır. Bugünkü pratik RAG sistemlerinde parçalar tek tek değil, birlikte bağlama konur ve model hepsini aynı anda okur; ama sezgi aynıdır.

**Çözümlü örnek.** Bir soru için üç parça getirilsin. Getirici bunlara 0,6, 0,3 ve 0,1 ilgililik olasılığı versin. Üretici, birinci parça bağlamdayken doğru cevabı 0,9, ikinci parçayla 0,5, üçüncü parçayla 0,1 olasılıkla üretsin. Doğru cevabın toplam olasılığı $0{,}6 \times 0{,}9 + 0{,}3 \times 0{,}5 + 0{,}1 \times 0{,}1 = 0{,}54 + 0{,}15 + 0{,}01 = 0{,}70$'tir. Getirici doğru parçaya 0,6 yerine 0,95 olasılık verseydi sonuç belirgin biçimde artardı; üreticiyi iyileştirmek ise yanlış parçalar geldiğinde sınırlı fayda sağlar. Formül, "önce getirmeyi düzelt" ilkesinin matematiksel karşılığıdır.

**Kısaca:** RAG, cevabın olasılığını getirilen belgelerin ilgililik olasılıklarıyla ağırlıklandırılmış bir karışım olarak yazar; getirici yanlış parçalara ağırlık verirse üreticinin iyi olması sonucu kurtaramaz.

## Hazırlık: belgeleri parçalamak

**Parçalama (chunking)**, uzun belgeleri getirme ve bağlama ekleme birimi olacak daha kısa metin parçalarına bölme işlemidir. Parçalamanın nedeni iki yönlüdür: tek bir embedding vektörü uzun bir belgenin bütün konularını temsil edemez ve bütün belgeyi bağlama koymak hem pahalıdır hem de [ortada kaybolma](#llm) etkisi yüzünden kaliteyi düşürür.

Parça boyu bir yanlılık-varyans takasına benzer. Küçük parçalar konu bakımından saftır, bu yüzden embedding'leri keskindir ve aramada doğru yere isabet ederler; ama bir cevap için gereken bağlam (örneğin bir tablonun başlığı ya da önceki cümledeki özne) parçanın dışında kalabilir. Büyük parçalar bağlamı korur, ama birden çok konuyu karıştırdıkları için embedding'leri bulanıklaşır ve bağlamda gereksiz metin taşırlar. Yaygın yöntemler şunlardır:

- **Sabit boyutlu parçalama**, metni belirli sayıda token içeren parçalara ve aralarında bir miktar **örtüşme (overlap)** bırakarak böler. Örtüşme, iki parçanın sınırına düşen bir cümlenin en az bir parçada bütün olarak kalmasını sağlar.
- **Özyinelemeli (recursive) parçalama**, önce bölüm ve paragraf sınırlarından, gerekirse cümlelerden, en son kelimelerden bölerek doğal sınırlara saygı gösterir.
- **Anlamsal (semantic) parçalama**, ardışık cümlelerin embedding benzerliğinin düştüğü yerlerde, yani konu değiştiğinde böler.
- **Yapıya göre parçalama**, başlıkları, tabloları ve kod bloklarını bölmeden tutar ve her parçaya bağlı olduğu başlığı ek bilgi (metadata) olarak ekler.

Sabit boyutlu parçalamada parça sayısı basit bir formülle bulunur:

$$m = \left\lceil \frac{N - o}{c - o} \right\rceil$$

**Terimler:**
- $N$: belgenin token sayısı.
- $c$: parça boyu (token).
- $o$: ardışık iki parça arasındaki örtüşme (token); $c - o$ bir parçadan ötekine kayma miktarıdır.
- $m$: parça sayısı; $\lceil \cdot \rceil$ yukarı yuvarlama demektir.

**Çözümlü örnek.** 10 000 tokenlık bir kullanım kılavuzunu 500 tokenlık parçalara ve 100 token örtüşmeyle bölelim. Her parça bir öncekinden 400 token ileride başlar ve $\lceil 9900 / 400 \rceil = \lceil 24{,}75 \rceil = 25$ parça oluşur. Dizinde saklanan toplam metin $25 \times 500 = 12\,500$ tokendır, yani örtüşme depolamayı ve embedding maliyetini %25 artırmıştır. Örtüşmeyi 250 tokena çıkarmak parça sayısını 39'a, maliyeti neredeyse iki katına çıkarırdı. Pratikte 200–800 tokenlık parçalar ve %10–20 örtüşme iyi bir başlangıçtır; doğru değer, aşağıda anlatılan getirme ölçütleriyle kendi verinizde denenerek bulunur.

**Kısaca:** parçalama belgeleri getirme birimlerine böler; küçük parçalar isabetli ama bağlamı eksik, büyük parçalar bağlamı tam ama bulanıktır; örtüşme sınır kayıplarını azaltır ve maliyeti artırır.

## Kelimeyle arama: BM25

**Kelime tabanlı (sözcüksel, lexical) arama**, sorgu ile belgedeki kelimelerin birebir eşleşmesine dayanan arama yaklaşımıdır. Bu ailenin standart yöntemi **BM25**'tir (Robertson ve Zaragoza, 2009). BM25, [TF-IDF](#metin) fikrini iki düzeltmeyle geliştirir: bir kelimenin belgede tekrar etmesinin faydası doygunluğa ulaşır ve uzun belgeler yalnızca uzun oldukları için ödüllendirilmez.

$$\text{BM25}(q, D) = \sum_{t \in q} \text{IDF}(t)\; \frac{f(t, D)\,(k_1 + 1)}{f(t, D) + k_1\left(1 - b + b\,\dfrac{|D|}{\text{avgdl}}\right)}, \qquad \text{IDF}(t) = \ln\!\left(\frac{N - n_t + 0{,}5}{n_t + 0{,}5} + 1\right)$$

**Terimler:**
- $t \in q$: sorgudaki her kelime.
- $f(t, D)$: $t$ kelimesinin $D$ belgesinde kaç kez geçtiği.
- $|D|$ ve $\text{avgdl}$: belgenin uzunluğu ve derlemdeki ortalama belge uzunluğu.
- $k_1$: tekrarın doygunluk hızı; genellikle 1,2–2. $f \to \infty$ iken kesir $k_1 + 1$'e yaklaşır, yani bir kelimeyi yüz kez tekrar etmek belgeyi sınırsızca öne çıkarmaz.
- $b$: uzunluk düzeltmesinin gücü; 0 düzeltme yok, 1 tam düzeltme demektir, genellikle 0,75.
- $N$ ve $n_t$: belge sayısı ve $t$'yi içeren belge sayısı. Nadir kelimelerin IDF'i büyüktür, çünkü onlar belgeyi daha çok ayırt eder.

Formülün kökeni olasılıklı ilgililik modelidir: belgenin ilgili olma olasılığının ilgisiz olma olasılığına oranının logaritması, kelime sıklıklarının iki Poisson dağılımının karışımıyla modellenmesinden türetilir; BM25 bu türetmenin pratik bir yaklaşımıdır.

**Çözümlü örnek.** Üç belgelik bir derlemde sorgu "kiralama ücreti" olsun. Belge 1 "bisiklet kiralama ücreti dakika başına alınır" (6 kelime), Belge 2 "aylık abonelikte ilk otuz dakika ücretsizdir ve kiralama sınırsızdır" (9 kelime), Belge 3 "kayıp kart için müşteri hizmetlerini arayın" (6 kelime). Ortalama uzunluk 7'dir. "kiralama" iki belgede geçtiği için IDF'i $\ln(1{,}5/2{,}5 + 1) = 0{,}470$, "ücreti" yalnızca bir belgede geçtiği için IDF'i $\ln(2{,}5/1{,}5 + 1) = 0{,}981$'dir. $k_1 = 1{,}5$, $b = 0{,}75$ ile Belge 1'in puanı $0{,}502 + 1{,}048 = 1{,}551$, Belge 2'nin puanı yalnızca "kiralama"dan gelen $0{,}416$'dır. Belge 2'deki "ücretsizdir" kelimesi "ücreti" ile eşleşmez, çünkü BM25 için bunlar iki farklı karakter dizisidir. Türkçe gibi eklemeli dillerde kök bulma (stemming) ya da karakter n-gram'ları kullanmadan kelime araması bu yüzden zayıf kalır.

BM25'in güçlü olduğu yer, birebir eşleşmenin önemli olduğu sorgulardır: hata kodları ("E07"), ürün numaraları, kişi ve yer adları, kanun madde numaraları. Zayıf olduğu yer ise eş anlamlılar ve farklı ifadelerdir: "fiyat" diye soran bir kullanıcı "ücret" yazan belgeyi bulamaz.

**Kısaca:** BM25 nadir kelimelerin eşleşmesini ödüllendiren, tekrarın faydasını doyuran ve uzunluğu düzelten bir kelime arama puanıdır; kodlar ve özel adlar için çok iyidir, eş anlamlılar ve Türkçe ekler için zayıftır.

## Anlamla arama: yoğun embedding'ler

**Yoğun (dense) getirme**, sorguyu ve belge parçalarını aynı vektör uzayına gömen ve belgeleri sorguya olan vektör benzerliğine göre sıralayan arama yaklaşımıdır. Buradaki embedding'ler [LLM](#llm) sayfasındaki token embedding'lerinden farklıdır: bütün bir cümleyi ya da paragrafı tek bir vektörle temsil ederler ve özellikle "bu soru ile bu paragraf birbirine uyuyor mu?" sorusu için eğitilirler.

Getirmede kullanılan model genellikle bir **çift kodlayıcıdır (bi-encoder)**: sorgu ve belge aynı (ya da iki ayrı) Transformer ile birbirinden bağımsız olarak kodlanır ve benzerlik vektörlerin iç çarpımıyla ölçülür. Bağımsız kodlamanın büyük avantajı, belge vektörlerinin önceden bir kez hesaplanıp saklanabilmesidir; sorgu anında yalnızca sorgunun vektörü hesaplanır.

Bu modeller **karşıtlık öğrenmesi (contrastive learning)** ile eğitilir. Bir sorgu, ona gerçekten uyan bir pozitif belge ve uymayan negatif belgelerle birlikte verilir ve model pozitif belgenin benzerliğini negatiflerinkinden belirgin biçimde yüksek yapacak biçimde ayarlanır. En yaygın kayıp **InfoNCE**'dir:

$$\mathcal{L} = -\log \frac{\exp\big(s(q, d^+)/\tau\big)}{\exp\big(s(q, d^+)/\tau\big) + \sum_{j} \exp\big(s(q, d^-_j)/\tau\big)}$$

**Terimler:**
- $s(q, d)$: sorgu ve belge vektörlerinin kosinüs benzerliği.
- $d^+$: pozitif belge; $d^-_j$: negatif belgeler. Çoğunlukla aynı yığındaki başka sorguların pozitifleri negatif olarak kullanılır (in-batch negatives).
- $\tau$: sıcaklık; küçük $\tau$ benzerlik farklarını büyütür ve modeli küçük farkları ayırt etmeye zorlar.

Bu kayıp, pozitif belgeyi doğru sınıf kabul eden bir softmax sınıflandırmasının çapraz entropisidir; dolayısıyla model, aday belgeler arasında "hangisi bu sorunun cevabı?" sorusunu çözmeyi öğrenir. Teorik olarak InfoNCE'yi en küçüklemek, sorgu ile belge arasındaki karşılıklı bilginin bir alt sınırını en büyüklemek demektir (van den Oord ve arkadaşları, 2018).

**Çözümlü örnek.** Bir sorgunun pozitif belgeyle benzerliği 0,62, bir **zor negatifle** (aynı konudan ama cevabı içermeyen bir paragraf) 0,58, kolay bir negatifle 0,20 olsun. $\tau = 1$'de softmax olasılıkları 0,382, 0,367 ve 0,251'dir ve kayıp $-\ln 0{,}382 = 0{,}96$'dır: model pozitif ile zor negatifi neredeyse ayıramıyor. $\tau = 0{,}05$'te olasılıklar 0,690, 0,310 ve 0,0002 olur ve kayıp 0,37'ye iner. Küçük sıcaklık 0,04'lük benzerlik farkını büyütmüş, eğitimin dikkatini zor negatife yöneltmiştir. Bu yüzden iyi getirme modelleri eğitimde bilinçli olarak zor negatifler kullanır.

Embedding modeli seçerken dil kapsamı (çok dilli modeller Türkçe için şarttır), en fazla girdi uzunluğu, vektör boyutu (bellek ve hız) ve kendi verinizde ölçülen getirme başarısı önemlidir. Genel amaçlı karşılaştırma tabloları (örneğin MTEB) iyi bir başlangıçtır, ama alanınıza özgü sorgularla ölçmenin yerini tutmaz.

**Kısaca:** yoğun getirme sorguyu ve belgeleri aynı vektör uzayına gömüp benzerliğe göre sıralar; modeller pozitif belgeyi negatiflerden ayırmayı öğreten karşıtlık kaybıyla eğitilir ve eş anlamlıları yakalar, ama kodlar ve nadir özel adlarda kelime aramasından zayıf kalabilir.

## Hibrit arama ve Reciprocal Rank Fusion

**Hibrit arama**, kelime aramasının ve yoğun aramanın sonuç listelerini birleştirerek iki yöntemin güçlü yanlarını bir araya getiren yaklaşımdır. İki yöntemin puanları farklı ölçeklerdedir (BM25 sınırsız pozitif bir sayı, kosinüs −1 ile 1 arası), bu yüzden puanları doğrudan toplamak anlamsızdır. **Reciprocal Rank Fusion (RRF)** puanlara değil sıralara bakar (Cormack ve arkadaşları, 2009):

$$\text{RRF}(d) = \sum_{r \in R} \frac{1}{k + \text{sıra}_r(d)}$$

**Terimler:**
- $R$: birleştirilen sonuç listeleri (burada BM25 ve yoğun arama).
- $\text{sıra}_r(d)$: $d$ belgesinin $r$ listesindeki sırası (1'den başlar); belge listede yoksa o liste katkı vermez.
- $k$: yumuşatma sabiti; genellikle 60. Büyük $k$ ilk sıralar arasındaki farkı küçültür ve tek bir listede birinci olmanın ağırlığını azaltır.

**Çözümlü örnek.** BM25 listesi D1, D3, D2; yoğun arama listesi D2, D1, D4 olsun. $k = 60$ ile D1'in puanı $1/61 + 1/62 = 0{,}03252$, D2'nin puanı $1/63 + 1/61 = 0{,}03227$, D3'ün $1/62 = 0{,}01613$ ve D4'ün $1/63 = 0{,}01587$'dir. Birleşik sıra D1, D2, D3, D4 olur. İki listede de üst sıralarda yer alan belgeler öne çıkar; yalnızca birinde görünen belgeler geride kalır. Bu, RRF'nin gücüdür ama bazen zayıflığı da olur: Python bölümünde yalnızca yoğun aramanın doğru bulduğu bir belgenin, iki listede de orta sıralarda duran yanlış bir belgenin gerisine düştüğünü göreceğiz.

**Kısaca:** hibrit arama kelime ve anlam aramasını birleştirir; RRF puan ölçeklerini yok sayıp yalnızca sıralara bakar ve iki listede de yukarıda olan belgeleri ödüllendirir.

## Yaklaşık en yakın komşu: vektör dizinleri

Bir milyon parçalık bir dizinde her sorguda bir milyon kosinüs hesaplamak, yani **tam (brute-force) arama** yapmak, $O(n\,d)$ işlem ve bütün vektörleri bellekte tutmak demektir. **Yaklaşık en yakın komşu (approximate nearest neighbour, ANN) araması**, gerçek en yakın komşuların çok büyük kısmını bulmayı garanti etmeden ama çok daha az uzaklık hesabıyla bulan arama yöntemleridir. Burada ödünleşim **recall@k** ile ölçülür: yöntemin bulduğu $k$ komşudan kaçının gerçek $k$ en yakın komşu arasında olduğu.

Yüksek boyutta bu problem neden zordur? [Boyutun laneti](#knn) yüzünden rastgele noktalar arasındaki uzaklıklar birbirine yaklaşır ve klasik ağaç yapıları (k-d ağacı gibi) birkaç düzine boyuttan sonra neredeyse bütün düğümleri ziyaret etmek zorunda kalır. ANN dizinleri bu yüzden kesinlikten vazgeçer.

### IVF: önce küme, sonra küme içi arama

**IVF (Inverted File Index)**, vektörleri önceden [k-means](#kmeans) ile $n_{\text{list}}$ kümeye ayıran ve bir sorgu geldiğinde yalnızca sorgunun merkezine en yakın $n_{\text{probe}}$ kümenin içindeki vektörlere bakan bir dizindir. Arama maliyeti kabaca

$$\text{iş} \approx n_{\text{list}} + n_{\text{probe}} \cdot \frac{n}{n_{\text{list}}}$$

uzaklık hesabıdır.

**Terimler:**
- $n$: dizindeki vektör sayısı.
- $n_{\text{list}}$: küme sayısı; ilk terim sorgunun bütün küme merkezleriyle karşılaştırılmasıdır.
- $n_{\text{probe}}$: içine bakılan küme sayısı; ikinci terim bu kümelerdeki vektör sayısıdır (kümeler eşit büyüklükte varsayılırsa).

İki terimi dengeleyen küme sayısı türev alınarak bulunur: iş $n_{\text{list}}$'e göre en küçük değerini $n_{\text{list}} = \sqrt{n_{\text{probe}}\, n}$ civarında alır. Bu yüzden pratikte $n_{\text{list}}$ için $\sqrt{n}$'nin birkaç katı önerilir.

**Çözümlü örnek.** $n = 1\,000\,000$ vektör, $n_{\text{list}} = 1000$ ve $n_{\text{probe}} = 10$ ile sorgu 1000 merkeze ve ortalama $10 \times 1000 = 10\,000$ vektöre bakar; toplam 11 000 uzaklık hesabı, yani tam aramanın %1,1'i. Bedeli şudur: sorgu bir kümenin kenarına yakınsa gerçek komşularından bazıları komşu bir kümede kalır ve bakılmazsa kaçırılır. $n_{\text{probe}}$'u artırmak recall'u yükseltir ve işi doğrusal artırır.

Bellek de ayrı bir sorundur. 768 boyutlu, 32 bitlik bir milyon vektör $10^6 \times 768 \times 4 = 3{,}07$ GB tutar. **Ürün nicemleme (product quantization, PQ)** her vektörü örneğin 96 alt vektöre böler ve her alt vektörü 256 kelimelik bir sözlükteki en yakın koda (1 bayt) çevirir; vektör başına 96 bayt, toplam 96 MB yer kaplar, yani 32 kat sıkıştırma. Uzaklıklar sıkıştırılmış kodlardan yaklaşık hesaplanır ve doğruluk bir miktar düşer; bu yüzden çoğu zaman PQ ile bulunan adaylar tam vektörlerle yeniden sıralanır.

### HNSW: küçük dünya grafında yürümek

**HNSW (Hierarchical Navigable Small World)**, her vektörü birkaç yakın komşusuna bağlayan çok katmanlı bir graf kuran ve aramayı bu grafta sorguya doğru açgözlü adımlarla yürüyerek yapan bir dizindir (Malkov ve Yashunin, 2018). Fikir sosyal ağlardaki "altı adımda herkese ulaşılır" gözleminden gelir: grafın hem yakın komşulara giden kısa bağlantıları hem de uzak bölgelere atlayan birkaç uzun bağlantısı varsa, herhangi bir noktadan herhangi bir noktaya az adımla gidilebilir.

Grafın katmanları bir atlamalı liste (skip list) gibi çalışır. Her vektörün en üst katmanı rastgele seçilir ve bir vektörün $\ell$ ya da daha yüksek katmanda bulunma olasılığı $e^{-\ell / m_L}$'dir; $m_L = 1/\ln M$ seçilir. Üst katmanlarda az sayıda düğüm ve uzun bağlantılar vardır; arama en üstten başlar, her katmanda sorguya en yakın düğümü bulur ve bir alt katmana iner. En alt katmanda bütün vektörler bulunur ve burada **efSearch** uzunluğunda bir aday listesiyle daha geniş bir arama yapılır.

**Terimler:**
- $M$: kurulumda her düğümün bağlandığı komşu sayısı; büyük $M$ daha iyi recall, daha çok bellek ve daha uzun kurulum süresi demektir.
- **efConstruction**: kurulum sırasında komşu adaylarını bulmak için kullanılan aday listesinin uzunluğu.
- **efSearch**: arama sırasında tutulan aday listesinin uzunluğu; en az $k$ olmalıdır ve büyüdükçe recall ile iş birlikte artar.

**Çözümlü örnek.** Bir milyon vektör ve $M = 16$ için $m_L = 1/\ln 16$ ve bir vektörün en az 1. katmanda olma olasılığı $e^{-\ln 16} = 1/16$'dır. Beklenen düğüm sayıları 0. katmanda 1 000 000, 1. katmanda 62 500, 2. katmanda 3906, 3. katmanda 244 ve 4. katmanda 15'tir. Her katmanda düğüm sayısı 16'da birine indiği için katman sayısı $\log_{16} n$ kadardır ve üst katmanlardan inmek birkaç düzine uzaklık hesabıyla aramayı doğru bölgeye getirir.

HNSW'nin başarısındaki daha az bilinen ayrıntı **komşu seçme sezgiselidir**: bir aday, zaten seçilmiş bir komşuya tabandan daha yakınsa bağlantı listesine alınmaz. Böylece bağlantılar aynı yöne yığılmaz, kümeler arasındaki köprüler korunur. Simülasyonda bu sezgiseli kapatınca kümelenmiş veride recall'un belirgin biçimde düştüğünü göreceksin. HNSW genellikle IVF'den daha yüksek recall ve daha düşük gecikme verir, ama bellekte bütün vektörleri ve grafı tutar ve silme işlemlerini zor yönetir; IVF ise PQ ile birleşerek çok büyük dizinlerde bellek dostudur.

**Kısaca:** ANN dizinleri kesinlikten biraz vazgeçip aramayı yüzlerce kat hızlandırır; IVF kümelere bölüp yalnızca yakın kümelere bakar, HNSW komşuluk grafında sorguya doğru yürür; ikisinde de recall ile iş arasındaki takas bir parametreyle ($n_{\text{probe}}$, efSearch) ayarlanır.

## İki aşamalı getirme: yeniden sıralama ve HyDE

**Yeniden sıralama (reranking)**, ilk aşamada hızlı bir yöntemle bulunan birkaç düzine adayı, daha yavaş ama daha isabetli bir modelle yeniden puanlayıp sıralama işlemidir. İkinci aşamada çoğunlukla bir **çapraz kodlayıcı (cross-encoder)** kullanılır: sorgu ve belge birlikte tek bir Transformer'a verilir ve model iki metnin her kelimesi arasındaki ilişkiye bakarak bir ilgililik puanı üretir. Çift kodlayıcıda sorgu ve belge birbirini hiç görmeden vektöre çevrilir; çapraz kodlayıcıda ise attention iki metin arasında çalışır. Bu yüzden çapraz kodlayıcı çok daha isabetlidir, ama belge vektörleri önceden hesaplanamaz ve her sorgu-belge çifti için ayrı bir ileri geçiş gerekir. İki aşamalı düzen bu yüzden doğaldır: ilk aşama milyonlarca belgeden yüz adayı hızla süzer (yüksek recall), ikinci aşama bu yüz adayı dikkatle sıralar (yüksek precision).

**HyDE (Hypothetical Document Embeddings)**, sorgunun kendisi yerine bir LLM'e sorguya cevap olabilecek varsayımsal bir paragraf yazdırıp bu paragrafın embedding'iyle arama yapan bir tekniktir (Gao ve arkadaşları, 2022). Gerekçesi şudur: kısa bir soru ile uzun bir cevap paragrafı farklı biçimdedir ve vektör uzayında birbirinden uzak düşebilir; cevaba benzeyen bir metin ise gerçek cevap paragraflarına daha yakındır. Varsayımsal cevabın olguları yanlış olabilir, ama yalnızca aramada kullanılır ve kullanıcıya gösterilmez. Bedeli her sorguda fazladan bir LLM çağrısı, yani ek gecikme ve maliyettir. Benzer amaçlı başka teknikler de vardır: sorguyu birkaç farklı biçimde yeniden yazıp sonuçları birleştirmek (multi-query) ya da sohbet geçmişine dayanan "peki ya öğrenciler?" gibi eksik soruları bağımsız bir soruya çevirmek (query rewriting).

**Kısaca:** hızlı ilk aşama geniş bir aday kümesi bulur, yavaş ama isabetli çapraz kodlayıcı bu adayları yeniden sıralar; HyDE ve sorgu yeniden yazma ise sorguyu belgelerin diline yaklaştırarak ilk aşamanın recall'unu artırır.

## Getirmeyi ölçmek

Bir RAG sistemini değerlendirmek için önce getirme adımı, üretimden bağımsız olarak ölçülmelidir. Bunun için her sorgu için hangi parçaların gerçekten ilgili olduğunu gösteren etiketli bir test seti gerekir. Bu etiketler alan uzmanlarınca yazılabilir, gerçek kullanıcı sorularından ve tıklamalarından çıkarılabilir ya da bir LLM'e belgelerden soru ürettirip sonra insan kontrolünden geçirilebilir. Getirme ölçütleri [sıralama metrikleri](#ranking-metrics) ile aynıdır:

- **Recall@k**, ilgili parçaların ne kadarının ilk $k$ sonuç içinde bulunduğudur. RAG için en önemli ölçüttür, çünkü bağlama giren $k$ parçada ilgili bilgi yoksa model onu kullanamaz.
- **Precision@k**, ilk $k$ sonucun ne kadarının ilgili olduğudur. Düşük precision bağlamı gereksiz metinle doldurur, maliyeti artırır ve modeli yanlış parçaya dayanmaya itebilir.
- **MRR (Mean Reciprocal Rank)**, ilk ilgili sonucun sırasının tersinin sorgular üzerinden ortalamasıdır; tek bir doğru parçanın olduğu sorularda ilgili parçanın ne kadar yukarıda olduğunu ölçer.
- **nDCG@k**, ilgili sonuçları sıraları arttıkça logaritmik olarak azalan ağırlıklarla toplayan ve bu toplamı en iyi sıralamanın değerine bölen ölçüttür; dereceli ilgililik etiketlerini (çok ilgili, biraz ilgili) de kullanabilir.

$$\text{DCG@}k = \sum_{i=1}^{k} \frac{\text{rel}_i}{\log_2(i + 1)}, \qquad \text{nDCG@}k = \frac{\text{DCG@}k}{\text{IDCG@}k}$$

**Terimler:**
- $\text{rel}_i$: $i$'inci sıradaki sonucun ilgililik derecesi (ikili durumda 1 ya da 0).
- $\log_2(i + 1)$: sıra cezası; birinci sırada 1, ikincide 1,585, dördüncüde 2,322.
- $\text{IDCG@}k$: ilgili sonuçların en iyi biçimde (en üste) dizildiği durumdaki DCG; nDCG'yi 0 ile 1 arasına getirir.

**Çözümlü örnek.** Bir sorgu için ilgili parçalar {D2, D5} olsun ve sistem sırasıyla D1, D2, D7, D5, D9 döndürsün. İlk üç sonuçta yalnızca D2 var, bu yüzden recall@3 $= 1/2$, recall@5 $= 2/2 = 1$, precision@5 $= 2/5$ ve ilk ilgili sonuç ikinci sırada olduğu için reciprocal rank $1/2$'dir. DCG@5 $= 1/\log_2 3 + 1/\log_2 5 = 0{,}631 + 0{,}431 = 1{,}062$, en iyi sıralamada IDCG@5 $= 1 + 0{,}631 = 1{,}631$ ve nDCG@5 $= 0{,}651$ çıkar.

Getirme iyi olduktan sonra üretim ayrı ölçütlerle değerlendirilir: cevabın getirilen parçalara sadık olup olmadığı (**faithfulness**, uydurma yapmama), soruyu gerçekten yanıtlayıp yanıtlamadığı (**cevap ilgililiği**) ve verilen kaynakların cevabı gerçekten destekleyip desteklemediği (**atıf doğruluğu**). Bu ölçütlerin hesaplanması ve canlı sistemde izlenmesi [LLMOps](#llmops) sayfasında ele alınır.

**Kısaca:** getirme, etiketli bir test setinde recall@k, precision@k, MRR ve nDCG ile üretimden ayrı ölçülür; RAG için en kritik ölçüt recall@k'dir, çünkü bağlama gelmeyen bilgi cevapta kullanılamaz.

## Kaynak göstermek ve dizini güncel tutmak

RAG'ın en büyük vaatlerinden biri cevabın kaynağını gösterebilmektir. Bunun için her parça belge adı, bölüm başlığı, sayfa ya da madde numarası, tarih ve erişim yetkisi gibi **metadata** ile saklanır. Talimatta modelden her iddianın yanına parça kimliğini yazması istenir ve cevap kullanıcıya gösterilmeden önce bu kimliklerin gerçekten getirilen parçalar arasında olduğu kontrol edilir. Model ilgili bilgiyi bağlamda bulamazsa uydurmak yerine "verilen belgelerde bu bilgi yok" demeye yönlendirilmelidir; bu, talimata açıkça yazılır ve test setinde cevabı belgelerde olmayan sorularla sınanır.

Metadata aynı zamanda **filtreleme** için kullanılır: kullanıcının yalnızca yetkili olduğu belgelerden, yalnızca geçerli sürümden ya da belirli bir tarihten sonraki belgelerden arama yapmak. Erişim filtresi getirme aşamasında uygulanmalıdır; yetkisiz bir belgeyi önce getirip sonra modele "bunu kullanma" demek güvenli değildir.

**Dizini güncel tutmak**, belgeler değiştikçe parçaları ve embedding'leri yeniden üretip eski sürümleri dizinden çıkarmak demektir. Her parçaya belge kimliği ve içeriğin özet değeri (hash) eklenirse yalnızca değişen belgeler yeniden işlenir. Silinen bir belgenin parçaları da mutlaka dizinden silinmelidir; aksi hâlde sistem artık geçerli olmayan bir kuralı güvenle aktarmaya devam eder. Embedding modelini değiştirmek ise bütün dizinin yeniden hesaplanmasını gerektirir, çünkü iki farklı modelin vektörleri aynı uzayda değildir.

**Kısaca:** her parça kaynağını ve yetkisini taşıyan metadata ile saklanır; atıflar doğrulanır, erişim filtresi getirmede uygulanır, değişen ve silinen belgeler dizine hemen yansıtılır.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| BM25'te IDF | Robertson'ın klasik IDF'i sık kelimelerde negatif olabilir; Lucene ve Elasticsearch formüle +1 ekler; `rank_bm25` kütüphanesi negatif değerleri küçük bir sabitle değiştirir | Puanları kütüphaneler arasında karşılaştırmayın; tutarlılık için tek bir uygulama seçin |
| Parça boyu | Bazı rehberler 256, bazıları 1000 token önerir | Kendi test setinizde birkaç boyutu recall@k ile karşılaştırın |
| Hibrit birleştirme | Bazı kaynaklar RRF, bazıları normalize edilmiş puanların ağırlıklı toplamını önerir | Önce ayar gerektirmeyen RRF ile başlayın; etiketli veriniz varsa ağırlıklı toplamın ağırlığını ayarlayın |
| Benzerlik ölçüsü | Kosinüs, iç çarpım ve öklid uzaklığı farklı sonuç verebilir; birim uzunluğa normalleştirilmiş vektörlerde üçü aynı sıralamayı verir | Embedding modelinin eğitildiği ölçüyü kullanın ve vektörleri normalleştirin |
| HyDE'nin faydası | Orijinal makale belirgin kazanç bildirir; güçlü güncel embedding modelleriyle kazanç küçük ya da sıfır olabilir | Gecikme maliyetini de hesaba katarak kendi verinizde deneyin |
| RAG ve uzun bağlam | Bazı kaynaklar çok uzun bağlam pencereleriyle RAG'ın gereksizleştiğini savunur; diğerleri maliyet, gecikme ve ortada kaybolma etkisini öne çıkarır | Küçük ve sabit belge setlerinde uzun bağlamı, büyük ya da sık değişen setlerde RAG'ı tercih edin |

**Kısaca:** kaynaklar IDF formülü, parça boyu, birleştirme yöntemi, benzerlik ölçüsü ve HyDE'nin yararı konusunda farklı öneriler verir; bunların hepsi kendi etiketli verinizde ölçülerek seçilmelidir.

## Simülasyon: vektör aramada recall ile iş arasındaki takas

Simülasyonda belge parçalarının embedding'leri iki boyutlu noktalar olarak gösteriliyor. IVF, HNSW ve tam arama arasında geçiş yapıp parametrelerle oynayarak bulunan komşuların doğruluğunu (recall@10) ve harcanan işi (uzaklık hesabı sayısı) karşılaştırabilirsin.

<!-- sim -->

Denemeye değer birkaç şey:

- 2000 kümelenmiş vektörde IVF ile $n_{\text{list}} = 40$ ve $n_{\text{probe}} = 1$ seçince ortalama recall@10 0,848, sorgu başına iş 97 uzaklık hesabı (tam aramanın %4,8'i) olur. $n_{\text{probe}} = 2$ ile recall 0,978'e, $n_{\text{probe}} = 4$ ile 0,999'a çıkar, iş ise 146 ve 237 hesaba yükselir.
- $n_{\text{list}} = 100$ ve $n_{\text{probe}} = 1$ ile kümeler küçüldüğü için recall 0,763'e düşer; aynı $n_{\text{list}}$ ile $n_{\text{probe}} = 4$ recall'u 0,999'a getirir ve iş 192 hesapta kalır.
- HNSW'de $M = 6$ ve efSearch $= 16$ ile recall 1,000, iş 92 hesaptır (21,7 kat hızlanma). Komşu seçimini "yalnızca en yakın M komşu" yapınca recall 0,894'e düşer; $M = 12$ ile 0,827'ye iner ve efSearch'ü 60'a çıkarmak bile kurtarmaz, çünkü kümeler arasındaki köprüler budanmıştır.
- $M = 2$ ile sezgisel seçim de grafı bağlı tutamaz ve recall 0,733'e düşer; $M = 3$ yeterli olur.
- İki boyut kolay bir durumdur. Python bölümündeki 64 boyutlu deneyde aynı IVF ayarı ($n_{\text{probe}} = 1$) recall'u yalnızca 0,353'te bırakır; yüksek boyutta parametreleri daha cömert seçmek gerekir.

**Kısaca:** IVF'de $n_{\text{probe}}$, HNSW'de efSearch recall'u işle takas eden düğmedir; HNSW'nin komşu seçme sezgiseli kümelenmiş veride grafın bağlı kalmasını sağlar.

## Python ile

Aşağıdaki kod internet bağlantısı, API anahtarı ya da indirilen model gerektirmez; yalnızca `numpy` ve `faiss-cpu` kullanır. Önce bir şehir bisikleti hizmetinin on belgelik yardım merkezinde BM25, yoğun arama ve hibrit aramayı karşılaştırır. Yoğun arama için, öğrenilmiş bir embedding modelinin davranışını taklit eden el yazımı küçük bir kavram sözlüğü kullanılır; gerçek bir sistemde bunun yerine çok dilli eğitilmiş bir model gelir. Sonra elle çözdüğümüz ölçüm örneğini doğrular ve 64 boyutlu 50 000 vektörde IVF ile HNSW'yi tam aramayla karşılaştırır.

```python
import math, re
import numpy as np
import faiss

# 1) Küçük bir yardım merkezi: şehir bisikleti hizmeti
belgeler = {
 "B1": "Bisiklet kiralama ücreti dakika başına alınır, ilk kilit açma 5 TL'dir.",
 "B2": "Aylık abonelikte her sürüşün ilk 30 dakikası ücretsizdir.",
 "B3": "Kartınızı kaybettiyseniz uygulamadan kartı bloke edip yenisini isteyin.",
 "B4": "E07 hata kodu kilidin açılmadığını gösterir; bisikleti yuvaya geri itip tekrar deneyin.",
 "B5": "Öğrenciler belgeleriyle başvurursa abonelik %40 indirimlidir.",
 "B6": "Bisikleti istasyon dışında bırakırsanız 150 TL ceza uygulanır.",
 "B7": "Sürüş sırasında lastik patlarsa en yakın istasyona yürüyerek götürün, süre ücretlendirilmez.",
 "B8": "Kask kullanımı zorunlu değildir ama önerilir.",
 "B9": "Hesabınızdaki para iadesi 3 iş günü içinde kartınıza yansır.",
 "B10": "E12 hata kodu ödeme alınamadığını gösterir; kart bilgilerinizi güncelleyin.",
}
# Sorgu -> gerçekten ilgili belgeler (insan etiketi)
sorgular = {
 "kiralamanın fiyatı ne kadar": {"B1"},
 "parasını ödeyemedim uyarısı çıktı": {"B10"},
 "E07 ne demek": {"B4"},
 "talebe indirimi var mı": {"B5"},
 "teker patladı ne yapayım": {"B7"},
 "geri ödeme ne zaman gelir": {"B9"},
}

def kelimeler(m):
    return re.findall(r"[a-zçğıöşü0-9]+", m.replace("İ", "i").replace("I", "ı").lower())

# 2) BM25 (Lucene biçimi): kelime eşleşmesi + nadirlik + uzunluk düzeltmesi
def bm25_puanla(sorgu, belge_listesi, k1=1.5, b=0.75):
    D = [kelimeler(d) for d in belge_listesi]
    N, ort = len(D), sum(map(len, D)) / len(D)
    puan = np.zeros(N)
    for t in set(kelimeler(sorgu)):
        n = sum(t in d for d in D)
        idf = math.log((N - n + 0.5) / (n + 0.5) + 1)
        for i, d in enumerate(D):
            f = d.count(t)
            puan[i] += idf * f * (k1 + 1) / (f + k1 * (1 - b + b * len(d) / ort))
    return puan

# 3) Oyuncak "yoğun" embedding: öğrenilmiş bir modelin yaptığını taklit eden el yazımı kavram sözlüğü.
#    Gerçek sistemde bunun yerine eğitilmiş bir model (ör. çok dilli bir sentence-transformer) kullanılır.
kavram = {"fiyat": "ücret", "fiyatı": "ücret", "ücreti": "ücret", "ücretsizdir": "ücret", "ücretlendirilmez": "ücret", "tl": "ücret",
          "para": "ödeme", "parasını": "ödeme", "ödeme": "ödeme", "ödeyemedim": "ödeme", "iadesi": "iade", "geri": "iade",
          "indirim": "indirim", "indirimi": "indirim", "indirimlidir": "indirim", "öğrenciler": "öğrenci", "talebe": "öğrenci",
          "lastik": "lastik", "teker": "lastik", "patlarsa": "arıza", "patladı": "arıza", "hata": "arıza", "uyarısı": "arıza",
          "kart": "kart", "kartınızı": "kart", "kartı": "kart", "kartınıza": "kart", "kiralama": "kiralama", "kiralamanın": "kiralama",
          "sürüş": "kiralama", "sürüşün": "kiralama", "abonelik": "abonelik", "abonelikte": "abonelik", "zaman": "süre",
          "gün": "süre", "günü": "süre", "dakika": "süre", "dakikası": "süre", "ceza": "ceza", "istasyon": "istasyon",
          "istasyona": "istasyon", "kask": "kask", "kilit": "kilit", "kilidin": "kilit"}
eksen = sorted(set(kavram.values()))
def gom(m):
    v = np.zeros(len(eksen))
    for w in kelimeler(m):
        if w in kavram: v[eksen.index(kavram[w])] += 1
    return v / (np.linalg.norm(v) or 1)

ids, metin = list(belgeler), list(belgeler.values())
E = np.array([gom(m) for m in metin])

def sirala(puan):  # puanı 0 olan belge aday sayılmaz (BM25 motorları da yalnızca eşleşenleri döndürür)
    return [ids[i] for i in np.argsort(-puan, kind="stable") if puan[i] > 0]
def rrf(*listeler, k=60):
    s = {}
    for L in listeler:
        for r, d in enumerate(L): s[d] = s.get(d, 0) + 1 / (k + r + 1)
    return sorted(s, key=lambda d: -s[d])

def recall_at(sonuc, ilgili, k): return len(set(sonuc[:k]) & ilgili) / len(ilgili)
def rr(sonuc, ilgili): return next((1 / (i + 1) for i, d in enumerate(sonuc) if d in ilgili), 0)

ozet = {"BM25": [], "yoğun": [], "hibrit (RRF)": []}
for s, ilgili in sorgular.items():
    a = sirala(bm25_puanla(s, metin)); b = sirala(E @ gom(s)); h = rrf(a, b)
    for ad, L in zip(ozet, [a, b, h]): ozet[ad].append((recall_at(L, ilgili, 1), rr(L, ilgili)))
    print(f"{s:36s} BM25 {a[:2]}  yoğun {b[:2]}  hibrit {h[:2]}")
for ad, v in ozet.items():
    v = np.array(v); print(f"{ad:13s} recall@1 {v[:,0].mean():.2f}   MRR {v[:,1].mean():.2f}")

# 4) Elle çözülen ölçüm örneği: ilgili {D2, D5}, dönen [D1, D2, D7, D5, D9]
donen, ilgili = ["D1", "D2", "D7", "D5", "D9"], {"D2", "D5"}
dcg = sum(1 / math.log2(i + 2) for i, d in enumerate(donen) if d in ilgili)
print("recall@3", recall_at(donen, ilgili, 3), "recall@5", recall_at(donen, ilgili, 5),
      "RR", rr(donen, ilgili), "nDCG@5", round(dcg / (1 + 1 / math.log2(3)), 3))

# 5) Yaklaşık en yakın komşu: 50 000 vektör, 64 boyut, 40 küme
faiss.omp_set_num_threads(1)
rng = np.random.default_rng(1)
merkez = rng.normal(size=(40, 64)).astype("float32") * 3
X = (merkez[rng.integers(0, 40, 50_000)] + rng.normal(size=(50_000, 64))).astype("float32")
Q = (merkez[rng.integers(0, 40, 300)] + rng.normal(size=(300, 64))).astype("float32")
tam = faiss.IndexFlatL2(64); tam.add(X); _, G = tam.search(Q, 10)
def recall10(I): return np.mean([len(set(I[i]) & set(G[i])) / 10 for i in range(len(Q))])

kuantalayici = faiss.IndexFlatL2(64)
ivf = faiss.IndexIVFFlat(kuantalayici, 64, 224); ivf.train(X); ivf.add(X)
for nprobe in [1, 4, 16]:
    ivf.nprobe = nprobe; faiss.cvar.indexIVF_stats.reset(); _, I = ivf.search(Q, 10)
    print(f"IVF  nprobe={nprobe:2d}  recall@10 {recall10(I):.3f}  sorgu başına uzaklık {faiss.cvar.indexIVF_stats.ndis/len(Q):7.0f}")
hnsw = faiss.IndexHNSWFlat(64, 16); hnsw.hnsw.efConstruction = 80; hnsw.add(X)
for ef in [10, 32, 128]:
    hnsw.hnsw.efSearch = ef; faiss.cvar.hnsw_stats.reset(); _, I = hnsw.search(Q, 10)
    print(f"HNSW ef={ef:3d}      recall@10 {recall10(I):.3f}  sorgu başına uzaklık {faiss.cvar.hnsw_stats.ndis/len(Q):7.0f}")
print("tam arama: sorgu başına uzaklık", len(X))
```

Çıktı:

```
kiralamanın fiyatı ne kadar          BM25 []  yoğun ['B1', 'B2']  hibrit ['B1', 'B2']
parasını ödeyemedim uyarısı çıktı    BM25 []  yoğun ['B10', 'B9']  hibrit ['B10', 'B9']
E07 ne demek                         BM25 ['B4']  yoğun []  hibrit ['B4']
talebe indirimi var mı               BM25 []  yoğun ['B5']  hibrit ['B5']
teker patladı ne yapayım             BM25 []  yoğun ['B7', 'B4']  hibrit ['B7', 'B4']
geri ödeme ne zaman gelir            BM25 ['B10', 'B4']  yoğun ['B9', 'B4']  hibrit ['B10', 'B4']
BM25          recall@1 0.17   MRR 0.17
yoğun         recall@1 0.83   MRR 0.83
hibrit (RRF)  recall@1 0.83   MRR 0.89
recall@3 0.5 recall@5 1.0 RR 0.5 nDCG@5 0.651
IVF  nprobe= 1  recall@10 0.353  sorgu başına uzaklık     286
IVF  nprobe= 4  recall@10 0.863  sorgu başına uzaklık    1008
IVF  nprobe=16  recall@10 1.000  sorgu başına uzaklık    3799
HNSW ef= 10      recall@10 0.706  sorgu başına uzaklık     324
HNSW ef= 32      recall@10 0.943  sorgu başına uzaklık     595
HNSW ef=128      recall@10 0.998  sorgu başına uzaklık    1077
tam arama: sorgu başına uzaklık 50000
```

Sonuçlar elle yaptığımız çözümlemeyi doğruluyor ve birkaç ders veriyor. BM25 altı sorudan yalnızca "E07 ne demek" sorusunu doğru cevaplıyor, çünkü diğer sorular belgelerdeki kelimeleri değil eş anlamlılarını ya da başka ekli biçimlerini kullanıyor ("talebe" ile "öğrenciler", "teker" ile "lastik", "kiralamanın" ile "kiralama"). Yoğun arama ise tam tersine yalnızca hata kodunu bulamıyor, çünkü "E07" kavram sözlüğünde yok; gerçek embedding modellerinde de kodlar ve nadir özel adlar benzer biçimde zayıf temsil edilir. Hibrit arama iki yöntemin başarılarını birleştirip MRR'yi 0,89'a çıkarıyor. Ama "geri ödeme ne zaman gelir" sorusu RRF'nin zayıflığını gösteriyor: yoğun arama doğru belgeyi (B9) birinci buluyor, fakat BM25'in "ödeme" kelimesi yüzünden öne aldığı B10 ve iki listede de ikinci sırada duran B4 birleşik sırada öne geçiyor. B4'ün yoğun listede bulunmasının nedeni de öğreticidir: "bisikleti yuvaya geri itip" cümlesindeki "geri", "geri ödeme"deki anlamıyla karışmıştır. Bu tür hatalar yeniden sıralama aşamasında bir çapraz kodlayıcıyla düzeltilir.

ANN deneyinde IVF, $n_{\text{probe}} = 16$ ile tam aramanın %7,6'sı kadar uzaklık hesabıyla (sorgu başına 3799) recall@10 = 1,000'a ulaşıyor. HNSW, efSearch = 32 ile sorgu başına 595 hesapla recall 0,943, efSearch = 128 ile 1077 hesapla 0,998 veriyor. Sayılar faiss'in küme içi ve graf içi uzaklık sayaçlarından alınmıştır; IVF'nin küme merkezleriyle yaptığı 224 karşılaştırma bu sayıya dahil değildir.

**Kısaca:** kelime araması kodlarda, anlam araması eş anlamlılarda kazanır, hibrit arama ikisini birleştirir ama RRF bazen tek listede birinci olan doğru belgeyi geriye atar; ANN dizinleri tam aramanın yüzde birkaçı kadar işle neredeyse kusursuz recall verir.

## Sık görülen sorunlar ve nasıl çözülür?

- **Doğru belge dizinde olduğu hâlde bulunamıyor.** Önce getirmeyi tek başına ölçün: recall@k düşükse sorun üretimde değil aramadadır. Hibrit aramaya geçin, sorgu yeniden yazma ya da HyDE deneyin, Türkçe için çok dilli bir embedding modeli seçin, BM25 tarafında kök bulma ya da n-gram kullanın ve $k$'yi büyütüp bir yeniden sıralayıcı ekleyin.
- **Cevap için gereken bilgi iki parçaya bölünmüş.** Parça boyunu ya da örtüşmeyi artırın, yapıya göre parçalayıp başlıkları her parçaya ekleyin ya da küçük parçalarla arayıp bulunan parçanın çevresindeki büyük bölümü bağlama koyun ("küçükle ara, büyüğü getir").
- **Model getirilen parçalarda olmayan bilgi uyduruyor.** Talimatta yalnızca verilen parçalara dayanmasını ve bilgi yoksa bunu söylemesini isteyin, sıcaklığı düşürün, her iddia için parça kimliği isteyip kimlikleri doğrulayın ve cevabı belgelerde olmayan sorularla test edin.
- **Arama yavaş ya da bellek yetmiyor.** Tam aramadan IVF ya da HNSW'ye geçin, $n_{\text{probe}}$ ya da efSearch'ü hedef recall'a göre ayarlayın, büyük dizinlerde ürün nicemleme kullanın ve vektör boyutunu küçük olan bir model değerlendirin.
- **Dizin eskimiş, silinmiş kurallar hâlâ cevaplarda.** Belgeleri kimlik ve özet değerle izleyip değişen belgeleri yeniden işleyin, silinenleri dizinden kaldırın ve her parçaya geçerlilik tarihi ekleyip filtreleyin.
- **Kullanıcılar yetkili olmadıkları belgelerden bilgi alıyor.** Erişim yetkisini parçanın metadata'sına yazın ve getirme sorgusunda filtre olarak uygulayın; yetki kontrolünü hiçbir zaman modelin talimatına bırakmayın.
- **Embedding modeli değiştirildi, sonuçlar bozuldu.** Eski ve yeni modelin vektörleri aynı uzayda olmadığı için bütün dizini yeni modelle yeniden hesaplayın ve geçişten önce iki modeli aynı test setinde karşılaştırın.

**Kısaca:** önce getirmeyi ölçüp düzeltin; parçalama, hibrit arama, yeniden sıralama, net talimat, doğrulanmış atıf, güncel ve yetki filtreli bir dizin RAG sorunlarının çoğunu çözer.

## Kendini sına

<details><summary>1. 6000 tokenlık bir belgeyi 300 tokenlık parçalara 60 token örtüşmeyle bölerseniz kaç parça oluşur ve dizinde saklanan metin belgeden ne kadar fazladır?</summary>

Kayma $300 - 60 = 240$ tokendır; parça sayısı $\lceil (6000 - 60)/240 \rceil = \lceil 24{,}75 \rceil = 25$'tir. Saklanan metin $25 \times 300 = 7500$ token, yani belgeden %25 fazladır.
</details>

<details><summary>2. Bir müşterinin "fatura tutarım neden yüksek" sorusu, belgede "aylık ücretinizin artma nedenleri" başlığıyla geçen bölümü BM25 ile neden bulamayabilir? Ne önerirsiniz?</summary>

Sorgudaki kelimeler (fatura, tutarım, yüksek) belgede geçmiyor; BM25 yalnızca birebir kelime eşleşmesine bakar ve eş anlamlıları tanımaz. Yoğun (embedding) arama ya da ikisini birleştiren hibrit arama önerilir; Türkçe ekler için kök bulma da yardımcı olur.
</details>

<details><summary>3. BM25 listesi A, B, C ve yoğun liste C, D, A ise $k = 60$ ile RRF sırası nedir?</summary>

A: $1/61 + 1/63 = 0{,}03227$; C: $1/63 + 1/61 = 0{,}03227$ (A ile eşit); B: $1/62 = 0{,}01613$; D: $1/62 = 0{,}01613$. A ile C eşit puanla en üsttedir, onları B ve D izler. Eşitlikler uygulamaya göre (örneğin ilk listedeki sıraya göre) bozulur.
</details>

<details><summary>4. İlgili parçalar {P3} iken sistem P1, P4, P3, P2 döndürüyor. Recall@2, recall@3, reciprocal rank ve nDCG@4 nedir?</summary>

Recall@2 = 0, recall@3 = 1, reciprocal rank $= 1/3$. Tek ilgili parça üçüncü sırada olduğu için DCG $= 1/\log_2 4 = 0{,}5$, IDCG $= 1$ ve nDCG@4 $= 0{,}5$'tir.
</details>

<details><summary>5. IVF'de $n = 4\,000\,000$ vektör ve $n_{\text{probe}} = 16$ için iş yaklaşık hangi küme sayısında en küçük olur? Bu durumda sorgu başına kaç uzaklık hesaplanır?</summary>

İş $n_{\text{list}} + n_{\text{probe}} \cdot n / n_{\text{list}}$'tir ve en küçük değeri $n_{\text{list}} = \sqrt{16 \times 4\,000\,000} = 8000$'de alır. Sorgu 8000 merkeze ve $16 \times 500 = 8000$ vektöre bakar; toplam 16 000 hesap, tam aramanın %0,4'ü.
</details>

<details><summary>6. Çapraz kodlayıcı daha isabetli olduğuna göre neden doğrudan bütün belgeler üzerinde kullanılmaz?</summary>

Çapraz kodlayıcı sorgu ve belgeyi birlikte işlediği için belge temsilleri önceden hesaplanamaz; her sorgu-belge çifti için ayrı bir Transformer geçişi gerekir. Bir milyon belgede bu her sorguda bir milyon ileri geçiş demektir. Bu yüzden hızlı bir ilk aşama yüz kadar aday seçer, çapraz kodlayıcı yalnızca onları sıralar.
</details>

<details><summary>7. HNSW'de $M = 32$ ise bir vektörün en az 2. katmanda olma olasılığı nedir? Bir milyon vektörde 2. katmanda kaç düğüm beklenir?</summary>

Olasılık $e^{-2 \ln 32} = 1/32^2 = 1/1024$'tür. Bir milyon vektörde yaklaşık 977 düğüm beklenir.
</details>

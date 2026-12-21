## Bu konu neden var?

Bir e-ticaret sitesinde yüz binlerce ürün, bir müzik uygulamasında on milyonlarca şarkı vardır; bir kullanıcı bunların ancak çok küçük bir kısmını görebilir. **Recommender system** (öneri sistemi), her kullanıcı için bu büyük katalogdan ilgisini çekme olasılığı en yüksek birkaç öğeyi seçen modeldir. Bankacılıkta hangi müşteriye hangi ürünün ya da kampanyanın gösterileceği, haber sitelerinde hangi haberin öne çıkacağı, video platformlarında bir sonraki videonun ne olacağı hep bu problemin örnekleridir. Problemin kendine özgü üç zorluğu vardır: veri çok **seyrektir** (her kullanıcı ürünlerin binde birkaçıyla etkileşir), gözlenen etkileşimler rastgele değildir (insanlar beğenecekleri şeyleri seçer, sistem de zaten önerdiklerini gösterir) ve amaç bir sayıyı tahmin etmek değil, iyi bir **sıralama** üretmektir. Bu sayfa, temel yöntem ailelerini (content-based, collaborative filtering, matrix factorization), aralarındaki teorik bağları ve gerçek bir sistemde neyin işe yarayıp neyin yaramadığını anlatıyor.

**Kısaca:** Öneri sistemi, seyrek bir kullanıcı-öğe etkileşim matrisinden her kullanıcının görmediği öğeler için bir ilgi skoru üretir ve en yüksek skorlu öğeleri sıralar; yöntemler bu skoru öğe özelliklerinden, benzer kullanıcılardan ya da gizli zevk boyutlarından çıkarır.

## Problemi kurmak: kullanıcı-öğe matrisi

Bütün yöntemlerin başlangıç noktası **user-item matrix**'tir: satırlar kullanıcılar, sütunlar öğeler (ürün, film, şarkı), hücreler etkileşimdir. Etkileşim iki türlüdür. **Explicit feedback**, kullanıcının bilerek verdiği puandır (1-5 yıldız, beğen/beğenme); bilgi değeri yüksektir ama azdır. **Implicit feedback**, davranıştan çıkarılan sinyaldir (tıklama, satın alma, dinleme süresi, sepete ekleme); boldur ama gürültülüdür ve yalnızca pozitif yönde gözlenir: bir ürünü almamış olmak, beğenmediğini değil, belki hiç görmediğini gösterir.

Matrisin boş hücreleri **missing not at random** (MNAR) özelliği taşır. Kullanıcılar sevdikleri türde filmleri izler ve puanlar, popüler ürünler çok daha fazla etkileşim alır. Bu yüzden gözlenen puanların ortalaması, bütün matrisin ortalamasından genellikle yüksektir ve "boş hücreleri doldurmak" ile "kullanıcının gerçekten seçeceği şeyi bulmak" farklı problemlerdir.

İki temel görev vardır. **Rating prediction**, boş bir hücrenin puanını tahmin etmektir ve RMSE ile ölçülür (Netflix Prize bu göreve odaklanmıştı). **Top-N recommendation**, her kullanıcıya N öğelik bir liste vermektir ve [ranking metrics](#ranking-metrics) ile (hit rate, recall@k, NDCG) ölçülür. Uygulamada asıl görev ikincisidir.

**Kısaca:** Kullanıcı-öğe matrisi seyrektir ve boşlukları rastgele değildir; puan tahmini ile sıralama farklı görevlerdir ve gerçek sistemlerde önemli olan sıralamadır.

## Content-based filtering

En sezgisel yaklaşım, kullanıcının daha önce beğendiği öğelere **benzeyen** öğeleri önermektir. Her öğe bir özellik vektörüyle temsil edilir (kategori, marka, metin açıklamasının TF-IDF vektörü, görselin embedding'i); kullanıcının profili, etkileşimde bulunduğu öğelerin vektörlerinin ağırlıklı ortalamasıdır ve aday öğeler bu profile cosine benzerliğiyle sıralanır.

Avantajı, başka kullanıcıların verisine ihtiyaç duymamasıdır: yeni eklenen bir ürün, hiç etkileşim almamış olsa bile özellikleri bilindiği için önerilebilir (item cold start yoktur) ve "bunu önerdik çünkü şuna benziyor" diye açıklanabilir. Dezavantajı, kullanıcıyı bildiği alanın içinde tutmasıdır (**overspecialization**): polisiye okuyan birine hep polisiye önerilir ve beklenmedik ama hoşa gidecek keşifler (**serendipity**) çıkmaz. Ayrıca kalitesi özelliklerin kalitesine bağlıdır; iki film aynı türde olup biri çok iyi, diğeri çok kötü olabilir ve özellik vektörü bunu göremez.

**Kısaca:** Content-based filtering, öğe özelliklerinden kurulan bir kullanıcı profiline benzeyen öğeleri önerir; yeni öğelere öneri yapabilir ve açıklanabilirdir, ama kullanıcıyı bildiği alanda tutar.

## Collaborative filtering: benzer kullanıcılar, benzer öğeler

**Collaborative filtering** (CF) öğe özelliklerini hiç kullanmaz; yalnızca etkileşim matrisine bakar. Fikri şudur: geçmişte benzer zevk göstermiş kullanıcılar gelecekte de benzer şeyleri beğenir. İki biçimi vardır. **User-based CF**, hedef kullanıcıya benzeyen kullanıcıları bulur ve onların puanlarının ağırlıklı ortalamasını alır. **Item-based CF**, hedef öğeye benzeyen ve kullanıcının zaten puanladığı öğeleri bulur ve kullanıcının o öğelere verdiği puanlardan tahmin yapar. Item-based tahmin şöyledir:

$$\hat r_{ui} = \bar r_u + \frac{\sum_{j \in N_k(i;\,u)} s_{ij}\,(r_{uj} - \bar r_u)}{\sum_{j \in N_k(i;\,u)} \lvert s_{ij}\rvert}, \qquad s_{ij} = \frac{\sum_{v} (r_{vi} - \bar r_v)(r_{vj} - \bar r_v)}{\sqrt{\sum_{v} (r_{vi} - \bar r_v)^2}\sqrt{\sum_{v} (r_{vj} - \bar r_v)^2}}$$

**Terimler:**
- $\hat r_{ui}$: $u$ kullanıcısının $i$ öğesine tahmini puanı.
- $\bar r_u$: $u$ kullanıcısının puanlarının ortalaması; kimi kullanıcı herkese 4-5, kimi 2-3 verir ve bu fark çıkarılır.
- $r_{uj} - \bar r_u$: kullanıcının $j$ öğesini kendi ortalamasına göre ne kadar sevdiği (sapma).
- $N_k(i;\,u)$: $u$'nun puanladığı öğeler arasından $i$'ye en benzer $k$ tanesi.
- $s_{ij}$: **adjusted cosine** benzerliği; iki öğeyi birlikte puanlayan kullanıcıların ($v$), ortalamaları çıkarılmış puanları arasındaki kosinüs. $+1$ "aynı kişiler sever", $-1$ "birini sevenler diğerini sevmez" demektir.

Item-based CF büyük sistemlerde daha çok kullanılır (Amazon'un 2003 tarihli makalesi bunu yaygınlaştırdı): öğe sayısı kullanıcı sayısından azdır, öğe benzerlikleri zamanla daha yavaş değişir ve önceden hesaplanabilir, öneriler de "bunu aldığın için" diye açıklanabilir.

**Çözümlü örnek.** Bir kitap kulübünde dört okur dört kitabı 1-5 arasında puanladı; A okuru Tarih kitabını henüz okumadı.

| okur | Polisiye 1 | Polisiye 2 | Popüler bilim | Tarih | ortalama |
|---|---|---|---|---|---|
| A | 5 | 4 | 1 | **?** | 3,33 |
| B | 4 | 5 | 2 | 1 | 3 |
| C | 1 | 2 | 5 | 4 | 3 |
| D | 2 | 1 | 4 | 5 | 3 |

Önce Tarih kitabının diğer kitaplarla benzerliğini, ikisini de puanlayan B, C, D okurlarının ortalamadan sapmalarıyla hesaplıyoruz. Tarih için sapmalar $(-2, 1, 2)$'dir.

| kitap | sapmalar (B, C, D) | pay $\sum$ çarpım | payda | $s_{\text{Tarih},\,j}$ |
|---|---|---|---|---|
| Polisiye 1 | $(1, -2, -1)$ | $-2 - 2 - 2 = -6$ | $\sqrt{9 \cdot 6} = 7{,}35$ | $-0{,}816$ |
| Polisiye 2 | $(2, -1, -2)$ | $-4 - 1 - 4 = -9$ | $\sqrt{9 \cdot 9} = 9$ | $-1{,}000$ |
| Popüler bilim | $(-1, 2, 1)$ | $2 + 2 + 2 = 6$ | $7{,}35$ | $0{,}816$ |

Sonra A'nın bu kitaplara verdiği puanların kendi ortalamasından sapmalarını benzerliklerle tartıyoruz:

| kitap | $s$ | A'nın sapması $r_{Aj} - 3{,}33$ | $s \times$ sapma |
|---|---|---|---|
| Polisiye 1 | $-0{,}816$ | $1{,}67$ | $-1{,}361$ |
| Polisiye 2 | $-1{,}000$ | $0{,}67$ | $-0{,}667$ |
| Popüler bilim | $0{,}816$ | $-2{,}33$ | $-1{,}905$ |
| **toplam** | $\sum\lvert s\rvert = 2{,}633$ | | $-3{,}933$ |

Tahmin $\hat r_{A,\text{Tarih}} = 3{,}33 + (-3{,}933 / 2{,}633) = 1{,}84$'tür. Okunuşu şudur: Tarih'i sevenler polisiyeleri sevmiyor ve popüler bilimi seviyor; A ise tam tersini yapıyor, öyleyse A büyük olasılıkla Tarih'i sevmeyecek. Üç terimin üçü de aynı yönü gösteriyor.

Memory-based CF'nin sorunları seyreklikten gelir. Gerçek veride iki öğeyi birlikte puanlayan kullanıcı sayısı çoğu zaman bir ya da ikidir ve bu kadar az ortak gözlemden hesaplanan benzerlik $\pm 1$'e kolayca ulaşır. Bunun için benzerlik ortak kullanıcı sayısına göre küçültülür (**shrinkage**: $s_{ij} \cdot n_{ij}/(n_{ij} + \beta)$). Ayrıca $n$ kullanıcı ve $m$ öğe için benzerlik matrisinin boyutu $m^2$'dir.

**Kısaca:** Collaborative filtering, öğe özelliklerine bakmadan benzer kullanıcıların ya da benzer öğelerin puanlarından tahmin yapar; item-based CF, kullanıcının benzer öğelere verdiği puanları benzerliklerle tartar.

## Matrix factorization: gizli zevk boyutları

Memory-based CF her kullanıcı ya da öğe çifti için ayrı bir benzerlik tutar. **Matrix factorization** (MF) ise her kullanıcıyı ve her öğeyi aynı $k$ boyutlu bir **latent factor** uzayında bir vektörle temsil eder ve puanı bu iki vektörün iç çarpımıyla açıklar:

$$\hat r_{ui} = \mu + b_u + b_i + \mathbf p_u^\top \mathbf q_i$$

**Terimler:**
- $\mu$: bütün puanların genel ortalaması.
- $b_u$: **user bias**; kullanıcının genel olarak cömert ya da cimri puanlaması.
- $b_i$: **item bias**; öğenin genel olarak beğenilip beğenilmemesi.
- $\mathbf p_u \in \mathbb R^k$: kullanıcının gizli zevk vektörü; her bileşeni bir boyuta (örneğin "kurgu mu, kurgu dışı mı") ne kadar önem verdiğini gösterir.
- $\mathbf q_i \in \mathbb R^k$: öğenin aynı boyutlardaki konumu.
- $\mathbf p_u^\top \mathbf q_i$: kişisel uyum; kullanıcının zevki ile öğenin özellikleri aynı yöndeyse pozitif.
- $k$: latent faktör sayısı; genellikle 10 ile 200 arasında seçilir.

Bu, $R \approx \mathbf 1\mu + PQ^\top$ biçiminde düşük ranklı bir yaklaşımdır ve [PCA](#pca) ile SVD'nin akrabasıdır. Fark şudur: SVD her hücrenin bilindiği tam bir matrise uygulanır; puan matrisinde ise hücrelerin %95'inden fazlası boştur ve boşlukları sıfır ya da ortalama ile doldurup SVD uygulamak, olmayan bilgiyi veri gibi kullanmak olur. MF yalnızca **gözlenen** hücreler üzerinden kurulan şu problemi çözer:

$$\min_{P,\,Q,\,b} \sum_{(u,i) \in \Omega} \big(r_{ui} - \mu - b_u - b_i - \mathbf p_u^\top \mathbf q_i\big)^2 + \lambda\Big(\sum_u \lVert \mathbf p_u\rVert^2 + \sum_i \lVert \mathbf q_i\rVert^2 + \sum_u b_u^2 + \sum_i b_i^2\Big)$$

**Terimler:**
- $\Omega$: gözlenen (kullanıcı, öğe) çiftlerinin kümesi; toplam yalnızca bunlar üzerindendir.
- $\lambda$: **regularization** katsayısı. Az puan vermiş bir kullanıcının vektörünü sıfıra doğru çeker; böylece birkaç puandan aşırı uç bir zevk vektörü öğrenilmez.
- $\lVert \cdot \rVert^2$: vektörün kareler toplamı (L2 cezası).

Bu problem $P$ ve $Q$'da birlikte konveks değildir ama birini sabit tutunca diğerinde bir ridge regression'dır. **Alternating least squares** (ALS) bu yapıyı kullanır: $Q$ sabitken her kullanıcının vektörü kapalı formda bulunur, $\mathbf p_u = (Q_u^\top Q_u + \lambda I)^{-1} Q_u^\top \mathbf r_u$ ($Q_u$, kullanıcının puanladığı öğelerin vektörleri); sonra $P$ sabit tutulup öğeler güncellenir ve bu tekrarlanır. Her adım amaç fonksiyonunu azaltır ve kullanıcılar birbirinden bağımsız güncellendiği için kolayca paralelleşir (Spark MLlib'deki ALS budur). Alternatif olarak **stochastic gradient descent** (SGD) her gözlenen puan için $e_{ui} = r_{ui} - \hat r_{ui}$ hatasıyla $\mathbf p_u \leftarrow \mathbf p_u + \eta(e_{ui}\mathbf q_i - \lambda \mathbf p_u)$ güncellemesini yapar; Netflix Prize'da Funk'ın "SVD" diye anılan yöntemi budur.

MF ile memory-based CF arasındaki bağ da açıktır: iki öğenin vektörleri ne kadar aynı yöndeyse onları seven kullanıcılar da o kadar örtüşür. Benzerlik artık seyrek ortak puanlardan değil, bütün veriden öğrenilen sıkıştırılmış bir temsilden gelir; bu yüzden MF seyrek veride daha sağlamdır.

**Çözümlü örnek (devam).** Kitap kulübü matrisine $k = 2$ boyutlu bir MF uydurduk ($\lambda = 0{,}1$, ALS). Öğrenilen kitap vektörleri ve tamamlanan matris şöyledir:

| kitap | faktör 1 | faktör 2 | A'nın tamamlanan puanı |
|---|---|---|---|
| Polisiye 1 | 1,00 | $-0{,}98$ | 5,01 (gözlenen 5) |
| Polisiye 2 | 1,35 | 0,33 | 4,01 (gözlenen 4) |
| Popüler bilim | $-1{,}00$ | 0,99 | 1,12 (gözlenen 1) |
| Tarih | $-1{,}33$ | $-0{,}42$ | **2,25** (tahmin) |

<svg viewBox="0 0 440 250" width="100%" style="max-width:540px" role="img" aria-label="İki boyutlu gizli zevk uzayında dört okur ve dört kitap">
<line x1="40" y1="120" x2="400" y2="120" stroke="currentColor" stroke-opacity=".3"/><line x1="220" y1="20" x2="220" y2="230" stroke="currentColor" stroke-opacity=".3"/>
<text x="398" y="112" font-size="11" fill="currentColor" text-anchor="end">faktör 1: kurgu →</text><text x="226" y="30" font-size="11" fill="currentColor">faktör 2</text>
<rect x="285" y="183.6" width="10" height="10" fill="#e03131"/><rect x="309.5" y="91.9" width="10" height="10" fill="#e03131"/><rect x="145" y="45.7" width="10" height="10" fill="#e03131"/><rect x="121.9" y="144.4" width="10" height="10" fill="#e03131"/>
<circle cx="285.8" cy="192.1" r="6" fill="#1c7ed6" fill-opacity=".8"/><circle cx="314.5" cy="94.8" r="6" fill="#1c7ed6" fill-opacity=".8"/><circle cx="149.3" cy="52.8" r="6" fill="#1c7ed6" fill-opacity=".8"/><circle cx="125.5" cy="145.2" r="6" fill="#1c7ed6" fill-opacity=".8"/>
<text x="300" y="210" font-size="11" fill="currentColor">A · Polisiye 1</text><text x="326" y="88" font-size="11" fill="currentColor">B · Polisiye 2</text><text x="160" y="44" font-size="11" fill="currentColor">C · Popüler bilim</text><text x="60" y="172" font-size="11" fill="currentColor">D · Tarih</text>
<text x="40" y="244" font-size="11" fill="#1c7ed6">● okur</text><text x="100" y="244" font-size="11" fill="#e03131">■ kitap</text>
</svg>

Birinci faktör polisiyeleri ($+1{,}00$ ve $+1{,}35$) kurgu dışı kitaplardan ($-1{,}00$ ve $-1{,}33$) ayırıyor; kimse bu boyutu modele söylemedi, puanlardan kendiliğinden çıktı. Şekilde her okur en sevdiği kitabın hemen yanında duruyor. A, Tarih kitabının tam karşı yarısındadır ve tahmin 2,25'tir. Item-based CF'nin tahmini 1,84 idi; iki yöntem aynı yönü gösteriyor, MF regularization nedeniyle biraz daha ihtiyatlı.

**Kısaca:** Matrix factorization, kullanıcıları ve öğeleri ortak bir gizli faktör uzayına yerleştirir ve puanı bias terimleri artı iç çarpımla açıklar; yalnızca gözlenen hücrelerden, regularization ile ALS ya da SGD kullanılarak öğrenilir.

## Implicit feedback ve sıralama

Tıklama ve satın alma verisinde "puan" yoktur; yalnızca etkileşimin olup olmadığı ve ne kadar yoğun olduğu bilinir. Hu, Koren ve Volinsky (2008) bunun için MF'yi şöyle uyarladı: her hücre için bir **preference** $p_{ui} = 1$ (etkileşim varsa) ya da 0 ve bir **confidence** $c_{ui} = 1 + \alpha\, r_{ui}$ tanımlanır; amaç fonksiyonu **bütün** hücreleri kapsar:

$$\min_{P,\,Q} \sum_{u,\,i} c_{ui}\big(p_{ui} - \mathbf p_u^\top \mathbf q_i\big)^2 + \lambda\Big(\sum_u \lVert \mathbf p_u\rVert^2 + \sum_i \lVert \mathbf q_i\rVert^2\Big)$$

**Terimler:**
- $p_{ui}$: kullanıcı öğeyle etkileştiyse 1, etkileşmediyse 0.
- $r_{ui}$: etkileşimin yoğunluğu (satın alma sayısı, dinleme sayısı).
- $c_{ui}$: o hücreye ne kadar güvenildiği; boş hücreler 1 ağırlıkla "zayıf bir hayır", yoğun etkileşimler yüksek ağırlıkla "güçlü bir evet" olarak girer.
- $\alpha$: yoğunluğun güvene çevrilme hızı; makalede 40 civarı önerilir.

Boş hücreleri dışarıda bırakmak burada işe yaramaz, çünkü gözlenen hücrelerin hepsi 1'dir ve model her şeye 1 diyerek hatayı sıfırlar. Bütün hücreleri katmak ise milyarlarca terim demektir; ALS, $Q^\top C_u Q = Q^\top Q + Q^\top (C_u - I) Q$ ayrıştırmasıyla bunu yalnızca gözlenen hücreler kadar maliyetle hesaplar, çünkü $Q^\top Q$ bir kez hesaplanıp bütün kullanıcılarda kullanılır.

Bir başka yaklaşım, sıralamayı doğrudan optimize etmektir. **BPR** (Bayesian personalized ranking; Rendle ve ark., 2009) her kullanıcı için "etkileştiği öğe $i$, etkileşmediği öğe $j$'den daha yukarıda olmalı" çiftlerini kullanır ve $\sum \log \sigma(\hat x_{ui} - \hat x_{uj})$'yi en büyükler. Bu, [learning to rank](#learning-to-rank) sayfasındaki pairwise yaklaşımın öneri sistemindeki karşılığıdır.

Puan tahmininde iyi olmak, iyi bir liste vermek anlamına gelmez. Python bölümünde, puan tahmininde bias modelinden açıkça iyi olan bir MF modelinin tahmin ettiği puanlara göre sıralanan liste, saklanan etkileşimi ilk 10'da yalnızca %6 oranında buluyor; popülerliğe göre sıralanan liste %38 buluyor. Nedeni MNAR yapıdır: MF, "bu kullanıcı bu filmi izlerse kaç puan verir" sorusunu yanıtlar, "bu kullanıcı hangi filmi izler" sorusunu değil. Yüksek tahmini puanlı ama kimsenin izlemediği niş öğeler listenin başına çıkar. Cremonesi ve ark. (2010) aynı sonucu Netflix verisinde göstermiştir.

**Kısaca:** Implicit feedback'te boş hücreler düşük güvenli negatifler olarak modele girer (implicit ALS) ya da sıralama çiftlerle doğrudan öğrenilir (BPR); puan tahmininde başarılı bir model iyi bir öneri listesi vermeyebilir.

## Gerçek sistemlerde: cold start, popülerlik ve geri besleme

**Cold start.** Yeni bir kullanıcının ya da öğenin satırı boştur ve CF ile MF ona bir şey söyleyemez. Python deneyinde 5'ten az eğitim puanı olan kullanıcılarda MF'nin hatası (1,067) bias modelinden (1,113) ancak biraz iyidir; 20'den fazla puanı olanlarda fark büyüktür (0,784 ve 0,979). *Nasıl çözülür:* Yeni kullanıcıya popüler ya da bölgesel olarak popüler öğeler göstermek, kayıtta birkaç tercih sormak, içerik özelliklerini ve demografik bilgiyi kullanan **hibrit** modellere geçmek (yeni öğe, özellikleri sayesinde vektör alır). **Factorization machines** ve **two-tower** sinir ağları, kullanıcı ve öğe özelliklerini kimliklerle birlikte aynı gizli uzaya gömerek bunu sistematik biçimde yapar.

**Popularity bias.** Popüler öğeler daha çok etkileşim alır, modeller de onları daha çok önerir. Deneyde implicit ALS önerilerinin %66'sı en popüler %10'luk öğelerdendir; bu öğeler etkileşimlerin %45'ini oluşturur, yani model popülerliği büyütür. *Nasıl çözülür:* Skorları popülerliğe göre düzeltmek (inverse propensity weighting), listeye çeşitlilik ya da yenilik ölçütleri eklemek ve kapsamı (catalog coverage) ayrıca izlemek.

**Feedback loop.** Sistem yalnızca önerdiğini gösterir, kullanıcı yalnızca gösterileni tıklar, model de bu tıklamalarla yeniden eğitilir. Hiç gösterilmemiş bir öğe hiçbir zaman veri toplayamaz. *Nasıl çözülür:* Önerilerin küçük bir kısmını keşfe ayırmak ([multi-armed bandits](#bandit)), gösterim kaydını tutup modeli gösterime koşullu eğitmek.

**Değerlendirme.** Rastgele bir test bölmesi geleceğe sızar; kullanıcının gelecekte yapacağı etkileşimler eğitimde görünür. *Nasıl çözülür:* Zamana göre bölmek ya da her kullanıcının son etkileşimini saklamak (leave-last-out), metrikleri [ranking metrics](#ranking-metrics) sayfasındaki gibi seçmek ve çevrimdışı sonucu A/B testiyle doğrulamak.

**İki aşamalı mimari.** Milyonlarca öğeyi her kullanıcı için tek tek skorlamak pahalıdır. Gerçek sistemler önce hızlı bir **retrieval** aşamasıyla (MF ya da two-tower embedding'leri üzerinde yaklaşık en yakın komşu araması) birkaç yüz aday seçer, sonra zengin özellikler kullanan bir **ranking** modeliyle (gradient boosting ya da derin ağ) bu adayları sıralar.

**Kısaca:** Gerçek sistemlerde asıl zorluklar cold start, popülerliğin kendini büyütmesi ve önerilerin kendi verisini üretmesidir; hibrit modeller, keşif ve zamana dayalı değerlendirme bunlara karşı kullanılır.

## Hangi yöntem ne zaman?

| yöntem | güçlü yanı | zayıf yanı | tipik kullanım |
|---|---|---|---|
| Popülerlik | Çok basit, güçlü bir kıyas; yeni kullanıcıda çalışır | Kişisel değildir, popülerliği büyütür | Cold start, ana sayfa, kıyas modeli |
| Content-based | Yeni öğelerde çalışır, açıklanabilir | Kullanıcıyı bildiği alanda tutar, özellik kalitesine bağlı | Haber, iş ilanı, metin ağırlıklı kataloglar |
| Item-based CF | Basit, açıklanabilir ("bunu alanlar şunu da aldı"), önceden hesaplanabilir | Seyrek veride gürültülü benzerlik, öğe sayısıyla karesel bellek | Benzer ürünler, sepet tamamlama |
| Matrix factorization | Seyrek veride sağlam, ölçeklenir, gizli boyutlar öğrenir | Cold start, faktörler yorumlanmayabilir | Puan ve etkileşim verisi bol kataloglar |
| Implicit ALS, BPR | Tıklama ve satın alma verisine uygun, sıralamaya odaklı | Güven ağırlığı ve negatif örnekleme ayarı gerekir | E-ticaret, müzik, video |
| Hibrit, two-tower, factorization machines | Özellikleri ve kimlikleri birleştirir, cold start'ı azaltır | Daha karmaşık, daha çok veri ister | Büyük ölçekli üretim sistemleri |

## Sınırlamalar ve nasıl çözülür?

- **Seyreklik.** Ortak puan azdır ve benzerlikler gürültülüdür. *Nasıl çözülür:* Benzerlikte shrinkage, matrix factorization ile düşük boyutlu temsil, implicit sinyalleri (görüntüleme, sepete ekleme) de kullanmak.
- **Cold start.** *Nasıl çözülür:* Popülerlik, kayıtta tercih sorma, içerik ve demografik özellikli hibrit modeller.
- **Overfitting.** Az puanlı kullanıcılarda aşırı uç vektörler öğrenilir. *Nasıl çözülür:* $\lambda$ ve $k$'yı doğrulama setinde seçmek; büyük $k$ ancak güçlü regularization ile işe yarar.
- **MNAR ve popularity bias.** *Nasıl çözülür:* Propensity düzeltmesi, çeşitlilik ve kapsam ölçütleri, gösterim verisini kaydetmek.
- **Yorumlanabilirlik.** Latent faktörlerin anlamı her zaman açık değildir. *Nasıl çözülür:* Faktörlerin en yüksek yüklü öğelerine bakarak adlandırmak, açıklama için item-based benzerlikleri göstermek.
- **Ölçek.** Bütün öğeleri skorlamak pahalıdır. *Nasıl çözülür:* İki aşamalı retrieval ve ranking, yaklaşık en yakın komşu indeksleri.

## Kaynaklar nerede ayrışıyor?

| Konu | Koren, Bell ve Volinsky (2009); Netflix Prize geleneği | Aggarwal (Recommender Systems: The Textbook) | Hu, Koren ve Volinsky (2008); Rendle ve ark. (2009) | Endüstri yazıları (YouTube 2016, two-tower modeller) |
|---|---|---|---|---|
| Ana görev | Puan tahmini, RMSE | Puan tahmini ve sıralama birlikte | Sıralama, implicit veri | Sıralama ve iş metrikleri |
| Temel model | Bias terimleri artı MF, zaman etkileri | Bütün aileleri sistematik sınıflandırır | Güven ağırlıklı MF, pairwise BPR | Retrieval ve ranking için derin ağlar |
| Eğitim | SGD ve ALS | Her ikisi | ALS (implicit), SGD (BPR) | Mini-batch SGD, negatif örnekleme |
| Değerlendirme | Rastgele saklanan puanlar | Çevrimdışı metriklerin tuzaklarını tartışır | Sıralama metrikleri | Çevrimiçi A/B testi |

## Simülasyon: matrix factorization

<!-- sim -->

Denemeye değer birkaç şey:

- Varsayılan ayarlarda ($k = 3$, $\lambda = 2$, %15 doluluk) MF test RMSE 0,763'tür; yalnız bias modeli 0,980, gürültü tabanı 0,595'tir. Gerçek zevk boyutu 3 olduğu için model kişisel zevki büyük ölçüde yakalar.
- $\lambda$'yı 0'a indir: eğitim hatası 0,471'e düşer ama test hatası 1,245'e çıkar; az puanlı kullanıcılar için öğrenilen vektörler aşırı uçtadır. $k = 12$ ve $\lambda = 0$'da eğitim hatası 0,049'a, test hatası 4,45'e çıkar.
- $\lambda$'yı 30'a çıkar: faktörler sıfıra bastırılır ve MF tam olarak bias modeline (0,980) döner.
- $k = 12$, $\lambda = 2$: test hatası 0,843'tür; fazladan faktörler regularization ile kısmen zararsız hale gelir ama doğru boyuttan (0,763) yine kötüdür.
- Doluluğu %5'e indir: MF (1,063) bias modelinden (1,064) neredeyse hiç iyi değildir; her kullanıcının eğitimde 5 civarı puanı, kişisel zevki öğrenmeye yetmez. %30'da MF 0,693'e iner.

## Python ile

Dört deney yaptık: kitap kulübü örneğindeki item-based tahmin ve iki boyutlu MF'nin doğrulanması; 600 kullanıcı ve 400 filmlik sentetik bir puan verisinde genel ortalama, bias, item-based kNN ve farklı $k$ ve $\lambda$ değerleriyle MF karşılaştırması ile kullanıcı etkinliğine göre hata; implicit veride popülerlik ile implicit ALS'in iki senaryoda karşılaştırılması; puan tahmini için eğitilmiş MF'nin top-N listesinde nasıl davrandığı.

```python
import warnings
import numpy as np, pandas as pd
warnings.filterwarnings("ignore")
pd.set_option("display.width", 120)

# 1) Elle çözülen örnek: bir kitap kulübünde 4 okur, 4 kitap; A okurunun Tarih kitabına puanı bilinmiyor
kitap = ["Polisiye 1", "Polisiye 2", "Popüler bilim", "Tarih"]
R = np.array([[5, 4, 1, np.nan], [4, 5, 2, 1], [1, 2, 5, 4], [2, 1, 4, 5.]]); m = ~np.isnan(R)
ort = np.array([np.nanmean(R[a]) for a in range(4)]); Cm = np.where(m, R - ort[:, None], 0)
def benz(j, k):                       # adjusted cosine: kullanıcı ortalaması çıkarılmış puanlar
    o = m[:, j] & m[:, k]; a, b = Cm[o, j], Cm[o, k]; return a @ b / np.sqrt((a @ a) * (b @ b))
s = np.array([benz(3, j) for j in range(3)]); sap = R[0, :3] - ort[0]
print(pd.DataFrame({"kitap": kitap[:3], "Tarih ile benzerlik": s.round(4), "A'nın sapması": sap.round(3), "çarpım": (s * sap).round(4)}).to_string(index=False))
print("item-based tahmin:", round(ort[0] + (s * sap).sum() / np.abs(s).sum(), 3))
mu = np.nanmean(R); g = np.random.default_rng(0); X = g.normal(0, .5, (4, 2)); Y = g.normal(0, .5, (4, 2))
for _ in range(200):                   # k = 2 boyutlu matrix factorization, ALS
    for a in range(4): o = m[a]; X[a] = np.linalg.solve(Y[o].T @ Y[o] + .1 * np.eye(2), Y[o].T @ (R[a, o] - mu))
    for b in range(4): o = m[:, b]; Y[b] = np.linalg.solve(X[o].T @ X[o] + .1 * np.eye(2), X[o].T @ (R[o, b] - mu))
print(pd.DataFrame(np.round(mu + X @ Y.T, 2), index=["A", "B", "C", "D"], columns=kitap).to_string())
print(pd.DataFrame(np.round(Y, 2), index=kitap, columns=["faktör 1", "faktör 2"]).to_string())

# 2) Puan tahmini: 600 kullanıcı, 400 film, gerçekte 4 zevk boyutu, %4 gözlenen puan
rng = np.random.default_rng(13); U, I = 600, 400
P = rng.normal(0, 1, (U, 4)); Q = rng.normal(0, 1, (I, 4))
gercek = 3.4 + rng.normal(0, .4, U)[:, None] + rng.normal(0, .6, I)[None, :] + 0.45 * P @ Q.T
pop = (np.arange(1, I + 1) ** -0.8)[rng.permutation(I)]; akt = rng.lognormal(0, .8, U)
p = np.outer(akt, pop); gozlem = rng.uniform(size=(U, I)) < np.clip(p / p.mean() * 0.04, 0, 1)
Rt = np.clip(np.round(gercek + rng.normal(0, .5, (U, I))), 1, 5)
u, i = np.nonzero(gozlem); r = Rt[u, i]; n = len(r)
perm = rng.permutation(n); te, tr = perm[:n // 5], perm[n // 5:]
rmse = lambda tah, idx: round(float(np.sqrt(np.mean((r[idx] - tah) ** 2))), 4)
mu = r[tr].mean(); bu, bi = np.zeros(U), np.zeros(I)
for _ in range(10):                    # bias terimleri, regularization 5
    bi = np.bincount(i[tr], r[tr] - mu - bu[u[tr]], I) / (np.bincount(i[tr], None, I) + 5)
    bu = np.bincount(u[tr], r[tr] - mu - bi[i[tr]], U) / (np.bincount(u[tr], None, U) + 5)
kal = r[tr] - mu - bu[u[tr]] - bi[i[tr]]
ku = [np.where(u[tr] == a)[0] for a in range(U)]; ki = [np.where(i[tr] == b)[0] for b in range(I)]
def als(k, lam, it=15):
    g = np.random.default_rng(0); X = g.normal(0, .1, (U, k)); Y = g.normal(0, .1, (I, k))
    for _ in range(it):
        for a in range(U): Yi = Y[i[tr][ku[a]]]; X[a] = np.linalg.solve(Yi.T @ Yi + lam * np.eye(k), Yi.T @ kal[ku[a]])
        for b in range(I): Xu = X[u[tr][ki[b]]]; Y[b] = np.linalg.solve(Xu.T @ Xu + lam * np.eye(k), Xu.T @ kal[ki[b]])
    return X, Y
tah = lambda X, Y, idx: mu + bu[u[idx]] + bi[i[idx]] + np.sum(X[u[idx]] * Y[i[idx]], 1)
print("puan sayısı", n, "| doluluk", round(n / U / I, 4))
satir = [["genel ortalama", "-", "-", rmse(np.full(len(te), mu), te)], ["bias terimleri", "-", "-", rmse(mu + bu[u[te]] + bi[i[te]], te)]]
for k, lam in [(1, 1), (4, 1), (4, 15), (16, 1), (16, 5)]:
    X, Y = als(k, lam); satir.append([f"MF k={k}, λ={lam}", rmse(tah(X, Y, tr), tr), "", rmse(tah(X, Y, te), te)])
M = np.zeros((U, I)); Mk = np.zeros((U, I), bool); M[u[tr], i[tr]] = kal; Mk[u[tr], i[tr]] = True
S = (M.T @ M) / np.outer(np.sqrt((M ** 2).sum(0)), np.sqrt((M ** 2).sum(0))).clip(1e-9)
ort_say = Mk.T.astype(float) @ Mk.astype(float); S = S * ort_say / (ort_say + 10); np.fill_diagonal(S, 0)
def knn(a, b, k=20):
    c = np.where(Mk[a])[0]; ss = S[b, c]; o = np.argsort(-np.abs(ss))[:k]; d = np.abs(ss[o]).sum()
    return mu + bu[a] + bi[b] + (ss[o] @ M[a, c[o]] / d if d > 0 else 0)
satir.append(["item-based kNN (k=20)", "-", "", rmse(np.array([knn(u[t], i[t]) for t in te]), te)])
satir.append(["gerçek ortalama (ulaşılamaz taban)", "-", "", rmse(gercek[u[te], i[te]], te)])
print(pd.DataFrame(satir, columns=["model", "eğitim RMSE", "", "test RMSE"]).drop(columns="").to_string(index=False))
X, Y = als(4, 1); say = np.bincount(u[tr], None, U); pt = tah(X, Y, te); grup = []
for a, b in [(0, 5), (5, 20), (20, 10 ** 4)]:
    s_ = (say[u[te]] >= a) & (say[u[te]] < b)
    grup.append([f"{a}-{b if b < 10**4 else '∞'}", int(s_.sum()), rmse((mu + bu[u[te]] + bi[i[te]])[s_], te[s_]), rmse(pt[s_], te[s_])])
print(pd.DataFrame(grup, columns=["kullanıcının eğitim puanı", "test puanı", "bias RMSE", "MF RMSE"]).to_string(index=False))

# 3) Top-N öneri: implicit feedback, her kullanıcıdan bir etkileşim saklanır; popülerlik ve implicit ALS
def senaryo(zevk, ust, seed=5, U=600, I=400):
    g = np.random.default_rng(seed); P = g.normal(0, 1, (U, 4)); Q = g.normal(0, 1, (I, 4))
    af = P @ Q.T; af = (af - af.mean()) / af.std(); pop = (np.arange(1, I + 1) ** -ust)[g.permutation(I)]
    p = np.outer(g.lognormal(0, .8, U), pop) * np.exp(zevk * af); B = (g.uniform(size=(U, I)) < np.clip(p / p.mean() * 0.04, 0, 1)).astype(float)
    sak = []
    for a in range(U):
        its = np.where(B[a] > 0)[0]
        if len(its) >= 5: b = g.choice(its); B[a, b] = 0; sak.append((a, b))
    def hit(skor):
        h = 0
        for a, b in sak: s = skor(a).astype(float).copy(); s[B[a] > 0] = -np.inf; h += np.sum(s > s[b]) < 10
        return round(h / len(sak), 3)
    k, lam, alfa = 4, 10, 20; Cc = 1 + alfa * B; X = g.normal(0, .1, (U, k)); Y = g.normal(0, .1, (I, k))
    for _ in range(10):                # implicit ALS (Hu, Koren ve Volinsky, 2008)
        YtY = Y.T @ Y
        for a in range(U): c = Cc[a]; X[a] = np.linalg.solve(YtY + (Y.T * (c - 1)) @ Y + lam * np.eye(k), (Y.T * c) @ B[a])
        XtX = X.T @ X
        for b in range(I): c = Cc[:, b]; Y[b] = np.linalg.solve(XtX + (X.T * (c - 1)) @ X + lam * np.eye(k), (X.T * c) @ B[:, b])
    return hit(lambda a: B.sum(0)), hit(lambda a: X[a] @ Y.T), len(sak)
sonuc = [["seçimler yalnız popülerliğe bağlı"] + list(senaryo(0.0, 0.8)), ["seçimler zevke de bağlı"] + list(senaryo(1.5, 0.8))]
print(pd.DataFrame(sonuc, columns=["senaryo", "popülerlik HR@10", "implicit ALS HR@10", "kullanıcı"]).to_string(index=False))

# 4) Puan tahmini iyi olan model iyi bir top-N listesi verir mi? (2. bölümdeki puan verisi)
B = gozlem.astype(float); sak = []
for a in range(U):
    its = np.where(gozlem[a])[0]
    if len(its) >= 5: b = rng.choice(its); B[a, b] = 0; sak.append((a, b))
def hit(skor):
    h = 0
    for a, b in sak: s = skor(a).astype(float).copy(); s[B[a] > 0] = -np.inf; h += np.sum(s > s[b]) < 10
    return round(h / len(sak), 3)
print(pd.DataFrame({"sıralama ölçütü": ["popülerlik", "MF ile tahmin edilen puan"],
                    "HR@10": [hit(lambda a: B.sum(0)), hit(lambda a: mu + bu[a] + bi + X[a] @ Y.T)]}).to_string(index=False))
```

```text
        kitap  Tarih ile benzerlik  A'nın sapması  çarpım
   Polisiye 1              -0.8165          1.667 -1.3608
   Polisiye 2              -1.0000          0.667 -0.6667
Popüler bilim               0.8165         -2.333 -1.9052
item-based tahmin: 1.84
   Polisiye 1  Polisiye 2  Popüler bilim  Tarih
A        5.01        4.01           1.12   2.25
B        4.07        5.02           2.07   1.12
C        1.12        2.01           5.02   4.01
D        2.06        1.12           4.07   5.01
               faktör 1  faktör 2
Polisiye 1         1.00     -0.98
Polisiye 2         1.35      0.33
Popüler bilim     -1.00      0.99
Tarih             -1.33     -0.42
puan sayısı 9240 | doluluk 0.0385
                             model eğitim RMSE  test RMSE
                    genel ortalama           -     1.1256
                    bias terimleri           -     0.9911
                       MF k=1, λ=1       0.759     0.9433
                       MF k=4, λ=1      0.4492     0.8597
                      MF k=4, λ=15       0.859     0.9765
                      MF k=16, λ=1      0.1813     0.9674
                      MF k=16, λ=5       0.584     0.8887
             item-based kNN (k=20)           -     0.9257
gerçek ortalama (ulaşılamaz taban)           -     0.5981
kullanıcının eğitim puanı  test puanı  bias RMSE  MF RMSE
                      0-5         116     1.1129   1.0670
                     5-20        1004     0.9851   0.8849
                     20-∞         728     0.9787   0.7841
                          senaryo  popülerlik HR@10  implicit ALS HR@10  kullanıcı
seçimler yalnız popülerliğe bağlı             0.337               0.323        499
          seçimler zevke de bağlı             0.267               0.372        363
          sıralama ölçütü  HR@10
               popülerlik   0.38
MF ile tahmin edilen puan   0.06
```

Sonuçlardan çıkanlar:

- **Elle yapılan hesaplar doğrulanıyor.** Benzerlikler $-0{,}816$, $-1$ ve $0{,}816$; item-based tahmin 1,84. MF, gözlenen puanları 0,1 hata içinde geri veriyor ve boş hücreye 2,25 diyor; birinci faktör polisiye ile kurgu dışını ayırıyor.
- **Doğru $k$ ve $\lambda$ ile MF en iyisi.** Genel ortalama 1,126, bias terimleri 0,991, item-based kNN 0,926 test RMSE veriyor. Gerçek boyuta eşit $k = 4$ ve $\lambda = 1$ ile MF 0,860'a iniyor. $k = 16$ ve $\lambda = 1$'de eğitim hatası 0,181'e düşerken test hatası 0,967'ye çıkıyor (overfitting); $\lambda = 5$ ile 0,889'a geri geliyor. $\lambda = 15$ faktörleri bastırıyor (0,977). Ulaşılamaz taban, yani gerçek ortalamayı bilen birinin hatası 0,598'dir.
- **MF'nin kazancı veri miktarına bağlı.** 5'ten az puanı olan kullanıcılarda MF 1,067, bias 1,113; 20'den fazla puanı olanlarda MF 0,784, bias 0,979.
- **Kişiselleştirme ancak seçimler zevki yansıtıyorsa kazandırıyor.** Etkileşimler yalnızca popülerliğe bağlıyken popülerlik listesi (HR@10 0,337) implicit ALS'den (0,323) iyidir. Seçimler zevke de bağlı olduğunda implicit ALS 0,372 ile popülerliği (0,267) açıkça geçiyor.
- **İyi puan tahmini, iyi liste değil.** Aynı veride MF'nin tahmin ettiği puana göre sıralama HR@10 0,06, popülerliğe göre sıralama 0,38 veriyor.

## Sık görülen sorunlar ve nasıl çözülür?

**Eğitim hatası çok düşük, test hatası bias modelinden kötü.** $\lambda$ çok küçük ya da $k$ çok büyüktür. *Nasıl çözülür:* $\lambda$ ve $k$'yı doğrulama setinde birlikte aramak; az puanlı kullanıcıları ayrıca izlemek.

**Öneri listeleri herkes için neredeyse aynı.** Model popülerliği ya da item bias'ını öğrenmiş, kişisel faktörleri zayıf kalmıştır. *Nasıl çözülür:* Kişiselleştirilmiş listeyi popülerlik listesiyle karşılaştırmak, $\lambda$'yı azaltmak, çeşitlilik ve kapsam ölçmek.

**Çevrimdışı metrikler harika, A/B testinde iyileşme yok.** Rastgele bölme geleceği sızdırmıştır ya da çevrimdışı veri yalnızca eski sistemin gösterdiklerini içerir. *Nasıl çözülür:* Zamana göre bölmek, gösterim kaydını kullanmak ve çevrimdışı metriği çevrimiçi sonuçlarla kalibre etmek.

**Niş ve tuhaf öğeler listenin başına çıkıyor.** Puan tahmini modeli sıralama için kullanılmıştır ya da az puanlı öğelerin bias'ı yüksek tahmin edilmiştir. *Nasıl çözülür:* Implicit ya da sıralama odaklı bir model (implicit ALS, BPR) kullanmak, item bias'ında güçlü regularization uygulamak.

**Yeni ürünler hiç önerilmiyor.** Item cold start ve feedback loop birlikte çalışmaktadır. *Nasıl çözülür:* İçerik özelliklerini kullanan hibrit model, yeni öğelere keşif payı ayırmak.

## Kendini sına

<details><summary>1. Puan matrisine doğrudan SVD uygulamak neden doğru değildir ve matrix factorization bunu nasıl çözer?</summary>

SVD tam bir matris ister; puan matrisinin büyük kısmı boştur ve boşlukları sıfır ya da ortalamayla doldurmak, olmayan bilgiyi veri gibi kullanmaktır. Matrix factorization, amaç fonksiyonunu yalnızca gözlenen hücreler üzerinden kurar ve regularization ile az veri olan kullanıcı ve öğelerin vektörlerini sıfıra doğru çeker.
</details>

<details><summary>2. Item-based CF'de neden kullanıcının ortalaması çıkarılır?</summary>

Kullanıcıların puan ölçekleri farklıdır: biri herkese 4-5 verir, diğeri 2-3. Ortalama çıkarılınca her puan, kullanıcının o öğeyi kendi standardına göre ne kadar sevdiğini gösterir; hem benzerlik (adjusted cosine) hem tahmin bu sapmalar üzerinden yapılır ve sonra kullanıcının ortalaması geri eklenir.
</details>

<details><summary>3. Implicit feedback'te neden yalnızca gözlenen hücrelerle eğitim yapılamaz?</summary>

Gözlenen hücrelerin hepsi "etkileşim var" yani 1'dir; model her şeye 1 diyerek hatayı sıfırlar ve hiçbir ayrım öğrenmez. Implicit ALS boş hücreleri düşük güvenle 0 olarak katar; BPR ise etkileşilen öğelerin etkileşilmeyenlerden yukarıda olmasını ister.
</details>

<details><summary>4. $\lambda$ çok büyük seçilirse matrix factorization neye dönüşür?</summary>

Kişisel faktör vektörleri sıfıra bastırılır ve $\mathbf p_u^\top \mathbf q_i \approx 0$ olur; tahmin $\mu + b_u + b_i$'ye, yani kişiselleştirme yapmayan bias modeline döner.
</details>

<details><summary>5. RMSE'si düşük bir puan tahmin modeli neden kötü bir öneri listesi verebilir?</summary>

Model "izlerse kaç puan verir" sorusunu yanıtlar, "neyi izler" sorusunu değil. Gözlenen puanlar rastgele değildir; yüksek tahmini puanlı ama kullanıcının hiç ilgilenmeyeceği niş öğeler listenin başına çıkar. Liste için sıralama ve etkileşim olasılığını hedefleyen implicit ya da pairwise modeller gerekir.
</details>

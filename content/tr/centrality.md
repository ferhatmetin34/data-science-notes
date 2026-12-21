## Bu konu neden önemli?

"Bu network'teki en önemli node hangisi?" tek bir soru gibi görünür ama aslında birkaç sorudur:

- **En çok bağlantısı** olan kim? (en popüler kişi)
- **Herkese en hızlı** kim ulaşır? (bir dedikoduyu başlatmak için en iyi kişi)
- Gruplar **arasında duran**, bilginin üzerinden geçmek zorunda olduğu kim? (kapı bekçisi)
- **Diğer önemli** node'larla bağlantılı olan kim? (nüfuzlu arkadaşları olan kişi)

Her sorunun kendi **centrality ölçüsü** vardır ve çoğu zaman **farklı kazananlar** seçerler. Doğru ölçüyü seçmek işin büyük kısmıdır.

> **Gerçek hayatta:** Bir bankanın fraud ekibi, pazarlama ekibi ve IT güvenlik ekibi aynı müşteri network'üne bakıp üç farklı "en önemli" listesine ihtiyaç duyabilir. Pazarlama, bir kampanyayı başlatmak için çok kişiye hızlıca ulaşan kişileri ister (closeness, PageRank). Fraud ekibi, normalde ayrı olan grupları birbirine bağlayan hesapları ister (betweenness), çünkü kara para aklama çoğu zaman parayı böyle "katır" (mule) hesaplar üzerinden taşır. IT ekibi, bozulunca network'ü bölecek node'ları ister (betweenness, articulation point'ler).

## Degree centrality: kaç bağlantı?

$$C_D(v) = \frac{d(v)}{n - 1}$$

Komşu sayısı, farklı boyuttaki graph'lar karşılaştırılabilsin diye olası maksimuma ($n - 1$) bölünür. Directed bir graph'ta iki versiyonu vardır: **in-degree** (popülerlik: seni kaç kişi takip ediyor) ve **out-degree** (aktivite: sen kaç kişiyi takip ediyorsun).

- **Ne için iyi:** yerel popülerlik, maruz kalma. *Örnek:* ne kadar çok kişiyle temas edersen grip kapma (ve bulaştırma) ihtimalin o kadar artar.
- **Neyi görmez:** yakın komşuların ötesindeki her şeyi. Sadece birbirini tanıyan 500 arkadaş, bütün ülkeye yayılmış 500 arkadaşla aynı sayılır.

## Closeness centrality: herkese ne kadar yakın?

$$C_C(v) = \frac{n - 1}{\sum_{u \neq v} d(v, u)}$$

$v$'den diğer herkese olan **ortalama mesafenin** tersi. Diğer herkese mesafesi küçük olan node yüksek skor alır.

- **Ne için iyi:** herkese ulaşma hızı. *Örnek:* bir yol ağında ortalama yolculuk kısa olsun diye itfaiye istasyonunu veya depoyu nereye koyacağın; bir haberi en hızlı yayılsın diye kime söyleyeceğin.
- **Dikkat:** disconnected bir graph'ta bazı mesafeler sonsuzdur. Kütüphaneler o zaman her node'un kendi component'i içinde hesaplar ve ulaşabildiği node payıyla ölçekler (networkx böyle yapar).

## Betweenness centrality: arada kim duruyor?

$$C_B(v) = \sum_{s \neq v \neq t} \frac{\sigma_{st}(v)}{\sigma_{st}}$$

Diğer her $s, t$ node çifti için: $\sigma_{st}$ aralarındaki shortest path sayısı, $\sigma_{st}(v)$ bunlardan kaçının $v$'den geçtiği. Bu payları bütün çiftler üzerinden topla. Normalize versiyonlar çift sayısına, $(n-1)(n-2)/2$'ye böler.

- **Ne için iyi:** **aracıları, köprüleri ve darboğazları** bulmak. *Örnek:* satış ekibiyle mühendislik ekibini birbirine bağlayan tek çalışan; aktarmalı uçuşların çoğunun geçtiği havalimanı; trafiğin çoğunun geçtiği router.
- **Az bağlantısı olan bir node'un betweenness'ı çok yüksek olabilir**, eğer iki grup arasındaki tek köprüyse. Bu konunun en önemli dersi bu.
- **Brandes algoritmasıyla** hesaplanır: her node için bir BFS (veya Dijkstra), yani $O(nm)$. Büyük graph'larda başlangıç node'larından bir örneklemle tahmin edilir.

Bir de **edge betweenness** var: aynı sayım edge'ler için. Edge betweenness'ı yüksek edge'ler community'ler arasındaki köprülerdir; Girvan-Newman community detection yöntemi onları tek tek silerek çalışır.

## Eigenvector centrality: önemli arkadaşlar

Fikir: **senin önemin, komşularının öneminin toplamıdır.**

$$x_v = \frac{1}{\lambda} \sum_{u \in N(v)} x_u \qquad \Longleftrightarrow \qquad A\,x = \lambda\,x$$

Bu bir eigenvector denklemi (Linear algebra bölümüne bak): skorlar, adjacency matrix $A$'nın **en büyük** eigenvalue $\lambda$'ya ait eigenvector'ünün elemanlarıdır. Perron-Frobenius teoremine göre connected bir graph'ta bu eigenvector'ün bütün elemanları pozitiftir, yani bir sıralama olarak işe yarar.

**Nasıl hesaplanır: power iteration.** Bütün skorlar = 1 ile başla. Tekrarla: her node'un yeni skoru = komşularının skorlarının toplamı; sonra yeniden ölçekle. Birkaç düzine turdan sonra skorlar değişmeyi bırakır.

- **Ne için iyi:** nüfuz, prestij. *Örnek:* bir bilimsel işbirliği network'ünde, birkaç çok merkezi araştırmacıyla çalışmış biri, çok sayıda kenarda kalan ortak yazarı olan birinden daha önemli olabilir.
- **Dikkat:** directed graph'larda gelen linki olmayan node'lar 0 alır, sadece onların işaret ettiği herkes de öyle. PageRank bunu düzeltir.

## PageRank: rastgele gezgin

PageRank, sağlamlaştırılmış eigenvector centrality'dir; ilk web arama motorları sayfaları böyle sıralıyordu. Bir **rastgele gezgin** düşün:

- $\alpha$ olasılıkla (tipik olarak 0,85) bulunduğu sayfadaki rastgele bir linke tıklar;
- $1 - \alpha$ olasılıkla sıkılır ve tamamen rastgele bir sayfaya atlar ("ışınlanma", teleport).

Bir sayfanın PageRank'i, uzun vadede gezginin **zamanının ne kadarını o sayfada geçirdiğidir**:

$$PR(v) = \frac{1 - \alpha}{n} + \alpha \sum_{u \to v} \frac{PR(u)}{d_{out}(u)}$$

Düz in-degree'den iki farkı var:

1. **Önemli sayfalardan gelen linkler daha değerlidir.** PageRank'i yüksek bir sayfadan gelen link daha çok puan aktarır.
2. **Bir sayfanın oyu** bütün giden linkleri arasında **bölünür**. 2 linki olan bir sayfadan gelen link, 200 linki olan bir sayfadan gelenden daha değerlidir.

Teleport terimi, çıkmaz sayfalar ve kapalı döngüler olsa bile tek bir cevap olmasını garanti eder. Olasılık diliyle PageRank, bir **Markov chain'in stationary distribution'ıdır** (Olasılık bölümüne bak).

<!-- fig:pagerank -->

> **Gerçek hayatta:** Spam'ciler bir zamanlar, sıralamasını şişirmek için hepsi tek bir hedef sayfaya link veren binlerce sahte sayfa oluşturuyordu. PageRank link'leri veren sayfanın sıralamasıyla ağırlıklandırdığı için, kimsenin link vermediği sayfalardan oluşan bir çiftlik çok az puan aktarır: şekilde Spam sayfasının linki Shop'a neredeyse hiç yardım etmiyor. PageRank'in varyantları bugün web'in çok ötesinde kullanılıyor: araştırmacıları atıflara göre sıralamak, protein etkileşim network'lerinde kilit proteinleri bulmak ve gezginin hep *senin* node'una geri ışınlandığı "personalized PageRank" ile öneriler.

## Çözümlü örnek: elle beş node

Bir üçgen A, B, C, artı bir kuyruk: C–D, D–E.

| Node | Degree | Diğerlerine mesafe | Closeness | Üzerinden geçen shortest path'ler | Betweenness (ham / normalize) |
|---|---|---|---|---|---|
| A | 2 | B 1, C 1, D 2, E 3 → toplam 7 | 4/7 = 0,571 | yok | 0 / 0 |
| B | 2 | toplam 7 | 0,571 | yok | 0 / 0 |
| **C** | **3** | 1, 1, 1, 2 → toplam 5 | **4/5 = 0,800** | A–D, A–E, B–D, B–E | **4 / 0,667** |
| D | 2 | C 1, E 1, A 2, B 2 → toplam 6 | 4/6 = 0,667 | A–E, B–E, C–E | 3 / 0,500 |
| E | 1 | D 1, C 2, A 3, B 3 → toplam 9 | 4/9 = 0,444 | yok | 0 / 0 |

Normalize betweenness, node'u içermeyen çift sayısına böler: $(5-1)(5-2)/2 = 6$.

- Burada **C her şeyi kazanıyor**: en çok link, herkese en yakın, en çok shortest path üzerinde.
- **İlginç olan D.** Degree'si A ile aynı (2), ama betweenness'ı 0'a karşı 3: E'ye giden her path D'den geçiyor. D ortadan kalkarsa E kopar. Degree tek başına bunu asla göstermezdi.
- Eigenvector centrality (networkx ile): A ve B 0,497, C 0,604, D 0,342, E 0,155. Üçünün de 2 linki olmasına rağmen A ve B, D'den yüksek; çünkü A ve B iyi bağlantılı üçgene bağlı.

## Hangi ölçü hangi soruyu cevaplar?

Her biri, doğru araç olduğu bir örnek soruyla:

| Ölçü | Soru | Örnek |
|---|---|---|
| **Degree** | En çok direkt teması olan kim? | Hızlı bir anket için önce hangi müşterileri arayacağın |
| **In-degree** | En çok alan kim? | Alışılmadık sayıda göndericiden para alan hesaplar (bir dolandırıcılıktaki toplama hesapları) |
| **Closeness** | Herkese en hızlı kim ulaşır? | Dağıtım merkezini nereye koyacağın; haber hızlı yayılsın diye kimi bilgilendireceğin |
| **Betweenness** | Gruplar arası akışı kim kontrol ediyor? | Bir organizasyondaki aracılar; fraud ring'lerini bankacılık sistemine bağlayan mule hesaplar; kritik router'lar |
| **Eigenvector** | İyi bağlantılılarla bağlantılı olan kim? | Bir sosyal ağda veya yönetim kurulu network'ünde nüfuz |
| **PageRank** | Rastgele bir yürüyüş zamanını nerede geçirir (directed)? | Web sayfalarını, makaleleri atıflara göre, kullanıcıları takipçi graph'ında sıralamak |
| **Katz** | Eigenvector gibi, ama her node bir taban skor alır | Birçok node'un gelen linki olmadığı directed network'ler |

<!-- sim:centrality -->

## Python'da

```python
import networkx as nx

G = nx.Graph([('A','B'), ('A','C'), ('B','C'), ('C','D'), ('D','E')])

print(nx.degree_centrality(G))         # C: 0.75
print(nx.closeness_centrality(G))      # C: 0.8, D: 0.667
print(nx.betweenness_centrality(G))    # C: 0.667, D: 0.5 (normalize)
print(nx.betweenness_centrality(G, normalized=False))   # C: 4, D: 3
print(nx.eigenvector_centrality_numpy(G))
print(nx.pagerank(G, alpha=0.85))

# Directed web graph'ı
W = nx.DiGraph([('Home','Blog'), ('Home','Shop'), ('Home','About'), ('Blog','Home'),
                ('Blog','Shop'), ('Shop','Home'), ('About','Home'), ('Spam','Shop')])
print(nx.pagerank(W))                  # Home 0.427, Shop 0.241, Blog/About 0.151, Spam 0.03

# Büyük graph'lar: 500 örneklenmiş başlangıç node'undan yaklaşık betweenness
big = nx.barabasi_albert_graph(20000, 3, seed=0)
bc = nx.betweenness_centrality(big, k=500, seed=0)

# Personalized PageRank: "u kullanıcısının ziyaret ettiklerine benzer sayfalar"
ppr = nx.pagerank(W, personalization={'Blog': 1})

# Tablo modeli için feature olarak centrality'ler
import pandas as pd
feats = pd.DataFrame({'degree': nx.degree_centrality(G), 'pagerank': nx.pagerank(G),
                      'betweenness': nx.betweenness_centrality(G)})
```

## ML'de nerede karşına çıkar

| Yer | Kullanılan fikir |
|---|---|
| **Fraud ve AML** | Bir hesabın işlem graph'ındaki centrality'leri model feature'ı olarak; yüksek betweenness = olası mule |
| **Churn tahmini** | Arama network'ünde merkezi olan müşteriler diğerlerini etkiler; onlar ayrılınca arkadaşları da gider |
| **Öneri sistemleri** | User–item graph'ında personalized PageRank ("buna benzer pin'ler", "kimi takip etmeli") |
| **Metin** | TextRank: anahtar kelime ve özet çıkarmak için cümle veya kelime graph'ında PageRank |
| **Graph neural network'ler** | GCN'lerde degree normalizasyonu; PageRank tarzı yayılım (APPNP) |
| **Epidemiyoloji** | Önce betweenness'ı veya degree'si yüksek kişileri aşılamak yayılmayı en çok yavaşlatır |

## Problemler ve çözümleri

**1. Soru köprülerle ilgiliyken degree kullanmak.**
- *Tespit:* "en üstteki" node'ların hepsi tek bir yoğun grubun içinde; onları çıkarmak connectivity'yi neredeyse hiç değiştirmiyor.
- *Çözüm:* betweenness kullan (veya articulation point'lere bak).
- *Örnek:* simülasyonda Bora'nın sadece 2 arkadaşı var ama onu çıkarınca network ikiye bölünüyor.

**2. Betweenness çok yavaş.**
- *Tespit:* milyonlarca node'lu bir graph'ta saatler geçmesine rağmen bitmedi ($O(nm)$).
- *Çözüm:* örneklenmiş kaynaklarla yaklaşık hesapla (networkx'te `k=`) ya da C++ ile yazılmış bir graph kütüphanesi kullan (igraph, graph-tool, NetworKit).

**3. Eigenvector centrality directed veya disconnected graph'larda başarısız oluyor.**
- *Tespit:* "power iteration failed to converge" gibi hatalar ya da skoru 0 olan çok sayıda node.
- *Çözüm:* PageRank (teleport iki sorunu da çözer) veya Katz centrality kullan; ya da her connected component için ayrı hesapla.

**4. Farklı graph'lar arasında skor karşılaştırmak.**
- *Tespit:* 100 node'luk bir graph'la 10.000 node'luk bir graph'ın centrality'leri yan yana.
- *Çözüm:* normalize versiyonları kullan ya da her graph içinde sıralamaya veya yüzdeliklere çevir.

**5. Ağırlıkları yok saymak veya yanlış kullanmak.**
- *Tespit:* edge ağırlıkları "güç" anlamına geliyor (daha çok arama = daha güçlü), ama closeness ve betweenness ağırlıkları **mesafe** olarak görür.
- *Çözüm:* `distance=` veya `weight=` vermeden önce gücü mesafeye çevir (ör. $1/w$).
- *Örnek:* her gün birbirini arayan iki kişi "yakın" olmalı, birbirinden uzak değil.

**6. Centrality model feature'ı olunca data leakage.**
- *Tespit:* graph, tahmin tarihinden sonraki veriler kullanılarak kurulmuş.
- *Çözüm:* graph'ı sadece tahmin anında mevcut olan verilerden kur.

## Sık yapılan hatalar

- Hangi centrality olduğunu söylemeden **"en merkezi node" demek**.
- **PageRank'i in-degree sanmak:** link'leri kaynaklarının önemine göre tartar ve her sayfanın oyunu böler.
- **Closeness'ın ortalamayla ilgili olduğunu unutmak**: çok uzaktaki tek bir node onu aşağı çekebilir.
- **Yüksek betweenness'ı "popüler" diye okumak:** bir aracının çok az linki olabilir.

## Kendini test et

<details><summary><b>1. Bir yıldız network'ü: 9 leaf'e bağlı bir merkez. Merkezin normalize betweenness'ı nedir ve neden?</b></summary>

1, yani maksimum. Her leaf çifti (36 çift) sadece merkez üzerinden bağlı ve merkezi içermeyen tam $(10-1)(10-2)/2 = 36$ çift var, yani 36 / 36 = 1. Her leaf'in betweenness'ı 0.
</details>

<details><summary><b>2. İki web sayfasının ikisinin de 10 gelen linki var. PageRank'leri neden çok farklı olabilir?</b></summary>

PageRank her linki, linki veren sayfanın PageRank'iyle tartar ve o sayfanın oyunu bütün giden linkleri arasında böler. Az linkli önemli sayfalardan gelen on link, bilinmeyen sayfalardan ya da yüzlerce sayfaya link veren sayfalardan gelen on linkten çok daha değerlidir.
</details>

<details><summary><b>3. Bir dedikodunun iki departman arasında yayılmasını en az konuşmayla durdurmak istiyorsun. Konuşacağın kişileri bulmana hangi ölçü yardım eder?</b></summary>

Betweenness (ya da belirli bağlantıları bulmak için edge betweenness). Betweenness'ı yüksek kişiler departmanlar arasındaki köprülerdir; onlara ulaşmak dedikodunun gidebileceği shortest yolların çoğunu kapatır.
</details>

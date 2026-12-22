## Bu konu neden önemli?

Şimdiye kadar gördüğün verilerin çoğu bir **tablo**: her müşteri bir satır, her feature bir sütun. Ama önemli bilgilerin çoğu satırların **arasında** yaşar: kim kiminle arkadaş, hangi hesap hangisine para gönderdi, hangi sayfa hangisine link veriyor, hangi ürün hangisiyle birlikte alınıyor. Tablo *şeyleri* saklar. **Graph** ise *şeyleri ve aralarındaki ilişkileri* saklar.

Graph theory bir bulmacayla başladı. 18. yüzyılda Königsberg şehrinde yedi köprü iki adayı ve nehrin iki kıyısını birbirine bağlıyordu. İnsanlar şunu sordu: şehri, her köprüden **tam bir kez** geçerek dolaşabilir misin? Euler, sokakların şeklinin ve köprülerin uzunluğunun önemli olmadığını fark etti. Önemli olan tek şey **hangi kara parçalarının kaç köprüyle bağlı olduğuydu**. Her kara parçasını bir nokta, her köprüyü bir çizgi olarak çizdi ve böyle bir yürüyüşün imkânsız olduğunu gösterdi (nedenini bir sonraki konu anlatıyor). Bu soyutlama, yani sadece noktalar ve çizgiler, bir graph'tır.

> **Gerçek hayatta:** Metro haritası bir graph'tır. Coğrafi olarak bilerek yanlıştır: mesafeler ve kıvrımlar bozulmuştur, ama hangi istasyonun hangisine bağlı olduğu tam olarak doğrudur. Rotanı bulmak için ihtiyacın olan da sadece budur. Graph'lar **yapıyı** tutar, geri kalan her şeyi atar.

## Node'lar ve edge'ler

Bir **graph** $G = (V, E)$ şunlardan oluşur:

- bir **node** (vertex de denir) kümesi $V$: şeyler, ve
- bir **edge** (link de denir) kümesi $E$: birbirine bağlı şey çiftleri.

Birkaç temel kavram, her biri küçük bir arkadaşlık graph'ından örnekle:

| Kavram | Anlamı | Örnek |
|---|---|---|
| **Order** $n = \|V\|$ | Node sayısı | 5 kişi |
| **Size** $m = \|E\|$ | Edge sayısı | 6 arkadaşlık |
| **Adjacent / neighbour** | Bir edge ile bağlı iki node | Ali ile Ece arkadaş |
| **Neighbourhood** $N(v)$ | $v$'nin bütün komşuları | $N(\text{Ece})$ = {Ali, Can, Su, Ada} |
| **Incident** | Bir edge ve uçlarındaki node'lar | Ali–Ece edge'i Ali'ye ve Ece'ye incident |
| **Isolated node** | Hiç edge'i olmayan node | Henüz hiç arkadaşı olmayan yeni kullanıcı |
| **Self-loop** | Bir node'dan kendisine giden edge | Kendi kendine para transfer eden banka hesabı |

## Graph türleri

Her tür gerçek bir örnekle:

| Tür | Özelliği | Gerçek örnek |
|---|---|---|
| **Undirected** | Edge'lerin yönü yok: $uv = vu$ | Facebook arkadaşlığı, bir yolla bağlı iki şehir |
| **Directed** (digraph) | Edge'ler ok $u \to v$; ilişki tek taraflı olabilir | X veya Instagram'da takip, web linkleri, atıflar, para transferleri |
| **Weighted** | Her edge'in bir sayısı var: mesafe, maliyet, güç | Km'li yol haritası, transfer tutarları, ürünler arası benzerlik |
| **Bipartite** | İki node grubu; edge'ler sadece gruplar **arasında** | Kullanıcılar ve aldıkları ürünler; futbolcular ve oynadıkları kulüpler |
| **Multigraph** | Aynı iki node arasında birden fazla edge olabilir | Aynı iki hesap arasında üç ayrı transfer; iki şehir arasında birkaç uçuş |
| **Simple graph** | Undirected, self-loop yok, çoklu edge yok | Çoğu teoremin varsayılanı |
| **Complete graph** $K_n$ | Her çift bağlı: $n(n-1)/2$ edge | Her takımın diğer her takımla bir kez oynadığı lig: 18 takım → 153 maç |

<!-- fig:graphtypes -->

> **Gerçek hayatta:** Aynı veri, sorduğun soruya göre farklı graph'lar olabilir. Banka işlemleri **directed weighted multigraph** olarak (kim kime ne kadar gönderdi, her transfer ayrı) parayı takip etmek için kullanışlıdır. **Undirected weighted** bir graph'a indirgendiğinde (her hesap çifti arasındaki toplam tutar) ise birlikte para hareket ettiren hesap gruplarını bulmak için kullanışlıdır.

**Bipartite testi.** Bir graph, node'larını iki renge boyayıp hiçbir edge aynı renkteki iki node'u birleştirmeyecek şekilde boyayabiliyorsan bipartite'tır. Üçgen (birbirini tanıyan üç arkadaş) iki renge boyanamaz, yani üçgen içeren bir graph bipartite değildir. Genel olarak: bir graph ancak ve ancak **odd cycle (tek uzunlukta döngü)** içermiyorsa bipartite'tır.

## Degree

Bir node'un **degree**'si $d(v)$, ona dokunan edge sayısıdır (self-loop iki sayılır). Arkadaşlık graph'ında arkadaş sayısıdır. **Minimum degree** $\delta(G)$, **maximum degree** $\Delta(G)$ ile gösterilir. Her node'un degree'si aynı $k$ olan graph'a **k-regular** denir.

**Directed** bir graph'ta her node'un iki degree'si vardır:

- **in-degree:** gelen oklar (takipçiler, sayfana gelen linkler, kaç hesaptan para aldığın), ve
- **out-degree:** giden oklar (takip ettiğin hesaplar, sayfandaki linkler, para gönderdiğin hesaplar).

> **Gerçek hayatta:** Bir sosyal medya platformunda ünlü birinin in-degree'si devasadır (milyonlarca takipçi), out-degree'si küçüktür. Spam bot ise tam tersidir: binlerce hesabı takip eder, neredeyse kimse onu geri takip etmez. In-degree / out-degree oranı tek başına bile işe yarar bir fraud feature'ıdır.

### Handshake lemma (tokalaşma lemması)

$$\sum_{v \in V} d(v) = 2\,|E|$$

- $V$: node'ların kümesi; $d(v)$: $v$ node'unun degree'si (kaç edge'e bağlı olduğu); $|E|$: edge sayısı.

**Neden:** her edge'in iki ucu vardır, yani tam iki node'un degree'sine 1 ekler. Graph'taki bütün "edge uçlarını" sayarsan $2m$ bulursun.

**Sonuç:** **tek** degree'li node sayısı her zaman **çifttir**. Bütün degree'lerin toplamı çifttir. Çift degree'ler toplanınca çift sayı verir, demek ki tek degree'lerin toplamı da çift olmalı, bu da ancak çift sayıda tek sayıyla olur.

**Çözümlü örnek (bir parti).** 7 kişilik bir partide herkes tam 3 kişiyle tokalaşabilir mi?

- Model: insanlar node, tokalaşmalar edge. Her node'un degree'si 3 olurdu.
- Degree toplamı: $7 \times 3 = 21$. Ama toplam $2|E|$, yani çift bir sayı olmak zorunda.
- **Sonuç:** imkânsız. 8 kişiyle olur (toplam 24, yani 12 tokalaşma): herkesi bir çembere diz, her kişi iki yanındakiyle ve tam karşısındakiyle tokalaşsın.

**Directed graph'larda:** $\sum_v d_{in}(v) = \sum_v d_{out}(v) = |E|$, çünkü her okun bir kuyruğu ve bir başı vardır.

### Degree distribution

**Degree distribution** $P(k)$, degree'si $k$ olan node'ların payıdır: degree'lerin histogramı. Herhangi bir network'te ilk bakılacak şeydir:

- **Random** bir network'te node'ların çoğunun degree'si ortalamaya yakındır: çan benzeri bir şekil.
- Birçok **gerçek** network'te (web, sosyal ağlar, havayolu rotaları) dağılım aşırı **çarpıktır**: node'ların çoğunun birkaç linki vardır, birkaç **hub**'ın ise devasa sayıda. Havalimanları örnek: çoğunun birkaç rotası vardır, birkaç hub'ın yüzlerce. Bu **scale-free** network'leri network yapısı konusu anlatıyor.

**Ortalama degree** $\bar d = 2m/n$, **density** (olası edge'lerin ne kadarının var olduğu) ise $\dfrac{m}{n(n-1)/2}$. Gerçek network'ler çok **sparse**'tır: Facebook kullanıcılarının milyarlarca olası arkadaştan sadece birkaç yüz arkadaşı vardır.

## Graph'ı saklamak

Aynı graph farklı şekillerde saklanabilir. Her birinin kendi kullanım alanı var:

| Gösterim | Nedir | Bellek | Ne için iyi | Örnek |
|---|---|---|---|---|
| **Edge list** | (u, v) çiftlerinin listesi (ağırlıkla) | $O(m)$ | Dosyada veya veritabanı tablosunda saklamak, veri yüklemek | İşlemlerin CSV'si: `sender, receiver, amount` |
| **Adjacency list** | Her node için komşularının listesi | $O(n + m)$ | Komşular üzerinde gezmek (BFS, DFS); büyük sparse graph'lar | Bir sosyal uygulamada "42 numaralı kullanıcının arkadaşları" |
| **Adjacency matrix** $A$ | $n \times n$ tablo, $i$–$j$ edge ise $A_{ij} = 1$ (veya ağırlık) | $O(n^2)$ | Küçük veya dense graph'lar; lineer cebir (spectral yöntemler, GNN'ler) | 50 istasyonlu bir metro ağı |
| **Incidence matrix** $B$ | $n \times m$ tablo, node $i$ edge $k$'nın ucuysa $B_{ik} = 1$ | $O(nm)$ | Teori, akışlar ve graph Laplacian $L = BB^T$ (işaretlerle) | Elektrik devreleri, network flow problemleri |

**Adjacency matrix gerçekleri**, her biri ileride işe yarayacak:

- Undirected graph → $A$ **simetriktir**. Directed → genelde değil: $A_{ij} = 1$, $i \to j$ demektir.
- **Satır toplamları** degree'yi verir (directed graph'ta out-degree). **Sütun toplamları** in-degree'yi verir.
- Weighted graph'ta $A_{ij}$ ağırlığı tutar.
- $U$ ve $W$ gruplu bipartite bir graph için sadece $|U| \times |W|$ boyutlu **biadjacency** matrisini saklayabilirsin: kullanıcılar ve ürünler için bu, tam olarak recommender sistemlerde kullanılan user–item matrisidir.
- $(A^2)_{ij}$, $i$'den $j$'ye **2 uzunluklu walk** sayısını verir: yani **ortak komşu** sayısını. Genel olarak $(A^k)_{ij}$, $k$ uzunluklu walk sayısıdır. $A^2$'nin köşegeni degree'leri tutar.

## Çözümlü örnek: beş arkadaş

Ali, Ece, Can, Su ve Ada. Arkadaşlıklar: Ali–Ece, Ali–Su, Ece–Can, Ece–Su, Ece–Ada, Su–Ada.

$$A = \begin{array}{c|ccccc} & \text{Ali} & \text{Ece} & \text{Can} & \text{Su} & \text{Ada} \\ \hline \text{Ali} & 0 & 1 & 0 & 1 & 0 \\ \text{Ece} & 1 & 0 & 1 & 1 & 1 \\ \text{Can} & 0 & 1 & 0 & 0 & 0 \\ \text{Su} & 1 & 1 & 0 & 0 & 1 \\ \text{Ada} & 0 & 1 & 0 & 1 & 0 \end{array}$$

- **Degree'ler** (satır toplamları): Ali 2, Ece 4, Can 1, Su 3, Ada 2. En bağlantılı kişi Ece.
- **Handshake kontrolü:** 2 + 4 + 1 + 3 + 2 = 12 = 2 × 6 edge ✓. Tek degree'li node'lar: Can ve Su, yani 2 tane, çift sayı ✓.
- **Ortalama degree** 12 / 5 = 2,4. **Density** 6 / 10 = 0,6: olası arkadaşlıkların %60'ı var (küçük gruplar dense'tir, büyük network'ler değil).
- $A^2$'den **ortak arkadaşlar**: $(A^2)_{\text{Ali,Ada}}$ = (Ali satırı) · (Ada sütunu) = 0·0 + 1·1 + 0·0 + 1·1 + 0·0 = **2** (Ece ve Su). Ali ile Ada henüz arkadaş değil ama 2 ortak arkadaşları var; "Tanıyor olabileceğin kişiler" özelliği onları birbirine ilk önerirdi.

<!-- sim:graphbuild -->

## Subgraph'lar

Her tür bir örnekle:

| Tür | Tanım | Örnek |
|---|---|---|
| **Subgraph** | Node'ların bir kısmı ve aralarındaki edge'lerin bir kısmı | Arkadaşların ve onların bazı arkadaşlıkları |
| **Induced subgraph** | Bir node kümesi $U$ seç ve aralarındaki **bütün** edge'leri tut | "Bir departmandaki 40 çalışan arasındaki network" |
| **Spanning subgraph** | Bütün node'lar, edge'lerin bir kısmı | Sadece otoyolların kaldığı yol ağı; spanning tree (ileriki konu) |
| **$G - v$** | Bir node'u ve bütün edge'lerini sil | "Bu havalimanı kapanırsa network'e ne olur?" |
| **Ego network** | Bir node, komşuları ve onların arasındaki edge'ler | Bir kullanıcının arkadaş çevresi: arkadaşları birbirleriyle de arkadaş mı? |

> **Gerçek hayatta:** Fraud ekipleri şüpheli **subgraph**'lar arar: sadece birbirleriyle, halka şeklinde işlem yapan, dışarıyla hiçbir hareketi olmayan küçük bir hesap grubu. Bu desen tek tek işlemlerden oluşan bir tabloda görünmez, subgraph olarak bakınca ise apaçıktır.

## Graph isomorphism: aynı yapı, farklı çizim

İki graph, birinin node'larını yeniden adlandırarak tam olarak diğerini elde edebiliyorsan **isomorphic**'tir: aynı bağlantılar, belki bambaşka çizilmiş. Graph resmi değil, yapısıdır.

İki graph'ın isomorphic **olmadığını** göstermek için farklı çıkan bir **graph invariant** bul. Invariant'lar isimlere veya çizime bağlı olmayan özelliklerdir:

- node ve edge sayısı,
- **degree sequence** (sıralanmış bütün degree'ler),
- üçgen sayısı,
- bipartite olmak, connected olmak.

**Örnek:** 6 node'lu bir cycle (6'lı halka) ile iki ayrı üçgenin ikisinde de 6 node, 6 edge var ve her node'un degree'si 2. Degree sequence aynı. Ama üçgenlerde 2 üçgen var, halkada hiç yok; halka connected, üçgenler değil. Yani isomorphic **değiller**. Eşit invariant'lar iki graph'ın isomorphic **olduğunu** kanıtlayamaz. Bunun için yeniden adlandırmayı bulman gerekir.

> **Gerçek hayatta:** Kimyacılar iki çizimin aynı molekülü gösterip göstermediğini graph isomorphism ile anlar (atomlar node, bağlar edge). Kod intihali araçları iki programın yapısının graph'larını karşılaştırır; böylece değişken isimlerini değiştirmek kopyayı saklamaz.

## Python'da graph'lar

```python
import networkx as nx
import numpy as np

# Undirected arkadaşlık graph'ı
G = nx.Graph()
G.add_edges_from([('Ali', 'Ece'), ('Ali', 'Su'), ('Ece', 'Can'),
                  ('Ece', 'Su'), ('Ece', 'Ada'), ('Su', 'Ada')])
print(G.number_of_nodes(), G.number_of_edges())     # 5 6
print(dict(G.degree()))                             # {'Ali': 2, 'Ece': 4, ...}
print(nx.density(G))                                # 0.6
print(list(nx.common_neighbors(G, 'Ali', 'Ada')))   # ['Ece', 'Su']

# Adjacency matrix ve A^2
nodes = ['Ali', 'Ece', 'Can', 'Su', 'Ada']
A = nx.to_numpy_array(G, nodelist=nodes)
print(A @ A)                                        # ortak komşular; köşegen = degree

# Directed, weighted: para transferleri
D = nx.DiGraph()
D.add_weighted_edges_from([('acc1', 'acc2', 500), ('acc2', 'acc3', 480), ('acc3', 'acc1', 470)])
print(D.in_degree('acc1'), D.out_degree('acc1'))    # 1 1
print(D['acc1']['acc2']['weight'])                  # 500

# Tablodan (edge list) graph'a
import pandas as pd
df = pd.DataFrame({'sender': ['a', 'a', 'b'], 'receiver': ['b', 'c', 'c'], 'amount': [10, 5, 7]})
T = nx.from_pandas_edgelist(df, 'sender', 'receiver', edge_attr='amount', create_using=nx.DiGraph)

# Bipartite kontrolü ve büyük sparse graph'lar
print(nx.is_bipartite(G))                           # False: Ali-Ece-Su bir üçgen
S = nx.to_scipy_sparse_array(G)                     # büyük graph'lar için sparse matris
```

## ML'de nerede karşına çıkar

| Yer | Graph fikri |
|---|---|
| **Fraud detection** | İşlem graph'ları; degree, in/out oranı, ortak cihaz sayısı gibi feature'lar |
| **Recommender sistemler** | User–item bipartite graph'ı; "bunu alanlar şunu da aldı" = 2 adımlı walk'lar |
| **Sosyal ağlar** | Ortak komşulardan ($A^2$) arkadaş önerisi |
| **Knowledge graph'lar** | Directed etiketli edge'ler olarak bilgiler (İstanbul –bulunduğu yer→ Türkiye); arama motorları ve LLM retrieval kullanır |
| **Graph neural network'ler** | Adjacency matrix, her node'a kimin feature'larını toplayacağını söyler |
| **Clustering** | Similarity graph'ları: her noktayı en yakın komşularına bağla, sonra graph'ı kes (spectral clustering) |

## Problemler ve çözümleri

**1. Directed bir ilişkiyi undirected gibi ele almak.**
- *Tespit:* ilişki tek taraflı olabilir (takip, ödeme, link), ama graph `nx.Graph()` ile kurulmuş.
- *Çözüm:* `nx.DiGraph()` kullan ve in-degree ile out-degree'ye ayrı bak.
- *Örnek:* 5.000 hesabı takip eden bir spam bot, 5.000 arkadaşı olan "popüler" bir kullanıcı gibi görünür.

**2. Tekrarlanan edge'lerin sessizce birleşmesi (veya iki kez sayılması).**
- *Tespit:* edge list'te tekrar eden çiftler var (aynı hesaplar arasında birden fazla işlem) ve `G.number_of_edges()` satır sayısından küçük.
- *Çözüm:* ne istediğine karar ver: `MultiDiGraph` (her işlemi tut) veya weighted graph'a topla (tutarların toplamı, transfer sayısı).
- *Örnek:* iki hesap arasındaki 50 küçük transfer, düz bir `Graph`'ta 1 transferle aynı görünür; oysa bu güçlü bir fraud sinyalidir.

**3. Büyük sparse bir graph için dense adjacency matrix.**
- *Tespit:* bellek hataları. Bir milyon kullanıcı $10^6 \times 10^6$ bir matristir: $10^{12}$ hücre, hücre başına bir byte'la bile yaklaşık 1 TB.
- *Çözüm:* adjacency list'ler veya sparse matrisler (`scipy.sparse`): ortalama 200 arkadaşla bu yaklaşık $2 \times 10^8$ giriş, birkaç GB eder.

**4. Isolated node'ları kaybetmek.**
- *Tespit:* graph bir edge list'ten kurulmuş, dolayısıyla hiç bağlantısı olmayan kullanıcılar graph'ta yok. Ortalamalar yukarı doğru yanlı çıkar.
- *Çözüm:* önce bütün node'ları ekle (`G.add_nodes_from(all_users)`), sonra edge'leri.

**5. Self-loop'lar ve yanlış degree sayımı.**
- *Tespit:* `nx.number_of_selfloops(G) > 0`; degree toplamları tutmuyor.
- *Çözüm:* self-loop'un bir anlamı var mı karar ver (kendine ödeme yapan bir hesap anlamlı olabilir!). Yoksa `G.remove_edges_from(nx.selfloop_edges(G))` ile sil.

## Sık yapılan hatalar

- **Tek taraflı ilişkiler için undirected graph kurmak.**
- **Self-loop'un degree'ye 2 eklediğini unutmak.**
- Birkaç on binden fazla node'lu network'ler için **dense matris kullanmak**.
- Degree sequence'ları aynı diye **iki graph'ın isomorphic olduğu sonucuna varmak**.
- **Ağırlıkları yok saymak**: 10 TL'lik bir transfer ile 1.000.000 TL'lik bir transfer aynı edge değildir.

## Kendini test et

<details><summary><b>1. 9 kişilik bir grupta herkesin grup içinde tam 5 arkadaşı olabilir mi?</b></summary>

Hayır. Degree toplamı 9 × 5 = 45 olurdu, tek bir sayı; ama 2 × (arkadaşlık sayısı)'na, yani çift bir sayıya eşit olmak zorunda. Başka bir deyişle tek degree'li 9 node olurdu, oysa tek degree'li node sayısı çift olmalı.
</details>

<details><summary><b>2. 2 milyon kullanıcı ve 100.000 ürün için "kullanıcı u, ürün p'yi aldı" bilgisini saklıyorsun. Bu ne tür bir graph ve nasıl saklarsın?</b></summary>

Bipartite bir graph (bir tarafta kullanıcılar, diğer tarafta ürünler). Edge list veya sparse bir biadjacency matrisi (2.000.000 × 100.000, çoğu sıfır) olarak sakla. Bu sparse matris, matrix factorization recommender'larının başladığı user–item matrisidir.
</details>

<details><summary><b>3. Undirected bir graph'ta $(A^2)_{ij}$ girişi ne anlama gelir ve bir sosyal uygulama bunu nasıl kullanabilir?</b></summary>

i'den j'ye 2 uzunluklu walk sayısıdır, yani i ile j'nin ortak komşu sayısı. Sosyal uygulama, henüz bağlı olmadığın kişileri ortak arkadaş sayısına göre sıralayabilir ("Tanıyor olabileceğin kişiler").
</details>

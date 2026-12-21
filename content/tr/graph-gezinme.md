## Bu konu neden önemli?

Veri bir graph olunca ilk sorular onun **içinde dolaşmakla** ilgilidir:

- X hesabından Y hesabına bir transfer zinciriyle para ulaşabilir mi?
- Seni ünlü birinden kaç tokalaşma ayırıyor?
- Bu router bozulursa network'ün geri kalanı hâlâ haberleşebilir mi?
- Bir kar küreme aracı hiçbir sokaktan iki kez geçmeden bütün sokakları temizleyebilir mi?

Bunların hepsi **walk, path ve connectivity** sorularıdır. İki basit yöntem, **BFS** ve **DFS**, çoğunu cevaplar. Ayrıca birçok ünlü algoritmanın iskeleti de bunlardır: Dijkstra, PageRank crawler'ları, garbage collector'lar, web crawler'lar, labirent çözücüler ve GNN'lerde komşu örnekleme.

> **Gerçek hayatta:** LinkedIn insanların isminin yanında "1st, 2nd, 3rd" gösterir. Bu sayı, bağlantı graph'ında senden o kişiye olan shortest path'in uzunluğudur ve bir breadth-first search ile hesaplanır.

## Walk, trail, path ve cycle

Graph'ta edge'ler boyunca node'dan node'a yürüdüğünü düşün. Neyin tekrar edebildiğine göre her rota türünün bir adı var:

| Ad | Edge tekrarı? | Node tekrarı? | Gerçek örnek |
|---|---|---|---|
| **Walk** | olabilir | olabilir | Bir kuryenin gerçek GPS izi: U dönüşleri, aynı sokaktan iki kez geçiş |
| **Trail** | yok | olabilir | Aynı sokağı iki kez temizlemeyen ama aynı kavşaktan birkaç kez geçen kar küreme rotası |
| **Path** | yok | yok | Evden işe, aynı kavşaktan iki kez geçmeyen temiz bir rota |
| **Closed walk / circuit** | (circuit: yok) | başladığı yerde biter | Garaja geri dönen bir otobüs hattı |
| **Cycle** | yok | yok, sadece başlangıç = bitiş | Hesap halkası: A, B'ye öder; B, C'ye; C, A'ya |

Bir walk'ın **length**'i edge sayısıdır. $k$ edge'li bir cycle **k-cycle**'dır: üçgen bir 3-cycle'dır.

<!-- fig:walktypes -->

İşe yarar bir gerçek: **u'dan v'ye her walk, u'dan v'ye bir path içerir.** Walk bir node'u iki kez ziyaret ediyorsa, iki ziyaret arasındaki döngüyü kes; hiçbir şey tekrar etmeyene kadar sürdür. Yani "u'dan v'ye hiç ulaşabilir miyim?" sorusu için path'ler yeter.

## Distance ve connectivity

**Distance** $d(u, v)$, u ile v arasındaki **en kısa** path'in uzunluğudur. Hiç path yoksa $d(u, v) = \infty$.

| Kavram | Anlamı | Örnek |
|---|---|---|
| **Connected** | Her node çifti arasında bir path var | Bir ülkenin karayolu ağı (adaları saymazsak) |
| **Connected component** | Herkesin herkese ulaşabildiği en büyük parça | Hiç karışmayan ayrı arkadaş grupları |
| **Giant component** | Node'ların çoğunu içeren tek bir component | Çoğu sosyal ağda kullanıcıların %90'dan fazlası tek bir giant component'tedir |
| $v$'nin **eccentricity**'si | $v$'den herhangi bir node'a olan en büyük distance | Evinin istasyonundan en uzak istasyona kaç durak |
| **Diameter** | Graph'taki en büyük distance | Ünlü "altı derece ayrılık": insanlar arası tipik mesafe küçüktür |
| **Bridge (cut edge)** | Silinince graph'ı bölen edge | Bir köye giden tek yol |
| **Articulation point (cut vertex)** | Silinince graph'ı bölen node | Birkaç küçük havalimanının tek bağlantısı olan havalimanı |

> **Gerçek hayatta:** Network mühendisleri bridge ve articulation point'leri özellikle arar. Bozulunca şirket network'ünü ikiye bölen tek bir router bir **single point of failure**'dır; onu ortadan kaldırmak için yedek bir link eklerler.

**Directed graph'larda** "connected" ikiye ayrılır:

- **Strongly connected:** **okları takip ederek** her node'dan her node'a gidebilirsin. Örnek: bir şehrin tek yönlü sokakları strongly connected olmalı, yoksa bazı yerlere girilir ama çıkılamaz.
- **Weakly connected:** okların yönünü yok sayarsan connected.

## BFS: breadth-first search

**Fikir:** suya atılan taşın halkaları gibi yayıl. Önce mesafesi 1 olan herkesi ziyaret et, sonra mesafesi 2 olanları, ve böyle devam.

**Araç:** bir **queue** (ilk giren ilk çıkar), fırındaki sıra gibi.

1. Başlangıç node'unu queue'ya koy, keşfedildi olarak işaretle, mesafesi 0.
2. Queue'nun önündeki node'u al.
3. Henüz keşfedilmemiş her komşusunu keşfedildi olarak işaretle, mesafesini (mevcut + 1) yap ve queue'nun sonuna ekle.
4. Queue boşalana kadar tekrarla.

BFS bir "halkayı" bitirmeden sonrakine geçmediği için bir node'a ilk ulaştığı yol bir shortest path'tir. Yani **unweighted bir graph'ta BFS shortest path'leri bulur.** (Ağırlık varsa Dijkstra gerekir: bir sonraki konu.)

## DFS: depth-first search

**Fikir:** bir labirenti hep keşfedilmemiş bir koridora girerek keşfet; çıkmaz sokağa gelince keşfedilmemiş koridoru olan son kavşağa geri dön (**backtracking**).

**Araç:** bir **stack** (son giren ilk çıkar), üst üste konmuş tabaklar gibi; ya da doğrudan recursion.

1. Başlangıç node'unu stack'e koy.
2. En üstteki node'u al. Zaten ziyaret edildiyse geç. Değilse ziyaret et ve ziyaret edilmemiş komşularını stack'e it.
3. Stack boşalana kadar tekrarla.

DFS genişlemeden önce derine iner. Shortest path **vermez**, ama şunlar için doğru araçtır:

- **Cycle detection:** DFS, mevcut dalda hâlâ "açık" olan bir node'a ulaşırsa cycle vardır. Örnek: yazılım paketleri arasında döngüsel bağımlılık bulmak.
- **Topological sort:** görevleri, her biri bağlı olduğu görevlerden sonra gelecek şekilde sıralamak. Örnek: feature'ları üretmeden önce ham tabloları yüklemesi, eğitimden önce feature'ları üretmesi gereken bir data pipeline.
- **Labirent ve bulmaca çözmek:** sona kadar bir rota dene, takılınca geri dön.
- **Bridge ve articulation point bulmak** (küçük bir ek kayıtla).

BFS de DFS de her node'a ve her edge'e sabit sayıda bakar, yani ikisi de $O(n + m)$'de çalışır: graph'ın boyutunda lineer.

## Çözümlü örnek: 10 kişilik network'te BFS ve DFS

On kişi, A–J. Arkadaşlıklar: A–B, A–C, B–D, B–E, C–F, C–G, D–H, E–H, E–F, F–I, G–I, H–J, I–J. Komşular alfabetik sırayla alınıyor.

**A'dan BFS:**

| Adım | Queue'dan alınan | Yeni komşular (mesafe) | Sonraki queue |
|---|---|---|---|
| 1 | A (0) | B (1), C (1) | B C |
| 2 | B | D (2), E (2) | C D E |
| 3 | C | F (2), G (2) | D E F G |
| 4 | D | H (3) | E F G H |
| 5 | E | yok: F ve H zaten keşfedildi | F G H |
| 6 | F | I (3) | G H I |
| 7 | G | yok | H I |
| 8 | H | J (4) | I J |
| 9–10 | I, J | yok | boş |

- **Ziyaret sırası:** A B C D E F G H I J.
- **Mesafeler:** B, C 1'de; D, E, F, G 2'de; H, I 3'te; J 4'te. Yani J, A'dan 4 tokalaşma uzakta.
- **A → J shortest path:** J'den parent'ları geriye takip et: J ← H ← D ← B ← A, yani A–B–D–H–J.

**A'dan DFS:** A → B → D → H → E (H'nin ziyaret edilmemiş ilk komşusu) → F → C → G → I → J. Rota bir zincir boyunca derine iner ve ancak sonda geri döner. DFS ağacı uzun tek bir çizgidir; BFS ağacı kısa ve gür.

<!-- sim:bfsdfs -->

## Component'leri saymak

Bütün connected component'leri bulmak için node'ları sırayla dolaş. Henüz ziyaret edilmemiş bir node'a rastladığında ondan yeni bir BFS veya DFS başlat: o aramanın ulaştığı her şey bir component'tir. Başlatmak zorunda kaldığın arama sayısı, component sayısıdır.

> **Gerçek hayatta:** Bir ödeme network'ünde sadece birbirine ödeme yapan, network'ün geri kalanına hiç dokunmayan 15 hesaplık bir component, klasik bir **fraud ring** sinyalidir. Müşteri verisinde "aynı telefon numarası, adres veya cihazı paylaşıyor" graph'ının component'leri **entity resolution** için kullanılır: bir component'teki bütün kayıtlar büyük ihtimalle aynı kişiye veya haneye aittir.

## Euler: her edge tam bir kez

Königsberg'e dönelim. **Her edge'i tam bir kez** kullanan bir walk'a **Euler trail** (Euler path da denir) denir. Başladığı yerde de bitiyorsa **Euler circuit**'tir. Euler'in kuralı sadece degree'lere bakar. Connected bir graph için:

- **Euler circuit** var ⇔ **her** node'un degree'si çift.
- **Euler path** (kapalı olmayan) var ⇔ **tam iki** node'un degree'si tek. Path bunlardan birinde başlayıp diğerinde bitmek zorunda.
- İkiden fazla tek degree'li node ⇒ imkânsız.

**Neden:** walk bir node'dan her geçtiğinde bir edge'le girer, bir edge'le çıkar: 2 edge. Yani yürüyüşün ortasında her node edge'lerini çiftler halinde kullanır. Sadece başlangıç ve bitişte eşsiz bir edge kalabilir.

**Königsberg:** dört kara parçasının degree'leri 3, 3, 5, 3. Dört tek node ⇒ böyle bir yürüyüş yok. Herhangi bir köprüyü kaldırırsan tam iki tek node kalır ve yürüyüş mümkün olur.

<!-- fig:konigsberg -->

> **Gerçek hayatta:** Bir postacı veya kar küreme aracı **her sokağı** olabildiğince az tekrarla dolaşmak ister: bu **Chinese postman problem**'dir. Bütün kavşakların degree'si çiftse Euler circuit sıfır tekrar demektir. Değilse tek kavşakları eşleyen en ucuz sokak kümesini tekrarlarsın. Genom birleştirme de aynı fikri kullanır: DNA okumaları bir **de Bruijn graph**'ında Euler path bulunarak birbirine yapıştırılır.

Directed graph'larda kural şöyle olur: her node'da **in-degree = out-degree** ise (ve graph connected ise) Euler circuit vardır.

## Hamilton: her node tam bir kez

**Hamiltonian path** **her node'u tam bir kez** ziyaret eder. **Hamiltonian cycle** ayrıca başlangıca döner. Euler sorusunda "edge" yerine "node" yazılmış gibi görünür ama çok daha zordur:

- **Basit bir degree kuralı yok.** Bir Hamiltonian cycle olup olmadığına karar vermek **NP-complete**'tir: her graph'ta hızlı çalışan bilinen bir algoritma yok.
- **Yeterli** koşullar var. **Dirac teoremi:** $n \ge 3$ node'lu simple bir graph'ta her node'un degree'si en az $n/2$ ise Hamiltonian cycle vardır. **Ore teoremi:** komşu olmayan her node çifti için $d(u) + d(v) \ge n$ ise de aynısı geçerlidir.
- Yeterli koşulun sağlanmaması cycle olmadığı anlamına gelmez. 10 node'luk basit bir halkanın degree'leri 2 < 5'tir, ama halkanın kendisi bir Hamiltonian cycle'dır.

**Örnek:** bir satış temsilcisi 8 müşteri ofisini her birini bir kez ziyaret edip eve dönmeli. Her olası ziyaret sırası, ofislerin complete graph'ında bir Hamiltonian cycle'dır. En iyisi (toplam mesafesi en kısa olanı) **travelling salesman problem (TSP)**'dir. 8 ofis bile 7!/2 = 2.520 farklı tur verir; 20 ofis yaklaşık $6 \times 10^{16}$. Heuristic ve metaheuristic bölümü (simulated annealing, genetic algorithm, ant colony) bu yüzden var.

| | Euler | Hamilton |
|---|---|---|
| Her … bir kez ziyaret | **edge** | **node** |
| Test | tek degree'li node'ları say: kolay, $O(n + m)$ | NP-complete: hızlı genel test yok |
| Gerçek problem | sokak temizliği, posta dağıtımı, tek çizgide çizim | teslimat turları, TSP, devre kartı delme |

## Python'da

```python
import networkx as nx

G = nx.Graph([('A','B'),('A','C'),('B','D'),('B','E'),('C','F'),('C','G'),('D','H'),
              ('E','H'),('E','F'),('F','I'),('G','I'),('H','J'),('I','J')])

# BFS: mesafeler ve shortest path (unweighted)
print(nx.single_source_shortest_path_length(G, 'A'))   # {'A': 0, 'B': 1, ..., 'J': 4}
print(nx.shortest_path(G, 'A', 'J'))                    # ['A', 'B', 'D', 'H', 'J']
print(list(nx.bfs_tree(G, 'A').edges()))

# DFS sırası
print(list(nx.dfs_preorder_nodes(G, 'A')))              # A B D H E F C G I J

# Connectivity
print(nx.is_connected(G), nx.number_connected_components(G))
print(nx.diameter(G), nx.eccentricity(G, 'A'))          # 4 4
print(list(nx.bridges(G)), list(nx.articulation_points(G)))

# Euler
K = nx.MultiGraph([('A','C'),('A','C'),('B','C'),('B','C'),('A','D'),('B','D'),('C','D')])
print(nx.is_eulerian(K), nx.has_eulerian_path(K))       # False False (Königsberg)

# Directed: strong ve weak, bir pipeline'ın topological sırası
D = nx.DiGraph([('raw', 'clean'), ('clean', 'features'), ('features', 'train'), ('raw', 'eda')])
print(nx.is_strongly_connected(D), nx.is_weakly_connected(D))  # False True
print(list(nx.topological_sort(D)))                     # raw, clean'den önce; clean, features'tan önce ...
```

## ML'de nerede karşına çıkar

| Yer | Kullanılan fikir |
|---|---|
| **Fraud ve AML** | Component'ler ve işaretli bir hesapla diğerleri arasındaki kısa path'ler ("bilinen bir dolandırıcıya 2 adım uzaklıkta") |
| **Entity resolution** | "Bir kimlik bilgisini paylaşıyor" graph'ının connected component'leri |
| **Data pipeline'lar (Airflow, dbt)** | DAG'ler; cycle detection ve topological sort görevlerin çalışma sırasını belirler |
| **Neural network'ler** | Backpropagation, computation graph üzerinde ters topological sırayla çalışır |
| **GNN'ler** | "k-hop neighbourhood"lar BFS katmanlarıdır; GraphSAGE komşuları katman katman örnekler |
| **Clustering** | DBSCAN'in cluster'ları, "yoğun komşu" graph'ının connected component'leridir |

## Problemler ve çözümleri

**1. DFS büyük bir graph'ta çöküyor.**
- *Tespit:* uzun bir zincirde recursive DFS ile `RecursionError: maximum recursion depth exceeded`.
- *Çözüm:* simülasyondaki gibi açık bir stack kullan (iterative DFS) ya da zaten iterative olan kütüphane fonksiyonlarını kullan.
- *Örnek:* 50.000 işlemlik bir zincir, Python'un varsayılan 1.000 iç içe çağrı limitini aşar.

**2. Arama hiç bitmiyor.**
- *Tespit:* cycle içeren bir graph'ta döngü dönmeye devam ediyor ve bellek büyüyor.
- *Çözüm:* bir `visited` kümesi tut ve hiçbir node'u iki kez işleme.
- *Örnek:* A → B → C → A bir cycle'dır; `visited` olmadan arama sonsuza kadar döner.

**3. Weighted bir graph'ta BFS mesafeleri kullanmak.**
- *Tespit:* edge'lerin maliyetleri farklı (km, dakika, ücret), ama `shortest_path`'i `weight=` olmadan kullandın.
- *Çözüm:* Dijkstra kullan (`nx.shortest_path(G, s, t, weight='w')`).
- *Örnek:* 100'er km'lik 2 edge'li bir rota, 10'ar km'lik 3 edge'li bir rotaya kaybeder; ama BFS 2 edge'liyi seçer.

**4. Disconnected bir graph'ta istatistik hesaplamak.**
- *Tespit:* `nx.diameter` "Found infinite path length" hatası veriyor ya da ortalama mesafeler sonsuz çıkıyor.
- *Çözüm:* bunları en büyük component'te hesapla (`G.subgraph(max(nx.connected_components(G), key=len))`) ve bunun kaç node'u kapsadığını raporla.

**5. Weak ve strong connectivity'yi karıştırmak.**
- *Tespit:* `nx.is_connected` bir `DiGraph`'ta hata veriyor ya da "connected" bir tek yön sisteminde hâlâ ulaşılamayan yerler var.
- *Çözüm:* hangi soruyu sorduğuna karar ver: `is_strongly_connected` (okları takip ederek her yere ulaşabilir misin?) veya `is_weakly_connected`.

**6. Büyük bir graph'ta Hamilton veya TSP'yi tam çözmeye çalışmak.**
- *Tespit:* node ekledikçe çalışma süresi patlıyor.
- *Çözüm:* heuristic'ler (nearest neighbour + 2-opt) veya metaheuristic'ler; tam çözücüleri sadece küçük problemlerde kullan.

## Sık yapılan hatalar

- **Euler ile Hamilton'u karıştırmak:** Euler **edge**'lerle, Hamilton **node**'larla ilgilidir.
- **Her walk'a "path" demek:** path hiçbir node'u tekrar etmez.
- Euler kuralındaki **connectivity koşulunu unutmak**: çift degree'li iki ayrı cycle'ın Euler circuit'i yoktur.
- **DFS'in shortest path bulduğunu sanmak:** sadece BFS bulur, o da ağırlık yokken.
- **Dirac koşulu sağlanmıyorsa "Hamiltonian cycle yok" sanmak:** koşul yeterlidir, gerekli değildir.

## Kendini test et

<details><summary><b>1. Bir parkta degree'leri 2, 4, 4, 2, 2 olan 5 kavşak var ve bütün yollar birbirine bağlı. Koşucu her yoldan tam bir kez geçip başladığı yerde bitirebilir mi?</b></summary>

Evet. Park connected ve her kavşağın degree'si çift, yani bir Euler circuit var. Koşucu herhangi bir yerden başlayabilir.
</details>

<details><summary><b>2. Bir sosyal uygulamanın kullanıcıları arasındaki "ayrılık derecesini" istiyorsun. BFS mi, DFS mi?</b></summary>

BFS. Node'ları mesafe sırasıyla ziyaret eder, yani bir kullanıcıya ilk ulaştığı yol shortest path'tir. DFS aynı kullanıcıya önce uzun bir dolambaçla ulaşabilir.
</details>

<details><summary><b>3. Bir graph'ta 10 node, 3 connected component var ve hiç cycle yok. Kaç edge'i vardır?</b></summary>

7. Cycle'sız her component bir tree'dir ve $k$ node'lu bir tree'nin $k - 1$ edge'i vardır. 3 component üzerinden toplarsak: $10 - 3 = 7$. Tree'lere ileriki konularda döneceğiz.
</details>

## Bu konu neden önemli?

**Tree**, en basit connected graph'tır: her şeyi bir arada tutmaya yetecek kadar edge, bir fazlası değil. Tree'ler bilgisayar biliminde ve ML'de her yerdedir: klasör sistemleri, organizasyon şemaları, soy ağaçları, bir web sayfasının HTML'i, bir **decision tree** modeli, **hierarchical clustering**'in birleşme geçmişi.

**Minimum spanning tree (MST)** çok pratik bir soruyu cevaplar: **her şeyi birbirine bağlamanın en ucuz yolu ne?** Her eve kablo, her binaya boru, köyler arasına yol; toplam maliyet en küçük olacak şekilde. Ve küçük bir değişiklikle aynı algoritma bir clustering yöntemine dönüşür.

> **Gerçek hayatta:** Bir telekom şirketi 40 köye fiber götürmek zorunda. Her köy çifti arasında direkt kablo gerekmez; sadece her köyün network üzerinden **ulaşılabilir** olması gerekir. Böyle en ucuz network, "olası kablo güzergâhları" graph'ının bir MST'sidir.

## Tree nedir?

**Tree**, **connected** olan ve **hiç cycle'ı olmayan** bir graph'tır. $n$ node'lu bir graph için şu ifadelerin hepsi aynı şeyi söyler (herhangi biri onu tree yapar):

| Özellik | Neden önemli | Örnek |
|---|---|---|
| Connected, cycle yok | Tanım | Bir soy ağacı (akraba evliliği olmadan) |
| Connected ve tam $n - 1$ edge | Hızlı test: edge'leri say | 9 yolla bağlı, hepsine ulaşılabilen 10 kasaba: tree olmak zorunda |
| Cycle yok ve tam $n - 1$ edge | Diğer hızlı test | |
| Herhangi iki node arasında **tam bir path** | Alternatif yok, yedek yok | Klasör sisteminde her dosyaya tam bir yol vardır: `/home/ali/notes.txt` |
| **Herhangi** bir edge'i silmek onu böler | Her edge bir **bridge**'dir: tree'nin yedeği yoktur | Tree şeklindeki bir su şebekesinde bir kesinti bazı evleri susuz bırakır |
| **Herhangi** bir edge eklemek tam bir cycle oluşturur | MST ispatlarında işe yarar | Tree şeklindeki sokaklara bir çevre yolu eklemek bir döngü oluşturur |

**Neden $n - 1$ edge:** $n$ ayrı node'la başla ($n$ parça). Cycle oluşturmayan her edge iki parçayı birleştirir ve parça sayısını 1 azaltır. 1 parçaya inmek için tam $n - 1$ böyle edge gerekir.

Biraz daha terim, her biri bir örnekle:

- **Leaf:** degree'si 1 olan node. En az 2 node'lu her tree'nin **en az iki leaf'i** vardır (bir path boyunca gidebildiğin kadar git: cycle olmadığı için iki yönde de bir çıkmaza varmak zorundasın). *Örnek:* bir dosya sistemindeki dosyalar (klasörler değil).
- **Forest:** cycle'sız bir graph, yani yan yana birkaç tree. $n$ node ve $c$ component ile $n - c$ edge'i vardır. *Örnek:* birkaç ayrı soy ağacı.
- **Rooted tree:** bir node'u **root** olarak seç; o zaman her node'un bir **parent**'ı (root hariç), **children**'ı ve bir **depth**'i olur. *Örnek:* root'u CEO olan bir organizasyon şeması. Bir decision tree modeli rooted bir tree'dir: her iç node bir soru sorar, her leaf bir tahmin verir.
- **Binary tree:** her node'un en fazla iki child'ı var. *Örnek:* "yaş < 30? evet / hayır" diye bölen bir decision tree.

## Spanning tree'ler

Connected bir graph'ın **spanning tree**'si, tree olan ve **bütün** node'ları içeren bir subgraph'tır. Graph'ı mümkün olan en az edge'le ($n - 1$) connected tutar.

- Her connected graph'ın en az bir spanning tree'si vardır: cycle üzerindeki edge'leri, hiç cycle kalmayana kadar silmeye devam et. Walk konusundaki BFS ve DFS ağaçları spanning tree'dir.
- Bir graph'ın genelde **çok sayıda** spanning tree'si vardır. Complete graph $K_n$'in $n^{n-2}$ tane vardır (**Cayley formülü**): $K_4$'ün $4^2 = 16$, $K_{10}$'un 100 milyon. Herhangi bir graph için bu sayı Laplacian matrisinden hesaplanabilir (**Kirchhoff matrix-tree teoremi**).

> **Gerçek hayatta:** Ethernet switch'leri bir "spanning tree protocol" çalıştırır. Yedek kabloları olan bir network'te cycle'lar vardır ve broadcast mesajları sonsuza kadar döner. Switch'ler bir spanning tree üzerinde anlaşır, sadece onun linklerini kullanır ve diğer kabloları bir link bozulduğunda kullanmak üzere yedekte tutar.

## Minimum spanning tree

**Weighted** connected bir graph'ta **minimum spanning tree**, toplam edge ağırlığı en küçük olan spanning tree'dir.

İki basit gerçek, aşağıdaki greedy algoritmaları doğru kılar (bütün ağırlıkların farklı olduğunu varsay):

- **Cut property:** node'ları herhangi iki gruba ayır. Gruplar arasından geçen en ucuz edge MST'dedir. *Sezgi:* iki grup bir şekilde bağlanmak zorunda ve o edge'den ucuzu yok.
- **Cycle property:** herhangi bir cycle'daki en pahalı edge MST'de **değildir**. *Sezgi:* onu at; cycle'ın geri kalanı uçlarını daha ucuza bağlamaya devam eder.

## Kruskal algoritması

**Fikir:** edge'leri **en ucuzdan en pahalıya** gez. Bir cycle kapatmayacaksa edge'i al.

1. Bütün edge'leri ağırlığa göre sırala.
2. Her node kendi parçası olarak başla ($n$ tek node'luk bir forest).
3. Sırayla her edge için: iki ucu **farklı** parçalardaysa al (parçalar birleşir). **Aynı** parçadaysa atla: cycle oluştururdu.
4. $n - 1$ edge'den sonra dur.

"Aynı parça mı?" kontrolü hızlıca bir **union-find** (disjoint set) yapısıyla yapılır. Toplam maliyet: $O(m \log m)$, sıralama baskın.

## Prim algoritması

**Fikir:** bir başlangıç node'undan **tek** bir tree büyüt, Dijkstra gibi; her zaman **tree'yi yeni bir node'a bağlayan en ucuz edge'i** ekle.

1. Herhangi bir node'u tree olarak başlat.
2. Bir ucu tree'nin içinde, bir ucu dışında olan bütün edge'ler arasından en ucuzunu al.
3. Bütün node'lar içeride olana kadar tekrarla.

Heap ile maliyeti $O(m \log n)$'dir. Dense graph'larda genelde Prim, sparse graph'larda Kruskal tercih edilir. İkisi de bir MST verir; ağırlıklar farklıysa aynı MST'yi.

## Çözümlü örnek: 6 kasaba için kablo

Olası kablo güzergâhları (km): A–B 4, A–C 2, B–C 5, B–D 10, C–E 3, E–D 4, C–D 8, E–F 7, D–F 11.

**Kruskal**, sıralı edge'ler: A–C 2, C–E 3, A–B 4, E–D 4, B–C 5, E–F 7, C–D 8, B–D 10, D–F 11.

| Edge | Ağırlık | Karar | Sonraki parçalar |
|---|---|---|---|
| A–C | 2 | al | {A,C} {B} {D} {E} {F} |
| C–E | 3 | al | {A,C,E} {B} {D} {F} |
| A–B | 4 | al | {A,B,C,E} {D} {F} |
| E–D | 4 | al | {A,B,C,D,E} {F} |
| B–C | 5 | **atla**: B ve C zaten aynı parçada (A–B–C bir cycle olurdu) | aynı |
| E–F | 7 | al: 5. edge, bitti | {A,B,C,D,E,F} |

**MST = A–C, C–E, A–B, E–D, E–F, toplam 2 + 3 + 4 + 4 + 7 = 20 km.** Plansız direkt seçenekler (ör. B–D 10 ve D–F 11 kullanmak) çok daha pahalıya gelirdi.

**A'dan Prim:** A–C (2) → C–E (3) → A–B (4), E–D (4) ile eşit, sıra fark etmez → E–D (4) → E–F (7). Aynı tree, aynı 20 km.

<!-- fig:kruskal -->

## Clustering için MST

İşte o küçük değişiklik. **Kruskal'ı çalıştır, ama 1 yerine $k$ parça kalınca dur.** Aynısı: tam MST'yi kur ve **en pahalı $k - 1$ edge'ini sil**. Kalan parçalar $k$ cluster'dır.

Neden mantıklı: MST her noktayı önce yakınındaki noktalara bağlar. Uzun MST edge'leri gruplar arasındaki "köprüler"dir. En uzun köprüleri kesmek grupları ayırır.

Bu tam olarak **single-linkage hierarchical clustering**'dir: en yakın iki cluster'ı birleştir; iki cluster arasındaki mesafe, en yakın nokta çiftlerinin mesafesidir. Kruskal'ın birleştirme sırası, single-linkage dendrogram'ıdır.

Çözümlü örnekte en pahalı MST edge'ini (E–F, 7) kesmek 2 cluster verir: {A, B, C, D, E} ve {F}.

<!-- sim:mstlab -->

Güçlü ve zayıf yanlar, her biri bir örnekle:

- **Her şekilde cluster bulur.** *Örnek:* iki uzun kıvrık nokta bandı (iki hilal gibi) doğru ayrılır; k-means ise onları düz bir çizgiyle ortadan keserdi.
- **Chaining.** İki grup arasındaki ince bir nokta dizisi onları tek bir cluster'a bağlar. *Örnek:* aralarındaki yol boyunca oturan birkaç kişiyle birbirine bağlanan iki müşteri mahallesi tek bir cluster olarak çıkar.
- **Outlier'lara hassas.** Uzaktaki tek bir nokta kendi cluster'ını alır ve $k$'lerinden birini harcar. *Örnek:* $k = 3$ ile iki gerçek cluster artı tek bir tuhaf veri noktasından oluşan bir cluster alabilirsin.

## Spanning tree'lerin diğer kullanımları

| Kullanım | Fikir | Örnek |
|---|---|---|
| **Maximum spanning tree** | Ağırlıkları negatif yap (ya da azalan sırada sırala) | Bir network'teki en güçlü ilişkileri okunabilir bir "omurga" olarak tutmak |
| **Chow-Liu tree** | Ağırlık = feature'lar arası mutual information olan maximum spanning tree | Bir joint distribution'a yaklaşan en iyi tree şeklindeki Bayesian network |
| **Finansal korelasyon network'leri** | Mesafe $\sqrt{2(1 - \rho)}$ ile hisselerin MST'si | Hangi hisselerin birlikte hareket ettiğini gösterir; sektörler dallar olarak ortaya çıkar |
| **Görüntü segmentasyonu** | Ağırlık = renk farkı olan piksel MST'si, uzun edge'leri kes | Nesneleri arka plandan ayırmak |
| **Yaklaşık TSP** | Bir MST'nin etrafında dolaş, tekrar eden node'ları atla | En fazla optimumun iki katı uzunlukta bir tur (üçgen eşitsizliği varken) |

> **Gerçek hayatta:** "Piyasa haritası" hazırlayan analistler 500 hissenin korelasyon matrisini alır, korelasyonları mesafeye çevirir ve MST'yi çizer. 124.750 olası linkten sadece 499'u kalır: bankalar bir dalda, enerji şirketleri başka bir dalda, teknoloji üçüncü bir dalda toplanır.

## Python'da

```python
import networkx as nx

G = nx.Graph()
G.add_weighted_edges_from([('A','B',4), ('A','C',2), ('B','C',5), ('B','D',10), ('C','E',3),
                           ('E','D',4), ('C','D',8), ('E','F',7), ('D','F',11)])

T = nx.minimum_spanning_tree(G, algorithm='kruskal')   # veya 'prim'
print(sorted(T.edges(data='weight')))                  # 5 edge
print(T.size(weight='weight'))                         # 20.0
print(nx.is_tree(T), T.number_of_edges() == G.number_of_nodes() - 1)

# MST clustering: en ağır k-1 edge'i sil
k = 2
heavy = sorted(T.edges(data='weight'), key=lambda e: -e[2])[:k - 1]
T.remove_edges_from([(u, v) for u, v, _ in heavy])
print(list(nx.connected_components(T)))                # [{'A','B','C','D','E'}, {'F'}]

# Noktalar için aynısı: single-linkage clustering
import numpy as np
from sklearn.cluster import AgglomerativeClustering
X = np.random.default_rng(0).normal(size=(30, 2))
labels = AgglomerativeClustering(n_clusters=3, linkage='single').fit_predict(X)

# K4'ün spanning tree sayısı (Cayley: 4^2 = 16)
print(round(nx.number_of_spanning_trees(nx.complete_graph(4))))
```

## Problemler ve çözümleri

**1. Graph connected değil.**
- *Tespit:* `nx.is_connected(G)` False; "MST"nin $n - 1$'den az edge'i var.
- *Çözüm:* bir **minimum spanning forest** elde edersin (her component için bir tree). Bunun yeterli olup olmadığına ya da eksik bağlantıların eklenmesi gerekip gerekmediğine karar ver (ör. daha pahalı bir uzak mesafe linki).

**2. "Benzerlik" anlamına gelen ağırlıklar.**
- *Tespit:* büyük ağırlık daha yakın demek (korelasyon, mutual information), ama *minimum* spanning tree istedin.
- *Çözüm:* `nx.maximum_spanning_tree` kullan ya da önce benzerliği mesafeye çevir ($1 - \text{sim}$, $\sqrt{2(1 - \rho)}$).

**3. MST clustering'de chaining.**
- *Tespit:* bir dev cluster artı birkaç minik cluster; scatter plot gruplar arasında nokta "köprüleri" gösteriyor.
- *Çözüm:* average veya Ward linkage, HDBSCAN kullan ya da MST'yi kurmadan önce düşük yoğunluklu noktaları çıkar.

**4. Outlier'lar cluster yiyor.**
- *Tespit:* bazı cluster'larda 1 veya 2 nokta var.
- *Çözüm:* önce outlier'ları çıkar veya işaretle, ya da daha fazla cluster iste ve minik olanları "noise" olarak birleştir.

**5. Çok sayıda nokta üzerinde complete graph kurmak.**
- *Tespit:* 100.000 nokta yaklaşık $5 \times 10^9$ çift demek: bellek biter.
- *Çözüm:* bir kNN graph'ı kur (ör. 15 komşu) ve MST'yi onun üzerinde hesapla; ya da özel MST algoritmaları olan kütüphaneleri kullan (HDBSCAN bunu yapar).

## Sık yapılan hatalar

- **MST'yi shortest path'le karıştırmak.** MST **toplam** kabloyu en aza indirir; MST içinde iki belirli kasaba arasındaki path, onların shortest path'inden çok daha uzun olabilir.
- **Kruskal'ın cycle kapatacak edge'leri atladığını unutmak.**
- **Gürültülü veride MST clustering kullanıp** k-means benzeri gruplar beklemek.
- Ağırlıklar eşitken **MST'nin tek olduğunu sanmak**: toplam ağırlık tektir, edge'ler olmayabilir.

## Kendini test et

<details><summary><b>1. 12 node'lu connected bir graph'ın 11 edge'i var. Cycle'ı olabilir mi?</b></summary>

Hayır. $n - 1$ edge'li connected bir graph bir tree'dir ve tree'lerde cycle yoktur.
</details>

<details><summary><b>2. Çözümlü örnekte A'dan D'ye shortest path neden MST içindeki A–D path'iyle aynı olmak zorunda değil?</b></summary>

Burada aslında aynı: A–C–E–D (2 + 3 + 4 = 9) aynı zamanda shortest path. Ama genelde aynı olmak zorunda değil. MST network'ün toplam uzunluğunu en aza indirir, her bir yolculuğu değil. Bütün edge'leri 1 olan 4 kasabalık bir halkada MST bir edge'i atar ve o edge'in uçlarındaki iki kasaba arası mesafe 1 yerine 3 olur.
</details>

<details><summary><b>3. $n$ şehri bağlaman gerekiyor, ama bir sponsor senin seçeceğin $k$ linkin parasını ödüyor. Sponsora hangi linkleri ödetirsin?</b></summary>

MST'yi kur ve sponsora onun en pahalı $k$ edge'ini ödet. Sen MST toplamından bu $k$ edge'i çıkarılmış kadarını ödersin. Aynısı: Kruskal'ı çalıştır ve $k + 1$ parça kalınca dur; sponsorun $k$ linki parçaları birleştirir.
</details>

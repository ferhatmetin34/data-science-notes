## Bu konu neden önemli?

Bir network'e bakınca ilk sorulan soru "**en önemli** node hangisi?" olur. Ama "önemli" tek bir şey değildir:

- Bir sosyal ağda en çok **arkadaşı** olan kişi mi?
- Bir söylentiyi en **hızlı** herkese ulaştırabilecek kişi mi?
- İki grubun arasındaki tek **köprü** olan kişi mi?
- Az arkadaşı olsa da arkadaşları **önemli** olan kişi mi?

Her soru farklı bir **centrality** ölçüsüne karşılık gelir: **degree, closeness, betweenness, eigenvector** ve **PageRank**. Hepsi her node'a bir sayı verir; ama aynı graph'ta farklı node'ları birinci seçebilirler. Doğru ölçüyü seçmek, "önemli" kelimesiyle **ne kastettiğine** karar vermektir.

> **Gerçek hayatta:** Bir şirketteki e-posta ağında genel müdür en çok e-posta alan kişidir (degree). Ama iki departman arasında bilgiyi taşıyan, iki tarafı da tanıyan asistan (betweenness) işten ayrılırsa departmanlar birbirinden kopar. Bir dolandırıcılık ağında da para çoğu zaman bu tür "köprü" hesaplardan geçer.

## Örnek graph

Bütün ölçüleri aynı küçük graph üzerinde hesaplayacağız: A, B, C bir üçgen; C–D ve D–E bir kuyruk.

```mermaid
flowchart LR
    A((A)) --- B((B))
    A --- C((C))
    B --- C
    C --- D((D))
    D --- E((E))
```

## Degree centrality

En basit ölçü: kaç komşu var?

$$C_D(v) = \frac{\deg(v)}{n - 1}$$

- $\deg(v)$: $v$'nin komşu sayısı; $n$: graph'taki node sayısı. $n - 1$, bir node'un en fazla sahip olabileceği komşu sayısıdır.

$n - 1$'e bölmek, farklı büyüklükteki graph'ları karşılaştırılabilir yapar (0 ile 1 arası).

Örnek: C'nin 3 komşusu var: $3/4 = 0{,}75$. A, B, D: $0{,}5$. E: $0{,}25$.

**Directed graph'larda** iki ayrı degree vardır: **in-degree** (bana gelen ok sayısı: takipçi sayısı, bir hesaba para gönderen kişi sayısı) ve **out-degree** (benden çıkan: takip ettiklerim, para gönderdiğim hesaplar). Bir dolandırıcılık ağında çok fazla in-degree'si olan ve parayı hemen birkaç hesaba dağıtan (yüksek out-degree) hesap tipik bir "toplayıcı" hesaptır.

**Zayıf yanı:** sadece yerel bilgiye bakar. Bir node'un 100 komşusu olabilir ama hepsi graph'ın kenarındaki önemsiz node'lar olabilir.

## Closeness centrality

Node herkese ortalama ne kadar **yakın**?

$$C_C(v) = \frac{n - 1}{\sum_{u \ne v} d(v, u)}$$

- $n$: node sayısı; $\sum_{u \ne v} d(v, u)$: $v$'den diğer bütün node'lara olan mesafelerin toplamı.

$d(v, u)$, shortest path uzunluğu (önceki konu). Mesafeler toplamı küçükse closeness büyüktür.

Örnek: C'nin mesafeleri A:1, B:1, D:1, E:2, toplam 5: $4/5 = 0{,}80$. E'nin mesafeleri D:1, C:2, A:3, B:3, toplam 9: $4/9 = 0{,}44$.

| Node | Mesafeler toplamı | Closeness |
|---|---|---|
| A | 1+1+2+3 = 7 | 0,571 |
| B | 7 | 0,571 |
| **C** | 1+1+1+2 = 5 | **0,800** |
| D | 2+2+1+1 = 6 | 0,667 |
| E | 1+2+3+3 = 9 | 0,444 |

**Bağlantısız graph'ta** sorun var: ulaşılamayan node'lara mesafe sonsuz. Çözümler: her component'ı ayrı hesaplamak, Wasserman-Faust düzeltmesi (networkx bunu kullanır) ya da **harmonic centrality**: $\sum_{u \ne v} 1 / d(v, u)$ (sonsuz mesafe 0 katkı verir).

## Betweenness centrality

Node, **başka** çiftler arasındaki shortest path'lerin ne kadarının üzerinde?

$$C_B(v) = \sum_{s \ne v \ne t} \frac{\sigma_{st}(v)}{\sigma_{st}}$$

$\sigma_{st}$, s'den t'ye shortest path sayısı; $\sigma_{st}(v)$ bunlardan v'den geçenlerin sayısı. Undirected graph'ta $\binom{n-1}{2} = (n-1)(n-2)/2$'ye bölünerek 0-1 arasına getirilir.

Örnek: C, A–D, A–E, B–D ve B–E yollarının üzerinde (4 çift). D ise A–E, B–E ve C–E yollarının üzerinde (3 çift). A, B ve E hiçbir yolun ortasında değil. Normalize etmek için $4 \times 3 / 2 = 6$'ya böl:

| Node | Üzerinde olduğu çiftler | Betweenness |
|---|---|---|
| A, B | yok (B–C doğrudan bağlı) | 0 |
| **C** | A–D, A–E, B–D, B–E | 4/6 = **0,667** |
| D | A–E, B–E, C–E | 3/6 = 0,500 |
| E | yok | 0 |

Betweenness **köprüleri** ve **darboğazları** bulur: o node çıkarılırsa birçok çift arasındaki iletişim uzar ya da tamamen kopar. Hesaplaması pahalıdır: **Brandes algoritması** ile unweighted graph'ta $O(nm)$. Milyonlarca node'da rastgele seçilen kaynaklarla yaklaşık hesaplanır.

Aynı fikrin edge versiyonu **edge betweenness**'tir: bir edge'in üzerinden geçen shortest path sayısı. Community detection konusundaki Girvan-Newman algoritması bunu kullanır.

## Eigenvector centrality

"Önemli komşuları olan node önemlidir." Bu tanım kendini çağırır: v'nin skoru, komşularının skorları toplamıyla orantılıdır:

$$x_v = \frac{1}{\lambda} \sum_{u \in N(v)} x_u \quad \Longleftrightarrow \quad A\,x = \lambda\,x$$

- $x_v$: $v$'nin skoru; $N(v)$: $v$'nin komşuları; $\lambda$: skorları ölçekleyen sabit (eigenvalue).
- $A$: adjacency matrix; $x$: bütün skorları tutan vektör.

Yani skor vektörü, adjacency matrix $A$'nın **en büyük eigenvalue'suna ait eigenvector**'üdür (linear algebra bölümündeki eigenvector konusu). Perron-Frobenius teoremi, connected bir graph'ta bu vektörün bütün elemanlarının pozitif olduğunu garanti eder. Hesaplamak için **power iteration** yeterlidir: herkese 1 ver, sonra tekrar tekrar "komşularının toplamını al ve normalize et".

Örnek graph'ta en büyük eigenvalue $\lambda \approx 2{,}21$ ve en büyüğü 1 olacak şekilde ölçeklenmiş eigenvector:

| Node | A | B | C | D | E |
|---|---|---|---|---|---|
| Eigenvector (en büyük = 1) | 0,824 | 0,824 | **1** | 0,567 | 0,256 |

İlginç olan: D'nin degree'si A ile aynı (2) ve betweenness'i çok daha yüksek; ama eigenvector skoru **daha düşük**. Çünkü A'nın komşuları (B ve C) sıkı bağlı bir üçgenin parçası, D'nin bir komşusu ise E, en zayıf node. Eigenvector, **yoğun bölgelerde** olmayı ödüllendirir.

**Zayıf yanı:** directed graph'larda, girişi olmayan node'ların skoru 0'dır ve bu sıfırlar zincir boyunca yayılır. PageRank bu sorunu çözer.

## PageRank

Google'ın ilk sıralama algoritması. Bir **rastgele gezen** (random surfer) düşün: her adımda

- $d$ olasılıkla bulunduğu sayfadaki linklerden birini rastgele seçip ona gider,
- $1 - d$ olasılıkla graph'ta rastgele bir sayfaya **ışınlanır** (teleport).

PageRank, uzun vadede o sayfada geçirilen zamanın payıdır:

$$PR(v) = \frac{1 - d}{n} + d \sum_{u \to v} \frac{PR(u)}{\deg^{\text{out}}(u)}$$

- $PR(v)$: $v$ sayfasının PageRank'i; $n$: sayfa sayısı; $u \to v$: $v$'ye link veren sayfalar.
- $\deg^{\text{out}}(u)$: $u$'nun verdiği link sayısı; $\frac{1 - d}{n}$: gezenin rastgele bir sayfaya ışınlanma (teleport) payı.

- **$d$ (damping factor)** genelde **0,85**. Teleport, graph bağlantısız olsa ya da bir sayfa "çıkmaz sokak" olsa bile gezenin takılmamasını sağlar.
- Bir sayfanın oyu, o sayfanın **kaç link verdiğine bölünür**: 1.000 link veren bir dizin sayfasından gelen link, sadece 3 link veren bir sayfadan gelenden daha az değerlidir.
- **Dangling node**'lar (hiç çıkış linki olmayan): olasılıklarını herkese eşit dağıtır.
- Matematiksel olarak PageRank, bir **Markov chain**'in stationary distribution'ıdır (probability bölümündeki Markov chain konusu) ve Google matrisinin eigenvalue'su 1 olan eigenvector'üdür.

Örnek graph'ta ($d = 0{,}85$): A ve B 0,192, **C 0,283**, D 0,213, E 0,120. Toplam 1. D'nin PageRank'i A'dan yüksek, çünkü E'nin bütün "oyu" D'ye gidiyor. Eigenvector'de ise D, A'nın gerisindeydi: iki ölçü aynı fikirden çıksa da sonuçları farklı olabilir.

**Personalized PageRank:** teleport rastgele bir node'a değil, **belirli** node'lara yapılır (örneğin bir kullanıcının beğendiği ürünlere ya da bilinen dolandırıcı hesaplara). Sonuç, "bu başlangıç noktalarına ne kadar yakınsın" ölçüsüdür: öneri sistemlerinde ve fraud'da çok kullanılır.

**HITS** (hubs and authorities): directed graph'larda iki skor. İyi bir **authority**'ye iyi hub'lar link verir; iyi bir **hub**, iyi authority'lere link verir. Örnek: bir konudaki en iyi kaynak sayfalar (authority) ve onları listeleyen derleme sayfaları (hub).

**Katz centrality:** sadece komşuları değil, bütün walk'ları sayar ama uzun walk'ları $\alpha^k$ ile azaltarak: $x = \sum_{k \ge 1} \alpha^k A^k \mathbf{1}$.

<!-- sim -->

<!-- fig:pagerank -->

## Aynı ölçüler, üç farklı ağda

5 node'luk örnek her ölçünün **nasıl hesaplandığını** gösterdi. Şimdi üç gerçekçi ağda **ne anlattıklarına** bakalım. Her ağda farklı bir node birinci oluyor ve bu tesadüf değil.

### 1. Sosyal ağ: bir ofisteki arkadaşlıklar (Krackhardt kite)

Ağ bilimcisi David Krackhardt'ın ünlü örneği: 10 çalışan, kimin kiminle arkadaş olduğu. Defne ofisin en sosyal kişisi; Hakan ise ofisteki ana grup ile İpek ve Jale'nin olduğu küçük ekibi bağlayan tek kişi.

```mermaid
flowchart LR
    Ayla((Ayla)) --- Berk((Berk))
    Ayla --- Ceren((Ceren))
    Ayla --- Defne((Defne))
    Ayla --- Ferit((Ferit))
    Berk --- Defne
    Berk --- Emir((Emir))
    Berk --- Gul((Gül))
    Ceren --- Defne
    Ceren --- Ferit
    Defne --- Emir
    Defne --- Ferit
    Defne --- Gul
    Emir --- Gul
    Ferit --- Gul
    Ferit --- Hakan((Hakan))
    Gul --- Hakan
    Hakan --- Ipek((İpek))
    Ipek --- Jale((Jale))
```

| Kişi | Degree | Closeness | Betweenness | Eigenvector |
|---|---|---|---|---|
| **Defne** | **6** | 0,600 | 0,102 | **0,481** |
| **Ferit**, **Gül** | 5 | **0,643** | 0,231 | 0,398 |
| **Hakan** | 3 | 0,600 | **0,389** | 0,196 |
| Ayla, Berk | 4 | 0,529 | 0,023 | 0,352 |
| İpek | 2 | 0,429 | 0,222 | 0,048 |
| Jale | 1 | 0,310 | 0 | 0,011 |

Dört ölçü, üç farklı "en önemli kişi":

- **Defne (degree ve eigenvector birincisi):** en çok arkadaşı olan ve arkadaşları da sosyal olan kişi. Bir duyuruyu **ana gruba** yaymak için ilk konuşulacak kişi.
- **Ferit ve Gül (closeness birincisi):** Defne kadar arkadaşları yok ama hem ana gruba hem Hakan'a yakınlar; ofisteki **herkese** ortalama en az adımda ulaşıyorlar. Bir söylenti en hızlı onlardan yayılır.
- **Hakan (betweenness birincisi):** sadece 3 arkadaşı var, ama İpek ve Jale'nin ofisin geri kalanıyla bütün bağlantısı Hakan'dan geçiyor. Hakan işten ayrılırsa küçük ekip kopar. Degree'ye bakan bir yönetici Hakan'ı hiç fark etmez.
- **Jale:** her ölçüde son. Ağın en ucunda, tek bir arkadaşla bağlı.

### 2. Transfer ağı: para nereye akıyor? (directed)

6 hesap, oklar para transferinin yönü: A → C, B → C, D → C, C → E, C → F, E → F, F → A.

| Hesap | In-degree (kaç hesaptan para geldi) | Out-degree (kaç hesaba gitti) | PageRank |
|---|---|---|---|
| **C** | **3** | 2 | **0,283** |
| F | 2 | 1 | 0,269 |
| **A** | 1 | 1 | **0,253** |
| E | 1 | 1 | 0,145 |
| B, D | 0 | 1 | 0,025 |

- **C** bir **toplayıcı**: 3 farklı hesaptan para alıp dağıtıyor. Hem in-degree'de hem PageRank'te birinci.
- **A'nın** sadece 1 gelen transferi var, ama PageRank'i üçüncü (0,253) ve E'nin neredeyse iki katı. Çünkü A'ya para gönderen F, **önemli** bir hesap (C ve E'den para alıyor) ve F'nin bütün "oyu" A'ya gidiyor. PageRank, gelen bağlantıların **sayısına** değil **kalitesine** bakar.
- **B ve D'ye** hiçbir hesap para göndermiyor; PageRank'leri sadece teleport'tan gelen taban değer ($0{,}15 / 6 = 0{,}025$).
- Dikkat: A → C → F → A bir **döngü**. Para tur atıp başladığı yere dönüyor; fraud desenleri konusundaki round-tripping'in en küçük örneği.

### 3. Ulaşım ağı: bir şehrin metro haritası

Üç hat, 10 istasyon:
- **Kırmızı hat:** Liman – Çarşı – Merkez – Park – Stadyum
- **Mavi hat:** Üniversite – Hastane – Merkez – Müze
- **Yeşil hat:** Stadyum – Fuar – Havalimanı

Merkez (kırmızı + mavi) ve Stadyum (kırmızı + yeşil) **aktarma** istasyonları.

| İstasyon | Degree | Closeness | Betweenness |
|---|---|---|---|
| **Merkez** | **4** | **0,529** | **0,778** |
| **Park** | 2 | 0,474 | 0,500 |
| Stadyum | 2 | 0,391 | 0,389 |
| Çarşı, Hastane, Fuar | 2 | 0,31-0,39 | 0,222 |
| Liman, Üniversite, Müze, Havalimanı | 1 | 0,24-0,36 | 0 |

- **Merkez** her ölçüde birinci: Merkez dışındaki 9 istasyonun oluşturduğu $9 \cdot 8 / 2 = 36$ çiftin 28'inin en kısa yolu Merkez'den geçiyor. Burada bir arıza, sistemin büyük kısmını durdurur. Closeness: diğer 9 istasyona mesafeler toplamı 17, yani $9 / 17 = 0{,}529$.
- **Park** aktarma istasyonu **değil**, ama betweenness'i aktarma istasyonu Stadyum'dan yüksek (0,50'ye karşı 0,39). Çünkü havalimanı ve fuardan şehre giden herkes Merkez'e ulaşmak için Park'tan geçmek zorunda. Betweenness "kaç hat kesişiyor" değil, "kaç yolculuk buradan geçiyor" sorusunu cevaplar. Yolcu yoğunluğu tahmininde doğru ölçü budur.
- **Havalimanı** closeness'ta son (0,243): yeşil hattın ucunda, Merkez'e 4 durak. Şehir planlaması açısından: Havalimanı ile Merkez arasında doğrudan bir ekspres hat, ağın ortalama yolculuk süresini en çok kısaltacak yatırım olur (network yapısı konusundaki "kısayol" fikri).

## Hangi soru, hangi centrality?

| Soru | Ölçü | Örnek |
|---|---|---|
| Kimin en çok doğrudan bağlantısı var? | **Degree** | En çok farklı hesaptan para alan hesap |
| Kim herkese en hızlı ulaşır? | **Closeness** (ya da harmonic) | Bir duyuruyu en hızlı yayacak çalışan; bir deponun en iyi konumu |
| Kim köprü ya da darboğaz? | **Betweenness** | İki dolandırıcı grubu arasında parayı taşıyan "mule" hesap; kesilince ağı bölen router |
| Kim önemli node'lara bağlı? | **Eigenvector** | Etkili kişilerle bağlantılı olan kişi |
| Directed bir ağda kim "otorite"? | **PageRank**, HITS | Web sayfası sıralaması; en çok atıf alan makale |
| Bu node'lara ne kadar yakınım? | **Personalized PageRank** | Bilinen dolandırıcılara yakınlık skoru; "bunu beğenenler şunu da beğendi" |

| Ölçü | Yerel / global | Hesaplama maliyeti |
|---|---|---|
| Degree | Yerel | $O(m)$ |
| Closeness | Global | $O(nm)$ (her node'dan BFS) |
| Betweenness | Global | $O(nm)$ Brandes, weighted'da $O(nm + n^2 \log n)$ |
| Eigenvector / PageRank | Global | Power iteration başına $O(m)$, onlarca iterasyon |

Pratikte ölçüler birbiriyle genelde **pozitif korelasyonludur** (büyük hub'lar çoğu ölçüde öndedir). İlginç olan, **ayrıştıkları** node'lardır: düşük degree ama yüksek betweenness bir köprüdür.

## Weighted graph'larda dikkat

- Closeness ve betweenness **mesafe** ister: ağırlık "ne kadar uzak" demek olmalıdır.
- Ağırlığın "ilişkinin gücü" olduğu graph'larda (arama sayısı, transfer tutarı) büyük ağırlık **yakınlık** demektir. Shortest path'ten önce ağırlığı mesafeye çevir: $1/w$ ya da $-\log(w / w_{\max})$.
- Eigenvector ve PageRank ise ağırlığı doğrudan güç olarak kullanır.

## Python'da

```python
import networkx as nx
import pandas as pd

G = nx.Graph([("A", "B"), ("A", "C"), ("B", "C"), ("C", "D"), ("D", "E")])

df = pd.DataFrame({
    "degree": nx.degree_centrality(G),
    "closeness": nx.closeness_centrality(G),
    "betweenness": nx.betweenness_centrality(G),          # normalized=True varsayılan
    "eigenvector": nx.eigenvector_centrality(G, max_iter=1000),
    "pagerank": nx.pagerank(G, alpha=0.85),               # alpha = damping d
    "harmonic": nx.harmonic_centrality(G),
}).round(3)
df.sort_values("betweenness", ascending=False)

# Büyük graph'ta yaklaşık betweenness: 500 rastgele kaynak node
# nx.betweenness_centrality(G_big, k=500, seed=0)

# Personalized PageRank: bilinen dolandırıcı hesaplardan yayılan risk
# risk = nx.pagerank(G_tx, alpha=0.85, personalization={"hesap_17": 1, "hesap_42": 1})

# Directed ve weighted: para transferi graph'ı
# D = nx.DiGraph(); D.add_weighted_edges_from(transfers)   # (gönderen, alan, tutar)
# pd.Series(nx.pagerank(D, weight="weight")).nlargest(10)
# Mesafe gereken ölçüler için: nx.set_edge_attributes(D, {e: 1/w for e, w in ...}, "dist")
```

Çok büyük graph'lar için: `igraph` ve `graph-tool` (C ile yazılmış, çok daha hızlı), Spark'ta **GraphFrames**, Neo4j'de **Graph Data Science** kütüphanesi.

## ML'de nerede karşına çıkar

- **Graph feature'ları:** müşteri ya da hesap tablosuna her node'un degree, PageRank, betweenness ve clustering coefficient'ı eklenir; tabular bir model (gradient boosting) bunlarla daha iyi tahmin yapar. Fraud ve churn modellerinde sık görülür.
- **Fraud ve AML:** yüksek betweenness'li "köprü" hesaplar (money mule'lar), bilinen dolandırıcılara Personalized PageRank ile yakınlık.
- **Influencer seçimi:** bir kampanyayı en çok kişiye yayacak kullanıcıları bulmak (influence maximization; degree ve PageRank başlangıç noktası).
- **Arama ve öneri:** PageRank, Personalized PageRank tabanlı öneriler (Pinterest'in Pixie'si gibi random walk sistemleri).
- **NLP:** TextRank, cümleler ya da kelimeler graph'ında PageRank ile özetleme ve anahtar kelime çıkarma.
- **GNN'ler:** bir GNN katmanı, komşulardan bilgi toplar; eigenvector centrality'nin öğrenilebilir bir genellemesi gibi düşünülebilir (Graph ML konusu).

## Problemler ve çözümleri

| Problem | Nasıl fark edilir | Çözüm |
|---|---|---|
| Graph bağlantısız | Closeness'ta sonsuz mesafe, eigenvector'de küçük component'lar 0 | Harmonic centrality, component bazında hesap, PageRank |
| Graph çok büyük | Betweenness saatler sürüyor | Örneklenmiş kaynaklarla yaklaşık betweenness, igraph / GraphFrames |
| Ağırlık anlamı karışık | "En yakın" node'lar aslında en zayıf bağlantılı | Güç ağırlığını mesafeye çevir ($1/w$) |
| Bütün ölçüler aynı hub'ı gösteriyor | Korelasyonlar 0,9 üstü | Degree'ye göre normalize et, ölçülerin **ayrıştığı** node'lara bak |
| Directed graph'ta eigenvector 0 | Girişi olmayan node'lar ve onların aşağısı 0 | PageRank ya da Katz |
| Zamanla değişen ağ | Geçen ayın merkezî hesabı bugün pasif | Zaman pencereleriyle hesapla, temporal network analizi |

## Sık yapılan hatalar

- **"Önemli" kelimesini tanımlamadan** bir centrality seçmek (çoğu zaman sadece degree).
- **Güç ağırlıklarını** mesafe gibi kullanmak.
- Farklı büyüklükteki graph'ların **normalize edilmemiş** skorlarını karşılaştırmak.
- Directed bir ağı **undirected** gibi analiz etmek: para nereden nereye gidiyor bilgisi kaybolur.
- Centrality'yi **nedensellik** gibi okumak: yüksek PageRank'li hesabı kapatmak dolandırıcılığı durdurmayabilir; ağ kendini yeniden kurabilir.

## Kendini test et

<details><summary><b>1. Bir bankanın transfer ağında bir hesabın degree'si düşük (3) ama betweenness'i bütün hesaplar arasında en yüksek. Bu ne anlatıyor?</b></summary>

Hesabın az bağlantısı var ama başka gruplar arasındaki para yollarının çoğu onun üzerinden geçiyor: bir **köprü**. Meşru bir örnek bir şirketin ödeme hesabı olabilir; şüpheli bir örnek, iki ayrı hesap kümesi arasında parayı aktaran bir money mule hesabıdır. İlk adım, köprünün bağladığı iki tarafa ve transferlerin zamanlamasına bakmaktır: para hızlıca gelip hemen çıkıyorsa (kısa bekleme süresi), risk yüksektir.
</details>

<details><summary><b>2. PageRank'te damping factor $d$'yi 0,85'ten 0,5'e düşürürsek sıralama nasıl değişir?</b></summary>

Gezen daha sık ışınlanır ve link yapısını daha az takip eder. Skorlar birbirine yaklaşır (d = 0'da herkes $1/n$ alır) ve sıralama daha çok **yerel** yapıya, yani doğrudan gelen linklere (degree'ye) benzer. $d$ 1'e yaklaştıkça uzak bağlantılar da önem kazanır, sonuç eigenvector centrality'ye yaklaşır, ama yakınsama yavaşlar ve çıkmaz sokaklar sorun olur.
</details>

<details><summary><b>3. Arama sayısıyla ağırlıklandırılmış bir telefon ağında, en yakın arkadaşlarını en çok arayan kişinin closeness'i neden düşük çıkıyor olabilir?</b></summary>

Closeness ağırlığı **mesafe** olarak okur: 200 arama "200 birim uzak" demek olur. Sık konuşulan, yani en yakın ilişkiler, en uzak görünür. Ağırlıkları önce mesafeye çevirmek gerekir (örneğin $1/\text{arama sayısı}$), sonra closeness ve betweenness hesaplanır.
</details>

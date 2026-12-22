## Bu konu neden önemli?

Gerçek ağlar rastgele değildir; **topaklanır**. Bir sosyal ağda aile, okul ve iş arkadaşları ayrı kümeler oluşturur. Bir bankanın transfer ağında bir şirketin çalışanları, bir apartmanın sakinleri ya da bir dolandırıcılık halkasının hesapları kendi aralarında yoğun para alışverişi yapar. Bir e-ticaret sitesinde birlikte satın alınan ürünler kategoriler halinde öbeklenir.

**Community** (topluluk), içinde çok, dışarıyla az bağlantısı olan node grubudur. **Community detection**, bu grupları **sadece edge'lere bakarak** bulma işidir: kimin hangi gruba ait olduğunu kimse söylemez. Graph'lar için **clustering** gibi düşünebilirsin (unsupervised learning bölümündeki clustering konusu); fark, benzerliğin feature'lardan değil bağlantılardan gelmesi.

Bu sayfada önce "iyi bir bölünme ne demek" sorusunu **modularity** ile cevaplayacağız, sonra dört yaklaşımı aynı küçük örnek üzerinde adım adım çalıştıracağız: **label propagation, Girvan-Newman, Louvain** ve **spectral clustering**.

> **Gerçek hayatta:** 1970'lerde Wayne Zachary, bir üniversitenin karate kulübündeki 34 üyenin kulüp dışında kimlerle görüştüğünü kaydetti. Çalışma sürerken hoca ile kulüp yöneticisi arasında bir anlaşmazlık çıktı ve kulüp ikiye bölündü. Community detection algoritmaları, sadece arkadaşlık ağına bakarak üyelerin hangi tarafa geçeceğini neredeyse kusursuz tahmin eder. Bu "Zachary's karate club" ağı, bugün bütün graph kütüphanelerinde örnek veri olarak durur.

## Çalışma örneği

Network yapısı konusundaki arkadaş grubu: Ali, Banu, Can üniversiteden; Deniz, Ece, Fırat iş yerinden; Can ile Deniz kuzen. Gözle bakınca iki community var. Algoritmalar bunu nasıl görecek?

```mermaid
flowchart LR
    A((Ali)) --- B((Banu))
    A --- C((Can))
    B --- C
    C --- D((Deniz))
    D --- E((Ece))
    D --- F((Fırat))
    E --- F
```

## Modularity: bir bölünme ne kadar iyi?

**Sezgi:** iyi bir bölünmede community'lerin **içinde**, rastgele bir ağda beklenenden **daha fazla** edge vardır. "Rastgele beklenen" ne demek? Her node'un degree'sini koruyup edge'leri rastgele dağıtsaydık, iki grubu arasında kaç edge düşerdi?

$$Q = \sum_{c} \left[ \frac{L_c}{m} - \left( \frac{d_c}{2m} \right)^2 \right]$$

- $m$: toplam edge sayısı.
- $L_c$: community $c$'nin **içindeki** edge sayısı. $L_c / m$: edge'lerin ne kadarı bu community'nin içinde.
- $d_c$: community'deki node'ların degree toplamı. $(d_c / 2m)^2$: edge'ler rastgele dağılsaydı içeride kalması beklenen pay.

$Q$, "gerçekte içeride olan" ile "rastgele beklenen" arasındaki farktır. 0'a yakın: rastgeleden iyi değil. 0,3-0,7: belirgin community yapısı.

**Hesaplayalım** ($m = 7$; degree'ler Ali 2, Banu 2, Can 3, Deniz 3, Ece 2, Fırat 2):

**Bölünme 1: {Ali, Banu, Can} ve {Deniz, Ece, Fırat}**

| Community | İçteki edge $L_c$ | $L_c/m$ | Degree toplamı $d_c$ | $(d_c/2m)^2$ | Katkı |
|---|---|---|---|---|---|
| {Ali, Banu, Can} | 3 | 0,429 | 2+2+3 = 7 | $(7/14)^2 = 0,25$ | 0,179 |
| {Deniz, Ece, Fırat} | 3 | 0,429 | 7 | 0,25 | 0,179 |
| | | | | **Q** | **0,357** |

**Bölünme 2: {Ali, Banu} ve {Can, Deniz, Ece, Fırat}** (kötü bir bölünme)

| Community | $L_c$ | $L_c/m$ | $d_c$ | $(d_c/2m)^2$ | Katkı |
|---|---|---|---|---|---|
| {Ali, Banu} | 1 | 0,143 | 4 | 0,082 | 0,061 |
| {Can, Deniz, Ece, Fırat} | 4 | 0,571 | 10 | 0,510 | 0,061 |
| | | | | **Q** | **0,122** |

**Bölünme 3: herkes tek community'de.** $L = 7$, $d = 14$: $Q = 7/7 - 1^2 =$ **0**.

Gözümüzün seçtiği bölünme en yüksek modularity'yi veriyor. Community detection algoritmalarının çoğu, **modularity'yi en büyük yapan bölünmeyi** aramaktır. Tam en iyiyi bulmak NP-hard olduğu için akıllı yaklaşık yöntemler kullanılır.

<!-- fig:modularity -->

## Yöntem 1: Label propagation

**Sezgi:** her node bir "takım forması" giyer. Her turda herkes, komşularının çoğunun giydiği formayı giyer. Sıkı bir grupta bir forma hızla yayılır; gruplar arasında az bağlantı olduğu için sınırda durur.

**Algoritma:**
1. Her node'a farklı bir etiket ver.
2. Node'ları rastgele sırayla dolaş; her node, komşuları arasında en sık görülen etiketi alır (eşitlikte rastgele seç).
3. Hiçbir etiket değişmeyene kadar tekrarla. Aynı etiketi taşıyanlar bir community'dir.

**Adım adım** (etiketler küçük harflerle: Ali = a, Banu = b, ...; sıra Ali, Banu, Can, Fırat, Ece, Deniz; eşitlikte kendi etiketin eşitler arasındaysa onu koru, değilse alfabetik ilkini al):

| Adım | Node | Komşuların etiketleri | Yeni etiket |
|---|---|---|---|
| 1 | Ali | b, c (eşit) | b |
| 2 | Banu | b (Ali), c (Can): eşit, kendi etiketi b aralarında | b |
| 3 | Can | b, b, d | **b** (2 oy) |
| 4 | Fırat | d, e (eşit) | d |
| 5 | Ece | d, d | **d** |
| 6 | Deniz | b, d, d | **d** (2 oy) |

İkinci turda hiçbir etiket değişmez: {Ali, Banu, Can} = b, {Deniz, Ece, Fırat} = d.

**Artıları:** çok hızlı, neredeyse $O(m)$; milyarlarca edge'e ölçeklenir. **Eksileri:** rastgele: farklı çalıştırmalar farklı sonuç verebilir; bazen dev bir community bütün graph'ı yutar.

## Yöntem 2: Girvan-Newman

**Sezgi:** community'ler arasındaki edge'ler **köprüdür**: bir gruptan diğerine giden bütün shortest path'ler o birkaç edge'den geçmek zorunda. Köprüleri bul ve kes; geriye community'ler kalır.

Bir edge'in köprü olup olmadığını **edge betweenness** ölçer: o edge'in üzerinden geçen shortest path sayısı (centrality konusundaki betweenness'in edge versiyonu).

**Örnekte edge betweenness:**

| Edge | Üzerinden geçen çiftler | Edge betweenness |
|---|---|---|
| **Can–Deniz** | Sol gruptan sağ gruba giden **her** çift: 3 × 3 | **9** |
| Ali–Can, Banu–Can | Örneğin Ali–Can, Ali–Deniz, Ali–Ece, Ali–Fırat | 4 |
| Deniz–Ece, Deniz–Fırat | Simetrik | 4 |
| Ali–Banu, Ece–Fırat | Sadece kendi çifti | 1 |

**Algoritma:**
1. Bütün edge'lerin betweenness'ini hesapla.
2. En yüksek olanı sil (burada Can–Deniz).
3. Betweenness'leri **yeniden hesapla** (yollar değişti) ve tekrarla.

Can–Deniz silinince graph iki parçaya ayrılır: {Ali, Banu, Can} ve {Deniz, Ece, Fırat}. Devam edersen parçalar daha da bölünür; sonuç bir **dendrogram**'dır (hierarchical clustering'deki gibi). Hangi seviyede keseceğine modularity'si en yüksek olan seviye karar verir.

**Artıları:** anlaşılır, hiyerarşi verir. **Eksileri:** çok yavaş: her adımda bütün betweenness'ler yeniden hesaplanır ($O(m^2 n)$). Birkaç bin node'dan büyük graph'lar için pratik değil.

## Yöntem 3: Louvain (ve Leiden)

**Sezgi:** modularity'yi açgözlü (greedy) şekilde artır, sonra community'leri tek bir "süper node"a sıkıştırıp aynı şeyi daha büyük ölçekte tekrarla.

**İki faz, tekrar tekrar:**
1. **Local moving:** her node kendi community'sinde başlar. Her node için, onu komşularından birinin community'sine taşımanın modularity'yi ne kadar artırdığını hesapla; en çok artıran taşımayı yap (artış yoksa yerinde kalsın). Hiçbir taşıma Q'yu artırmayana kadar devam et.
2. **Aggregation:** her community tek bir node olur. İç edge'ler self-loop'a, community'ler arası edge'ler ağırlıklı edge'lere dönüşür. Bu küçük graph üzerinde 1. fazı tekrarla.

**Örnekte:** 1. fazda Ali ile Banu birleşir, Can onlara katılır (Can'ı Ali'nin grubuna taşımak, Deniz'inkine taşımaktan daha çok Q kazandırır); sağda da aynısı olur. 2. fazda graph iki süper node'a iner: her birinde ağırlığı 3 olan bir self-loop, aralarında ağırlığı 1 olan tek bir edge. İkisini birleştirmek Q'yu 0,357'den 0'a düşürür, bu yüzden algoritma durur.

**Leiden** algoritması, Louvain'in bazen içten kopuk community'ler üretmesi sorununu düzeltir ve genelde daha iyi sonuç verir. Pratikte büyük graph'lar için ilk tercihtir.

**Artıları:** hızlı ($O(m \log n)$ civarı), yüksek modularity, milyonlarca node'a ölçeklenir. **Eksileri:** modularity'nin kendi sınırlarını taşır (aşağıda); sonuç node sırasına biraz bağlıdır.

## Yöntem 4: Spectral clustering

**Sezgi:** graph'ı bir yay sistemi gibi düşün: edge'ler node'ları birbirine çeken yaylar. Sistemi titreştirdiğinde, en yavaş titreşim modu graph'ı iki "yarım"a ayırır: bir taraf yukarı, diğer taraf aşağı gider. Bu mod **Laplacian** matrisin eigenvector'ünden gelir.

**Graph Laplacian:** $\mathbf{L} = D - A$ ($D$: degree'leri köşegende tutan matris, $A$: adjacency matrix). En küçük eigenvalue her zaman 0'dır. **İkinci en küçük** eigenvalue'nun eigenvector'ü **Fiedler vector**'dür; işaretleri graph'ı ikiye böler.

**Örnekte:** eigenvalue'lar 0; **0,44**; 3; 3; 3; 4,56. Fiedler vector:

| Node | Ali | Banu | Can | Deniz | Ece | Fırat |
|---|---|---|---|---|---|---|
| Fiedler değeri | −0,47 | −0,47 | −0,26 | +0,26 | +0,47 | +0,47 |

Negatifler bir community, pozitifler diğeri. Can ve Deniz sıfıra en yakın değerlere sahip: sınırdalar. İkinci eigenvalue'nun küçük olması (0,44), graph'ın kolayca ikiye bölünebildiğini gösterir.

$k$ community için: ilk $k$ eigenvector'ü al, her node'u $k$ boyutlu bir nokta olarak düşün ve bu noktalara **k-means** uygula. Unsupervised learning bölümündeki spectral clustering de tam olarak budur; orada graph, noktalar arası benzerlikten kurulur.

**Artıları:** sağlam matematik, global yapıyı görür. **Eksileri:** $k$'yı önceden vermek gerekir; büyük graph'larda eigenvector hesabı pahalıdır.

<!-- sim -->

## Hangi yöntem ne zaman?

| Yöntem | Hız | $k$ gerekli mi? | Ne zaman | Örnek |
|---|---|---|---|---|
| **Label propagation** | Çok hızlı | Hayır | Dev graph'lar, hızlı bir ilk bakış | Milyarlarca edge'li bir sosyal ağda kaba gruplama |
| **Girvan-Newman** | Çok yavaş | Hayır (dendrogram) | Küçük graph'lar, hiyerarşiyi görmek | 200 kişilik bir şirketin yazışma ağı |
| **Louvain / Leiden** | Hızlı | Hayır | Varsayılan seçim | Bir bankanın 10 milyon müşterili transfer ağı |
| **Spectral** | Orta | Evet | Az sayıda dengeli grup, matematiksel analiz | Görüntü segmentasyonu, kümelerin sayısı biliniyorsa |
| **Infomap** | Hızlı | Hayır | Directed ve akış odaklı ağlar | Para akışı, web trafiği, atıf ağları |

## Modularity'nin sınırları

**Resolution limit:** modularity, belirli bir boyuttan küçük community'leri göremez. Büyük bir ağda iki küçük ama çok sıkı grup (örneğin iki ayrı 5 kişilik fraud ring), sadece tek bir edge ile bağlıysalar bile tek community'ye birleştirilebilir. **Çözüm:** resolution parametresi $\gamma$:

$$Q_\gamma = \sum_c \left[ \frac{L_c}{m} - \gamma \left( \frac{d_c}{2m} \right)^2 \right]$$

$\gamma > 1$ daha çok ve daha küçük community, $\gamma < 1$ daha az ve daha büyük community verir. Birkaç $\gamma$ değeri dene ve sonuçların ne kadar kararlı olduğuna bak.

**Rastgele graph'lar da yüksek Q verebilir:** tamamen rastgele bir graph'ta bile modularity 0,2-0,3 çıkabilir. Bulduğun Q'yu, aynı degree dağılımına sahip rastgele graph'larda bulunan Q ile karşılaştır.

**Overlapping community'ler:** gerçekte bir kişi hem ailesinin hem iş yerinin hem spor kulübünün parçasıdır. Klasik yöntemler her node'u tek bir community'ye koyar. Örtüşen community'ler için: **clique percolation**, ego network'lerini tek tek bölüp birleştirme (ego-splitting) ya da node'ları edge'lere göre gruplayan **link communities**.

## Sonucu değerlendirmek

- **Gerçek etiketler yoksa** (çoğu durum): modularity, **conductance** (community'den dışarı giden edge'lerin, community'nin bütün edge uçlarına oranı; küçük olmalı), community boyut dağılımı ve **anlamlılık**: community'leri feature'larıyla incele (aynı şehirden mi, aynı şirkette mi çalışıyorlar?).
- **Gerçek etiketler varsa:** **NMI** (normalized mutual information) ve **ARI** (adjusted Rand index), clustering değerlendirmesindeki gibi. Karate kulübünde, bulunan community'ler ile kulübün gerçek bölünmesi karşılaştırılır.
- **Kararlılık:** farklı seed'lerle ve hafif değiştirilmiş graph'larla (birkaç edge'i silip) tekrar çalıştır. Her seferinde değişen bir community'ye güvenme.

## Python'da

```python
import networkx as nx
import pandas as pd
from networkx.algorithms import community as nxc

G = nx.Graph([("Ali", "Banu"), ("Ali", "Can"), ("Banu", "Can"), ("Can", "Deniz"),
              ("Deniz", "Ece"), ("Deniz", "Fırat"), ("Ece", "Fırat")])

# Modularity: üç bölünmeyi karşılaştır
bolunmeler = {"doğal": [{"Ali", "Banu", "Can"}, {"Deniz", "Ece", "Fırat"}],
              "kötü": [{"Ali", "Banu"}, {"Can", "Deniz", "Ece", "Fırat"}],
              "tek grup": [set(G)]}
pd.Series({ad: nxc.modularity(G, b) for ad, b in bolunmeler.items()}).round(3)

# Edge betweenness (Girvan-Newman'ın ilk adımı)
pd.Series(nx.edge_betweenness_centrality(G, normalized=False)).sort_values(ascending=False)

# Dört yöntem, Zachary karate kulübü
K = nx.karate_club_graph()
gercek = [{n for n in K if K.nodes[n]["club"] == c} for c in ("Mr. Hi", "Officer")]
sonuc = {
    "label propagation": list(nxc.label_propagation_communities(K)),
    "Girvan-Newman (2 grup)": list(next(nxc.girvan_newman(K))),
    "Louvain": nxc.louvain_communities(K, seed=0),
    "greedy modularity": list(nxc.greedy_modularity_communities(K)),
}
pd.DataFrame({ad: {"community sayısı": len(c), "modularity": nxc.modularity(K, c)}
              for ad, c in sonuc.items()}).T.round(3)

# Resolution parametresi: daha küçük community'ler
[len(nxc.louvain_communities(K, resolution=g, seed=0)) for g in (0.5, 1, 2)]

# Gerçek bölünmeyle uyum (NMI)
from sklearn.metrics import normalized_mutual_info_score
def etiket(c): return [next(i for i, s in enumerate(c) if n in s) for n in K]
normalized_mutual_info_score(etiket(gercek), etiket(sonuc["Louvain"]))
```

Büyük graph'lar için: `igraph` (`community_leiden`, `community_infomap`), `leidenalg`, `cdlib` (onlarca algoritma ve değerlendirme metriği tek pakette), Spark'ta GraphFrames `labelPropagation`, Neo4j GDS.

## ML'de nerede karşına çıkar

- **Fraud ring tespiti:** transfer, cihaz ya da telefon numarası paylaşımı graph'ında, gerçek müşterilerden beklenmeyecek kadar sıkı ve yeni hesaplardan oluşan community'ler. Bir community'de bir dolandırıcı yakalanınca diğer üyeler incelemeye alınır.
- **Müşteri segmentasyonu:** feature'lar yerine ilişkilerden segment: aile hesapları, şirket çalışanları, aynı esnafla alışveriş yapan mahalle.
- **Feature engineering:** community ID'si, community boyutu, community içindeki fraud oranı, node'un community dışına giden edge oranı tabular modellere eklenir.
- **Öneri sistemleri:** birlikte satın alma graph'ındaki community'ler ürün kategorilerini ve "bundle"ları ortaya çıkarır.
- **Graph partitioning:** büyük bir graph'ı makineler arasında bölerken (distributed GNN eğitimi) makineler arası edge sayısını azaltmak için.
- **Bilimsel ağlar:** protein etkileşim ağlarında fonksiyonel modüller, atıf ağlarında araştırma alanları.

## Problemler ve çözümleri

| Problem | Nasıl fark edilir | Çözüm |
|---|---|---|
| Tek bir dev community | Node'ların %80'i aynı community'de | Resolution'ı artır, Leiden kullan, hub node'ları ayrı ele al |
| Binlerce tek node'luk community | Degree'si 1 olan çok sayıda node | Önce düşük degree'li node'ları çıkar ya da k-core üzerinde çalış |
| Her çalıştırmada farklı sonuç | Seed değişince community'ler kayıyor | Birden çok seed ile çalıştır, **consensus clustering** yap |
| Directed / weighted ağ | Para akışının yönü kayboluyor | Ağırlıklı Louvain / Leiden, directed için Infomap |
| Zamanla değişen ağ | Geçen ayın community'leri bugün dağılmış | Zaman pencerelerinde çalıştır, community'leri pencereler arasında eşleştir |
| Anlamsız community'ler | Q yüksek ama community'lerin ortak hiçbir özelliği yok | Rastgele graph'larla karşılaştır, community'leri feature'larla profille |

## Sık yapılan hatalar

- **Modularity'yi bir doğruluk metriği sanmak:** yüksek Q her zaman anlamlı community demek değildir.
- Resolution limit'i bilmeden küçük ama önemli grupların kaybolmasına izin vermek.
- Tek bir çalıştırmanın sonucunu kesin kabul etmek.
- Para transferi gibi **directed** ve **weighted** bir ağı düz undirected graph'a çevirip bilgi kaybetmek.
- Community'leri hiç profillememek: bir community'nin "ne olduğu" (aile? şirket? fraud ring?) feature'lara bakmadan anlaşılmaz.

## Kendini test et

<details><summary><b>1. Bir transfer ağında Louvain 8 kişilik bir community buldu: hesapların hepsi son 2 ayda açılmış, birbirlerine çok sayıda küçük transfer yapıyorlar ve community dışına giden tek bağlantıları aynı hesaba. Bu neye benziyor?</b></summary>

Tipik bir **fraud ring** ya da mule ağı deseni: yeni hesaplar, kendi içinde yoğun ama ekonomik anlamı belirsiz transferler (hesapları "ısıtmak" ya da izi karıştırmak için) ve parayı dışarı çıkaran tek bir çıkış noktası (yüksek betweenness'li bir köprü). Community'nin feature'larına (açılış kanalı, cihaz, IP, adres) ve dış bağlantının ne olduğuna bakmak gerekir. Bir üyede fraud doğrulanırsa diğerleri de incelemeye alınmalı.
</details>

<details><summary><b>2. Aynı graph'ta Louvain'i resolution 1 ile çalıştırınca 12 community, resolution 2 ile 45 community çıkıyor. Hangisi "doğru"?</b></summary>

İkisi de olabilir: community yapısı genelde **hiyerarşiktir** (aile → mahalle → şehir). Hangi ölçeğin işine yaradığına amaç karar verir: fraud ring arıyorsan küçük, sıkı gruplar (yüksek resolution); pazarlama segmenti arıyorsan daha büyük gruplar. Her iki seviyede de community'leri profille ve kararlılıklarını kontrol et. Resolution limit yüzünden, küçük sıkı grupları görmek için yüksek resolution gerekebilir.
</details>

<details><summary><b>3. Neden Girvan-Newman her edge silindikten sonra betweenness'leri yeniden hesaplar? Bir kere hesaplayıp en yüksekten başlayarak sırayla silmek yetmez mi?</b></summary>

Bir köprü silinince shortest path'ler başka edge'lere kayar. Örneğin iki grup arasında iki köprü varsa, başta ikisi de yolların yarısını taşır; biri silinince bütün yollar diğerine geçer ve onun betweenness'i ikiye katlanır. Bir kere hesaplanan değerler bu değişimi görmez; yanlış edge'ler silinir ve community'ler yanlış bölünür. Yeniden hesaplama Girvan-Newman'ı doğru yapan ama yavaşlatan adımdır.
</details>

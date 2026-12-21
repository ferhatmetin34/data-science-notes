## Bu konu neden önemli?

Gerçek network'ler topak topaktır. İnsanlar arkadaş çevreleri, çalışanlar ekipler, web sayfaları konular, hesaplar kendi aralarında işlem yapan gruplar oluşturur. **Community**, **içinde çok, dışarıya az linki** olan bir node grubudur. **Community detection** bu grupları, kimin nereye ait olduğu söylenmeden, sadece link'lerden bulur.

Graph'lar için clustering'dir. k-means feature uzayında birbirine yakın noktaları gruplarken, community detection birbirine yoğun bağlı node'ları gruplar.

> **Gerçek hayatta:** Bir telekom şirketinin müşteri tablosunda "arkadaş grubu" sütunu yoktur, ama arama kayıtları bir graph oluşturur. O graph'taki community'ler aileleri, iş yerlerini ve arkadaş gruplarını ortaya çıkarır. Bu churn için önemlidir: sıkı bağlı bir community'nin bir üyesi rakibe geçince diğerleri de çoğu zaman peşinden gider; şirket de elde tutma tekliflerini grubun geri kalanına yöneltebilir.

Her kullanım kendi örneğiyle:

| Kullanım | Örnek |
|---|---|
| **Müşteri segmentasyonu** | Aynı şeyleri alan müşteri grupları (birlikte satın alma graph'ındaki community'ler) |
| **Fraud ring'leri** | Parayı çoğunlukla kendi aralarında transfer eden küçük bir hesap community'si |
| **Öneriler** | "Çevrende popüler" listeleri |
| **Biyoloji** | Tek bir işlev üzerinde birlikte çalışan protein grupları |
| **Organizasyonlar** | Kimin kime e-posta attığından, organizasyon şemasının arkasındaki gerçek ekipler |
| **Metin ve knowledge graph'lar** | Kelimelerin birlikte geçtiği graph'ta community olarak konular |

## Modularity: bir bölüm ne kadar iyi?

Bir bölümü değerlendirmek için bir skor gerekir. **Modularity**, community'lerin **içindeki** edge sayısını, edge'ler rastgele yerleştirilseydi ama her node degree'sini koruyor olsaydı **şans eseri beklenecek** sayıyla karşılaştırır:

$$Q = \sum_{c} \left[ \frac{L_c}{m} - \left( \frac{d_c}{2m} \right)^2 \right]$$

- $m$: graph'taki edge sayısı,
- $L_c$: $c$ community'sinin içindeki edge sayısı,
- $d_c$: $c$'deki node'ların degree'lerinin toplamı.

Birinci terim $c$'nin içindeki edge'lerin **gerçek** payıdır. İkincisi, o kadar toplam degree'si olan bir grup için **şans eseri beklenen** paydır. $Q$ yaklaşık −0,5 ile 1 arasındadır. 0,3'ün üstü genelde gerçek bir community yapısı demektir.

**Çözümlü örnek.** İki üçgen {1, 2, 3} ve {4, 5, 6}, tek bir edge 3–4 ile bağlı: $m = 7$, $2m = 14$.

- **İki üçgene ayırmak.** Her birinin $L_c = 3$ iç edge'i ve toplam degree'si $d_c = 2 + 2 + 3 = 7$. $Q = 2 \times \left(\tfrac{3}{7} - \left(\tfrac{7}{14}\right)^2\right) = 2 \times (0{,}429 - 0{,}25) = \mathbf{0{,}357}$.
- **Herkes tek grupta:** $L = 7$, $d = 14$: $Q = 1 - 1 = \mathbf{0}$. Tanım gereği her zaman 0.
- **Çiftler {1,2}, {3,4}, {5,6}:** üç iç edge, degree toplamları 4, 6, 4: $Q = \tfrac{3}{7} - \tfrac{16 + 36 + 16}{196} = 0{,}429 - 0{,}347 = \mathbf{0{,}082}$.
- **Herkes tek başına:** hiç iç edge yok: $Q = -\tfrac{4 \cdot 4 + 2 \cdot 9}{196} = \mathbf{-0{,}173}$.

Doğal bölüm kazanır. Community detection algoritmaları $Q$'su (veya benzer bir skoru) en yüksek olan bölümü arar.

<!-- fig:modularity -->

**Resolution limit.** Modularity'nin bir kör noktası var: çok büyük bir network'te "şans eseri beklenen" terim minicik olduğu için, küçük ve açıkça ayrı community'leri birleştirmeyi tercih edebilir. *Örnek:* milyonlarca kullanıcılı bir network'te tek bir linkle bağlı iki ayrı 10 kişilik grup tek community olarak raporlanabilir. Çözümler: bir **resolution parametresi** $\gamma$ (yüksek $\gamma$ → daha küçük community'ler) ya da başka kalite skorları.

## Girvan–Newman: köprüleri kes

**Fikir:** community'ler arasındaki edge'ler köprüdür; köprüler çok sayıda shortest path taşır, yani **edge betweenness**'ları yüksektir (centrality konusuna bak).

1. Her edge'in edge betweenness'ını hesapla.
2. En yüksek değerli edge'i sil.
3. Yeniden hesapla ve tekrarla. Graph parçalara ayrılır: community'lerden oluşan bir hiyerarşi.
4. Modularity'si en iyi olan bölümü tut.

*Örnek:* iki üçgen graph'ında 3–4 edge'i üçgenler arasındaki 9 shortest path'in hepsini taşır, bu yüzden ilk o gider ve geriye iki üçgen kalır.

Sezgiseldir ama yavaştır ($O(m^2 n)$), bu yüzden küçük graph'larda ve öğretmek için kullanılır.

## Louvain: greedy modularity, hızlı

**Louvain** yöntemi pratikte en yaygın kullanılan algoritmadır. İki fazı tekrarlar:

1. **Yerel taşıma (local moving).** Her node kendi community'sinde başlar. Node'ları tek tek ziyaret et; her birini $Q$'yu en çok artıran komşu community'ye taşı (hiçbir şey yardım etmiyorsa yerinde bırak). Hiçbir taşıma $Q$'yu iyileştirmeyene kadar tekrarla.
2. **Birleştirme (aggregation).** Her community'yi tek bir **süper node**'a sıkıştır. Community'ler arasındaki edge'ler süper node'lar arasında weighted edge'ler olur; içerideki edge'ler self-loop olur.

Sonra 1. fazı küçük graph üzerinde tekrar çalıştır ve böyle devam et, ta ki hiçbir şey değişmeyene kadar. Her seviye daha kaba community'ler verir: doğal bir hiyerarşi (insanlar → arkadaş grupları → mahalleler).

Kabaca $O(m \log n)$'de çalışır ve yüz milyonlarca edge'li graph'ları kaldırır. Bilinen bir kusuru: içten **disconnected** community'ler üretebilir. **Leiden** algoritması bunu düzelten bir iyileştirme adımı ekler ve artık çoğu zaman tercih edilir.

## Label propagation: etiket yaymak

Daha da basit ve çok hızlı:

1. Her node'a kendi etiketini ver.
2. Node'ları rastgele sırayla ziyaret et. Her node, **komşuları arasında en yaygın olan** etiketi alır (eşitlikte rastgele).
3. Her node zaten en yaygın etiketlerden birine sahip olana kadar tekrarla.

Yoğun gruplar hızla tek bir etikette anlaşır ve etiket gruplar arasındaki az sayıdaki linkten kolay kolay geçemez.

- **Artıları:** neredeyse lineer süre, parametre yok, community sayısını bilmek gerekmez.
- **Eksileri:** sonuçlar çalıştırmadan çalıştırmaya değişir ve bazen tek bir etiket her şeyi yutar. *Örnek:* simülasyonda yüksek bir karışıklık değeriyle birkaç kez çalıştır ve sonuçları karşılaştır.

<!-- sim:community -->

## Spectral clustering: eigenvector'lerden community'ler

**Graph Laplacian** $L = D - A$'dır; $D$ degree'lerin köşegen matrisi, $A$ adjacency matrix. Eigenvalue ve eigenvector'leri community yapısını taşır:

- 0'a eşit eigenvalue sayısı, **connected component sayısıdır**.
- Graph connected ama gevşek bağlı iki parçası varsa, **ikinci en küçük** eigenvalue küçüktür ve onun eigenvector'ünün (**Fiedler vector**) işaretleri graph'ı iki parçaya ayırır.

**Çözümlü örnek** (yine iki üçgen, node'lar 1–6): $L$'nin eigenvalue'ları 0, **0,438**, 3, 3, 3, 4,562. Fiedler vector yaklaşık $(-0{,}47; -0{,}47; -0{,}26; +0{,}26; +0{,}47; +0{,}47)$. Negatif elemanlar: {1, 2, 3}; pozitifler: {4, 5, 6}. Tam olarak iki üçgen. Köprüyü tutan 3 ve 4 numaralı node'ların değerleri 0'a en yakın: en az emin olunan üyeler onlar.

$k$ community için: en küçük $k$ eigenvector'ü her node için yeni koordinat olarak al ve üzerlerinde k-means çalıştır. **Eigengap** (ardışık eigenvalue'lar arasında büyük bir sıçrama) kaç community olduğuna dair ipucu verir. Aynı yöntem sıradan veriyi de kümeler: önce noktaların bir similarity graph'ını kur (ör. k en yakın komşu), sonra spectral clustering uygula. k-means'in ayıramadığı, iç içe geçmiş iki halka gibi şekilleri böyle ayırır.

## Hangi yöntem ne zaman?

| Yöntem | Hız | Güçlü yanı | Zayıf yanı | Örnek kullanım |
|---|---|---|---|---|
| **Girvan–Newman** | yavaş | Sezgisel, hiyerarşi verir | Sadece küçük graph'lar | Öğretim, 200 kişilik bir organizasyon |
| **Louvain / Leiden** | hızlı | İyi modularity, hiyerarşi, dev graph'lar | Resolution limit; rastgele değişkenlik | Milyonlarca node'lu müşteri graph'ları |
| **Label propagation** | en hızlı | Parametre yok | Kararsız sonuçlar | Dev bir graph'a hızlı ilk bakış |
| **Spectral** | orta (eigenvector'ler) | Sağlam teori, nokta verisinde de çalışır | $k$ gerekir; büyük graph'larda pahalı | Görüntü segmentasyonu, kıvrımlı şekilleri kümelemek |
| **Stochastic block model** | yavaş | Olasılıksal bir model; assortative olmayan yapıyı da bulur | Fit etmesi karmaşık | Hub'lar ve uçlar gibi "rolleri" bulmak |
| **Overlapping yöntemler** (clique percolation, BigCLAM) | değişir | Bir node birkaç community'ye ait olabilir | Daha çok parametre | Hem bir aileye hem bir iş grubuna ait olan bir kişi |

## Community'ler nasıl değerlendirilir

- **Ground truth olmadan:** modularity, **conductance** (bir community'nin edge uçlarından dışarı gidenlerin payı; düşük daha iyi), community boyut dağılımı ve birkaç community'ye elle bakmak.
- **Ground truth ile** (bilinen gruplar): bölümleri **NMI** (normalized mutual information) veya **ARI** (adjusted Rand index) ile karşılaştır; clustering kalitesi konusu bunları anlatıyor.
- **Kararlılık:** algoritmayı farklı seed'lerle birkaç kez çalıştır; tekrar tekrar çıkan community'ler güvenilirdir.

## Python'da

```python
import networkx as nx
from networkx.algorithms import community as nxc

G = nx.Graph([(1,2), (1,3), (2,3), (4,5), (4,6), (5,6), (3,4)])
print(nxc.modularity(G, [{1,2,3}, {4,5,6}]))           # 0.357

# Louvain (ve resolution: yüksek -> daha küçük community'ler)
parts = nxc.louvain_communities(G, resolution=1.0, seed=0)
print(parts, nxc.modularity(G, parts))

# Girvan-Newman: ilk bölünme
first = next(nxc.girvan_newman(G))
print(first)                                            # ({1,2,3}, {4,5,6})

# Label propagation
print(list(nxc.label_propagation_communities(G)))

# Spectral: Fiedler vector
import numpy as np
L = nx.laplacian_matrix(G, nodelist=[1,2,3,4,5,6]).toarray()
vals, vecs = np.linalg.eigh(L)
print(np.round(vals, 3), np.sign(vecs[:, 1]))           # 0, 0.438, ...; işaretler üçgenleri ayırır

# Nokta verisinde spectral clustering
from sklearn.cluster import SpectralClustering
from sklearn.datasets import make_moons
X, _ = make_moons(300, noise=0.06, random_state=0)
labels = SpectralClustering(2, affinity='nearest_neighbors', random_state=0).fit_predict(X)

# Bilinen gruplarla karşılaştırma
from sklearn.metrics import adjusted_rand_score, normalized_mutual_info_score
```

## Problemler ve çözümleri

**1. Sonuçlar her çalıştırmada değişiyor.**
- *Tespit:* Louvain veya label propagation farklı seed'lerle farklı bölümler veriyor.
- *Çözüm:* tekrarlanabilirlik için seed'i sabitle; çok kez çalıştır ve tutarlı çıkan community'leri tut (consensus clustering); Leiden'ı tercih et.

**2. Community'ler çok büyük veya çok küçük.**
- *Tespit:* tek bir community graph'ın yarısını tutuyor ya da binlerce minik community var.
- *Çözüm:* resolution parametresini ayarla; community boyut dağılımına bak; tespitten önce hub node'ları çıkar (ör. herkesin ödeme yaptığı bankanın kendi hesabı).

**3. İçten disconnected community'ler.**
- *Tespit:* bazı community'ler için `nx.is_connected(G.subgraph(c))` False.
- *Çözüm:* Leiden kullan ya da böyle community'leri connected component'lerine ayır.

**4. Rastgele gürültüde "community" bulmak.**
- *Tespit:* modularity pozitif ama küçük; aynı boyuttaki random graph'lar benzer değerler veriyor.
- *Çözüm:* degree'yi koruyan karıştırılmış graph'lardaki modularity ile karşılaştır; sadece bu referansın açıkça üstündeki yapıya güven.

**5. Ağırlıkları ve yönü yok saymak.**
- *Tespit:* edge'ler tutar veya arama sayısı taşıyor, ama tespit unweighted bir graph'la yapılmış.
- *Çözüm:* `weight=` ver; directed graph'larda yönü destekleyen yöntemler kullan ya da dikkatle simetrik hale getir.

## Sık yapılan hatalar

- **Modularity'yi bir olasılık veya accuracy sanmak.** **Aynı** graph'ın bölümlerini karşılaştırmak için göreli bir skordur.
- **Tek bir "doğru" cevap beklemek.** Network'lerin çoğu zaman birkaç ölçekte community'leri vardır.
- **Bir node'un birkaç gruba ait olabileceğini unutmak** (aile ve iş); hızlı yöntemlerin çoğu tek bir gruba zorlar.
- Graph yöntemi kullanmak yerine **adjacency matrix satırlarında k-means çalıştırmak**.

## Kendini test et

<details><summary><b>1. "Herkes tek community'de" bölümünün modularity'si neden hep 0'dır?</b></summary>

O zaman $L_c = m$ ve $d_c = 2m$ olur, yani $Q = m/m - (2m/2m)^2 = 1 - 1 = 0$. Bütün edge'ler community'nin içindedir, ama şans da tam olarak bunu verirdi: karşılaştıracak bir şey yoktur.
</details>

<details><summary><b>2. Louvain'in ilk fazında bir node'un A community'sine 3, B'ye 1 linki var. Her zaman A'ya mı taşınır?</b></summary>

Şart değil. Kazanç, community'nin toplam degree'siyle büyüyen beklenen link sayısını da çıkarır. A çok büyükse ve B küçükse, B'ye katılmak modularity'yi daha çok artırabilir. Pratikte node genelde en çok linki olduğu yere gider.
</details>

<details><summary><b>3. Bir graph'ın Laplacian'ının eigenvalue'ları 0, 0, 0, 1,2, 3,5, … Bu sana ne söyler?</b></summary>

Üç sıfır eigenvalue: graph'ın 3 connected component'i var. Bunlar en bariz "community"lerdir; her component'in içindeki ek yapı sonraki en küçük eigenvalue'larda görünür.
</details>

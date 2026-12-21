## Bu konu neden önemli?

Önceki sayfalarda graph bilgisini ML'e **elle** taşıdık: degree, PageRank, clustering, community gibi feature'ları hesaplayıp tabular bir modele verdik. Bu çoğu zaman çok iyi çalışır, ama iki sınırı var:

1. Hangi feature'ların önemli olduğuna **biz** karar veriyoruz. Belki asıl önemli olan "komşularının komşularının ortalama harcaması" gibi aklımıza gelmeyen bir şey.
2. Node'ların kendi feature'ları (yaş, gelir, işlem tutarları) ile graph yapısı **ayrı ayrı** kullanılıyor; "riskli komşulara sahip **ve** gelir profili şöyle olan" gibi etkileşimleri model kendisi kurmak zorunda.

**Graph ML** bu temsili **öğrenir**. İki ana aile var:

- **Node embedding** (DeepWalk, node2vec): her node'a, graph'taki konumunu özetleyen bir vektör öğren; sonra bu vektörleri herhangi bir modelde feature olarak kullan.
- **Graph Neural Network (GNN)**: her node'un temsilini, komşularından gelen **mesajlarla** katman katman güncelleyen ve doğrudan görev için (fraud mu, değil mi?) eğitilen sinir ağları.

> **Gerçek hayatta:** Bir kişiyi tanımak için sadece onun özelliklerine değil, **çevresine** de bakarız: arkadaşları kim, nerede çalışıyor, kimlerle vakit geçiriyor. GNN tam olarak bunu yapar: her node, komşularının bilgisini toplayıp kendi bilgisiyle birleştirir. Google Maps'in varış süresi tahmini, Pinterest'in önerileri, ilaç keşfinde molekül özelliklerinin tahmini ve birçok bankanın fraud modelleri GNN'lerle çalışıyor.

## Graph üzerinde hangi görevler var?

| Seviye | Soru | Örnek |
|---|---|---|
| **Node** | Bu node hangi sınıfta? | Bu hesap dolandırıcı mı? Bu kullanıcı churn edecek mi? Bu makalenin konusu ne? |
| **Edge** | Bu iki node bağlanacak mı / bağlantı ne tür? | Bu müşteriye bu ürünü öner; bu transfer şüpheli mi? |
| **Graph** | Bütün graph hangi sınıfta? | Bu molekül zehirli mi? Bu işlem zinciri kara para aklama mı? |

## Yaklaşım 1: random walk'larla node embedding

**Sezgi:** NLP'de **word2vec**, aynı cümlelerde yakın geçen kelimelere benzer vektörler verir ("kahve" ve "çay" benzer bağlamlarda geçer). **DeepWalk** aynı fikri graph'a taşır: graph'ta **rastgele yürüyüşler** yap, her yürüyüşü bir "cümle", her node'u bir "kelime" say ve word2vec'i (skip-gram) bu cümlelerle eğit.

**Örnek:** arkadaş grubunda (Ali, Banu, Can | Deniz, Ece, Fırat; Can–Deniz kuzen) birkaç rastgele yürüyüş:

- Ali → Can → Banu → Ali → Can
- Ece → Deniz → Fırat → Ece → Fırat
- Banu → Can → Deniz → Ece → Deniz

Ali, Banu ve Can aynı yürüyüşlerde sık sık birlikte geçiyor; Deniz, Ece ve Fırat da. word2vec bu "birlikte geçme" bilgisinden, aynı community'deki node'lara **yakın vektörler** öğrenir. Can ile Deniz ise her iki grubun yürüyüşlerinde de görünür; vektörleri iki grubun arasında bir yere düşer.

**node2vec**, yürüyüşün nasıl yapılacağını iki parametreyle ayarlar:
- $p$ (return): az önce geldiğin node'a geri dönme eğilimi.
- $q$ (in-out): küçük $q$ uzaklaşmayı teşvik eder (**DFS** gibi): community'yi keşfeder; aynı community'deki node'lar benzer olur (homophily).
- Büyük $q$ yakında kalmayı teşvik eder (**BFS** gibi): node'un **yerel rolünü** yakalar; farklı yerlerdeki iki hub ya da iki köprü benzer olur (structural equivalence).

**Artıları:** basit, etiket gerektirmez (unsupervised), sonuç herhangi bir modelde feature olur. **Eksileri:** node feature'larını kullanmaz; graph'a yeni bir node eklenince her şeyi yeniden eğitmek gerekir (**transductive**).

## Yaklaşım 2: message passing ve GNN'ler

**Sezgi:** her node bir başlangıç vektörüyle başlar (kendi feature'ları). Her **katmanda** her node:

1. Komşularından **mesaj** toplar (onların o anki vektörleri),
2. Bu mesajları **birleştirir** (toplam, ortalama, maksimum),
3. Kendi vektörüyle birleştirip **günceller** (öğrenilen ağırlıklar ve bir non-linearity ile).

$k$ katmandan sonra bir node'un vektörü, **$k$ adım uzaklığa kadar** bütün komşuluğun bilgisini taşır.

### Adım adım bir katman

Arkadaş grubunda her kişinin tek bir feature'ı olsun: aylık harcama (bin TL). Ali 1, Banu 3, Can 2, Deniz 8, Ece 6, Fırat 10. En basit "katman": her node, **kendisinin ve komşularının ortalamasını** alsın (ağırlık yok, non-linearity yok).

**1. katman:**

| Node | Kendisi + komşuları | Ortalama |
|---|---|---|
| Ali | 1, 3 (Banu), 2 (Can) | (1+3+2)/3 = **2** |
| Banu | 3, 1, 2 | **2** |
| Can | 2, 1, 3, 8 (Deniz) | (2+1+3+8)/4 = **3,5** |
| Deniz | 8, 2 (Can), 6, 10 | (8+2+6+10)/4 = **6,5** |
| Ece | 6, 8, 10 | **8** |
| Fırat | 10, 8, 6 | **8** |

**2. katman** (1. katmanın çıktıları üzerinden):

| Node | Hesap | Değer |
|---|---|---|
| Ali, Banu | (2 + 2 + 3,5) / 3 | **2,5** |
| Can | (3,5 + 2 + 2 + 6,5) / 4 | **3,5** |
| Deniz | (6,5 + 3,5 + 8 + 8) / 4 | **6,5** |
| Ece, Fırat | (8 + 6,5 + 8) / 3 | **7,5** |

İki şey oldu:
- **Gürültü azaldı:** her grubun içindeki değerler birbirine yaklaştı (sol grup 1-3 arasındaydı, şimdi 2,5-3,5; sağ grup 6-10 arasındaydı, şimdi 6,5-7,5). Bir node'un tek başına "tuhaf" bir değeri varsa komşuları onu düzeltir.
- **Gruplar korundu:** iki grubun arasındaki fark hâlâ belirgin, çünkü aralarında tek bir edge var.

Katman sayısını çok artırırsan her node graph'ın neredeyse tamamının ortalamasını alır ve herkes aynı değere yakınsar: buna **oversmoothing** denir. Simulation'da göreceksin.

### GCN: aynı fikir, öğrenilen ağırlıklarla

**Graph Convolutional Network** (Kipf ve Welling, 2017) bu ortalamayı bir matris çarpımı olarak yazar:

$$H^{(l+1)} = \sigma\!\left( \tilde D^{-1/2} \tilde A \, \tilde D^{-1/2} \, H^{(l)} \, W^{(l)} \right)$$

- $\tilde A = A + I$: adjacency matrix'e self-loop eklenmiş hali (node kendi değerini de alsın diye).
- $\tilde D^{-1/2} \tilde A \tilde D^{-1/2}$: komşulardan gelen değerleri degree'ye göre normalize eden matris (bizim ortalamamızın simetrik versiyonu).
- $H^{(l)}$: $l$. katmandaki node vektörleri (her satır bir node).
- $W^{(l)}$: **öğrenilen** ağırlık matrisi; her feature'ın ne kadar ve hangi yönde önemli olduğunu belirler.
- $\sigma$: ReLU gibi bir non-linearity.

Bizim elle yaptığımız ortalama, $W = 1$ ve $\sigma$ = birim fonksiyon olan bir GCN katmanıdır.

### Diğer GNN mimarileri

| Model | Birleştirme | Fark | Ne zaman |
|---|---|---|---|
| **GCN** | Normalize edilmiş toplam | En basit, güçlü bir başlangıç | Orta büyüklükte, homophily'li graph'lar |
| **GraphSAGE** | Kendi vektörü ile komşuların ortalamasını **ayrı** tutup birleştirir; komşuları **örnekler** | Yeni node'lara uygulanabilir (**inductive**), büyük graph'lara ölçeklenir | Sürekli yeni müşteri / hesap eklenen sistemler |
| **GAT** (graph attention) | Komşulara **öğrenilen** ağırlıklar (attention) | Bazı komşular diğerlerinden daha önemli olabilir | Komşuların önemi değişken (bir hesabın 100 karşı tarafından 2'si kritik) |
| **GIN** | Toplam + MLP | Teorik olarak en ayırt edici (WL testi kadar güçlü) | Graph classification, moleküller |
| **R-GCN, HGT** | Edge türüne göre ayrı ağırlıklar | **Heterogeneous** graph'lar | Müşteri, hesap, cihaz, işyeri gibi farklı node türleri |

**Graph seviyesinde görevler için** son katmandan sonra bir **readout** (pooling) yapılır: bütün node vektörlerinin toplamı, ortalaması ya da maksimumu bir graph vektörü verir. Örnek: bir molekül graph'ında atomlar node, bağlar edge; readout sonrası vektörden "zehirli mi?" tahmin edilir.

<!-- sim -->

## Nasıl eğitilir?

**Semi-supervised node classification:** genelde graph'taki node'ların sadece küçük bir kısmının etiketi vardır (örneğin 1 milyon hesabın 2.000'i doğrulanmış dolandırıcı ya da doğrulanmış normal). GNN bütün graph üzerinde çalışır ama loss sadece etiketli node'larda hesaplanır. Etiketsiz node'lar da mesaj taşıyarak öğrenmeye katkı verir: etiket bilgisi graph boyunca yayılır.

**Büyük graph'lar: neighbor sampling.** 2 katmanlı bir GNN'de bir node'un tahmini, 2 adım uzaklığa kadar bütün komşularına bağlıdır. Her hesabın ortalama 50 karşı tarafı varsa bu $50 \times 50 = 2.500$ node, bir marketin 100.000 karşı tarafı varsa milyonlarca node demek. GraphSAGE her katmanda sabit sayıda komşu **örnekler** (örneğin 10 ve 5): bir tahmin en fazla $10 \times 5 = 50$ node'a bakar. Böylece mini-batch ile eğitim mümkün olur.

**Link prediction için:** iki node'un GNN vektörlerinden bir skor hesaplanır (iç çarpım ya da küçük bir MLP); var olan edge'ler pozitif, rastgele çiftler negatif örnek olur. Öneri sistemlerinde (PinSage) bu şekilde kullanılır.

## GNN'lerin bilinen sorunları

| Sorun | Ne demek | Örnek | Çözüm |
|---|---|---|---|
| **Oversmoothing** | Çok katmandan sonra bütün node vektörleri birbirine benzer | 10 katmanlı GCN'de dolandırıcı ve normal hesaplar ayırt edilemez | 2-3 katman, residual / skip connection'lar, JK-Net |
| **Heterophily** | Komşular farklı sınıftan; ortalama almak bilgiyi bozar | Dolandırıcılar normal müşterilerle işlem yaparak **kamufle** olur | Kendi vektörünü ayrı tut (GraphSAGE gibi), heterophily için tasarlanmış modeller (H2GCN, GPR-GNN) |
| **Over-squashing** | Uzak node'lardan gelen bilgi dar bir köprüden geçerken sıkışır | İki büyük grubu bağlayan tek bir edge | Graph rewiring, global attention (graph transformer) |
| **Ölçek** | Komşuluk katman sayısıyla üstel büyür | Hub'lar yüzünden milyonlarca node | Neighbor sampling, cluster-GCN, önceden hesaplanmış özellikler |
| **Zaman** | Graph sürekli değişiyor | Yeni transferler her saniye geliyor | Temporal GNN'ler (TGN), zaman pencereli snapshot'lar |
| **Açıklanabilirlik** | "Neden riskli?" sorusunun cevabı zor | Regülasyon gereği karar açıklanmalı | GNNExplainer, önemli alt graph ve feature'ları göstermek |

## Pratik tavsiye: GNN'e ne zaman gerek var?

1. **Önce baseline:** node feature'ları + elle hesaplanmış graph feature'ları (degree, PageRank, komşularda fraud oranı, community istatistikleri) + gradient boosting. Bu kombinasyon tabular fraud problemlerinde çoğu zaman çok güçlüdür ve açıklaması kolaydır.
2. **Sonra embedding:** node2vec ya da bir GNN'den çıkan vektörleri aynı modele **ek feature** olarak ver. Kazanç varsa graph'ta elle yakalanmayan bilgi var demektir.
3. **Uçtan uca GNN:** zengin node feature'ları, büyük ve iyi kurulmuş bir graph ve yeterli etiket varsa. Ölçek, gecikme ve açıklanabilirlik gereksinimlerini baştan düşün.

## Python'da

```python
import numpy as np
import pandas as pd
import networkx as nx

# 1) Elle message passing: arkadaş grubu, 2 katman ortalama
G = nx.Graph([("Ali", "Banu"), ("Ali", "Can"), ("Banu", "Can"), ("Can", "Deniz"),
              ("Deniz", "Ece"), ("Deniz", "Fırat"), ("Ece", "Fırat")])
nodes = list(G)
A = nx.to_numpy_array(G, nodelist=nodes) + np.eye(len(nodes))   # self-loop'lar
P = A / A.sum(axis=1, keepdims=True)                              # satır normalize: ortalama
x = np.array([1, 3, 2, 8, 6, 10], dtype=float)                   # harcama, bin TL
pd.DataFrame({"katman 0": x, "katman 1": P @ x, "katman 2": P @ P @ x}, index=nodes)

# 2) GCN normalizasyonu (Kipf & Welling)
d = A.sum(axis=1)
A_hat = A / np.sqrt(np.outer(d, d))                               # D^-1/2 (A+I) D^-1/2

# 3) PyTorch Geometric ile 2 katmanlı GCN (Cora: makale atıf ağı, 7 konu)
import torch, torch.nn.functional as F
from torch_geometric.datasets import Planetoid
from torch_geometric.nn import GCNConv

data = Planetoid(root="data", name="Cora")[0]

class GCN(torch.nn.Module):
    def __init__(self, d_in, d_hid, n_cls):
        super().__init__()
        self.c1, self.c2 = GCNConv(d_in, d_hid), GCNConv(d_hid, n_cls)
    def forward(self, x, edge_index):
        x = F.dropout(F.relu(self.c1(x, edge_index)), p=0.5, training=self.training)
        return self.c2(x, edge_index)

model = GCN(data.num_features, 16, 7)
opt = torch.optim.Adam(model.parameters(), lr=0.01, weight_decay=5e-4)
for epoch in range(200):
    model.train(); opt.zero_grad()
    out = model(data.x, data.edge_index)
    F.cross_entropy(out[data.train_mask], data.y[data.train_mask]).backward()   # sadece 140 etiketli node
    opt.step()
model.eval()
pred = model(data.x, data.edge_index).argmax(1)
(pred[data.test_mask] == data.y[data.test_mask]).float().mean()   # ~0.81

# 4) node2vec embedding'leri (PyG)
from torch_geometric.nn import Node2Vec
n2v = Node2Vec(data.edge_index, embedding_dim=64, walk_length=20, context_size=10,
               walks_per_node=10, p=1.0, q=0.5)                   # q < 1: DFS benzeri, community
```

Diğer araçlar: **DGL**, büyük ölçek için PyG'nin `NeighborLoader`'ı, heterogeneous graph'lar için PyG `HeteroData`, Neo4j GDS'nin node embedding algoritmaları (FastRP, node2vec, GraphSAGE).

## ML'de nerede karşına çıkar

- **Fraud ve AML:** hesap, kart, cihaz ve işyerinden oluşan heterogeneous graph'larda node classification (dolandırıcı hesap) ve edge classification (şüpheli işlem).
- **Öneri sistemleri:** kullanıcı–ürün bipartite graph'ında link prediction (PinSage, LightGCN).
- **Trafik ve lojistik:** yol ağında varış süresi tahmini (Google Maps), metro yolcu akışı tahmini.
- **Kimya ve biyoloji:** molekül özelliklerinin tahmini, protein yapısı, ilaç etkileşimleri (graph classification).
- **Bilgi graph'ları:** varlıklar arasındaki eksik ilişkileri tamamlamak (knowledge graph completion), LLM'lerde GraphRAG.
- **Sosyal ağlar:** bot tespiti, ilgi alanı tahmini, arkadaş önerisi.

## Sık yapılan hatalar

- **Baseline'sız GNN:** graph feature'ları + gradient boosting ile karşılaştırmadan karmaşık bir GNN kurmak.
- **Çok katman:** derin = daha iyi sanmak; oversmoothing yüzünden genelde tersi.
- **Heterophily'yi kontrol etmemek:** etiketli node'ların komşularının ne kadarının aynı sınıfta olduğuna bak (edge homophily oranı). Düşükse klasik GCN zarar verebilir.
- **Leakage:** test node'larının etiketlerini feature ya da mesaj olarak kullanmak; zaman sırasını bozmak (gelecekteki edge'lerle eğitmek).
- **Transductive ile inductive'i karıştırmak:** node2vec ve klasik GCN, eğitimde görülmeyen yeni node'lar için doğrudan çalışmaz; canlı sistemlerde yeni müşteri sürekli gelir.

## Kendini test et

<details><summary><b>1. 8 katmanlı bir GCN, 2 katmanlı olandan daha kötü sonuç veriyor. Neden olabilir?</b></summary>

Büyük ihtimalle **oversmoothing**: her katman komşularla ortalama aldığı için 8 katmandan sonra her node 8 adım uzaklığa kadar neredeyse bütün graph'ın ortalamasını taşır ve farklı sınıftaki node'ların vektörleri birbirine benzer. Small-world ağlarda 8 adım graph'ın çoğunu kapsar. Ayrıca derin ağın eğitimi daha zordur ve over-squashing de katkıda bulunabilir. Çözüm: 2-3 katman, residual bağlantılar ya da katman çıktılarını birleştiren (jumping knowledge) mimariler.
</details>

<details><summary><b>2. Fraud verisinde etiketli dolandırıcıların komşularının sadece %15'i dolandırıcı. GCN beklenen kadar iyi çalışmıyor. Ne yaparsın?</b></summary>

Graph **heterophilic**: dolandırıcılar çoğunlukla normal müşterilerle bağlantılı (kurbanlar ya da kamuflaj için yapılan işlemler). GCN'nin "komşularla ortalama al" varsayımı burada node'un kendi sinyalini sulandırır. Seçenekler: node'un kendi vektörünü komşulardan ayrı tutan modeller (GraphSAGE'in concat versiyonu), heterophily için tasarlanmış modeller, edge'leri türüne göre ayırmak (transfer, cihaz paylaşımı ayrı edge türleri; cihaz paylaşımı genelde daha homophilic) ya da komşuluk istatistiklerini (komşularda fraud oranı, komşuların ortalama yaşı) elle feature olarak verip gradient boosting ile karşılaştırmak.
</details>

<details><summary><b>3. node2vec'te q = 0,5 ve q = 2 ile iki ayrı embedding öğrendin. Hangisi "aynı community'deki hesaplar benzer olsun", hangisi "farklı yerlerdeki toplayıcı hesaplar benzer olsun" amacına uygun?</b></summary>

$q < 1$ (0,5) yürüyüşü uzaklara iter (DFS benzeri), aynı bölgede dolaşan node'lar birlikte görülür: **community / homophily** benzerliği. $q > 1$ (2) yürüyüşü node'un yakınında tutar (BFS benzeri), her node'un yerel komşuluk **şekli** öne çıkar: farklı community'lerdeki iki fan-in hesabı benzer vektörler alır (**structural role**). Toplayıcı hesapları rolüne göre bulmak için q = 2 daha uygundur.
</details>

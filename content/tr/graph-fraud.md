## Bu konu neden önemli?

Önceki konular graph'ı ölçmenin araçlarını verdi: centrality, clustering, community'ler. Bu sayfa o araçları **gerçek problemlere** uyguluyor:

- **Fraud ve kara para aklama:** dolandırıcılar tek başına değil, **ağ** halinde çalışır. Tek bir işleme bakan bir kural sistemi masum görünen transferleri kaçırır; transferlerin **şekli** (para nereden gelip nereye gidiyor) onları ele verir.
- **Öneri sistemleri:** "bunu alanlar şunu da aldı" bir graph cümlesidir.
- **Sosyal ağlar:** kim kiminle tanışacak, bir kampanya ağda ne kadar yayılır, kimden başlatılmalı?

Hepsinde aynı fikir var: bir node hakkında bilmediğimiz bir şeyi **komşularından** öğrenmek. Bu sayfada her tekniği küçük bir örnek üzerinde sayılarla göreceğiz.

> **Gerçek hayatta:** Bir dolandırıcı 30 farklı kişiden "ikinci el telefon" parası toplar ve parayı aynı gün 3 hesaba dağıtır. Tek tek bakıldığında her transfer 5.000 TL'lik sıradan bir ödemedir. Graph'ta ise 30 ok tek bir hesaba girip hemen 3 hesaba çıkan bir **yelpaze** deseni görünür. Para alan 3 hesabın birinin 2 ay önce başka bir dolandırıcılık vakasında görülmüş olması da işin üstüne tuz biber olur.

## Adım 1: tablodan graph'a

Veri neredeyse hiçbir zaman graph olarak gelmez; bir **işlem tablosu** olarak gelir. Graph kurmak üç karar ister: **node** ne, **edge** ne, edge'in **ağırlığı ve yönü** ne.

Örnek: 6 transfer.

| Gönderen | Alan | Tutar | Zaman |
|---|---|---|---|
| H1 | H2 | 5.000 | 10:02 |
| H3 | H2 | 4.800 | 10:15 |
| H4 | H2 | 5.200 | 10:40 |
| H2 | H5 | 7.500 | 11:05 |
| H2 | H6 | 7.400 | 11:07 |
| H1 | H2 | 3.000 | 15:30 |

- **Node:** hesap (H1...H6). **Edge:** gönderen → alan, **directed**.
- **Ağırlık:** aynı çift arasındaki transferler birleştirilir: H1 → H2 iki transfer, toplam 8.000 TL. Edge'e hem **tutar** (8.000) hem **adet** (2) hem de **ilk ve son zaman** saklanır.
- **Sonuç:** H2'nin in-degree'si 3 (H1, H3, H4), out-degree'si 2 (H5, H6). 10:00 ile 10:40 arasında gelen 15.000 TL'nin 14.900'ü, 1 saat içinde iki hesaba çıkmış.

SQL'de bu bir `GROUP BY gonderen, alan` sorgusudur; graph kütüphanesine edge list olarak verilir.

**Bipartite graph ve projection:** bazen iki tür node vardır. Örneğin müşteriler ve **cihazlar** (telefon, IP adresi, adres). Müşteri–cihaz bağlantılarından, **aynı cihazı paylaşan müşteriler** arasında edge'ler kurulur (**one-mode projection**):

| Müşteri | Kullandığı cihazlar |
|---|---|
| M1 | Cihaz-A |
| M2 | Cihaz-A, Cihaz-B |
| M3 | Cihaz-B |
| M4 | Cihaz-C |

Projection: M1–M2 (Cihaz-A ortak), M2–M3 (Cihaz-B ortak). M4 yalnız. Farklı isimlerle başvuran 5 kişinin aynı telefondan başvurması, transfer graph'ında hiç görünmeyen bir bağlantıdır.

## Fraud desenleri

Kara para aklama ve dolandırıcılıkta sık görülen şekiller, her biri bir örnekle:

| Desen | Şekil | Örnek | Graph ölçüsü |
|---|---|---|---|
| **Fan-in** | Çok sayıda hesaptan tek hesaba | 30 kişiden "kapora" toplayan sahte ilan sahibi | Yüksek in-degree, kısa sürede |
| **Fan-out** | Tek hesaptan çok sayıda hesaba | Toplanan parayı 3 mule hesaba dağıtmak | Yüksek out-degree |
| **Cycle** (döngü) | Para bir tur atıp başa döner: A → B → C → A | Sahte ciro yaratmak (round-tripping) | Kısa directed cycle'lar |
| **Chain** (zincir, layering) | A → B → C → D, her adımda küçük kesintiyle | İzi kaybettirmek için parayı katmanlardan geçirmek | Uzun directed path'ler, kısa bekleme süreleri |
| **Clique / sıkı community** | Hesaplar kendi aralarında çok sayıda transfer yapıyor | Yeni açılmış hesaplardan oluşan bir halka | Yüksek density, community detection |
| **Köprü** | İki ayrı grubu bağlayan tek hesap | Dolandırıcılık halkası ile çıkış hesapları arasındaki mule | Yüksek betweenness |

```mermaid
flowchart LR
    subgraph FanIn[Fan-in ve fan-out]
      a1[H1] --> M((H2))
      a2[H3] --> M
      a3[H4] --> M
      M --> b1[H5]
      M --> b2[H6]
    end
    subgraph Cycle[Cycle]
      c1[A] --> c2[B] --> c3[C] --> c1
    end
```

**Zamana dikkat:** graph'ta A → B → C path'i var diye paranın A'dan C'ye aktığı söylenemez. A → B transferi 11:00'de, B → C transferi 09:00'da olduysa, C'ye giden para A'nınki olamaz. Zamanı dikkate alan **time-respecting path**'ler bu yüzden önemlidir: her adımın zamanı bir öncekinden sonra olmalı (ve genelde belirli bir pencere içinde, örneğin 48 saat).

## Graph feature'ları: tabular modele ağ bilgisi eklemek

En yaygın ve en pratik kullanım: her hesap için graph'tan **feature** hesaplayıp mevcut fraud ya da risk modeline (gradient boosting gibi) eklemek. Örnek, yukarıdaki transfer tablosundan:

| Feature | H2 | H5 | Ne anlatıyor |
|---|---|---|---|
| In-degree | 3 | 1 | Kaç farklı hesaptan para geldi |
| Out-degree | 2 | 0 | Kaç farklı hesaba para gitti |
| Gelen / giden tutar | 18.000 / 14.900 | 7.500 / 0 | Para hesapta kalıyor mu? |
| Ortalama bekleme süresi | ~50 dk | - | Gelen paranın ne kadar sürede çıktığı |
| Local clustering | 0 | 0 | Karşı taraflar birbirini tanıyor mu? |
| Bilinen dolandırıcıya mesafe | ? | ? | 1 = doğrudan komşu |
| Komşularda fraud oranı | ? | ? | "Guilt by association" |
| PageRank, betweenness | | | Ağdaki konum |
| Community boyutu ve fraud oranı | | | Hesabın içinde bulunduğu grup |

Bu feature'lar 1 ya da 2 adımlık komşuluktan hesaplanır ve modelin tek başına göremeyeceği bilgiyi taşır. Bilinen dolandırıcılara dayanan feature'larda **leakage** riskine dikkat (aşağıda).

## Guilt by association: riski komşulardan yaymak

**Sezgi:** dolandırıcılarla çok işlem yapan bir hesap da büyük ihtimalle risklidir. En basit hali: **komşuların ne kadarı bilinen dolandırıcı?**

Örnek: H7'nin 4 karşı tarafı var, 2'si geçen ay dolandırıcılıktan kapatılmış hesaplar. 1-hop fraud oranı $2/4 = 0{,}5$. Ortalama müşteride bu oran 0,001 civarındaysa H7 çok dikkat çekicidir.

Bu fikrin daha gelişmiş hali **Personalized PageRank**'tir (centrality konusu): rastgele bir yürüyüş **bilinen dolandırıcılardan** başlar, her adımda $d$ olasılıkla bir komşuya geçer, $1 - d$ olasılıkla başa (bir dolandırıcıya) döner. Bir hesabın skoru, yürüyüşün orada geçirdiği zamandır. Böylece sadece doğrudan komşular değil, **2-3 adım uzaktaki** ama dolandırıcılara birçok yoldan bağlı hesaplar da yüksek skor alır.

- $d$ küçük: risk sadece doğrudan komşulara gider.
- $d$ büyük: risk her yere yayılır, çok bağlantılı sıradan hesaplar (büyük şirketler, marketler) da yüksek skor alır. Pratikte skor genelde degree'ye göre normalize edilir.

<!-- sim -->

## Link prediction: kim kiminle bağlanacak?

**Soru:** iki node şu an bağlı değil; gelecekte bağlanır mı? Örnekler: sosyal ağda arkadaş önerisi, iki hesap arasında gelecekte transfer olması, iki ürünün birlikte satın alınması, bir müşterinin yeni bir ürünü alması (müşteri–ürün edge'i).

**Fikir:** ortak komşuları çok olan iki node'un bağlanma ihtimali yüksektir ("arkadaşımın arkadaşı"). Örnek bir sosyal ağ:

```mermaid
flowchart LR
    A((Ayşe)) --- B((Bora))
    A --- C((Cem))
    A --- D((Dila))
    B --- C
    C --- D
    D --- E((Emre))
    E --- F((Fulya))
```

Degree'ler: Ayşe 3, Bora 2, Cem 3, Dila 3, Emre 2, Fulya 1.

| Skor | Formül | Fikir |
|---|---|---|
| **Common neighbors** | $\lvert N(u) \cap N(v) \rvert$ | Ortak arkadaş sayısı |
| **Jaccard** | $\dfrac{\lvert N(u) \cap N(v) \rvert}{\lvert N(u) \cup N(v) \rvert}$ | Ortak arkadaşların, toplam arkadaşlara oranı (popüler kişileri cezalandırır) |
| **Adamic-Adar** | $\sum_{z \in N(u) \cap N(v)} \dfrac{1}{\log \deg(z)}$ | Az arkadaşı olan bir ortak arkadaş daha değerli: 1.000 arkadaşı olan biri herkesin ortak arkadaşıdır |
| **Preferential attachment** | $\deg(u) \cdot \deg(v)$ | Popülerler birbirine bağlanır |

**Hesaplayalım:**

| Aday çift | Ortak komşular | Common neighbors | Jaccard | Adamic-Adar | Pref. attachment |
|---|---|---|---|---|---|
| **Bora – Dila** | Ayşe, Cem | 2 | 2/3 = 0,67 | $\frac{1}{\ln 3} + \frac{1}{\ln 3} = 1{,}82$ | 2 × 3 = 6 |
| Cem – Emre | Dila | 1 | 1/4 = 0,25 | $\frac{1}{\ln 3} = 0{,}91$ | 3 × 2 = 6 |
| Bora – Emre | yok | 0 | 0 | 0 | 2 × 2 = 4 |
| Ayşe – Fulya | yok | 0 | 0 | 0 | 3 × 1 = 3 |

Bütün skorlar (preferential attachment hariç) aynı şeyi söylüyor: Bora'ya önerilecek ilk kişi Dila.

**Bir ML problemi olarak link prediction:** geçmişteki bir tarihe kadar graph'ı kur, o tarihten sonra oluşan edge'ler pozitif, oluşmayanlar negatif örnek olsun. Her çift için yukarıdaki skorları (ve node feature'larını) feature olarak kullanıp bir classifier eğit. Değerlendirmeyi **zamana göre** yap: geleceği geçmişle tahmin et. Graph ML konusundaki node embedding'ler ve GNN'ler bu skorların öğrenilmiş versiyonlarıdır.

## Öneri sistemleri: bipartite graph üzerinde yürüyüş

Kullanıcılar ve ürünler iki tür node, satın almalar edge. "Bu ürünü alanlar şunları da aldı" bir **projection**'dır: iki ürün arasındaki edge ağırlığı, ikisini birden alan kullanıcı sayısı.

Örnek: 4 müşteri, 4 ürün.

| Müşteri | Aldıkları |
|---|---|
| Ece | çay, simit, peynir |
| Kaan | çay, simit |
| Lale | çay, kahve |
| Mert | kahve, kruvasan |

Ürün projection'ı: çay–simit **2** (Ece, Kaan), çay–peynir 1, simit–peynir 1, çay–kahve 1, kahve–kruvasan 1.

Kaan'a ne önerilir? Kaan'ın aldığı ürünlerin komşularına bak: çay → peynir (1), kahve (1); simit → peynir (1). **Peynir** toplam 2 ile önde. Bu, Kaan'dan başlayıp "ürün → onu alan başka müşteri → onun aldığı ürün" diye yürüyen bir **random walk**'un en sık ulaştığı yerdir. Pinterest'in Pixie'si gibi büyük öneri sistemleri milyarlarca edge üzerinde tam olarak bunu yapar (Personalized PageRank'in bipartite versiyonu).

## Sosyal ağlarda yayılma

**Soru:** bir kampanya, bir haber ya da bir ürün tavsiyesi ağda ne kadar yayılır? Kimden başlatmalı?

**Independent cascade modeli:** başta birkaç **seed** node "aktif". Yeni aktif olan her node, aktif olmayan her komşusunu **bir kez** $p$ olasılıkla aktive etmeye çalışır.

**Hesaplayalım:** arkadaş grubunda (Ali, Banu, Can | Deniz, Ece, Fırat; Can–Deniz kuzen), seed Ali, her edge için $p = 0{,}5$.

- **Can aktif olur mu?** Ya doğrudan Ali → Can (0,5), ya da Ali → Banu → Can (0,5 × 0,5 = 0,25). İkisi de başarısız olma olasılığı $0{,}5 \times 0{,}75 = 0{,}375$. $P(\text{Can}) =$ **0,625**.
- **Deniz?** Sadece Can üzerinden: $0{,}625 \times 0{,}5 =$ **0,31**.
- **Ece?** Deniz aktifken doğrudan (0,5) ya da Fırat üzerinden (0,25): $1 - 0{,}5 \times 0{,}75 = 0{,}625$. $P(\text{Ece}) = 0{,}31 \times 0{,}625 =$ **0,20**.

Kampanya Ali'den başlarsa iş yerindeki gruba ulaşma ihtimali düşük, çünkü tek bir köprü (Can–Deniz) var. Seed olarak **Can ya da Deniz** seçmek iki gruba birden ulaşır. **Influence maximization**, $k$ seed'i yayılmayı en büyük yapacak şekilde seçme problemidir; greedy algoritma (her adımda en çok ek yayılma getiren node'u ekle) iyi bir yaklaşık çözüm verir.

## Değerlendirme ve leakage tuzakları

- **Komşu etiketleri üzerinden leakage:** "komşularda fraud oranı" feature'ını hesaplarken, test kümesindeki hesapların fraud etiketleri kullanılırsa model geleceği görür. Feature'ları sadece **tahmin anında bilinen** etiketlerle hesapla.
- **Zaman:** graph'ı tahmin tarihinden **önceki** transferlerle kur. Gelecekteki bir transfer, bugün bilinmeyen bir bağlantıdır.
- **Train / test bölmesi:** bir fraud ring'in yarısı train'de, yarısı test'teyse model halkayı "ezberler" ve sonuç iyimser çıkar. Community ya da zaman bazında bölmeyi düşün.
- **Dengesiz sınıflar:** fraud genelde binde birden azdır. Accuracy yerine precision@k, recall ve PR-AUC raporla (model evaluation bölümü).
- **Adversarial ortam:** dolandırıcılar desenleri öğrenince değişir. Feature'ları ve kuralları düzenli olarak yeniden değerlendir.

## Python'da

```python
import pandas as pd
import networkx as nx

tx = pd.DataFrame({
    "gonderen": ["H1", "H3", "H4", "H2", "H2", "H1"],
    "alan":     ["H2", "H2", "H2", "H5", "H6", "H2"],
    "tutar":    [5000, 4800, 5200, 7500, 7400, 3000],
    "zaman": pd.to_datetime(["2026-12-01 10:02", "2026-12-01 10:15", "2026-12-01 10:40",
                             "2026-12-01 11:05", "2026-12-01 11:07", "2026-12-01 15:30"])})

# 1) Tablodan directed, weighted graph
edges = tx.groupby(["gonderen", "alan"]).agg(tutar=("tutar", "sum"), adet=("tutar", "size")).reset_index()
G = nx.from_pandas_edgelist(edges, "gonderen", "alan", ["tutar", "adet"], create_using=nx.DiGraph)

# 2) Hesap bazında graph feature'ları
feat = pd.DataFrame({
    "in_degree": dict(G.in_degree()),
    "out_degree": dict(G.out_degree()),
    "gelen_tutar": dict(G.in_degree(weight="tutar")),
    "giden_tutar": dict(G.out_degree(weight="tutar")),
    "pagerank": nx.pagerank(G, weight="tutar"),
    "clustering": nx.clustering(G.to_undirected()),
})
feat

# 3) Bilinen dolandırıcılardan Personalized PageRank (undirected, risk yayılımı)
bilinen = {"H5"}
U = G.to_undirected()
risk = nx.pagerank(U, alpha=0.7, personalization={n: (1 if n in bilinen else 0) for n in U})
pd.Series(risk).drop(list(bilinen)).sort_values(ascending=False)

# 4) Link prediction skorları
S = nx.Graph([("Ayşe", "Bora"), ("Ayşe", "Cem"), ("Ayşe", "Dila"), ("Bora", "Cem"),
              ("Cem", "Dila"), ("Dila", "Emre"), ("Emre", "Fulya")])
adaylar = [("Bora", "Dila"), ("Cem", "Emre"), ("Bora", "Emre"), ("Ayşe", "Fulya")]
pd.DataFrame({
    "jaccard": {(u, v): p for u, v, p in nx.jaccard_coefficient(S, adaylar)},
    "adamic_adar": {(u, v): p for u, v, p in nx.adamic_adar_index(S, adaylar)},
    "pref_attach": {(u, v): p for u, v, p in nx.preferential_attachment(S, adaylar)},
}).round(2)

# 5) Bipartite projection: aynı cihazı paylaşan müşteriler
from networkx.algorithms import bipartite
B = nx.Graph([("M1", "Cihaz-A"), ("M2", "Cihaz-A"), ("M2", "Cihaz-B"), ("M3", "Cihaz-B"), ("M4", "Cihaz-C")])
musteriler = {"M1", "M2", "M3", "M4"}
list(bipartite.weighted_projected_graph(B, musteriler).edges(data=True))
```

Büyük ölçekte: transferler zaten SQL tablolarında durduğu için degree, tutar ve bekleme süresi gibi 1-hop feature'lar doğrudan SQL'de (Trino, Spark) hesaplanabilir; PageRank ve community gibi global ölçüler için Spark GraphFrames ya da Neo4j GDS kullanılır.

## Problemler ve çözümleri

| Problem | Nasıl fark edilir | Çözüm |
|---|---|---|
| Süper hub'lar (marketler, maaş ödeyen şirketler) her şeyi birbirine bağlıyor | Herkes herkese 2 adım uzakta | Ticari hesapları ayrı tut ya da graph'tan çıkar, edge'leri degree'ye göre ağırlıklandır |
| Graph çok büyük | Global ölçüler saatlerce sürüyor | 1-2 hop'luk ego network'ler, örnekleme, dağıtık araçlar |
| Zamansız graph yanlış akış gösteriyor | Para "geriye doğru" akıyor | Time-respecting path'ler, zaman pencereli graph'lar |
| Feature'lar test etiketlerini sızdırıyor | Offline sonuç çok iyi, canlıda kötü | Feature'ları tahmin anındaki bilgiyle hesapla, zamana göre böl |
| Desenler değişiyor | Modelin performansı aydan aya düşüyor | Düzenli yeniden eğitim, yeni desenler için analist geri bildirimi |

## Sık yapılan hatalar

- Graph'ı **undirected** kurup paranın yönünü kaybetmek.
- Zamanı göz ardı edip imkânsız para akışlarını desen sanmak.
- Market ve şirket gibi dev hub'ları temizlemeden "guilt by association" uygulamak: herkes riskli görünür.
- Komşu etiketlerinden leakage.
- Graph skorunu tek başına karar olarak kullanmak: çoğu zaman analistin incelemesi için bir **sıralama** aracıdır.

## Kendini test et

<details><summary><b>1. Bir hesap 2 gün içinde 25 farklı kişiden 3.000-6.000 TL arası para aldı ve toplamın %90'ını aynı gün 2 hesaba gönderdi. Hangi desen, hangi feature'lar bunu yakalar?</b></summary>

Fan-in ardından fan-out: klasik bir toplama (collector) ya da mule hesabı. Yakalayan feature'lar: kısa zaman penceresinde yüksek in-degree, gelen / giden tutar oranının 1'e yakın olması (para hesapta kalmıyor), çok kısa ortalama bekleme süresi, karşı tarafların birbirini tanımaması (düşük clustering) ve paranın gittiği 2 hesabın riski (Personalized PageRank ya da bilinen dolandırıcıya mesafe).
</details>

<details><summary><b>2. Personalized PageRank ile hesaplanan fraud riski listesinin başında hep büyük zincir marketler çıkıyor. Neden ve ne yaparsın?</b></summary>

Marketler devasa hub'lar: hem dolandırıcılardan hem herkesten para alıyorlar, bu yüzden rastgele yürüyüş onlara çok sık uğruyor. Çözümler: ticari hesapları ve bilinen büyük alıcıları graph'tan çıkarmak ya da ayrı ele almak; skoru degree'ye bölmek; $d$'yi düşürerek riskin daha yerel kalmasını sağlamak; edge'leri karşı tarafın degree'sine göre ağırlıklandırmak (çok kişiyle işlem yapan bir hub üzerinden geçen yol daha az anlamlı).
</details>

<details><summary><b>3. Link prediction modelini eğitirken rastgele seçilen edge'leri test kümesine ayırdın ve AUC 0,98 çıktı. Bu sonuca güvenir misin?</b></summary>

Muhtemelen fazla iyimser. Rastgele bölmede test edge'lerinin "geleceği" ile train graph'ı iç içe geçer ve sık bağlantılı bölgelerdeki edge'leri tahmin etmek çok kolaydır. Gerçek kullanımda geçmişle geleceği tahmin edeceksin: graph'ı bir tarihe kadar kur, o tarihten sonra oluşan edge'leri tahmin et. Negatif örneklerin de gerçekçi olması gerekir: sadece birbirinden çok uzak rastgele çiftler değil, 2-3 adım uzaklıktaki "zor" çiftler de olmalı.
</details>

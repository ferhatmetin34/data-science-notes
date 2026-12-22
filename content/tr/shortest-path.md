## Bu konu neden önemli?

BFS **en az edge'li** rotayı bulur. Ama gerçek edge'lerin maliyetleri farklıdır: bir yol 2 km, diğeri 40 km; bir uçuş 30 €, diğeri 300 €; bir network linkinin gecikmesi 5 ms, diğerinin 80 ms. O zaman "en az adım" ile "en ucuz" farklı sorulardır.

**Shortest path problemi**: weighted bir graph'ta iki node arasında **toplam ağırlığı** en küçük olan path'i bul. Her navigasyon uygulaması, her internet router'ı ve her teslimat planlama aracı bununla çalışır; ML'de de beklemediğin yerlerde karşına çıkar (Isomap, Viterbi decoding, DTW).

> **Gerçek hayatta:** Harita uygulaması "çevre yolundan 23 dk" dediğinde, milyonlarca node'lu bir yol graph'ında shortest path problemini çözmüştür. Her edge'in ağırlığı o yol parçasının anlık trafikle güncellenen geçiş süresidir.

## Weighted distance

Weighted bir graph'ta her edge $e$'nin bir ağırlığı $w(e)$ vardır. Bir path'in ağırlığı edge ağırlıklarının toplamıdır; **distance** $d(u, v)$ ise u'dan v'ye bütün path'ler arasında en küçük toplamdır.

Her ağırlık türünün kendi örneği:

| Ağırlık ne demek | Örnek | Shortest path = |
|---|---|---|
| Mesafe | Kavşaklar arası km | En kısa rota |
| Süre | Bir yol parçasında trafikle dakika | En hızlı rota |
| Para | Şehirler arası bilet fiyatları | En ucuz yolculuk |
| Gecikme | Bir network linkinde ms | En hızlı veri rotası (OSPF gibi internet routing protokolleri Dijkstra kullanır) |
| Risk | $-\log(\text{linkin çalışma olasılığı})$ | En güvenilir rota: olasılıkların çarpımı toplama dönüşür |

Son satır işe yarar bir hile: shortest path ağırlıkları **toplar**; senin büyüklüğün **çarpılıyorsa** (olasılıklar, döviz kurları) çarpımı toplama çevirmek için $-\log$ al.

## Relaxation: her algoritmanın yaptığı tek hamle

Her algoritma her node için **bilinen en iyi mesafeyi** $l(v)$ tutar: başlangıç için 0, diğer herkes için $\infty$. Tek işlem, ağırlığı $w$ olan bir $u \to v$ edge'ini **relax** etmektir:

$$l(u) + w < l(v) \text{ ise}: \quad l(v) \leftarrow l(u) + w, \quad \text{pred}(v) \leftarrow u$$

Yani: "v'ye u üzerinden gitmek bildiğim her şeyden ucuz, bunu aklımda tutayım." **pred** (predecessor) işaretçileri, sonda hedeften geriye yürüyerek path'i yeniden kurmanı sağlar. Algoritmalar sadece **hangi edge'leri, hangi sırayla relax ettikleri** konusunda farklıdır.

## Dijkstra algoritması

**Fikir:** mesafesi **kesinleşmiş** node'lardan oluşan bir küme büyüt, en yakından başlayarak. BFS gibi, ama adım sayısı yerine toplam ağırlığa göre sıralı.

1. $l(\text{başlangıç}) = 0$, diğer bütün $l = \infty$. Hiçbiri kesin değil.
2. Kesinleşmemiş node'lar arasında $l(u)$'su **en küçük** olan $u$'yu seç ve **kesinleştir**.
3. $u$'dan çıkan her edge'i relax et.
4. Ulaşılabilen her node kesinleşene kadar (ya da sadece hedef lazımsa hedef kesinleşene kadar) tekrarla.

**Neden çalışır:** $u$'nun geçici mesafesi en küçük olduğunda, $u$'ya giden başka herhangi bir rota, zaten en az o kadar uzakta olan kesinleşmemiş bir node'dan geçmek zorundadır; üstüne (negatif olmayan) edge eklemek onu sadece uzatır. Yani $l(u)$ bir daha asla iyileşemez. **Bu argüman her ağırlığın ≥ 0 olmasını gerektirir.**

Priority queue (heap) ile Dijkstra $O((n + m) \log n)$'de çalışır.

### Çözümlü örnek: teslimat rotaları

Bir depo A ve altı teslimat noktası. Tek yönlü yollar, ağırlıklar dakika: A→B 4, A→C 2, C→B 1, B→D 5, C→D 8, C→F 10, D→E 2, D→F 6, E→G 3, F→G 2.

| Adım | Kesinleştir (l) | Bir şeyi iyileştiren relaxation'lar |
|---|---|---|
| 1 | A (0) | B: ∞ → 4, C: ∞ → 2 |
| 2 | C (2) | B: 4 → **3** (C üzerinden), D: ∞ → 10, F: ∞ → 12 |
| 3 | B (3) | D: 10 → 8 |
| 4 | D (8) | E: ∞ → 10 (F 12'de kalır, çünkü 8 + 6 = 14 daha kötü) |
| 5 | E (10) | G: ∞ → 13 |
| 6 | F (12) | yok (12 + 2 = 14 > 13) |
| 7 | G (13) | bitti |

- **G'ye en kısa rota:** pred'leri geriye takip et: G ← E ← D ← B ← C ← A, yani **A → C → B → D → E → G = 13 dakika**.
- **2. adımın dersi:** direkt A→B yolu (4 dk) B'ye en iyi yol değil. C üzerinden gitmek (2 + 1 = 3) daha hızlı. "Direkt" demek "en kısa" demek değildir.

<!-- sim:dijkstra -->

## Negatif ağırlıklar: Dijkstra'nın bozulduğu yer

Bir ağırlık negatif olabilir mi? Para problemlerinde evet: geçiş ücreti iadeli bir yol, kuponlu bir uçuş parçası, cashback kazandıran bir transfer.

Simülasyonda "bir negatif edge"i seç (F → E = −5, bir indirim). Dijkstra 5. adımda E'yi 10'da kesinleştirir. Sonra F'yi 12'de kesinleştirir ve E'ye 12 − 5 = 7'ye ulaşılabileceğini görür, ama E zaten kesindir ve Dijkstra asla geri dönmez. G için 13 der; gerçek **A → C → F → E → G = 2 + 10 − 5 + 3 = 10**.

## Bellman-Ford

**Fikir:** sırayla ilgili akıllı olmaya çalışma. **Her edge'i** relax et, sonra tekrar, sonra tekrar.

1. $l(\text{başlangıç}) = 0$, diğerleri $\infty$.
2. $n - 1$ kez tekrarla: her edge'i, herhangi bir sırayla relax et.
3. Bir tur daha yap. Hâlâ bir şey iyileşiyorsa **negatif cycle** var.

**Neden $n - 1$ tur:** bir shortest path'in (cycle'sız) en fazla $n - 1$ edge'i vardır. $k$. turdan sonra en fazla $k$ edge kullanan her shortest path zaten doğrudur. Tam bir tur hiçbir şey değiştirmezse erken durabilirsin.

Maliyet: $O(n \cdot m)$, Dijkstra'dan yavaş, ama negatif ağırlıkları kaldırır ve negatif cycle'ları yakalar.

**Çözümlü örnek (F → E = −5 ile), edge'ler yukarıda listelenen sırayla relax ediliyor:**

- **1. tur:** B 4, sonra C 2, B 3 (C üzerinden), D 8, F 12, E 10, G 13, ve sonra F → E ile E 7.
- **2. tur:** G: 13 → 10 (iyileşen E üzerinden).
- **3. tur:** hiçbir şey değişmiyor, dur. G = 10 ✓, en fazla 6 yerine 3 turda.

### Negatif cycle'lar ve döviz arbitrajı

Bir cycle'ın toplam ağırlığı negatifse etrafında sonsuza kadar dönebilirsin ve "maliyet" düşmeye devam eder: shortest path $-\infty$'dur, yani tanımsız. Bellman-Ford'un ekstra turu bunu bulur.

> **Gerçek hayatta:** Döviz trader'ları tam olarak bunu arar. Diyelim 1 USD 0,90 EUR, 1 EUR 0,90 GBP ve 1 GBP 1,25 USD alıyor. Tur atınca: $0{,}90 \times 0{,}90 \times 1{,}25 = 1{,}0125$, yani başladığından %1,25 fazlasıyla bitirirsin. Ağırlık olarak $w = -\log(\text{kur})$ kullan. O zaman cycle'ın ağırlığı $-\log(1{,}0125) \approx -0{,}0124 < 0$: negatif bir cycle bir **arbitraj fırsatıdır**. (Gerçek piyasalarda bu boşluklar milisaniyeler içinde kapanır ve genelde komisyonlar onları yer.)

## Floyd-Warshall: bütün çiftler bir arada

Bazen **her** node çifti arasındaki mesafe gerekir: bütün şehirler arası bir mesafe tablosu, ya da bütün ikili mesafelere ihtiyaç duyan bir algoritmanın girdisi.

**Fikir:** sadece direkt edge'lerle başla. Sonra node 1'i aktarma noktası olarak izin ver, sonra 1 ve 2'yi, ve böyle devam. $k$. adımda:

$$d(i, j) \leftarrow \min\big(d(i, j),\; d(i, k) + d(k, j)\big)$$

- $d(i, j)$: $i$'den $j$'ye şimdiye kadar bilinen en kısa mesafe; $k$: bu adımda aktarma noktası olarak izin verilen node.

$k$, $i$, $j$ üzerinde iç içe üç döngü: $O(n^3)$ zaman ve $n \times n$ bir tablo. Negatif edge'lerle çalışır (negatif cycle olmamalı; sonda köşegende negatif bir sayı çıkması bir negatif cycle'ı ele verir).

<!-- fig:floyd -->

**Çözümlü örnek** (şekil): tek yönlü uçuş fiyatları 1→2 3, 1→4 7, 2→1 8, 2→3 2, 3→1 5, 3→4 1, 4→1 2.

- **k = 1** (1'de aktarma): 2→4, 8 + 7 = 15 olur; 3→2, 5 + 3 = 8; 4→2, 2 + 3 = 5.
- **k = 2:** 1→3, 3 + 2 = 5 olur; 4→3, 5 + 2 = 7.
- **k = 3:** 1→4, 7'den 5 + 1 = 6'ya düşer; 2→1, 8'den 2 + 5 = 7'ye; 2→4, 15'ten 2 + 1 = 3'e.
- **k = 4:** 2→1, 3 + 2 = 5'e düşer; 3→1, 1 + 2 = 3'e; 3→2, 3 + 5 = 6'ya.

## Hangi algoritma ne zaman?

| Durum | Kullan | Maliyet | Örnek |
|---|---|---|---|
| Ağırlık yok (ya da hepsi eşit) | **BFS** | $O(n + m)$ | Sosyal ağda ayrılık derecesi |
| Negatif olmayan ağırlıklar, tek kaynak | **Dijkstra** | $O((n + m)\log n)$ | Navigasyon, network routing |
| Aynısı, artı kalan mesafe için iyi bir tahmin | **A\*** | çoğu zaman Dijkstra'dan çok daha hızlı | Haritada yol bulan oyun karakterleri ve robotlar; kuş uçuşu mesafe tahmindir |
| Negatif ağırlık olabilir, tek kaynak | **Bellman-Ford** | $O(nm)$ | İadeli maliyetler, arbitraj tespiti |
| Bir DAG (cycle yok) | **Topological sıra + relax** | $O(n + m)$, negatifler sorun değil | Proje planlama: en uzun/en kısa görev zincirleri; Viterbi decoding |
| Bütün çiftler, küçük veya dense graph | **Floyd-Warshall** | $O(n^3)$ | 300 şehirlik bir mesafe tablosu |
| Bütün çiftler, büyük sparse graph | **Her node'dan Dijkstra** (negatif ağırlık varsa Johnson algoritması) | $O(n(n + m)\log n)$ | 10.000 noktada Isomap |

## Python'da

```python
import networkx as nx

G = nx.DiGraph()
G.add_weighted_edges_from([('A','B',4), ('A','C',2), ('C','B',1), ('B','D',5), ('C','D',8),
                           ('C','F',10), ('D','E',2), ('D','F',6), ('E','G',3), ('F','G',2)])

print(nx.dijkstra_path(G, 'A', 'G'))           # ['A', 'C', 'B', 'D', 'E', 'G']
print(nx.dijkstra_path_length(G, 'A', 'G'))    # 13
dist, path = nx.single_source_dijkstra(G, 'A') # A'dan bütün mesafeler

# Negatif bir edge: Bellman-Ford kullan
G.add_edge('F', 'E', weight=-5)
print(nx.bellman_ford_path_length(G, 'A', 'G'))       # 10
print(nx.negative_edge_cycle(G))                      # False

# Bütün çiftler
D = nx.floyd_warshall_numpy(G, nodelist=list('ABCDEFG'))

# Bir grid üzerinde A*, kuş uçuşu benzeri bir tahminle
grid = nx.grid_2d_graph(20, 20)
h = lambda a, b: abs(a[0] - b[0]) + abs(a[1] - b[1])
print(nx.astar_path(grid, (0, 0), (19, 19), heuristic=h)[:5])

# Arbitraj: ağırlık = -log(kur)
import math
FX = nx.DiGraph()
for a, b, r in [('USD','EUR',0.90), ('EUR','GBP',0.90), ('GBP','USD',1.25)]:
    FX.add_edge(a, b, weight=-math.log(r))
print(nx.negative_edge_cycle(FX))                     # True: arbitraj
```

## ML'de nerede karşına çıkar

| Yer | Shortest path fikri |
|---|---|
| **Isomap** (manifold learning) | Bir kNN graph'ı kur, sonra onun üzerindeki shortest path mesafelerini "geodesic" mesafe olarak kullan: bunlar kıvrımlı yüzeyi (ör. bir Swiss roll) kesip geçmek yerine yüzeyi takip eder |
| **HMM / Viterbi decoding** | En olası gizli durum dizisi, ağırlıkları $-\log p$ olan katmanlı bir DAG'de bir shortest path'tir |
| **DTW** (time series) | İki serinin en iyi hizalanması, ikili mesafelerden oluşan bir grid'de bir shortest path'tir |
| **Graph feature'ları** | Bilinen en yakın dolandırıcıya mesafe, closeness centrality (sonraki konular) |
| **Knowledge graph'lar** | Multi-hop reasoning: iki varlığı bağlayan en kısa ilişki zinciri |
| **Reinforcement learning** | Deterministik hamle ve maliyetlerde value iteration, kılık değiştirmiş Bellman-Ford'dur (aynı "Bellman" denklemi) |

## Problemler ve çözümleri

**1. Negatif ağırlıklarla Dijkstra.**
- *Tespit:* herhangi bir edge ağırlığı 0'ın altında (`min(w for *_, w in G.edges(data='weight')) < 0`).
- *Çözüm:* Bellman-Ford; ya da graph bir DAG ise topological sırayla relax et.
- *Örnek:* yukarıdaki F → E = −5 indirimi: Dijkstra 10 yerine 13 cevabını verir.

**2. Negatif cycle'lar.**
- *Tespit:* `nx.negative_edge_cycle(G)` True; Bellman-Ford $n$. turda hâlâ iyileşiyor.
- *Çözüm:* soru bu haliyle cevapsız. Cycle'ı bul ve raporla (asıl ilginç kısım o olabilir: arbitraj, bir fiyatlama hatası, bir veri hatası) ya da node tekrarını yasakla.

**3. "Mesafe" yerine "yakınlık" anlamına gelen ağırlıklar.**
- *Tespit:* büyük ağırlık **daha güçlü** bağ demek (benzerlik, mesaj sayısı), ama shortest path onları maliyet olarak görür.
- *Çözüm:* dönüştür: $1/w$, $\max(w) - w$ ya da olasılıklar için $-\log(p)$.
- *Örnek:* 500 e-posta yazışmış iki iş arkadaşı "yakın" olmalı, 500 birim uzak değil.

**4. Büyük bir graph'ta Floyd-Warshall.**
- *Tespit:* bellek veya süre patlıyor; 100.000 node $10^{10}$ tablo hücresi demek.
- *Çözüm:* sadece ihtiyacın olan kaynaklardan Dijkstra, ya da yaklaşık yöntemler (landmark'lar).

**5. Eşitliklerin ve eksik edge'lerin varlığını unutmak.**
- *Tespit:* `NetworkXNoPath` hataları ya da iki rotanın maliyeti eşit olduğu için çalıştırmalar arasında değişen sonuçlar.
- *Çözüm:* önce `nx.has_path` ile kontrol et; sabit bir cevap gerekiyorsa eşitliği ikinci bir kriterle boz (ör. en az edge).

## Sık yapılan hatalar

- Weighted bir graph'ta **BFS kullanmak**.
- **Direkt edge'in her zaman shortest path olduğunu sanmak** (A→B 4'e karşı A→C→B 3).
- Tek bir ağırlık bile negatifken **Dijkstra uygulamak**.
- Algoritma ağırlıkları toplarken **path boyunca ağırlıkları çarpmak**: önce log al.
- **Negatif bir cycle'a "çok kısa bir yol" demek:** problemin sınırsız olduğu anlamına gelir.

## Kendini test et

<details><summary><b>1. Dijkstra'da bütün ağırlıklar ≥ 0 olduğu sürece, bir node kesinleştikten sonra mesafesi neden değişemez?</b></summary>

Kesinleşmemiş node'lar arasında geçici mesafesi en küçük olan oydu. Ona giden başka herhangi bir rota, kesin kümeden en az o kadar uzakta olan bir node üzerinden çıkmak zorunda, ve üstüne negatif olmayan edge'ler eklemek o rotayı kısaltamaz.
</details>

<details><summary><b>2. 50 node'lu, negatif ağırlık olabilen bir graph'ta 49 Bellman-Ford turundan sonra bir tur daha yapıyorsun ve bir mesafe hâlâ düşüyor. Bu ne demek?</b></summary>

Başlangıçtan ulaşılabilen bir negatif cycle var. O cycle'dan ulaşılabilen node'lar için shortest path tanımlı değil, çünkü cycle'ı bir kez daha dönmek maliyeti hep düşürür.
</details>

<details><summary><b>3. Bir ülkenin 81 il merkezi arasındaki bütün yol mesafeleri lazım. Hangi algoritma ve ne kadar iş?</b></summary>

Floyd-Warshall iyi bir seçim: $81^3 \approx 531.000$ güncelleme, anında biter. Alternatif olarak 81 şehrin her birinden Dijkstra çalıştır. İkisi de tam 81 × 81 tabloyu verir.
</details>

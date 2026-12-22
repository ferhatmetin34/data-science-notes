## Bu konu neden önemli?

Centrality tek tek node'lara bakar: "bu node ne kadar önemli?". Bu konu ise **bütün ağın şekline** bakar:

- Ağ ne kadar **sık örülmüş**? (density)
- Arkadaşlarının arkadaşları da birbirinin arkadaşı mı? (clustering)
- Herhangi iki kişi arasında kaç adım var? (path uzunluğu, diameter)
- Herkesin bağlantı sayısı benzer mi, yoksa birkaç dev **hub** mı var? (degree dağılımı)

Bu sorulara verilen cevaplar ağın **nasıl davrandığını** belirler: bir söylenti ne kadar hızlı yayılır, bir havalimanı kapanınca ne olur, dolandırıcılar nasıl kümelenir. Bu sayfada her terimi önce küçük, somut bir graph üzerinde sayılarla göreceğiz, sonra üç ünlü network modeline (random, small world, scale-free) geçeceğiz.

> **Gerçek hayatta:** "Dünyada herkes herkese en fazla 6 tokalaşma uzaklıkta" fikri (six degrees of separation) bir small-world iddiasıdır. Facebook'un 2016'daki ölçümünde iki kullanıcı arasındaki ortalama mesafe yaklaşık **3,5** çıktı. Üstelik bu ağda arkadaşlarının çoğu da birbirini tanıyor. Kısa yollar ile sıkı kümelerin bir arada olması, bu sayfanın ana konusu.

## Üç örnek ağ

Bu sayfa boyunca üç küçük ağı kullanacağız.

**1. Arkadaş grubu** (sosyal ağ). Ali, Banu ve Can üniversiteden arkadaş; Deniz, Ece ve Fırat iş yerinden. Can ile Deniz kuzen.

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

**2. Metro hattı** (ulaşım ağı): 6 durak tek bir hat üzerinde, S1–S2–S3–S4–S5–S6.

**3. Havayolu ağı** (hub-and-spoke): İstanbul'dan Ankara, İzmir, Antalya, Trabzon, Van ve Diyarbakır'a uçuşlar var, bu şehirler arasında doğrudan uçuş yok.

## Density: ağ ne kadar dolu?

**Sezgi:** olabilecek bütün bağlantıların ne kadarı gerçekten var? 6 kişilik bir grupta herkes herkesi tanısaydı $6 \cdot 5 / 2 = 15$ arkadaşlık olurdu.

$$\text{density} = \frac{m}{n(n-1)/2}$$

($m$: edge sayısı, $n$: node sayısı. Directed graph'ta payda $n(n-1)$ olur.)

| Ağ | n | m | Olası edge | Density |
|---|---|---|---|---|
| Arkadaş grubu | 6 | 7 | 15 | 7/15 = **0,47** |
| Metro hattı | 6 | 5 | 15 | 5/15 = **0,33** |
| Havayolu (1 hub + 6 şehir) | 7 | 6 | 21 | 6/21 = **0,29** |

Gerçek büyük ağlar **çok seyrektir** (sparse). Bir bankanın 10 milyon müşterisinin transfer ağında her müşteri ortalama 20 kişiye para gönderse density $20 / 10^7 = 0{,}000002$ olur. Bu yüzden büyük graph'lar matris olarak değil, **adjacency list** ya da sparse matris olarak saklanır.

## Clustering coefficient: arkadaşlarım birbirini tanıyor mu?

**Sezgi:** bir kişinin arkadaşlarını düşün. Bu arkadaşlar kendi aralarında da arkadaş mı? Hepsi birbirini tanıyorsa sıkı bir **çevre** var demektir; hiçbiri tanımıyorsa o kişi birbirinden kopuk grupları bağlayan biridir.

**Local clustering coefficient**, bir node'un komşuları arasında olabilecek edge'lerin ne kadarının gerçekten var olduğudur:

$$C_v = \frac{\text{komşular arasındaki edge sayısı}}{k_v (k_v - 1) / 2}$$

($k_v$: v'nin degree'si.) Komşular arasındaki her edge, v ile birlikte bir **üçgen** oluşturur.

**Adım adım, arkadaş grubunda:**

- **Ali:** komşuları Banu ve Can. İkisi arasında en fazla 1 edge olabilir; Banu–Can var. $C = 1/1 =$ **1**.
- **Can:** komşuları Ali, Banu, Deniz. Aralarında en fazla $3 \cdot 2 / 2 = 3$ edge olabilir: Ali–Banu (var), Ali–Deniz (yok), Banu–Deniz (yok). $C = 1/3 =$ **0,33**.
- **Deniz:** komşuları Can, Ece, Fırat. Ece–Fırat var, diğer ikisi yok. $C =$ **0,33**.
- Banu, Ece ve Fırat da Ali gibi: **1**.

| Kişi | Degree | Olası komşu çifti | Var olan | $C_v$ |
|---|---|---|---|---|
| Ali, Banu, Ece, Fırat | 2 | 1 | 1 | 1 |
| Can, Deniz | 3 | 3 | 1 | 0,33 |

**Ortalama clustering:** $(4 \times 1 + 2 \times 0{,}33) / 6 =$ **0,78**.

Can ile Deniz'in clustering'i düşük, çünkü ikisi de **iki grubu birbirine bağlıyor**. Centrality konusundaki betweenness ile karşılaştır: köprü node'lar genelde düşük clustering ve yüksek betweenness'e sahiptir.

**Global clustering (transitivity):** bütün ağ için tek sayı. "Bir node'dan çıkan iki edge'in uçları da bağlı mı?" olasılığı:

$$T = \frac{3 \times \text{üçgen sayısı}}{\text{bağlı üçlü sayısı}}$$

Arkadaş grubunda 2 üçgen var (Ali-Banu-Can ve Deniz-Ece-Fırat). Bağlı üçlüler (iki edge ile ortada bir node): her node için $k(k-1)/2$; $1 + 1 + 3 + 3 + 1 + 1 = 10$. $T = 3 \times 2 / 10 =$ **0,6**. Ortalama local clustering (0,78) ile aynı değil: ortalama clustering her node'a eşit ağırlık verir, transitivity yüksek degree'li node'lara daha çok.

Metro hattında ve havayolu ağında hiç üçgen yok: clustering **0**. Hiçbir durağın iki komşusu birbirine bağlı değil; İstanbul'un bağlı olduğu hiçbir iki şehir arasında doğrudan uçuş yok.

## Path uzunluğu ve diameter: herkes ne kadar uzakta?

**Sezgi:** rastgele iki kişi seç; aralarında kaç adım var? Bütün çiftlerin ortalaması **average path length**, en uzak çiftin mesafesi **diameter**'dır.

$$\bar\ell = \frac{1}{\binom{n}{2}} \sum_{u < v} d(u, v), \qquad \text{diameter} = \max_{u, v} d(u, v)$$

- $d(u, v)$: $u$ ile $v$ arasındaki shortest path uzunluğu (adım sayısı); $\binom{n}{2}$: $n$ node'dan kurulabilecek çift sayısı.
- $\bar\ell$: bütün çiftlerin ortalama mesafesi; diameter: en uzak çiftin mesafesi.

**Arkadaş grubu:** Ali'den uzaklıklar Banu 1, Can 1, Deniz 2, Ece 3, Fırat 3. Bütün 15 çiftin mesafeleri toplanınca 27 çıkar: $\bar\ell = 27/15 =$ **1,8**. En uzak çiftler Ali–Ece gibi kuzen köprüsünün iki ucundakiler: diameter **3**.

**Metro hattı:** S1'den S6'ya 5 durak. 15 çiftin mesafeleri toplamı 35: $\bar\ell =$ **2,33**, diameter **5**.

**Metro hattına bir halka hattı eklemek:** S6 ile S1 arasına bir bağlantı eklenirse hat bir çembere dönüşür: $\bar\ell$ **1,8**'e, diameter **3**'e düşer. Tek bir edge, ortalama yolculuğu %23 kısalttı.

**Havayolu:** her şehir İstanbul'a 1, birbirine 2 uçuş uzakta. $\bar\ell =$ **1,71**, diameter **2**. Hub-and-spoke ağlar çok kısa yollar sağlar, ama hub'a çok bağımlıdır (aşağıda).

## Kısa yollar ve small world

Path uzunluğunun nasıl çöktüğünü daha uzun bir hatta görelim: 10 duraklı bir metro hattı.

| Ağ | Ortalama path uzunluğu |
|---|---|
| Düz hat, S1–S10 | 3,67 |
| + S1 ile S6 arasında bir ekspres hat | 2,96 |
| + S6 ile S10 arasında ikinci bir ekspres hat | 2,40 |

İki **kısayol** (shortcut) ortalama yolculuğu üçte bir kısalttı. Watts ve Strogatz'ın 1998'deki gözlemi tam olarak bu: düzenli, sıkı kümelenmiş bir ağa **birkaç** rastgele uzun bağlantı eklemek, path uzunluğunu dramatik şekilde düşürür ama clustering'i neredeyse hiç değiştirmez. Bu iki özelliğin bir arada olduğu ağa **small-world network** denir:

- Clustering **yüksek** (düzenli bir ağ gibi): arkadaşlarının çoğu birbirini tanır.
- Path uzunluğu **kısa** (rastgele bir ağ gibi): $\bar\ell \sim \log n$ büyür. 8 milyar kişilik bir ağda bile birkaç adım.

Örnekler: sosyal ağlar, beyindeki nöron bağlantıları, elektrik şebekeleri, film oyuncularının birlikte oynama ağı.

<!-- fig:smallworld -->

## Degree dağılımı: herkes eşit mi?

**Sezgi:** her node'un degree'sini say ve histogramını çiz. İki çok farklı şekil vardır:

| Şekil | Nasıl görünür | Örnek | Anlamı |
|---|---|---|---|
| **Ortalamanın etrafında toplanmış** (Poisson gibi) | Herkesin bağlantısı ortalamaya yakın; çok popüler kimse yok | Karayolu ağı: bir kavşağa genelde 3-5 yol bağlanır | "Tipik" bir node var |
| **Uzun kuyruklu** (power law) | Çoğu node'un 1-2 bağlantısı, birkaç node'un yüzlerce | Havayolu ağı, web sayfaları, Instagram takipçileri, para transferleri | Hub'lar var, "tipik" node yok |

Havayolu ağımızda degree'ler: İstanbul 6, diğer 6 şehir 1. Ortalama $12 / 7 = 1{,}7$, ama bu ortalama **kimseyi** anlatmıyor. Uzun kuyruklu dağılımlarda ortalama yerine medyan ve en büyük değerler raporlanmalı.

**Power law:** $P(k) \propto k^{-\gamma}$, genelde $2 < \gamma < 3$. Log-log grafikte yaklaşık düz bir çizgidir. Böyle ağlara **scale-free** denir: hangi ölçekte bakarsan bak, "biraz bağlantılı çok node, çok bağlantılı az node" deseni aynıdır.

## Üç model

Gerçek ağları anlamak için onları üreten basit kurallara bakarız.

**1. Random graph (Erdős-Rényi, $G(n, p)$):** her node çifti, birbirinden bağımsız olarak $p$ olasılıkla bağlanır.
- Örnek: 100 kişilik bir partide her çift %5 olasılıkla tanışıyor. Ortalama degree $99 \times 0{,}05 \approx 5$.
- Degree dağılımı binomial (büyük $n$'de Poisson): hub yok.
- Clustering $\approx p$: çok düşük. Gerçek sosyal ağlara hiç benzemiyor.
- Path uzunluğu kısa: $\approx \ln n / \ln \bar k$.
- **Giant component:** ortalama degree 1'in altındayken graph küçük parçalardan oluşur; 1'i geçtiği anda node'ların büyük kısmını içeren dev bir component aniden ortaya çıkar (bir **faz geçişi**). Salgınların bir eşikten sonra patlamasının arkasındaki matematik bu.

**2. Small world (Watts-Strogatz):** node'ları bir çembere diz, her birini en yakın $k$ komşusuna bağla (yüksek clustering, uzun yollar). Sonra her edge'i $\beta$ olasılıkla rastgele başka bir node'a taşı. Küçük bir $\beta$ (0,01-0,1) yolları kısaltmaya yeter, clustering yüksek kalır.

**3. Scale-free (Barabási-Albert):** ağ **büyüyerek** oluşur. Her yeni node $m$ edge ile gelir ve mevcut node'lara, onların **degree'siyle orantılı** olasılıkla bağlanır (**preferential attachment**: "zengin daha zengin olur").
- Örnek: yeni açılan bir web sitesi, zaten çok link alan Wikipedia'ya link verir; az bilinen bir bloga vermez. Yeni bir havayolu, önce büyük hub'lara uçuş açar.
- Sonuç: $\gamma = 3$ olan bir power law ve birkaç dev hub. Genelde en eski node'lar hub olur.

| Özellik | Random (ER) | Small world (WS) | Scale-free (BA) | Gerçek sosyal ağlar |
|---|---|---|---|---|
| Clustering | Düşük | **Yüksek** | Düşük-orta | Yüksek |
| Path uzunluğu | Kısa | **Kısa** | Çok kısa | Kısa |
| Degree dağılımı | Poisson | Dar | **Power law** | Uzun kuyruklu |
| Hub'lar | Yok | Yok | **Var** | Var |

Hiçbir model gerçek ağların hepsini tek başına yakalamaz; her biri bir özelliği **açıklamak** için var.

<!-- sim -->

## Hub'lar ve dayanıklılık (robustness)

**Sezgi:** havayolu ağımızda rastgele bir şehrin havalimanı kapanırsa (örneğin Van) ağın geri kalanı çalışmaya devam eder. Ama İstanbul kapanırsa **hiçbir şehir** diğerine ulaşamaz: ağ 6 parçaya bölünür.

Scale-free ağlar bu ikiliği büyük ölçekte gösterir:
- **Rastgele arızalara dayanıklı:** rastgele seçilen node büyük ihtimalle az bağlantılı sıradan bir node'dur.
- **Hedefli saldırılara kırılgan:** en büyük birkaç hub'ı çıkarmak ağı parçalar.

Örnekler: internetin birkaç büyük veri merkezine bağımlılığı, bir salgında "süper yayıcılar", bir dolandırıcılık ağında birkaç merkezî hesabı kapatmanın etkisi. Salgın modellerinde de scale-free ağlarda yayılma eşiği neredeyse sıfırdır: hub'lar hastalığı her yere taşır. Bu yüzden aşılamada **hub'ları** hedeflemek (ya da "rastgele birinin arkadaşını aşılamak", çünkü arkadaşların ortalamada daha popüler olur: **friendship paradox**) rastgele aşılamadan çok daha etkilidir.

## Assortativity: benzer benzeri mi seçer?

**Sezgi:** çok bağlantılı node'lar yine çok bağlantılı node'larla mı bağlanıyor, yoksa az bağlantılılarla mı?

**Degree assortativity**, bir edge'in iki ucundaki degree'lerin korelasyonudur (−1 ile +1 arası).

- **Havayolu ağı:** her edge İstanbul (degree 6) ile degree'si 1 olan bir şehri bağlıyor. Büyük hep küçüğe bağlı: assortativity **−1** (tamamen **disassortative**).
- **Sosyal ağlar** genelde pozitiftir (**assortative**): popüler insanlar popüler insanlarla arkadaş. Teknolojik ve biyolojik ağlar genelde negatiftir: hub'lar çok sayıda küçük node'a hizmet eder.

Aynı fikir degree dışındaki özelliklere de uygulanır (**homophily**): aynı yaş grubundaki, aynı şehirdeki, aynı bankayı kullanan kişiler birbirine daha çok bağlanır. Öneri sistemleri ve graph tabanlı fraud modelleri bu benzerlikten yararlanır.

## Clique, k-core ve independent set

**Clique:** herkesin herkese bağlı olduğu bir node grubu (tam bir alt graph).
- Örnek: arkadaş grubunda Ali-Banu-Can bir 3-clique, Deniz-Ece-Fırat da öyle.
- Örnek: birbirine sürekli para gönderen 4 hesap ($4 \cdot 3 / 2 = 6$ edge'in hepsi var). Gerçek müşteriler arasında nadir görülür; **fraud ring**'lerin tipik izi.
- En büyük clique'i bulmak NP-hard'dır; pratikte büyük graph'larda **k-core** kullanılır: her node'unun en az $k$ komşusu olan en büyük alt graph. Hesaplaması kolay: degree'si $k$'dan küçük node'ları tekrar tekrar sil. Ağın **sıkı çekirdeğini** bulur.

**Independent set:** aralarında hiç edge olmayan node grubu.
- Örnek: sınav programı. Her ders bir node, aynı öğrencinin aldığı iki ders arasında edge var. Aynı saatte yapılabilecek sınavlar bir independent set'tir. En az sayıda saat dilimi bulmak **graph coloring** problemidir.
- Arkadaş grubunda {Ali, Deniz} bir independent set: tanışmıyorlar. {Ali, Ece} de öyle. {Banu, Deniz} de.

## Python'da

```python
import networkx as nx
import pandas as pd

arkadas = nx.Graph([("Ali", "Banu"), ("Ali", "Can"), ("Banu", "Can"), ("Can", "Deniz"),
                    ("Deniz", "Ece"), ("Deniz", "Fırat"), ("Ece", "Fırat")])
metro = nx.path_graph(6)
havayolu = nx.star_graph(6)                         # node 0 = İstanbul

def ozet(G):
    return {"node": G.number_of_nodes(), "edge": G.number_of_edges(),
            "density": nx.density(G),
            "ort. clustering": nx.average_clustering(G),
            "transitivity": nx.transitivity(G),
            "ort. path": nx.average_shortest_path_length(G),
            "diameter": nx.diameter(G),
            "assortativity": nx.degree_assortativity_coefficient(G) if G.number_of_edges() > 1 else None}

pd.DataFrame({"arkadaş": ozet(arkadas), "metro": ozet(metro), "havayolu": ozet(havayolu)}).round(3)

# Local clustering, kişi kişi
pd.Series(nx.clustering(arkadas)).round(2)

# Üç model, 1000 node
modeller = {"random (ER)": nx.erdos_renyi_graph(1000, 0.006, seed=0),
            "small world (WS)": nx.watts_strogatz_graph(1000, 6, 0.05, seed=0),
            "scale-free (BA)": nx.barabasi_albert_graph(1000, 3, seed=0)}
pd.DataFrame({ad: {"ort. clustering": nx.average_clustering(G),
                   "ort. path": nx.average_shortest_path_length(G.subgraph(max(nx.connected_components(G), key=len))),
                   "max degree": max(d for _, d in G.degree())}
              for ad, G in modeller.items()}).round(3)

# Clique'ler ve k-core
list(nx.find_cliques(arkadas))                       # maksimal clique'ler
nx.k_core(modeller["scale-free (BA)"], k=5).number_of_nodes()
```

## ML'de nerede karşına çıkar

- **Graph feature'ları:** her müşterinin local clustering coefficient'ı, k-core numarası ve komşularının ortalama degree'si fraud ve churn modellerine eklenir. Düşük clustering + yüksek degree, birbirini tanımayan çok sayıda kişiyle işlem yapan bir hesaptır.
- **Sentetik graph üretmek:** yeni bir graph algoritmasını ya da GNN'i test etmek için ER, WS ve BA modelleriyle kontrollü graph'lar üretilir.
- **Anomaly detection:** bir hesabın ego network'ünün (kendisi + komşuları) density'si ve clustering'i, benzer hesaplarınkinden çok farklıysa şüphelidir (örneğin OddBall yöntemi).
- **Örnekleme ve ölçek:** scale-free ağlarda rastgele node örneklemek hub'ları kaçırır; örnekleme yöntemi (random walk, snowball) ağın yapısına göre seçilir.
- **Salgın ve yayılma modelleri:** bir kampanyanın, bir haberin ya da bir arızanın ağda ne kadar yayılacağı, degree dağılımına ve clustering'e bağlıdır.

## Problemler ve çözümleri

| Problem | Nasıl fark edilir | Çözüm |
|---|---|---|
| Graph bağlantısız | Ortalama path uzunluğu sonsuz ya da hata | En büyük component'ta hesapla; component sayısını ayrıca raporla |
| Ortalama degree yanıltıcı | Histogramın uzun bir sağ kuyruğu var | Medyan, percentile'lar ve log-log degree dağılımı raporla |
| Büyük graph'ta path uzunluğu çok yavaş | Bütün çiftler $O(n \cdot m)$ | Rastgele kaynak node'lardan örnekleyerek tahmin et |
| "Power law" iddiası | Log-log grafikte düz bir çizgi görmek yetmez | Maximum likelihood ile fit et, log-normal gibi alternatiflerle karşılaştır (`powerlaw` paketi) |
| Ağırlıklar ve yönler yok sayılıyor | Transfer ağı undirected gibi analiz edilmiş | Directed clustering, weighted clustering ve in/out degree dağılımlarını ayrı hesapla |

## Sık yapılan hatalar

- Farklı büyüklükteki ağların density'sini doğrudan karşılaştırmak: büyük ağlar doğal olarak daha seyrektir. Ortalama degree daha anlamlıdır.
- Ortalama clustering ile transitivity'yi aynı şey sanmak.
- Uzun kuyruklu bir dağılım için sadece ortalamayı raporlamak.
- Her uzun kuyruklu dağılıma "scale-free" demek.
- Bir hub'ı kapatmanın etkisini rastgele bir node'u kapatmakla aynı sanmak.

## Kendini test et

<details><summary><b>1. Bir hesabın 40 farklı hesapla transferi var ve local clustering coefficient'ı 0. Bu ne anlatıyor?</b></summary>

40 karşı tarafın hiçbiri birbirine para göndermemiş: hesap, birbirini tanımayan çok sayıda kişiyle işlem yapıyor. Meşru bir örnek bir market ya da kira toplayan bir ev sahibi olabilir. Şüpheli bir örnek, çok sayıda farklı kaynaktan para toplayıp dağıtan bir mule hesaptır. Karşı tarafların profiline, transferlerin zamanlamasına ve hesabın türüne (bireysel / ticari) bakmak gerekir. Bireysel bir hesap için bu desen olağandışıdır.
</details>

<details><summary><b>2. 1.000 kişilik bir şirketin iç yazışma ağında ortalama clustering 0,45, ortalama path uzunluğu 3,1. Aynı node ve edge sayısına sahip random bir graph'ta clustering 0,01, path uzunluğu 2,9. Bu ağ hakkında ne söylersin?</b></summary>

Path uzunluğu random graph'a çok yakın (kısa), clustering ise 45 kat daha yüksek: klasik bir **small-world** ağ. Ekipler kendi içinde sıkı bağlı, ama ekipler arasında yeterince "kısayol" (farklı ekiplerle çalışan kişiler) var. Bu kısayolları taşıyan kişiler yüksek betweenness'e sahiptir; ayrılmaları iletişimi yavaşlatır.
</details>

<details><summary><b>3. Bir ağın en büyük 10 hub'ını çıkarınca en büyük component %95'ten %20'ye düşüyor; rastgele 10 node çıkarınca %94'te kalıyor. Bu ne anlatıyor ve pratikte nasıl kullanılır?</b></summary>

Ağ büyük ihtimalle uzun kuyruklu (scale-free'ye yakın) bir degree dağılımına sahip: rastgele arızalara dayanıklı, hub'lara yönelik saldırılara kırılgan. Pratikte bu hem bir risk hem bir fırsattır: bir altyapı ağında hub'lar yedeklenmeli; bir dolandırıcılık ya da salgın ağında ise müdahaleyi (hesap dondurma, aşı) hub'lara yöneltmek en etkili yoldur.
</details>

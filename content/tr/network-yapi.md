## Bu konu neden önemli?

Önceki konular tek tek node'lara ve path'lere baktı. Bu konu uzaklaşıp bakıyor: **network'ün tamamı neye benziyor?** Dense mi, sparse mı? Arkadaşların arkadaşları birbirini tanıyor mu? Herkes herkese birkaç adım uzaklıkta mı? Birkaç dev hub var mı?

Bu sorular önemli, çünkü cevapları davranışı tahmin eder. Bir dedikodu sıkı kliklerden oluşan bir network'te, birkaç hub'ı olan bir network'tekinden farklı yayılır. Bir elektrik şebekesi internetten farklı çöker. ML için de yapısal istatistikler hem feature'dır, hem graph verisi için sağlamlık kontrolüdür, hem de bazı graph yöntemlerinin neden işe yarayıp bazılarının neden yaramadığının sebebidir.

> **Gerçek hayatta:** Yeni bir işlem network'ünü analiz etmeden önce bir fraud analisti önce birkaç sayıya bakar: kaç hesap ve transfer var, degree distribution, clustering, en büyük component'in boyutu. Hesapların %40'ı clustering coefficient'i alışılmadık derecede yüksek, sıkı örülmüş tek bir component'teyse, herhangi bir model eğitmeden önce buna bakmaya değer.

## Density

$$\text{density} = \frac{m}{n(n-1)/2} \quad \text{(undirected)}, \qquad \frac{m}{n(n-1)} \quad \text{(directed)}$$

Olası edge'lerden gerçekten var olanların payı: complete graph için 1, çoğu gerçek network için 0'a yakın.

- *Örnek (küçük):* temel konudaki beş arkadaşın 10 olası arkadaşlıktan 6'sı var: density 0,6.
- *Örnek (büyük):* 1 milyar kullanıcılı ve ortalama 200 arkadaşlı bir sosyal ağın density'si yaklaşık $200 / 10^9 = 2 \times 10^{-7}$. Gerçek network'ler **sparse**'tır; bu yüzden onları matris olarak değil adjacency list olarak saklarız.

Density tek başına yanıltabilir: network büyüdükçe kendiliğinden düşer, çünkü kimsenin bir milyar arkadaşı olamaz. Farklı boyuttaki network'leri karşılaştırmak için **ortalama degree** $2m/n$ genelde daha iyi bir sayıdır.

## Clustering coefficient: arkadaşlarım birbirini tanıyor mu?

$v$ node'unun **local clustering coefficient**'i:

$$C(v) = \frac{v\text{'nin komşuları arasındaki edge sayısı}}{k(k-1)/2}$$

Burada $k$, $v$'nin degree'sidir. $v$'nin arkadaş çiftlerinden kaçının birbiriyle de arkadaş olduğunun payıdır: $v$ olmadan $v$'nin ego network'ünün density'si.

**Çözümlü örnek** (beş arkadaş: Ali–Ece, Ali–Su, Ece–Can, Ece–Su, Ece–Ada, Su–Ada):

| Node | Komşular | Aralarındaki çiftler | Arkadaş olan çiftler | $C(v)$ |
|---|---|---|---|---|
| Ali | Ece, Su | 1 | Ece–Su ✓ | 1/1 = 1 |
| Ece | Ali, Can, Su, Ada | 6 | Ali–Su, Su–Ada | 2/6 = 0,33 |
| Can | Ece | 0 | (degree 1) | 0 |
| Su | Ali, Ece, Ada | 3 | Ali–Ece, Ece–Ada | 2/3 = 0,67 |
| Ada | Ece, Su | 1 | Ece–Su ✓ | 1 |

- **Ortalama clustering** = (1 + 0,33 + 0 + 0,67 + 1) / 5 = **0,60**.
- **Global clustering (transitivity)** = 3 × (üçgen sayısı) / (bağlı üçlü sayısı) = 3 × 2 / 11 = **0,55**. 2 üçgen var (Ali–Ece–Su ve Ece–Su–Ada); bağlı üçlüler $\sum_v k(k-1)/2 = 1 + 6 + 0 + 3 + 1 = 11$.

Ece'nin en çok arkadaşı var ama 2+ arkadaşı olanlar arasında clustering'i en düşük: Ece'nin arkadaşları farklı çevrelerden geliyor. Bu **aracılar** için tipiktir ve düşük clustering'in çoğu zaman yüksek betweenness'la birlikte görülmesinin sebebidir.

> **Gerçek hayatta:** Sosyal ağların clustering'i **triadic closure** yüzünden yüksektir: iki kişinin ortak bir arkadaşı varsa tanışıp arkadaş olmaları muhtemeldir. "Tanıyor olabileceğin kişiler" bu mantıkla çalışır. Bir işlem network'ünde küçük bir hesap grubunda alışılmadık derecede yüksek clustering, bu hesapların kendi aralarında işlem yapmak için açıldığı anlamına gelebilir.

## Arkadaşlık paradoksu (friendship paradox)

**Ortalamada arkadaşlarının senden daha çok arkadaşı vardır.** Hakaret gibi duruyor ama matematik: popüler kişiler birçok arkadaş listesinde görünür, bu yüzden "insanların arkadaşları" üzerinden ortalama alınca popüler kişiler birçok kez sayılır.

*Çözümlü örnek:* beş arkadaş graph'ında ortalama degree 12 / 5 = 2,4. Şimdi herkesin her arkadaşını listele ve degree'lerinin ortalamasını al: $\sum k^2 / \sum k = (4 + 16 + 1 + 9 + 4) / 12 = 34 / 12 \approx 2{,}83$. Söylendiği gibi daha yüksek.

*Pratik kullanım:* bir salgını erken yakalamak için rastgele seçilen kişileri değil, **rastgele seçilen kişilerin arkadaşlarını** izle. Arkadaşlar daha merkezidir ve daha erken enfekte olur.

## Random graph'lar: referans noktası

Bir network'ün "alışılmadık" olup olmadığını bilmek için onu aynı boyuttaki bir **random graph** ile karşılaştır. **Erdős–Rényi** modeli $G(n, p)$'de her olası edge bağımsız olarak $p$ olasılıkla vardır.

| Özellik | Random graph | Örnek |
|---|---|---|
| Degree distribution | Binomial (≈ Poisson): node'ların çoğu ortalama $\bar k = (n-1)p$'ye yakın, hub yok | $\bar k = 10$ olan bir random graph'ta degree'si 50 olan bir node neredeyse hiç çıkmaz |
| Clustering | Yaklaşık $p$: büyük sparse graph'larda minicik | $n = 10^6$, $\bar k = 100$: $C \approx 0{,}0001$; gerçek sosyal ağlarda ise $C \approx 0{,}1$–0,5 |
| Ortalama path uzunluğu | Kısa: yaklaşık $\ln n / \ln \bar k$ | $n = 10^6$, $\bar k = 100$: yaklaşık 3 adım |
| Giant component | $\bar k > 1$ olunca aniden ortaya çıkar; $\bar k > \ln n$ olunca graph tamamen connected olur | Suyun donması gibi: bir faz geçişi |

Ders: random graph'lar **kısa path'leri** doğru yakalar ama **clustering** ve **hub**'ları yanlış. Gerçek network'ler random olanlardan tam bu iki yönden ayrılır ve sonraki iki model her birini açıklar.

## Small-world network'ler

1960'larda ünlü bir deneyde insanlardan, uzaktaki bir yabancıya bir mektubu sadece şahsen tanıdıkları kişilere vererek ulaştırmaları istendi. Ulaşan mektuplar yaklaşık **altı adım** sürdü: "altı derece ayrılık". Oysa arkadaşlarımızın çoğu yakınımızda yaşar ve birbirini tanır. Bir network nasıl aynı anda **yerel olarak kümelenmiş** ve **global olarak kısa** olabilir?

**Watts–Strogatz** modeli nasıl olduğunu gösterir: her node'un en yakın komşularına bağlı olduğu bir halkayla başla (yüksek clustering, uzun path'ler). Sonra her edge'i küçük bir $\beta$ olasılığıyla rastgele bir node'a **yeniden bağla** (rewire).

- Birkaç rastgele **kısayol** ortalama path'i dramatik biçimde düşürmeye yeter: bir kısayol sadece iki ucuna değil, onların yakınındaki herkese yardım eder.
- Clustering neredeyse değişmez, çünkü sadece birkaç yerel üçgen bozulur.

<!-- fig:smallworld -->

> **Gerçek hayatta:** Small world'ler hastalıkların kıtalar arasında neden hızlı sıçradığını (birkaç uzun mesafe uçuşu kısayollardır), birkaç ekipler arası çalışanın bir şirketin iletişimini neden çok hızlandırdığını ve beyin network'lerinin uzmanlaşmış yerel bölgeleri birkaç uzun mesafeli bağlantıyla nasıl birleştirdiğini açıklar.

## Scale-free network'ler ve hub'lar

Birçok gerçek network'te degree distribution çan şeklinde değildir. **Ağır bir kuyruğu** vardır: node'ların çoğunun çok az linki vardır, birkaç **hub**'ın ise devasa sayıda. Çoğu zaman kabaca bir **power law**'a uyar:

$$P(k) \propto k^{-\gamma}, \qquad \text{genelde } 2 < \gamma < 3$$

**Log–log grafikte** power law düz bir çizgidir. **Scale-free** denmesinin sebebi "tipik" bir degree olmamasıdır: varyans devasa olunca ortalama pek bir şey söylemez.

*Örnekler:* web sayfaları (çoğunun birkaç gelen linki var, birkaçının milyonlarca), havalimanları (İstanbul veya Frankfurt gibi hub'lara karşı bölgesel havalimanları), atıflar (makalelerin çoğuna nadiren atıf yapılır, birkaçına binlerce kez), sosyal medyada takipçiler.

**Hub'lar nereden gelir? Preferential attachment** (**Barabási–Albert** modeli): network büyür ve her yeni node, var olan node'lara degree'leriyle orantılı olasılıkla bağlanır. "Zengin daha da zenginleşir": popüler bir web sitesi daha sık bulunur, bu yüzden daha sık link alır, bu yüzden daha da sık bulunur.

**Dayanıklılık ve kırılganlık.** Scale-free network'ler:

- **rastgele arızalara dayanıklıdır:** rastgele seçilen bir node neredeyse her zaman küçük bir node'dur ve onu silmek pek fark etmez;
- **hedefli saldırılara kırılgandır:** en büyük birkaç hub'ı sil, network dağılır.

*Örnekler:* internet rastgele router'lar bozulduğunda çalışmaya devam eder, ama birkaç büyük değişim noktasına yapılan saldırı ciddi olur. Salgınlarda hub'lar (çok aktif kişiler) yayılmayı sürükler; bu yüzden onları hedeflemek (aşı veya temaslı takibi için) rastgele aşılamadan çok daha etkilidir.

<!-- sim:netmodels -->

## Clique'ler, core'lar ve independent set'ler

Her biri bir örnekle:

| Kavram | Tanım | Örnek |
|---|---|---|
| **Clique** | **Herkesin herkesle bağlı** olduğu bir node kümesi | Herkesin herkesle çalıştığı bir proje ekibi; her hesabın diğer her hesapla işlem yaptığı bir fraud ring |
| **Maximal clique** | Başka bir node ekleyerek büyütülemeyen clique | Beş arkadaşın maximal clique'leri: {Ali, Ece, Su}, {Ece, Su, Ada}, {Ece, Can} |
| **Maximum clique / clique number $\omega$** | Graph'taki en büyük clique | Burada $\omega = 3$. Genel olarak bulmak NP-hard'dır |
| **k-core** | Her node'un degree'sinin ≥ k olduğu en büyük subgraph (k'dan az linki olan node'ları tekrar tekrar soy) | Bir sosyal ağın "çekirdeği": platformu ayakta tutan, çok bağlı kullanıcılar |
| **Independent set** | Aralarında **hiç** edge olmayan node kümesi | Ortak öğrencisi olmayan sınavlar aynı anda yapılabilir; birbirini bozmayan baz istasyonları aynı frekansı paylaşabilir |
| **Graph coloring** | Komşular farklı renkte olacak şekilde node'ları boya; her renk sınıfı bir independent set'tir | Sınav takvimi: node = sınav, edge = ortak öğrenci, renk = zaman dilimi; gereken en az dilim sayısı **chromatic number**'dır |

## Assortativity: hub'lar hub'lara mı bağlanır?

**Degree assortativity**, her edge'in iki ucundaki degree'ler arasındaki korelasyondur.

- **Pozitif (assortative):** popüler kişiler popüler kişilerle arkadaş olma eğilimindedir. Sosyal ağlar için tipik.
- **Negatif (disassortative):** hub'lar çoğunlukla küçük node'lara bağlanır. Teknolojik ve biyolojik network'ler için tipik (çok sayıda küçük istemcisi olan büyük bir sunucu). *Örnek:* beş arkadaşın assortativity'si −0,71: Ece (degree 4) Can'a (degree 1) bağlı, klasik merkez-uç deseni.

## Python'da

```python
import networkx as nx

G = nx.Graph([('Ali','Ece'), ('Ali','Su'), ('Ece','Can'), ('Ece','Su'), ('Ece','Ada'), ('Su','Ada')])
print(nx.density(G))                      # 0.6
print(nx.clustering(G))                   # Ali 1.0, Ece 0.33, Su 0.67, Can 0, Ada 1.0
print(nx.average_clustering(G))           # 0.6
print(nx.transitivity(G))                 # 0.545
print(list(nx.find_cliques(G)))           # maximal clique'ler
print(nx.core_number(G))                  # her node'un k-core'u
print(nx.degree_assortativity_coefficient(G))   # -0.71

# Üç model
n = 1000
er = nx.gnp_random_graph(n, 10 / (n - 1), seed=0)          # random, ortalama degree 10
ws = nx.watts_strogatz_graph(n, 10, 0.05, seed=0)          # small world
ba = nx.barabasi_albert_graph(n, 5, seed=0)                # scale-free
for name, g in [('ER', er), ('WS', ws), ('BA', ba)]:
    giant = g.subgraph(max(nx.connected_components(g), key=len))
    print(name, round(nx.average_clustering(g), 3),
          round(nx.average_shortest_path_length(giant), 2), max(d for _, d in g.degree()))

# Log-log eksenlerde degree distribution
import numpy as np, matplotlib.pyplot as plt
deg = np.array([d for _, d in ba.degree()])
k, cnt = np.unique(deg, return_counts=True)
plt.loglog(k, cnt / cnt.sum(), 'o'); plt.xlabel('k'); plt.ylabel('P(k)')

# Sınav takvimi = graph coloring
exams = nx.Graph([('Math','Physics'), ('Math','Stats'), ('Stats','ML'), ('Physics','ML')])
print(nx.greedy_color(exams))             # sınav -> zaman dilimi
```

## ML'de nerede karşına çıkar

| Yer | Yapısal fikir |
|---|---|
| **Graph feature'ları** | Fraud veya churn modelleri için node başına local clustering, core number, üçgen sayısı |
| **Graph veri kalitesi** | Density, degree distribution ve clustering'i beklentiyle karşılaştır; ani bir değişim pipeline hatasına işaret eder |
| **GNN davranışı** | Hub'lar message passing'e hâkim olur; degree normalizasyonu ve komşu örnekleme ağır kuyruklu degree'ler yüzünden var |
| **Sentetik veri** | Random graph modelleri, benchmark için gerçekçi yapıda test network'leri üretir |
| **Salgın ve yayılım modelleri** | Hub'lar ve kısayollar bir şeyin ne kadar hızlı yayıldığını belirler |
| **Öneri sistemleri** | Popularity bias, scale-free kuyruktur: birkaç ürün etkileşimlerin çoğunu alır |

## Problemler ve çözümleri

**1. Bir grafikteki birkaç noktaya bakıp network'e "scale-free" demek.**
- *Tespit:* log–log histogram kabaca düz görünüyor, ama veri sadece bir iki büyüklük mertebesine yayılıyor.
- *Çözüm:* düzgün fit et (`powerlaw` paketiyle maximum likelihood) ve log-normal gibi alternatiflerle karşılaştır; çoğu zaman dürüst kelime "heavy-tailed"dır.

**2. Farklı boyuttaki network'ler arasında clustering veya path uzunluğu karşılaştırmak.**
- *Tespit:* 1.000 node'luk bir network ile 1.000.000 node'luk bir network doğrudan karşılaştırılmış.
- *Çözüm:* aynı $n$ ve ortalama degree'li random graph'larla (veya degree'yi koruyan karıştırmalarla) karşılaştır ve oranı raporla.

**3. Disconnected bir graph'ta ortalama path uzunluğu.**
- *Tespit:* hatalar veya sonsuz değerler.
- *Çözüm:* en büyük component'te hesapla ve boyutunu raporla.

**4. Hub'lar ortalamaları bozar.**
- *Tespit:* ortalama degree medyanın çok üstünde.
- *Çözüm:* medyanı ve yüzdelikleri raporla, dağılıma bak, degree feature'larını log ölçeklemeyi düşün.

**5. Örnekleme yapıyı bozar.**
- *Tespit:* node'ların rastgele %1'ini analiz ettin ve neredeyse hiç üçgen bulamadın.
- *Çözüm:* snowball veya random walk ile örnekle (komşulukları bir arada tut) ya da ölçeklenebilir araçlarla istatistikleri tüm graph'ta hesapla.

## Sık yapılan hatalar

- Büyük bir network'te **density'yi "ne kadar bağlı" diye okumak:** boyutla birlikte kendiliğinden küçülür.
- **Ortalama clustering ile transitivity'yi karıştırmak:** node'ları farklı ağırlıklandırırlar ve çok farklı çıkabilirler.
- **Kısa ortalama path'in "small world" demek olduğunu sanmak:** random graph'ların da path'leri kısadır; small world ayrıca yüksek clustering ister.
- Gerçek tehdit hedefliyken **dayanıklılığı rastgele node silerek test etmek**.

## Kendini test et

<details><summary><b>1. Bir node'un 5 arkadaşı var ve aralarında 4 arkadaşlık var. Local clustering coefficient'i nedir?</b></summary>

$5 \times 4 / 2 = 10$ olası çift; 4'ü var, yani $C = 4/10 = 0{,}4$.
</details>

<details><summary><b>2. Network'ünün ortalama path'leri kısa ve clustering coefficient'i aynı boyuttaki bir random graph'ınkinden 100 kat yüksek. Hangi modele benziyor?</b></summary>

Small-world network'e: kısa path'ler (random graph'lar gibi) artı çok daha yüksek clustering (random graph'ların aksine). Hub'ları da olabilir; scale-free olup olmadığını görmek için degree distribution'a bak.
</details>

<details><summary><b>3. Scale-free bir network neden rastgele arızalara dayanıklı ama hedefli saldırılara kırılgandır?</b></summary>

Node'ların çoğunun çok az linki vardır, bu yüzden rastgele bir arıza neredeyse her zaman önemsiz bir node'a denk gelir. Ama network'ü birkaç hub bir arada tutar; onları bilerek silmek kısayolların çoğunu keser ve network'ü parçalara böler.
</details>

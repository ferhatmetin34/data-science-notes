## Neden bu konu?

Şimdiye kadar çoğunlukla **tek bir anı** inceledik: bir zar atışı, bir müşterinin bir kez tıklaması. Ama gerçek dünyada birçok şey **zaman içinde** ilerler: hava durumu günden güne değişir, bir müşteri "aktif"ten "riskli"ye, oradan "churn"e geçer, bir kullanıcı web sayfaları arasında gezinir, bir cümle kelime kelime kurulur. **Markov chain**, bu tür süreçleri modellemenin en basit ve en güçlü yoludur.

Bu konuda önce değişkenleri gözlenebilirliklerine göre ayıracağız (observable ve latent), sonra Markov özelliğini, transition matrix'i, stationary distribution'ı ve bunların PageRank'ten LLM'lere kadar nerelerde kullanıldığını göreceğiz.

> **Gerçek hayatta:** Google'ın ilk arama motoru, internetteki bütün sayfaları devasa bir Markov chain olarak gördü: rastgele link tıklayan bir kullanıcının uzun vadede her sayfada ne kadar zaman geçirdiği, o sayfanın önemini (PageRank) belirledi. Telefonunun klavyesindeki bir sonraki kelime önerisi de, en basit haliyle, bir Markov chain'dir.

## Değişken türleri: gördüklerimiz ve göremediklerimiz

- **Observable (gözlenen) değişken:** doğrudan ölçebildiğimiz şey. Bir müşterinin bu ay kaç kez giriş yaptığı, harcadığı tutar, termometrenin gösterdiği sıcaklık.
- **Latent (gizli, hidden) değişken:** doğrudan göremediğimiz ama gözlemleri etkileyen şey. Müşterinin "memnuniyeti", bir öğrencinin "gerçek yeteneği", bir metnin "konusu", bir hastanın "gerçek hastalık durumu".
- **Stochastic (rastgele) süreç:** zaman içinde rastgele değişen bir değişken dizisi: $X_0, X_1, X_2, \dots$

> **Gerçek hayatta:** Bir müşterinin churn etmeye ne kadar yakın olduğunu doğrudan göremezsin (latent). Ama giriş sıklığının düşmesini, destek taleplerinin artmasını görürsün (observable). Birçok ML modeli, gözlenen değişkenlerden gizli olanı tahmin etmeye çalışır: topic modeling metinlerden gizli konuları, recommender system'ler puanlardan gizli zevkleri, hidden Markov model'ler seslerden gizli kelimeleri bulur.

## Markov özelliği: sadece şimdi önemli

Bir süreç, geleceği **sadece şimdiki duruma** bağlıysa (geçmişin geri kalanına değil) **Markov özelliği**ne sahiptir:

$$P(X_{t+1} \mid X_t, X_{t-1}, \dots, X_0) = P(X_{t+1} \mid X_t)$$

- $X_t$: sürecin $t$ anındaki durumu; $X_{t+1}$: bir sonraki adımdaki durumu; $X_0, \dots, X_{t-1}$: geçmiş durumlar.

Örnek: yazı-tura oynuyorsun, yazı gelirse 1 TL kazanıyor, tura gelirse 1 TL kaybediyorsun. Cebinde 13 TL varsa bir sonraki adımda 14 ya da 12 TL olacak. 13 TL'ye nasıl geldiğin (hep kazanarak mı, kaybedip toparlanarak mı) hiçbir şeyi değiştirmez.

Bu bir **varsayımdır** ve gerçekte tam doğru olmayabilir. Ama şaşırtıcı derecede işe yarar. Eğer geçmiş önemliyse, durumu genişletebilirsin: "bugünün havası" yerine "bugün ve dünün havası" çiftini durum olarak kullanırsın.

## Transition matrix

Sonlu sayıda durum varsa, bütün geçiş olasılıklarını bir **transition matrix** $P$'de toplarız. $P_{ij}$ = şu an $i$ durumundaysak, bir sonraki adımda $j$ durumunda olma olasılığı.

Hava durumu örneği (satır: bugün, sütun: yarın):

| Bugün \ Yarın | Güneşli | Bulutlu | Yağmurlu |
|---|---|---|---|
| **Güneşli** | 0,7 | 0,2 | 0,1 |
| **Bulutlu** | 0,3 | 0,4 | 0,3 |
| **Yağmurlu** | 0,2 | 0,4 | 0,4 |

Her **satırın toplamı 1**'dir, çünkü bir sonraki adımda mutlaka bir yere gidilir. (Sütunların toplamı 1 olmak zorunda değil.)

### n adım sonrası: matrix çarpımı

Bugün yağmurluysa, durumu bir satır vektörüyle yazarız: $\pi_0 = (0, 0, 1)$. Bir adım sonra: $\pi_1 = \pi_0 P$. İki adım sonra: $\pi_2 = \pi_1 P = \pi_0 P^2$. Genel olarak:

$$\pi_n = \pi_0 P^n$$

- $\pi_0$: başlangıçtaki durum olasılıkları (satır vektörü); $\pi_n$: $n$ adım sonraki olasılıklar.
- $P$: transition matrix; $P_{ij}$, $i$ durumundan $j$ durumuna geçme olasılığıdır. $P^n$: $P$'nin kendisiyle $n$ kez çarpımı.

### Worked example: 2 gün sonra hava

Bugün yağmurlu. $\pi_1 = (0{,}2,\; 0{,}4,\; 0{,}4)$ (matrisin üçüncü satırı).

$\pi_2 = \pi_1 P$:

- Güneşli: $0{,}2 \times 0{,}7 + 0{,}4 \times 0{,}3 + 0{,}4 \times 0{,}2 = 0{,}14 + 0{,}12 + 0{,}08 = 0{,}34$
- Bulutlu: $0{,}2 \times 0{,}2 + 0{,}4 \times 0{,}4 + 0{,}4 \times 0{,}4 = 0{,}04 + 0{,}16 + 0{,}16 = 0{,}36$
- Yağmurlu: $0{,}2 \times 0{,}1 + 0{,}4 \times 0{,}3 + 0{,}4 \times 0{,}4 = 0{,}02 + 0{,}12 + 0{,}16 = 0{,}30$

Kontrol: $0{,}34 + 0{,}36 + 0{,}30 = 1$. ✓ Her bir terim, "yarın şu olur, ertesi gün de bu olur" yollarından birinin olasılığıdır; hepsini toplarız (law of total probability).

<!-- sim:markovchain -->

Simülasyonda dene:

- **Hava durumu**'nda başlangıcı değiştir ve n'i 0'dan 15'e kaydır. Hangi durumdan başlarsan başla, çizgiler aynı yüksekliklere oturuyor.
- "Rastgele yürüyüş"e bas: 1.000 günlük tek bir rastgele hava dizisinde her durumda geçen günlerin payı, denge olasılıklarına çok yakın.
- **Müşteri durumu**'na geç: churn'ün olasılığı yavaş ama durmadan 1'e tırmanıyor.
- **Web sayfaları**'na geç: stationary distribution, PageRank skorlarını veriyor.

## Stationary distribution: uzun vadeli denge

Yeterince adım sonra, birçok zincirde olasılıklar değişmeyi bırakır ve bir dengeye oturur. Bu dengeye **stationary distribution** $\pi$ denir:

$$\pi P = \pi, \qquad \sum_i \pi_i = 1$$

Yani bir adım daha atınca dağılım değişmiyor. Linear algebra dilinde: $\pi$, $P^\top$'nin eigenvalue'su 1 olan **eigenvector**'üdür.

Hava durumu için $\pi = (6/13,\; 4/13,\; 3/13) \approx (0{,}46,\; 0{,}31,\; 0{,}23)$. Uzun vadede günlerin %46'sı güneşli olur, bugün ne olursa olsun.

Stationary distribution'ın iki yorumu var:

1. **Zaman içinde:** tek bir süreci çok uzun süre izlersen, her durumda geçirdiği zamanın payı $\pi$'dir. (Simülasyondaki rastgele yürüyüş.)
2. **Kalabalık içinde:** çok sayıda bağımsız süreci (ör. bir milyon müşteri) uzun süre çalıştırırsan, herhangi bir anda her durumdakilerin payı $\pi$'dir.

**Ne zaman var ve tek?** Zincir **irreducible** (her durumdan her duruma bir yolla gidilebilir) ve **aperiodic** (belli bir ritimle dönüp durmuyor) ise tek bir stationary distribution vardır ve başlangıç ne olursa olsun zincir ona yakınsar. Bu tür zincirlere **ergodic** denir.

### Worked example: stationary distribution'ı elle bulmak

$\pi P = \pi$ denklemini yazalım ($\pi = (g, b, y)$):

- $g = 0{,}7g + 0{,}3b + 0{,}2y$
- $b = 0{,}2g + 0{,}4b + 0{,}4y$
- $g + b + y = 1$

İlkinden: $0{,}3g = 0{,}3b + 0{,}2y$. İkincisinden: $0{,}6b = 0{,}2g + 0{,}4y$. Çözünce $g = 6/13$, $b = 4/13$, $y = 3/13$. Python'da bu, bir eigenvector hesabıdır (aşağıda).

## Absorbing state: girilen ama çıkılmayan durum

Bazı durumlardan çıkış yoktur: $P_{ii} = 1$. Bunlara **absorbing state** denir. Müşteri örneğinde **churn** böyledir (en azından bu modelde).

| Bu ay \ Gelecek ay | Aktif | Riskli | Churn |
|---|---|---|---|
| **Aktif** | 0,85 | 0,12 | 0,03 |
| **Riskli** | 0,30 | 0,50 | 0,20 |
| **Churn** | 0 | 0 | 1 |

Absorbing state'li bir zincirde uzun vadede herkes oraya düşer; asıl soru **ne kadar sürede**. Bu tür zincirler için iki faydalı soru sorulur:

- **Beklenen absorbe olma süresi:** bu modelde aktif bir müşteri ortalama yaklaşık **15,9 ay**, riskli bir müşteri yaklaşık **11,5 ay** sonra churn eder. (Hesap: $N = (I - Q)^{-1}$, burada $Q$ geçici durumlar arasındaki geçiş matrisi; satır toplamları beklenen adım sayısını verir.)
- **12 ay sonra durum:** bugün aktif olan bir müşterinin 12 ay sonra churn etmiş olma olasılığı ≈ %53.

> **Gerçek hayatta:** Bir abonelik şirketi bu matrisi geçmiş verilerden tahmin eder ve "riskli → aktif" olasılığını %30'dan %40'a çıkaran bir kampanyanın, müşteri yaşam boyu değerini (**customer lifetime value**) ne kadar artıracağını hesaplar. Kampanyanın maliyeti bu artıştan düşükse kampanya yapılır.

Klasik bir başka örnek **gambler's ruin**: başlangıçtaki parasıyla oynayan bir kumarbaz için 0 TL ve "hedef tutar" iki absorbing state'tir. Oyun adil olsa bile, kasanın parası sonsuza yakınsa kumarbaz er ya da geç batar.

## PageRank: interneti bir Markov chain olarak görmek

Bir kullanıcı rastgele sayfalarda dolaşıyor: bulunduğu sayfadaki linklerden birini rastgele tıklıyor. Ara sıra (%15 ihtimalle) sıkılıp tamamen rastgele bir sayfaya zıplıyor (**damping factor** 0,85). Bu bir Markov chain'dir ve stationary distribution'ı, her sayfada geçirilen zamanın payıdır: **PageRank**.

Önemli bir sayfa, çok sayıda (ve önemli) sayfadan link alan sayfadır. %15'lik rastgele zıplama, zinciri ergodic yapar: hiçbir sayfada sıkışıp kalınmaz ve tek bir denge garanti edilir. Simülasyondaki D sayfası hiç link almadığı için sadece rastgele zıplamalarla ziyaret edilir ve en düşük skoru alır.

## Hidden Markov Model (HMM)

Bazen durumları **göremeyiz**, sadece ürettikleri gözlemleri görürüz.

```mermaid
flowchart LR
    X1((x1)) -- a12 --> X2((x2))
    X2 -- a23 --> X3((x3))
    X1 -- b1 --> Y1[y1]
    X2 -- b2 --> Y2[y2]
    X3 -- b3 --> Y3[y3]
```

- Gizli durumlar ($x$) bir Markov chain oluşturur; geçiş olasılıkları $a_{ij}$.
- Her gizli durum bir gözlem ($y$) üretir; **emission** olasılıkları $b$.

> **Gerçek hayatta:** Bir kişinin "sağlıklı" mı "hasta" mı olduğunu (gizli) doğrudan göremezsin, ama günlük ateşini ve öksürüğünü (gözlem) görürsün. HMM'ler konuşma tanımada (gizli: kelimeler, gözlem: ses dalgası), part-of-speech tagging'de (gizli: isim/fiil, gözlem: kelimeler), finans'ta (gizli: "boğa / ayı piyasası", gözlem: getiriler) ve gen dizilerinde kullanılmıştır.

HMM'lerde üç klasik soru vardır: bir gözlem dizisinin olasılığı (forward algorithm), en olası gizli durum dizisi (**Viterbi** algorithm) ve parametreleri veriden öğrenmek (Baum-Welch, bir EM algoritması).

## Bayesian network: koşullu bağımlılıkların haritası

Markov chain zaman boyunca bir zincirdir. **Bayesian network** ise değişkenler arasındaki koşullu bağımlılıkları herhangi bir **yönlü graf** (DAG) ile gösterir.

Klasik örnek: yağmur ($Y$) hem fıskiyenin açılmasını ($F$) hem çimin ıslak olmasını ($C$) etkiler; fıskiye de çimi ıslatır.

```mermaid
flowchart TD
    Y((Yağmur)) --> F((Fıskiye))
    Y --> C((Çim ıslak))
    F --> C
```

Joint distribution, grafa göre parçalara ayrılır:

$$P(Y, F, C) = P(Y)\,P(F \mid Y)\,P(C \mid F, Y)$$

Graf, "her değişken sadece ebeveynlerine bağlıdır" der. Bu sayede 3 değişkenin $2^3 - 1 = 7$ parametreli tam tablosu yerine daha az parametreyle çalışırız; değişken sayısı arttıkça kazanç çok büyür. Çimin ıslak olduğunu görünce "yağmur mu yağdı, fıskiye mi açıldı?" sorusu, Bayes teoremiyle bu graf üzerinde cevaplanır. Bayesian network'ler causal inference'ın da temelidir (DAG'ler).

## Machine learning'de nerede?

| Kavram | ML'deki yeri |
|---|---|
| Markov chain | n-gram dil modelleri, kullanıcı yolculuğu (customer journey) analizi, attribution modelleri |
| Transition matrix | Kredi notu geçişleri, churn modelleri, envanter seviyeleri |
| Stationary distribution | PageRank, graph üzerinde random walk (node2vec, DeepWalk) |
| Absorbing chain | Customer lifetime value, dönüşüm hunisi analizi |
| MCMC | Bayesian modellerde posterior'dan örnekleme: stationary distribution'ı posterior olan bir zincir kurulur (Metropolis-Hastings, Gibbs) |
| Markov decision process | **Reinforcement learning**'in temeli: durum + aksiyon + ödül |
| HMM | Konuşma tanıma, POS tagging, rejim değişikliği tespiti |
| Latent variable | Topic modeling (LDA), GMM, VAE, matrix factorization |
| LLM | Her adımda bir sonraki token'ın dağılımını üretir; bağlam penceresinin tamamı "durum" gibi davranır |

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. Markov varsayımı gerçekte bozuk.**
- *Nasıl fark edilir:* bir sonraki durumun dağılımı, sadece bugünkü duruma değil, dünküne de belirgin şekilde bağlı. Veride "bugün = riskli" olan müşterileri "dün = aktif" ve "dün = riskli" diye ayırınca geçiş oranları çok farklı.
- *Nasıl çözülür:* durumu genişlet (ikinci dereceden Markov chain: (dün, bugün) çifti), ya da ilgili özellikleri (müşteri kıdemi, son 3 ayın ortalaması) duruma ekle. Daha karmaşık bağımlılıklar için RNN/transformer gibi sequence modeller.

**2. Transition matrix'i az veriyle tahmin etmek.**
- *Nasıl fark edilir:* bazı geçişler hiç gözlenmemiş, matriste 0 görünüyor ve model "bu asla olmaz" diyor.
- *Nasıl çözülür:* sayımlara küçük bir sabit ekle (Dirichlet prior / Laplace smoothing), benzer segmentleri birleştir.

**3. Geçiş olasılıklarının zamanla değiştiğini görmemek (non-stationarity).**
- *Nasıl fark edilir:* farklı dönemlerden tahmin edilen matrisler çok farklı (ör. kampanya dönemi, pandemi, mevsimsellik).
- *Nasıl çözülür:* matrisi dönemlere göre ayrı tahmin et, kayan pencere kullan ya da geçiş olasılıklarını özelliklere bağlı bir modelle (ör. multinomial logistic regression) tahmin et.

**4. Zincirin yakınsadığını varsaymak.**
- *Nasıl fark edilir:* absorbing ya da periyodik durumlar var; ya da MCMC'de farklı başlangıçlardan çalışan zincirler farklı yerlere gidiyor (R-hat > 1,01).
- *Nasıl çözülür:* zincirin yapısını kontrol et (irreducible ve aperiodic mi?), MCMC'de birden fazla zincir çalıştır, burn-in kullan, yakınsama tanılarına bak.

## Python

```python
import numpy as np

# Hava durumu zinciri
P = np.array([[0.7, 0.2, 0.1],
              [0.3, 0.4, 0.3],
              [0.2, 0.4, 0.4]])
pi0 = np.array([0, 0, 1])                        # bugün yağmurlu
print(pi0 @ np.linalg.matrix_power(P, 2))        # [0.34 0.36 0.30]

# Stationary distribution: P^T'nin eigenvalue'su 1 olan eigenvector'ü
w, v = np.linalg.eig(P.T)
pi = np.real(v[:, np.argmin(np.abs(w - 1))])
pi = pi / pi.sum()
print(pi)                                        # [0.462 0.308 0.231]

# Rastgele yürüyüş ile doğrula
rng = np.random.default_rng(0)
s, sayim = 2, np.zeros(3)
for _ in range(100_000):
    s = rng.choice(3, p=P[s]); sayim[s] += 1
print(sayim / sayim.sum())                       # ~ pi

# Absorbing chain: churn'e kadar beklenen ay sayısı
C = np.array([[0.85, 0.12, 0.03],
              [0.30, 0.50, 0.20],
              [0.00, 0.00, 1.00]])
Q = C[:2, :2]                                    # geçici durumlar
N = np.linalg.inv(np.eye(2) - Q)                 # fundamental matrix
print(N.sum(axis=1))                             # [15.9 11.5] ay

# Veriden transition matrix tahmini (smoothing ile)
durumlar = [0, 0, 1, 0, 2, 2, 1, 1, 0, 0]
sayim = np.ones((3, 3))                          # Laplace smoothing
for a, b in zip(durumlar[:-1], durumlar[1:]):
    sayim[a, b] += 1
P_hat = sayim / sayim.sum(axis=1, keepdims=True)

# PageRank: networkx ile
import networkx as nx
G = nx.DiGraph([("A","B"), ("A","C"), ("B","C"), ("C","A"), ("D","A"), ("D","B"), ("D","C")])
print(nx.pagerank(G, alpha=0.85))
```

## Sık yapılan hatalar

- **Satır ile sütunu karıştırmak.** Bu sitede (ve çoğu ML kaynağında) $P_{ij}$ "$i$'den $j$'ye" demektir ve **satırlar** 1'e toplanır. Bazı kaynaklar transpozunu kullanır; formülleri karıştırmadan önce hangisi olduğuna bak.
- **Markov özelliğini "geçmiş hiç önemli değil" diye okumak.** Geçmiş önemlidir, ama bütün etkisi şimdiki durumun içinden geçer. Durumu doğru tanımlamak modelin en önemli kararıdır.
- **Stationary distribution'ı "en olası durum" sanmak.** $\pi$, uzun vadedeki **zaman payıdır**. Kısa vadede başlangıç durumu çok önemlidir (simülasyonda n = 1-3).
- **Her zincirin dengeye gittiğini sanmak.** Periyodik bir zincir (A → B → A → B…) salınır ve yakınsamaz; absorbing state'li bir zincir her şeyi tek bir duruma toplar.
- **HMM'deki gizli durumları "gerçek" sanmak.** Model, gözlemleri açıklayan durumları bulur; bunlara "boğa piyasası" gibi isimler vermek bir yorumdur.

## Kendini test et

<details><summary><b>1. Bir kahve dükkanının müşterileri her gün ya "espresso" ya "filtre" içiyor. Espresso içen ertesi gün %60 ihtimalle yine espresso içiyor; filtre içen ertesi gün %20 ihtimalle espressoya geçiyor. Uzun vadede günlerin yüzde kaçında espresso içilir?</b></summary>

$P = \begin{pmatrix} 0{,}6 & 0{,}4 \\ 0{,}2 & 0{,}8 \end{pmatrix}$ (satır/sütun: espresso, filtre).

$\pi = (e, f)$, $\pi P = \pi$: $e = 0{,}6e + 0{,}2f \Rightarrow 0{,}4e = 0{,}2f \Rightarrow f = 2e$. $e + f = 1 \Rightarrow e = 1/3$.

Uzun vadede günlerin yaklaşık %33'ünde espresso. Sezgi: espressodan çıkış (0,4) filtreden çıkıştan (0,2) iki kat hızlı, bu yüzden filtrede iki kat fazla zaman geçiyor.
</details>

<details><summary><b>2. Bir zincirde P = [[0, 1], [1, 0]]. Stationary distribution var mı? Zincir ona yakınsar mı?</b></summary>

$\pi = (0{,}5;\; 0{,}5)$ stationary'dir: $\pi P = (0{,}5;\; 0{,}5)$. ✓

Ama zincir **periyodiktir**: A'dan başlarsan A, B, A, B… diye gider. $\pi_n$, $(1, 0)$ ve $(0, 1)$ arasında salınır, $(0{,}5;\; 0{,}5)$'e yakınsamaz. Zaman ortalaması yine de 0,5'tir. Yakınsama için zincirin aperiodic olması gerekir (ör. küçük bir "yerinde kalma" olasılığı eklemek bunu sağlar).
</details>

<details><summary><b>3. Bir e-ticaret sitesinde kullanıcıların yolculuğu: Ana sayfa → Ürün → Sepet → Satın alma (absorbing) ya da Çıkış (absorbing). Pazarlama ekibi "sepet sayfasını iyileştirirsek satış ne kadar artar?" diye soruyor. Markov chain bu soruya nasıl yardım eder?</b></summary>

Geçmiş oturumlardan transition matrix'i tahmin edersin. Satın alma ve çıkış absorbing state'lerdir. Absorbing chain hesabıyla, ana sayfadan başlayan bir kullanıcının **satın almaya absorbe olma olasılığını** bulursun.

Sonra "Sepet → Satın alma" olasılığını (ör. %30'dan %35'e) değiştirip hesabı tekrarlarsın. İki sonuç arasındaki fark, iyileştirmenin beklenen etkisidir. Bu, **Markov chain attribution** modellerinin de temelidir: bir kanalı zincirden çıkarınca dönüşüm ne kadar düşüyor ("removal effect")? Ama bu bir **tahmindir**: gerçek etkiyi görmek için bir A/B testi gerekir.
</details>

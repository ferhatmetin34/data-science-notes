## Bu konu neden var?

Gerçek problemlerde birçok belirsiz değişken birbirini etkiler. Bir kart işleminin dolandırıcılık olup olmadığı; müşterinin nerede olduğuna, işlemin nerede yapıldığına, müşterinin itiraz edip etmediğine bağlıdır. Bu değişkenlerin bütün kombinasyonları için olasılık tutmak hızla imkânsız hâle gelir: 30 tane evet/hayır değişkeninin ortak dağılımı $2^{30} - 1$, yani bir milyardan fazla sayı gerektirir. **Olasılıksal grafik modeller (probabilistic graphical models)**, değişkenler arasındaki bağımlılık yapısını bir grafikle gösterip ortak dağılımı küçük, yerel parçalara ayıran modellerdir. Grafikteki her eksik bağlantı bir **koşullu bağımsızlık** varsayımıdır ve modeli küçültür.

İki büyük aile vardır. **Bayesian network** yönlü bir grafik kullanır ve oklar genellikle "doğrudan etki" olarak okunur; tanı, risk değerlendirmesi ve uzman bilgisiyle kurulan karar destek sistemlerinde kullanılır. **Conditional random field (CRF)** yönsüz bir grafik kullanır ve bir girdi dizisi verildiğinde etiket dizisinin olasılığını modeller; metinde isim tanıma (NER) gibi dizi etiketleme problemlerinde kullanılır. Bu sayfa iki aileyi teori, yorum ve kullanım açısından karşılaştırır.

**Kısaca:** grafik modeller bağımlılık yapısını bir grafikle gösterip büyük ortak dağılımları küçük yerel parçalara ayırır; Bayesian network yönlü, CRF yönsüz ve koşulludur.

## Bayesian network: yapı ve faktörizasyon

**Bayesian network**, düğümleri rastgele değişkenler, okları doğrudan bağımlılıklar olan döngüsüz yönlü bir grafik (DAG) ile her düğüm için ebeveynleri verildiğinde koşullu olasılık tablosundan (CPT) oluşan bir modeldir. Ortak dağılım, her değişkenin yalnızca ebeveynlerine koşullu olasılıklarının çarpımıdır:

$$P(x_1, \ldots, x_n) = \prod_{i=1}^{n} P\big(x_i \mid \text{pa}(x_i)\big)$$

**Terimler:**
- $\text{pa}(x_i)$: $x_i$'nin ebeveynleri, yani ona ok gönderen düğümler.
- $P(x_i \mid \text{pa}(x_i))$: düğümün CPT'si; ebeveynlerinin her değer kombinasyonu için bir olasılık.
- Ebeveyni olmayan düğüm için bu yalnızca önsel olasılıktır.

### Örnek ağ: dolandırıcılık tespiti

Bu sayfa boyunca dört evet/hayır değişkenli bir ağ kullanıyoruz:

```mermaid
flowchart TD
  S["S: müşteri yurt dışında<br/>P = 0,05"] --> Y["Y: yurt dışı işlem"]
  F["F: kart dolandırıcılığı<br/>P = 0,01"] --> Y
  F --> A["A: müşteri itirazı"]
```

| S | F | P(Y = evet ∣ S, F) |
|---|---|---|
| evet | evet | 0,95 |
| evet | hayır | 0,90 |
| hayır | evet | 0,70 |
| hayır | hayır | 0,01 |

İtiraz olasılığı dolandırıcılık varsa 0,80, yoksa 0,02'dir. Dört değişkenin tam ortak dağılımı 15 sayı gerektirir; bu ağ ise 1 + 1 + 4 + 2 = 8 sayıyla aynı dağılımı tanımlar. Kazanç değişken sayısı arttıkça üstel olarak büyür: her düğümün en fazla 2 ebeveyni olan 30 düğümlü bir ağ en fazla 120 sayıyla yetinir.

**Kısaca:** Bayesian network ortak dağılımı "her değişken, ebeveynleri verildiğinde" biçiminde çarpanlara ayırır; parametre sayısı üstel olmaktan çıkar.

## Elle çıkarım: enumeration

**Çıkarım (inference)**, bazı değişkenler gözlendiğinde diğerlerinin olasılığını hesaplamaktır. Yurt dışı bir işlem gözlendi (Y = evet); bunun dolandırıcılık olma olasılığı nedir? En basit yol **enumeration**'dır: kanıtla uyumlu bütün kombinasyonların ortak olasılıkları toplanır ve oranlanır. A sorguyla ilgisiz olduğu için toplanarak çıkar (iki değeri için olasılıkları toplamı 1'dir), geriye S ve F'nin dört kombinasyonu kalır:

| S | F | P(S) | P(F) | P(Y = evet ∣ S, F) | Çarpım |
|---|---|---|---|---|---|
| hayır | hayır | 0,95 | 0,99 | 0,01 | 0,009405 |
| hayır | **evet** | 0,95 | 0,01 | 0,70 | **0,006650** |
| evet | hayır | 0,05 | 0,99 | 0,90 | 0,044550 |
| evet | **evet** | 0,05 | 0,01 | 0,95 | **0,000475** |

$P(F = \text{evet} \mid Y = \text{evet})$ kalın satırların toplamının bütün satırların toplamına oranıdır: $(0{,}006650 + 0{,}000475) / 0{,}061080 = 0{,}1167$. Yurt dışı bir işlem dolandırıcılık olasılığını %1'den %11,7'ye çıkarır; ama işlemin en olası açıklaması hâlâ müşterinin yurt dışında olmasıdır (üçüncü satır en büyük katkıyı verir).

Aynı ağda farklı kanıtlar çok farklı sonuçlar verir:

| Kanıt | P(dolandırıcılık ∣ kanıt) |
|---|---|
| Kanıt yok | 0,0100 |
| Yurt dışı işlem | 0,1167 |
| Yurt dışı işlem + müşteri yurt dışında | 0,0105 |
| Yurt dışı işlem + müşteri yurt içinde | 0,4142 |
| Yurt dışı işlem + itiraz | 0,8408 |
| Yalnızca itiraz | 0,2878 |

Üçüncü satır **explaining away** etkisini gösterir: yurt dışı işlemin başka güçlü bir açıklaması (müşteri gerçekten yurt dışında) gözlenince, dolandırıcılık açıklamasına gerek kalmaz ve olasılık neredeyse önsel düzeyine (0,0105) iner. Dördüncü satırda ise o açıklama ortadan kalkınca olasılık 0,41'e sıçrar.

Enumeration değişken sayısıyla üstel büyür. **Variable elimination** toplama işlemlerini akıllıca sıralayarak ara sonuçları yeniden kullanır; ağaç biçimli ağlarda **belief propagation** (Pearl, 1988) kesin sonucu doğrusal sürede verir; genel ağlarda **junction tree** algoritması kullanılır. Genel ağlarda kesin çıkarım NP-zordur, bu yüzden büyük ağlarda **likelihood weighting** ya da **Gibbs sampling** gibi örnekleme yöntemleriyle yaklaşık çıkarım yapılır.

**Kısaca:** çıkarım, kanıtla uyumlu kombinasyonların olasılıklarını toplayıp oranlamaktır; aynı kanıt başka değişkenlerin değerine göre çok farklı sonuç verebilir (explaining away).

## Koşullu bağımsızlık ve d-separation

Bir Bayesian network'ün grafiği, hangi değişkenlerin hangi kanıt verildiğinde bağımsız olduğunu doğrudan okumayı sağlar. Bütün durumlar üç temel yapıdan türetilir:

| Yapı | Grafik | Ortadaki düğüm gözlenmezse | Ortadaki düğüm gözlenirse |
|---|---|---|---|
| Zincir (chain) | A → B → C | A ile C bağımlı | A ile C bağımsız |
| Çatal (fork) | A ← B → C | A ile C bağımlı (ortak neden) | A ile C bağımsız |
| Çarpışma (collider) | A → B ← C | A ile C **bağımsız** | A ile C **bağımlı** (explaining away) |

Çarpışma yapısı sezgiye ters gelen tek durumdur: iki bağımsız nedenin ortak sonucu gözlenince nedenler birbirine bağımlı hâle gelir. Örnek ağda S ve F başlangıçta bağımsızdır, ama Y gözlenince birini öğrenmek diğerinin olasılığını değiştirir. **d-separation** bu üç kuralı uzun yollara genelleştirir: iki değişken arasındaki bütün yollar kanıt tarafından "kesiliyorsa", değişkenler koşullu bağımsızdır. Bir düğümün **Markov blanket**'i (ebeveynleri, çocukları ve çocuklarının diğer ebeveynleri) bilindiğinde düğüm ağın geri kalanından bağımsızdır.

Bu yapı [causal inference](#nedensellik) sayfasındaki DAG'lerle aynıdır; fark, oklara nedensel anlam yüklenip yüklenmemesidir. Bir Bayesian network yalnızca koşullu bağımsızlıkları kodluyorsa okların yönü tek başına nedenselliği kanıtlamaz: A → B ve B → A aynı bağımsızlıkları temsil edebilir.

**Kısaca:** zincir ve çatalda ortadaki düğümü gözlemek bağımlılığı keser, çarpışmada ise bağımlılık yaratır; d-separation bu kurallarla koşullu bağımsızlığı grafikten okur.

## Parametre ve yapı öğrenme

Ağın yapısı biliniyorsa CPT'ler veriden sayılarak öğrenilir: $P(Y = 1 \mid S = 0, F = 1)$, S = 0 ve F = 1 olan kayıtlarda Y = 1 olanların oranıdır. Nadir kombinasyonlarda sayılar küçük kaldığı için Dirichlet önseliyle (Laplace düzeltmesi) yumuşatılır. Veri eksikse EM algoritması kullanılır ([GMM ve EM](#gmm)).

Yapının kendisini veriden öğrenmek çok daha zordur. **Skor tabanlı** yöntemler, BIC gibi bir skoru en iyi yapan grafiği hill climbing ile arar. **Kısıt tabanlı** yöntemler (ör. PC algoritması) koşullu bağımsızlık testleriyle okları ekleyip çıkarır. İki yol da yalnızca aynı bağımsızlıkları kodlayan grafiklerden oluşan bir **denklik sınıfına** kadar belirleyebilir; okların bir kısmının yönü veriden çıkarılamaz. Pratikte yapı çoğunlukla uzman bilgisiyle kurulur, parametreler veriden öğrenilir.

Bilinen iki model aslında birer Bayesian network'tür. [Naive Bayes](#naive-bayes), sınıf düğümünden bütün özelliklere ok giden ve özellikler arasında ok olmayan bir ağdır. [Gizli Markov modeli](#hmm), zaman içinde tekrar eden bir ağdır (dinamik Bayesian network): her adımda gizli durum bir sonraki gizli duruma ve o adımın gözlemine ok gönderir.

**Kısaca:** yapı biliniyorsa parametreler sayılarak öğrenilir; yapı öğrenme zordur ve okların yönünü tam belirleyemez; naive Bayes ve HMM birer Bayesian network'tür.

## Conditional random field (CRF)

Bayesian network'ler ve HMM'ler **üretici (generative)** modellerdir: girdi $x$ ile çıktı $y$'nin ortak dağılımını, $P(x, y)$'yi modellerler. Dizi etiketlemede ise $x$ (kelimeler) her zaman gözlenir; amaç yalnızca $P(y \mid x)$'tir. $P(x)$'i modellemek, birbirine bağımlı zengin özellikler (kelimenin büyük harfle başlaması, önceki ve sonraki kelimeler, sonek) kullanmayı zorlaştırır, çünkü bu özelliklerin ortak dağılımını da modellemek gerekir.

**Conditional random field** (Lafferty, McCallum ve Pereira, 2001), etiket dizisinin girdi dizisine koşullu olasılığını doğrudan modelleyen **ayırt edici (discriminative)** bir grafik modeldir. En yaygın biçimi olan **linear-chain CRF**'de her etiket yalnızca bir önceki etikete ve girdinin tamamına bağlıdır:

$$P(y \mid x) = \frac{1}{Z(x)} \exp\left(\sum_{t=1}^{T} \sum_{k} \lambda_k\, f_k(y_{t-1}, y_t, x, t)\right)$$

**Terimler:**
- $f_k(y_{t-1}, y_t, x, t)$: özellik fonksiyonları. İki türdür: **geçiş özellikleri** (örneğin "önceki etiket O, bu etiket I") ve **gözlem özellikleri** (örneğin "bu kelime büyük harfle başlıyor ve etiket B").
- $\lambda_k$: her özelliğin öğrenilen ağırlığı; pozitif ağırlık o durumu daha olası yapar.
- $Z(x)$: normalleştirme sabiti (partition function); bütün olası etiket dizileri üzerinden toplam. Linear-chain yapıda forward-backward algoritmasıyla verimli hesaplanır.
- $T$: dizinin uzunluğu.

Eğitimde log-olabilirlik içbükeydir, yani tek bir global optimum vardır ve L-BFGS gibi yöntemlerle bulunur. Tahminde en olası etiket dizisi **Viterbi** algoritmasıyla bulunur. CRF, HMM'nin ayırt edici karşılığıdır; tıpkı lojistik regresyonun naive Bayes'in ayırt edici karşılığı olması gibi:

| | Tek bir etiket | Etiket dizisi |
|---|---|---|
| Üretici, $P(x, y)$ | Naive Bayes | Gizli Markov modeli (HMM) |
| Ayırt edici, $P(y \mid x)$ | Lojistik regresyon | Linear-chain CRF |

CRF'nin her token'ı ayrı sınıflandırmaktan farkı **etiketler arası bağımlılığı** kullanmasıdır. BIO etiketlemesinde (B: varlığın başı, I: devamı, O: varlık dışı) "O"dan sonra "I" gelmesi geçersizdir; ayrı ayrı sınıflandırma bunu bilmez, CRF ise geçiş ağırlıklarıyla öğrenir. Aşağıdaki deneyde token token sınıflandırma 300 cümlede 139 geçersiz geçiş üretirken CRF yalnızca 8 üretir. Günümüzde NER modellerinde CRF genellikle bir BiLSTM ya da transformer'ın üzerine son katman olarak eklenir (BiLSTM-CRF).

**Kısaca:** CRF, etiket dizisinin girdiye koşullu olasılığını doğrudan modelleyen ayırt edici bir modeldir; zengin, birbirine bağımlı özellikler kullanabilir ve etiketler arası geçiş kurallarını öğrenir.

## Fayda, zarar ve kullanım alanları

| Model | Fayda | Zarar | Ne zaman? |
|---|---|---|---|
| Bayesian network | Yorumlanabilir; uzman bilgisini doğrudan içerir; eksik veriyle ve her yöne çıkarım yapar (nedenden sonuca, sonuçtan nedene); belirsizliği açıkça verir | Yapıyı veriden öğrenmek zor; çok ebeveynli düğümlerde CPT'ler büyür; genel ağlarda kesin çıkarım NP-zor; sürekli değişkenlerde ek varsayım gerekir | Tıbbi tanı, arıza teşhisi, risk değerlendirmesi, az veri ve güçlü uzman bilgisi olan alanlar |
| CRF | Zengin ve birbirine bağımlı özellikler; etiketler arası bağımlılık; içbükey eğitim | Yalnızca $P(y \mid x)$; eksik girdiyle çalışamaz; özellik mühendisliği ister; derin modellerle birlikte kullanılmazsa bugün çoğu zaman geride kalır | NER, POS etiketleme, adres ve belge alanı ayrıştırma, biyolojik dizi etiketleme |

**Kısaca:** az veri, uzman bilgisi ve her yöne akıl yürütme gerekiyorsa Bayesian network; girdiden etiket dizisi tahmini gerekiyorsa CRF uygundur.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Okların anlamı | Bazı kaynaklar okları nedensel okur; Koller ve Friedman, okların yalnızca bağımsızlık yapısını kodladığını vurgular | Nedensel yorum için ek varsayımlar ve deney ya da [causal inference](#nedensellik) yöntemleri gerekir |
| CRF ile MEMM | Bazı kaynaklar MEMM'yi atlar; Lafferty ve arkadaşları CRF'yi MEMM'nin "label bias" sorununa çözüm olarak sunar | MEMM her adımda yerel normalleştirme yapar, CRF bütün dizi üzerinde global normalleştirir; fark buradan gelir |
| Çıkarımın zorluğu | Bazı anlatımlar çıkarımı her zaman kolay gösterir | Ağaçlarda kolay, genel ağlarda NP-zordur; büyük ağlarda yaklaşık çıkarım gerekir |
| Yapı öğrenme | Skor ve kısıt tabanlı yöntemler farklı varsayımlar yapar ve farklı grafikler bulabilir | Bulunan grafiği bir denklik sınıfı olarak yorumla, uzman bilgisiyle kontrol et |

**Kısaca:** okların nedensel anlamı, CRF ile MEMM farkı, çıkarımın zorluğu ve yapı öğrenmenin güvenilirliği kaynaktan kaynağa farklı vurgulanır.

## Simülasyon: kanıt ekleyerek akıl yürütme

Simülasyonda örnek dolandırıcılık ağı kesin çıkarımla (enumeration) çözülüyor. Herhangi bir değişkeni gözlenmiş olarak işaretleyip diğerlerinin olasılıklarının nasıl değiştiğini izleyebilirsin; önsel olasılıklar da değiştirilebilir.

<!-- sim -->

Denemeye değer birkaç şey:

- **Yalnızca yurt dışı işlem:** dolandırıcılık olasılığı %1'den %11,7'ye çıkar.
- **Müşteriyi "yurt dışında" işaretle:** olasılık %1,05'e iner. Bu explaining away'dir: S ile F'nin ortak sonucu Y gözlendiği için ikisi bağımlı hâle gelmiştir.
- **Müşteriyi "yurt içinde" işaretle:** olasılık %41,4'e sıçrar; yurt dışı işlemin masum açıklaması ortadan kalkmıştır.
- **Yurt dışı işlemi bilinmiyor yap, yalnızca itirazı işaretle:** dolandırıcılık olasılığı %28,8 olur ve bu artış Y'ye de yayılır; bilgi okların tersine de akar.
- **Önsel dolandırıcılık oranını %0,1'e indir:** aynı kanıtlar çok daha düşük sonuç verir; sonuç her zaman önselle kanıtın birleşimidir.

**Kısaca:** Bayesian network'te kanıt her yöne yayılır; çarpışma yapısında bir nedenin gözlenmesi diğer nedenin olasılığını düşürür ya da yükseltir.

## Python ile

Dört deney yaptık: elle yapılan enumeration'ın doğrulanması; farklı kanıtlarda dolandırıcılık olasılığı; likelihood weighting ile yaklaşık çıkarımın örnek sayısıyla kesin değere yaklaşması; sentetik BIO etiketleme verisinde token token lojistik regresyon ile linear-chain CRF'nin karşılaştırılması.

```python
import numpy as np, pandas as pd, itertools, warnings
from sklearn.linear_model import LogisticRegression
import sklearn_crfsuite
warnings.filterwarnings("ignore")

# Ağ: S (müşteri yurt dışında) -> Y (yurt dışı işlem) <- F (kart dolandırıcılığı) -> A (müşteri itirazı)
pS, pF = 0.05, 0.01
pY = {(1, 1): 0.95, (1, 0): 0.90, (0, 1): 0.70, (0, 0): 0.01}
pA = {1: 0.80, 0: 0.02}
def ortak(s, f, y, a):
    return ((pS if s else 1 - pS) * (pF if f else 1 - pF) * (pY[(s, f)] if y else 1 - pY[(s, f)]) * (pA[f] if a else 1 - pA[f]))
def sorgu(hedef, kanit):
    num = den = 0.0
    for s, f, y, a in itertools.product([0, 1], repeat=4):
        v = dict(S=s, F=f, Y=y, A=a)
        if any(v[k] != x for k, x in kanit.items()): continue
        p = ortak(s, f, y, a); den += p
        if v[hedef] == 1: num += p
    return num / den

# 1) Elle enumeration: P(F=1 | Y=1) adım tablosu
satir = []
for s, f in itertools.product([0, 1], repeat=2):
    p = (pS if s else 1 - pS) * (pF if f else 1 - pF) * pY[(s, f)]
    satir.append([s, f, f"{(pS if s else 1 - pS):.2f}", f"{(pF if f else 1 - pF):.2f}", pY[(s, f)], f"{p:.6f}"])
t = pd.DataFrame(satir, columns=["S", "F", "P(S)", "P(F)", "P(Y=1|S,F)", "çarpım"])
print("1) P(F=1 | Y=1) için enumeration (A toplanarak çıkar)"); print(t.to_string(index=False))
print(f"P(F=1 | Y=1) = {sorgu('F', {'Y': 1}):.4f}")

# 2) Kanıt eklendikçe dolandırıcılık olasılığı (explaining away dahil)
durumlar = [("kanıt yok", {}), ("yurt dışı işlem", {"Y": 1}), ("yurt dışı işlem + müşteri yurt dışında", {"Y": 1, "S": 1}),
            ("yurt dışı işlem + müşteri yurt içinde", {"Y": 1, "S": 0}), ("yurt dışı işlem + itiraz", {"Y": 1, "A": 1}),
            ("yalnızca itiraz", {"A": 1})]
print("\n2) P(dolandırıcılık | kanıt)")
print(pd.DataFrame([[ad, f"{sorgu('F', k):.4f}"] for ad, k in durumlar], columns=["kanıt", "P(F=1 | kanıt)"]).to_string(index=False))

# 3) Yaklaşık çıkarım: likelihood weighting ile P(F=1 | Y=1, S=0)
r = np.random.default_rng(7); gercek = sorgu("F", {"Y": 1, "S": 0}); satir = []
for n in [100, 1000, 10000, 100000]:
    f = r.random(n) < pF; w = np.array([pY[(0, int(x))] for x in f])      # S=0 ve Y=1 sabit; ağırlık = P(Y=1 | S=0, F)
    satir.append([n, f"{(w * f).sum() / w.sum():.4f}", f"{gercek:.4f}"])
print("\n3) Likelihood weighting ile P(F=1 | Y=1, S=0)")
print(pd.DataFrame(satir, columns=["örnek sayısı", "tahmin", "kesin değer"]).to_string(index=False))

# 4) Dizi etiketleme (BIO): her token'ı ayrı sınıflandırmak vs linear-chain CRF
r = np.random.default_rng(1)
def cumle():
    n = r.integers(8, 15); lab = ["O"] * n; i = 0
    while i < n:
        if r.random() < 0.15:
            L = r.integers(1, 4)
            for j in range(i, min(n, i + L)): lab[j] = "B" if j == i else "I"
            i += L + 1
        else: i += 1
    feats = []
    for j, l in enumerate(lab):
        m = {"B": [2.0, 0.5], "I": [2.0, -0.5], "O": [0.0, 0.0]}[l]          # B ve I yalnızca 2. özellikte farklı
        x = np.array(m) + r.normal(scale=[1.0, 1.0])
        feats.append(x)
    return feats, lab
tr = [cumle() for _ in range(800)]; te = [cumle() for _ in range(300)]
Xtok = np.vstack([np.vstack(f) for f, _ in tr]); ytok = sum([l for _, l in tr], [])
clf = LogisticRegression(max_iter=1000).fit(Xtok, ytok)
def d2f(f): return [{"x0": float(v[0]), "x1": float(v[1]), "x0x1": float(v[0] * v[1])} for v in f]
crf = sklearn_crfsuite.CRF(algorithm="lbfgs", c1=0.0, c2=0.1, max_iterations=200).fit([d2f(f) for f, _ in tr], [l for _, l in tr])
def gecersiz(seq): return sum(1 for a, b in zip(["O"] + seq[:-1], seq) if a == "O" and b == "I")
def degerlendir(tahminler):
    dog = sum(p == g for (_, l), pr in zip(te, tahminler) for p, g in zip(pr, l)); tot = sum(len(l) for _, l in te)
    return dog / tot, sum(gecersiz(pr) for pr in tahminler)
p_tok = [list(clf.predict(np.vstack(f))) for f, _ in te]; p_crf = crf.predict([d2f(f) for f, _ in te])
a1, g1 = degerlendir(p_tok); a2, g2 = degerlendir(p_crf)
print("\n4) BIO etiketleme, 300 test cümlesi")
print(pd.DataFrame([["her token ayrı (lojistik regresyon)", f"{a1:.3f}", g1], ["linear-chain CRF", f"{a2:.3f}", g2]],
                   columns=["yöntem", "token doğruluğu", "geçersiz 'O → I' geçişi"]).to_string(index=False))
tw = crf.transition_features_
print("CRF geçiş ağırlıkları:", {f"{a}->{b}": round(tw.get((a, b), 0.0), 2) for a, b in [("O", "B"), ("B", "I"), ("I", "I"), ("O", "I"), ("O", "O")]})
```

Çıktı:

```
1) P(F=1 | Y=1) için enumeration (A toplanarak çıkar)
 S  F P(S) P(F)  P(Y=1|S,F)   çarpım
 0  0 0.95 0.99        0.01 0.009405
 0  1 0.95 0.01        0.70 0.006650
 1  0 0.05 0.99        0.90 0.044550
 1  1 0.05 0.01        0.95 0.000475
P(F=1 | Y=1) = 0.1167

2) P(dolandırıcılık | kanıt)
                                 kanıt P(F=1 | kanıt)
                             kanıt yok         0.0100
                       yurt dışı işlem         0.1167
yurt dışı işlem + müşteri yurt dışında         0.0105
 yurt dışı işlem + müşteri yurt içinde         0.4142
              yurt dışı işlem + itiraz         0.8408
                       yalnızca itiraz         0.2878

3) Likelihood weighting ile P(F=1 | Y=1, S=0)
 örnek sayısı tahmin kesin değer
          100 0.5882      0.4142
         1000 0.3304      0.4142
        10000 0.4017      0.4142
       100000 0.4120      0.4142

4) BIO etiketleme, 300 test cümlesi
                             yöntem token doğruluğu  geçersiz 'O → I' geçişi
her token ayrı (lojistik regresyon)           0.844                      139
                   linear-chain CRF           0.860                        8
CRF geçiş ağırlıkları: {'O->B': 6.11, 'B->I': 6.39, 'I->I': 5.07, 'O->I': 0.0, 'O->O': 8.06}
```

Sonuçlardan çıkanlar:

- **Enumeration:** kod, adım tablosundaki çarpımları ve $P(F = 1 \mid Y = 1) = 0{,}1167$ sonucunu aynen verir.
- **Kanıtlar:** müşterinin yurt dışında olduğunun bilinmesi olasılığı 0,1167'den 0,0105'e indirir (explaining away), yurt içinde olduğunun bilinmesi 0,4142'ye çıkarır. İtiraz en güçlü kanıttır: yurt dışı işlemle birlikte olasılık 0,8408'dir.
- **Likelihood weighting:** 100 örnekle tahmin 0,5882, 1000 örnekle 0,3304'tür ve kesin değerden (0,4142) çok uzaktır. 100.000 örnekte tahmin 0,4120'ye yaklaşır. Nadir olaylarda (dolandırıcılık %1) yaklaşık çıkarım çok örnek gerektirir.
- **CRF:** token doğruluğu 0,844'ten 0,860'a çıkar, ama asıl fark geçerliliktedir: token token sınıflandırma 139 geçersiz "O → I" geçişi üretirken CRF yalnızca 8 üretir. CRF'nin geçiş ağırlıkları bunu açıklar: O → B 6,11, B → I 6,39, I → I 5,07, O → O 8,06 iken eğitimde hiç görülmeyen O → I geçişi 0'da kalmıştır; diğer geçişlere göre güçlü biçimde cezalandırılır.

**Kısaca:** kesin çıkarım elle hesapla aynıdır, nadir olaylarda yaklaşık çıkarım çok örnek ister, CRF etiketler arası kuralları öğrenerek geçersiz dizileri neredeyse ortadan kaldırır.

## Sık görülen sorunlar ve nasıl çözülür?

**Bir düğümün CPT'si çok büyük.** Düğümün çok fazla ebeveyni vardır; $k$ ikili ebeveyn $2^k$ satır demektir. Ara değişkenler ekleyerek yapıyı böl ya da noisy-OR gibi az parametreli CPT biçimleri kullan.

**Bazı ebeveyn kombinasyonları veride hiç yok.** CPT'nin o satırı tahmin edilemez. Dirichlet önseliyle (Laplace düzeltmesi) yumuşat ya da uzman tahmini kullan.

**Öğrenilen yapıdaki okların yönü anlamsız.** Yapı öğrenme okların yönünü yalnızca denklik sınıfına kadar belirleyebilir. Okları nedensel okuma; yönü uzman bilgisiyle sabitle.

**Çıkarım çok yavaş.** Ağ büyük ve döngülü yapıdadır. Variable elimination ile iyi bir eleme sırası, junction tree ya da örnekleme tabanlı yaklaşık çıkarım kullan; nadir kanıtlarda likelihood weighting yerine Gibbs sampling ya da önem örneklemesi tercih et.

**CRF tahminlerinde geçersiz etiket dizileri var.** Geçiş özellikleri modele eklenmemiştir ya da düzenlileştirme çok güçlüdür. Geçiş özelliklerini kullan ve gerekirse izin verilmeyen geçişlere kısıt koy.

**CRF yeni kelimelerde başarısız.** Özellikler yalnızca kelimenin kendisine dayanıyordur. Sonek, büyük harf, kelime şekli gibi genelleşen özellikler ekle ya da CRF'yi bir embedding modelinin üzerine yerleştir.

**Kısaca:** büyük CPT'leri böl, eksik kombinasyonları önselle yumuşat, okları nedensel okuma, büyük ağlarda yaklaşık çıkarım kullan, CRF'de geçiş ve genelleşen özellikleri ihmal etme.

## Kendini sına

<details><summary>1. 5 ikili değişkenin tam ortak dağılımı kaç sayı gerektirir? A → B → C → D → E zinciri kaç sayı gerektirir?</summary>

Tam ortak dağılım $2^5 - 1 = 31$ sayı gerektirir. Zincirde A için 1, diğer dört düğümün her biri için 2 sayı gerekir: $1 + 4 \times 2 = 9$.
</details>

<details><summary>2. Örnek ağda P(F = 1 | Y = 1) yaklaşık 0,12 iken müşterinin yurt dışında olduğu öğrenilince neden 0,01'e iner?</summary>

S ile F, Y'nin iki ayrı nedenidir (çarpışma yapısı). Y gözlendiğinde iki neden bağımlı hâle gelir: Y'nin güçlü bir açıklaması (S = 1) bulununca diğer açıklamaya (F = 1) gerek kalmaz. Buna explaining away denir.
</details>

<details><summary>3. A ← B → C yapısında B gözlendiğinde A ile C bağımlı mıdır?</summary>

Hayır. Çatal yapısında ortak neden B gözlendiğinde A ile C koşullu bağımsızdır; A'yı öğrenmek C hakkında yeni bilgi vermez.
</details>

<details><summary>4. HMM ile linear-chain CRF arasındaki temel fark nedir?</summary>

HMM üretici bir modeldir ve gözlemlerle etiketlerin ortak dağılımını $P(x, y)$ modeller; her gözlem yalnızca kendi gizli durumuna bağlıdır. CRF ayırt edicidir ve yalnızca $P(y \mid x)$'i modeller; bu yüzden girdinin tamamına bakan, birbirine bağımlı zengin özellikler kullanabilir.
</details>

<details><summary>5. BIO etiketlemesinde her token'ı ayrı sınıflandıran bir model neden "O, I" gibi geçersiz diziler üretir? CRF bunu nasıl önler?</summary>

Ayrı sınıflandırma her token'ın etiketini komşu etiketlerden bağımsız seçer; "O"dan sonra "I" gelemeyeceğini bilmez. CRF'de geçiş özelliklerinin ağırlıkları öğrenilir; eğitimde hiç görülmeyen O → I geçişi diğer geçişlere göre düşük ağırlık alır ve Viterbi en olası diziyi seçerken bu geçişten kaçınır.
</details>

<details><summary>6. Bir hastanede az veri ama güçlü uzman bilgisiyle tanı destek sistemi kurulacak. Bayesian network mi CRF mi uygundur? Neden?</summary>

Bayesian network. Yapı ve olasılıklar uzman bilgisiyle kurulabilir, eksik test sonuçlarıyla çalışabilir, belirtilerden hastalığa ve hastalıktan belirtilere her yönde akıl yürütebilir ve sonuçlar yorumlanabilir. CRF bir dizi etiketleme modelidir ve çok etiketli veri ister.
</details>

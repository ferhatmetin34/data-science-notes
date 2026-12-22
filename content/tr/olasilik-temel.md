## Neden bu konu?

Machine learning'in neredeyse her parçası olasılık dilini konuşur: bir modelin "bu e-posta %92 spam" demesi, bir A/B testinin p-value'su, bir LLM'in bir sonraki kelimeyi seçmesi. Bu konu o dilin alfabesidir: **sample space**, **event**, olasılığın üç kuralı, saymak ve **bağımsızlık**.

> **Gerçek hayatta:** Bir hava durumu uygulaması "yarın %30 yağmur" dediğinde, bir sigorta şirketi primini belirlediğinde, bir oyun tasarımcısı nadir eşyanın düşme şansını ayarladığında hepsi aynı birkaç kuralı kullanır. Kurallar azdır; zorluk, onları doğru uygulamaktadır.

## Sample space ve event

**Rastgele deney**, sonucu önceden kesin bilinmeyen bir süreçtir: bir zar atmak, bir müşterinin reklama tıklayıp tıklamayacağı.

- **Sample space ($\Omega$):** olası bütün sonuçların kümesi. Bir zar için $\Omega = \{1, 2, 3, 4, 5, 6\}$.
- **Event:** sample space'in bir alt kümesi. "Çift gelmesi" = $\{2, 4, 6\}$.

Event'ler küme olduğu için küme işlemleri birer cümleye dönüşür:

| Küme işlemi | Gösterim | Cümle |
|---|---|---|
| Kesişim | $A \cap B$ | "A **ve** B" |
| Birleşim | $A \cup B$ | "A **veya** B (ya da ikisi)" |
| Tümleyen | $A^c$ | "A **değil**" |
| Ayrık (disjoint) | $A \cap B = \emptyset$ | "İkisi birlikte olamaz" |

Sonuçların hepsi eşit olasılıklıysa:

$$P(A) = \frac{A\text{'daki sonuç sayısı}}{\text{toplam sonuç sayısı}}$$

İki zar atıldığında 36 eşit olasılıklı sonuç vardır. Aşağıda iki event seç ve küme işlemlerini gör.

<!-- sim:dicegrid -->

## Olasılığın üç aksiyomu

Bütün olasılık teorisi üç basit kurala dayanır:

1. Her event için $P(A) \ge 0$.
2. $P(\Omega) = 1$: bir şey mutlaka olur.
3. Ayrık event'ler için $P(A \cup B) = P(A) + P(B)$.

Bu üçünden diğer bütün kurallar çıkar:

- **Tümleyen kuralı:** $P(A^c) = 1 - P(A)$. "En az bir" sorularında hayat kurtarır.
- **Toplama kuralı:** $P(A \cup B) = P(A) + P(B) - P(A \cap B)$. Kesişimi iki kez saymamak için bir kez çıkarırız.
- **Union bound:** $P(A \cup B) \le P(A) + P(B)$. Kesin hesap zor olduğunda bir üst sınır verir.

**Elle örnek:** İki zarda A = "toplam 7", B = "ilk zar çift". $P(A) = 6/36$, $P(B) = 18/36$, $P(A \cap B) = 3/36$ ((2,5), (4,3), (6,1)). Toplama kuralı: $P(A \cup B) = 6/36 + 18/36 - 3/36 = 21/36$.

> **Gerçek hayatta:** Bir e-ticaret sitesinde ziyaretçilerin %30'u mobil uygulamadan, %40'ı kampanya linkinden geliyor ve %10'u ikisi birden. "Uygulamadan **ya da** kampanyadan gelenler" %30 + %40 = %70 değil, %30 + %40 − %10 = **%60**'tır. İkisinden gelen %10'u iki kez saymamak gerekir.

### Probability space: üç malzeme

Formal olarak bir olasılık modeli bir üçlüdür, $(\Omega, \mathcal{F}, P)$:
1. **Sample space $\Omega$:** bütün olası sonuçlar.
2. **Event space $\mathcal{F}$:** hakkında soru sormamıza izin verilen event'lerin (Ω'nın alt kümeleri) topluluğu. Sonlu bir Ω için basitçe bütün alt kümelerdir.
3. **Probability law $P$:** her event'e bir sayı veren ve üç aksiyoma uyan kural.

### Aksiyomlardan çıkan diğer sonuçlar

| Kural | Formül | Neden |
|---|---|---|
| Boş küme | $P(\emptyset) = 0$ | Ω ile ∅ ayrıktır ve birleşimleri Ω'dır |
| Sınırlılık | $0 \le P(A) \le 1$ | Tümleyen kuralından |
| Monotonluk | $A \subseteq B \Rightarrow P(A) \le P(B)$ | B = A artı ayrık parça $B \setminus A$ |
| Fark | $P(B \setminus A) = P(B) - P(A \cap B)$ | "B ama A değil" |
| Inclusion-exclusion (3 event) | $P(A \cup B \cup C) = P(A) + P(B) + P(C) - P(A \cap B) - P(A \cap C) - P(B \cap C) + P(A \cap B \cap C)$ | Topla, iki kez sayılanı çıkar, üç kez çıkarılanı geri koy |

**Çözümlü örnek (3 event ile inclusion-exclusion).** Bir ankette kullanıcıların %50'si I uygulamasını, %40'ı Y'yi, %30'u T'yi kullanıyor; %20'si I ve Y'yi, %15'i I ve T'yi, %12'si Y ve T'yi, %8'i üçünü de kullanıyor.
$P(\text{en az biri}) = 0,50 + 0,40 + 0,30 - 0,20 - 0,15 - 0,12 + 0,08 = $ **0,81**. Yani **%19**'u hiçbirini kullanmıyor. Sadece 50 + 40 + 30 = %120 diye toplamak açıkça yanlış: bir olasılık 1'i geçemez.

**Partition.** $A_1, \dots, A_k$ event'leri üst üste binmiyorsa ($A_i \cap A_j = \emptyset$) ve birlikte her şeyi kapsıyorsa ($\bigcup A_i = \Omega$) Ω'nın bir **partition**'ını oluşturur. Örnek: müşterileri "yeni", "geri dönen", "kaybedilmiş" diye ayırmak. O zaman $P(A_1) + \dots + P(A_k) = 1$ ve herhangi bir B event'i partition boyunca parçalara kesilebilir: bu, sonraki konunun **law of total probability**'sidir.

**Olasılık sıfır "imkânsız" demek değildir.** Continuous bir değişkende her tek tam değerin olasılığı 0'dır: bir teslimatın **tam olarak** 3,000000... gün sürme şansı 0'dır, yine de her teslimat tam bir süre sürer. Böyle event'lere **measure zero** denir. Sadece aralıkların ("2,9 ile 3,1 gün arası") olasılığı pozitiftir. Bu yüzden continuous değişkenlerde $P(X < x) = P(X \le x)$.

> **Gerçek hayatta:** Bir veri kalitesi kontrolü şunu raporluyor: satırların %6'sında email, %4'ünde telefon, %2'sinde ikisi de eksik. En az bir iletişim bilgisi eksik olan satırlar: $6 + 4 - 2 = \%8$. Hem SMS **hem** email kampanyası için kullanılabilir satırlar: $100 - 8 = \%92$.

## Saymak: olası sonuçlar ne kadar?

Eşit olasılıklı sonuçlarda olasılık bir sayma problemidir.

- **Çarpma kuralı:** 3 gömlek ve 4 pantolonla $3 \times 4 = 12$ kombin.
- **Permutation (sıra önemli):** 10 kişiden 1., 2., 3. seçmek: $10 \times 9 \times 8 = 720$.
- **Combination (sıra önemsiz):** 10 kişiden 3 kişilik bir ekip: $\binom{10}{3} = \frac{10!}{3!\,7!} = 120$.

> **Gerçek hayatta:** Sayısal lotoda 90 sayıdan 6'sını seçiyorsun ve sıra önemli değil: $\binom{90}{6} = 622.614.630$ farklı kolon var. Tek bir kolonla büyük ikramiyeyi kazanma olasılığı yaklaşık 622 milyonda 1'dir.

### Tümleyen hilesi: doğum günü problemi

"En az iki kişinin aynı gün doğması" olasılığını doğrudan saymak zordur. Tersini, "herkesin farklı gün doğması"nı hesaplamak kolaydır:

$$P(\text{herkes farklı}) = \frac{365}{365} \cdot \frac{364}{365} \cdots \frac{365-n+1}{365}$$

- $n$: odadaki kişi sayısı; 365: yıldaki gün sayısı.
- Her kesir, sıradaki kişinin öncekilerden farklı bir günde doğma olasılığıdır: ilk kişi için 365 günün hepsi boş, ikincisi için 364, ...

23 kişide bu yaklaşık 0,493'tür; yani en az iki kişinin aynı gün doğmuş olma olasılığı **%50,7**.

<!-- fig:birthday -->

## Bağımsızlık

İki event **bağımsızdır** eğer birinin olması öbürünün olasılığını değiştirmiyorsa:

$$P(A \cap B) = P(A) \cdot P(B)$$

- $A \cap B$: "A **ve** B ikisi birden olur"; $P(A)$, $P(B)$: tek tek olasılıkları.

Bir yazı-tura ile bir zar bağımsızdır. Ama "bugün yağmur yağıyor" ile "şemsiye satışları yüksek" bağımsız değildir.

**En sık karıştırılan şey:** **ayrık (disjoint)** event'ler bağımsız **değildir**! A ile B ayrıksa, A olduğunda B'nin kesin olmadığını biliriz; bu, bilginin en güçlü hâlidir. (Simülasyonda "toplam = 7" ve "çift (aynı sayı)" seç: ayrık ve bağımlı.)

> **Gerçek hayatta:** Bir fabrikada iki bağımsız alarm sisteminin her biri %1 ihtimalle arıza kaçırıyor. İkisinin birden kaçırma olasılığı $0{,}01 \times 0{,}01 = 0{,}0001$. Ama iki sistem aynı elektrik hattına bağlıysa bağımsız değildirler: elektrik kesildiğinde ikisi birden susar. Gerçek risk, bağımsızlık varsayımının söylediğinden çok daha yüksektir.

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. Gambler's fallacy (kumarbaz yanılgısı).**
"Rulette 6 kez üst üste kırmızı geldi, şimdi siyah gelme sırası." Bağımsız denemelerde geçmiş geleceği değiştirmez.
- *Fark etme:* "sırası geldi", "artık telafi edecek" gibi cümleler; bağımsız bir sürece hafıza yüklemek.
- *Çözüm:* sürecin gerçekten bağımsız olup olmadığını sor. Bağımsızsa her deneme sıfırdan başlar. Bağımsız değilse (bir makine ısındıkça hata yapıyorsa) bu bağımlılığı modelle.

**2. Bağımsızlığı yanlışlıkla varsaymak.**
Olasılıkları çarpmak ancak bağımsızlıkta doğrudur. Ortak bir sebep (aynı elektrik hattı, aynı ekonomik kriz) event'leri birbirine bağlar.
- *Fark etme:* veride $P(A \cap B)$'yi doğrudan ölç ve $P(A) \cdot P(B)$ ile karşılaştır; ortak sebepleri düşün.
- *Çözüm:* bağımlılığı conditional probability ile modelle; risk hesaplarında "ortak sebep" senaryolarını ayrıca test et.

**3. Sonuçları eşit olasılıklı sanmak.**
"Ya kazanırım ya kaybederim, demek ki %50." İki sonuç olması, ikisinin eşit olasılıklı olduğu anlamına gelmez.
- *Fark etme:* olasılık, sonuçların sayısından çıkarılmış ama sonuçların eşit olasılıklı olduğuna dair bir gerekçe yok.
- *Çözüm:* sample space'i eşit olasılıklı parçalara böl (iki zar için 11 toplam değil, 36 sıralı çift) ya da olasılıkları veriden tahmin et.

**4. Birleşimde çift sayma.**
- *Fark etme:* "veya" olasılığı 1'den büyük ya da mantıksız derecede yüksek çıkıyor.
- *Çözüm:* toplama kuralını kullan: kesişimi çıkar. Çok sayıda event varsa tümleyen üzerinden hesapla: $P(\text{en az biri}) = 1 - P(\text{hiçbiri})$.

## Python

```python
from itertools import product
from math import comb, perm, prod
import numpy as np

# İki zarın sample space'i
omega = list(product(range(1, 7), repeat=2))
A = {w for w in omega if sum(w) == 7}
B = {w for w in omega if w[0] % 2 == 0}
P = lambda E: len(E) / len(omega)
print(P(A), P(B), P(A & B), P(A | B))       # 0.167 0.5 0.083 0.583
print(np.isclose(P(A & B), P(A) * P(B)))    # True: bağımsız

# Sayma
print(perm(10, 3), comb(10, 3), comb(90, 6))  # 720 120 622614630

# Doğum günü: formül ve simülasyon
n = 23
exact = 1 - prod((365 - i) / 365 for i in range(n))
rng = np.random.default_rng(0)
sim = np.mean([len(set(rng.integers(0, 365, n))) < n for _ in range(100_000)])
print(exact, sim)                            # 0.507 ~0.507
```

## Sık yapılan hatalar

- **Ayrık ile bağımsızı karıştırmak.** Ayrık event'ler (ikisinin de olasılığı sıfırdan büyükse) her zaman bağımlıdır.
- **"Veya" olasılıklarını doğrudan toplamak.** Kesişimi çıkarmayı unutma.
- **"En az bir" sorularını doğrudan saymaya çalışmak.** Tümleyen her zaman daha kolaydır.
- **Küçük olasılıkların "imkânsız" olduğunu sanmak.** Milyonlarca denemede (milyonlarca işlem, milyonlarca kullanıcı) nadir olaylar her gün olur.

## Kendini test et

<details><summary><b>1. Bir zarı 4 kez atıyorsun. En az bir kez 6 gelme olasılığı nedir?</b></summary>

Tümleyen: hiç 6 gelmeme olasılığı $(5/6)^4 \approx 0{,}482$. En az bir 6: $1 - 0{,}482 = 0{,}518$.
</details>

<details><summary><b>2. Bir sınıfta öğrencilerin %60'ı matematikten, %50'si fizikten geçti ve %35'i ikisinden de geçti. Rastgele seçilen bir öğrencinin en az birinden geçmiş olma olasılığı nedir? Matematik ve fizikten geçmek bağımsız mı?</b></summary>

$P(M \cup F) = 0{,}60 + 0{,}50 - 0{,}35 = 0{,}75$. Bağımsız olsalardı $P(M \cap F) = 0{,}60 \times 0{,}50 = 0{,}30$ olurdu; gerçekte 0,35. Bağımlılar: matematikten geçenlerin fizikten geçme olasılığı daha yüksek.
</details>

<details><summary><b>3. 5 kişilik bir yönetim kurulu 12 adaydan seçilecek. Kaç farklı kurul olabilir? Kurulda başkan, başkan yardımcısı ve 3 üye diye görevler olsaydı?</b></summary>

Görev yoksa sıra önemsiz: $\binom{12}{5} = 792$. Başkan ve yardımcı ayrı görevse: önce başkan (12), sonra yardımcı (11), sonra kalan 10 kişiden 3 üye ($\binom{10}{3} = 120$): $12 \times 11 \times 120 = 15.840$.
</details>

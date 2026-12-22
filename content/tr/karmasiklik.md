# Time complexity ve Big-O

Bir kod 1.000 satırlık veride 1 saniyede çalışıyorsa, 1 milyon satırda ne kadar sürer? 1.000 saniye mi, yoksa 11 gün mü? Bu sorunun cevabı makinenin hızına değil, **algoritmanın yapısına** bağlıdır. **Time complexity (zaman karmaşıklığı)**, bir algoritmanın veri büyüdükçe ne kadar yavaşladığını anlatır. **Big-O** gösterimi de bunu kısaca yazmanın yoludur.

> **Gerçek hayatta:** Bir sınıfta öğrencinin adını bulmak istiyorsun. Yoklama listesi alfabetik değilse baştan sona bakarsın: 30 kişide 30 adım, 3.000 kişide 3.000 adım (O(n)). Liste alfabetikse ortadan açıp yarıyı elersin: 3.000 kişide bile yaklaşık 12 adım (O(log n)). Herkesin herkesle tokalaşması ise 30 kişide 435, 3.000 kişide yaklaşık 4,5 milyon tokalaşma eder (O(n²)).

## 1. Big-O ne söyler, ne söylemez?

Big-O, **n büyüdükçe** işlem sayısının nasıl büyüdüğünü söyler. İki basit kuralı vardır:

1. **Sabitler atılır:** 3n + 5 işlem yapan bir algoritma O(n)'dir. n milyon olunca 3 ile 5'in önemi kalmaz.
2. **En hızlı büyüyen terim kalır:** n² + 100n işlem O(n²)'dir. n = 1.000.000 iken n² = 10¹², 100n = 10⁸; ikincisi binde birden de küçüktür.

Big-O **gerçek süreyi** söylemez: küçük n'lerde O(n²) bir algoritma, sabiti büyük bir O(n log n) algoritmadan daha hızlı olabilir. Ama veri büyüdükçe sınıf her zaman kazanır.

Hız sıralaması:

$$O(1) < O(\log n) < O(n) < O(n \log n) < O(n^2) < O(n^3) < O(2^n)$$

- $n$: girdinin büyüklüğü (ör. listedeki eleman sayısı); $O(\cdot)$: $n$ büyüdükçe çalışma süresinin hangi hızla arttığı. $O(n^2)$, $n$ iki katına çıkınca sürenin yaklaşık dört katına çıkması demektir.

<!-- sim:bigolab -->

## 2. Elle sayma

**Örnek 1: Tekrar eden eleman var mı?**

```python
def has_duplicate_slow(xs):            # O(n²)
    for i in range(len(xs)):
        for j in range(i + 1, len(xs)):
            if xs[i] == xs[j]:
                return True
    return False

def has_duplicate_fast(xs):            # O(n)
    seen = set()
    for x in xs:
        if x in seen:                  # set'te arama ortalama O(1)
            return True
        seen.add(x)
    return False
```

İlk fonksiyon her çifti karşılaştırır: n(n − 1) / 2 çift. n = 100.000 için 100.000 × 99.999 / 2 ≈ **5 milyar** karşılaştırma; saniyede 10⁸ işlemle yaklaşık **50 saniye**. İkincisi her elemana bir kez bakar: 100.000 işlem, yaklaşık **1 milisaniye**. Aynı soru, 50.000 kat fark.

**Örnek 2: Binary search.** 1.000.000 elemanlı sıralı bir listede her adım aramayı ikiye böler: 1.000.000 → 500.000 → 250.000 → … → 1. Kaç adım? log₂(1.000.000) ≈ **20 adım**. Liste 1 milyardan büyük olsa bile 30 adım yeter.

**Örnek 3: İç içe döngü ama O(n²) değil.**

```python
for i in range(n):         # n kez
    for j in range(5):     # 5 kez, n'den bağımsız
        ...
```

İç döngü sabit 5 kez döner: toplam 5n işlem, yani **O(n)**. İç içe döngü görmek her zaman O(n²) demek değildir; iç döngünün n'ye bağlı olup olmadığına bakılır.

## 3. Sıralama algoritmaları

| algoritma | en iyi | ortalama | en kötü | ek bellek |
|---|---|---|---|---|
| quick sort | n log n | n log n | n² | log n |
| merge sort | n log n | n log n | n log n | n |
| bubble sort | n | n² | n² | 1 |
| insertion sort | n | n² | n² | 1 |
| selection sort | n² | n² | n² | 1 |

Python'un `sorted()` fonksiyonu Timsort kullanır (merge sort ve insertion sort karışımı): en kötü durumda O(n log n), neredeyse sıralı veride O(n)'e yakın.

**Elle örnek:** 1 milyon sayıyı sıralamak. Bubble sort: n² = 10¹² işlem, yaklaşık 3 saat. Merge sort: n log₂ n ≈ 10⁶ × 20 = 2 × 10⁷ işlem, yaklaşık 0,2 saniye.

## 4. Space complexity (bellek karmaşıklığı)

Aynı fikir bellek için de geçerlidir. Yukarıdaki `has_duplicate_fast` hızlıdır ama bir `set` tuttuğu için **O(n) ek bellek** kullanır; yavaş versiyon O(1) ek bellekle çalışır. Çoğu zaman hız ile bellek arasında bir takas vardır. Büyük veride bellek de sınırdır: 1 milyar satırı belleğe alan bir çözüm, ne kadar hızlı olursa olsun tek makinede çalışmaz (bkz. [Spark](#spark)).

## 5. ML algoritmalarında karmaşıklık

n: satır sayısı, d: feature sayısı, k: küme ya da komşu sayısı, i: iterasyon, L: dizi uzunluğu.

| algoritma | eğitim | tahmin (bir örnek) | not |
|---|---|---|---|
| lineer regresyon (normal denklem) | O(nd² + d³) | O(d) | d büyükse gradient descent tercih edilir |
| lojistik regresyon (gradient descent) | O(i · nd) | O(d) | |
| KNN | O(1) (sadece saklar) | **O(nd)** | tahmin pahalı; ANN indeksleri ([RAG](#rag)) |
| karar ağacı | O(d · n log n) | O(derinlik) | |
| random forest | O(ağaç · d · n log n) | O(ağaç · derinlik) | ağaçlar paralel eğitilir |
| k-means | O(i · nkd) | O(kd) | |
| SVM (kernel) | O(n²) – O(n³) | O(destek vektörü · d) | büyük n'de zorlanır |
| transformer attention | O(L² · d) | | uzun metinde L² patlar |

**Elle örnek (KNN):** 1.000.000 müşteri, 50 feature. Bir tahmin için her müşteriye uzaklık hesaplanır: 10⁶ × 50 = 5 × 10⁷ işlem, yaklaşık 0,5 saniye. 10.000 yeni müşteri için 5.000 saniye, yaklaşık **1,4 saat**. Bu yüzden büyük veride KNN yerine yaklaşık komşu indeksleri (HNSW, IVF) kullanılır; tahmin başına birkaç milisaniyeye iner.

**Elle örnek (attention):** 1.000 token'lık bir metinde attention 1.000² = 1 milyon token çifti hesaplar. 100.000 token'da 10¹⁰ çift: 10.000 kat fazla. Uzun bağlam modellerinin pahalı olmasının sebebi budur (bkz. [Transformer](#transformer)).

## 6. Pandas ve SQL'de pratik karşılıkları

| yavaş | hızlı | neden |
|---|---|---|
| `for` ile satır satır `df.iterrows()` | vektörel işlem `df["a"] * df["b"]` | aynı O(n), ama Python döngüsü yerine C döngüsü (yüzlerce kat sabit fark) |
| listede `x in liste` | `x in set` | O(n) yerine O(1) |
| her satır için ayrı filtre (`df[df.id == i]` bir döngüde) | `merge` / `groupby` bir kere | O(n²) yerine O(n log n) ya da O(n) |
| indekssiz SQL `WHERE` | indeksli sütun | tam tarama O(n) yerine B-tree O(log n) ([SQL](#sql)) |

## 7. Sık yapılan hatalar

- **Küçük veride test edip büyük veride şaşırmak.** 1.000 satırda 0,1 saniye süren O(n²) kod 1 milyon satırda 1 gün sürer.
- **Sabitleri tamamen unutmak.** Big-O sabitleri atar, ama Python döngüsü ile vektörel NumPy arasındaki 100 katlık sabit fark pratikte çok önemlidir.
- **Her iç içe döngüyü O(n²) sanmak.** İç döngünün sayısının n'ye bağlı olup olmadığına bak.
- **Belleği unutmak.** Hızlı ama O(n²) bellek kullanan bir çözüm (ör. bütün çiftlerin uzaklık matrisi) 100.000 satırda 80 GB ister.
- **Ortalama ile en kötü durumu karıştırmak.** Quick sort ortalamada hızlıdır ama kötü pivot seçimiyle O(n²)'ye düşebilir.

## Kendini test et

<details><summary>1. 3n² + 200n + 50 işlem yapan bir algoritmanın Big-O'su nedir?</summary>

O(n²). Sabitler (3, 200, 50) atılır ve en hızlı büyüyen terim (n²) kalır.
</details>

<details><summary>2. 50.000 kişinin her çifti arasındaki benzerliği hesaplamak kaç işlem eder? Saniyede 10⁸ işlemle ne kadar sürer?</summary>

Çift sayısı 50.000 × 49.999 / 2 ≈ 1,25 milyar. Her çift tek işlem sayılırsa yaklaşık 12,5 saniye. Ama her çift için 100 feature karşılaştırılıyorsa 100 katı, yaklaşık 21 dakika. Kişi sayısı 10 katına çıkarsa süre 100 katına çıkar.
</details>

<details><summary>3. Sıralı 1 milyarlık bir listede binary search en fazla kaç adım sürer?</summary>

log₂(10⁹) ≈ 29,9, yani en fazla 30 adım.
</details>

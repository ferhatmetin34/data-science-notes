## Bu konu neden var?

Bir anomaly detection yöntemini seçmek, onun ne kadar iyi çalıştığını ölçmeyi gerektirir. Bu ölçüm sıradan bir classification probleminden daha zordur. Anomaliler çok nadirdir, çoğu zaman etiket yoktur ya da etiketler eksiktir, dedektörler bir sınıf değil bir **skor** üretir ve sonuç çoğu zaman bir eşik üzerinden değil, sınırlı bir inceleme bütçesi üzerinden kullanılır. **Anomaly detection değerlendirmesi**, bir dedektörün skor sıralamasının ne kadar işe yarar olduğunu doğru metriklerle, doğru veri bölmesiyle ve gerekirse etiket olmadan ölçme işidir. Yanlış seçilmiş bir metrik, işe yaramaz bir dedektörü iyi gösterebilir; bu sayfadaki iki örnek bunun tam olarak nasıl olduğunu gösterir.

**Kısaca:** anomaly detection değerlendirmesi nadir sınıf, eksik etiket ve skor çıktısı yüzünden zordur; metrik seçimi sonucu değiştirir.

## Sıralama metrikleri: precision@k, recall@k, ROC AUC ve AP

Dedektör her gözleme bir skor verir ve gözlemler skora göre sıralanır. Analistin günde inceleyebileceği gözlem sayısı k ise, önemli olan ilk k gözlemin ne kadarının gerçek anomali olduğudur. **precision@k**, skoru en yüksek k gözlem içindeki gerçek anomalilerin oranıdır. **recall@k**, bütün gerçek anomalilerin ne kadarının bu ilk k gözlemde yakalandığıdır. **ROC AUC**, rastgele seçilen bir anomalinin rastgele seçilen bir normal gözlemden daha yüksek skor alma olasılığıdır. **Average Precision (AP)** ise her gerçek anomalinin bulunduğu sırada hesaplanan precision değerlerinin ortalamasıdır ve PR eğrisinin altındaki alanın bir tahminidir:

$$\text{precision@}k = \frac{TP(k)}{k}, \qquad \text{recall@}k = \frac{TP(k)}{P}, \qquad \text{AP} = \frac{1}{P}\sum_{i:\,y_{(i)} = 1} \text{precision@}i$$

**Terimler:**
- $TP(k)$: skora göre ilk $k$ gözlemdeki gerçek anomali (true positive) sayısı.
- $P$: verideki toplam gerçek anomali sayısı.
- $y_{(i)}$: sıralamada $i$. sıradaki gözlemin etiketi; toplam yalnızca gerçek anomalilerin bulunduğu sıralar üzerinden alınır.

### Çözümlü örnek: adım tablosu

On gözlem skora göre sıralanmış olsun ve gerçek anomaliler 2. ve 5. sırada bulunsun. Tablo her sırada ilk k gözlemi inceleseydik ne olacağını gösteriyor:

| k | Anomali mi? | TP(k) | precision@k | recall@k |
|---|---|---|---|---|
| 1 | hayır | 0 | 0,000 | 0,0 |
| 2 | **evet** | 1 | **0,500** | 0,5 |
| 3 | hayır | 1 | 0,333 | 0,5 |
| 4 | hayır | 1 | 0,250 | 0,5 |
| 5 | **evet** | 2 | **0,400** | 1,0 |
| 6–10 | hayır | 2 | 0,333 → 0,200 | 1,0 |

**AP**, yalnızca kalın satırlardaki precision değerlerinin ortalamasıdır: $(0{,}500 + 0{,}400)/2 = 0{,}45$. **ROC AUC** için her anomaliyi her normal gözlemle karşılaştırırız. 2 anomali ve 8 normal gözlem olduğu için 16 çift vardır. 2. sıradaki anomali, kendisinden aşağıdaki 7 normal gözlemi (3, 4, 6, 7, 8, 9, 10) geçer. 5. sıradaki anomali ise 5 normal gözlemi (6–10) geçer. Toplam $12/16 = 0{,}75$ eder. Rastgele bir sıralamada ROC AUC 0,5, AP ise anomali oranına, yani $2/10 = 0{,}2$'ye eşittir.

### ROC AUC neden nadir sınıfta yanıltır?

ROC eğrisi recall'u false positive rate'e (FPR) karşı çizer. FPR, yanlış alarm sayısının **bütün normal gözlemlerin sayısına** oranıdır. Normaller çok kalabalıksa, binlerce yanlış alarm bile küçük bir FPR olarak görünür. Precision ise yanlış alarm sayısını **alarm sayısına** böler ve doğrudan "alarmların ne kadarı gerçek?" sorusunu cevaplar. ROC AUC anomali oranından bağımsızdır; bu, farklı veriler arasında karşılaştırma için bir avantaj, ama uygulamadaki işe yararlığı ölçmek için bir dezavantajdır. Davis ve Goadrich (2006) ile Saito ve Rehmsmeier (2015), dengesiz verilerde PR eğrisinin daha bilgilendirici olduğunu gösterir. Aşağıdaki deneyde aynı skor dağılımlarıyla anomali oranı %20'den %0,2'ye inerken ROC AUC 0,92 civarında kalır, AP ise 0,78'den 0,11'e düşer. Ayrıntı [ROC ve PR eğrileri](#roc-pr) sayfasındadır.

**Kısaca:** inceleme bütçesi varsa precision@k ve recall@k'ye, genel sıralama kalitesi için AP'ye bak; ROC AUC anomali oranından bağımsızdır ve nadir sınıfta dedektörü olduğundan iyi gösterir.

## Zaman serisinde olay bazlı değerlendirme

Zaman serisinde anomaliler çoğu zaman tek noktalar değil, **aralıklardır**: bir arıza 100 dakika sürebilir. Nokta bazında precision ve recall, aralığın her dakikasını ayrı bir örnek sayar. Bir aralığın ilk dakikasında alarm veren dedektör ile son dakikasında alarm veren dedektör aynı puanı alır; aralığın tamamına alarm veren ise çok daha yüksek puan alır. Uygulamada ise önemli olan aralığın erken fark edilmesidir.

Bu yüzden literatürde **point-adjust** adlı bir protokol yaygınlaşmıştır (Xu ve arkadaşları, 2018): bir aralıkta tek bir noktada bile alarm varsa, aralığın bütün noktaları bulunmuş sayılır. Kim ve arkadaşları (2022), bu protokolün sonuçları büyük ölçüde şişirdiğini gösterir. Rastgele skorlar bile point-adjust ile birçok yayımlanmış yöntemden yüksek F1 alır, çünkü uzun bir aralıkta rastgele bir alarmın düşme olasılığı yüksektir. Aşağıdaki deneyde %1 alarm veren rastgele bir skor nokta bazında 0,017 F1 alırken point-adjust ile 0,736 alır.

Daha sağlıklı seçenekler şunlardır. **Range-based precision ve recall** (Tatbul ve arkadaşları, 2018) her aralığın ne kadarının ve ne kadar erken yakalandığını ağırlıklandırır. **Olay bazlı recall**, her aralığı tek bir olay sayar; **detection delay** ise aralığın başlangıcından ilk alarma kadar geçen süredir. Bunların yanında birim zamandaki yanlış alarm sayısı da raporlanmalıdır.

**Kısaca:** zaman serisinde anomaliler aralıklardır; point-adjust rastgele skorları bile iyi gösterir, bunun yerine range-based metrikler, olay bazlı recall ve detection delay kullanılmalıdır.

## Etiket olmadan değerlendirme

Çoğu uygulamada etiket yoktur. Yine de birkaç yol vardır. **Sentetik anomali ekleme**, gerçek veriye bilinen türde anomaliler ekleyip dedektörün onları bulup bulmadığına bakar. Bu yol yalnızca eklenen türü ölçer: uç değerler eklemek, uç değerleri iyi bulan yöntemleri kayırır. **Kararlılık**, aynı dedektörün farklı rastgele tohumlar, alt örnekler ve parametrelerle aynı gözlemleri işaretleyip işaretlemediğine bakar; kararsız bir sıralama güvenilir değildir. **Excess-Mass ve Mass-Volume eğrileri** (Goix, 2016), skorun normal veriyi ne kadar küçük bir hacimde toplayabildiğini etiketsiz ölçer. **Uzman incelemesi** ise en güvenilir yoldur: en yüksek skorlu gözlemlerden ve rastgele bir örnekten oluşan küçük bir küme uzmana gösterilir. Rastgele örnek, dedektörün hiç işaretlemediği anomalilerin oranını tahmin etmeyi sağlar.

**Kısaca:** etiket yoksa sentetik anomaliler, kararlılık, Excess-Mass/Mass-Volume eğrileri ve rastgele örnek içeren uzman incelemesi kullanılır; hiçbiri tek başına yeterli değildir.

## Benchmark'lar ve deney tasarımı

Yöntemleri karşılaştırmak için ODDS ve ADBench gibi etiketli benchmark koleksiyonları kullanılır. ADBench (Han ve arkadaşları, 2022), 57 veri setinde 30 yöntemi karşılaştırır ve hiçbir unsupervised yöntemin bütün verilerde istatistiksel olarak üstün olmadığını gösterir. Aynı çalışma, birkaç etiketli örneğin bile semi-supervised yöntemlerin performansını belirgin biçimde artırdığını bulur. Sonuç verinin türüne bağlıdır: yerel anomalilerde LOF, küresel anomalilerde kNN ya da Isolation Forest, bağımlılık bozan anomalilerde PCA gibi yöntemler öne çıkar.

Deney tasarımında üç hata sık görülür. Birincisi **veri sızıntısıdır**: novelty detection için eğitilen bir modelin eğitim verisine test anomalileri karışırsa model onları "normal" diye öğrenir. Tersine, eşik ya da hiperparametre test etiketleriyle seçilirse sonuç iyimser çıkar. İkincisi **tek bir çalıştırmadır**: Isolation Forest gibi rastgele yöntemler birkaç tohumla çalıştırılıp ortalama ve yayılım raporlanmalıdır. Üçüncüsü **etiket gürültüsüdür**: etiketler yalnızca incelenen vakalardan geliyorsa, dedektörün yeni bulduğu gerçek anomaliler yanlış alarm gibi görünür.

**Kısaca:** benchmark'larda hiçbir yöntem her zaman kazanmaz; veri sızıntısından kaçın, birkaç tohumla çalıştır ve etiketlerin nereden geldiğini sorgula.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Ana metrik | Benchmark makalelerinin çoğu ROC AUC raporlar; Saito ve Rehmsmeier ile ADBench, nadir sınıfta AP'yi önerir | İkisini birlikte raporla; uygulama için AP ve precision@k'ye bak |
| AP hesaplama | scikit-learn AP'yi basamak toplamıyla hesaplar; bazı kaynaklar PR eğrisinin altını doğrusal interpolasyonla bulur, bu da sonucu iyimser yapar | Aynı hesaplama yöntemiyle karşılaştır |
| Zaman serisi F1'i | Birçok çalışma point-adjust kullanır; Kim ve arkadaşları bu protokolün rastgele skorları bile iyi gösterdiğini kanıtlar | Point-adjust'sız metrikleri, range-based metrikleri ve detection delay'i raporla |
| Eğitim ve test | Bazı benchmark'lar dedektörü bütün veride eğitip aynı veride skorlar; bazıları temiz bir eğitim kümesi kullanır | Hangi ayarın kullanıldığını açıkça yaz; novelty ve outlier detection sonuçlarını karıştırma |
| Etiketsiz ölçüm | Excess-Mass ve Mass-Volume eğrileri düşük boyutta önerilir; yüksek boyutta güvenilirlikleri tartışmalıdır | Yüksek boyutta özellik alt kümelerinde hesapla ya da uzman incelemesine dayan |

**Kısaca:** ana metrik, AP'nin hesaplanma biçimi, zaman serisi F1'i ve eğitim–test ayarı kaynaktan kaynağa değişir; sonuçları karşılaştırırken bunları eşitle.

## Simülasyon: anomali oranı, ROC ve PR

Simülasyonda dedektörün kalitesi skor ayrımıyla (μ) ayarlanıyor ve anomali oranı ayrıca değiştiriliyor. Soldaki grafik ROC eğrisini, sağdaki PR eğrisini gösteriyor.

<!-- sim -->

Denemeye değer birkaç şey:

- **μ = 2, anomali oranı %20'den %1'e:** ROC AUC 0,90–0,94 arasında kalır, AP ise 0,73–0,78'den 0,21–0,29'a iner.
- **Anomali oranı %5, k = 100:** anomali sayısı da 100 olduğu için precision@k ile recall@k eşittir (0,46–0,53).
- **Anomali oranı %0,2:** 2000 gözlemde yalnızca 4 anomali vardır. ROC AUC 0,93–0,96 görünür ama AP 0,02–0,04'tür ve ilk 5 alarmın hiçbiri gerçek değildir.
- **μ = 0:** dedektör rastgeledir. ROC AUC 0,45–0,52, AP ise anomali oranı civarında (0,05) kalır.

**Kısaca:** anomali oranı düştükçe ROC AUC aynı kalır, AP ve precision@k ise düşer; dedektörün işe yararlığını alarmların ne kadarının gerçek olduğu belirler.

## Python ile

Üç deney yaptık: elle çözülen sıralama örneğinin doğrulanması; aynı skor dağılımlarında anomali oranının ROC AUC, AP ve precision@m'ye etkisi; zaman serisinde point-adjust protokolünün rastgele bir skoru nasıl iyi gösterdiği.

```python
import numpy as np, pandas as pd
from sklearn.metrics import roc_auc_score, average_precision_score, f1_score

# 1) Elle örnek: skora göre sıralanmış 10 gözlem, 2 gerçek anomali (sıra 2 ve 5)
y = np.array([0, 1, 0, 0, 1, 0, 0, 0, 0, 0]); skor = np.arange(10, 0, -1)
k = np.arange(1, 11); tp = np.cumsum(y)
print("1) Sıralama tablosu")
print(pd.DataFrame({"sıra k": k, "anomali mi": y, "TP@k": tp, "precision@k": (tp / k).round(3), "recall@k": (tp / y.sum()).round(2)}).to_string(index=False))
print(f"ROC AUC = {roc_auc_score(y, skor):.3f}, Average Precision = {average_precision_score(y, skor):.3f}, rastgele AP = {y.mean():.2f}")

# 2) Aynı dedektör, farklı anomali oranları (prevalence): normal N(0,1), anomali N(2,1) skor
r = np.random.default_rng(0); satir = []
for pi in [0.2, 0.05, 0.01, 0.002]:
    n = 50000; m = int(n * pi)
    s = np.r_[r.normal(0, 1, n - m), r.normal(2, 1, m)]; yy = np.r_[np.zeros(n - m), np.ones(m)]
    top = np.argsort(-s)[:m]
    satir.append([pi, m, f"{roc_auc_score(yy, s):.3f}", f"{average_precision_score(yy, s):.3f}", f"{yy[top].mean():.3f}"])
print("\n2) Aynı skor dağılımları, farklı anomali oranı")
print(pd.DataFrame(satir, columns=["anomali oranı", "anomali sayısı", "ROC AUC", "AP (PR AUC)", "precision@m (m = anomali sayısı)"]).to_string(index=False))

# 3) Zaman serisinde point-adjust: rastgele skorlar bile yüksek F1 alır
r = np.random.default_rng(1); T = 20000; lab = np.zeros(T, int)
for st in r.choice(T - 200, 20, replace=False): lab[st:st + 100] = 1     # her biri 100 adımlık 20 anomali aralığı
def point_adjust(pred, lab):
    p = pred.copy(); t = 0
    while t < len(lab):
        if lab[t]:
            e = t
            while e < len(lab) and lab[e]: e += 1
            if p[t:e].any(): p[t:e] = 1                                    # aralıkta tek bir isabet varsa bütün aralık "bulundu"
            t = e
        else: t += 1
    return p
satir = []
for ad, sk in [("rastgele skor", r.random(T)), ("gerçekten bilgili skor", lab * 0.6 + r.random(T))]:
    for q in [0.99, 0.999]:
        pred = (sk > np.quantile(sk, q)).astype(int)
        satir.append([ad, f"%{(1 - q) * 100:.1f}", f"{f1_score(lab, pred):.3f}", f"{f1_score(lab, point_adjust(pred, lab)):.3f}"])
print(f"\n3) Point-adjust etkisi ({lab.mean():.1%} anomali, 20 aralık)")
print(pd.DataFrame(satir, columns=["skor", "alarm oranı", "F1 (nokta bazında)", "F1 (point-adjust)"]).to_string(index=False))
```

Çıktı:

```
1) Sıralama tablosu
 sıra k  anomali mi  TP@k  precision@k  recall@k
      1           0     0        0.000       0.0
      2           1     1        0.500       0.5
      3           0     1        0.333       0.5
      4           0     1        0.250       0.5
      5           1     2        0.400       1.0
      6           0     2        0.333       1.0
      7           0     2        0.286       1.0
      8           0     2        0.250       1.0
      9           0     2        0.222       1.0
     10           0     2        0.200       1.0
ROC AUC = 0.750, Average Precision = 0.450, rastgele AP = 0.20

2) Aynı skor dağılımları, farklı anomali oranı
 anomali oranı  anomali sayısı ROC AUC AP (PR AUC) precision@m (m = anomali sayısı)
         0.200           10000   0.920       0.784                            0.703
         0.050            2500   0.924       0.547                            0.522
         0.010             500   0.915       0.278                            0.330
         0.002             100   0.924       0.106                            0.130

3) Point-adjust etkisi (9.7% anomali, 20 aralık)
                  skor alarm oranı F1 (nokta bazında) F1 (point-adjust)
         rastgele skor        %1.0              0.017             0.736
         rastgele skor        %0.1              0.001             0.186
gerçekten bilgili skor        %1.0              0.188             1.000
gerçekten bilgili skor        %0.1              0.020             0.885
```

Sonuçlardan çıkanlar:

- **Elle örnek:** kütüphane ROC AUC'yi 0,750, AP'yi 0,450 olarak hesaplar; ikisi de adım tablosundaki hesapla aynıdır.
- **Anomali oranı:** dört oranda da ROC AUC 0,915–0,924 arasındadır. AP ise %20'de 0,784, %5'te 0,547, %1'de 0,278, %0,2'de 0,106'dır. Anomali sayısı kadar alarm incelendiğinde gerçek oranı (precision@m) 0,703'ten 0,130'a düşer. Dedektör değişmemiştir; değişen, aynı dedektörün alarmlarının ne kadarının işe yaradığıdır.
- **Point-adjust:** %1 alarm veren rastgele bir skorun nokta bazında F1'i 0,017, point-adjust ile 0,736'dır. Gerçekten bilgili bir skor point-adjust ile 1,000 alır. Yani protokol, rastgele skor ile iyi skor arasındaki farkı büyük ölçüde siler.

**Kısaca:** elle hesap ile kütüphane aynı sonucu verir; ROC AUC anomali oranından etkilenmez ama AP ve precision etkilenir; point-adjust rastgele skorları iyi gösterir.

## Sık görülen sorunlar ve nasıl çözülür?

**ROC AUC 0,95 ama analistler alarmların çoğunun boş olduğundan şikâyetçi.** Anomali oranı çok düşüktür ve ROC AUC bunu yansıtmaz. AP, precision@k ve inceleme bütçesindeki gerçek alarm sayısını raporla.

**Zaman serisi modeli makalede çok iyi, uygulamada vasat.** Sonuçlar point-adjust ile hesaplanmış olabilir. Point-adjust'sız F1'i, range-based metrikleri ve detection delay'i yeniden hesapla; rastgele bir skoru da aynı protokolle değerlendirip taban çizgisi olarak kullan.

**Hiç etiket yok, hangi dedektörü seçeceğini bilmiyorsun.** Birkaç dedektörün en yüksek skorlu gözlemlerini ve rastgele bir örneği uzmana incelet; dedektörlerin sıralamalarının kararlılığına ve birbirleriyle uyumuna bak.

**Sentetik anomalilerde mükemmel, gerçek veride kötü.** Eklenen anomaliler gerçek anomalilere benzemiyordur. Sentetik anomalileri alan bilgisiyle üret ve gerçek etiketli küçük bir örnekle doğrula.

**Sonuçlar her çalıştırmada değişiyor.** Yöntem rastgeledir ya da veri küçüktür. Birkaç tohumla çalıştır, ortalama ve standart sapma raporla; Isolation Forest'te ağaç sayısını artır.

**Eşik test verisinde seçildi.** Sonuç iyimserdir. Eşiği ve hiperparametreleri ayrı bir doğrulama kümesinde seç, test kümesini yalnızca son ölçüm için kullan.

**Kısaca:** nadir sınıfta AP ve precision@k kullan, point-adjust'tan kaçın, etiket yoksa uzman incelemesine rastgele örnek ekle, birkaç tohumla çalıştır ve eşiği testte seçme.

## Kendini sına

<details><summary>1. 1000 gözlemde 10 gerçek anomali var. Rastgele bir dedektörün beklenen ROC AUC'si ve AP'si nedir?</summary>

ROC AUC 0,5, AP ise anomali oranına, yani $10/1000 = 0{,}01$'e eşittir.
</details>

<details><summary>2. Sıralamada gerçek anomaliler 1., 3. ve 4. sıradaysa AP kaçtır?</summary>

Bu sıralardaki precision değerleri $1/1$, $2/3$ ve $3/4$'tür. AP $= (1 + 0{,}667 + 0{,}75)/3 \approx 0{,}806$.
</details>

<details><summary>3. Bir dedektörün ROC AUC'si iki farklı veri setinde aynı (0,9), ama birinde anomali oranı %10, diğerinde %0,1. Hangisinde alarmların daha büyük kısmı gerçek olur? Neden?</summary>

Anomali oranı %10 olan veride. ROC AUC anomali oranından bağımsızdır; ama precision, yanlış alarmları alarm sayısına böler. Normal gözlemler çok kalabalık olduğunda aynı false positive rate çok daha fazla yanlış alarm demektir.
</details>

<details><summary>4. Point-adjust protokolü neden rastgele skorları iyi gösterir?</summary>

Bir aralıkta tek bir isabet bütün aralığı bulunmuş saydırır. Uzun bir aralıkta rastgele bir alarmın düşme olasılığı yüksektir; %1 alarm oranında 100 adımlık bir aralıkta en az bir alarm olasılığı $1 - 0{,}99^{100} \approx 0{,}63$'tür.
</details>

<details><summary>5. Etiket olmadan bir dedektörü değerlendirirken uzman incelemesine neden rastgele bir örnek de eklenir?</summary>

Yalnızca en yüksek skorlu gözlemler incelenirse precision ölçülür ama dedektörün hiç işaretlemediği anomaliler görülmez. Rastgele örnek, skoru düşük gözlemler arasındaki anomali oranını, yani kaçırılanları tahmin etmeyi sağlar.
</details>

<details><summary>6. Bir novelty detection modelinin eğitim verisine test anomalileri karışırsa ne olur?</summary>

Model o anomalileri normal verinin parçası olarak öğrenir ve onlara düşük skor verir; test sonucu kötüleşir ve yöntemin gerçek başarısı ölçülemez. Eğitim kümesini temiz tutmak ya da contamination'ı açıkça modellemek gerekir.
</details>

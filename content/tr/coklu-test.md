## Bu konu neden var?

Tek bir hipotez testinde $\alpha = 0{,}05$ şu demektir: hiçbir etki yokken "anlamlı" deme ihtimalin %5 ([Hipotez testi mantığı](#hipotez-mantigi)). Ama nadiren tek bir test yaparız. Bir A/B testinde 20 metriğe, bir anket analizinde 15 alt gruba, bir genetik çalışmada 20.000 gene bakarız. Her testin kendi %5'lik şansı vardır ve bu şanslar **birikir**.

Hiçbir gerçek etki yokken, $m$ bağımsız testin **en az birinin** tesadüfen anlamlı çıkma olasılığı:

$$P(\text{en az bir sahte bulgu}) = 1 - 0{,}95^m$$

| Test sayısı $m$ | 1 | 5 | 10 | 20 | 100 |
|---|---|---|---|---|---|
| En az bir sahte bulgu | %5 | %22,6 | %40,1 | **%64,2** | %99,4 |
| Beklenen sahte bulgu sayısı ($m \cdot 0{,}05$) | 0,05 | 0,25 | 0,5 | 1 | 5 |

20 metriğe bakan bir ekip, hiçbir şey değişmemiş olsa bile üçte iki ihtimalle "bir şey bulur". Bu sayfa bu birikimi kontrol etmenin iki yolunu (FWER ve FDR) ve kontrolü fark ettirmeden bozan alışkanlıkları (**p-hacking**) anlatıyor. [ANOVA](#anova) sayfasında bu yöntemlere kısaca değinmiştik; burada derinleşiyoruz.

> **Gerçek hayatta:** 2009'da bir araştırma ekibi, ölü bir somon balığını MR cihazına koyup ona insan fotoğrafları gösterdi ve beyninin binlerce noktasında "aktivite" aradı. Çoklu test düzeltmesi yapmadan, ölü balığın beyninde anlamlı "tepki" veren bölgeler buldular. Çalışma, düzeltmesiz analizlerin nasıl saçma sonuçlar üretebildiğini göstermek için yapılmıştı ve beyin görüntüleme alanında düzeltmeyi standart hâle getirmeye yardım etti.

## İki farklı hedef: FWER ve FDR

$m$ test yaptık ve $R$ tanesinde $H_0$'ı reddettik ("keşif"). Bunlardan $V$ tanesi sahte (aslında etki yok), $S$ tanesi gerçek.

| | $H_0$ reddedilmedi | $H_0$ reddedildi (keşif) |
|---|---|---|
| **$H_0$ doğru (etki yok)** | doğru | $V$: sahte keşif (Type I) |
| **$H_0$ yanlış (etki var)** | kaçırılan (Type II) | $S$: gerçek keşif |

- **FWER (family-wise error rate):** $P(V \ge 1)$, yani **en az bir** sahte keşif yapma olasılığı. "Hiç hata yapma." Tek bir yanlış iddianın pahalı olduğu yerler için: bir ilacın onayı, yayın kararını belirleyen birkaç ana metrik.
- **FDR (false discovery rate):** $E[V / R]$, yani keşiflerin **ortalama sahte payı**. "Bulduklarımın en fazla %5'i sahte olsun." Çok sayıda testin tarandığı ve birkaç yanlış ipucunun kabul edilebildiği keşif çalışmaları için: binlerce gen, yüzlerce özellik, bir dashboard'daki onlarca metrik.

FWER kontrolü daha katıdır, bu yüzden daha az şey bulur. FDR kontrolü bazı hatalara izin verip çok daha fazla gerçek etkiyi yakalar.

## Çözümlü örnek: 10 test, üç yöntem

Bir e-ticaret sitesi 10 farklı sayfa değişikliğini aynı anda test etti. Küçükten büyüğe sıralı p-value'lar:

| Sıra $k$ | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| $p_{(k)}$ | 0,002 | 0,004 | 0,006 | 0,021 | 0,024 | 0,041 | 0,09 | 0,20 | 0,45 | 0,80 |

**Düzeltme yok:** $p < 0{,}05$ olan **6** test "anlamlı". Ama beklenen sahte sayısı (hepsi boş olsaydı) 0,5.

**Bonferroni:** her p'yi $\alpha / m = 0{,}05 / 10 = 0{,}005$ ile karşılaştır. Sadece 0,002 ve 0,004 geçiyor: **2** keşif. FWER ≤ %5 garanti; mantığı basit: $m$ testin her birinin hata şansı $\alpha/m$ ise toplamı en fazla $\alpha$.

**Holm** (adım adım Bonferroni): sıralı p'leri $\alpha/m$, $\alpha/(m-1)$, $\alpha/(m-2)$, ... ile karşılaştır, ilk başarısızlıkta dur.

| $k$ | $p_{(k)}$ | Eşik $0{,}05/(m - k + 1)$ | Sonuç |
|---|---|---|---|
| 1 | 0,002 | 0,05/10 = 0,0050 | ✓ |
| 2 | 0,004 | 0,05/9 = 0,0056 | ✓ |
| 3 | 0,006 | 0,05/8 = 0,0063 | ✓ |
| 4 | 0,021 | 0,05/7 = 0,0071 | ✗ dur |

**3** keşif. Aynı FWER garantisi, Bonferroni'den bir fazla keşif. Holm her zaman en az Bonferroni kadar keşif yapar; Bonferroni yerine Holm kullanmamak için sebep yok.

**Benjamini-Hochberg (BH):** $k$. sıradaki p'yi $\frac{k}{m}\alpha$ ile karşılaştır. Eşiğin altında kalan **en büyük** $k$'yı bul; o ve ondan küçük bütün p'leri reddet.

| $k$ | $p_{(k)}$ | Eşik $\frac{k}{10} \cdot 0{,}05$ | $p \le$ eşik? |
|---|---|---|---|
| 1 | 0,002 | 0,005 | ✓ |
| 2 | 0,004 | 0,010 | ✓ |
| 3 | 0,006 | 0,015 | ✓ |
| 4 | 0,021 | 0,020 | ✗ |
| 5 | 0,024 | 0,025 | ✓ ← en büyük $k$ |
| 6 | 0,041 | 0,030 | ✗ |
| 7-10 | 0,09+ | 0,035-0,05 | ✗ |

En büyük başarılı sıra $k = 5$ → ilk **5** test reddedilir, 4. sıradaki 0,021 kendi eşiğini geçemediği hâlde. BH bir "step-up" yöntemidir: sondan başa doğru bakar ve eşiği geçen ilk sıradan itibaren hepsini kabul eder. Yorum: bu 5 keşfin ortalama en fazla %5'i, yani 0,25 tanesi sahte.

**Düzeltilmiş p-value'lar:** her yöntem, p'leri doğrudan 0,05 ile karşılaştırılabilecek şekilde düzeltebilir. Bonferroni: $p \cdot m$ (en fazla 1). BH: $p_{(k)} \cdot m / k$, sonra sondan başa doğru kümülatif minimum. Bu örnekte BH düzeltilmiş p'leri: 0,020; 0,020; 0,020; 0,048; 0,048; 0,068; ... BH'nin düzeltilmiş p'sine **q-value** da denir.

| Yöntem | Keşif | Kontrol ettiği |
|---|---|---|
| Düzeltme yok | 6 | Hiçbir şey (test başına %5) |
| Bonferroni | 2 | FWER |
| Holm | 3 | FWER |
| Benjamini-Hochberg | 5 | FDR |
| Benjamini-Yekutieli | 0 | FDR, her tür bağımlılıkta |

**Bağımlılık:** testler birbirinden bağımsız değilse (aynı kullanıcıların farklı metrikleri gibi) Bonferroni ve Holm yine geçerlidir. BH, testler pozitif ilişkili olduğunda da geçerlidir; bu pratikte çoğu durumu kapsar. Her tür bağımlılıkta garanti isteyenler için **Benjamini-Yekutieli** BH eşiklerini $\sum_{i=1}^m 1/i$ ile böler ($m = 10$ için 2,93): çok daha tutucudur, bu örnekte hiçbir şey bulmaz.

<!-- sim -->

## p-hacking: düzeltmeyi gizlice bozmak

Çoklu test düzeltmesi, **kaç test yaptığını** bildiğini varsayar. p-hacking, bu sayıyı fark ettirmeden şişirmektir. Her adımı masum görünen yaygın biçimleri:

- **Çok metriğe bakıp sadece anlamlı olanı raporlamak:** 20 metrik, %64 şans.
- **Alt grup avı:** "Genelde etki yok ama 25-34 yaş, İstanbul, mobil kullanıcılarda var!" 20 alt gruba bakılırsa ortalama 1 tanesi tesadüfen anlamlı çıkar.
- **Optional stopping (peeking):** her gün p'ye bakıp 0,05'in altına düştüğü ilk gün durmak. Hiç etki yokken, 20 gün boyunca her gün bakan biri **yaklaşık %24** ihtimalle "anlamlı" bir sonuçla durur (simülasyonla: her gün grup başına 100 yeni kullanıcı). Bkz. [A/B testi](#ab-testi), peeking.
- **Çatallanan yollar bahçesi:** outlier'ları atmak ya da tutmak, log almak ya da almamak, bir kontrol değişkeni eklemek ya da eklememek, iki farklı tarih aralığı. 4 tane evet/hayır kararı = 16 farklı analiz; bağımsız olsalar $1 - 0{,}95^{16} = $ %56. Analist bilinçli olarak hile yapmasa bile, sonucu gördükten sonra "en makul" görünen yolu seçmek aynı etkiyi yapar.
- **HARKing** (Hypothesizing After the Results are Known): veride bulunan bir örüntüyü, baştan beri test edilen hipotez gibi sunmak.

**Winner's curse:** düşük power'lı bir çalışmada "anlamlı" çıkan tahminler sistematik olarak **abartılıdır**. Gerçek etki 1 standart hata büyüklüğünde olsun: tahminler $N(1, 1)$ dağılır ve sadece 1,96'yı geçenler anlamlı sayılır (yaklaşık %17 power). Anlamlı çıkanların ortalaması yaklaşık **2,5**: gerçek etkinin 2,5 katı. Bu yüzden "anlamlı çıkan ve sonra tekrarlanamayan" sonuçlar çoğunlukla küçülerek geri gelir.

## Pratikte ne yapmalı?

1. **Önceden yaz (pre-registration):** test edilecek ana hipotezi, birincil metriği, örneklem büyüklüğünü ve analiz planını veriyi görmeden yaz. Geri kalan her şey "keşif" olarak etiketlenir.
2. **Birincil ve ikincil metrikleri ayır:** karar tek bir (ya da birkaç) birincil metriğe dayanır; diğerleri düzeltmeyle ve ipucu olarak raporlanır.
3. **Doğru düzeltmeyi seç:** az sayıda ana karar → Holm. Çok sayıda keşif amaçlı test → Benjamini-Hochberg.
4. **Bütün testleri raporla:** sadece anlamlı olanları değil, kaç test yapıldığını da.
5. **Keşfi doğrula:** keşif amaçlı analizde bulunan bir etkiyi yeni veride (holdout, yeni bir test) tekrar dene ([Cross-validation](#capraz-dogrulama)).
6. **p'den önce etki büyüklüğü:** 0,001'lik bir p-value, 0,1 puanlık bir artış için anlamsız olabilir; güven aralığını raporla ([Güven aralıkları](#guven-araligi)).
7. **Peeking gerekiyorsa sequential test kullan:** ara bakışlar için önceden belirlenmiş daha sıkı eşikler.

## Python

```python
import numpy as np
from statsmodels.stats.multitest import multipletests

p = np.array([0.002, 0.004, 0.006, 0.021, 0.024, 0.041, 0.09, 0.20, 0.45, 0.80])
for method in ['bonferroni', 'holm', 'fdr_bh', 'fdr_by']:
    reject, p_adj, _, _ = multipletests(p, alpha=0.05, method=method)
    print(method, reject.sum(), p_adj.round(3))
# bonferroni 2, holm 3, fdr_bh 5, fdr_by 0

# Peeking simülasyonu: hiç etki yok, 20 gün her gün bak
from scipy import stats
rng = np.random.default_rng(0); hits = 0
for _ in range(4000):
    a, b = rng.standard_normal(2000), rng.standard_normal(2000)
    if any(stats.ttest_ind(a[:100 * d], b[:100 * d]).pvalue < 0.05 for d in range(1, 21)):
        hits += 1
hits / 4000      # ≈ 0.24, %5 değil
```

## Sık yapılan hatalar

- **Düzeltmeyi sadece "anlamlı çıkan" testlere uygulamak:** $m$, bakılan **bütün** testlerin sayısıdır.
- **Keşif amaçlı onlarca metrikte Bonferroni:** neredeyse hiçbir şey bulamazsın; FDR daha uygun.
- **Ana karar metriğinde FDR:** tek bir yanlış "kazandı" kararı pahalıysa FWER kullan.
- **Holm yerine Bonferroni:** aynı garanti, daha az keşif.
- **Bir testi "kurtarmak" için alt grup aramak:** keşif olarak raporla, yeni veride doğrula.
- **Düzeltmeyi bir kez yapıp sonra yeni testler eklemek:** yeni testlerle birlikte $m$ değişir.

## Kendini test et

<details><summary><b>1. Bir ekip hiçbir etkisi olmayan bir değişiklik için 30 metriğe bakıyor. En az bir metriğin tesadüfen anlamlı çıkma olasılığı ve beklenen sahte bulgu sayısı?</b></summary>

$1 - 0{,}95^{30} = $ **%78,5**. Beklenen sahte bulgu $30 \times 0{,}05 = $ **1,5**.
</details>

<details><summary><b>2. 5 test, p-value'lar: 0,008; 0,011; 0,03; 0,04; 0,2. Bonferroni ve Holm kaç keşif yapar?</b></summary>

Bonferroni eşiği $0{,}05/5 = 0{,}01$: sadece 0,008 → **1**. Holm: 0,008 ≤ 0,01 ✓; 0,011 ≤ 0,05/4 = 0,0125 ✓; 0,03 ≤ 0,05/3 = 0,0167 ✗ → **2**.
</details>

<details><summary><b>3. Aynı 5 p-value için Benjamini-Hochberg kaç keşif yapar?</b></summary>

Eşikler $\frac{k}{5} \cdot 0{,}05$: 0,01; 0,02; 0,03; 0,04; 0,05. Karşılaştırma: 0,008 ✓; 0,011 ✓; 0,03 ✓; 0,04 ✓; 0,2 ✗. En büyük $k = 4$ → **4** keşif.
</details>

<details><summary><b>4. 20.000 gen arasından hastalıkla ilişkili olanları bulmak istiyorsun; bulduğun adaylar laboratuvarda tek tek doğrulanacak. FWER mı FDR mı?</b></summary>

**FDR (Benjamini-Hochberg).** Bu bir keşif çalışması; birkaç yanlış aday laboratuvarda elenir, ama gerçek genleri kaçırmak pahalı. Bonferroni eşiği $0{,}05 / 20.000 = 0{,}0000025$ olur ve gerçek etkilerin çoğunu kaçırır.
</details>

<details><summary><b>5. Bir A/B testi 14 gün planlanmış. 3. gün p = 0,03 görülüyor ve ekip testi durdurup kazananı ilan etmek istiyor. Ne dersin?</b></summary>

Bu **optional stopping**: her gün bakıp ilk p < 0,05'te durmak gerçek false positive oranını %5'in çok üstüne çıkarır (20 bakışta yaklaşık %24). Ayrıca ilk günlerde novelty effect ve haftanın günü etkileri baskındır. Planlanan 14 günü tamamla; erken durma ihtiyacı varsa gelecekte sequential bir tasarım kullanın.
</details>

## Bu konu neden var?

[ANOVA](#anova) üç ya da daha fazla grubun ortalamasını aynı anda karşılaştırır ve tek bir soruya cevap verir: "Bu grupların hepsi aynı mı?" Cevap "hayır" çıktığında asıl merak edilen soru ortada kalır: **Hangi gruplar birbirinden farklı?** Bunu bulmak için ANOVA'dan sonra yapılan testlere **post-hoc testler** ("sonradan yapılan" testler) denir.

Akla gelen ilk fikir, bütün çiftleri ayrı ayrı t-test ile karşılaştırmaktır. Sorun şu: her test %5 ihtimalle yanlış alarm verir ve test sayısı arttıkça bu ihtimaller birikir.

| Grup sayısı | Çift sayısı | En az bir yanlış alarm ihtimali (her test α = 0,05) |
|---|---|---|
| 3 | 3 | $1 - 0{,}95^3 = $ %14 |
| 5 | 10 | $1 - 0{,}95^{10} = $ %40 |
| 10 | 45 | $1 - 0{,}95^{45} = $ %90 |

(Bu hesap testleri bağımsız sayar; gerçekte çiftler aynı grupları paylaştığı için oranlar biraz daha düşüktür, ama yine de %5'in çok üstündedir.)

Bütün karşılaştırmalar birlikte düşünüldüğünde en az bir yanlış alarm verme ihtimaline **family-wise error rate (FWER)** denir. Post-hoc testler, bütün çiftleri karşılaştırırken FWER'i %5'te tutmanın yollarıdır.

> **Gerçek hayatta:** 20 kişilik bir sınıfta "doğum günü bugün olan var mı?" diye sorarsan büyük ihtimalle yoktur. Ama "bu yıl içinde iki kişinin doğum günü aynı gün mü?" diye sorarsan, büyük ihtimalle vardır (%41). Tek bir çifte bakmak ile bütün çiftlere bakmak çok farklı sorulardır. Post-hoc testler, bütün çiftlere bakarken şans eseri eşleşmeleri "bulgu" sanmamanı sağlar.

## Hangi testi seçmeliyim?

| Test | Neyi karşılaştırır? | Ne zaman? | Örnek |
|---|---|---|---|
| **Tukey HSD** | Bütün çiftleri | Varyanslar yaklaşık eşit, her çift ilgini çekiyor | Üç öğretim yöntemi |
| **Bonferroni / Holm** | Seçtiğin herhangi bir karşılaştırma kümesini | Önceden planlanmış az sayıda karşılaştırma; ya da her türlü test listesi | "Bizim için sadece C ile A ve C ile B önemli" |
| **Dunnett** | Her grubu yalnızca **bir kontrol grubuyla** | Sadece "her yeni versiyon mevcut olandan farklı mı?" sorusu önemliyse | Mevcut algoritmaya karşı 4 yeni algoritma |
| **Games-Howell** | Bütün çiftleri | Varyanslar ya da grup büyüklükleri çok farklı (Welch's ANOVA'nın devamı) | Yayılımları çok farklı kuryeler |
| **Dunn** | Bütün çiftleri, rank'lerle | Kruskal-Wallis'ten sonra (non-parametric) | 1-5 arası memnuniyet puanları |

Aşağıda her test için ayrı bir çözümlü örnek var. İlk üç test aynı veriyi kullanıyor, böylece sonuçları karşılaştırabilirsin.

## Ortak veri: üç öğretim yöntemi

ANOVA sayfasındaki örnek (5'er öğrenci):

| Yöntem | Puanlar | Ortalama |
|---|---|---|
| A (ders anlatımı) | 82, 85, 88, 75, 80 | 82 |
| B (video) | 70, 72, 68, 75, 65 | 70 |
| C (proje) | 85, 90, 88, 92, 95 | 90 |

ANOVA sonucu: $F = 28{,}4$, $p = 0{,}00003$, yani en az bir yöntem farklı. Gruplar içindeki ortak gürültü $MS_{\text{within}} = 17{,}83$, serbestlik derecesi $df = 12$. Post-hoc testlerin hepsi bu iki sayıyı kullanır.

## Çözümlü örnek 1: Tukey HSD

**Tukey HSD (Honestly Significant Difference)**, bütün çiftleri karşılaştırır ve tek bir "dürüst" eşik verir: iki ortalama arasındaki fark bu eşikten büyükse fark anlamlıdır. Eşik, "hiçbir fark yokken, $k$ grubun en büyük ve en küçük ortalaması arasında ne kadar fark çıkabilir?" sorusundan gelir. Bu soruyu cevaplayan dağılıma **studentized range** dağılımı denir.

Her çift için hipotezler:

- $H_0$: iki yöntemin ortalama puanı eşit ($\mu_i = \mu_j$).
- $H_1$: iki yöntemin ortalama puanı farklı ($\mu_i \neq \mu_j$).

$$HSD = q_{\alpha;\,k,\,df} \cdot \sqrt{\frac{MS_{\text{within}}}{n}}$$

- $q_{\alpha;\,k,\,df}$: studentized range dağılımının kritik değeri (tablodan ya da koddan okunur).
- $k$: grup sayısı; $df$: gruplar içi serbestlik derecesi; $n$: her gruptaki kişi sayısı.
- $MS_{\text{within}}$: gruplar içindeki ortak varyans (ANOVA tablosundan).

**Elle hesap:**

1. Ortalamanın standart hatası: $\sqrt{17{,}83 / 5} = \sqrt{3{,}567} = 1{,}889$.
2. Kritik değer: $k = 3$, $df = 12$, $\alpha = 0{,}05$ için $q = 3{,}77$.
3. Eşik: $HSD = 3{,}77 \times 1{,}889 = $ **7,13 puan**.
4. Her farkı eşikle karşılaştır:

| Çift | Fark | Fark > 7,13 mü? | %95 CI (fark ± 7,13) | p (düzeltilmiş) | Karar |
|---|---|---|---|---|---|
| A − B | 12 | Evet | 4,9 ile 19,1 | 0,002 | $H_0$ reddedilir |
| C − A | 8 | Evet | 0,9 ile 15,1 | 0,028 | $H_0$ reddedilir |
| C − B | 20 | Evet | 12,9 ile 27,1 | < 0,001 | $H_0$ reddedilir |

**Sonuç:** "Üç yöntem birbirinden farklı. Proje tabanlı öğretim (C) en yüksek puanı aldı: ders anlatımından yaklaşık 8, videodan 20 puan yüksek. Ders anlatımı da videoyu yaklaşık 12 puan geçiyor."

C − A farkının güven aralığı 0,9 ile başlıyor: fark gerçek, ama 1 puan kadar küçük de olabilir. Raporda yalnızca "anlamlı" demek yerine aralığı vermek bu yüzden önemlidir.

## Çözümlü örnek 2: Bonferroni ve Holm

En basit yol: her çifti ayrı bir t-test ile karşılaştır, sonra p-value'ları test sayısına göre düzelt.

- **Bonferroni:** her p-value'yu test sayısı $m$ ile çarp (ya da α'yı $m$'ye böl). Basit ve her durumda geçerli, ama $m$ büyükken çok tutucu.
- **Holm:** p-value'ları küçükten büyüğe sırala. En küçüğünü $m$ ile, ikincisini $m - 1$ ile, üçüncüsünü $m - 2$ ile çarp ve bu şekilde devam et. Bir çift reddedilemediğinde dur; ondan sonrakilerin hiçbiri reddedilmez. Bonferroni ile aynı korumayı sağlar ama her zaman en az onun kadar güçlüdür.

Hipotezler Tukey'deki gibidir. Test istatistiği, ANOVA'nın ortak varyansıyla hesaplanan t'dir:

$$t = \frac{\bar x_i - \bar x_j}{\sqrt{MS_{\text{within}} \left(\frac{1}{n_i} + \frac{1}{n_j}\right)}}$$

- $\bar x_i$, $\bar x_j$: iki grubun ortalaması; $n_i$, $n_j$: grup büyüklükleri; $MS_{\text{within}}$: ortak varyans.

**Elle hesap:** payda $\sqrt{17{,}83 \times (1/5 + 1/5)} = \sqrt{7{,}13} = 2{,}671$; serbestlik derecesi 12; $m = 3$.

| Çift | Fark | $t$ | p (ham) | Bonferroni (× 3) | Holm sırası | Holm çarpanı | Holm p | Karar |
|---|---|---|---|---|---|---|---|---|
| C − B | 20 | 7,49 | 0,00001 | 0,00002 | 1 | × 3 | 0,00002 | Farklı |
| A − B | 12 | 4,49 | 0,0007 | 0,002 | 2 | × 2 | 0,0015 | Farklı |
| C − A | 8 | 2,99 | 0,011 | 0,033 | 3 | × 1 | 0,011 | Farklı |

**Sonuç:** "Tukey ile aynı: üç çift de farklı." Burada üç yöntem de aynı sonucu verdi. Fark, sınırdaki çiftlerde ortaya çıkar: C − A çiftinin p-value'su Tukey'de 0,028, Bonferroni'de 0,033, Holm'da 0,011. Holm her zaman Bonferroni'den küçük ya da ona eşit bir p-value verir.

Bonferroni ve Holm yalnızca ANOVA'dan sonra değil, **her türlü** test listesinde kullanılabilir: on metrikli bir A/B test raporu, yüzlerce feature'ın tek tek testi gibi. Çok sayıda test olduğunda FDR düzeltmesi daha uygun olabilir; bu konu [ANOVA ve multiple comparisons](#anova) sayfasında anlatılıyor.

## Çözümlü örnek 3: Dunnett

Bazen bütün çiftler ilgi çekmez. Okulda şu an kullanılan yöntem ders anlatımı (A) olsun. Yönetim yalnızca şunu soruyor: "Video (B) ya da proje (C), şu anki yöntemden farklı mı?" B ile C'nin birbiriyle karşılaştırılması kimsenin umurunda değil.

**Dunnett testi** her grubu yalnızca kontrol grubuyla karşılaştırır. 3 yerine 2 karşılaştırma yapıldığı için düzeltme daha hafif olur ve test daha güçlüdür.

- $H_0$: yeni yöntemin ortalaması kontrol yöntemininkine eşit ($\mu_{\text{yeni}} = \mu_A$).
- $H_1$: yeni yöntemin ortalaması farklı ($\mu_{\text{yeni}} \neq \mu_A$).

Test istatistiği Bonferroni örneğindeki $t$ ile aynıdır; yalnızca kritik değer farklıdır. 2 karşılaştırma ve $df = 12$ için Dunnett kritik değeri **2,50**; Bonferroni'de bu değer 2,78, düzeltmesiz t-test'te 2,18 olurdu.

| Karşılaştırma | Fark | $t$ | $|t| > 2{,}50$ mi? | p (Dunnett) | Karar |
|---|---|---|---|---|---|
| B − A | −12 | −4,49 | Evet | 0,001 | $H_0$ reddedilir |
| C − A | +8 | 2,99 | Evet | 0,021 | $H_0$ reddedilir |

**Sonuç:** "Video şu anki yöntemden yaklaşık 12 puan düşük, proje 8 puan yüksek. Okul proje tabanlı öğretime geçmeyi düşünebilir."

C − A çiftinin p-value'su Tukey'de 0,028, Dunnett'te 0,021: daha az karşılaştırma, daha fazla güç demektir. A/B/n testlerinde (bir kontrol ve birkaç yeni versiyon) Dunnett doğal seçimdir.

## Çözümlü örnek 4: Games-Howell (eşit olmayan varyans)

Tukey, bütün grupların aynı gürültüye sahip olduğunu varsayar. Bu varsayım bozulursa yanlış sonuç verebilir. Bunu bir örnekle görelim: üç kuryenin teslimat süreleri (dakika, 6'şar teslimat).

| Kurye | Süreler | Ortalama | Standart sapma |
|---|---|---|---|
| A | 30, 32, 29, 31, 33, 30 | 30,8 | 1,5 |
| B | 25, 45, 35, 20, 50, 40 | 35,8 | 11,6 |
| C | 38, 40, 37, 41, 39, 40 | 39,2 | 1,5 |

A ve C çok tutarlı, B ise çok değişken. Klasik ANOVA bu üç grubun gürültüsünü tek bir ortak varyansta birleştirir. B'nin büyük gürültüsü A ve C'nin karşılaştırmasını da boğar: klasik ANOVA $F = 2{,}29$, $p = 0{,}14$ verir ve hiçbir fark bulamaz. **Welch's ANOVA** ise her grubu kendi varyansıyla değerlendirir: $F = 44{,}8$, $p = 0{,}00002$.

**Games-Howell**, Welch's ANOVA'nın post-hoc devamıdır. Her çift için yalnızca o iki grubun varyansını kullanır ve serbestlik derecesini Welch formülüyle ayarlar.

- $H_0$: iki kuryenin ortalama teslimat süresi eşit. $H_1$: farklı.

$$t = \frac{\bar x_i - \bar x_j}{\sqrt{\dfrac{s_i^2}{n_i} + \dfrac{s_j^2}{n_j}}}$$

- $s_i^2$, $s_j^2$: iki grubun kendi varyansları; $n_i$, $n_j$: grup büyüklükleri.

**Elle hesap (A ile C):** $s_A^2 = s_C^2 = 2{,}17$. Payda $\sqrt{2{,}17/6 + 2{,}17/6} = \sqrt{0{,}722} = 0{,}850$. $t = (39{,}2 - 30{,}8) / 0{,}850 = 8{,}33 / 0{,}850 = $ **9,81**, $df = 10$. Bu df ve 3 grup için kritik değer 2,74; 9,81 bunun çok üstünde.

**A ile B:** payda $\sqrt{2{,}17/6 + 134{,}2/6} = \sqrt{22{,}7} = 4{,}77$, $t = 5{,}0 / 4{,}77 = 1{,}05$, $df \approx 5{,}2$. Kritik değer 3,22; fark anlamlı değil.

| Çift | Fark | Games-Howell p | Tukey p (yanlış seçim) | Karar (Games-Howell) |
|---|---|---|---|---|
| C − A | 8,3 | < 0,001 | 0,118 | Farklı |
| B − A | 5,0 | 0,58 | 0,43 | Kanıt yok |
| C − B | 3,3 | 0,77 | 0,68 | Kanıt yok |

**Sonuç:** "Kurye C, kurye A'dan ortalama 8 dakika daha yavaş ve bu fark çok net. Kurye B'nin ortalaması arada, ama süreleri o kadar değişken ki başka bir kuryeden farklı olduğunu söyleyemiyoruz. B'nin asıl sorunu ortalaması değil, tutarsızlığı." Tukey ise B'nin gürültüsü yüzünden A ile C arasındaki net farkı kaçırıyor (p = 0,118).

Grupların standart sapmaları arasında 2 kattan fazla fark varsa ya da grup büyüklükleri çok farklıysa Tukey yerine Games-Howell kullan. Varyansların eşitliğini kontrol etmek için [Varsayım testleri](#varsayim-testleri) sayfasına bakabilirsin.

## Çözümlü örnek 5: Dunn (non-parametric)

Veriler sıralı (ör. 1-5 memnuniyet puanı) ya da çok çarpıksa ANOVA yerine Kruskal-Wallis kullanılır. Ondan sonraki post-hoc test **Dunn testi**dir: ortalamalar yerine **ortalama rank'leri** karşılaştırır.

Üç mağazada 7'şer müşteri, 1-5 arası memnuniyet:

- Mağaza 1: 4, 5, 4, 3, 5, 4, 5
- Mağaza 2: 3, 2, 3, 4, 2, 3, 3
- Mağaza 3: 4, 3, 5, 4, 4, 3, 4

Kruskal-Wallis $H = 9{,}00$, $p = 0{,}011$: en az bir mağaza farklı. 21 puan birlikte sıralanınca ortalama rank'ler: 15,0; 5,8 ve 12,2.

- $H_0$: iki mağazanın memnuniyet dağılımı aynı. $H_1$: birinin puanları daha yüksek olma eğiliminde.

$$z = \frac{\bar R_i - \bar R_j}{\sqrt{\dfrac{N(N+1)}{12}\left(\dfrac{1}{n_i} + \dfrac{1}{n_j}\right)}}$$

- $\bar R_i$, $\bar R_j$: iki grubun ortalama rank'i; $N$: toplam gözlem sayısı (21); $n_i$, $n_j$: grup büyüklükleri. (Tie'lar varsa paydadaki varyansa küçük bir düzeltme eklenir.)

| Çift | z | p (ham) | p (Bonferroni, × 3) | Karar |
|---|---|---|---|---|
| Mağaza 1 − 2 | 2,93 | 0,003 | **0,010** | Farklı |
| Mağaza 1 − 3 | 0,88 | 0,38 | 1,00 | Kanıt yok |
| Mağaza 2 − 3 | −2,04 | 0,041 | 0,12 | Düzeltmeden sonra kanıt yok |

**Sonuç:** "Mağaza 2'nin memnuniyeti mağaza 1'den açıkça düşük. Mağaza 3 arada; bu veriyle onu ikisinden de ayıramıyoruz." Ayrıntılı hesap [Non-parametric testler](#nonparametrik) sayfasında.

## Simulation: sahte bulgular nasıl çoğalır?

<!-- sim -->

## Sonuçları nasıl raporlamalı?

- **Farkları güven aralığıyla ver.** "C − A = 8 puan, %95 CI 0,9 ile 15,1" demek, "p = 0,028" demekten çok daha fazla bilgi taşır.
- **Harf gösterimi (compact letter display).** Çok sayıda grup varsa, aralarında anlamlı fark olmayan gruplara aynı harf verilir. Örneğin teslimat örneğinde A: "a", B: "ab", C: "b". Aynı harfi paylaşan gruplar birbirinden ayırt edilemez.
- **Hangi düzeltmeyi neden seçtiğini yaz.** "Varyanslar farklı olduğu için Games-Howell kullanıldı" gibi tek bir cümle yeterli.

## Problemler: nasıl fark edilir, nasıl çözülür?

| Problem | Nasıl fark edilir? | Nasıl çözülür? |
|---|---|---|
| **Düzeltmesiz çoklu t-test** | Raporda 10 çift karşılaştırılmış, her biri α = 0,05 ile | Tukey, Holm ya da Dunnett kullan |
| **Varyanslar farklıyken Tukey** | Grupların standart sapmaları 2 kattan fazla farklı | Welch's ANOVA + Games-Howell |
| **ANOVA anlamsız, post-hoc'ta çift arama** | ANOVA p = 0,20, ama "A ile C arasında fark bulduk" | Önceden planlanmış bir karşılaştırma değilse sonucu keşif olarak raporla |
| **Sadece kontrolle karşılaştırma gerekirken Tukey** | 1 kontrol + 4 yeni versiyon, ama 10 çiftin hepsi test edilmiş | Dunnett: 4 karşılaştırma, daha fazla güç |
| **Bonferroni ile güç kaybı** | 50 test, eşik 0,001; gerçek etkiler bile kaçıyor | Holm (her zaman en az onun kadar güçlü), çok sayıda testte FDR |
| **Sadece "anlamlı / anlamsız" raporlamak** | Farkların büyüklüğü ve güven aralığı yok | Her çift için fark ve %95 CI ver |

## Python ile

```python
import numpy as np
from scipy import stats
from statsmodels.stats.multitest import multipletests

A = [82, 85, 88, 75, 80]; B = [70, 72, 68, 75, 65]; C = [85, 90, 88, 92, 95]

# 1) Tukey HSD
print(stats.tukey_hsd(A, B, C))                       # p: A-B 0.002, A-C 0.028, B-C <0.001
q = stats.studentized_range.ppf(0.95, 3, 12)          # 3.77
print(q * np.sqrt(214 / 12 / 5))                      # HSD ≈ 7.13

# 2) Ortak varyanslı t-test'ler + Bonferroni / Holm
ms_w, se = 214 / 12, np.sqrt(214 / 12 * 2 / 5)
t = np.array([20, 12, 8]) / se                        # C-B, A-B, C-A
p = 2 * stats.t.sf(t, 12)
print(multipletests(p, method='bonferroni')[1])       # 0.00002, 0.002, 0.033
print(multipletests(p, method='holm')[1])             # 0.00002, 0.0015, 0.011

# 3) Dunnett: A kontrol grubu
print(stats.dunnett(B, C, control=A).pvalue)          # 0.001, 0.021

# 4) Games-Howell (pip install pingouin)
# import pingouin as pg, pandas as pd
# df = pd.DataFrame({'kurye': list('AAAAAABBBBBBCCCCCC'),
#                    'sure': [30,32,29,31,33,30, 25,45,35,20,50,40, 38,40,37,41,39,40]})
# pg.welch_anova(data=df, dv='sure', between='kurye')         # F ≈ 44.8
# pg.pairwise_gameshowell(data=df, dv='sure', between='kurye')

# 5) Dunn (pip install scikit-posthocs)
# import scikit_posthocs as sp
# sp.posthoc_dunn([m1, m2, m3], p_adjust='bonferroni')
```

## Sık yapılan hatalar

- **ANOVA'yı atlayıp doğrudan bütün t-test'leri yapmak.** *Nasıl fark edilir:* düzeltme yok, çok sayıda "anlamlı" çift. *Çözüm:* ya ANOVA + post-hoc yap ya da t-test'lerin p-value'larını Holm ile düzelt.
- **Her durumda Tukey kullanmak.** Varyanslar farklıysa Tukey gerçek farkları kaçırabilir ya da sahte fark bulabilir. *Çözüm:* önce grupların standart sapmalarına bak; çok farklıysa Games-Howell.
- **Kontrol grubu varken bütün çiftleri test etmek.** Gereksiz karşılaştırmalar gücü düşürür. *Çözüm:* soru "yeni olan eskiden iyi mi?" ise Dunnett.
- **Bonferroni'yi varsayılan seçim yapmak.** Holm aynı korumayı daha fazla güçle sağlar. *Çözüm:* Bonferroni yerine Holm.
- **"A ile B arasında fark yok" demek.** Anlamlı çıkmamak farkın sıfır olduğunu göstermez; güven aralığı geniş olabilir. *Çözüm:* "bu veriyle ayırt edemiyoruz" de ve aralığı ver.

## Kendini test et

<details><summary><b>1. 6 grup var ve bütün çiftleri düzeltmesiz t-test ile karşılaştırıyorsun. Kaç test yaparsın ve en az bir yanlış alarm ihtimali kabaca ne olur?</b></summary>

Çift sayısı $6 \times 5 / 2 = 15$. Testler bağımsız olsaydı $1 - 0{,}95^{15} \approx$ **%54**. Yani hiçbir fark yokken bile, yaklaşık her iki çalışmadan birinde en az bir "anlamlı" fark bulursun.
</details>

<details><summary><b>2. Bir e-ticaret sitesi mevcut ödeme sayfasını 3 yeni tasarımla karşılaştırıyor. Hangi post-hoc test en uygun?</b></summary>

**Dunnett.** Soru yalnızca "her yeni tasarım mevcut olandan farklı mı?". Bütün çiftleri (6 çift) test eden Tukey yerine sadece 3 karşılaştırma yapılır ve test daha güçlü olur.
</details>

<details><summary><b>3. Holm ile düzeltilmiş p-value'lar 0,004, 0,030 ve 0,060. Ham p-value'lar 0,0013, 0,015 ve 0,060 ise Holm nasıl hesaplandı?</b></summary>

Sıralı ham p-value'lar 3, 2 ve 1 ile çarpılır: $0{,}0013 \times 3 = 0{,}004$; $0{,}015 \times 2 = 0{,}030$; $0{,}060 \times 1 = 0{,}060$. İlk iki karşılaştırma α = 0,05'te anlamlı, üçüncüsü değil. Bonferroni ile (hepsi × 3) 0,004, 0,045 ve 0,18 çıkardı; Holm ikinci sıradaki çifte daha cömert davranıyor.
</details>

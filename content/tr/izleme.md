# Testing, monitoring ve drift

Kötü bir yazılım genellikle hata verir ya da çöker; en azından bir şeylerin ters gittiğini anlarsın. Kötüleşen bir ML modeli ise **hiç hata vermez**. Her isteğe zamanında, düzgün formatta bir sayı döndürmeye devam eder; sadece o sayılar giderek yanlışlaşır. Bu yüzden ML'de klasik testler ve sunucu izleme yetmez: verinin ve tahminlerin kendisi de test edilmeli ve izlenmelidir.

> **Gerçek hayatta:** Bir arabanın gösterge paneli düşün. Motor çalışıyor (sunucu ayakta), ama yağ seviyesi, lastik basıncı ve hararet de izlenmezse araba bir gün yolda kalır. ML izlemesi, modelin gösterge panelidir: girdiler, tahminler ve gerçek sonuçlar için ayrı ayrı göstergeler.

## 1. Canlıya çıkmadan önce: testler

| test | neyi kontrol eder | örnek |
|---|---|---|
| **config testi** | feature listesi, eşikler, ayarlar dosyası | `threshold: 0.5` yerine `5` yazılmış mı? Listede olmayan feature var mı? |
| **unit test** | feature kodu | `debt_to_income(10_000, 2_000)` 5 mi döndürüyor? |
| **veri testi** | girdi şeması, aralıklar, eksik oranı | yaş 18–110 arasında mı, gelir negatif mi? ([Data quality](#data-quality)) |
| **model kalite eşiği** | test setinde minimum performans | AUC ≥ 0,80 ve canlıdaki modelden kötü değil |
| **davranış testleri** | modelin mantığı | gelir artınca kredi skoru düşmemeli (directional); isim değişince sonuç değişmemeli (invariance) |
| **integration test** | uçtan uca pipeline | örnek bir istek API'den geçip doğru formatta cevap dönüyor mu? |

**Config dosyası da koddur.** Modelin hangi feature'ları hangi sırayla kullandığı, karar eşikleri ve dosya yolları genellikle bir YAML dosyasında durur. Bu dosyadaki bir yazım hatası, koddaki bir hata kadar zarar verir ama çoğu ekip onu test etmez. Basit bir test: "config'teki her feature, eğitimde kullanılan feature listesinde var mı ve eşikler 0 ile 1 arasında mı?"

## 2. Canlıda: neyi izleriz?

Beş katman vardır, her biri farklı bir soruyu cevaplar:

| katman | soru | örnek metrik | ne zaman görülür |
|---|---|---|---|
| sistem | Servis ayakta ve hızlı mı? | gecikme (p99), hata oranı | anında |
| veri | Girdiler eğitimdekine benziyor mu? | eksik oranı, aralık dışı değerler, PSI, KS | anında |
| tahmin | Skorlar beklenen gibi mi? | skor dağılımı, pozitif tahmin oranı | anında |
| performans | Tahminler doğru mu? | AUC, precision, recall | **etiketler gelince** (günler, aylar) |
| iş | Model işe yarıyor mu? | onaylanan kredi sayısı, kayıp, ciro | haftalar |

**Geç gelen etiketler:** Bir kredi modelinin tahmininin doğru olup olmadığı ancak 12 ay sonra, müşteri ödeyip ödemediğinde belli olur. O zamana kadar performansı doğrudan ölçemeyiz. Bu yüzden:
- Veri ve tahmin katmanları erken uyarı olarak kullanılır (drift varsa bir şey değişmiştir).
- Erken bir vekil (proxy) etiket kullanılır: "ilk 3 ayda bir taksit gecikti mi?"
- Etiketler geldikçe performans **düzenli olarak geriye dönük gözden geçirilir** (ör. her çeyrek).

## 3. Kayma (drift) türleri

<!-- fig:driftkinds -->

### Kaymaya yol açan gerçek sebepler

Drift'in hepsi "dünya değişti" değildir. Çoğu, sistemin kendisinde sessizce değişen bir şeydir:

1. **Feature tanımının sessizce değişmesi.** Başka bir ekip `debt_to_income` (borç / gelir) hesabında geliri aylık yerine yıllık kullanmaya başladı. Feature'ın değeri bir gecede 12'de 1'ine düştü; model herkesi "çok az borçlu" sanıp kredi onaylamaya başladı. Kodda hata yok, sadece tanım değişti.
2. **Dış (üçüncü taraf) veri değişmesi.** Kredi bürosu skorunu 0–1000 yerine 0–100 ölçeğinde göndermeye başladı ya da bir veri sağlayıcı eksik değerleri boş yerine 0 olarak göndermeye başladı.
3. **Dünyanın gerçekten değişmesi.** Araç sigortası modelinde elektrikli araçların payı her yıl artıyor; eğitim verisinde neredeyse hiç elektrikli araç yoktu. Ya da bir şirket saat 16:00'da TV reklamı verdi ve o saatte siteye gelen trafik 5 katına çıktı: anomali modeli bunu saldırı sanabilir, ama gerçek ve beklenen bir olaydır. Bu yüzden pazarlama takvimi izleme ekibiyle paylaşılmalıdır.

Bu üç tür için de ilk savunma aynıdır: girdilerin dağılımını izlemek.

## 4. Eksik ve sıfır oranları: ki-kare testi

Kategorik ya da oran şeklindeki göstergeler için (eksik değer oranı, sıfır olmayan değer oranı, bir kategorinin payı) **ki-kare testi** kullanılır (bkz. [Ki-kare](#ki-kare)).

**Elle örnek:** `income` feature'ında eğitim döneminde 10.000 satırın 200'ü eksikti (%2). Bu hafta 5.000 satırın 175'i eksik (%3,5). Fark gerçek mi?

- H0: eksik oranı iki dönemde aynı. H1: eksik oranı farklı.
- Toplam eksik 375 / 15.000 = %2,5. Beklenen eksik: eğitimde 10.000 × 0,025 = 250, bu hafta 5.000 × 0,025 = 125.

| | eksik (gözlenen / beklenen) | dolu (gözlenen / beklenen) |
|---|---|---|
| eğitim | 200 / 250 | 9.800 / 9.750 |
| bu hafta | 175 / 125 | 4.825 / 4.875 |

$$\chi^2 = \frac{(200-250)^2}{250} + \frac{(9800-9750)^2}{9750} + \frac{(175-125)^2}{125} + \frac{(4825-4875)^2}{4875} = 10 + 0{,}26 + 20 + 0{,}51 \approx 30{,}8$$

1 serbestlik derecesi için %5'teki kritik değer 3,84. 30,8 çok daha büyük: H0 reddedilir, eksik oranı gerçekten artmış. Sebep araştırılır; çoğu zaman bir kaynak sistem değişikliğidir.

Aynı test "sıfır olmayan değer oranı" için de çalışır: örneğin `num_late_payments` feature'ında sıfırdan farklı değerlerin payı %8'den %15'e çıktıysa bu ya müşteri profilinin değiştiğini ya da hesaplamanın bozulduğunu gösterir.

## 5. Sürekli feature'lar: PSI, CSI, KS ve Jensen-Shannon

### PSI (Population Stability Index)

PSI, bir değişkenin dağılımının referans döneme göre ne kadar değiştiğini tek bir sayıyla özetler. Bankacılıkta en yaygın drift ölçüsüdür.

**Adımlar:**
1. **Binning:** Referans veriyi (eğitim dönemi) bin'lere böl. Genellikle 10 bin ve referansın quantile'ları kullanılır, böylece her binde referansın %10'u olur.
2. Her bin için referans payını ($e_i$) ve canlı payını ($a_i$) hesapla.
3. Topla:

$$PSI = \sum_i (a_i - e_i)\,\ln\frac{a_i}{e_i}$$

- $i$: bin (aralık) numarası; $e_i$: referans (eğitim) verisinde o bin'e düşen pay; $a_i$: canlı veride o bin'e düşen pay.

Her terim her zaman sıfır ya da pozitiftir: canlı pay referanstan büyükse iki çarpan da pozitif, küçükse ikisi de negatiftir. Bir bin boş kalırsa $\ln 0$ tanımsız olur; bunun için boş binlere 0,0001 gibi küçük bir pay verilir.

**Eşikler:** PSI < 0,10 kararlı; 0,10–0,25 izle; > 0,25 ciddi kayma.

**Elle örnek:** 5 bin, referansta her binde %20. Canlıda paylar %10, %15, %20, %25, %30.

| bin | e | a | a − e | ln(a / e) | katkı |
|---|---|---|---|---|---|
| 1 | 0,20 | 0,10 | −0,10 | −0,693 | 0,0693 |
| 2 | 0,20 | 0,15 | −0,05 | −0,288 | 0,0144 |
| 3 | 0,20 | 0,20 | 0 | 0 | 0 |
| 4 | 0,20 | 0,25 | +0,05 | +0,223 | 0,0112 |
| 5 | 0,20 | 0,30 | +0,10 | +0,405 | 0,0405 |
| | | | | **PSI** | **0,135** |

0,135, 0,10–0,25 aralığında: "izle". Müşteriler yüksek binlere doğru kaymış; henüz alarm değil ama takip edilmeli.

### CSI (Characteristic Stability Index)

**CSI**, aynı formülün her bir feature'a ayrı ayrı uygulanmasıdır. PSI genellikle modelin **skoruna**, CSI ise **girdilere** uygulanır. Skorun PSI'ı yükseldiğinde CSI tablosu "hangi feature değişti?" sorusunu cevaplar.

| feature | CSI |
|---|---|
| age | 0,03 |
| income | 0,04 |
| debt_to_income | **0,61** |
| num_accounts | 0,02 |

Bu tabloda sorun açıkça `debt_to_income`'da: yukarıdaki "tanımı sessizce değişen feature" örneği tam olarak böyle görünür.

### KS (Kolmogorov-Smirnov) istatistiği

**KS**, iki dağılımın kümülatif dağılım fonksiyonları (CDF) arasındaki **en büyük dikey mesafedir**: $D = \max_x |F_{ref}(x) - F_{canlı}(x)|$. Bin seçmek gerekmez.

**Örnek:** Kredi skorunda referans müşterilerin %40'ının skoru 580'in altında; canlıda bu oran %55. Başka hiçbir noktada fark bundan büyük değilse D = 0,15.

- H0: iki örnek aynı dağılımdan geliyor. H1: farklı dağılımlardan geliyor.
- Dikkat: Çok büyük örneklerde KS testi en küçük farkı bile "anlamlı" bulur. 50.000 satırda D = 0,01 bile p < 0,05 verebilir. Bu yüzden pratikte p-değerine değil, D'nin büyüklüğüne bakılır (ör. D > 0,1 ise incele).

### Jensen-Shannon divergence

**JS divergence**, iki dağılım arasındaki farkı ölçen, **simetrik** ve 0 ile 1 arasında (log tabanı 2 ile) sınırlı bir ölçüdür:

$$JS(P, Q) = \tfrac{1}{2}KL(P\,\|\,M) + \tfrac{1}{2}KL(Q\,\|\,M), \qquad M = \tfrac{1}{2}(P+Q)$$

- $P$, $Q$: karşılaştırılan iki dağılım (ör. eğitim ve canlı veri); $M$: ikisinin ortalaması.
- $KL(P\,\|\,M)$: Kullback-Leibler divergence, $P$'nin $M$'den ne kadar farklı olduğu.

PSI'a benzer, ama bir bin boş olduğunda sonsuza gitmez ve iki yöne simetriktir. 0 aynı dağılım, 1 hiç örtüşmeyen dağılımlar demektir. Bkz. [Bilgi teorisi](#bilgi-teorisi).

| ölçü | ne için | artı | dikkat |
|---|---|---|---|
| PSI / CSI | skor ve feature'lar, bankacılık standardı | yorumlaması kolay eşikler | bin seçimine bağlı |
| KS | sürekli feature'lar | bin gerekmez | büyük örnekte p-değeri yanıltır |
| JS | her tür dağılım | simetrik, sınırlı | eşik konusunda standart yok |
| ki-kare | kategorik, eksik / sıfır oranları | klasik test | büyük örnekte her farkı anlamlı bulur |

<!-- sim:psilab -->

## 6. Yeniden eğitim (retraining)

Drift görüldüğünde her zaman yeniden eğitmek gerekmez. Önce sebebi bul:

| sebep | doğru tepki |
|---|---|
| veri hatası (tanım değişikliği, bozuk kaynak) | **yeniden eğitme**, veriyi düzelt; yanlış veriyle eğitmek hatayı kalıcı yapar |
| gerçek data drift, performans iyi | izlemeye devam et |
| gerçek drift, performans düşüyor | yeniden eğit |
| geçici olay (TV reklamı, bayram) | not al, eşikleri o dönem için ayarla |

**Ne zaman:** takvime bağlı (ör. her ay), tetiklemeli (PSI > 0,25 ya da performans eşiğin altında) ya da ikisi birlikte. Bkz. [MLOps](#mlops) olgunluk seviyeleri.

**Hangi veriyle:** kayan pencere (son 12 ay: yeni dünyaya hızlı uyum) ya da genişleyen pencere (bütün geçmiş: daha kararlı ama eski dünyayı da öğrenir).

**Nasıl çıkar:** Yeni model (challenger) canlıdaki modelle (champion) aynı güncel test verisinde karşılaştırılır; iyi ise shadow ya da canary ile çıkar (bkz. [Deployment](#deployment)).

## 7. Problemler: nasıl fark edilir, nasıl çözülür?

**1. Feature tanımı sessizce değişti.**
- *Nasıl fark edilir:* O feature'ın CSI'ı birden çok yüksek; ortalaması bir gecede katlarca değişti.
- *Çözüm:* Feature'lar için data contract, kaynak değişikliklerinde haber verme süreci, günlük CSI alarmı.
- *Örnek:* `debt_to_income` CSI'ı 0,61 çıktı; gelirin yıllık kullanılmaya başlandığı bulundu, tanım geri alındı.

**2. Üçüncü taraf veri değişti.**
- *Nasıl fark edilir:* Dış kaynaktan gelen feature'ın aralığı değişti (0–1000 yerine 0–100) ya da eksik oranı arttı.
- *Çözüm:* Dış veriler için aralık ve şema testleri; sağlayıcıyla sürüm anlaşması.
- *Örnek:* Büro skoru ölçek değiştirince bütün müşteriler "riskli" görünmeye başladı; aralık testi ilk gün yakaladı.

**3. Dünya değişti (concept drift).**
- *Nasıl fark edilir:* Girdiler pek değişmedi, ama etiketler geldikçe performans düşüyor.
- *Çözüm:* Düzenli geriye dönük performans incelemesi, yeni dönem verisiyle yeniden eğitim.
- *Örnek:* Faizler yükselince aynı profildeki müşterilerin temerrüt oranı arttı; model son 12 ayla yeniden eğitildi.

**4. Yanlış alarm yağmuru.**
- *Nasıl fark edilir:* Her gün onlarca drift alarmı geliyor ve kimse bakmıyor.
- *Çözüm:* p-değeri yerine etki büyüklüğü (PSI, D) eşikleri; sadece önemli feature'lar için alarm; beklenen olayları (kampanya, bayram) takvime işlemek.
- *Örnek:* KS p-değeri alarmları büyük örnek yüzünden sürekli çalıyordu; PSI > 0,25 eşiğine geçilince haftalık alarm sayısı 40'tan 2'ye indi.

**5. Etiketler çok geç geliyor.**
- *Nasıl fark edilir:* Performans grafiği aylar önce bitiyor.
- *Çözüm:* Erken vekil etiket (ilk 3 ayda gecikme), veri ve skor drift'ini erken uyarı olarak kullanmak, çeyreklik geriye dönük inceleme.
- *Örnek:* Kredi modelinde 12 aylık temerrüt yerine "ilk 90 günde 30+ gün gecikme" vekil etiketi izlendi.

## 8. Python ile

```python
import numpy as np
from scipy.stats import ks_2samp, chi2_contingency
from scipy.spatial.distance import jensenshannon

def psi(reference, live, bins=10, eps=1e-4):
    """Referansın quantile'larıyla binning, sonra PSI."""
    cuts = np.quantile(reference, np.linspace(0, 1, bins + 1)[1:-1])
    e = np.bincount(np.searchsorted(cuts, reference, side="right"), minlength=bins) / len(reference)
    a = np.bincount(np.searchsorted(cuts, live, side="right"), minlength=bins) / len(live)
    e, a = np.clip(e, eps, None), np.clip(a, eps, None)
    return float(np.sum((a - e) * np.log(a / e))), e, a

rng = np.random.default_rng(0)
ref = rng.normal(600, 50, 5000)
live = rng.normal(615, 55, 2000)

value, e, a = psi(ref, live)
print(f"PSI = {value:.3f}")                          # 0,10–0,25 arası: izle
print(ks_2samp(ref, live))                           # D ve p-değeri
print("JS =", jensenshannon(e, a, base=2) ** 2)      # scipy karekökünü döndürür

# eksik oranı için ki-kare (elle örnekteki sayılar)
table = [[200, 9800], [175, 4825]]
chi2, p, dof, _ = chi2_contingency(table, correction=False)
print(f"chi2 = {chi2:.1f}, p = {p:.2g}")             # chi2 = 30.8

# config testi
def test_config(cfg, trained_features):
    assert set(cfg["features"]) <= set(trained_features), "config'te bilinmeyen feature"
    assert 0 < cfg["threshold"] < 1, "eşik 0 ile 1 arasında olmalı"
```

Evidently gibi kütüphaneler bu ölçüleri her feature için hesaplayıp hazır bir rapor üretir.

## 9. Sık yapılan hatalar

- **Sadece sistem metriklerini izlemek.** Servis ayakta ve hızlı olabilir, ama model yanlış tahmin ediyor olabilir.
- **Her drift'te yeniden eğitmek.** Veri hatası yüzünden olan drift'te yeniden eğitmek hatayı modele işler.
- **Büyük örnekte p-değerine güvenmek.** Milyonlarca satırda her fark "anlamlı" çıkar; etki büyüklüğüne bak.
- **Az veriyle çok bin kullanmak.** 200 satırı 20 bine bölmek, kayma olmasa bile PSI'ı şişirir.
- **Config dosyasını test etmemek.** Bir eşik ya da feature adındaki yazım hatası, koddaki hata kadar zarar verir.
- **Etiketleri beklemeden performans hakkında karar vermek.** Data drift performans düşüşü demek değildir.

## Kendini test et

<details><summary>1. Referansta 4 bin %25'er; canlıda %20, %20, %25, %35. PSI kaç ve yorum nedir?</summary>

Katkılar: (0,20 − 0,25) × ln(0,8) = 0,0112; ikinci bin de 0,0112; üçüncü 0; dördüncü (0,35 − 0,25) × ln(1,4) = 0,1 × 0,336 = 0,0336. Toplam ≈ 0,056. 0,10'un altında: kararlı.
</details>

<details><summary>2. Skorun PSI'ı 0,31 çıktı. İlk ne yaparsın: modeli hemen yeniden eğitir misin?</summary>

Hayır. Önce CSI tablosuyla hangi feature'ın değiştiğine bakılır, sonra sebebi bulunur. Bir veri hatasıysa (tanım değişikliği, dış kaynak değişikliği) veri düzeltilir; yeniden eğitmek hatayı modele işlerdi. Gerçek bir değişimse ve performans da düşüyorsa yeniden eğitilir.
</details>

<details><summary>3. 2 milyon satırlık iki örnek arasında KS testi p = 0,001 verdi, D = 0,006. Alarm verilmeli mi?</summary>

Büyük ihtimalle hayır. Örnek çok büyük olduğu için çok küçük bir fark bile anlamlı çıkıyor; D = 0,006 pratikte önemsiz bir kayma. Karar p-değerine değil, D ya da PSI gibi etki büyüklüklerine ve iş etkisine göre verilir.
</details>

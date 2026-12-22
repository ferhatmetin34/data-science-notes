## Bu konu neden var?

Veri analizindeki en kötü hataların bazıları tamamen **doğru** veriden çıkar: yazım hatası yok, missing value yok, bug yok. Sayılar doğru, ama sonuç yanlış, çünkü sorun verinin **nasıl** oluştuğunda: kimler dahil edildi, kimler dışarıda kaldı, hangi gruplar birbirine karıştırıldı, neyi neyle karşılaştırdık.

Bu tuzakların isimleri var. Onları bir kez öğrenince her yerde görmeye başlarsın: haber manşetlerinde, dashboard'larda ve kendi modellerinde. Aşağıdaki her biri, nasıl fark edileceği ve nasıl düzeltileceğiyle birlikte geliyor.

> **Gerçek hayatta:** Bir banka, geçmiş kredileri üzerinde bir kredi riski modeli eğitiyor. Model testte harika çalışıyor ama production'da çok fazla kötü başvuruyu onaylıyor. Sebep: training verisinde sadece bankanın geçmişte **onayladığı** müşteriler vardı. Eski sürecin reddettiği başvuranlar hiç kredi almadı, o yüzden sonuçları bilinmiyor. Model riskli başvuranların neye benzediğini hiç görmedi.

## Simpson paradoksu

**Her grubun içinde** geçerli olan bir ilişki, gruplar **birleştirilince** tersine dönebilir. Bu, üçüncü bir değişken (bir **confounder**) hem "nedeni" hem "sonucu" etkilediğinde ve grupların büyüklükleri karşılaştırdığın kategoriler arasında çok farklı olduğunda olur.

<!-- sim:simpson -->

**Çözümlü örnek.** Bir hastalık için iki tedavi. Doktorlar A tedavisini daha çok ağır vakalara veriyor:

| | A tedavisi | B tedavisi |
|---|---|---|
| Hafif hastalar | 93 / 100 = **%93** | 261 / 300 = **%87** |
| Ağır hastalar | 219 / 300 = **%73** | 69 / 100 = **%69** |
| **Toplam** | 312 / 400 = **%78** | 330 / 400 = **%82,5** |

A hafif hastalar için **de** ağır hastalar için **de** daha iyi, ama toplamda B daha iyi görünüyor. A'nın toplamı aşağı çekiliyor, çünkü hastalarının %75'i ağır; B'nin toplamı yukarı itiliyor, çünkü hastalarının %75'i hafif. Doğru cevap soruya bağlı: **belirli bir hasta için** (ağırlığını bildiğimiz), A daha iyi, yani ağırlık gruplarının içinde karşılaştır.

Aynı şey sürekli veride de olur: bütün insanlarda egzersiz ile kolesterol pozitif ilişkili, ama her yaş grubunun içinde ilişki negatif. İkisini de yaş belirliyor.

Gerçek vakalar: üniversitelerde cinsiyete göre kabul oranları (genelde bir cinsiyet dezavantajlı görünüyordu; her bölümün içinde değildi), iki beyzbol oyuncusunun iki sezondaki vuruş ortalamaları, iki hastanenin ölüm oranları (iyi hastane daha zor vakaları alır).

**Nasıl fark edilir:**
- "Karşılaştırdığım gruplar arasında başka ne farklı?" diye sor. Aday confounder'ları listele (yaş, hastalığın ağırlığı, bölge, zaman, segment).
- Karşılaştırmayı aday confounder'ın her seviyesinin **içinde** tekrarla (iki anahtarlı bir groupby ya da bir pivot).
- Grup büyüklüklerine bak: karşılaştırdığın kategoriler arasında çok dengesizler mi?

**Nasıl düzeltilir:**
- Grupların içinde karşılaştır (**stratify**) ve stratify edilmiş sonucu raporla.
- A ve B'yi, ikisinde de hafif ve ağır hasta oranı **aynıymış** gibi yeniden hesapla. Yarı yarıya olsaydı A: (93 + 73)/2 = %83, B: (87 + 69)/2 = %78. Buna **standardization** denir (z-score'a çevirmekle aynı adı taşır, ama başka bir işlemdir), ya da confounder'ı içeren bir regression.
- En iyisi: tasarımla ortadan kaldır, **randomization** (A/B test) ile confounder şans eseri dengelenir.
- Hangi değişkenlere göre düzeltme yapılacağına bir causal diagram ile karar ver. (Her üçüncü değişkene göre düzeltme yapılmamalı; bu causal inference bölümünde.)

## Survivorship bias

Sadece bir seçim sürecinden "sağ çıkan" vakalara bakıp **bütün** vakalar hakkında sonuç çıkarmak.

<!-- fig:survivor -->

Gündelik hâlleri:
- "Eski binalar sağlam yapılırmış": kötü yapılanlar çoktan yıkıldı.
- "Bu 10 başarılı startup'ın kurucularının hepsi üniversiteyi bırakmış": üniversiteyi bırakmış kurucuların binlerce başarısız startup'ı makalede yok.
- "Müşterilerimiz çok memnun (4,7/5)": mutsuz olanlar çoktan ayrıldı ve anketlere cevap vermiyor.
- 10 yıllık harika performansı olan yatırım fonları: kötü giden fonlar kapatıldı ve veritabanından düştü.

**ML'de:**
- Sadece onaylanmış krediler üzerinde eğitilen **kredi modelleri** (açılış örneği). Çözümün bir adı var: **reject inference**, yani reddedilenlerin ne yapacağını eldeki bilgiyle tahmin edip modele katmak.
- Sadece snapshot tarihinde hâlâ aktif olan müşteriler üzerinde eğitilen **churn modelleri**.
- Sadece hâlâ çalışan makinelerden gelen sensör verisiyle **predictive maintenance**.

**Nasıl fark edilir:** "bir satır bu veri setine nasıl girdi? Kim **giremedi**?" diye sor. Veri setini bütün popülasyonla karşılaştır (ör. bütün başvuranlar vs onaylananlar).

**Nasıl düzeltilir:** eksik grubun verisini topla (reddedilenler dahil bütün başvuranlar; ayrılanlar dahil gelmiş geçmiş bütün müşteriler); küçük randomized deneyler yap (sınırdaki başvuranların küçük, rastgele bir örneklemini onayla); ya da bu mümkün değilse sınırlamayı açıkça belirt ve hayatta kalan popülasyonun ötesine genelleme yapma.

## Berkson paradoksu

Veride sadece **iki** değişkene dayanan bir filtreden geçen vakalar varsa, bu iki değişken bütün popülasyonda bağımsız olsalar bile negatif ilişkili görünebilir.

<!-- fig:berkson -->

**Elle örnek.** 100 restoran var. Yemeğin iyi ya da kötü olması ile yerin iyi ya da kötü olması ilgisiz, yani her birleşimden 25 tane var. Hem yemeği hem yeri kötü olan 25'i kapanıyor. Kalanlarda yeri iyi olan 50 restoranın 25'inin yemeği iyi: %50. Yeri kötü olan 25 restoranın hepsinin yemeği iyi: %100. Kötü yer, iyi yemeğin işareti gibi görünüyor, oysa bunu kapanan restoranlar yarattı.

Gündelik hâlleri:
- "Yemeği en iyi restoranların yeri en kötü": kötü yer **ve** kötü yemek → kapandı. Hayatta kalanlarda kötü bir yer, iyi yemekle telafi edilmiş olmalı.
- Hastane verisi: iki hastalık hastane hastaları arasında negatif ilişkili görünür, çünkü ikisinden biri tek başına yatış için yeterlidir.
- "Çıktığım çekici insanlar daha az nazik": ya yeterince çekici **ya da** yeterince nazik biriyle çıkarsın.

**ML'de:** bir seçim adımından **sonra** toplanan training verisi (onaylanan başvurular, tıklayan kullanıcılar, sevk edilen hastalar) feature'lar arasında böyle sahte ilişkiler içerebilir. Model bunları öğrenir, ve genel popülasyonda geçerli değillerdir.

**Nasıl fark edilir:** veri seti değişkenlerin bir kombinasyonuna göre filtrelendiyse, o değişkenler arasındaki ilişkiye filtreden önce ve sonra bak (filtrelenmemiş verin varsa), ya da kâğıt üzerinde düşün.

**Nasıl düzeltilir:** mümkünse filtrelenmemiş popülasyonu analiz et; değilse seçim adımını açıkça modele kat. Seçimde kullanılan değişkenler arasındaki ilişki, neden-sonuç olarak yorumlanmamalı.

## Regression to the mean

Bir ölçümün rastgele bir bileşeni varsa, uç değerlerin ardından genellikle ortalamaya daha yakın değerler gelir, **hiçbir şey değişmeden**.

<!-- fig:regmean -->

Neden: bir uç skor genelde kısmen şans (gürültü) yüzünden uçtur. Bir sonraki ölçümde gerçek kısım kalır, ama şans yeniden çekilir ve genelde ortalamadır.

Gündelik hâlleri:
- "Kapak laneti": sporcular olağanüstü bir sezonun ardından dergi kapağına çıkar, ve sonraki sezon genelde daha zayıftır.
- Bir yönetici harika bir günün ardından över, kötü bir günün ardından azarlar, ve övgünün insanları kötüleştirdiğini, azarın iyileştirdiğini "öğrenir". İkisi de regression to the mean.
- Bir şehir, geçen yıl en çok kaza olan kavşaklara hız kamerası koyar. Gelecek yıl kazalar düşer, kısmen kameralar ne yaparsa yapsın.

**ML ve analitikte:**
- **En kötü performans gösteren** mağazaları, reklamları ya da şubeleri seçip bir müdahale uygulamak: zaten iyileşecekler.
- Model seçimi: 200 konfigürasyon içinde en iyi validation skoru alan model kısmen şanslıdır; test skoru genelde daha düşüktür.
- Geçen ayın harcamasına göre **en iyi** müşterileri yeniden ölçmek: gelecek ay harcamaları düşer.

**Nasıl fark edilir:** grup, şimdi takip ettiğin aynı (gürültülü) ölçüdeki uç bir değer **yüzünden** seçilmiş.

**Nasıl düzeltilir:** aynı şekilde seçilen ve müdahale almayan bir **kontrol grubu** kullan (ör. en kötü 100 mağazayı rastgele müdahale alan ve almayan olarak ikiye böl). Önce-sonra değil, müdahale-kontrol karşılaştır. Model seçimi için dokunulmamış son bir test set tut.

## Ecological fallacy

**Gruplar** hakkındaki verilerden (bölge, ülke, okul ortalamaları) **bireyler** hakkında sonuç çıkarmak.

- Kişi başı çikolata tüketimi yüksek ülkelerin kişi başı Nobel ödüllü sayısı daha fazla. Bu, çikolata yiyen **bir kişinin** Nobel kazanma olasılığının daha yüksek olduğu hakkında hiçbir şey söylemez.
- Göçmen nüfusu fazla olan ilçeler X partisine daha çok oy verdi. Bu, göçmenlerin X partisine oy verdiği anlamına gelmez (tersi bile olabilir: o ilçelerdeki göçmen olmayanlar X'e oy vermiş olabilir).
- Toplulaştırılmış verideki correlation'lar bireysel veridekilerden çoğu zaman çok daha **güçlüdür**, çünkü ortalama almak bireysel gürültüyü siler.

**ML'de:** toplulaştırılmış feature'larla (il ortalamaları) eğitip modeli bireysel kararlar için kullanmak; fairness'ı sadece grup seviyesinde değerlendirmek.

**Nasıl fark edilir:** analiz birimi (bölge, mağaza, okul) ile sonucun birimi (kişi, müşteri, öğrenci) farklı.

**Nasıl düzeltilir:** bireysel sonuçlar için bireysel veri kullan; sadece toplamlar varsa sonuçları toplam seviyesinde ifade et ("... olan ilçeler", "... olan insanlar" değil).

## Base rate neglect

Bir testi ya da tahmini yorumlarken bir şeyin ne kadar yaygın olduğunu (**base rate**, ya da **prior**) göz ardı etmek.

<!-- fig:baserate -->

Aynı hesabın formülü. Hastalık %1 sıklıkta (0,01), test hastaların %90'ını yakalıyor (0,90) ve sağlıklıların (0,99) %5'ine yanlışlıkla pozitif diyor (0,05). $P(\text{hasta} \mid +)$, testi pozitif çıkan birinin gerçekten hasta olma olasılığıdır:

$$P(\text{hasta} \mid +) = \frac{P(+ \mid \text{hasta})\,P(\text{hasta})}{P(+)} = \frac{0{,}90 \times 0{,}01}{0{,}90 \times 0{,}01 + 0{,}05 \times 0{,}99} = \frac{0{,}009}{0{,}0585} \approx \%15$$

**ML'de:** nadir sınıflarda **precision**'ın çökmesinin sebebi budur. %95 recall ve %2 false positive rate'i olan bir fraud modeli, %0,1'i fraud olan işlemlere uygulanınca her gerçek fraud için yaklaşık 21 meşru işlemi işaretler (precision ≈ %4,5). Model iyi; base rate düşük.

**Nasıl fark edilir:** biri bir testin "accuracy"sini ya da "sensitivity"sini base rate olmadan söylüyor; yeni bir popülasyonun yaygınlığı validation verisinden farklı.

**Nasıl düzeltilir:** sonucu her zaman **doğal frekanslarla** hesapla ("1.000 kişiden…"); precision'ı gerçek yaygınlıkta raporla; threshold'ları popülasyona göre ayarla; nadir olaylar için sadece ROC değil precision-recall eğrileri kullan.

## Bilinmesi gereken diğer bias'lar

| Bias | Nedir | Kısa örnek | Çözüm |
|---|---|---|---|
| **Sampling / selection bias** | Örneklem popülasyonu temsil etmiyor | İnternet kullanımı hakkında online bir anket | Rastgele örnekleme, ağırlıklandırma, bilinen popülasyon istatistikleriyle karşılaştırma |
| **Measurement bias** | Ölçüm süreci sistematik olarak kayık | Her zaman 1 kg fazla gösteren bir tartı; cevabı yönlendiren sorular | Kalibre et, altın standarda karşı doğrula |
| **Label bias** | Target etiketleri gerçeği değil geçmiş kararları yansıtıyor | Yanlı geçmiş değerlendirmelerden gelen "iyi çalışan" etiketleri | Etiketleri denetle, daha objektif sonuçlar kullan |
| **Look-ahead bias** | O anda mevcut olmayan bilgiyi kullanmak | Revize edilmiş ekonomik veriyle backtest | Her satırda yalnızca o tarihte bilinen değerleri kullan (point-in-time veri), zamana göre split et |
| **Confirmation bias** | Sadece hipotezi doğrulayan sonuçları aramak ve tutmak | Beklenen etki görününce analizi durdurmak | Analiz planını önceden kaydet, başkalarına gözden geçirt |
| **Omitted variable bias** | Eksik bir confounder, dahil edilen bir değişkenin etkisini çarpıtıyor | Dondurma boğulmaya "yol açıyor" | Confounder'ı dahil et ya da randomize et |

## Python

```python
import numpy as np
import pandas as pd

# Simpson paradoksu: toplam vs grupların içi
df = pd.DataFrame({
    "treatment": ["A"] * 400 + ["B"] * 400,
    "severity":  ["mild"] * 100 + ["severe"] * 300 + ["mild"] * 300 + ["severe"] * 100,
    "recovered": [1] * 93 + [0] * 7 + [1] * 219 + [0] * 81 + [1] * 261 + [0] * 39 + [1] * 69 + [0] * 31,
})
print(df.groupby("treatment").recovered.mean())                  # B daha iyi görünüyor
print(df.pivot_table(index="severity", columns="treatment", values="recovered"))  # ikisinde de A daha iyi

# Standardization: iki tedavi için aynı ağırlık karışımı
w = df.severity.value_counts(normalize=True)
rates = df.groupby(["treatment", "severity"]).recovered.mean().unstack()
print((rates * w).sum(axis=1))                                   # A > B

# Regression to the mean
rng = np.random.default_rng(0)
skill = rng.normal(60, 10, 10_000)
t1, t2 = skill + rng.normal(0, 8, 10_000), skill + rng.normal(0, 8, 10_000)
top = t1 >= np.quantile(t1, 0.9)
print(t1[top].mean(), t2[top].mean())                            # ör. 82 -> 74

# Doğal frekanslarla base rate
prev, sens, fpr, n = 0.001, 0.95, 0.02, 1_000_000
tp, fp = n * prev * sens, n * (1 - prev) * fpr
print(f"precision = {tp / (tp + fp):.3f}")                       # ~0.045
```

## Sık yapılan hatalar

- **Boyutları çok farklı gruplar karıştırılmışken toplam sayıya güvenmek.** Her zaman "hangi grupların içinde?" diye sor.
- **Sadece hayatta kalanlardan öğrenmek:** başarılı müşteriler, onaylanmış krediler, hâlâ çalışan makineler.
- **Uç değeri yüzünden seçilmiş bir gruptaki iyileşmeyi bir müdahaleye bağlamak.**
- **Grup ortalamalarını bireylere uygulamak.**
- **Sensitivity'yi ya da accuracy'yi base rate olmadan söylemek.**
- **"Garanti olsun" diye mevcut her değişkene göre düzeltme yapmak:** yanlış değişkene göre düzeltme yapmak (ör. tedavinin bir sonucu ya da bir seçim değişkeni) bias'ı gidermek yerine yaratabilir.

## Kendini test et

<details><summary><b>1. Şirket genelinde kadınların ortalama maaşı erkeklerinkinden %8 düşük. Her departmanda kadınlar erkeklerle aynı ya da biraz daha fazla kazanıyor. Bu nasıl mümkün, ve hangi sayı hangi soruya cevap veriyor?</b></summary>

Simpson paradoksu: kadınlar düşük maaşlı departmanlarda (ya da erkekler yüksek maaşlı departmanlarda) yoğunlaşmış. Departman içi karşılaştırma "aynı tür iş için insanlara farklı mı ödeniyor?" sorusuna cevap verir (burada: hayır). Şirket geneli fark "kadınlar bu şirkette sonuçta daha az mı kazanıyor?" sorusuna cevap verir (evet), ve başka bir soruya işaret eder: kadınlar yüksek maaşlı departmanlarda neden az temsil ediliyor (işe alım, terfi, iş ataması)? İki sayı da doğru; farklı sorulara cevap veriyorlar.
</details>

<details><summary><b>2. Bir perakende zinciri, geçen çeyrekte en az satan 20 mağazasına yeni bir eğitim programı uyguluyor. Sonraki çeyrekte satışları %12 artıyor. Program işe yarıyor mu? Neyi farklı yapardın?</b></summary>

Şart değil: mağazalar alışılmadık derecede kötü bir çeyrek geçirdikleri **için** seçildi, ve bunun bir kısmı kötü şanstı (hava, yerel olaylar, bir yol kapanması). Muhtemelen zaten iyileşeceklerdi (**regression to the mean**). Daha iyi tasarım: en az satan 40 mağazayı al, 20'sini rastgele programa, 20'sini programsız gruba ata, ve iki grubun sonraki çeyrekteki değişimini karşılaştır. Gruplar arasındaki fark programın etkisidir.
</details>

<details><summary><b>3. Bir churn modeli bugün aktif olan müşteriler üzerinde, geçmişlerinden gelen feature'lar ve ileriye dönük hesaplanan "sonraki 3 ay içinde ayrıldı" etiketiyle eğitiliyor. Bir iş arkadaşın "daha çok pozitif örnek olsun" diye geçen yıl ayrılan müşterileri, şu anki (son) feature değerleriyle training set'e eklemeyi öneriyor. Hangi tuzakları görüyorsun?</b></summary>

İki tuzak. Birincisi, orijinal kurulum sadece tek bir snapshot tarihinde aktif olan müşterileri içeriyorsa **survivorship bias** var; geçmişte ayrılanları eklemek doğru fikir, **ama** feature'ları son değerleriyle değil, **geçmiş bir snapshot tarihindeki** hâliyle (ör. ayrılmadan 3 ay önce) alınmalı. Son değerler ayrılmadan hemen önce ve sonra olanları içerir (düşen kullanım, iptal aramaları): bu **look-ahead bias / leakage**. Training satırlarını (snapshot tarihi, o tarihteki feature'lar, sonraki 3 ayın etiketi) olarak, birçok snapshot tarihi için, her tarihte aktif olan bütün müşterilerle kur.
</details>

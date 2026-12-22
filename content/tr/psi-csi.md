## Bu konu neden var?

Bir banka, 2024 yılındaki müşterilerle bir kredi skor modeli eğitti. Model 2026'da hâlâ çalışıyor. Ama bu sırada faizler değişti, banka yeni bir şehirde şube açtı, mobil uygulamadan başvuru kolaylaştı. Bugün başvuran insanlar, modelin eğitimde gördüğü insanlara hâlâ benziyor mu?

Bu soruyu sormak için gerçek sonucu (müşterinin krediyi ödeyip ödemediğini) beklemek gerekmez; bu sonuç aylar sonra gelir. Sadece **girdilerin ve skorun dağılımına** bakılır. Dağılım değişmişse model artık tanımadığı bir kitleye karar veriyor demektir. Bu değişime **population drift** (kitle kayması) denir.

**PSI (Population Stability Index)**, "bugünkü dağılım, eğitim dönemindeki dağılımdan ne kadar farklı?" sorusunu tek bir sayıyla cevaplar. Bankacılıkta en yaygın drift ölçüsüdür; düzenleyiciler ve model doğrulama ekipleri her ay bu sayıya bakar. **CSI (Characteristic Stability Index)** aynı hesabın her bir feature'a ayrı ayrı uygulanmasıdır.

> **Gerçek hayatta:** Bir kafe sabahları hep öğrencilere hizmet veriyor ve menüsünü onlara göre hazırlamış. Bir gün yanına büyük bir ofis binası açılıyor ve sabah gelenlerin yarısı çalışanlar oluyor. Kasadaki kişi müşterilerin yaş dağılımına bakarak bunu hemen fark eder; satışların düşmesini beklemesine gerek kalmaz. PSI, bu "müşteri profili değişti mi?" kontrolünün sayısal halidir.

Daha geniş resim, yani testler, izleme ve yeniden eğitme, [Testing, monitoring ve drift](#izleme) sayfasında anlatılıyor. Bu sayfa yalnızca PSI ve CSI'ı adım adım işliyor.

## PSI nasıl hesaplanır?

Fikir basit: değişkeni aralıklara (bin'lere) böl, her aralıkta eski ve yeni dönemin payını karşılaştır, farkları topla.

**Adımlar:**

1. **Referans dönemi seç.** Genellikle modelin eğitildiği veri ya da modelin canlıya çıktığı ilk aylar.
2. **Bin'leri referansa göre belirle.** En yaygın yol, referansı eşit kalabalıkta 10 parçaya bölmektir (quantile'lar), böylece her binde referansın %10'u olur. Bin sınırları bir kez belirlenir ve her ay aynı kalır.
3. **Her bindeki payları hesapla.** $e_i$: referansta o bine düşenlerin payı (expected), $a_i$: canlı veride o bine düşenlerin payı (actual).
4. **Her bin için katkıyı bul ve topla.**

$$PSI = \sum_{i=1}^{B} (a_i - e_i)\,\ln\frac{a_i}{e_i}$$

- $B$: bin sayısı; $i$: bin numarası.
- $e_i$: referans verisinde $i$. bine düşen pay (0 ile 1 arasında).
- $a_i$: canlı veride $i$. bine düşen pay.
- $\ln$: doğal logaritma.

Her terim sıfır ya da pozitiftir. Canlı pay referanstan büyükse $(a_i - e_i)$ de $\ln(a_i/e_i)$ de pozitiftir; küçükse ikisi de negatiftir ve çarpımları yine pozitif olur. Bu yüzden PSI hiçbir zaman negatif çıkmaz ve iki dağılım aynıysa tam sıfırdır.

**Neden sadece farkları toplamıyoruz?** Çünkü payların toplamı her iki dönemde de 1'dir; bir binde artan pay mutlaka başka bir binde azalır. $(a_i - e_i)$'leri doğrudan toplarsak sonuç her zaman sıfır çıkar. $\ln(a_i/e_i)$ ile çarpmak her farkı pozitife çevirir ve **oransal** değişimi ödüllendirir: %1'den %3'e çıkan bir bin, %30'dan %32'ye çıkan bir binden çok daha fazla katkı verir, çünkü birincisinde o grubun büyüklüğü üç katına çıkmıştır.

### Elle çözülmüş örnek

Bir kredi modelinin skorlarını 5 bine böldük. Referansta 1.000 başvuru vardı ve her bine 200 başvuru (yani %20) düşüyordu. Bu ay 800 başvuru geldi.

| Bin (skor aralığı) | Referans adet | $e$ | Bu ay adet | $a$ | $a - e$ | $\ln(a/e)$ | Katkı |
|---|---|---|---|---|---|---|---|
| 1 (en düşük skor) | 200 | 0,20 | 80 | 0,10 | −0,10 | −0,693 | 0,0693 |
| 2 | 200 | 0,20 | 120 | 0,15 | −0,05 | −0,288 | 0,0144 |
| 3 | 200 | 0,20 | 160 | 0,20 | 0 | 0 | 0 |
| 4 | 200 | 0,20 | 200 | 0,25 | +0,05 | +0,223 | 0,0112 |
| 5 (en yüksek skor) | 200 | 0,20 | 240 | 0,30 | +0,10 | +0,405 | 0,0405 |
| **Toplam** | 1.000 | 1 | 800 | 1 | 0 | | **0,135** |

Örneğin 1. bin için: $a = 80/800 = 0,10$; $(0,10 - 0,20) \times \ln(0,10/0,20) = (-0,10) \times (-0,693) = 0,0693$.

$a - e$ sütununun toplamının sıfır olduğuna dikkat et; az önce anlatılan nokta budur. PSI = 0,135 çıktı: başvuranlar yüksek skorlara doğru kaymış. En büyük katkı 1. binden geliyor, çünkü düşük skorlu başvuruların payı yarıya inmiş.

### Eşikler nasıl okunur?

| PSI | Yaygın yorum | Ne yapılır? |
|---|---|---|
| 0,10'un altı | Kararlı | Bir şey yapmaya gerek yok |
| 0,10–0,25 | Orta düzeyde kayma | İzle, CSI tablosuna bak, nedenini araştır |
| 0,25'in üstü | Ciddi kayma | Modeli incele, performansı kontrol et, gerekirse yeniden eğit |

Örnekteki 0,135 "izle" bölgesinde. Bu eşikler yaygın bir sektör alışkanlığıdır, istatistiksel bir kural değildir. Aşağıda göreceğimiz gibi, örneklem küçükse hiçbir şey değişmeden de bu eşikler aşılabilir.

## Kategorik değişkenlerde PSI

Kategorik bir değişkende bin'leri kategoriler oluşturur; başka bir şey değişmez.

**Örnek:** Başvuruların geldiği kanal. Referansta %50 şube, %30 internet, %20 mobil. Bu ay %30 şube, %35 internet, %35 mobil.

| Kanal | $e$ | $a$ | $a - e$ | $\ln(a/e)$ | Katkı |
|---|---|---|---|---|---|
| Şube | 0,50 | 0,30 | −0,20 | −0,511 | 0,102 |
| İnternet | 0,30 | 0,35 | +0,05 | +0,154 | 0,008 |
| Mobil | 0,20 | 0,35 | +0,15 | +0,560 | 0,084 |
| **Toplam** | | | | | **0,194** |

PSI = 0,194: "izle". Kanal dağılımı belirgin biçimde mobile kaymış. Mobil başvuranlar daha genç ve daha az kredi geçmişine sahip olabilir; bu yüzden modelin bu gruptaki başarısını ayrıca kontrol etmek gerekir.

## CSI: hangi feature değişti?

PSI genellikle modelin **skoruna** uygulanır. Skorun PSI'ı yükseldiğinde ilk soru şudur: "Bunu hangi girdi yaptı?" **CSI**, aynı formülü her feature'a ayrı ayrı uygular ve bu soruyu cevaplar.

| Feature | CSI |
|---|---|
| age | 0,03 |
| income | 0,04 |
| debt_to_income | **0,61** |
| num_accounts | 0,02 |

Sorun açıkça `debt_to_income`'da. Bu kadar büyük bir değer çoğu zaman dünyadaki gerçek bir değişimden değil, **veri hatasından** gelir. Örneğin borç/gelir oranını hesaplayan ekip, aylık gelir yerine yıllık geliri kullanmaya başlamış olabilir; feature'ın değeri bir gecede 12'de 1'ine düşer. Modelin kodu aynıdır, ama feature'ın anlamı sessizce değişmiştir.

**CSI'ın bin'leri nasıl kaydığını göstermesi.** CSI tek başına "değişti" der; nasıl değiştiğini görmek için katkı tablosuna bakılır. Hangi binlerin pay kaybettiğini, hangilerinin pay kazandığını görmek nedeni bulmayı kolaylaştırır: değerlerin hepsi tek bir uca kaydıysa birim ya da tanım değişmiştir, belli bir değerde yığılma varsa eksik değerler bir sabitle doldurulmaya başlamıştır.

## PSI ve KL divergence

PSI aslında bilinen bir ölçünün iki yönlü halidir. [Bilgi teorisi](#bilgi-teorisi) sayfasındaki KL divergence ile yazılırsa:

$$PSI = KL(a\,\|\,e) + KL(e\,\|\,a)$$

- $KL(a\,\|\,e) = \sum_i a_i \ln(a_i/e_i)$: canlı dağılımın referanstan ne kadar farklı olduğu.
- $KL(e\,\|\,a) = \sum_i e_i \ln(e_i/a_i)$: aynı farkın ters yönden ölçülmesi.

KL tek başına simetrik değildir; PSI iki yönü topladığı için **simetriktir**: referansla canlının yerini değiştirmek sonucu değiştirmez. Aynı nedenle boş bir bin PSI'ı sonsuza götürür: $a_i = 0$ ise $\ln 0$ tanımsızdır. Bu yüzden uygulamada boş binlere 0,0001 gibi küçük bir pay verilir.

## Dikkat: küçük örneklemde PSI kendi kendine büyür

PSI, iki dönemin payları arasındaki farkı ölçer. Ama paylar örneklemden hesaplandığı için, **dağılım hiç değişmese bile** rastgele dalgalanır ve PSI sıfır çıkmaz. Bu gürültünün ortalama büyüklüğü yaklaşık olarak şudur:

$$\text{Gürültüden beklenen PSI} \approx (B - 1)\left(\frac{1}{n} + \frac{1}{m}\right)$$

- $B$: bin sayısı; $n$: referanstaki gözlem sayısı; $m$: canlı dönemdeki gözlem sayısı.

**Elle hesap:** 10 bin, 5.000 referans, ayda 200 başvuru: $9 \times (1/5.000 + 1/200) = 9 \times 0,0052 = 0,047$. Yani hiçbir şey değişmeden de ortalama PSI 0,047 çıkar. Ayda yalnızca 100 başvuru varsa: $9 \times (0,0002 + 0,01) = 0,092$, neredeyse 0,10 eşiği.

Simülasyonla kontrol ettiğimizde (dağılım hiç değişmeden, binlerce ay tekrar), şu sonuçlar çıkıyor:

| Referans | Aylık başvuru | Bin | Ortalama PSI | Yanlışlıkla "izle" diyen ay oranı |
|---|---|---|---|---|
| 5.000 | 5.000 | 10 | 0,004 | %0 |
| 5.000 | 1.000 | 10 | 0,011 | %0 |
| 5.000 | 200 | 10 | 0,047 | %3 |
| 5.000 | 200 | 20 | 0,105 | **%51** |
| 5.000 | 100 | 10 | 0,098 | **%41** |
| 100 | 100 | 10 | 0,189 | **%84** |

Son satırlar önemli: az veriyle ve çok bin'le çalışan bir ekip, model hiç değişmediği halde ayların yarısında alarm görür. Bir süre sonra herkes alarmlara bakmayı bırakır; gerçek bir kayma geldiğinde de fark edilmez.

**Ne yapılır?**
- Ayda az gözlem varsa bin sayısını azalt (5 bin) ya da birkaç ayı birleştirip bak.
- Eşiği sabit 0,10 almak yerine gürültü seviyesine göre seç. Kaba bir yol: yukarıdaki formülün 3-4 katının altındaki değerleri gürültü say.
- Daha sağlam yol: "hiç değişim yok" varsayımıyla referanstan çok sayıda rastgele örnek çek, her birinin PSI'ını hesapla ve bu değerlerin %95'lik noktasını eşik olarak kullan. Aşağıdaki simülasyon tam olarak bunu yapıyor.

## Simulation: değişim yokken PSI ne kadar oynar?

<!-- sim -->

## Problemler: nasıl fark edilir, nasıl çözülür?

| Problem | Nasıl fark edilir? | Nasıl çözülür? |
|---|---|---|
| **Küçük örneklemde yanlış alarm** | PSI ay ay 0,05 ile 0,15 arasında zıplıyor, ama model performansı değişmiyor | Bin sayısını azalt, ayları birleştir, eşiği gürültü seviyesine göre seç |
| **Bin seçimi sonucu değiştiriyor** | Aynı veriyle 5 bin 0,08, 20 bin 0,16 veriyor | Bin sınırlarını referansta bir kez belirle ve hep aynı tanımla raporla; farklı dönemleri farklı binlerle karşılaştırma |
| **Boş bin** | PSI aniden çok büyük (ör. 5) ya da sonsuz çıkıyor | Boş binlere küçük bir pay (0,0001) ver ya da komşu binlerle birleştir |
| **Uç değerler değişti ama PSI düşük** | Birkaç kayıtta gelir yanlışlıkla 1.000 ile çarpılmış; bu kayıtlar zaten en üst bindeydi, bu yüzden paylar ve PSI değişmedi | PSI'ın yanında en küçük ve en büyük değeri, %1 ve %99 noktalarını ve eksik oranını da izle |
| **PSI yüksek ama sorun yok** | Mevsimsel bir değişim (ör. yılbaşı alışverişi) her yıl aynı dönemde PSI'ı yükseltiyor | Referansı aynı mevsimden seç ya da bu dönemi önceden bilinen bir istisna olarak not et |
| **Skor kararlı ama model bozuldu** | PSI düşük, ama birkaç ay sonra gelen gerçek sonuçlarda hata artmış | PSI yalnızca girdileri izler; X ile y arasındaki ilişkinin değişmesini (concept drift) göremez. Gerçek sonuçlar gelince performansı da ölç |

## Python ile

```python
import numpy as np

def psi(ref, live, bins=10, eps=1e-4):
    """Referansın quantile'larıyla bin'le, PSI'ı ve her binin katkısını döndür."""
    cuts = np.quantile(ref, np.linspace(0, 1, bins + 1)[1:-1])
    e = np.bincount(np.searchsorted(cuts, ref), minlength=bins) / len(ref)
    a = np.bincount(np.searchsorted(cuts, live), minlength=bins) / len(live)
    e, a = np.maximum(e, eps), np.maximum(a, eps)
    contrib = (a - e) * np.log(a / e)
    return contrib.sum(), contrib

# Elle örnek: 5 bin, adetlerden paylar
e = np.array([200, 200, 200, 200, 200]) / 1000
a = np.array([80, 120, 160, 200, 240]) / 800
print(((a - e) * np.log(a / e)).sum())              # 0.135

# Kategorik örnek: kanal payları
e = np.array([0.50, 0.30, 0.20]); a = np.array([0.30, 0.35, 0.35])
print(((a - e) * np.log(a / e)).sum())              # 0.194

# Gürültü eşiği: değişim yokken PSI'ın %95'lik noktası
rng = np.random.default_rng(0)
ref = rng.normal(600, 50, 5000)
null = [psi(ref, rng.choice(ref, 200))[0] for _ in range(2000)]
print(np.mean(null), np.quantile(null, 0.95))       # ≈ 0.046 ve ≈ 0.087

# CSI: her feature için ayrı PSI
# csi = {col: psi(train[col], live[col])[0] for col in features}
```

## Sık yapılan hatalar

- **Bin sınırlarını her ay yeniden hesaplamak.** Bin'ler canlı veriye göre her ay yeniden kurulursa her ay %10'luk paylar çıkar ve PSI hep sıfıra yakın olur. *Nasıl fark edilir:* PSI hiç kıpırdamıyor. *Çözüm:* sınırları referansta bir kez belirle ve sakla.
- **PSI'ı tek başına bir karar ölçüsü saymak.** PSI "kitle değişti" der, "model bozuldu" demez. *Çözüm:* yüksek PSI'da önce CSI'a, sonra mümkünse gerçek sonuçlarla model performansına bak.
- **0,10 ve 0,25'i her durumda kullanmak.** Bu eşikler büyük örneklemler için konmuş alışkanlıklardır. *Çözüm:* aylık gözlem sayısı az ise gürültü seviyesini hesapla ve eşiği ona göre seç.
- **Eksik değerleri atmak.** Eksik oranının artması kendi başına önemli bir kaymadır. *Çözüm:* eksik değerleri ayrı bir bin olarak say.
- **Referansı çok eski tutmak.** Beş yıllık bir referansla her şey "değişmiş" görünür. *Çözüm:* model eğitim verisini referans al; model yeniden eğitildiğinde referansı da güncelle.

## Kendini test et

<details><summary><b>1. Bir binde referans payı %5, canlı payı %10. Başka bir binde referans %40, canlı %45. Hangisi PSI'a daha çok katkı verir?</b></summary>

Birincisi. İkisinde de fark 0,05, ama katkı farkın $\ln(a/e)$ ile çarpımıdır. Birincisinde $0,05 \times \ln 2 = 0,035$; ikincisinde $0,05 \times \ln(45/40) = 0,05 \times 0,118 = 0,006$. Küçük bir grubun iki katına çıkması, büyük bir grubun biraz büyümesinden çok daha önemli bir değişimdir.
</details>

<details><summary><b>2. Ayda 100 başvuru alan bir model için PSI 0,12 çıktı (10 bin). Hemen alarm vermeli misin?</b></summary>

Hayır. 10 bin ve 100 gözlemle, hiç değişim olmasa da ortalama PSI yaklaşık $9 \times (1/100) \approx 0,09$'dur ve ayların %40'ı kadarında 0,10 aşılır. 0,12 gürültüden ayırt edilemez. Bin sayısını azalt, birkaç ayı birleştir ya da eşiği gürültü dağılımına göre seç.
</details>

<details><summary><b>3. Skorun PSI'ı 0,30 çıktı. İlk ne yaparsın?</b></summary>

CSI tablosuna bakarak hangi feature'ın değiştiğini bulursun. Tek bir feature'da çok büyük bir CSI varsa önce veri hattını kontrol et: tanım, birim ya da kaynak değişmiş olabilir. Birçok feature birlikte kaymışsa kitle gerçekten değişmiştir; gerçek sonuçlar geldikçe performansı ölç ve gerekirse modeli yeniden eğit.
</details>

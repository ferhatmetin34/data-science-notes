## Bu konu neden önemli?

Bir hastane, bir banka ya da bir uygulama elindeki veriden istatistik yayınlamak ister: "Hastalarımızın yüzde kaçı diyabetli?", "Müşterilerimizin ortalama geliri ne?" Bu sayılar çok faydalıdır. Ama tek tek kişilerin bilgisini sızdırmamaları gerekir.

İlk akla gelen çözüm, isimleri silmektir. Ne yazık ki bu yetmez. Doğum tarihi, cinsiyet ve posta kodu gibi birkaç sıradan bilgi bir araya gelince insanların büyük çoğunluğunu tek başına tanımlar. İsmi silinmiş bir tablo başka bir tabloyla eşleştirilince kişiler yeniden bulunabilir.

**Differential privacy (DP)** farklı bir söz verir: "Bu veri setinde olsan da olmasan da, yayınlanan sonuç neredeyse aynı olur." Senin verin sonucu fark edilir biçimde değiştirmiyorsa, sonuca bakan kimse senin hakkında bir şey öğrenemez. Bunu sağlamak için cevaba bilerek, ölçülü bir **gürültü** eklenir.

> **Gerçek hayatta:** Telefon üreticileri, kullanıcıların en çok hangi emojileri yazdığını ya da hangi yeni kelimeleri kullandığını öğrenmek ister. Bunu, her telefonun veriyi göndermeden önce kendi üzerinde gürültüyle karıştırmasıyla yaparlar. Şirket milyonlarca telefondan doğru bir toplam görür, ama tek bir telefonun gerçekte ne yazdığını bilemez. Bazı ülkelerin nüfus sayımı sonuçları da bu yöntemle korunarak yayınlanıyor.

## Neden "isimleri silmek" ya da "sadece toplam yayınlamak" yetmez?

**Çözümlü örnek: fark saldırısı (differencing attack).** Bir şirket her ay "çalışanlarımızın ortalama maaşı" bilgisini yayınlıyor.

- Ocak: 100 çalışan, ortalama maaş **50.000 TL**.
- Şubat: tek bir yeni kişi işe giriyor. 101 çalışan, ortalama **50.300 TL**.

Toplam maaşlar:

- Ocak: 100 × 50.000 = 5.000.000 TL
- Şubat: 101 × 50.300 = 5.080.300 TL

Fark 5.080.300 − 5.000.000 = **80.300 TL**. Bu, yeni çalışanın maaşıdır. Sadece ortalama yayınlandı, hiçbir isim verilmedi, ama yine de bir kişinin maaşı ortaya çıktı.

Differential privacy tam olarak bu tür saldırıları engellemek için var: Şubat'taki sayıya gürültü eklenirse, iki ortalamanın farkı artık bir kişinin maaşını vermez.

## İlk fikir: yazı tura ile anket (randomized response)

Gürültü fikrinin en sade hali bir ankette görülür. "Hiç vergi kaçırdın mı?" gibi bir soruya insanlar dürüst cevap vermekten çekinir. Çözüm şu:

1. Herkes gizlice bir yazı tura atar.
2. **Yazı** gelirse soruya dürüst cevap verir.
3. **Tura** gelirse bir kez daha atar. İkinci atış yazıysa "evet", turaysa "hayır" der.

Bir kişinin "evet" demesi artık bir şey kanıtlamaz: bu cevap paradan da gelmiş olabilir. Ama binlerce kişinin cevabından gerçek oran hesaplanabilir.

**Çözümlü örnek.** 1000 kişiye soruyoruz ve 300 "evet" geliyor, yani gözlenen oran 0,30.

- İnsanların yarısı dürüst cevap verir. Gerçek oran $p$ ise bu gruptan gelen "evet"lerin payı $0{,}5 \times p$ olur.
- Diğer yarısı paraya uyar. Bu grubun da yarısı "evet" der, bu da toplamın $0{,}5 \times 0{,}5 = 0{,}25$'ine denk gelir.
- Yani gözlenen oran = $0{,}5p + 0{,}25$.
- $0{,}30 = 0{,}5p + 0{,}25$ → $p = (0{,}30 - 0{,}25) / 0{,}5 =$ **0,10**.

Sonuç: insanların yaklaşık %10'u vergi kaçırmış. Ama listedeki hiçbir "evet", o kişinin gerçekten vergi kaçırdığını göstermez.

<!-- fig:randresp -->

## Differential privacy ne söz veriyor?

Birbirinden tek bir kişiyle ayrılan iki veri seti düşün: biri sen dahil, biri sen hariç. DP'li bir yöntem bu iki veri setinde çalıştırıldığında, herhangi bir sonucu üretme olasılıkları birbirine çok yakın olmalıdır. Ne kadar yakın olacağını **ε (epsilon)** belirler:

$$\frac{P(\text{sonuç} \mid \text{sen varken})}{P(\text{sonuç} \mid \text{sen yokken})} \le e^{\varepsilon}$$

Formülü sade cümleyle söylersek: herhangi bir sonuç, sen veri setindeyken en fazla $e^{\varepsilon}$ kat daha olası (ya da daha az olası) olabilir.

| ε | $e^{\varepsilon}$ | Anlamı |
|---|---|---|
| 0,1 | 1,11 | Çok güçlü gizlilik: senin varlığın sonucu en fazla %11 değiştirir |
| 0,5 | 1,65 | Güçlü gizlilik |
| 1 | 2,72 | Orta düzey; birçok uygulama bu civarda |
| ln 3 ≈ 1,1 | 3 | Yukarıdaki yazı tura anketi |
| 10 | 22.026 | Zayıf: teoride güvence çok az kalır |

**Küçük ε = daha çok gürültü = daha güçlü gizlilik = daha az doğruluk.** Bu bir pazarlıktır; doğru ε'u veri sahibi ve kullanım amacı belirler.

## Laplace mechanism: sayısal bir cevaba gürültü eklemek

En yaygın yöntem: gerçek cevabı hesapla, üzerine **Laplace dağılımından** bir gürültü ekle, sonucu yayınla. Gürültünün büyüklüğü iki şeye bağlıdır:

- **Sensitivity (duyarlılık) Δ:** tek bir kişinin cevabı en fazla ne kadar değiştirebileceği. "Kaç kişi diyabetli?" sorusunda bir kişi sayıyı en fazla 1 değiştirir, yani Δ = 1.
- **ε:** istenen gizlilik düzeyi.

Gürültünün ölçeği $b = \Delta / \varepsilon$ olur. Laplace gürültüsünün standart sapması $\sqrt{2}\, b$'dir.

**Çözümlü örnek.** Gerçek cevap: 120 diyabetli hasta. Δ = 1, ε = 0,5 seçiyoruz.

- Ölçek: $b = 1 / 0{,}5 = 2$.
- Tipik hata: $\sqrt{2} \times 2 \approx 2{,}8$ kişi.
- Yayınlanan sayı genelde 117 ile 123 arasında bir yerde çıkar; örneğin **121,7**.

120 ile 121 arasındaki fark (yani senin varlığın) bu ±2,8'lik gürültünün içinde kaybolur. Ama hastanenin asıl öğrenmek istediği "yaklaşık 120 kişi" bilgisi korunur.

**Ortalamalar için kırpma (clipping).** "Ortalama maaş" sorusunda tek bir kişi, çok yüksek bir maaşla sonucu çok değiştirebilir; yani Δ sınırsızdır. Çözüm, değerleri önce bir üst sınıra kırpmaktır: örneğin her maaşı en fazla 200.000 TL kabul etmek. O zaman toplam maaşın duyarlılığı 200.000 TL olur ve gürültü buna göre ayarlanır.

<!-- sim:privlab -->

## Privacy budget: her soru gizlilikten bir parça harcar

Aynı soru tekrar tekrar sorulursa, gürültüler ortalama alınarak azaltılabilir. Simülasyonda soruyu 25 kez sorduğunda iki eğrinin nasıl ayrıştığını görebilirsin. Bu yüzden DP'nin önemli bir kuralı vardır:

- **Composition:** ε'ları $\varepsilon_1, \varepsilon_2, \dots$ olan sorular sorulursa, toplam gizlilik kaybı en fazla $\varepsilon_1 + \varepsilon_2 + \dots$ olur.
- Bu yüzden veri sahibi baştan bir **privacy budget** belirler, örneğin toplam ε = 1.

**Örnek:** Bütçe ε = 1. Analist 10 soru sormak istiyor.

- Her soruya ε = 0,1 düşer.
- Bir sayma sorusunda gürültü ölçeği $1 / 0{,}1 = 10$, tipik hata yaklaşık ±14 olur.
- Aynı bütçeyle tek bir soru sorulsaydı tipik hata ±1,4 olurdu.

Çok soru sormak, her cevabın daha gürültülü olması demektir. Bütçe bitince yeni soru cevaplanmaz.

İki işe yarar özellik daha:

- **Post-processing:** DP ile yayınlanmış bir sonuç üzerinde sonradan ne hesap yaparsan yap (yuvarlama, grafik çizme, model eğitme), gizlilik zayıflamaz.
- **Group privacy:** k kişilik bir grup (örneğin bir aile) için güvence $k \varepsilon$'a düşer. DP en iyi tek tek kişileri korur.

## Local ve central DP

| | Central DP | Local DP |
|---|---|---|
| Gürültü nerede eklenir? | Güvenilen bir sunucu gerçek veriyi toplar, gürültüyü cevaba ekler | Her kullanıcı veriyi göndermeden önce kendi cihazında gürültü ekler |
| Kime güvenmek gerekir? | Veriyi toplayan kuruma | Kimseye |
| Doğruluk | Yüksek (az gürültü yeter) | Düşük (çok kullanıcı gerekir) |
| Örnek | Nüfus sayımı istatistikleri, bir hastanenin araştırmacılara verdiği sayılar | Yazı tura anketi, telefonların emoji ve kelime istatistikleri |

## Makine öğrenmesinde DP: DP-SGD

Bir model eğitim verisini ezberleyebilir. Örneğin bir dil modeli, eğitim verisinde geçen bir kredi kartı numarasını aynen tekrar yazabilir. **DP-SGD**, eğitimi differential private yapar. Her adımda iki şey değişir:

1. **Her örneğin gradient'i kırpılır:** hiçbir tek örneğin etkisi bir sınırı (C) aşamaz.
2. **Toplanan gradient'e Gaussian gürültü eklenir.**

**Çözümlü örnek (C = 1).** Bir mini-batch'te 3 örnek var. Gradient'leri ve uzunlukları:

| Örnek | Gradient | Uzunluk | Kırpılmış hali |
|---|---|---|---|
| 1 | (0,6; 0,8) | 1,0 | (0,6; 0,8): zaten sınırda |
| 2 | (3,0; 4,0) | 5,0 | (0,6; 0,8): 5'e bölünerek 1'e indirildi |
| 3 | (0,3; −0,4) | 0,5 | (0,3; −0,4): değişmez |

- Kırpılmış toplam: (1,5; 1,2).
- Üstüne gürültü eklenir, örneğin standart sapması σ·C = 1,1 olan Gaussian gürültü.
- Sonra örnek sayısına bölünür ve normal bir SGD adımı atılır.

2. örnek alışılmadık derecede büyük bir gradient üretiyordu; belki de nadir bir kişiye ait. Kırpma, onun modeli tek başına sürüklemesini engelledi. Gürültü de kalan izleri örttü.

Bedeli: model genelde biraz daha düşük accuracy verir, özellikle **az örneği olan alt gruplarda**. Daha çok veri ve daha büyük batch bu kaybı azaltır.

## Python'da

```python
import numpy as np

# Laplace mechanism ile bir sayma sorusu
def dp_count(true_count, epsilon, sensitivity=1.0):
    b = sensitivity / epsilon
    return true_count + np.random.laplace(0, b)

print(dp_count(120, epsilon=0.5))         # ör. 121.7

# Kırpmalı ortalama: maaşlar en fazla 200.000 TL kabul edilir
def dp_mean(values, epsilon, upper=200_000):
    x = np.clip(values, 0, upper)
    eps_sum, eps_cnt = epsilon / 2, epsilon / 2           # bütçe iki soruya bölünür
    noisy_sum = x.sum() + np.random.laplace(0, upper / eps_sum)
    noisy_cnt = len(x) + np.random.laplace(0, 1 / eps_cnt)
    return noisy_sum / max(noisy_cnt, 1)

# Randomized response tahmini
answers = np.random.rand(1000) < 0.30     # gözlenen "evet"ler (örnek)
p_hat = (answers.mean() - 0.25) / 0.5

# Hazır kütüphaneler:
# diffprivlib (IBM): DP ile istatistik ve sklearn benzeri modeller
#   from diffprivlib.models import LogisticRegression; LogisticRegression(epsilon=1.0)
# Opacus (PyTorch): DP-SGD
#   from opacus import PrivacyEngine
#   model, optimizer, loader = PrivacyEngine().make_private(module=model, optimizer=optimizer,
#        data_loader=loader, noise_multiplier=1.1, max_grad_norm=1.0)
```

## ML'de nerede karşına çıkar

| Yer | DP fikri |
|---|---|
| **Sağlık ve finans verisiyle model eğitmek** | DP-SGD ile modelin tek tek kişileri ezberlemesini önlemek |
| **Federated learning** | Telefonlardan gelen güncellemelere gürültü eklemek; iki yöntem genelde birlikte kullanılır |
| **Analitik panelleri** | Kullanım istatistiklerini gürültüyle yayınlamak |
| **Sentetik veri** | DP ile üretilmiş sahte ama istatistik olarak benzer veri setleri |
| **Dil modelleri** | Eğitim verisindeki kişisel bilgilerin modelden geri çıkarılmasını önlemek |

## Problemler ve çözümleri

**1. ε çok büyük seçilmiş.**
- *Tespit:* ε = 20 gibi değerler; teoride güvence neredeyse hiç kalmaz.
- *Çözüm:* ε'u açıkça raporla ve makul bir aralıkta tut (genelde 0,1 ile 10). Doğruluk yetmiyorsa daha çok veri topla ya da daha az soru sor.
- *Örnek:* ε = 20 ile $e^{20}$ yaklaşık 485 milyondur; "sen varken" ve "sen yokken" sonuçları neredeyse sınırsız farklı olabilir.

**2. Bütçe takip edilmiyor.**
- *Tespit:* aynı veri setine sınırsız sayıda DP sorgusu yapılabiliyor.
- *Çözüm:* sorgu başına harcanan ε'u kaydeden bir "privacy accountant" kullan; bütçe dolunca dur.
- *Örnek:* her biri ε = 0,5 olan 40 sorgu, toplam ε = 20 eder.

**3. Duyarlılık sınırsız (kırpma yok).**
- *Tespit:* toplam veya ortalama gibi sorgularda değerlerin üst sınırı yok.
- *Çözüm:* önce makul bir aralığa kırp, sonra gürültü ekle.
- *Örnek:* tek bir milyarderin geliri, kırpma olmadan ortalama gelire eklenen gürültüyü işe yaramaz hale getirir.

**4. Küçük gruplar gürültüde kayboluyor.**
- *Tespit:* 15 kişilik bir alt grubun istatistiği anlamsız derecede oynak çıkıyor.
- *Çözüm:* küçük grupları birleştir, o gruba bütçeden daha büyük pay ayır ya da sonucu güven aralığıyla birlikte göster.
- *Örnek:* ±3 kişilik gürültü 1000 kişilik bir grupta önemsizdir, 15 kişilik bir grupta değildir.

**5. DP'yi kendi kodunla uygulamak.**
- *Tespit:* gürültü `random.random()` gibi basit fonksiyonlarla üretiliyor.
- *Çözüm:* denenmiş kütüphaneler kullan (diffprivlib, Opacus, OpenDP). Bilgisayardaki ondalık sayı hesabının küçük hataları bile DP güvencesini bozabilir.

## Sık yapılan hatalar

- **DP'yi "anonimleştirme" ile karıştırmak.** Anonimleştirme veriyi değiştirir; DP, verinin nasıl cevaplandığını kontrol eder.
- **DP'nin grup hakkındaki çıkarımları da engellediğini sanmak.** "Sigara içenlerde kanser daha sık" bilgisi DP ile de yayınlanabilir. DP, tek bir kişinin katılımının sonucu değiştirmemesini sağlar.
- **Tek bir ε değerinin her yerde yeterli olduğunu düşünmek.** Doğru değer, verinin hassasiyetine ve kaç soru sorulacağına bağlıdır.
- **Gürültülü sonucu "yanlış" sanmak.** Gürültünün büyüklüğü bilinir. Sonuç, güven aralığıyla birlikte doğru yorumlanabilir.

## Kendini test et

<details><summary><b>1. Bir sayma sorusunda ε = 0,25 kullanılıyor. Gürültünün ölçeği ve tipik hatası nedir?</b></summary>

Duyarlılık 1 olduğu için ölçek $b = 1 / 0{,}25 = 4$. Tipik hata (standart sapma) $\sqrt{2} \times 4 \approx 5{,}7$ kişidir.
</details>

<details><summary><b>2. Yazı tura anketinde 1000 kişiden 350 "evet" geldi. Gerçek oran yaklaşık nedir?</b></summary>

Gözlenen oran 0,35. Gerçek oran ≈ (0,35 − 0,25) / 0,5 = **0,20**, yani yaklaşık %20.
</details>

<details><summary><b>3. Toplam bütçe ε = 2. Biri 5 soru sormak istiyor. Her soruya ne kadar düşer ve bir sayma sorusunun gürültü ölçeği ne olur?</b></summary>

Her soruya ε = 2 / 5 = 0,4 düşer. Sayma sorusunda gürültü ölçeği 1 / 0,4 = 2,5 olur; tipik hata yaklaşık ±3,5.
</details>

## Neden bu konu?

Bir data projesinin en pahalı hatası yanlış modeli seçmek değil, **yanlış soruyu çözmek**tir. Üç ay emek verip mükemmel bir model kurarsın, sonra kimsenin o modelin çıktısıyla ne yapacağını bilmediği ortaya çıkar. Problem framing, belirsiz bir iş isteğini ölçülebilir, cevaplanabilir ve **eyleme dönüşebilir** bir data sorusuna çevirme sanatıdır.

> **Gerçek hayatta:** Bir hastaya doktor hemen ilaç yazmaz. Önce "şikâyetiniz ne, ne zamandan beri, neyi değiştirmek istiyorsunuz?" diye sorar. "Kendimi iyi hissetmiyorum" bir tanı değildir; "üç gündür 38,5 derece ateş" ölçülebilir bir başlangıçtır. Data projeleri de aynı şekilde: "müşteri memnuniyetini artıralım" bir problem değil, bir dilektir.

## Belirsiz istekten ölçülebilir hedefe

Örnek istek: *"Müşterilerimizi kaybediyoruz, bir şey yapalım."*

Bu cümleyi bir data sorusuna çevirmek için şu soruları sor:

| Soru | Bu örnekteki cevap |
|---|---|
| **Hangi karar** değişecek? | Hangi müşterilere indirim teklif edileceği |
| **Kim** karar veriyor, **ne zaman**? | CRM ekibi, her ayın başında |
| Karar anında **hangi bilgi** elimizde? | Geçen ayın sonuna kadarki kullanım ve fatura verisi |
| **Neyi** tahmin ediyoruz? | "Bu müşteri önümüzdeki 30 gün içinde aboneliğini iptal edecek mi?" (evet/hayır) |
| Başarıyı **nasıl** ölçeceğiz? | Kampanyanın net kârı: kurtarılan müşterilerin değeri eksi teklif maliyeti |
| **Hata** ne kadara mal oluyor? | Gereksiz teklif (FP): 100 TL. Kaçırılan müşteri (FN): 2.000 TL'lik gelir kaybı |
| Model olmadan **şu an** ne yapılıyor? | Sözleşmesi biten herkese teklif veriliyor |

Artık bir **binary classification** problemimiz, net bir **hedef değişkenimiz** (30 gün içinde iptal), bir **karar anı** ve bir **iş metric'imiz** (net kâr) var.

## Problem türünü seçmek

Aynı iş sorusu farklı şekillerde çerçevelenebilir. Seçim, kararın nasıl verileceğine bağlıdır.

| İş sorusu | Çerçeve | Çıktı |
|---|---|---|
| Kim ayrılacak? | Classification | Evet/hayır ya da olasılık |
| Müşteri ne zaman ayrılacak? | Survival analysis | Zamana bağlı risk |
| Gelecek ay kaç TL harcayacak? | Regression | Bir sayı |
| Kime önce ulaşmalıyız? | Ranking | Sıralı liste |
| Müşterilerimiz hangi gruplara ayrılıyor? | Clustering | Segmentler |
| İndirim teklifi işe yarıyor mu? | Causal inference / A/B test | Etki büyüklüğü |
| Teklif verirsem bu kişi kalır mı? | Uplift modeling | Kişiye özel etki |

Son satır önemlidir: "kim ayrılacak?" ile "kime teklif vermeliyiz?" **aynı soru değildir**. Zaten kalacak ya da ne yapsan da gidecek birine teklif vermek boşa harcamadır. Asıl değer, teklif sayesinde fikrini değiştirecek olanlardadır.

## Önce metric, sonra model

Model kurmadan önce üç tür metric'i yaz:

1. **İş metric'i (north star):** Gerçekte önemsediğimiz şey. Net kâr, kurtarılan gelir.
2. **Model metric'i:** Modeli eğitip karşılaştırmak için. Precision, recall, AUC, log loss.
3. **Guardrail metric'leri:** Bozulmaması gereken şeyler. Şikâyet oranı, müşteri başına teklif sayısı, belirli gruplara adalet.

Model metric'i iş metric'ine hizmet etmelidir. En yaygın tuzak, model metric'ini (özellikle accuracy'yi) hedefin kendisi sanmaktır.

Aşağıdaki simülasyonda bunu görebilirsin. Müşterilerin %95'i zaten kalıyor, yani "kimseye teklif verme" kuralı bile %95 accuracy alır. Ama kâr başka bir eşikte en yüksek.

<!-- sim:framing -->

**Elle örnek: eşiği paradan çıkarmak.** Müşteri değeri $V = 2.000$ TL, teklif maliyeti $C = 100$ TL, teklif ayrılacak bir müşteriyi $s = 0{,}3$ olasılıkla tutuyor.

- Bir müşteriye teklif verirsek beklenen kazanç: $P(\text{ayrılacak}) \cdot s \cdot V - C = P \cdot 600 - 100$.
- Bu sıfırdan büyükse teklif ver: $P > 100 / 600 \approx 0{,}17$.

Yani bir müşterinin ayrılma olasılığı **%17'nin üstündeyse** teklif kârlıdır, %50'nin değil. Doğru eşik, hatanın maliyetinden gelir. (Bunun için modelin olasılıkları iyi calibrated olmalıdır; Model evaluation bölümünde.)

## Baseline: önce aptal ama dürüst bir çözüm

Her projeye en basit çözümle başla ve onu ölç:

- **Hiçbir şey yapmamak** (bugünkü durum).
- **Basit kural:** "sözleşmesi bu ay bitenlere teklif ver", "son 30 günde 2'den fazla şikâyet edenlere teklif ver".
- **Tek feature'lı model** ya da logistic regression.

Karmaşık bir model ancak baseline'ı anlamlı şekilde geçerse değerlidir. Simülasyondaki "herkese teklif" stratejisi büyük zarar ettiriyor. Basit kural küçük bir kâr getiriyor. İyi bir model çok daha fazlasını getiriyor. Bu farkı göstermek, projenin değerini kanıtlamanın en net yoludur.

> **Gerçek hayatta:** Bir hava durumu uygulamasının "yarın yağmur var mı?" tahminini değerlendirirken ilk baseline "yarın da bugün gibi olacak"tır. Birçok şehirde bu basit kural şaşırtıcı derecede iyi çalışır. Bir tahmin modeli bunu geçemiyorsa, ne kadar karmaşık olursa olsun değeri yoktur.

## Ne zaman ML kullanmamalı?

ML her problemin cevabı değildir. Şu durumlarda dur ve düşün:

- **Kural zaten biliniyor ve sabit.** "Yaşı 18'in altındaysa kredi verme" bir yasa; öğrenmeye gerek yok.
- **Karar değişmeyecek.** Tahmin ne çıkarsa çıksın aynı şey yapılacaksa tahmin işe yaramaz.
- **Yeterli ve temsil edici veri yok.** 40 örnekle 200 feature'lı bir model kurulmaz.
- **Hata kabul edilemez ve açıklanamaz.** Bazı kararlar, açıklanabilir ve denetlenebilir bir kural gerektirir.
- **Basit bir analiz yeterli.** "Hangi şehirde satış düştü?" sorusunun cevabı bir SQL sorgusu ve bir grafiktir, model değil.

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. Karar anında olmayan bilgiyle tahmin (leakage, çerçeveden gelen).**
"Ayrılacak mı?" modeline "iptal çağrısı sayısı" feature'ını koymak: bu bilgi müşteri zaten ayrılırken oluşuyor.
- *Fark etme:* validation sonuçları inanılmaz iyi (AUC 0,99); en önemli feature hedefle neredeyse aynı şey; production'da performans çöküyor.
- *Çözüm:* her feature için "karar anında bu değer biliniyor muydu?" sorusunu sor; veriyi zaman çizgisine göre kes (feature'lar kesme tarihinden önce, hedef sonra); time-based validation.

**2. Yanlış birim (unit of analysis).**
Hedef "müşteri ayrılacak mı?" ama veri satır başına "fatura". Aynı müşteri hem train'de hem test'te.
- *Fark etme:* müşteri ID'leri train ve test'te tekrar ediyor; test skoru production'dan çok iyi.
- *Çözüm:* satır = karar verilen birim (müşteri) olsun; split'i müşteri bazında yap (group split).

**3. Proxy hedef, gerçek hedeften kopuyor.**
"Memnuniyet" ölçülemediği için "uygulamada geçirilen süre" optimize ediliyor. Sonra kullanıcıların aradığını bulamadığı için daha çok zaman geçirdiği anlaşılıyor.
- *Fark etme:* proxy metric artarken iş metric'i (gelir, tekrar alım, şikâyet) yerinde sayıyor ya da kötüleşiyor.
- *Çözüm:* proxy'yi gerçek hedefle düzenli karşılaştır; guardrail metric'leri ekle; mümkünse gerçek hedefi bir A/B test ile ölç.

**4. Tahmin var, eylem yok.**
Mükemmel bir "kim ayrılacak" listesi üretiliyor ama CRM ekibinin bütçesi ya da süreci yok.
- *Fark etme:* model çıktısı bir rapora gidiyor ve orada kalıyor; kimse "bu listeyle ne yaptınız?" sorusuna cevap veremiyor.
- *Çözüm:* projeye başlamadan önce eylemin sahibini ve sürecini belirle; küçük bir pilotla eylemin işe yarayıp yaramadığını test et.

**5. Feedback loop.**
Model "riskli" dediği müşterilere teklif veriyor, onlar kalıyor. Yeni veride bu müşteriler "kalmış" görünüyor ve model "bunlar riskli değilmiş" diye öğreniyor.
- *Fark etme:* her yeniden eğitmede modelin yüksek risk dediği gruplar küçülüyor; müdahale edilen ve edilmeyen müşteriler aynı veride karışık.
- *Çözüm:* müdahaleyi veriye kaydet; rastgele bir kontrol grubu (hiç teklif almayan küçük bir grup) tut; uplift modeling kullan.

## Sık yapılan hatalar

- **Veriye bakıp "burada ne bulabiliriz?" diye başlamak.** Önce karar ve soru, sonra veri.
- **Başarı kriterini proje bittikten sonra belirlemek.** Sonradan seçilen metric her zaman projeyi başarılı gösterir.
- **"En doğru model"i aramak.** Hedef en doğru model değil, en iyi karar.
- **Paydaşlarla bir kez konuşup kaybolmak.** Çerçeve proje boyunca birkaç kez sınanmalı.

## Kendini test et

<details><summary><b>1. Bir e-ticaret şirketi "iade oranlarını düşürmek" istiyor. Bunu ölçülebilir bir data sorusuna çevir.</b></summary>

Örnek: "Sipariş verildiği anda, bu siparişin 30 gün içinde iade edilme olasılığı nedir?" (classification). Karar: yüksek riskli siparişlerde ürün sayfasına beden rehberi göstermek ya da ödeme öncesi uyarı vermek. İş metric'i: iade maliyetindeki düşüş eksi kaybedilen satış. Guardrail: dönüşüm oranı düşmemeli.
</details>

<details><summary><b>2. Bir dolandırıcılık modelinde gereksiz engellenen işlem (FP) 5 TL'lik müşteri memnuniyetsizliğine, kaçırılan dolandırıcılık (FN) ortalama 1.000 TL kayba yol açıyor. Hangi olasılığın üstünde işlem engellenmeli?</b></summary>

Engelleme beklenen olarak $P \cdot 1.000$ kurtarır ve $(1 - P) \cdot 5$ maliyet getirir. $P \cdot 1.000 > (1-P) \cdot 5$ ise engelle: $P > 5 / 1.005 \approx 0{,}005$. Yani %0,5'ten yüksek risk bile engellemeye değer: eşik %50'den çok uzakta.
</details>

<details><summary><b>3. Bir model "hangi hastalar 30 gün içinde hastaneye geri yatacak" tahmininde %99 AUC veriyor. En önemli feature "taburcu sonrası kontrol randevusunun iptal edilmesi". Ne düşünürsün?</b></summary>

Leakage şüphesi. Randevu iptali çoğu zaman hasta zaten yeniden yatırıldığı için olur; bilgi karar anında (taburcu anında) yoktur. Bu feature'ı çıkar, veriyi taburcu tarihine göre kes ve modeli yeniden değerlendir.
</details>

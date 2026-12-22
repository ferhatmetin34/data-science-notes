## Neden bu konu?

Olasılıklar yeni bilgi geldikçe değişir. Bir müşteri sepete ürün eklediğinde satın alma olasılığı artar; bir test pozitif çıktığında hasta olma olasılığı artar. **Conditional probability** bu güncellemenin dilidir, **Bayes theorem** ise onun en güçlü aracıdır: "A olduğunda B'nin olasılığı"nı bildiğimizde "B olduğunda A'nın olasılığı"nı bulmamızı sağlar.

Bu konu, confusion matrix'ten Naive Bayes'e, fraud modellerinin düşük precision'ından A/B testlerine kadar sitenin birçok yerinin temelidir.

## Conditional probability: evreni daraltmak

$$P(A \mid B) = \frac{P(A \cap B)}{P(B)}$$

- $P(A \mid B)$: "B olduğu biliniyorken A'nın olasılığı" (dikey çizgi "bilindiğinde" diye okunur).
- $A \cap B$: A ve B'nin birlikte olması; $P(B)$: B'nin olasılığı, yani yeni evrenin büyüklüğü.

"B olduğunu biliyorsak A'nın olasılığı." Sezgisi şudur: B'nin dışındaki bütün sonuçları sil; artık evren sadece B'dir. Bu yeni evrende A'nın payı nedir?

**Elle örnek:** İki zar atıldı, birisi "toplam 8'den büyük ya da eşit" dedi (B). İlk zarın 6 olma olasılığı (A) nedir? B'de 15 sonuç var. Bunların 5'inde ilk zar 6: (6,2), (6,3), (6,4), (6,5), (6,6). $P(A \mid B) = 5/15 = 1/3$. Bilgi gelmeden önce bu olasılık 1/6 idi; "toplam büyük" bilgisi onu ikiye katladı.

> **Gerçek hayatta:** Bir alışveriş sitesine giren herkesin satın alma olasılığı %3 olsun. Ama sepete ürün ekleyenlerin satın alma olasılığı %25. "Sepete ekledi" bilgisi evreni daralttı: artık sadece sepete ekleyenlere bakıyoruz, ve onların arasında alıcıların payı çok daha büyük.

**Multiplication rule** aynı formülün tersidir:

$$P(A \cap B) = P(A \mid B)\,P(B) = P(B \mid A)\,P(A)$$

## Law of total probability: parçalara bölüp toplamak

Bir olayın olasılığını, onu farklı "yollar" üzerinden hesaplayıp toplayabiliriz:

$$P(B) = \sum_i P(B \mid A_i)\,P(A_i)$$

- $A_1, A_2, \dots$: olayın gerçekleşebileceği, birbirini dışlayan ve hepsi birlikte bütün durumları kapsayan yollar (ör. makineler).
- $P(A_i)$: her yolun payı; $P(B \mid A_i)$: o yoldan gidildiğinde B'nin olasılığı; $\sum_i$: bütün yolları topla.

**Elle örnek (fabrika):** Bir fabrikada üç makine var. A üretimin %50'sini yapıyor ve %1'i hatalı. B %30 ve %2 hatalı. C %20 ve %3 hatalı.

$$P(\text{hatalı}) = 0{,}5 \cdot 0{,}01 + 0{,}3 \cdot 0{,}02 + 0{,}2 \cdot 0{,}03 = 0{,}005 + 0{,}006 + 0{,}006 = 0{,}017$$

Ürünlerin %1,7'si hatalı.

## Bayes theorem: soruyu tersine çevirmek

Fabrikaya geri dönelim. Bir müşteri hatalı bir ürün getirdi. Hangi makineden çıkmış olma olasılığı en yüksek?

$$P(C \mid \text{hatalı}) = \frac{P(\text{hatalı} \mid C)\,P(C)}{P(\text{hatalı})} = \frac{0{,}006}{0{,}017} \approx \%35{,}3$$

Aynı şekilde A için %29,4, B için %35,3. C üretimin sadece %20'sini yapmasına rağmen, hatalı ürünlerin üçte birinden fazlası C'den geliyor.

Genel formül:

$$\underbrace{P(A \mid B)}_{\text{posterior}} = \frac{\overbrace{P(B \mid A)}^{\text{likelihood}}\;\overbrace{P(A)}^{\text{prior}}}{\underbrace{P(B)}_{\text{evidence}}}$$

- **Prior** $P(A)$: kanıtı görmeden önceki inanç (makinenin üretimdeki payı).
- **Likelihood** $P(B \mid A)$: A doğruysa bu kanıtı görme olasılığı (makinenin hata oranı).
- **Evidence** $P(B)$: kanıtın genel olasılığı (law of total probability ile).
- **Posterior** $P(A \mid B)$: kanıttan sonra güncellenmiş inanç.

## Doğal sıklıklarla Bayes: formül yerine say

Formül soyut gelir. Aynı hesabı 1.000 kişi düşünerek yapmak çok daha kolaydır. Nadir bir hastalık 1.000 kişide 1 kişide var. Test hastaların %99'unu yakalıyor ve sağlıklıların %1'ine yanlışlıkla pozitif diyor. Testin pozitif çıktı.

100.000 kişi düşün:

- 100 hasta → 99 pozitif (**TP**), 1 negatif (**FN**).
- 99.900 sağlıklı → 999 pozitif (**FP**), 98.901 negatif (**TN**).
- Pozitif çıkan: 99 + 999 = 1.098. Gerçekten hasta olan: 99.

$$P(\text{hasta} \mid +) = \frac{99}{1.098} \approx \mathbf{\%9}$$

%99 doğru bir test, ama pozitif sonuçların sadece %9'u gerçek! Sebebi: sağlıklı insan o kadar çok ki %1'lik hata bile gerçek vakalardan 10 kat fazla yanlış alarm üretiyor. Bu hataya **base rate fallacy** denir: prior'u (taban oranı) görmezden gelmek.

İkinci, bağımsız bir test de pozitif çıkarsa ne olur? Artık prior %9'dur (sadece ilk testte pozitif çıkanlara bakıyoruz). Aynı hesapla posterior yaklaşık **%91**'e çıkar. Bayes'in gücü budur: **bugünün posterior'u yarının prior'u olur.**

Aşağıda kendi sayılarınla dene. "İkinci test" düğmesine bas ve yanlış alarmların nasıl eridiğini gör.

<!-- sim:bayesgrid -->

> **Gerçek hayatta:** Bir bankanın dolandırıcılık modeli işlemlerin %0,1'inin dolandırıcılık olduğu bir ortamda çalışıyor. Model %95 sensitivity ve %99 specificity ile "çok iyi" görünüyor. Ama alarm veren her 100 işlemin sadece yaklaşık 9'u gerçek dolandırıcılık. Bu yüzden fraud ekipleri alarmları önce otomatik kurallarla, sonra insan incelemesiyle ikinci bir "teste" sokar.

### Çözümlü örnek: gürültülü bir kanal ve tekrar kodu

Bir verici bit gönderiyor; %40'ı 1. Kanal her biti 0,1 olasılıkla ters çeviriyor.
- **Total probability:** $P(1 \text{ alınması}) = 0,4 \times 0,9 + 0,6 \times 0,1 = 0,42$.
- **Bayes:** $P(1 \text{ gönderilmiş} \mid 1 \text{ alınmış}) = \dfrac{0,36}{0,42} \approx$ **0,857**. 1 gördükten sonra bile 0 gönderilmiş olma şansı %14.
- **Tekrar kodu:** her biti 3 kez gönder (1 → 111) ve çoğunluk oyuyla çöz. Bir çözme hatası 3'te en az 2 ters çevirme ister: 0,1 yerine $3(0,1)^2(0,9) + (0,1)^3 = $ **0,028**. Bedeli: 3 kat bant genişliği.

> **Gerçek hayatta:** Aynı matematik **ensemble**'ların neden çalıştığını açıklar: her biri %10 yanılan üç bağımsız classifier çoğunluk oyuyla sadece %2,8 yanılır. Püf noktası "bağımsız" kelimesi: aynı veriyle eğitilmiş modeller korele hatalar yapar, bu yüzden gerçek kazanç daha küçüktür. Bir veri setindeki gürültülü label'lar da bir "gürültülü kanal"dır ve confident learning onları bulmak için bu tür bir akıl yürütme kullanır.

## Bayes ML'de nerede?

| Nerede | Bayes'in rolü |
|---|---|
| Naive Bayes classifier | $P(\text{sınıf} \mid \text{kelimeler}) \propto P(\text{kelimeler} \mid \text{sınıf}) P(\text{sınıf})$ |
| Spam filtresi | "bedava" kelimesini görünce spam olasılığını güncelle |
| Precision ve base rate | Dengesiz veride precision'ın düşük çıkmasının sebebi |
| Bayesian A/B testing | "B'nin daha iyi olma olasılığı" |
| Bayesian ML | Parametreler hakkında prior ve posterior |

**Elle örnek (spam):** E-postaların %40'ı spam. "bedava" kelimesi spam'lerin %30'unda, normal e-postaların %1'inde geçiyor. "bedava" geçen bir e-postanın spam olma olasılığı:

$$P(\text{spam} \mid \text{bedava}) = \frac{0{,}3 \cdot 0{,}4}{0{,}3 \cdot 0{,}4 + 0{,}01 \cdot 0{,}6} = \frac{0{,}12}{0{,}126} \approx \%95$$

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. Base rate fallacy.**
- *Fark etme:* olay nadir (%1'in altında) ve bir testin ya da modelin "doğruluğu" tek başına sunuluyor.
- *Çözüm:* her zaman prevalence'ı (taban oranı) sor; 1.000 ya da 100.000 kişilik bir tablo kurup say; precision'ı (positive predictive value) ayrıca raporla.

**2. $P(A \mid B)$ ile $P(B \mid A)$'yı karıştırmak (prosecutor's fallacy).**
"Suçlu olsaydı bu kanıtın bulunma olasılığı %99, o hâlde suçlu olma olasılığı %99." Bunlar farklı sorulardır.
- *Fark etme:* cümlede "olasılık" geçiyor ama hangi şeyin hangi şart altında olduğu belirsiz.
- *Çözüm:* her zaman "neyin olasılığı, neyi bilerek?" diye açıkça yaz; Bayes ile çevir.

**3. Bağımlı testleri bağımsız sanmak.**
Aynı laboratuvarda, aynı örnekle ikinci kez yapılan test ilk testin hatasını tekrar edebilir.
- *Fark etme:* "ikinci test" aynı yöntem, aynı numune ya da aynı sistematik hata kaynağını kullanıyor.
- *Çözüm:* farklı bir yöntemle doğrula; bağımsızlık varsayılamıyorsa posterior'u daha temkinli yorumla.

**4. Prior'u veriden yanlış tahmin etmek.**
Bir hastanede ölçülen hastalık yaygınlığı (oraya zaten şikâyeti olanlar gelir) genel nüfustakinden çok yüksektir.
- *Fark etme:* prior'un hangi popülasyondan geldiği belirsiz.
- *Çözüm:* modelin kullanılacağı popülasyonun prevalence'ını kullan; gerekirse eşiği ve olasılıkları ona göre yeniden kalibre et.

## Python

```python
def bayes(prior, sens, spec):
    tp = prior * sens
    fp = (1 - prior) * (1 - spec)
    return tp / (tp + fp)

p1 = bayes(0.001, 0.99, 0.99)
p2 = bayes(p1, 0.99, 0.99)           # posterior yeni prior olur
print(round(p1, 3), round(p2, 3))    # 0.09 0.908

# Law of total probability ve Bayes: fabrika
share = {"A": .5, "B": .3, "C": .2}
defect = {"A": .01, "B": .02, "C": .03}
p_def = sum(share[m] * defect[m] for m in share)
post = {m: share[m] * defect[m] / p_def for m in share}
print(p_def, post)                   # 0.017 {'A': 0.294, 'B': 0.353, 'C': 0.353}
```

## Sık yapılan hatalar

- **"Test %99 doğru, pozitif çıktım, %99 hastayım" demek.** Prior'u unutma.
- **Conditional probability'yi nedensellik sanmak.** $P(\text{şemsiye} \mid \text{yağmur})$ yüksek; ama şemsiye yağmura sebep olmaz.
- **Evidence'ı (paydayı) yanlış hesaplamak.** Bütün yolları (hasta ve sağlıklı, A, B ve C makineleri) toplamayı unutma.

## Kendini test et

<details><summary><b>1. Bir sınıftaki öğrencilerin %30'u gözlüklü. Gözlüklülerin %60'ı, gözlüksüzlerin %20'si ön sıralarda oturuyor. Ön sırada oturan bir öğrencinin gözlüklü olma olasılığı nedir?</b></summary>

$P(\text{ön}) = 0{,}3 \cdot 0{,}6 + 0{,}7 \cdot 0{,}2 = 0{,}18 + 0{,}14 = 0{,}32$. $P(\text{gözlüklü} \mid \text{ön}) = 0{,}18 / 0{,}32 \approx 0{,}56$.
</details>

<details><summary><b>2. Bir havalimanı güvenlik sistemi gerçek tehditlerin %99'unu yakalıyor ve masum yolcuların %0,1'inde alarm veriyor. Yolcuların milyonda biri gerçek tehdit. Bir alarmın gerçek tehdit olma olasılığı yaklaşık nedir?</b></summary>

1 milyon yolcuda: 1 tehdit (yaklaşık 1 TP) ve 999.999 masum içinden yaklaşık 1.000 FP. $P \approx 1 / 1.001 \approx \%0{,}1$. Alarmların neredeyse hepsi yanlış alarmdır; bu yüzden alarm sonrası ikinci bir kontrol yapılır.
</details>

<details><summary><b>3. Bir model "bu işlem dolandırıcılık" dediğinde %80 haklı (precision = 0,8). Aynı model başka bir ülkede, dolandırıcılık oranının 10 kat daha düşük olduğu bir pazarda kullanılacak. Precision'a ne olur?</b></summary>

Düşer. Sensitivity ve specificity aynı kalsa bile prior küçüldüğü için FP'lerin TP'lere oranı yaklaşık 10 kat artar. Precision yaklaşık %80'den %30 civarına iner (TP:FP oranı 4:1'den 0,4:1'e). Modelin eşiği yeni pazara göre yeniden ayarlanmalıdır.
</details>

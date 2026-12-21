## Bu konu neden var?

Bir model "bu başvuruyu reddet" ya da "bu hastanın riski yüksek" dediğinde, kararın kendisi kadar **nedeni** de önemlidir. **Yorumlanabilirlik** (interpretability), bir insanın modelin bir kararı neden verdiğini ne ölçüde anlayabildiğidir. Bir modelin kararlarını ne kadar kolay anlayabiliyor ve önceden tahmin edebiliyorsak, model o kadar yorumlanabilirdir.

Bunun neden önemli olduğunu ünlü bir örnek iyi anlatır. 1990'larda zatürre hastalarının ölüm riskini tahmin eden bir model geliştirilirken, araştırmacılar modelin **astımı olan hastaları daha düşük riskli** gördüğünü fark ettiler. Tıbbi olarak tam tersi doğruydu: astım zatürreyi tehlikeli hale getirir. Sorun verideydi: astımlı hastalar hastaneye geldiklerinde doğrudan yoğun bakıma alındıkları için daha az ölüyorlardı. Model bu ilişkiyi "astım korur" diye öğrenmişti. Bu model kara kutu olsaydı ve astımlı hastaları evde tedavi etmek için kullanılsaydı sonuç ölümcül olabilirdi. Hatayı yakalayan şey, modelin öğrendiği kuralın okunabilir olmasıydı.

Yorumlanabilirliğin başlıca kullanım alanları şunlardır:

1. **Hata ayıklama:** model doğru sonucu yanlış nedenle mi veriyor? Astım örneğinde olduğu gibi veri sızıntıları ve sahte ilişkiler çoğu zaman ancak açıklamalara bakınca görülür.
2. **Güven ve benimseme:** bir doktor ya da kredi uzmanı, gerekçesini anlamadığı bir öneriyi kullanmak istemez.
3. **Yasal zorunluluklar:** kredi, sigorta ve işe alım gibi alanlarda kararın gerekçesini açıklamak birçok ülkede zorunludur.
4. **Adalet:** model cinsiyet, yaş ya da bunların dolaylı temsilcileri (posta kodu gibi) üzerinden ayrım yapıyor mu? Bu soru [fairness](#fairness) analiziyle birlikte açıklamalara bakarak sorulur.
5. **Bilgi üretmek:** bilimde amaç çoğu zaman tahmin değil, olgunun kendisini anlamaktır; model neyi öğrendiyse onu görmek isteriz.

Her model için yorumlanabilirlik gerekmez. Bir film öneri sisteminin bir kullanıcıya neden belirli bir filmi önerdiğini açıklamak çoğu zaman hayati değildir; posta kodu tanıma gibi çok iyi bilinen ve sonuçları zararsız problemlerde de açıklama talebi azdır. Yorumlanabilirliğe ihtiyaç, kararların sonuçları ağırlaştıkça ve problem yeni oldukça artar.

> **Gerçek hayatta:** bir sigorta şirketi, hasar dosyalarını sahtekârlık şüphesine göre sıralayan bir model kullanıyor. Müfettişler modelin en şüpheli bulduğu dosyalara bakarken, her dosyanın yanında "neden şüpheli?" sorusunun cevabını da görüyor: "son 30 günde poliçe değişikliği", "aynı tamirhane, son 6 ayda 4 dosya". Bu açıklamalar hem müfettişin işini hızlandırıyor hem de modelin anlamsız bir sinyale (örneğin dosya numarasının biçimine) takılıp takılmadığını gösteriyor.

**Kısaca:** yorumlanabilirlik, bir insanın modelin kararını neden verdiğini anlayabilmesidir; hataları yakalamak, güven kazanmak, yasal ve etik gereklilikleri karşılamak için gerekir ve kararların önemi arttıkça daha da önemli hale gelir.

## Yöntemleri sınıflandırmanın üç ekseni

Yorumlanabilirlik yöntemleri üç soruya göre gruplanır.

**Yorumlanabilirlik modelin kendisinden mi geliyor, sonradan mı ekleniyor?** **İçsel olarak yorumlanabilir** (intrinsically interpretable) modeller, yapıları gereği okunabilir: doğrusal regresyon, lojistik regresyon, kısa bir karar ağacı ya da birkaç kuraldan oluşan bir kural listesi. **Post-hoc** (sonradan) yöntemler ise model eğitildikten sonra uygulanır ve kara kutuyu dışarıdan açıklar: permutation importance, PDP, SHAP, LIME gibi.

**Yöntem belirli bir model türüne mi bağlı?** **Modele özgü** (model-specific) yöntemler yalnızca belirli modellerde çalışır: doğrusal modelin katsayıları, ağacın kuralları, sinir ağlarında gradyan tabanlı ısı haritaları. **Modelden bağımsız** (model-agnostic) yöntemler ise modele yalnızca girdi verip çıktısını izler ve her modelde çalışır.

**Açıklama bütün modeli mi, tek bir tahmini mi anlatıyor?** **Global** açıklama modelin genel davranışını anlatır: "model en çok geçmiş ödeme davranışına bakıyor". **Lokal** (yerel) açıklama tek bir kararı anlatır: "bu başvuru, son 6 aydaki 3 gecikme yüzünden reddedildi".

| Yöntem | İçsel / post-hoc | Modele özgü / bağımsız | Global / lokal |
|---|---|---|---|
| Doğrusal ve lojistik regresyon katsayıları | İçsel | Modele özgü | Global (ve lokal) |
| [Karar ağacı](#karar-agaci) kuralları | İçsel | Modele özgü | Global ve lokal |
| [Permutation importance](#feature-importance) | Post-hoc | Bağımsız | Global |
| [PDP, ALE](#feature-importance) | Post-hoc | Bağımsız | Global |
| [ICE](#feature-importance) | Post-hoc | Bağımsız | Lokal |
| [SHAP](#shap-lime) | Post-hoc | Bağımsız (TreeSHAP ağaçlara özgü) | Lokal, toplanınca global |
| [LIME](#shap-lime) | Post-hoc | Bağımsız | Lokal |
| Global surrogate | Post-hoc | Bağımsız | Global |
| [Counterfactual](#counterfactual) | Post-hoc | Bağımsız | Lokal |

**Kısaca:** yöntemler, yorumlanabilirliğin modelin kendisinden mi geldiğine, belirli bir model türüne bağlı olup olmadığına ve bütün modeli mi yoksa tek bir kararı mı açıkladığına göre sınıflandırılır.

## İçsel olarak yorumlanabilir modeller

Bir kara kutuyu sonradan açıklamaya çalışmak yerine, en başta okunabilir bir model kullanmak çoğu zaman daha güvenilir bir yoldur; çünkü o zaman açıklama, modelin bir yaklaşık taklidi değil, modelin kendisidir. Tablo verilerinde iyi kurulmuş yorumlanabilir modeller, kara kutulara göre çoğu zaman beklenenden çok daha az doğruluk kaybeder.

**Doğrusal ve lojistik regresyon.** [Doğrusal regresyonda](#dogrusal-regresyon) her katsayı, diğer özellikler sabitken o özelliğin bir birim artışının tahmini ne kadar değiştirdiğini söyler. [Lojistik regresyonda](#lojistik) katsayılar log-odds üzerindedir ve en kolay, üstel alınarak **odds oranı** biçiminde okunur:

$$\text{odds oranı} = e^{\beta_j}$$

**Terimler:**
- $\beta_j$: $j$. özelliğin lojistik regresyon katsayısı.
- **Odds**: bir olayın gerçekleşme olasılığının gerçekleşmeme olasılığına oranı, $p / (1 - p)$. Olasılık 0,2 ise odds $0{,}2 / 0{,}8 = 0{,}25$, yani "bire dört".
- $e^{\beta_j}$: özellik bir birim arttığında odds'un kaç katına çıktığı. 1'den büyükse olayı daha olası, küçükse daha az olası yapar.

Örneğin bir spor salonunun iptal modelinde "haftalık ziyaret sayısı" özelliğinin katsayısı $-0{,}7$ ise, odds oranı $e^{-0{,}7} = 0{,}50$'dir: haftada bir ziyaret fazlası, iptal etme odds'unu yaklaşık yarıya indirir. Bir üyenin iptal olasılığı %20 ise (odds 0,25), haftada bir kez daha gelen benzer bir üyenin odds'u 0,124'e, olasılığı da yaklaşık %11'e düşer.

**Karar ağaçları ve kural listeleri.** Kısa bir [karar ağacı](#karar-agaci) bir akış şeması olarak okunur. Kural listeleri ise "eğer ... ise ... ; değilse eğer ... ise ..." biçiminde sıralı kurallardır. En basit kural öğrenme algoritması **OneR**'dir (one rule, tek kural): her özellik için ayrı ayrı "bu özelliğin her değeri için çoğunluk sınıfını tahmin et" kuralını kurar, her kuralın hata sayısını hesaplar ve en az hata yapan özelliği seçer.

**Elle örnek: OneR.** Bir spor salonunun 10 üyesi için üç özellik ve iptal bilgisi var:

| Üye | Haftalık ziyaret | Üyelik tipi | Yaş grubu | İptal |
|---|---|---|---|---|
| 1 | az | aylık | genç | Evet |
| 2 | az | aylık | orta | Evet |
| 3 | az | yıllık | genç | Evet |
| 4 | az | aylık | genç | Hayır |
| 5 | az | yıllık | orta | Evet |
| 6 | çok | aylık | genç | Hayır |
| 7 | çok | yıllık | orta | Hayır |
| 8 | çok | aylık | orta | Evet |
| 9 | çok | yıllık | genç | Hayır |
| 10 | çok | yıllık | orta | Hayır |

Ziyaret sayısı için kural "az gelenler iptal eder, çok gelenler etmez" olur. Az gelen 5 üyenin 4'ü iptal etmiştir (1 hata: üye 4), çok gelen 5 üyenin 4'ü etmemiştir (1 hata: üye 8); toplam 2 hata. Üyelik tipi için: aylık üyelerin 3'ü iptal etmiş, 2'si etmemiş; çoğunluk "Evet" olduğu için 2 hata. Yıllık üyelerin 3'ü etmemiş, 2'si etmiş; 2 hata daha, toplam 4. Yaş grubu da aynı şekilde 4 hata yapar. OneR, en az hata yapan ziyaret sayısını seçer ve tek kuralı "haftada az gelen üye iptal eder" olur; doğruluğu %80'dir. Bu kural bir salon yöneticisine bir cümleyle anlatılabilir ve hemen bir aksiyona (az gelen üyelere ulaşmak) dönüştürülebilir.

**GAM ve puan kartları.** **Genelleştirilmiş toplamsal modeller** (generalized additive models, GAM) doğrusal modelin her özellik için düz bir çizgi yerine esnek bir eğri öğrenen halidir: tahmin, her özelliğin kendi eğrisinin toplamıdır ve her eğri tek tek çizilip okunabilir. Bankacılıkta yaygın olan **puan kartları** (scorecard) ise lojistik regresyonun, her özellik aralığına tam sayı puanlar verilerek sunulan halidir: "yaş 25–35: 20 puan, son 6 ayda gecikme yok: 45 puan" gibi. Toplam puan bir eşiği geçerse başvuru onaylanır.

**Kısaca:** doğrusal ve lojistik regresyon, kısa ağaçlar, kural listeleri, GAM ve puan kartları yapıları gereği okunabilir modellerdir; bunlarda açıklama, modelin kendisidir.

## Global surrogate: kara kutuyu okunabilir bir modelle taklit etmek

Kara kutu bir model kullanmak zorundaysak, onu genel olarak açıklamanın bir yolu **global surrogate** (küresel vekil) modeldir. Fikir şudur: kara kutunun tahminlerini hedef değişken kabul eder ve bu tahminleri taklit eden yorumlanabilir bir model (genellikle kısa bir karar ağacı) eğitiriz. Vekil modelin kuralları, kara kutunun davranışının yaklaşık bir özetidir. Ama bu özetin ne kadar güvenilir olduğunu ölçmek zorundayız; buna **sadakat** (fidelity) denir:

$$R^2_{\text{sadakat}} = 1 - \frac{\sum_i \big(\hat y_i^{\,\text{vekil}} - \hat y_i^{\,\text{kara kutu}}\big)^2}{\sum_i \big(\hat y_i^{\,\text{kara kutu}} - \bar{\hat y}^{\,\text{kara kutu}}\big)^2}$$

**Terimler:**
- $\hat y_i^{\,\text{kara kutu}}$: kara kutunun $i$. satır için tahmini; vekil model için "gerçek" değer budur.
- $\hat y_i^{\,\text{vekil}}$: vekil modelin aynı satır için tahmini.
- $\bar{\hat y}^{\,\text{kara kutu}}$: kara kutu tahminlerinin ortalaması.
- $R^2_{\text{sadakat}}$: vekilin kara kutunun tahminlerindeki değişkenliğin ne kadarını açıkladığı. 1'e yakınsa vekilin kuralları kara kutuyu iyi özetler. Dikkat: bu değer, vekilin **gerçeği** ne kadar iyi tahmin ettiğini değil, **kara kutuyu** ne kadar iyi taklit ettiğini ölçer.

Global surrogate'ın temel ikilemi, sadakat ile okunabilirlik arasındaki dengedir. Vekil ağaç derinleştikçe kara kutuyu daha iyi taklit eder ama kuralları uzar; derinlik 6'da 50'ye yakın kural artık bir bakışta okunamaz. Sadakat düşükse ise vekilin anlattığı hikâye kara kutunun hikâyesi değildir ve ondan çıkarılan sonuçlar yanıltıcı olabilir.

<!-- sim -->

**Grafikler nasıl okunur?** İki ısı haritasında da yatay eksen üyelik süresi (ay), dikey eksen aylık ücrettir (TL). Renkler iptal olasılığını gösterir: mavi düşük, kırmızı yüksek (ölçek, grafiklerin üstünde). Soldaki harita kara kutunun her noktadaki tahminidir. Sağdaki harita vekil ağacın tahminidir: her dikdörtgen bir kuraldır (yaprak) ve içindeki yüzde o kuralın tahmin ettiği iptal olasılığıdır. Alttaki metin kutusu ağacın kurallarını soru soru yazar. En alttaki kutular sadakat $R^2$'sini, %50 eşiğinde iki modelin aynı kararı verme oranını ve kural sayısını gösterir. Önce "etkileşimli" kara kutuda derinliği 1'den 4'e çıkar ve sadakatin 0,54'ten 0,97'ye yükselirken kural sayısının 2'den 16'ya katlandığını izle. Sonra "etkileşimli ve dalgalı" seçeneğinde aynı sadakate ulaşmak için ne kadar derinleşmek gerektiğine bak.

**Kısaca:** global surrogate, kara kutunun tahminlerini taklit eden okunabilir bir model eğitir; açıklamanın güvenilirliği sadakatle ölçülür ve sadakat arttıkça okunabilirlik azalır.

## İyi bir açıklama neye benzer?

İnsanlar birbirlerine bir şeyi açıklarken belirli kalıpları kullanır ve makine öğrenmesi açıklamaları da bu kalıplara uydukça daha anlaşılır olur. Sosyal bilimlerdeki araştırmalardan çıkan başlıca gözlemler şunlardır.

İyi açıklamalar **karşıtlıklıdır** (contrastive). İnsanlar genellikle "bu karar neden verildi?" değil, "neden başka bir karar değil de bu karar verildi?" diye sorar. Kredisi reddedilen biri, onaylanan bir başvuruyla kendi başvurusu arasındaki farkı merak eder. [Counterfactual açıklamalar](#counterfactual) tam bu soruya cevap verir.

İyi açıklamalar **seçicidir** (selective). Bir kararı etkileyen yüzlerce küçük etken olabilir, ama insanlar iki üç ana nedeni duymak ister. 40 özelliğin SHAP değerlerini listelemek yerine en büyük üç tanesini söylemek daha iyi bir açıklamadır.

İyi açıklamalar **doğrudur** (truthful) ve **tutarlıdır**. Açıklama modelin gerçekte yaptığını yansıtmalıdır (yüksek sadakat) ve birbirine çok benzeyen iki başvuru için birbirinden çok farklı açıklamalar verilmemelidir.

İyi açıklamalar **alıcıya göre** biçimlenir. Bir veri bilimci için SHAP değerleri tablosu, bir müşteri için "son 6 ayda 3 ödemeyi geciktirdiğiniz için" cümlesi uygundur.

**Kısaca:** iyi bir açıklama karşıtlıklı, seçici, doğru, tutarlı ve dinleyiciye uygun olmalıdır.

## Tuzaklar

**Açıklamalar modeli anlatır, dünyayı değil.** Bir modelin "sigara içmek hastanede yatış süresini azaltıyor" gibi bir ilişki öğrenmiş olması, sigaranın gerçekten böyle bir etkisi olduğunu göstermez; astım örneğinde olduğu gibi verideki bir seçilim etkisini gösterebilir. Nedensel sorular için [nedensellik](#nedensellik) yöntemleri gerekir.

**Rashomon etkisi.** Aynı veriyle neredeyse aynı doğrulukta birçok farklı model eğitilebilir ve bu modeller birbirinden çok farklı açıklamalar verebilir. Bir modelin "en önemli özellik gelir" demesi, verideki tek doğru hikâyenin bu olduğu anlamına gelmez; korelasyonlu özellikler arasında önemin nasıl dağıldığı, rastgele tohuma bile bağlı olabilir.

**Açıklamalar manipüle edilebilir.** Post-hoc açıklama yöntemleri, kasıtlı olarak kandırılabilir: araştırmalar, ayrımcı kararlar veren bir modelin, LIME ve SHAP'in ürettiği yapay örneklere farklı davranarak masum görünen açıklamalar üretecek şekilde kurgulanabildiğini göstermiştir. Bu yüzden yüksek riskli alanlarda mümkün olduğunda içsel olarak yorumlanabilir modeller tercih edilmeli ve açıklamalar bağımsız testlerle desteklenmelidir.

**Kısaca:** açıklamalar modelin davranışını anlatır, nedensellik değil; aynı doğrulukta farklı modeller farklı hikâyeler anlatabilir ve post-hoc açıklamalar yanıltılabilir.

## Python ile

Aşağıdaki kod üç şey yapar: OneR algoritmasını spor salonu tablosu üzerinde çalıştırır, lojistik regresyon katsayısını odds oranına çevirir ve bir gradient boosting modelini sığ bir karar ağacıyla taklit ederek sadakati ölçer.

```python
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.tree import DecisionTreeRegressor, export_text
from sklearn.metrics import r2_score

# 1) OneR: her özellik için tek kural, en az hatalı olanı seç
uyeler = pd.DataFrame({
    "ziyaret": ["az"] * 5 + ["çok"] * 5,
    "tip": ["aylık", "aylık", "yıllık", "aylık", "yıllık", "aylık", "yıllık", "aylık", "yıllık", "yıllık"],
    "yas": ["genç", "orta", "genç", "genç", "orta", "genç", "orta", "orta", "genç", "orta"],
    "iptal": list("EEEHEHHEHH"),
})
for ozellik in ["ziyaret", "tip", "yas"]:
    tablo = pd.crosstab(uyeler[ozellik], uyeler["iptal"])
    kural = tablo.idxmax(axis=1).to_dict()
    hata = int((tablo.sum(axis=1) - tablo.max(axis=1)).sum())
    print(f"{ozellik:8s} kural={kural}  hata={hata}")

# 2) Lojistik katsayıdan odds oranına
beta = -0.7
print("odds oranı:", round(np.exp(beta), 3))

# 3) Global surrogate: kara kutuyu derinliği 3 olan bir ağaçla taklit et
rng = np.random.default_rng(1)
n = 3000
X = pd.DataFrame({"uyelik_ay": rng.uniform(0, 60, n), "ucret": rng.uniform(100, 600, n)})
z = -0.6 - 1.1 * (X.uyelik_ay - 24) / 12 + 0.55 * (X.ucret - 300) / 100
y = rng.random(n) < 1 / (1 + np.exp(-z))
kara_kutu = GradientBoostingClassifier(random_state=0).fit(X, y)
p_kk = kara_kutu.predict_proba(X)[:, 1]                     # vekilin hedefi: kara kutunun tahmini
for derinlik in [1, 2, 3, 4]:
    vekil = DecisionTreeRegressor(max_depth=derinlik, random_state=0).fit(X, p_kk)
    print(derinlik, "sadakat R2:", round(r2_score(p_kk, vekil.predict(X)), 3),
          "kural:", vekil.get_n_leaves())
vekil = DecisionTreeRegressor(max_depth=2, random_state=0).fit(X, p_kk)
print(export_text(vekil, feature_names=list(X.columns), decimals=2))
```

OneR çıktısında ziyaret sayısının 2, üyelik tipi ile yaş grubunun 4'er hata yaptığını göreceksin. Odds oranı 0,497 çıkar. Vekil ağaçta sadakat derinlik 1'den 4'e çıkarken 0,63, 0,78, 0,91 ve 0,95 olur; kural sayısı ise her seviyede iki katına çıkar (2, 4, 8, 16). Derinlik 2'deki dört kural, iptal olasılığının en yüksek (yaklaşık %74) olduğu grubun 26 aydan kısa süredir üye olup 293 TL'den fazla ödeyenler, en düşük (yaklaşık %11) olduğu grubun ise 35 aydan uzun süredir üye olanlar olduğunu özetler.

## Kendini sına

<details><summary>1. Bir modelin açıklaması "lokal ve post-hoc" olarak sınıflandırılıyor. Bu ne demektir? Bir örnek ver.</summary>

Açıklama tek bir tahmini anlatır (lokal) ve model eğitildikten sonra, modelin yapısından bağımsız olarak üretilir (post-hoc). SHAP'in tek bir başvuru için ürettiği waterfall grafiği ya da LIME açıklaması buna örnektir.
</details>

<details><summary>2. Lojistik regresyonda bir özelliğin katsayısı 0,4. Özellik iki birim artarsa odds nasıl değişir?</summary>

Her birim odds'u $e^{0{,}4} = 1{,}49$ katına çıkarır. İki birimde $e^{0{,}8} = 2{,}23$ katına çıkar; etkiler odds üzerinde çarpımsaldır.
</details>

<details><summary>3. OneR örneğinde "üyelik tipi" kuralı neden 4 hata yapar?</summary>

Aylık 5 üyenin 3'ü iptal etmiş, 2'si etmemiştir; kural çoğunluğa göre "aylık üye iptal eder" der ve 2 üyede yanılır. Yıllık 5 üyenin 3'ü etmemiş, 2'si etmiştir; kural "yıllık üye iptal etmez" der ve 2 üyede daha yanılır. Toplam 4 hata.
</details>

<details><summary>4. Bir vekil ağacın sadakat R²'si 0,45. Ağacın kurallarını yönetime "modelimiz böyle çalışıyor" diye sunmak doğru olur mu?</summary>

Hayır. Sadakat 0,45, ağacın kara kutunun tahminlerindeki değişkenliğin yarısından azını açıkladığını gösterir. Kurallar kara kutunun davranışının ancak kaba bir kısmını yansıtır; sunulursa yanlış bir güven yaratır. Ya ağaç derinleştirilmeli ya da başka yöntemler (SHAP, ALE) kullanılmalıdır.
</details>

<details><summary>5. Zatürre örneğindeki modelin "astım riski azaltır" demesi bir model hatası mı, veri sorunu mu?</summary>

Model verideki ilişkiyi doğru öğrenmiştir: veride astımlı hastalar gerçekten daha az ölmüştür. Sorun, bu ilişkinin nedeninin astımın kendisi değil, astımlı hastalara verilen yoğun tedavi olmasıdır. Model nedensel değil ilişkisel bir örüntü öğrenmiştir; açıklama bu örüntüyü görünür kılmış, alan bilgisi de yanlış olduğunu fark ettirmiştir.
</details>

<details><summary>6. İki model aynı test doğruluğuna sahip ama biri "en önemli özellik gelir", diğeri "en önemli özellik harcama" diyor. Bu nasıl mümkün olabilir?</summary>

Gelir ve harcama muhtemelen güçlü biçimde korelasyonludur ve aynı bilgiyi taşır. İki model bu bilgiyi farklı özelliklerden almayı seçmiştir; bu, Rashomon etkisinin bir örneğidir. Önemi bu iki özelliğin toplamı olarak (grup halinde) değerlendirmek daha tutarlı bir tablo verir.
</details>

## Bu konu neden var?

Bir mahalle bakkalı müşterilerini tanır: kim her sabah ekmek alır, kim ayda bir büyük alışveriş yapar, kim uzun zamandır uğramıyor. Bu bilgiyle her müşteriye farklı davranır: düzenli müşteriye veresiye yazar, uzun süredir gelmeyene "nerelerdesin" diye sorar. Binlerce, hatta milyonlarca müşterisi olan bir şirket ise kimseyi şahsen tanıyamaz. Yine de elinde çok değerli bir kayıt vardır: **işlem tablosu**, yani kim, ne zaman, ne kadar harcadı.

**RFM analizi**, bu tablodan her müşteri için üç basit soru sorar ve cevaplarıyla müşterileri gruplar:

- **Recency (yakınlık):** en son ne zaman alışveriş yaptı?
- **Frequency (sıklık):** belirli bir dönemde kaç kez alışveriş yaptı?
- **Monetary (parasal değer):** ne kadar harcadı?

Bu üç ölçü 1990'larda doğrudan pazarlamada, özellikle katalogla satış yapan şirketlerde, hangi müşteriye posta gönderileceğine karar vermek için yaygınlaştı. Gözlem basitti ve bugün de geçerliliğini koruyor: yakın zamanda alışveriş yapmış, sık gelen ve çok harcayan müşteriler, bir sonraki kampanyaya cevap verme olasılığı en yüksek müşterilerdir. RFM'in gücü sadeliğindedir: hiçbir model eğitmeden, yalnızca işlem tablosuyla, herkesin anlayabileceği segmentler üretir. Ayrıca [müşteri yaşam boyu değeri (CLV)](#clv) modellerinin de temelidir; ileride göreceğimiz BG/NBD modeli, bir müşterinin geleceğini tahmin etmek için tam olarak recency ve frequency bilgisini kullanır.

> **Gerçek hayatta:** bir kahve zincirinin mobil uygulamasında 400 bin kayıtlı kullanıcı var. Pazarlama ekibi herkese aynı indirimi göndermek yerine RFM segmentlerini kullanıyor: son iki haftada 8 kez gelen "şampiyonlara" indirim göndermiyor (zaten geliyorlar, indirim yalnızca kârı düşürür), onlara yeni ürünleri ilk deneme hakkı veriyor; eskiden sık gelip son iki aydır görünmeyen "risk altındaki" müşterilere ise kişisel bir geri dönüş teklifi yolluyor.

**Kısaca:** RFM, her müşteriyi son alışverişinin yakınlığı, alışveriş sıklığı ve harcama tutarıyla özetler; bu üç sayı, müşterileri anlaşılır ve eyleme dönüştürülebilir segmentlere ayırmanın en basit yoludur.

## İşlem tablosundan RFM tablosuna

RFM hesabı için tek ihtiyaç, her satırı bir alışveriş olan bir tablodur: müşteri kimliği, tarih ve tutar. İlk karar **analiz tarihi**dir (snapshot date): recency'yi hangi güne göre hesaplayacağız? Genellikle verinin son gününün ertesi günü seçilir. İkinci karar **gözlem penceresi**dir: frequency ve monetary için son 12 ay mı, son 6 ay mı, bütün geçmiş mi? Pencere, işin doğal ritmine göre seçilir; bir market için 3 ay uzun bir süreyken, bir mobilya mağazası için 2 yıl bile kısa olabilir.

$$R_i = t_{\text{analiz}} - t_{i,\text{son}}, \qquad F_i = \text{alışveriş sayısı}_i, \qquad M_i = \sum_{j} \text{tutar}_{ij}$$

**Terimler:**
- $i$: müşteri; $j$: o müşterinin gözlem penceresindeki alışverişleri.
- $t_{\text{analiz}}$: analiz tarihi; $t_{i,\text{son}}$: $i$. müşterinin son alışveriş tarihi.
- $R_i$: recency, gün cinsinden. **Küçük olması iyidir**: 3 gün önce gelmiş müşteri, 200 gün önce gelmiş müşteriden daha "canlıdır".
- $F_i$: frequency, alışveriş sayısı. Büyük olması iyidir.
- $M_i$: monetary, toplam harcama (TL). Büyük olması iyidir. Bazı kaynaklar toplam yerine **ortalama sepet tutarını** ($M_i / F_i$) kullanır; aşağıda bu farkı tartışıyoruz.

**Elle örnek.** Bir online evcil hayvan mağazasının altı müşterisi ve analiz tarihi 1 Temmuz 2026 olsun:

| Müşteri | Alışverişler (tarih: tutar TL) | R (gün) | F | M (TL) | Ortalama sepet |
|---|---|---|---|---|---|
| C1 | 25 Haz: 450, 10 May: 300, 2 Mar: 350, 15 Oca: 400 | 6 | 4 | 1.500 | 375 |
| C2 | 28 Haz: 120 | 3 | 1 | 120 | 120 |
| C3 | 10 Şub: 900, 20 Kas 2025: 700, 5 Eyl 2025: 800 | 141 | 3 | 2.400 | 800 |
| C4 | 15 Haz: 200, 1 Haz: 180, 20 May: 220, 30 Nis: 160, 2 Nis: 240 | 16 | 5 | 1.000 | 200 |
| C5 | 1 Eki 2025: 90 | 273 | 1 | 90 | 90 |
| C6 | 20 Nis: 300, 5 Oca: 260 | 72 | 2 | 560 | 280 |

Tablo, tek tek işlemlere bakarak göremeyeceğimiz şeyleri hemen gösteriyor. C3 en çok harcayan müşteri ama son alışverişi 141 gün önce; eskiden değerli olan bir müşteri uzaklaşıyor olabilir. C4 en sık gelen müşteri ama sepetleri küçük. C2 daha 3 gün önce gelmiş ama yalnızca bir kez; yeni bir müşteri mi, tek seferlik bir alıcı mı henüz bilinmez.

**Toplam mı, ortalama mı?** Kaynaklar monetary'yi farklı tanımlar. Klasik doğrudan pazarlama yaklaşımı toplam harcamayı kullanır. Fader, Hardie ve Lee'nin CLV çalışmaları ise ortalama sepet tutarını kullanır, çünkü toplam harcama zaten frequency'yi içerir: çok sık gelen bir müşterinin toplamı, sepetleri küçük olsa bile büyük çıkar. Örneğimizde F ile toplam M arasındaki korelasyon 0,60'tır; yani toplam M'nin bilgisinin bir kısmı F'nin tekrarıdır. Ortalama sepet ise farklı bir şey söyler: C3'ün sepeti (800 TL) C4'ünkünün (200 TL) dört katıdır. Hangisinin kullanılacağı amaca bağlıdır: "kim bize en çok para kazandırdı?" sorusu için toplam, "kim pahalı ürün alıyor?" sorusu için ortalama daha anlamlıdır. CLV modellerinde ortalama tercih edilir.

**Kısaca:** RFM tablosu, bir analiz tarihi ve gözlem penceresi seçilerek her müşterinin son alışverişten bu yana geçen günü, alışveriş sayısı ve harcamasıyla kurulur; monetary için toplam ya da ortalama sepet kullanılabilir ve ikisi farklı soruları cevaplar.

## Skorlama: 1'den 5'e

R, F ve M farklı birimlerde ve çok farklı dağılımlardadır: recency 1 ile 365 gün arasında, frequency çoğu müşteri için 1 ya da 2, monetary ise birkaç yüz TL ile on binlerce TL arasında olabilir. Bu yüzden genellikle her ölçü **sıralamaya dayalı skorlara** çevrilir. En yaygın yöntem müşterileri her ölçüye göre sıralayıp beş eşit gruba (beşte birlik dilimlere, **quintile**) ayırmaktır: en iyi %20'ye 5, en kötü %20'ye 1 verilir. Recency'de küçük değer iyi olduğu için yön terstir: en yakın zamanda gelen %20 R = 5 alır.

Altı müşterilik örneğimizde beş dilim anlamsız olacağı için üç dilim (1, 2, 3) kullanalım:

| Müşteri | R | R skoru | F | F skoru | M | M skoru | RFM hücresi |
|---|---|---|---|---|---|---|---|
| C1 | 6 | 3 | 4 | 3 | 1.500 | 3 | 333 |
| C2 | 3 | 3 | 1 | 1 | 120 | 1 | 311 |
| C3 | 141 | 1 | 3 | 2 | 2.400 | 3 | 123 |
| C4 | 16 | 2 | 5 | 3 | 1.000 | 2 | 232 |
| C5 | 273 | 1 | 1 | 1 | 90 | 1 | 111 |
| C6 | 72 | 2 | 2 | 2 | 560 | 2 | 222 |

Recency için en yakın iki müşteri (C2: 3 gün, C1: 6 gün) 3, ortadaki iki müşteri (C4: 16, C6: 72) 2, en uzak iki müşteri (C3: 141, C5: 273) 1 alır. Üç skor yan yana yazılınca her müşteri bir **RFM hücresine** düşer: C1 "333" ile her açıdan en iyi grupta, C5 "111" ile her açıdan en kötü grupta. Beş dilimle $5 \times 5 \times 5 = 125$ farklı hücre oluşur; bu çok fazla olduğu için hücreler genellikle anlamlı segmentlerde birleştirilir.

**Eşit değerler sorunu.** Frequency'de pek çok müşterinin değeri aynıdır (örneğin müşterilerin yarısı yalnızca bir kez alışveriş yapmış olabilir). Bu durumda beşte birlik sınırlar aynı değere denk gelir ve dilimler eşit büyüklükte oluşturulamaz. Pratikte iki çözüm kullanılır: değerleri önce sıra numarasına çevirip (rank) sonra dilimlemek, ki bu eşit değerli müşterileri keyfi olarak farklı dilimlere ayırabilir; ya da frequency için dilim yerine iş anlamı olan sabit sınırlar kullanmak (1 kez, 2 kez, 3–4 kez, 5–9 kez, 10 ve üstü). İkinci yol daha anlaşılırdır ve zaman içinde karşılaştırılabilir skorlar verir.

**Kısaca:** R, F ve M, sıralamaya göre 1–5 skorlarına çevrilir (recency'de yön terstir); üç skor bir RFM hücresi oluşturur ve frequency'deki eşit değerler için sıralama ya da sabit sınırlar kullanılır.

## Skorlardan segmentlere

125 hücreyi tek tek yönetmek yerine, uygulamada genellikle **R ve F skorlarından** oluşan $5 \times 5$'lik bir ızgara anlamlı bölgelere ayrılır; M skoru ise aynı segmentin içinde öncelik sırası için kullanılır. Aşağıdaki tablo yaygın kullanılan bir şemadır. Kesin sınırlar şirketten şirkete değişir ve işin ritmine göre uyarlanmalıdır.

| Segment | Kural (R ve F skorları) | Anlamı | Önerilen aksiyon |
|---|---|---|---|
| Şampiyonlar | R ≥ 4 ve F ≥ 4 | Yakın zamanda, sık alışveriş yapıyor | İndirime gerek yok; ayrıcalık, erken erişim, öneri programı |
| Sadık | R ≥ 3 ve F ≥ 3 | Düzenli geliyor | Sadakat programı, çapraz satış |
| Yeni | R ≥ 4 ve F = 1 | İlk alışverişini yeni yaptı | Hoş geldin süreci, ikinci alışverişe teşvik |
| Umut vadeden | R ≥ 3 ve F ≤ 2 | Yakında gelmiş ama az | Kişiselleştirilmiş öneri, alışkanlık kazandırma |
| Kaybedilmemeli | R ≤ 2 ve F ≥ 4 | Eskiden çok sık gelirdi, uzaklaştı | Kişisel geri kazanım teklifi, nedenini sorma |
| Risk altında | R ≤ 2 ve F = 3 | Orta sıklıkta gelirdi, uzaklaştı | Hatırlatma, sınırlı süreli teklif |
| Uykuda | R = 2 ve F ≤ 2 | Az geldi, bir süredir yok | Düşük maliyetli hatırlatma |
| Kayıp | R = 1 ve F ≤ 2 | Az geldi ve çoktan gitti | Ya hiç harcama yapma ya da çok ucuz kanaldan dene |

Kurallar yukarıdan aşağıya sırayla uygulanır: bir müşteri ilk uyduğu kuralın segmentine girer. Örneğin R = 5, F = 5 olan biri hem "şampiyonlar" hem "sadık" kuralına uyar, ama önce şampiyonlar kuralı kontrol edildiği için oraya yerleşir. Bu tablo, aşağıdaki simülasyonun da kullandığı şemadır.

Bu yaklaşımın en büyük artısı anlaşılırlığıdır: pazarlama ekibi "şampiyon" ya da "risk altında" kelimelerinin ne demek olduğunu hemen anlar. Eksisi ise sınırların veriden değil, keyfi skor dilimlerinden gelmesidir. R skoru 3 olan bir müşteriyle 4 olan bir müşteri arasındaki fark bir gün olabilir; ikisi de aynı davranışı gösterse bile farklı segmentlere düşerler.

**Kısaca:** R ve F skorlarından oluşan ızgara, şampiyonlar, sadık, yeni, risk altında, kayıp gibi anlaşılır segmentlere bölünür ve her segment farklı bir aksiyonla eşleştirilir; sınırlar keyfi olduğu için işe göre uyarlanmalıdır.

## RFM'den kümelemeye

Skor dilimleri yerine, müşterileri R, F ve M değerlerine göre birbirine benzeyen gruplara ayırmanın bir diğer yolu [k-means](#kmeans) kümelemesidir. Bu yöntemde sınırları biz koymayız; veri kendi doğal gruplarını gösterir. Yaygın notasyonla k-means, her müşteriyi $x^{(i)}$ vektörü olarak ele alır ve küme merkezleri $\mu_1, \dots, \mu_K$ ile atamalar $c_i$ için şu toplamı en küçük yapar:

$$\min_{\{c_i\},\{\mu_k\}} \sum_{i=1}^{N} \left\lVert x^{(i)} - \mu_{c_i} \right\rVert^2$$

**Terimler:**
- $x^{(i)}$: $i$. müşterinin özellik vektörü; burada dönüştürülmüş R, F ve M değerleri.
- $c_i$: $i$. müşterinin atandığı küme numarası.
- $\mu_k$: $k$. kümenin merkezi, yani o kümedeki müşterilerin ortalaması.
- $\lVert x^{(i)} - \mu_{c_i} \rVert^2$: müşterinin kendi kümesinin merkezine uzaklığının karesi. Toplam, "kümelerin içindeki dağınıklık"tır (within-cluster sum of squares) ve küçük olması kümelerin derli toplu olduğunu gösterir.

RFM verisine k-means uygulamadan önce iki dönüşüm şarttır. **Logaritma:** frequency ve monetary çok çarpıktır; birkaç büyük müşteri (örneğin toptan alım yapan bir işletme) uzaklık hesabına hâkim olur ve bir küme yalnızca onlardan oluşur. Logaritma bu uzun kuyruğu sıkıştırır. **Standartlaştırma:** R gün cinsinden yüzlerle, F tek basamaklı sayılarla, M binlerle ölçülür; standartlaştırılmazsa uzaklığı neredeyse tamamen M belirler. Her özellik ortalaması 0, standart sapması 1 olacak şekilde ölçeklenir ([ölçekleme](#olcekleme) sayfasına bakabilirsin).

Küme sayısı $K$, [kümeleme kalitesi](#kume-kalitesi) ölçüleriyle (dirsek yöntemi, silhouette) ve en önemlisi işin ihtiyacıyla birlikte seçilir. Aşağıdaki Python örneğinde silhouette skoru $K = 2$'de en yüksek çıkar (0,44); ama iki küme ("aktif" ve "pasif") pazarlama için çok kaba olduğu için silhouette'i ikinci en yüksek olan $K = 4$ (0,37) seçilir. Bu tür ödünleşimler kümelemede olağandır: istatistiksel ölçüler yol gösterir, son kararı kullanım amacı verir.

Kümeleme bittiğinde her kümenin **ortalama R, F ve M değerleri orijinal birimlerinde** hesaplanır ve kümeler bu profillere bakılarak isimlendirilir: ortalama recency'si 16 gün, frequency'si 11 olan bir küme "şampiyonlar", recency'si 122 gün ve frequency'si 1 olan bir küme "tek seferlik ve kayıp" olarak okunur. Küme numaralarının kendisi bir anlam taşımaz.

| | Kural tabanlı RFM | k-means ile kümeleme |
|---|---|---|
| Sınırlar | Skor dilimlerinden, önceden belirlenir | Veriden öğrenilir |
| Anlaşılırlık | Çok yüksek | Kümelerin yorumlanması gerekir |
| Zaman içinde karşılaştırma | Kolay (aynı kurallar) | Zor (kümeler her çalıştırmada değişebilir) |
| Gerçek gruplanmayı yakalama | Zayıf olabilir | Daha iyi |
| Ön işlem | Gerekmez | Logaritma ve standartlaştırma şart |

**Kısaca:** k-means, logaritması alınmış ve standartlaştırılmış R, F, M değerlerinden veriye dayalı segmentler çıkarır; küme sayısı hem kalite ölçüleri hem iş ihtiyacıyla seçilir ve kümeler ortalama profillerine bakılarak isimlendirilir.

## Simülasyon: segmentleri gör

<!-- sim -->

**Grafikler nasıl okunur?** Soldaki grafikte her nokta bir müşteridir. Yatay eksen recency (son alışverişten bu yana gün; solda olmak iyidir), dikey eksen frequency'dir (logaritmik ölçekte; yukarıda olmak iyidir). Noktanın büyüklüğü toplam harcamayı, rengi segmenti ya da kümeyi gösterir; renk açıklaması grafiğin üstündedir. Kural tabanlı yöntemde sağdaki ızgara, her R skoru (sütun) ve F skoru (satır) için müşteri sayısını ve o hücrenin segmentini gösterir. k-means yönteminde sağdaki tablo, her kümenin müşteri sayısını, ortalama R, F, M değerlerini ve ciro payını verir. Alttaki kutular, cironun en büyük kısmını getiren grubu ve müşterilerin en çok harcayan %20'sinin ciro payını gösterir.

Önce kural tabanlı yöntemde soldaki renklerin dikey şeritler ve yatay bantlar halinde dizildiğine dikkat et: sınırlar skor dilimlerinden gelir. Sonra k-means'e geç ve kümelerin noktaların doğal yığılmalarını nasıl takip ettiğine bak; $k$'yı 2'den 6'ya değiştirerek her kümenin nasıl bölündüğünü ve sağdaki tabloya bakarak her birine nasıl bir isim verebileceğini dene. Her iki yöntemde de müşterilerin küçük bir kısmının cironun yarısına yakınını getirdiğini göreceksin.

## Segmentleri aksiyona dönüştürmek

Segmentler kendi başına bir sonuç değil, bir karar aracıdır. İyi bir segmentasyon, her grup için farklı bir aksiyonu haklı çıkarır. Yukarıdaki tabloda bazı tipik aksiyonları yazdık; burada üç ilkeyi vurgulayalım.

**Herkese aynı indirimi verme.** Şampiyonlar zaten gelir; onlara indirim göndermek çoğu zaman kârı düşürür ama satışı artırmaz. İndirimin işe yaradığı yer, davranışı değiştirilebilecek müşterilerdir: kaybedilmek üzere olanlar ve ikinci alışverişe teşvik edilmesi gereken yeniler.

**Etkiyi ölç.** Bir segmente kampanya gönderildiğinde segmentin bir kısmını rastgele seçip kampanya **göndermeden** kontrol grubu olarak ayır. Kampanyanın gerçek etkisi iki grup arasındaki farktır; bu bir [A/B testi](#ab-testi) mantığıdır. Hangi müşterinin kampanyadan gerçekten etkileneceğini tahmin etmek ise [uplift modellemenin](#uplift) konusudur.

**Segment geçişlerini izle.** RFM bir fotoğraftır; asıl değerli bilgi, müşterilerin segmentler arasında nasıl hareket ettiğidir. Her ay RFM'i yeniden hesaplayıp "geçen ay şampiyon olanların yüzde kaçı bu ay risk altına düştü?" sorusunu soran bir **geçiş matrisi** (transition matrix) kurmak, sorunları erken fark ettirir. Bu fikir [cohort analizinin](#cohort) ve [churn modellemenin](#churn) de temelidir.

**Kısaca:** segmentler farklı aksiyonları haklı çıkarmalıdır; kampanya etkisi kontrol gruplarıyla ölçülmeli ve müşterilerin segmentler arası hareketi her dönem izlenmelidir.

## Sık karşılaşılan sorunlar ve çözümleri

**Mevsimsellik ve analiz tarihi.** Bir oyuncak mağazasında Ocak ayında hesaplanan RFM'de, Aralık'ta hediye almaya gelen herkes "şampiyon" görünür. *Çözüm:* analiz tarihini ve gözlem penceresini işin döngüsüne göre seç (en az bir tam sezonu kapsasın), mümkünse aynı dönemi geçen yılla karşılaştır.

**Yeni müşteriler haksız yere düşük skor alır.** Bir hafta önce ilk alışverişini yapan müşterinin frequency'si doğal olarak 1'dir; bu onun değersiz olduğunu göstermez. *Çözüm:* "müşteri yaşı" (ilk alışverişten bu yana geçen süre) ekle, yeni müşterileri ayrı bir segmentte (yukarıdaki "Yeni") değerlendir ya da frequency'yi müşteri yaşına bölerek "ayda alışveriş sayısı" kullan.

**Aykırı müşteriler.** Toptan alım yapan bir işletme ya da tek seferlik çok büyük bir sipariş, skorları ve kümeleri bozar. *Çözüm:* k-means öncesi logaritma al; çok uç değerleri ayrı bir "kurumsal" grupta incele ya da üst sınırla kırp (winsorize).

**İadeler ve iptaller.** İade edilen siparişler monetary'yi şişirir ya da negatif tutarlar yaratır. *Çözüm:* net tutarı kullan, tamamen iade edilen siparişleri frequency'den çıkar.

**Üç ölçünün eşit ağırlığı keyfidir.** R, F ve M skorlarını toplamak (RFM toplam skoru) üçünün eşit önemde olduğunu varsayar; oysa çoğu işte recency gelecekteki alışverişi en güçlü tahmin eden ölçüdür. *Çözüm:* ağırlıkları geçmiş kampanya cevaplarına göre bir [lojistik regresyonla](#lojistik) öğren ya da RFM bilgisini doğrudan olasılık modellerine (BG/NBD ve [CLV](#clv)) ver.

**RFM yalnızca geçmişi anlatır.** "Şampiyon" bir müşteri yarın gidebilir; RFM bunu tahmin etmez. *Çözüm:* RFM'i başlangıç noktası olarak kullan; gelecekteki alışveriş sayısını ve değeri tahmin etmek için [CLV modellerine](#clv), ayrılma olasılığı için [churn modellerine](#churn) geç. RFM özellikleri bu modellerde de güçlü girdilerdir.

**Kısaca:** mevsimsellik, yeni müşteriler, aykırı değerler, iadeler ve keyfi ağırlıklar RFM'i yanıltabilir; analiz penceresini işe göre seçmek, müşteri yaşını eklemek, logaritma ve net tutar kullanmak ve RFM'i tahmin modelleriyle desteklemek bu sorunları giderir.

## Python ile

Aşağıdaki kod 2.000 müşterilik sentetik bir işlem tablosu üretir, RFM tablosunu ve 1–5 skorlarını hesaplar, yukarıdaki segment kurallarını uygular ve logaritma ile standartlaştırma sonrası k-means ile kümeler.

```python
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score

# 1) Sentetik işlem tablosu: 2.000 müşteri, bir yıllık siparişler
rng = np.random.default_rng(3)
satirlar = []
for i in range(2000):
    tip = rng.choice(["sık", "orta", "seyrek"], p=[0.2, 0.4, 0.4])
    ayda = {"sık": 1.5, "orta": 0.5, "seyrek": 0.12}[tip]              # ayda ortalama sipariş
    basla = rng.integers(0, 330)                                        # ilk geldiği gün
    birakti = rng.random() < {"sık": 0.2, "orta": 0.4, "seyrek": 0.6}[tip]
    bitis = rng.integers(basla + 30, 366) if birakti else 365           # bırakanlar bir noktada kesilir
    n = 1 + rng.poisson(ayda * (bitis - basla) / 30)
    for g in np.sort(rng.integers(basla, bitis + 1, n)):
        satirlar.append((f"M{i:04d}", pd.Timestamp("2025-07-01") + pd.Timedelta(days=int(g)),
                         round(rng.lognormal(np.log(250), 0.5), 2)))
islemler = pd.DataFrame(satirlar, columns=["musteri", "tarih", "tutar"])

# 2) RFM tablosu (analiz tarihi: verinin bittiği günün ertesi)
analiz = islemler.tarih.max() + pd.Timedelta(days=1)
rfm = islemler.groupby("musteri").agg(R=("tarih", lambda t: (analiz - t.max()).days),
                                      F=("tarih", "count"), M=("tutar", "sum"))

# 3) 1-5 skorları (eşit değerler yüzünden rank ile), segment kuralları
rfm["R_skor"] = pd.qcut(rfm.R.rank(method="first"), 5, labels=[5, 4, 3, 2, 1]).astype(int)
rfm["F_skor"] = pd.qcut(rfm.F.rank(method="first"), 5, labels=[1, 2, 3, 4, 5]).astype(int)
rfm["M_skor"] = pd.qcut(rfm.M.rank(method="first"), 5, labels=[1, 2, 3, 4, 5]).astype(int)

def segment(r, f):
    if r >= 4 and f >= 4: return "Şampiyonlar"
    if r >= 3 and f >= 3: return "Sadık"
    if r >= 4 and f == 1: return "Yeni"
    if r >= 3 and f <= 2: return "Umut vadeden"
    if r <= 2 and f >= 4: return "Kaybedilmemeli"
    if r <= 2 and f == 3: return "Risk altında"
    if r == 2:            return "Uykuda"
    return "Kayıp"

rfm["segment"] = [segment(r, f) for r, f in zip(rfm.R_skor, rfm.F_skor)]
ozet = rfm.groupby("segment").agg(musteri=("M", "size"), ort_R=("R", "mean"), ort_F=("F", "mean"),
                                  ciro=("M", "sum"))
ozet["ciro_payi"] = ozet.ciro / ozet.ciro.sum()
print(ozet.sort_values("ciro", ascending=False).round(2))

# 4) k-means: log al, standartlaştır, k'yı silhouette ile seç
Z = StandardScaler().fit_transform(np.log(rfm[["R", "F", "M"]]))
for k in range(2, 7):
    km = KMeans(n_clusters=k, n_init=10, random_state=0).fit(Z)
    print(k, "silhouette:", round(silhouette_score(Z, km.labels_), 3))
km = KMeans(n_clusters=4, n_init=10, random_state=0).fit(Z)
rfm["kume"] = km.labels_
print(rfm.groupby("kume")[["R", "F", "M"]].mean().round(0).assign(musteri=rfm.kume.value_counts()))
```

Kural tabanlı segmentlerde "Şampiyonlar" 474 müşteriyle (müşterilerin %24'ü) cironun %52'sini getirir; ortalama recency'leri 14 gün, frequency'leri 9'dur. "Kaybedilmemeli" segmentindeki 174 müşteri, ortalama 5,6 alışverişle eskiden değerliyken son alışverişlerinin üzerinden ortalama 131 gün geçmiştir; cironun %12'si bu müşterilerden gelir ve geri kazanım kampanyası için en öncelikli gruptur. k-means'te silhouette $K = 2$'de 0,44, $K = 4$'te 0,37 çıkar. Dört kümenin profilleri şöyledir: ortalama R 16 gün ve F 11 olan şampiyonlar (381 müşteri), R 13 gün ve F 2 olan yeni ve aktif müşteriler (302), R 96 gün ve F 4 olan uzaklaşan düzenliler (590) ve R 122 gün ve F 1 olan tek seferlik, kayıp müşteriler (727).

## Kendini sına

<details><summary>1. Analiz tarihi 1 Temmuz ve bir müşterinin son alışverişi 20 Haziran. Recency kaç gündür? Bu müşterinin R skoru yüksek mi düşük mü olur?</summary>

$1\ \text{Temmuz} - 20\ \text{Haziran} = 11$ gün. Recency'de küçük değer iyidir, bu yüzden 11 günlük bir recency büyük olasılıkla yüksek bir R skoru (4 ya da 5) alır.
</details>

<details><summary>2. Neden RFM'de toplam harcama yerine bazen ortalama sepet tutarı kullanılır?</summary>

Toplam harcama, alışveriş sayısıyla doğrudan büyür; yani frequency bilgisini tekrar eder. Ortalama sepet ise "her alışverişte ne kadar harcıyor?" sorusuna ayrı bir cevap verir ve frequency'den bağımsız bir bilgi taşır. CLV modelleri bu yüzden ortalamayı kullanır.
</details>

<details><summary>3. R = 1, F = 5 olan bir müşteri hangi segmente düşer ve ona ne yapılmalı?</summary>

Kurallara göre "Kaybedilmemeli" segmentine düşer: eskiden çok sık gelen ama uzun süredir gelmeyen bir müşteridir. Kişisel bir geri kazanım teklifi göndermek ve neden uzaklaştığını anlamaya çalışmak (bir şikâyet, bir rakip, değişen ihtiyaç) uygun aksiyondur.
</details>

<details><summary>4. RFM değerlerine logaritma almadan k-means uygulanırsa ne olur?</summary>

Monetary ve frequency çok çarpık olduğu için birkaç çok büyük müşteri uzaklık hesabına hâkim olur; k-means bu birkaç müşteri için ayrı kümeler oluşturur ve geri kalan müşterilerin büyük çoğunluğu tek bir kümede toplanır. Logaritma uzun kuyruğu sıkıştırır, standartlaştırma da üç ölçüyü aynı ölçeğe getirir.
</details>

<details><summary>5. Bir pazarlama müdürü "en iyi segmentimiz şampiyonlar, bütün indirim bütçesini onlara harcayalım" diyor. Bu fikirdeki sorun nedir?</summary>

Şampiyonlar zaten sık alışveriş yapar; indirim onların davranışını pek değiştirmez, yalnızca aynı alışverişten daha az kâr elde edilir. İndirimin etkili olduğu yer davranışı değişebilecek müşterilerdir. Kampanyanın gerçek etkisini ölçmek için kontrol grubu kullanılmalı, kimin etkileneceğini tahmin etmek için uplift modeline başvurulmalıdır.
</details>

<details><summary>6. Ocak başında hesaplanan RFM'de bir hediyelik eşya mağazasının "şampiyon" segmenti alışılmadık derecede büyük çıktı. Neden olabilir ve ne yapılmalı?</summary>

Aralık'taki yılbaşı alışverişleri pek çok müşterinin recency'sini çok küçük, frequency'sini yüksek gösterir; bu kalıcı bir sadakat değil, mevsimsel bir etkidir. Gözlem penceresini en az bir tam yıl yapmak, mevsimsel müşterileri ayrı incelemek ve sonucu geçen yılın aynı dönemiyle karşılaştırmak daha doğru bir tablo verir.
</details>

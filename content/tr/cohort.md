## Bu konu neden var?

Bir okulun başarısını anlamak için bütün öğrencilerin not ortalamasına bakmak yanıltıcı olabilir: bu yıl çok sayıda yeni öğrenci kaydolduysa, ortalama sadece yeni gelenlerin ağırlığı yüzünden değişir. Daha doğru bir yol, aynı yıl başlayan öğrencileri, yani bir **dönemi**, yıllar boyunca izlemektir: "2022'de başlayanların yüzde kaçı ikinci sınıfa geçti, yüzde kaçı mezun oldu?" Farklı yıllarda başlayan dönemler, **aynı yaşta** karşılaştırılır.

**Cohort analizi** müşteriler için tam olarak bunu yapar. Bir cohort, ortak bir başlangıç olayını aynı dönemde yaşamış müşteri grubudur; en yaygın tanım "aynı ay içinde ilk kez alışveriş yapanlar" veya "aynı hafta kaydolanlar"dır. Her cohort, başlangıçtan sonraki aylarda izlenir ve hâlâ aktif olanların oranı (**retention**, elde tutma) hesaplanır.

Bu neden gerekli? Çünkü toplam metrikler iki farklı şeyi karıştırır: yeni müşteri kazanma ve var olanları tutma. Bir uygulamanın aylık aktif kullanıcı sayısı (MAU) her ay artıyor olabilir; ama bu, her ay daha fazla yeni kullanıcı gelmesinden kaynaklanıyorsa, arkasında her yeni grubun eskisinden daha hızlı bıraktığı bir sorun saklı olabilir. Cohort tablosu bu iki etkiyi birbirinden ayırır.

> **Gerçek hayatta:** bir yemek kiti girişimi yatırımcı sunumunda aylık aktif müşterinin 6 ayda iki katına çıktığını gösteriyor. Yatırımcı cohort tablosunu istiyor ve şunu görüyor: ocakta katılanların %40'ı üçüncü ayda hâlâ sipariş veriyor, haziranda katılanlarınki %22. Büyüme, giderek artan reklam harcamasıyla getirilen ve çabuk bırakan müşterilerden geliyor; reklam durduğunda müşteri tabanı hızla eriyecek.

**Kısaca:** cohort analizi, aynı dönemde başlayan müşterileri birlikte izleyip farklı başlangıç dönemlerini aynı yaşta karşılaştırır; toplam metriklerin karıştırdığı kazanma ve tutma etkilerini birbirinden ayırır.

## Temel kavramlar ve tanımlar

$$\text{retention}_{c,k} = \frac{\text{aktif}_{c,k}}{n_c}$$

**Terimler:**
- $c$: cohort; örneğin "Ocak 2025'te ilk siparişini verenler".
- $k$: cohort yaşı, yani başlangıçtan sonra geçen dönem sayısı. $k = 0$ başlangıç ayıdır (herkes aktiftir, oran %100), $k = 1$ bir sonraki ay, ve böyle.
- $n_c$: cohort'un başlangıç büyüklüğü, o ay katılan müşteri sayısı.
- $\text{aktif}_{c,k}$: cohort $c$'nin $k$. ayında "aktif" sayılan müşteri sayısı. Aktifin ne demek olduğu bir iş kararıdır: sipariş vermek, uygulamada en az bir tarif açmak, ödeme yapmak gibi.
- $\text{retention}_{c,k}$: 0 ile 1 arasında bir oran; o yaşta hâlâ aktif olanların payı.

**El örneği.** "Sağlıklı Tabak" adlı bir yemek kiti uygulamasının ilk üç aylık cohort'larını düşünelim. Ocak'ta 200, Şubat'ta 250, Mart'ta 180 müşteri ilk siparişini vermiş. Sonraki aylarda sipariş verenler:

| Cohort | $n_c$ | Ay 1 aktif | Ay 2 aktif | Ay 3 aktif | Ay 1 ret. | Ay 2 ret. | Ay 3 ret. |
|---|---|---|---|---|---|---|---|
| Ocak | 200 | 110 | 84 | 72 | 0,55 | 0,42 | 0,36 |
| Şubat | 250 | 125 | 95 | | 0,50 | 0,38 | |
| Mart | 180 | 81 | | | 0,45 | | |

Tablonun **üçgen** biçiminde olması doğaldır: Mart cohort'u henüz ikinci ayını yaşamamıştır. Satır boyunca okuyunca her cohort'un zamanla nasıl eridiğini, sütun boyunca okuyunca farklı cohort'ları aynı yaşta karşılaştırmayı görürüz. Bu örnekte birinci ay retention her yeni cohort'ta 5 puan düşüyor: 0,55, 0,50, 0,45.

**Retention'ın farklı tanımları.** Kaynaklar ve analitik araçları "N. gün retention"ı farklı tanımlar ve bu fark sonuçları ciddi biçimde değiştirir. Bir fitness uygulamasında kaydolduğu gün (0. gün) ve 1., 3. ve 9. günlerde uygulamayı açan bir kullanıcıyı düşünelim:

- **Klasik (tam gün) retention:** kullanıcı tam olarak 7. günde aktif mi? Hayır.
- **Sınırsız (unbounded, rolling) retention:** 7. günde **veya sonrasında** hiç geri geldi mi? Evet, 9. günde.
- **Aralık (bracket) retention:** 7 ile 13. günler arasındaki "1. hafta" aralığında aktif mi? Evet.

Sınırsız retention her zaman en yüksek değeri verir ve zamanla yeni veri geldikçe geçmiş değerleri değişir (bugün 9. günde gelen biri, geçmişteki 7. gün oranını artırır). Bu yüzden iki raporu karşılaştırmadan önce hangi tanımın kullanıldığını kontrol etmek gerekir.

**Gelir retention'ı.** Abonelik şirketlerinde müşteri sayısının yanında gelir de izlenir. **Net gelir retention'ı (NRR)**, bir cohort'un bugünkü gelirinin başlangıçtaki gelirine oranıdır; yükseltmeler (upsell) dahil edildiği için %100'ü geçebilir. **Brüt gelir retention'ı (GRR)** ise sadece kayıpları ve düşürmeleri sayar, %100'ü geçemez. Örneğin başlangıçta aylık 100.000 TL ödeyen bir kurumsal müşteri cohort'unda bir yıl sonra ayrılanlardan 15.000 TL, paket düşürenlerden 5.000 TL kayıp, paket yükseltenlerden 30.000 TL artış varsa NRR $(100 - 15 - 5 + 30)/100 = \%110$, GRR $(100 - 15 - 5)/100 = \%80$ olur. NRR'nin %100'ün üstünde olması, yeni müşteri kazanmasa bile gelirin büyüdüğü anlamına gelir.

**Kısaca:** retention, bir cohort'un belirli bir yaşta hâlâ aktif olan payıdır; "aktif" ve "N. gün" tanımları raporlar arasında farklı olabildiği için her zaman açıkça belirtilmelidir; abonelik işlerinde gelir retention'ı (NRR, GRR) da izlenir.

## Ortalama retention eğrisi: dikkat edilmesi gereken bir tuzak

Yönetim genellikle tek bir "ortalama retention eğrisi" ister. En kolay yol, her yaşta o yaşa ulaşmış cohort'ların toplam aktif sayısını toplam başlangıç büyüklüğüne bölmektir. Yukarıdaki örnekte:

- Ay 1: $(110 + 125 + 81) / (200 + 250 + 180) = 316/630 \approx 0{,}502$
- Ay 2: $(84 + 95)/(200 + 250) = 179/450 \approx 0{,}398$
- Ay 3: $72/200 = 0{,}36$

Bir sorun var: ay 3 değeri **sadece Ocak cohort'undan** geliyor, ve Ocak en iyi cohort'tu. Cohort kalitesi zamanla düşüyorsa, eğrinin ileri yaşları sadece eski ve iyi cohort'lardan oluştuğu için ortalama eğri fazla iyimser çıkar. Bu, [CLV sayfasında](#clv) gördüğümüz hayatta kalan yanlılığının bir başka yüzüdür.

**Nasıl çözülür?** Her yaşta "bir önceki aya göre kalma oranını" bütün uygun cohort'lardan hesaplayıp bu oranları zincirleme çarpmak. Bu, [survival analizindeki](#survival) **Kaplan-Meier** tahmincisinin mantığıdır:

$$\hat S(k) = \prod_{j=1}^{k} \frac{\sum_{c \in \mathcal{C}_j} \text{aktif}_{c,j}}{\sum_{c \in \mathcal{C}_j} \text{aktif}_{c,j-1}}$$

**Terimler:**
- $\hat S(k)$: $k$. aya kadar kalma olasılığının tahmini; zincirlenmiş ortalama retention.
- $\mathcal{C}_j$: $j$. yaşa ulaşmış, yani hem $j-1$ hem $j$ yaşında ölçülebilen cohort'lar kümesi.
- Kesir: $j-1$. ayda aktif olanların $j$. ayda da aktif olma oranı (koşullu retention). Her cohort, ölçülebildiği her yaşa katkı verir.

Örnekte: ay 1 için $316/630 = 0{,}502$; ay 2'ye geçiş için Ocak ve Şubat'tan $(84 + 95)/(110 + 125) = 179/235 \approx 0{,}762$; ay 3'e geçiş için Ocak'tan $72/84 \approx 0{,}857$. Zincirlenmiş ay 3 tahmini $0{,}502 \times 0{,}762 \times 0{,}857 \approx 0{,}327$; basit yöntemin 0,36'sından daha düşük, çünkü sonraki cohort'ların daha zayıf başlangıcını hesaba katıyor. Bu yöntem, koşullu oranların cohort'lar arasında benzer olduğunu varsayar; cohort'lar çok farklıysa tek bir ortalama eğri yerine segmentlere ayrılmış eğriler daha doğrudur.

**Kısaca:** her yaşta eldeki cohort'ların basit ortalaması, ileri yaşlarda sadece eski cohort'ları içerdiği için yanıltıcı olabilir; koşullu oranları zincirleyen Kaplan-Meier tarzı tahmin her cohort'u ölçülebildiği yaşlarda kullanır.

## Isı haritasını okumak: yaş, cohort ve takvim

Cohort tablosu genellikle renklendirilerek bir **ısı haritası** olarak gösterilir: satırlar cohort'lar, sütunlar yaş, renk koyuluğu retention. Bu harita üç yönde okunur ve her yön farklı bir soruyu cevaplar.

**Satır boyunca (yaş etkisi):** tek bir cohort'un hayatı. Hemen hemen her üründe retention ilk aylarda hızla düşer, sonra yavaşlar. Eğri bir **platoda** düzleşiyorsa (örneğin %20'de), ürünü gerçekten benimseyen bir çekirdek kitle vardır; bu, ürün-pazar uyumunun en güçlü işaretlerinden biridir. Sıfıra doğru düşmeye devam ediyorsa, ürün kalıcı bir ihtiyacı karşılamıyor olabilir.

**Sütun boyunca (cohort etkisi):** aynı yaşta farklı cohort'lar. Renk aşağı doğru açılıyorsa yeni gelenler eskilerden daha çabuk bırakıyordur; bu genellikle edinim kanalı karışımının değiştiğini (daha çok ücretli reklam, daha çok kampanya avcısı) veya ilk deneyimin bozulduğunu gösterir. Renk aşağı doğru koyulaşıyorsa ürün iyileştirmeleri işe yarıyordur.

**Köşegen boyunca (takvim etkisi):** sol alttan sağ üste uzanan köşegenler **aynı takvim ayını** gösterir, çünkü cohort ayı ile yaşın toplamı takvim ayına eşittir. Bir sistem kesintisi, bir rakip kampanyası veya bayram tatili bütün cohort'ları aynı takvim ayında etkiler ve haritada çapraz bir çizgi olarak görünür.

**Kaynaklar arası bir incelik: yaş, dönem ve cohort ayrıştırılamaz.** Demografi ve epidemiyolojide uzun süredir bilinen bir sorun vardır: takvim dönemi = cohort + yaş olduğu için bu üç etkinin **doğrusal** eğilimleri birbirinden tek başına veriyle ayrılamaz (age-period-cohort identification problem). Örneğin retention'ın zamanla yavaşça düşmesi, ya her yeni cohort'un biraz daha kötü olmasından ya da genel pazar koşullarının (takvim etkisi) kötüleşmesinden kaynaklanabilir; ikisi verilerde aynı izi bırakabilir. *Ne yapmalı:* bilinen takvim olaylarını (kampanya takvimi, kesintiler, fiyat değişiklikleri) not edip haritada köşegen desenleri aramak; cohort'ları edinim kanalı gibi gözlenen özelliklere göre bölmek; ve tek bir veriyle kesin bir ayrım iddia etmeden, dış bilgiyle desteklenen yorumlar yapmak.

**Kısaca:** ısı haritasının satırları bir cohort'un ömrünü, sütunları cohort kalitesindeki değişimi, köşegenleri takvim olaylarını gösterir; bu üç etki doğrusal olarak birbirinden ayrılamaz, bu yüzden dış bilgiyle yorumlanmalıdır.

## Simülasyon: cohort tablosunda izleri bulmak

<!-- sim -->

**Grafikler nasıl okunur?** Görünüm menüsünden birini seç.

*Isı haritasında* her satır bir cohort'tur (sol tarafta katılım ayı), her sütun cohort yaşıdır (üstte 0'dan 17'ye). Hücrenin rengi koyulaştıkça retention yüksektir; geniş ekranda hücrelerin içinde yüzde değeri yazar. Renk ölçeği grafiğin üstündedir. Kesinti ayı seçilirse o takvim ayına denk gelen hücreler kırmızı çerçeveyle işaretlenir ve bir köşegen oluşturur.

*Eğriler görünümünde* yatay eksen cohort yaşı, dikey eksen retention'dır. İnce mavi çizgiler cohort'lardır (açık renk eski, koyu renk yeni). Turuncu kesikli çizgi her yaşta eldeki cohort'ların basit ortalaması, kırmızı kalın çizgi zincirlenmiş (Kaplan-Meier tarzı) ortalamadır.

*Katmanlar görünümünde* her sütun bir takvim ayındaki aktif kullanıcılardır ve cohort'lara göre katmanlara ayrılmıştır (en altta en eski cohort); yeşil çizgi o ay katılan yeni kullanıcılardır.

Önce varsayılan ayarlarda katmanlar görünümüne bak: aktif kullanıcı son 6 ayda yaklaşık %65 artıyor. Sonra ısı haritasına geç: her yeni cohort'un platosu 0,8 puan düştüğü için renkler aşağı doğru açılıyor; kutucuklarda 3. ay retention'ın %32'den %24'e düştüğünü görürsün. Ürün iyileştirmesini "9. ay" yapınca o aydan sonraki satırların koyulaştığını, kesinti ayını seçince bir köşegenin belirdiğini izle.

## Cohort'ları yorumlarken sık yapılan hatalar ve çözümleri

**Kanal karışımı değişince oluşan yanılsama (Simpson paradoksu).** Bir uygulamada organik kullanıcıların birinci ay retention'ı her zaman 0,60, ücretli reklamla gelenlerinki 0,30 olsun; yani iki kanalda da hiçbir şey değişmiyor. Ocak cohort'unda 150 organik ve 50 ücretli kullanıcı varsa genel retention $(0{,}60 \times 150 + 0{,}30 \times 50)/200 = 105/200 = 0{,}525$. Mart cohort'unda reklam bütçesi artmış, 60 organik ve 120 ücretli kullanıcı gelmiş: $(36 + 36)/180 = 0{,}40$. Genel retention 0,525'ten 0,40'a düşmüş görünüyor ama hiçbir kanalın performansı değişmedi; sadece karışım değişti. *Çözüm:* cohort tablolarını edinim kanalı, ülke, cihaz gibi segmentlere bölerek de incelemek; genel düşüşün segment içi bir düşüş mü, yoksa karışım değişimi mi olduğunu ayırmak. Bu, [veri tuzakları](#veri-tuzaklari) sayfasındaki Simpson paradoksunun cohort'lardaki hâlidir.

**Küçük cohort'larda gürültü.** Bir retention oranı, bir örneklemden hesaplanan bir orandır ve belirsizliği vardır. Standart hatası yaklaşık $\sqrt{p(1-p)/n}$'dir ([standart hata](#standart-hata)). Örnekteki Mart cohort'unun birinci ay retention'ı 0,45 ve $n = 180$: standart hata $\sqrt{0{,}45 \times 0{,}55 / 180} \approx 0{,}037$, %95 güven aralığı yaklaşık $[0{,}38;\ 0{,}52]$. Ocak'ın 0,55'iyle farkın (0,10) standart hatası yaklaşık 0,051; $z \approx 1{,}96$, iki taraflı $p \approx 0{,}05$. Yani düşüş sınırda anlamlı; tek bir aya bakarak "kesin kötüleşti" demek için erken. *Çözüm:* tablolara güven aralıkları veya en azından cohort büyüklüklerini eklemek; küçük cohort'ları (haftalık yerine aylık gruplayarak) birleştirmek; tek bir hücreye değil, birkaç ardışık cohort'taki eğilime bakmak.

**Yarım kalmış son dönem.** Ayın 10'unda hazırlanan bir raporda içinde bulunulan ay yarımdır; bu ayın retention değerleri olduğundan düşük görünür. *Çözüm:* tamamlanmamış dönemleri tablodan çıkarmak veya ayrıca işaretlemek.

**"Aktif" tanımı fazla gevşek.** Uygulamayı açıp hemen kapatan biri aktif sayılırsa retention şişer, ama işletmeye değer katan davranış ölçülmez. *Çözüm:* aktifliği değer yaratan bir eylemle tanımlamak (sipariş, ödeme, bir tarifi tamamlama) ve tanımı raporda açıkça yazmak.

**Geri dönen kullanıcılar.** Bir ay hiç gelmeyip sonra geri dönen kullanıcılar yüzünden retention eğrisi bazen bir ay yükselir. Bu bir hata değildir, ama ayrılma tanımını etkiler. *Çözüm:* "o ay aktif" (her ay bağımsız ölçüm) ile "o aya kadar kesintisiz aktif" tanımlarını ayırmak; ayrılmanın ne zaman kesinleştiğini [churn](#churn) sayfasında tartıştığımız gibi açık bir kuralla belirlemek.

**Kısaca:** kanal karışımı değişimi, küçük cohort'lardaki rastgele dalgalanma, yarım dönemler, gevşek aktiflik tanımları ve geri dönen kullanıcılar cohort tablolarını yanıltıcı yapabilir; segmentlere bölme, güven aralıkları, tamamlanmış dönemler ve açık tanımlar bunları çözer.

## Cohort'lardan kararlara

Cohort tablosu tek başına bir karar değildir, ama doğru soruları sordurur. Retention'ı yükselen cohort'lar hangi ürün değişikliğinden sonra başladı? Hangi edinim kanalından gelen cohort'lar platoya daha yüksek oturuyor ve o kanalın bütçesi artırılmalı mı? Birinci ay düşüşü en büyük kayıp mı? Öyleyse ilk deneyime (karşılama akışı, ilk siparişte destek) yatırım yapmak, sonraki aylardaki küçük kayıplarla uğraşmaktan daha etkili olabilir.

Cohort eğrileri ayrıca [CLV](#clv) hesabının girdisidir: platonun yüksekliği ve eğrinin düşme hızı, bir müşterinin beklenen ömrünü belirler. Ve bir ürün değişikliğinin retention'ı gerçekten artırıp artırmadığını kesin olarak söylemek için, değişikliği önce rastgele seçilmiş bir grup yeni kullanıcıya uygulayıp bir [A/B testi](#ab-testi) yapmak gerekir; çünkü önce ve sonra cohort'ları karşılaştırmak, aynı dönemde değişen başka şeylerin (mevsim, kanal karışımı) etkisini de içerir.

**Kısaca:** cohort tabloları hangi kanalın, hangi ürün değişikliğinin ve hangi yaşam evresinin önemli olduğunu gösterir; nedensel bir sonuç için ise A/B testi gerekir.

## Python ile

Aşağıdaki kod bir yemek kiti uygulamasının 12 aylık sentetik aktivite kaydından cohort tablosunu kuruyor, iki tür ortalama eğriyi karşılaştırıyor, ilk ve son cohort'un birinci ay retention'ı için güven aralığı hesaplıyor ve kanal karışımının yarattığı Simpson etkisini kontrol ediyor.

```python
import numpy as np
import pandas as pd

# 1) Sentetik aktivite kaydı: her satır, bir kullanıcının aktif olduğu bir ay
rng = np.random.default_rng(5)
rows = []
for m0, period in enumerate(pd.period_range("2025-01", "2025-12", freq="M")):
    n_new = int(400 * 1.06 ** m0)
    for u in range(n_new):
        channel = rng.choice(["organic", "paid"], p=[max(0.2, 0.7 - 0.05 * m0), min(0.8, 0.3 + 0.05 * m0)])
        floor = 0.30 if channel == "organic" else 0.08                 # uzun vadede kalan sadık kullanıcı payı
        uid = f"U{m0:02d}{u:04d}"
        for k in range(0, 12 - m0):
            p_active = 1.0 if k == 0 else floor + (1 - floor) * np.exp(-k / 1.5)
            if rng.random() < p_active:
                rows.append((uid, channel, period + k))
log = pd.DataFrame(rows, columns=["user", "channel", "month"])

# 2) Cohort = ilk aktif ay; yaş = o zamandan beri geçen ay
log["cohort"] = log.groupby("user").month.transform("min")
log["age"] = (log.month - log.cohort).apply(lambda d: d.n)

# 3) Retention tablosu: satırlar cohort, sütunlar yaş
counts = log.pivot_table(index="cohort", columns="age", values="user", aggfunc="nunique")
retention = counts.div(counts[0], axis=0)
print(retention.iloc[:, :7].round(2))

# 4) İki ortalama eğri: basit (o yaşa ulaşan cohort'lar) ve zincirlenmiş (Kaplan-Meier tarzı)
plain = pd.Series({k: counts[k].sum() / counts.loc[counts[k].notna(), 0].sum() for k in counts.columns})
step = pd.Series({k: counts.loc[counts[k].notna(), k].sum() / counts.loc[counts[k].notna(), k - 1].sum()
                  for k in counts.columns if k > 0})
chained = pd.concat([pd.Series({0: 1.0}), step.cumprod()])
print(pd.DataFrame({"plain": plain, "chained": chained}).iloc[:7].round(3).T)

# 5) Düşüş gerçek mi? İlk ve son cohort'un 1. ay retention'ı için %95 aralık
for c in [counts.index[0], counts.index[-2]]:
    n, p = counts.loc[c, 0], retention.loc[c, 1]
    se = np.sqrt(p * (1 - p) / n)
    print(c, "n =", int(n), "month-1 retention =", round(float(p), 3), "95% CI:", round(float(p - 1.96 * se), 3), "-", round(float(p + 1.96 * se), 3))

# 6) Simpson paradoksu kontrolü: kanala göre ve genel 1. ay retention
first = log[log.age == 0][["user", "channel", "cohort"]]
m1 = first.assign(m1=first.user.isin(log[log.age == 1].user))
tab = m1[m1.cohort <= pd.Period("2025-11", "M")].groupby(["cohort", "channel"]).m1.mean().unstack()
tab["overall"] = m1[m1.cohort <= pd.Period("2025-11", "M")].groupby("cohort").m1.mean()
tab["paid share"] = m1[m1.cohort <= pd.Period("2025-11", "M")].groupby("cohort").channel.apply(lambda s: (s == "paid").mean())
print(tab.iloc[[0, 5, 10]].round(3))
```

Tabloda birinci ay retention'ı cohort'lar arasında 0,57 ile 0,63 arasında dalgalanıyor; ileri yaşlarda yeni cohort'lar daha düşük (örneğin 3. ayda Ocak 0,35, Eylül 0,27). Bu veride kullanıcılar bir ay gelmeyip sonra geri dönebildiği için bazı satırlarda retention bir ay yükseliyor (Ocak: 3. ayda 0,35, 4. ayda 0,38). Ortalama eğrilerde basit yöntem 6. ay için 0,218, zincirlenmiş yöntem 0,199 veriyor; fark, ileri yaşların sadece eski ve daha iyi cohort'lardan oluşmasından geliyor.

Birinci ay retention'ı Ocak'ta 0,632 (n = 400, %95 aralık 0,585 ile 0,680), Kasım'da 0,577 (n = 716, aralık 0,541 ile 0,613). Aralıklar kısmen örtüşüyor; farkın kendisi için hesaplanan $z$ yaklaşık 1,81 ($p \approx 0{,}07$), yani bu tek karşılaştırma tek başına kesin bir düşüş kanıtı değil. Asıl açıklama son tabloda: organik kullanıcıların birinci ay retention'ı Ocak, Haziran ve Kasım'da 0,656, 0,657, 0,629; ücretlilerinki 0,566, 0,536, 0,563. Kanalların kendi içinde belirgin bir değişim yokken genel oran 0,632'den 0,577'ye düşüyor, çünkü ücretli kullanıcıların payı %27'den %79'a çıkmış.

## Kendini sına

<details><summary>1. Bir cohort'un 1. ay retention'ı 0,40, 2. ay 0,30. 1. aydan 2. aya koşullu retention nedir?</summary>

$0{,}30/0{,}40 = 0{,}75$. Birinci ayda aktif olanların %75'i ikinci ayda da aktif.
</details>

<details><summary>2. Bir ısı haritasında sol alttan sağ üste uzanan açık renkli bir çizgi görüyorsun. Bu ne anlama gelebilir?</summary>

Köşegenler aynı takvim ayıdır. Bütün cohort'ların aynı takvim ayında daha az aktif olması, o ay yaşanan bir olayı gösterir: bir kesinti, bir rakip kampanyası, bayram tatili gibi. Bu bir cohort kalitesi sorunu değil, bir takvim etkisidir.
</details>

<details><summary>3. Aylık aktif kullanıcı sayısı 6 ayda %60 arttı. Bu, retention'ın iyi olduğunu gösterir mi?</summary>

Hayır. Artış, yeni kullanıcı kazanımının hızlanmasından gelebilir; her cohort daha hızla eriyor olsa bile toplam büyüyebilir. Retention'ı görmek için cohort tablosuna, aynı yaştaki cohort'ları karşılaştırarak bakmak gerekir.
</details>

<details><summary>4. Bir raporda "7. gün retention %35", başka bir raporda aynı ürün için "%48" yazıyor. Olası açıklama nedir?</summary>

Farklı retention tanımları kullanılmış olabilir. Klasik retention tam 7. günde aktif olanları, sınırsız (unbounded) retention 7. gün veya sonrasında herhangi bir zamanda geri gelenleri sayar; ikincisi her zaman daha yüksektir. Aktif tanımı (uygulamayı açmak mı, bir işlem yapmak mı) da farklı olabilir.
</details>

<details><summary>5. Genel 1. ay retention düştü, ama organik ve ücretli kanalların her birinde retention değişmedi. Bu nasıl mümkün?</summary>

Kanal karışımı değişmiştir: retention'ı düşük olan kanalın (ücretli) payı artınca genel ortalama düşer. Bu Simpson paradoksudur. Çözüm, cohort'ları kanala göre bölerek incelemektir.
</details>

<details><summary>6. Her yaşta eldeki cohort'ların basit ortalamasıyla çizilen retention eğrisi neden fazla iyimser olabilir, ne yapılmalı?</summary>

İleri yaşlarda sadece eski cohort'lar ölçülebilir; cohort kalitesi zamanla düşüyorsa eğrinin sağ tarafı sadece iyi cohort'lardan oluşur. Çözüm, her yaşta önceki aya göre kalma oranını uygun bütün cohort'lardan hesaplayıp zincirlemek (Kaplan-Meier mantığı) veya cohort'ları segmentlere ayırıp her birinin eğrisini ayrı çizmektir.
</details>

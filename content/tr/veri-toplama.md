## Neden bu konu?

Bir model, beslendiği veriden daha akıllı olamaz. Verinin **nereden** ve **nasıl** geldiği, hangi soruları cevaplayabileceğini ve hangi hataları içinde taşıdığını belirler. "Garbage in, garbage out" sözü bunu anlatır, ama asıl tehlike çöpün çöp gibi görünmemesidir: taraflı bir veri tertemiz, düzgün tablolar hâlinde gelebilir.

## Veri nereden gelir?

| Kaynak | Örnek | Dikkat edilecek nokta |
|---|---|---|
| **İşlem veritabanları** (transactional) | Siparişler, faturalar, banka hareketleri | Muhasebe için tasarlanmıştır, analiz için değil; tanımlar zamanla değişir |
| **Log ve event verisi** | Uygulamada tıklamalar, sayfa görüntülemeleri | Çok büyük ve gürültülü; bot trafiği; uygulama güncellemesiyle event'ler değişebilir |
| **API'ler** | Hava durumu, döviz kurları, sosyal medya | Limitler, sürüm değişiklikleri, kullanım şartları |
| **Anket ve formlar** | Müşteri memnuniyeti, NPS | Kim cevaplıyor? Sorular nasıl soruluyor? |
| **Sensörler ve IoT** | Fabrika makineleri, akıllı saatler, GPS | Kalibrasyon kayması, eksik sinyal, aşırı sık örnekleme |
| **Web'den toplanan veri** (scraping) | Rakip fiyatları, ilanlar | Yasal ve etik sınırlar, sayfa yapısı değişince kırılır |
| **Üçüncü taraf ve açık veri** | Nüfus istatistikleri, satın alınmış veri setleri | Nasıl toplandığını bilmiyorsun; lisans |
| **Deneyler** | A/B testleri, klinik çalışmalar | Pahalı ama nedenselliği gösterebilen tek kaynak |

**Primary ve secondary data:** Soruyu cevaplamak için **senin topladığın** veri primary'dir (bir anket, bir deney). Başka bir amaçla toplanmış ve senin kullandığın veri secondary'dir (fatura kayıtları). Data science'ta çoğu veri secondary'dir: başka bir iş için toplanmıştır ve senin sorun için kusurları olabilir.

**Observational ve experimental:** Observational veride dünyayı sadece izlersin. Experimental veride bir şeyi sen değiştirirsin (rastgele seçilmiş bir gruba yeni sayfayı gösterirsin). "Neden?" sorusunun güvenilir cevabı çoğunlukla ancak deneyle verilir.

> **Gerçek hayatta:** Bir market zinciri "müzik çalan mağazalarda satış daha yüksek" diye fark ediyor (observational). Ama müzik çalan mağazalar zaten büyük AVM'lerdeki mağazalar olabilir. Müziğin etkisini görmek için bazı mağazalarda rastgele günlerde müziği açıp kapatmak gerekir (experimental).

## Sampling: bütünü görmeden bütünü tahmin etmek

Çoğu zaman bütün **population**'a ulaşamazsın. Onun bir parçasını, bir **sample**'ı incelersin. Sample'ın nasıl seçildiği, sonuçların genellenip genellenemeyeceğini belirler.

| Yöntem | Nasıl | Ne zaman iyi |
|---|---|---|
| Simple random | Herkesin seçilme şansı eşit | Population listesi varsa, varsayılan seçim |
| Stratified | Population'ı gruplara (strata) böl, her gruptan oranında seç | Grupların hepsinin temsil edilmesi gerekiyorsa |
| Cluster | Rastgele gruplar (okullar, mahalleler) seç, içlerindeki herkesi al | Bireylere ulaşmak pahalıysa |
| Systematic | Listeden her k'ıncı kişiyi al | Basit, ama listede bir düzen varsa tehlikeli |
| Convenience | Ulaşabildiğin kişiler | Hızlı keşif için; genelleme için **değil** |

**Elle örnek (stratified sampling):** 10.000 müşterinin 7.000'i bireysel, 3.000'i kurumsal. 500 kişilik bir anket yapacaksın. Simple random sampling'de şans eseri kurumsal müşteriler az gelebilir. Stratified sampling ile: bireyselden $500 \times 0{,}7 = 350$, kurumsaldan $500 \times 0{,}3 = 150$ kişi seç. Kurumsal müşteriler az ama çok önemliyse, onlardan bilerek daha fazla (örneğin 250) seçip sonuçları ağırlıklandırabilirsin (oversampling).

## Bias: verinin içindeki gizli eğilim

Aşağıdaki simülasyonda gerçekte müşterilerin %60'ı memnun. Taraflı bir yöntemle yapılan anket, n ne kadar büyük olursa olsun yanlış cevaba gider.

<!-- sim:sampling -->

Bu, bu konunun en önemli dersidir: **sample büyüklüğü rastgele hatayı (variance) azaltır, sistematik hatayı (bias) azaltmaz.** 1 milyon kişilik taraflı bir anket, 1.000 kişilik rastgele bir anketten daha kötü olabilir.

### Bias türleri

**Selection bias:** Sample, population'ı temsil etmiyor.
> **Gerçek hayatta:** Bir banka, kredi skoru modelini sadece **kredi verdiği** müşterilerin geri ödeme verisiyle eğitiyor. Reddedilenlerin ne yapacağını hiç görmedi. Model, reddedilen profildeki insanlar hakkında hiçbir şey bilmiyor (reject inference problemi).

**Survivorship bias:** Sadece "hayatta kalanları" görüyorsun.
> **Gerçek hayatta:** Savaştan dönen uçaklarda kurşun delikleri kanatlarda yoğunlaşıyordu ve ilk fikir kanatları güçlendirmekti. Ama dönen uçaklar, kanatlarından vurulup yine de dönebilenlerdi. Motordan vurulanlar hiç dönmemişti. Güçlendirilmesi gereken yer, deliklerin **olmadığı** yerlerdi. Aynı hata bugün "başarılı girişimcilerin ortak özellikleri" listelerinde de yapılır: başarısız olanlar listede yoktur.

**Non-response bias:** Cevap vermeyenler, cevap verenlerden farklı. (Simülasyondaki "gönüllü yanıt".)

**Measurement bias:** Ölçüm aracı sistematik olarak yanlış. Kalibrasyonu kaymış bir tartı, yönlendirici bir anket sorusu ("Harika hizmetimizden ne kadar memnun kaldınız?").

**Recall bias:** İnsanlar geçmişi yanlış hatırlar. "Geçen ay kaç kez fast food yediniz?" sorusuna verilen cevaplar gerçekten düşük çıkar.

**Historical bias:** Veri doğru ölçülmüş ama geçmişteki adaletsizliği yansıtıyor. Geçmişte çoğunlukla erkekleri işe almış bir şirketin verisiyle eğitilen bir CV tarama modeli, bu tercihi öğrenir.

## Data quality: altı boyut

| Boyut | Soru | Basit kontrol |
|---|---|---|
| **Accuracy** | Değerler gerçeği yansıtıyor mu? | Bir örneklemi elle doğrula; mantıksız değerler (yaş = 230) |
| **Completeness** | Eksik var mı? | Sütun başına eksik oranı; eksiklik bir desene sahip mi? |
| **Consistency** | Farklı kaynaklar aynı şeyi söylüyor mu? | CRM'deki müşteri sayısı ile faturadaki tutuyor mu? |
| **Timeliness** | Veri yeterince güncel mi? | En son kaydın tarihi; gecikme süresi |
| **Validity** | Değerler beklenen formatta ve aralıkta mı? | E-posta formatı, tarih formatı, kategori listesi |
| **Uniqueness** | Tekrarlayan kayıt var mı? | ID'ye göre duplicate sayısı |

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. Sample population'ı temsil etmiyor (selection / non-response bias).**
- *Fark etme:* sample'daki dağılımları (yaş, şehir, müşteri tipi) bilinen population dağılımlarıyla karşılaştır; cevap oranı düşükse (%10 gibi) alarm.
- *Çözüm:* random ya da stratified sampling; hatırlatmalar ve teşviklerle cevap oranını artır; **weighting** (post-stratification): az temsil edilen grupların cevaplarına daha çok ağırlık ver.

**2. Sadece bir tarafın sonucunu görmek (survivorship, reject inference).**
- *Fark etme:* "veri kimin hakkında yok?" sorusunu sor; bir filtre ya da karar, hangi kayıtların veriye gireceğini belirliyor mu?
- *Çözüm:* kaybolanları da kaydet (ayrılan müşteriler, reddedilen başvurular); küçük bir rastgele kontrol grubu (örneğin skorun altında kalsa da rastgele bir kısmına kredi vermek); sonuçları bu sınırlamayla birlikte raporla.

**3. Tanımlar zaman içinde değişiyor.**
Bir ay "aktif kullanıcı" son 30 günde giriş yapan, ertesi ay son 7 günde giriş yapan olarak tanımlanmış.
- *Fark etme:* zaman serisinde açıklanamayan sıçramalar; kodun değişiklik geçmişi.
- *Çözüm:* tanımları dokümante et (data catalog), değişiklikleri sürümle, değişiklik tarihlerini grafiklere işaretle.

**4. Ölçüm aracı kayıyor.**
- *Fark etme:* bir sensörün ortalaması yavaş yavaş artıyor ama sürecin değiştiğine dair başka işaret yok; aynı şeyi ölçen iki sensör ayrışıyor.
- *Çözüm:* düzenli kalibrasyon, referans ölçümler, otomatik veri kalitesi kontrolleri (beklenen aralık, beklenen dağılım).

## Python

```python
import pandas as pd
import numpy as np

rng = np.random.default_rng(0)
df = pd.DataFrame({
    "type": rng.choice(["individual", "corporate"], size=10_000, p=[.7, .3]),
    "satisfied": rng.random(10_000) < .6,
})

# Simple random sample
srs = df.sample(n=500, random_state=0)

# Stratified sample: her gruptan oranında
strat = df.groupby("type", group_keys=False).sample(frac=0.05, random_state=0)
print(strat["type"].value_counts())        # individual ~350, corporate ~150

# Hızlı veri kalitesi raporu
def quality(d):
    return pd.DataFrame({
        "missing_%": d.isna().mean() * 100,
        "n_unique": d.nunique(),
        "dtype": d.dtypes.astype(str),
    })
print(quality(df))
print("duplicate rows:", df.duplicated().sum())
```

## Sık yapılan hatalar

- **"Çok verimiz var, bias önemli değil" demek.** Simülasyona bak: bias n ile küçülmez.
- **Convenience sample'dan genel sonuç çıkarmak.** "Twitter'da herkes X diyor" ≠ "toplum X diyor".
- **Verinin nasıl toplandığını sormadan modele başlamak.** İlk soru her zaman: "bu satırlar nereden geliyor, hangi satırlar burada yok?"
- **Kişisel veriyi izinsiz toplamak ya da amacı dışında kullanmak.** Hem etik hem yasal bir sorun (Data ethics konusu).

## Kendini test et

<details><summary><b>1. Bir restoran, yorum sitesindeki puanlarına bakıp "müşterilerimizin %40'ı memnun değil" diyor. Bu çıkarımdaki sorun ne?</b></summary>

Voluntary response / non-response bias: yorum yazanlar genelde çok memnun ya da çok memnun olmayanlardır. Sessiz çoğunluk veride yok. Daha iyi yol: hesap ödendiğinde rastgele seçilen müşterilere kısa bir anket.
</details>

<details><summary><b>2. Bir okulda 3 sınıf var: 30, 30 ve 140 öğrenci. 40 öğrencilik bir sample'da her sınıfın oranında temsil edilmesi için kaç öğrenci seçilmeli?</b></summary>

Toplam 200. Oranlar %15, %15, %70. Stratified: 6, 6 ve 28 öğrenci.
</details>

<details><summary><b>3. Bir sağlık uygulaması, kullanıcılarının adım verisinden "günde 10.000 adım atanlar daha sağlıklı" sonucuna varıyor. Hangi bias'lar olabilir?</b></summary>

Selection bias (uygulamayı kullananlar zaten sağlığına önem veren insanlar), measurement bias (telefonu cebinde taşımayanların adımları eksik sayılır) ve en önemlisi bunun observational bir veri olması: sağlıklı insanlar daha çok yürüyor olabilir (ters nedensellik). Nedensellik iddiası için deney ya da causal inference yöntemleri gerekir.
</details>

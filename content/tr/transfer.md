## Bu konu neden var?

**Transfer öğrenme (transfer learning)**, bir görev için çok veriyle eğitilmiş bir modelin öğrendiklerini, verisi az olan ama ilişkili başka bir görevde yeniden kullanma yaklaşımıdır. Bilginin alındığı göreve **kaynak**, bilginin aktarıldığı göreve **hedef** denir. Amaç, hedef görevde az veriyle, sıfırdan eğitilen bir modelden daha iyi sonuç almaktır.

Gündelik hayatta da aynı şey olur. Araba kullanmayı bilen biri kamyonet kullanmayı birkaç saatte öğrenir, çünkü direksiyonu, pedalları ve trafik kurallarını zaten bilir; sadece aracın boyutuna ve frenine alışması gerekir. Sıfırdan başlayan biri için aynı iş haftalar sürer.

Transfer öğrenme bugün derin öğrenmede en çok kullanılan yöntemdir. Milyonlarca fotoğrafla eğitilmiş bir görüntü modeli birkaç yüz röntgenle hastalık tanımaya uyarlanır. İnternetteki milyarlarca cümleyle eğitilmiş bir dil modeli birkaç bin müşteri şikayetiyle şikayet türlerini ayırmaya uyarlanır. Bankacılıkta da aynı ihtiyaç vardır: bir ürün ya da şehir için çok veriyle kurulmuş bir model, yeni açılan bir ürün ya da şubeye az veriyle taşınmak istenir.

Kaynak modelin kendisi de çoğu zaman etiketsiz veriyle eğitilir, çünkü milyonlarca örneği tek tek etiketlemek çok pahalıdır. Bunu sağlayan yaklaşım **self-supervised learning (kendi kendini denetleyen öğrenme)** dir: etiketleri insanların vermediği, verinin kendisinden otomatik olarak üretildiği yardımcı görevlerle model eğitmek. Örneğin bir cümledeki bir kelime gizlenir ve model onu tahmin etmeye çalışır; doğru cevap cümlenin kendisinde zaten vardır. Model bu görevleri çözerken verinin yapısını öğrenir ve öğrendiği temsil daha sonra başka görevlerde de işe yarar.

**Kısaca:** transfer öğrenme bir görevde öğrenileni başka bir göreve taşır; self-supervised learning ise o ilk öğrenmeyi etiket gerektirmeden, verinin kendisinden üretilen görevlerle yapar. İkisi birlikte modern derin öğrenmenin temel tarifidir: önce etiketsiz büyük veriyle ön eğitim, sonra az etiketle uyarlama.

## Transfer öğrenmenin dili

Pan ve Yang'ın (2010) derlemesi transferi iki kavramla tanımlar. **Alan (domain)**, verinin kendisidir: hangi özellikler var ve bu özellikler nasıl dağılıyor. **Görev (task)**, ne tahmin edildiğidir: hangi etiketler var ve özelliklerle nasıl ilişkili. Kaynak ile hedef bu ikisinden birinde ya da ikisinde birden farklı olabilir:

| Durum | Ne değişiyor? | Örnek |
|---|---|---|
| Alan uyarlaması (domain adaptation) | Alan farklı, görev aynı | Bir şehirdeki gecikme modelini başka bir şehre taşımak |
| Görev transferi | Alan aynı, görev farklı | Kredi kartı müşterilerinde kurulan "kart kullanımı" modelinin temsilini "şikayet etme" tahmininde kullanmak |
| İkisi birden | Alan da görev de farklı | Genel fotoğraflarla eğitilmiş modeli röntgende hastalık tanımaya uyarlamak |

Transferin ne kadar işe yarayacağını iki şey belirler: kaynak ile hedefin **ne kadar benzediği** ve hedefte **ne kadar veri olduğu**. Benzerlik arttıkça kaynaktan taşınan bilgi daha değerlidir; hedef verisi arttıkça kaynağa daha az ihtiyaç duyulur.

**Kısaca:** transfer, kaynak ile hedefin alanı (veri dağılımı) ya da görevi (tahmin edilen şey) farklıyken yapılır; kazanç benzerlikle artar, hedef verisi arttıkça azalır.

## Dondurmak mı, ince ayar mı?

Bir sinir ağının katmanları farklı genellikte şeyler öğrenir. Yosinski ve arkadaşları (2014), görüntü ağlarının ilk katmanlarının kenar ve renk lekesi gibi hemen her görüntü görevinde işe yarayan **genel** özellikler, son katmanlarının ise eğitildiği göreve özgü **özel** özellikler öğrendiğini gösterdi. Transferin iki temel yolu bu gözleme dayanır:

- **Özellik çıkarma (feature extraction, dondurma):** kaynak ağın katmanlarının değiştirilmeden kullanıldığı, hedef verisiyle sadece en sondaki karar katmanının eğitildiği transfer yoludur. Az parametre eğitildiği için çok az veriyle çalışır ve aşırı öğrenme riski düşüktür. Ama özellikler hedef görevi anlatmaya yetmiyorsa düzeltme imkanı yoktur.
- **İnce ayar (fine-tuning):** ağın bütün ağırlıklarının kaynaktaki değerlerle başlatıldığı ve hedef verisiyle, genellikle küçük bir öğrenme hızıyla, eğitilmeye devam edildiği transfer yoludur. Bu sırada özellikler hedefe göre biraz değişebilir. Daha esnektir ama daha çok veri ister; az veriyle kaynağın bildiklerini bozabilir. Buna **yıkıcı unutma (catastrophic forgetting)** denir.

Pratik bir karar tablosu:

| | Hedef verisi az | Hedef verisi çok |
|---|---|---|
| **Kaynak çok benzer** | Dondur, sadece son katmanı eğit | İnce ayar yap |
| **Kaynak farklı** | Zor durum: ilk katmanları dondurup sonrakileri eğit ya da sadece hedef verisiyle basit bir model dene | İnce ayar yap ya da sıfırdan eğit |

Howard ve Ruder (2018) ULMFiT yönteminde ince ayarı daha güvenli hale getiren iki teknik önerdi: **katmana göre farklı öğrenme hızı** (genel bilgi taşıyan ilk katmanlar daha yavaş değişir) ve **kademeli çözme** (önce sadece son katman eğitilir, sonra katmanlar birer birer eğitime açılır).

**Tablo verisinde ince ayar.** Sinir ağı olmayan modellerde de aynı fikir uygulanabilir. En basit biçimi, kaynak modelin tahminini başlangıç noktası alıp hedefteki farkı küçük bir ikinci modelle öğrenmektir:

$$\hat{y}_{\text{hedef}}(x) = \hat{y}_{\text{kaynak}}(x) + g(x)$$

**Terimler:**
- $\hat{y}_{\text{kaynak}}(x)$: kaynakta çok veriyle eğitilmiş modelin $x$ için tahmini.
- $g(x)$: hedefteki az veriyle eğitilen düzeltme modeli; hedefte gerçekleşen değer ile kaynak tahmini arasındaki farkı (artığı) öğrenir.
- $\hat{y}_{\text{hedef}}(x)$: hedef için son tahmin. Gradyan artırmada bu, kaynak modelden "boosting'e devam etmek" demektir.

**El örneği.** Bir kurye şirketinin İstanbul'da çok veriyle eğitilmiş bir teslimat süresi modeli var ve yeni açılan bir şehirde sadece 4 teslimat kaydedilmiş:

| Teslimat | Kaynak modelin tahmini (dk) | Gerçekleşen (dk) | Fark |
|---|---|---|---|
| 1 | 22 | 25 | +3 |
| 2 | 35 | 39 | +4 |
| 3 | 28 | 30 | +2 |
| 4 | 41 | 46 | +5 |

Üç stratejiyi karşılaştıralım:

- **Sadece hedef verisi:** 4 kayıtla kurulabilecek en basit model herkese ortalamayı (35 dk) söylemektir. Ortalama mutlak hata $(10 + 4 + 5 + 11)/4 = 7{,}5$ dakika.
- **Kaynak model olduğu gibi:** ortalama mutlak hata $(3 + 4 + 2 + 5)/4 = 3{,}5$ dakika. Model teslimatların hangisinin uzun hangisinin kısa süreceğini biliyor ama yeni şehirde her şey biraz daha yavaş.
- **İnce ayar (en basit düzeltme $g(x) = $ sabit):** farkların ortalaması $+3{,}5$ dakika. Tahminler 25,5, 38,5, 31,5 ve 44,5 olur; ortalama mutlak hata $(0{,}5 + 0{,}5 + 1{,}5 + 1{,}5)/4 = 1{,}0$ dakika.

Kaynak model teslimatları birbirinden ayırmayı (hangisi uzak, hangisi trafikte) getirdi; hedef verisi sadece yeni şehre özgü kaymayı düzeltti. Dört kayıt sıfırdan bir model kurmaya yetmez ama tek bir düzeltme sayısını tahmin etmeye yeter. (Bu sayılar aynı dört kayıt üzerinde hesaplandı; gerçek değerlendirme yeni kayıtlarda yapılmalıdır. Python bölümündeki deney bunu yapıyor.)

**Kısaca:** dondurma az veriyle güvenlidir ama esnek değildir, ince ayar esnektir ama daha çok veri ister; tablo verisinde ince ayarın basit biçimi kaynak tahmine bir düzeltme modeli eklemektir.

## Negatif transfer: kaynak ne zaman zarar verir?

**Negatif transfer**, kaynaktan bilgi aktarmanın, hedef modeli sadece kendi verisiyle eğitmekten daha kötü sonuç vermesidir (Rosenstein ve arkadaşları, 2005; Wang ve arkadaşları, 2019). Genellikle kaynak ile hedef yeterince benzemediğinde ortaya çıkar. Kurye örneğinde yeni şehirde teslimatlar bisikletle yapılıyorsa trafik süreyi farklı etkiler ve akşam saatlerinde başka bir kural geçerlidir; İstanbul modelinin "bildiği" ilişkiler artık yanlış yöne çeker.

Negatif transferden korunmanın tek güvenilir yolu ölçmektir:

- Her zaman **sadece hedef verisiyle eğitilmiş bir modeli** karşılaştırma olarak tutmak ve transferin onu gerçekten geçtiğini hedefin kendi doğrulama verisinde görmek.
- Kaynak ile hedefin ne kadar farklı olduğunu ölçmek. Pratik bir yol, bir örneğin kaynaktan mı hedeften mi geldiğini tahmin eden bir sınıflandırıcı eğitmektir: bu sınıflandırıcı ikisini kolayca ayırabiliyorsa alanlar çok farklıdır ([veri kayması](#izleme)).
- Birden fazla olası kaynak varsa en benzer olanı seçmek ya da kaynağı sadece benzer alt gruplar için kullanmak.

Kaynaklar burada farklı bir noktayı da vurgular. Yosinski ve arkadaşları (2014), uzak bir görevden alınan ağırlıklarla başlamanın bile rastgele başlangıçtan iyi olduğunu buldu. He, Girshick ve Dollár (2019) ise nesne tanımada hedef verisi yeterince büyük olduğunda ve eğitim yeterince uzun sürdüğünde, rastgele başlayan modelin ön eğitimli modeli yakaladığını gösterdi; ön eğitimin asıl kazancı eğitimi hızlandırmak ve az veride başarıyı korumaktı. İki bulgu çelişmez: transferin değeri hedef verisi azaldıkça artar.

**Kısaca:** kaynak hedeften çok farklıysa transfer zarar verebilir; transferi her zaman sadece hedef verisiyle eğitilmiş bir modelle, hedefin kendi doğrulama verisinde karşılaştırmak gerekir.

## Simülasyon: yeni şehre taşınan model

<!-- sim -->

**Grafik nasıl okunur?** Üstteki haritada siyah kenarlı büyük noktalar yeni şehirdeki etiketli teslimatlar, küçük noktalar sınama için kullanılan teslimatlardır; arka plan seçili stratejinin tahminidir. Gri çizgiler ağın 12 gizli biriminin sınırlarıdır, yani ağın öğrendiği özelliklerdir; kalın çizgiler son kararda daha çok ağırlık taşır. "Özellikleri dondur" seçiliyken gri çizgiler kaynaktakiyle aynı kalır, "ince ayar" seçiliyken yeni desene doğru biraz kayar. Göstergelerde dört stratejinin aynı veriyle ulaştığı doğruluk yan yana durur. Alttaki grafik, seçilen açıda yeni şehirdeki etiket sayısı arttıkça her stratejinin doğruluğunun nasıl değiştiğini gösterir.

Her ayarı 8 farklı tohumla çalıştırdık (sıra: kaynak olduğu gibi, sıfırdan, dondurulmuş, ince ayar):

- **Yeni şehir aynıyken (0°, her sınıftan 5 etiket):** kaynak model olduğu gibi %99,8, dondurulmuş özellikler %99,0, ince ayar %91,6, sıfırdan eğitim %86,8. Desen değişmemişse kaynağa dokunmamak en iyisidir; ince ayar, 10 noktayla gereksiz yere oynayıp biraz bozdu.
- **Biraz farklıyken (20°):** her sınıftan sadece 2 etiketle kaynak olduğu gibi %93, ince ayar %86, sıfırdan %77, dondurma %77 verdi. 5 etiketle dondurma %94,9'a çıkıp en iyisi oldu; 20 etiketle eğitilen üç strateji de %98 civarında buluştu.
- **Belirgin farklıyken (45°):** kaynak olduğu gibi %56'ya düştü. 5 etiketle ince ayar %90,4 ile en iyisiydi (sıfırdan %87, dondurma %87,3).
- **Çok farklıyken (90°):** kaynak olduğu gibi %20, yani yazı turadan kötü; desen ters dönmüş. 20 etiketle sıfırdan eğitim %97,9'a ulaştı, ince ayar %93,5'te, dondurma %89,5'te kaldı. 60 etiketle bile dondurma %89,5'i geçemedi: kaynağın özellikleri yeni deseni anlatmaya yetmiyor. Bu, negatif transferin ta kendisidir.

**Kısaca:** benzer bir kaynakla az veride transfer büyük kazanç sağlar; kaynak hedeften uzaklaştıkça önce dondurma, sonra ince ayar avantajını kaybeder ve yeterince veri varsa sıfırdan eğitim öne geçer.

## Self-supervised learning: etiketi veriden üretmek

Self-supervised learning'in temel aracı **ön görevdir (pretext task)**: asıl ilgilenilen görev olmayan, etiketi veriden otomatik çıkarılabilen ve sadece modele verinin yapısını öğretmek için kurulan yardımcı bir görev. Model önce bu görevle eğitilir, sonra öğrendiği temsil asıl göreve, yani **aşağı akış görevine (downstream task)**, transfer edilir. Başlıca ön görev aileleri şunlardır:

- **Maskeli tahmin:** verinin bir kısmı gizlenir ve model onu geri kurmaya çalışır. BERT (Devlin ve arkadaşları, 2019) cümlelerdeki kelimelerin %15'ini gizleyip tahmin eder. Masked autoencoder (MAE, He ve arkadaşları, 2022) bir görüntünün parçalarının %75'ini gizleyip geri kurar.
- **Sonraki öğeyi tahmin:** GPT gibi dil modelleri, bir metindeki bir sonraki kelimeyi tahmin ederek eğitilir. Etiket metnin kendisidir.
- **Karşılaştırmalı (contrastive) öğrenme:** aynı örnekten üretilen iki farklı bozulmuş kopyanın (iki "görünüm") temsillerini birbirine yaklaştıran, farklı örneklerin temsillerini ise birbirinden uzaklaştıran öğrenme yöntemidir. SimCLR (Chen ve arkadaşları, 2020) ve MoCo bu ailenin bilinen üyeleridir. BYOL ve SimSiam gibi yöntemler negatif örnek kullanmadan benzer bir sonuca ulaşır.

**Karşılaştırmalı kayıp.** SimCLR'ın kullandığı **InfoNCE** kaybı, bir görüntünün eşini diğer görüntüler arasından bulma sorusunu bir sınıflandırma problemine çevirir:

$$\ell_i = -\log \frac{\exp\big(\text{sim}(z_i, z_{i^+})/\tau\big)}{\sum_{k \ne i} \exp\big(\text{sim}(z_i, z_k)/\tau\big)}$$

**Terimler:**
- $z_i$: $i$. görünümün temsili (birim uzunluğa normalleştirilmiş vektör).
- $z_{i^+}$: aynı görüntünün diğer görünümü, yani "pozitif" eş.
- $\text{sim}(a, b)$: kosinüs benzerliği; $-1$ ile $1$ arası.
- $\tau$ (tau): sıcaklık; küçük $\tau$ benzerlik farklarını büyütür ve modeli zor negatiflere odaklar.
- Payda: pozitif dahil, $i$ dışındaki bütün görünümlerin toplamı. Kayıp, pozitifin bu toplamdaki payı büyüdükçe küçülür.

**El örneği.** Bir görünümün pozitif eşine benzerliği 0,9, üç negatife benzerlikleri 0,2, 0,1 ve $-0{,}3$ olsun ve $\tau = 0{,}5$. Benzerlikleri $\tau$'ya bölüp üstel alırsak $e^{1{,}8} = 6{,}05$, $e^{0{,}4} = 1{,}49$, $e^{0{,}2} = 1{,}22$ ve $e^{-0{,}6} = 0{,}55$ olur. Pozitifin payı $6{,}05 / (6{,}05 + 1{,}49 + 1{,}22 + 0{,}55) = 0{,}65$ ve kayıp $-\ln 0{,}65 = 0{,}43$'tür. Pozitif eşe benzerlik 0,9 değil 0,5 olsaydı pay 0,46'ya düşer, kayıp 0,79'a çıkardı. Model eğitim boyunca aynı görüntünün görünümlerini birbirine benzetmeye ve farklı görüntüleri ayırmaya zorlanır.

**Temsilin neye duyarsız olacağını bozmalar belirler.** Model, iki görünüm arasında değişen özellikleri görmezden gelmeyi öğrenir. Görünümler birbirinden kaydırılarak üretiliyorsa model kaymaya duyarsız olur; renkleri değiştirilerek üretiliyorsa renge duyarsız olur. Chen ve arkadaşları (2020) bozmaların bileşiminin (kırpma ve renk değişimi birlikte) sonucu en çok etkileyen tasarım kararı olduğunu buldu. Bu yüzden bozmalar aşağı akış görevine göre seçilmelidir: renk, hastalığı belirleyen işaretse renk bozması kullanılmamalıdır.

**Temsilin kalitesi nasıl ölçülür?** En yaygın yöntem **doğrusal sınamadır (linear probe)**: öğrenilen temsil değiştirilmeden, üzerine sadece doğrusal bir sınıflandırıcı (örneğin lojistik regresyon) az etiketle eğitilir ve bu sınıflandırıcının doğruluğuna bakılır. Doğrusal bir sınıflandırıcı bile iyi sonuç veriyorsa temsil sınıfları ayıran bilgiyi kolay erişilebilir biçimde taşıyor demektir.

**Tablo verisinde durum farklı.** Görüntü ve metinde self-supervised ön eğitim büyük başarı sağladı. Tablo verisinde ise sonuçlar karışıktır: Grinsztajn ve arkadaşlarının (2022) karşılaştırmasında orta büyüklükteki tablo verilerinde ağaç tabanlı modeller derin öğrenme modellerini çoğunlukla geride bıraktı. Tablo verisinde anlamlı bozmalar tanımlamak da zordur; bir müşterinin yaşını rastgele değiştirmek, bir fotoğrafı kırpmak gibi "aynı şeyin farklı görünümü" değildir. Bu yüzden tablo verisinde transfer çoğunlukla yukarıdaki düzeltme modeli ya da havuzlama gibi basit yollarla yapılır.

**Kısaca:** self-supervised learning etiketi verinin kendisinden üretir (maskeli tahmin, sonraki öğe, karşılaştırmalı öğrenme); öğrenilen temsilin neye duyarsız olacağını bozmalar belirler ve kalite doğrusal sınamayla ölçülür. Görüntü ve metinde çok güçlüdür, tablo verisinde ise kazancı sınırlıdır.

## Python ile

İki deney yaptık. Birincisi tablo verisinde transfer: bir kurye şirketinin kaynak şehirde 20.000 teslimatla eğittiği süre modelini, sadece 30 ile 1.000 arası teslimatı olan yeni bir şehre taşıdık. Yeni şehir ya kaynağa benziyor (trafik biraz hafif, yağmur daha etkili) ya da çok farklı (bisikletli kuryeler, akşam saatlerinde başka bir kural). Dört stratejiyi 5.000 yeni teslimatta ortalama mutlak hatayla karşılaştırdık. Gürültünün kendisi yaklaşık 2,4 dakikalık bir hata tabanı oluşturuyor; hiçbir model bunun altına inemez.

İkincisi self-supervised learning: el yazısı rakamları rastgele birer piksel kaydırdık (tarayıcının rakamları tam ortalamadığı bir durum). Sonra etiketleri hiç kullanmadan, numpy ile yazdığımız küçük bir SimCLR modelini eğittik: her rakamın iki rastgele bozulmuş görünümü üretildi ve ağ bunları eşleştirmeyi öğrendi. Son olarak öğrenilen temsilin üzerine az etiketle doğrusal bir sınıflandırıcı eğitip ham piksellerle ve aynı ağın eğitilmemiş haliyle karşılaştırdık.

```python
import numpy as np, pandas as pd

# ---------- 1) Transfer: bir şehirde eğitilen teslimat süresi modelini yeni şehre taşımak ----------
from sklearn.ensemble import HistGradientBoostingRegressor as HGB
from sklearn.metrics import mean_absolute_error

def city(n, r, kind):            # bir şehirde n teslimat: süre (dakika) ve özellikler
    km = r.uniform(0.5, 12, n); traffic = r.uniform(0, 1, n); hour = r.integers(8, 23, n)
    rain = (r.random(n) < 0.25).astype(float); kg = r.uniform(0.2, 15, n)
    rush = ((hour >= 17) & (hour <= 19)).astype(float)
    t = 8 + 3.2 * km * (1 + 0.8 * traffic) + 6 * rush + 4 * rain + 0.15 * kg      # kaynak şehir
    if kind == "benzer":  t = 0.85 * t + 2 + 3 * rain                             # trafik biraz hafif, yağmur daha etkili
    if kind == "farklı":  t = 10 + 1.2 * km + 14 * traffic + 10 * (hour >= 21) + 0.6 * kg   # bisikletli kuryeler
    return np.c_[km, traffic, hour, rain, kg], t + r.normal(0, 3, n)

Xs, ys = city(20000, np.random.default_rng(0), "kaynak")
src = HGB(random_state=0).fit(Xs, ys)                                  # kaynak şehirde eğitilmiş model
rows = []
for kind in ["benzer", "farklı"]:
    Xte, yte = city(5000, np.random.default_rng(1), kind)
    for n in [30, 100, 300, 1000]:
        res = {}
        for s in range(5):
            Xt, yt = city(n, np.random.default_rng(10 + s), kind)
            pred = {}
            pred["sadece hedef"] = HGB(random_state=s, min_samples_leaf=5).fit(Xt, yt).predict(Xte)
            pred["kaynak olduğu gibi"] = src.predict(Xte)
            # ince ayar: kaynağın tahmininden başla, hedefteki farkı (artığı) küçük bir modelle öğren
            fix = HGB(max_iter=60, learning_rate=0.05, max_depth=3, min_samples_leaf=5, random_state=s).fit(Xt, yt - src.predict(Xt))
            pred["ince ayar (kaynak + düzeltme)"] = src.predict(Xte) + fix.predict(Xte)
            # havuzlama: iki şehrin verisi birlikte, "hangi şehir" sütunuyla
            pool = HGB(random_state=s).fit(np.vstack([np.c_[Xs, np.zeros(len(Xs))], np.c_[Xt, np.ones(n)]]), np.concatenate([ys, yt]))
            pred["havuzlama + şehir sütunu"] = pool.predict(np.c_[Xte, np.ones(len(Xte))])
            for k, p in pred.items(): res.setdefault(k, []).append(mean_absolute_error(yte, p))
        rows += [[kind, n, k, np.mean(v)] for k, v in res.items()]
df = pd.DataFrame(rows, columns=["yeni şehir", "n", "yöntem", "MAE"]).pivot_table(index=["yeni şehir", "yöntem"], columns="n", values="MAE", sort=False)
print("Yeni şehirdeki ortalama mutlak hata (dakika), n = yeni şehirdeki etiketli teslimat")
print(df.round(2))

# ---------- 2) Self-supervised: etiket kullanmadan contrastive öğrenme (SimCLR fikri, numpy ile) ----------
from sklearn.datasets import load_digits
from sklearn.linear_model import LogisticRegression
X, y = load_digits(return_X_y=True); X = X / 16
order = np.random.default_rng(0).permutation(len(y)); X, y = X[order], y[order]

def shift(A, r):                 # her görüntüyü rastgele en fazla 1 piksel kaydır (kenar sıfırla dolar)
    B = np.pad(A.reshape(-1, 8, 8), ((0, 0), (1, 1), (1, 1))); out = np.empty((len(A), 8, 8))
    for i in range(len(A)):
        dx, dy = r.integers(-1, 2, 2); out[i] = B[i, 1 + dy:9 + dy, 1 + dx:9 + dx]
    return out.reshape(-1, 64)
X = shift(X, np.random.default_rng(9))       # tarayıcı rakamları hep tam ortalamıyor
Xu, yu, Xte, yte = X[:1200], y[:1200], X[1200:], y[1200:]
def augment(A, r):                            # aynı rakamın iki farklı "görünümü"
    B = shift(A, r) * (r.random(A.shape) > 0.15)
    return np.clip(B + r.normal(0, 0.1, B.shape), 0, 1)

r = np.random.default_rng(1); D, H, Z, tau = 64, 256, 64, 0.2
W1 = r.normal(0, np.sqrt(2 / D), (D, H)); b1 = np.zeros(H); W2 = r.normal(0, np.sqrt(1 / H), (H, Z)); b2 = np.zeros(Z)
params = [W1, b1, W2, b2]; m1 = [np.zeros_like(p) for p in params]; m2 = [np.zeros_like(p) for p in params]; t = 0
W1_0, b1_0 = W1.copy(), b1.copy()
encode0 = lambda A: np.maximum(A @ W1_0 + b1_0, 0)    # karşılaştırma: aynı ağ, eğitilmeden (rastgele ağırlıklar)
encode = lambda A: np.maximum(A @ W1 + b1, 0)          # öğrenilen temsil: gizli katman
for epoch in range(150):
    idx = r.permutation(len(Xu))
    for s in range(0, len(idx), 256):
        bi = idx[s:s + 256]; B = len(bi)
        A = np.vstack([augment(Xu[bi], r), augment(Xu[bi], r)])   # etiket yok, sadece iki görünüm
        h1 = A @ W1 + b1; a1 = np.maximum(h1, 0); hz = a1 @ W2 + b2
        nr = np.linalg.norm(hz, axis=1, keepdims=True) + 1e-8; z = hz / nr
        S = z @ z.T / tau; np.fill_diagonal(S, -1e9); S -= S.max(1, keepdims=True)
        Wm = np.exp(S); Wm /= Wm.sum(1, keepdims=True)
        pos = np.concatenate([np.arange(B, 2 * B), np.arange(0, B)])   # her görüntünün eşi
        Pm = np.zeros_like(Wm); Pm[np.arange(2 * B), pos] = 1
        Gz = ((Wm - Pm) + (Wm - Pm).T) @ z / tau / (2 * B)            # InfoNCE kaybının gradyanı
        Gh = (Gz - z * (z * Gz).sum(1, keepdims=True)) / nr
        Ga = Gh @ W2.T; Ga[h1 <= 0] = 0
        t += 1
        for p, g, a, v in zip(params, [A.T @ Ga, Ga.sum(0), a1.T @ Gh, Gh.sum(0)], m1, m2):   # Adam
            a *= 0.9; a += 0.1 * g; v *= 0.999; v += 0.001 * g * g
            p -= 1e-3 * (a / (1 - 0.9 ** t)) / (np.sqrt(v / (1 - 0.999 ** t)) + 1e-8)

rows = []
for n in [2, 5, 10, 30]:
    for s in range(10):
        rr = np.random.default_rng(s); ix = np.concatenate([rr.choice(np.where(yu == c)[0], n, replace=False) for c in range(10)])
        rows.append([n, "ham pikseller", LogisticRegression(max_iter=3000).fit(Xu[ix], yu[ix]).score(Xte, yte)])
        rows.append([n, "eğitilmemiş ağın temsili", LogisticRegression(max_iter=3000).fit(encode0(Xu[ix]), yu[ix]).score(encode0(Xte), yte)])
        rows.append([n, "contrastive temsil", LogisticRegression(max_iter=3000).fit(encode(Xu[ix]), yu[ix]).score(encode(Xte), yte)])
print("\nRakamlar: her sınıftan n etiketle doğrusal sınıflandırıcının test doğruluğu")
print(pd.DataFrame(rows, columns=["n", "girdi", "doğruluk"]).pivot_table(index="girdi", columns="n", values="doğruluk").round(3))
print("1200 etiketin hepsiyle: ham pikseller", round(LogisticRegression(max_iter=3000).fit(Xu, yu).score(Xte, yte), 3),
      "| eğitilmemiş ağ", round(LogisticRegression(max_iter=3000).fit(encode0(Xu), yu).score(encode0(Xte), yte), 3),
      "| contrastive temsil", round(LogisticRegression(max_iter=3000).fit(encode(Xu), yu).score(encode(Xte), yte), 3))
```

Çıktı:

```
Yeni şehirdeki ortalama mutlak hata (dakika), n = yeni şehirdeki etiketli teslimat
n                                          30     100    300    1000
yeni şehir yöntem                                                   
benzer     sadece hedef                    4.55   3.78   3.16   2.73
           kaynak olduğu gibi              4.12   4.12   4.12   4.12
           ince ayar (kaynak + düzeltme)   2.92   2.78   2.52   2.45
           havuzlama + şehir sütunu        3.14   2.67   2.55   2.50
farklı     sadece hedef                    4.08   3.26   2.96   2.67
           kaynak olduğu gibi             12.57  12.57  12.57  12.57
           ince ayar (kaynak + düzeltme)   5.05   4.02   3.48   3.36
           havuzlama + şehir sütunu        9.41   4.80   3.35   2.73

Rakamlar: her sınıftan n etiketle doğrusal sınıflandırıcının test doğruluğu
n                            2      5      10     30
girdi                                               
contrastive temsil        0.342  0.473  0.592  0.767
eğitilmemiş ağın temsili  0.299  0.382  0.464  0.620
ham pikseller             0.292  0.368  0.421  0.493
1200 etiketin hepsiyle: ham pikseller 0.583 | eğitilmemiş ağ 0.819 | contrastive temsil 0.888
```

Sonuçları şöyle okuyabiliriz:

1. **Benzer şehirde transfer çok kazandırdı.** 30 teslimatla ince ayar 2,92 dakika hata verdi; sadece hedef verisiyle eğitilen model 4,55, kaynak model olduğu gibi 4,12 dakikada kaldı. Kaynak model desenin genelini, düzeltme modeli şehre özgü farkı getirdi. 1.000 teslimatta fark kapanmaya başladı (2,45 ile 2,73).
2. **Farklı şehirde transfer zarar verdi.** Kaynak model olduğu gibi 12,57 dakika hata verdi. İnce ayar her veri miktarında sadece hedef verisinin gerisinde kaldı (30 teslimatta 5,05'e karşı 4,08). Havuzlama 30 teslimatta 9,41 ile en kötüsüydü: model 20.000 kaynak kaydının ağırlığı altında yeni şehrin 30 kaydını neredeyse görmedi. Negatif transfer budur ve onu ancak hedefin kendi verisinde ölçerek görebiliriz.
3. **Self-supervised temsil, aynı etiketle çok daha iyi sonuç verdi.** Her sınıftan 10 etiketle doğrusal sınıflandırıcı ham piksellerde %42, eğitilmemiş ağın temsilinde %46, karşılaştırmalı öğrenmeyle eğitilmiş temsilde %59 doğruluğa ulaştı; 30 etiketle sayılar %49, %62 ve %77 oldu. Kazancın bir kısmı ağın doğrusal olmayan yapısından geliyor (eğitilmemiş ağ da hamdan iyi), ama asıl sıçrama etiket kullanmayan eğitimden geliyor. 1.200 etiketin hepsi kullanıldığında bile fark sürdü (%58, %82, %89): eğitimde kullanılan kaydırma bozmaları ağa kaymaya duyarsız olmayı öğretti ve ham piksellerle çalışan doğrusal bir model bunu hiçbir etiket miktarıyla öğrenemez.

## Sık görülen sorunlar ve nasıl çözülür?

**Transfer edilen model, sadece hedef verisiyle eğitilen modelden kötü (negatif transfer).** Kaynak ile hedef yeterince benzemiyor. *Çözüm:* her zaman sadece hedef verisiyle eğitilmiş bir karşılaştırma modeli tutmak, alanların farkını bir "kaynak mı hedef mi" sınıflandırıcısıyla ölçmek, daha benzer bir kaynak seçmek ya da kaynağı sadece ilk katmanlar için kullanmak.

**İnce ayar az veriyle kaynağın bildiklerini bozdu.** Öğrenme hızı çok yüksek ya da çok uzun eğitildi (yıkıcı unutma). *Çözüm:* küçük öğrenme hızı, katmana göre farklı öğrenme hızları, önce sadece son katmanı eğitip katmanları kademeli açmak, hedefin doğrulama verisiyle erken durdurmak.

**Dondurulmuş özelliklerle doğruluk bir yerde takılıyor, veri eklemek işe yaramıyor.** Kaynağın özellikleri hedef görevi anlatmaya yetmiyor. *Çözüm:* son birkaç katmanı ince ayara açmak, daha genel (daha erken) bir katmanın çıktısını özellik olarak kullanmak.

**Havuzlanan veride hedef kaybolup gidiyor.** Kaynak verisi hedeften kat kat büyük olduğu için model hedefe özgü farkları öğrenmiyor. *Çözüm:* hedef örneklerine daha büyük ağırlık vermek, alan bilgisini bir özellik olarak eklemek, ya da havuzlama yerine kaynak tahmine düzeltme modeli eklemek.

**Ön eğitimde kullanılan veri hedef görevin test verisini içeriyor.** Büyük hazır modeller internetten toplanan veriyle eğitildiği için test örneklerini ezberlemiş olabilir ve sonuç gerçekte olduğundan iyi görünür ([veri sızıntısı](#leakage)). *Çözüm:* modelin hangi veriyle eğitildiğini belgelerden kontrol etmek, test verisini kendi kurumundan, yakın tarihli ve yayımlanmamış kaynaklardan seçmek.

**Self-supervised temsil aşağı akış görevinde işe yaramıyor.** Bozmalar yanlış seçilmiş olabilir: model, aşağı akış görevi için önemli olan bir bilgiye karşı duyarsız hale getirilmiştir. *Çözüm:* bozmaları göreve göre seçmek (rengin önemli olduğu görevde renk bozmasını kaldırmak), doğrusal sınamayla birkaç bozma kombinasyonunu karşılaştırmak.

**Tablo verisinde derin ön eğitim beklenen kazancı getirmiyor.** Tablo verisinde anlamlı bozmalar tanımlamak zordur ve ağaç tabanlı modeller zaten güçlüdür. *Çözüm:* önce gradyan artırmayla iyi bir temel kurmak; transfer gerekiyorsa kaynak tahmine düzeltme modeli eklemek ya da havuzlamayı denemek.

## Kendini sına

<details><summary>1. Kaynak model yeni bir şubedeki 5 müşteri için 10, 20, 15, 30 ve 25 bin TL harcama tahmin ediyor; gerçekleşenler 12, 23, 16, 33 ve 26. En basit ince ayarla (sabit düzeltme) tahminler ne olur?</summary>

Farklar +2, +3, +1, +3, +1; ortalaması +2. İnce ayarlı tahminler 12, 22, 17, 32 ve 27 bin TL olur.
</details>

<details><summary>2. Hedefte sadece 50 etiketli örnek var ve kaynak çok benzer. Dondurma mı ince ayar mı denersin?</summary>

Önce dondurma: kaynak çok benzer olduğu için özellikleri büyük olasılıkla yeterlidir ve az veriyle sadece son katmanı eğitmek aşırı öğrenme riskini düşük tutar. İnce ayar denenecekse küçük öğrenme hızı ve erken durdurmayla denenmelidir.
</details>

<details><summary>3. Bir "kaynak mı hedef mi" sınıflandırıcısı iki alanı %99 doğrulukla ayırabiliyor. Bu ne anlama gelir?</summary>

Alanlar çok farklıdır: özelliklerin dağılımı belirgin şekilde değişmiştir. Transferin işe yarayacağı garanti değildir ve negatif transfer riski yüksektir; sadece hedef verisiyle eğitilmiş modelle mutlaka karşılaştırılmalıdır.
</details>

<details><summary>4. InfoNCE'de pozitif eşe benzerlik 0,8, iki negatife benzerlik 0 ve 0 ve τ = 1. Kayıp nedir?</summary>

Pay $e^{0{,}8} = 2{,}23$, payda $2{,}23 + 1 + 1 = 4{,}23$. Pozitifin payı $2{,}23/4{,}23 = 0{,}53$ ve kayıp $-\ln 0{,}53 \approx 0{,}64$.
</details>

<details><summary>5. Cilt lekesi fotoğraflarından hastalık tanıyacak bir model için self-supervised ön eğitim yapıyorsun. Renk değişimi bozmasını kullanmalı mısın?</summary>

Dikkatli olmak gerekir. Lekenin rengi tanı için önemli bir işaretse, renk bozması modeli renge duyarsız hale getirir ve tam da ihtiyaç duyulan bilgiyi siler. Kırpma, döndürme gibi tanıyı değiştirmeyen bozmalar tercih edilmeli ve kararı doğrusal sınamayla karşılaştırma vermelidir.
</details>

<details><summary>6. Kaynak 1 milyon, hedef 200 kayıtlık iki veri kümesini havuzlayıp tek model eğittin ve hedefte sonuç kötü. Neden ve ne yapmalı?</summary>

Model 1 milyon kaynak kaydının ağırlığı altında hedefin 200 kaydına neredeyse hiç uyum sağlamaz. Hedef örneklerine daha büyük ağırlık vermek, alan bilgisini özellik olarak eklemek ya da kaynak modelin tahminine hedefte eğitilen bir düzeltme modeli eklemek denenebilir.
</details>

## Bu konu neden var?

Yeni bir şehre taşındın ve bir evin kirasının makul olup olmadığını merak ediyorsun. En doğal yol, o eve en çok benzeyen birkaç evin kirasına bakmaktır: aynı semtte, benzer büyüklükte, benzer yaşta evler. Onların kirası 20 bin TL civarındaysa, bu evin kirası da muhtemelen o civardadır. **k-en yakın komşu** (k-nearest neighbours, k-NN) yöntemi tam olarak bu sağduyuya dayanır: yeni bir gözlemin sınıfını ya da değerini, ona **en çok benzeyen $k$ gözlemin** sınıfına ya da değerine bakarak tahmin eder.

k-NN'nin ilginç bir özelliği, aslında hiçbir şey "öğrenmemesidir". Lojistik regresyon gibi modeller eğitim sırasında katsayılar hesaplar ve sonra veriyi atabilir. k-NN ise bütün eğitim verisini olduğu gibi saklar ve asıl işi tahmin anında yapar: yeni nokta gelince bütün eğitim noktalarına olan mesafesini ölçer, en yakın $k$ tanesini bulur ve onların oyunu sayar. Bu yüzden ona **tembel öğrenen** (lazy learner) denir. Eğitimi anlıktır ama tahmin zamanı pahalıdır, çünkü her tahminde bütün veriye bakmak gerekir.

k-NN basit olduğu için önemlidir: neredeyse hiç varsayım yapmaz, karmaşık sınır şekillerini kendiliğinden takip edebilir ve sonucunu açıklamak kolaydır ("bu müşteriye benzeyen 5 müşterinin 4'ü ayrıldı"). Ayrıca öneri sistemleri, benzer ürün bulma, anomali tespiti ve eksik değer doldurma gibi pek çok yöntemin temelinde aynı "benzerini bul" fikri yatar.

> **Gerçek hayatta:** bir e-ticaret sitesi "bu ürüne bakanlar şunlara da baktı" önerileri için ürünleri birer vektörle temsil ediyor ve her ürüne en yakın 10 ürünü gösteriyor. Milyonlarca ürün arasında bunu her istekte hesaplamak çok yavaş olacağı için, en yakın komşuları yaklaşık olarak ama çok hızlı bulan özel yapılar (approximate nearest neighbour indeksleri) kullanılıyor.

**Kısaca:** k-NN, yeni bir gözlemi kendisine en çok benzeyen $k$ gözleme bakarak sınıflandırır; öğrenmez, saklar ve tahmin anında karşılaştırır.

## Nasıl çalışır: adım adım bir örnek

Bir banka, yeni bir müşterinin bir ürünü alıp almayacağını tahmin etmek istiyor. Elimizde iki özelliği bilinen altı eski müşteri var:

| Müşteri | Yaş | Aylık gelir (TL) | Ürünü aldı mı? |
|---|---|---|---|
| A | 25 | 40.000 | Evet |
| B | 30 | 45.000 | Evet |
| C | 45 | 42.000 | Hayır |
| D | 52 | 60.000 | Hayır |
| E | 28 | 80.000 | Hayır |
| F | 60 | 48.000 | Hayır |

Yeni müşteri Q: **33 yaşında, aylık 47.000 TL** geliri var. $k = 3$ ile karar verelim. Algoritmanın üç adımı var: Q'nun her eski müşteriye olan mesafesini hesapla, en yakın üç müşteriyi seç ve onların çoğunluğunun cevabını ver.

**İlk deneme: ham değerlerle.** Q ile F arasındaki Öklid mesafesi $\sqrt{(33 - 60)^2 + (47.000 - 48.000)^2} = \sqrt{729 + 1.000.000} \approx 1.000$. Aynı hesapla A'ya yaklaşık 7.000, B'ye 2.000, C'ye 5.000, D'ye 13.000, E'ye 33.000. En yakın üç müşteri F, B ve C; oyları Hayır, Evet, Hayır; karar **Hayır**.

Ama bu sonuçta bir tuhaflık var. Q'ya "en yakın" müşteri, ondan 27 yaş büyük olan F çıktı. Sebep şu: gelir binlerce TL ile ölçülüyor, yaş ise onlarca yılla. 27 yaşlık fark mesafeye $27^2 = 729$ eklerken, 1.000 TL'lik gelir farkı $1.000.000$ ekliyor. Yani mesafe neredeyse tamamen gelire bakıyor ve yaş hiç dikkate alınmıyor. Bunun bir yaşın bin liradan daha az önemli olmasıyla ilgisi yok; tamamen ölçü birimlerinden kaynaklanıyor.

**İkinci deneme: ölçeklendirerek.** Her özelliği ortalamasını çıkarıp standart sapmasına bölerek **z-skora** çevirelim ([Ölçekleme](#olcekleme)). Yaşın ortalaması 40, standart sapması 13,2; gelirin ortalaması 52.500, standart sapması 13.877. Q'nun z-skorları $(33 - 40)/13{,}2 = -0{,}53$ ve $(47.000 - 52.500)/13.877 = -0{,}40$. Artık iki özellik de "kaç standart sapma uzakta" cinsinden ölçüldüğü için eşit söz hakkına sahip. Yeni mesafeler: B'ye 0,27, A'ya 0,79, C'ye 0,98, D'ye 1,72, F'ye 2,05, E'ye 2,41. En yakın üç müşteri B, A ve C; oyları Evet, Evet, Hayır; karar **Evet**.

Aynı veri, aynı yöntem, sadece ölçeklendirme farkıyla zıt karar. Bu yüzden k-NN'de **ölçekleme şarttır**.

**Kısaca:** k-NN mesafe hesapladığı için özelliklerin birimine çok duyarlıdır; ölçeklemeden kullanılırsa büyük sayılarla ölçülen özellik kararı tek başına belirler.

## Mesafe ölçüleri: "benzer" ne demek?

k-NN'nin bütün gücü "yakınlık" tanımından gelir ve bu tanım veriye göre değişir. En yaygın üç ölçü şunlardır:

$$d_{Öklid} = \sqrt{\sum_i (a_i-b_i)^2} \qquad d_{Manhattan} = \sum_i |a_i-b_i| \qquad \cos\theta = \frac{A\cdot B}{\|A\|\,\|B\|}$$

**Terimler:**
- $a_i$, $b_i$: iki gözlemin $i$. özellikteki değerleri.
- **Öklid mesafesi**: iki nokta arasındaki kuş uçuşu mesafe. Farkların kareleri toplanıp karekökü alınır; büyük farklar kareleme yüzünden daha çok ağırlık alır.
- **Manhattan mesafesi**: farkların mutlak değerlerinin toplamı. Adı, ızgara biçimindeki Manhattan sokaklarında bir noktadan diğerine ancak dik açılarla yürüyerek gidilebilmesinden gelir. Tek bir özellikteki büyük farka Öklid kadar aşırı tepki vermez.
- $A \cdot B$: iki vektörün iç çarpımı, yani karşılıklı elemanların çarpımlarının toplamı.
- $\|A\|$: vektörün uzunluğu, $\sqrt{\sum a_i^2}$.
- $\cos\theta$: **kosinüs benzerliği**, iki vektör arasındaki açının kosinüsü. 1 aynı yön, 0 ilgisiz, −1 zıt yön. Vektörlerin büyüklüğüne değil, yalnızca yönüne bakar.

**Elle örnek.** $a = (1, 2, 3)$ ve $b = (4, 0, 3)$ noktaları için farklar $3$, $-2$, $0$. Öklid mesafesi $\sqrt{9 + 4 + 0} = 3{,}61$, Manhattan mesafesi $3 + 2 + 0 = 5$.

Kosinüs benzerliğinin neden ayrı bir yeri olduğunu metin üzerinden görelim. Bir belgede "faiz" 2 kez, "kredi" 1 kez geçiyor: $(2, 1)$. Aynı konudaki çok daha uzun bir belgede "faiz" 20, "kredi" 10 kez geçiyor: $(20, 10)$. Öklid mesafesi bunları çok uzak sayar ($\sqrt{18^2 + 9^2} \approx 20$), çünkü biri uzun biri kısa. Oysa ikisi de aynı konuyu aynı oranlarla anlatıyor; kosinüs benzerliği $\frac{2 \cdot 20 + 1 \cdot 10}{\sqrt 5 \cdot \sqrt{500}} = \frac{50}{50} = 1$, yani tam aynı yön. Metin ve embedding vektörlerinde bu yüzden kosinüs tercih edilir.

| Uzaklık | Ne zaman |
|---|---|
| Öklid | Sürekli değişkenler, az sayıda boyut |
| Manhattan | Çok boyut, ızgara yapısı, aykırı değerlere daha az duyarlılık |
| Kosinüs | Metin, embedding: yön önemli, büyüklük değil |
| Hamming | Kategorik değişkenler: kaç özellikte farklılar? |
| Jaccard | Kümeler: iki müşterinin aldığı ürünlerin ne kadarı ortak? |
| Gower | Sayısal ve kategorik değişkenlerin karıştığı veriler |

Son üçünü kısaca açalım. **Hamming** mesafesi, iki gözlemin kaç özellikte farklı olduğunu sayar: (İstanbul, Gold, kadın) ile (İstanbul, Classic, erkek) arasında mesafe 2'dir. **Jaccard** benzerliği, iki kümenin kesişiminin birleşimine oranıdır: bir müşteri {ekmek, süt, yumurta}, diğeri {süt, yumurta, peynir} aldıysa ortak 2, toplam farklı 4 ürün var, benzerlik $2/4 = 0{,}5$. **Gower** mesafesi ise her değişken için ayrı bir 0–1 arası fark hesaplar (sayısal değişkende aralığa bölünmüş fark, kategorik değişkende "aynı mı farklı mı") ve bunların ortalamasını alır; yaş, şehir ve gelirin bir arada olduğu müşteri verisi için uygundur.

**Kısaca:** "yakınlık" veriye göre seçilir; sürekli verilerde Öklid ya da Manhattan, metinde kosinüs, kategoride Hamming, kümelerde Jaccard, karışık verilerde Gower kullanılır.

## k nasıl seçilir?

$k$, k-NN'nin tek ama çok önemli ayarıdır. **Küçük k** (örneğin 1) her tahmini tek bir komşuya bağlar. Model eğitim verisindeki her ayrıntıyı, gürültü dahil, takip eder; yanlış etiketlenmiş tek bir nokta bile çevresinde küçük bir "ada" oluşturur. Bu, ezberlemedir (overfit). **Büyük k** ise çok sayıda komşunun ortalamasını alır; gürültü bastırılır ama sınır o kadar düzleşir ki gerçek kıvrımlar da kaybolur (underfit). En uç durumda $k$ eğitim verisinin tamamı olursa, model her yere çoğunluk sınıfını söyler.

Doğru $k$ bu ikisinin dengesidir ve [cross-validation](#capraz-dogrulama) ile seçilir: birkaç $k$ değeri denenir ve görmediği veride en iyi sonucu vereni alınır. İki sınıflı problemlerde oyların eşit çıkmaması için tek sayılı $k$ kullanılır. Bir başka seçenek de **ağırlıklı oylamadır**: her komşunun oyu mesafesiyle ters orantılı tutulur ($1/d$), böylece çok yakın bir komşu, uzaktaki birkaç komşudan daha çok söz hakkı alır.

<!-- sim -->

**Kısaca:** küçük $k$ ezberler, büyük $k$ fazla düzleştirir; en iyi $k$ cross-validation ile bulunur.

## Boyutun laneti: çok özellikte "yakın" kalmaz

k-NN'nin en önemli zayıflığı, özellik sayısı arttıkça ortaya çıkar. Bunu sezgisel olarak şöyle düşünebilirsin. Bir çizgi üzerine (1 boyut) rastgele 100 nokta serpiştirirsen, her noktanın çok yakınında bir komşu bulunur. Aynı 100 noktayı bir karenin içine (2 boyut) serpiştirirsen noktalar seyrekleşir. Bir küpün içine (3 boyut) serpiştirirsen daha da seyrekleşir. Boyut arttıkça hacim üstel olarak büyür ve sabit sayıda nokta bu dev hacimde kaybolur. Buna **boyutun laneti** (curse of dimensionality) denir ve üç şaşırtıcı sonucu vardır.

**1. Her şey kenarlarda.** Kenar uzunluğu 1 olan bir küpte, kenarlara 0,05'ten daha yakın olan bölgenin payı $1 - 0{,}9^d$'dir. 2 boyutta bu %19, 10 boyutta %65, 50 boyutta %99,5. Yani yüksek boyutta neredeyse bütün noktalar "kenarda" durur; ortada, yani bir anlamda "normal" bölgede neredeyse hiç nokta kalmaz.

**2. Komşuluk artık yerel değil.** Verinin %1'ini içine alan küçük bir küp düşünelim. Bunun kenar uzunluğu $0{,}01^{1/d}$ olmalıdır: 2 boyutta 0,10, 10 boyutta 0,63, 100 boyutta 0,955. Yani 100 özellikli bir veride en yakın %1'lik komşuluğu yakalamak için her özellikte aralığın %95'ini kapsamak gerekir. "Komşular" artık yeni noktaya benzeyen gözlemler değil, verinin neredeyse tamamına yayılmış gözlemlerdir.

**3. Mesafeler birbirine benzer.** Rastgele bir noktadan 1.000 rastgele noktaya olan mesafeleri ölçtüğümüzde, en uzak mesafenin en yakına oranı 2 boyutta onlarca, hatta yüzlerce kattır; 10 boyutta 4–5 kata, 100 boyutta ise yalnızca 1,4 kata iner. Yani yüksek boyutta "en yakın komşu", diğerlerinden pek de yakın değildir; k-NN'nin dayandığı "yakın olan benzerdir" fikri anlamını kaybeder.

<!-- sim:cursedim -->

Bunun çaresi, k-NN'ye gereksiz özellik vermemektir. Gerçekten ilgili özellikleri seçmek ([özellik seçimi](#ozellik-secimi)), [PCA](#pca) gibi yöntemlerle veriyi daha az boyuta indirmek ya da benzerliği anlamlı bir uzayda ölçen öğrenilmiş embedding'ler kullanmak en yaygın yollardır. İyi haber şu: gerçek veriler çoğu zaman bütün boyutlara eşit yayılmaz, daha düşük boyutlu bir yüzey üzerinde yoğunlaşır. Bu yüzden k-NN, bu yüzeyi yakalayan bir temsil üzerinde yüksek boyutta bile iyi çalışabilir.

**Kısaca:** özellik sayısı arttıkça veri seyrekleşir ve bütün mesafeler birbirine benzer; k-NN'den önce gereksiz özellikleri atmak ya da boyutu azaltmak gerekir.

## k-NN ile regresyon ve hız

k-NN yalnızca sınıflandırma için değil, sayısal tahmin için de kullanılır: **k-NN regresyonunda** tahmin, en yakın $k$ komşunun değerlerinin ortalamasıdır (ya da mesafeye göre ağırlıklı ortalaması). Ev kirası örneği tam olarak budur.

Hız konusunda ise k-NN'nin bir bedeli vardır. Her tahminde bütün eğitim noktalarına mesafe hesaplamak, $n$ gözlem ve $d$ özellik için $n \times d$ işlem demektir; bir milyon gözlemde her tahmin yavaşlar. Bunun için iki çözüm vardır. **KD-tree** ve **ball tree** gibi veri yapıları uzayı bölümlere ayırarak uzak bölgelere hiç bakmadan en yakın komşuları kesin olarak bulur; düşük boyutta çok hızlıdır ama yüksek boyutta (yine boyutun laneti yüzünden) avantajını kaybeder. **Yaklaşık en yakın komşu** (approximate nearest neighbour) yöntemleri, örneğin HNSW grafları ya da FAISS kütüphanesi, %100 doğruluktan biraz feragat ederek milyonlarca vektör arasında milisaniyeler içinde arama yapar; öneri sistemleri ve vektör veritabanları bunlara dayanır.

**Kısaca:** k-NN regresyonda komşuların ortalamasını alır; büyük veride ağaç yapıları ya da yaklaşık arama yöntemleriyle hızlandırılır.

## Python

```python
from sklearn.neighbors import KNeighborsClassifier, KNeighborsRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import GridSearchCV

# Ölçekleme + k-NN tek bir pipeline'da (ölçekleme sadece train'den öğrenilir)
pipe = make_pipeline(StandardScaler(), KNeighborsClassifier())
grid = GridSearchCV(pipe, {
    "kneighborsclassifier__n_neighbors": [1, 3, 5, 9, 15, 31],
    "kneighborsclassifier__weights": ["uniform", "distance"],
    "kneighborsclassifier__metric": ["euclidean", "manhattan"],
}, cv=5).fit(X_train, y_train)
grid.best_params_

# Metin / embedding: kosinüs mesafesi
knn_cos = KNeighborsClassifier(n_neighbors=10, metric="cosine", algorithm="brute")

# Regresyon: komşuların ortalaması
reg = make_pipeline(StandardScaler(), KNeighborsRegressor(n_neighbors=7, weights="distance"))
```

## Sık yapılan hatalar

- **Ölçeklemeyi unutmak.** Büyük birimli bir özellik (TL cinsinden gelir) küçük birimli bir özelliği (yaş) tamamen bastırır. Ölçekleyiciyi yalnızca eğitim verisiyle öğren ve pipeline içinde kullan.
- **k'yı test verisine bakarak seçmek.** Test seti son kontrol içindir; $k$ cross-validation ile seçilmelidir.
- **Çok sayıda ilgisiz özellikle çalışmak.** Her ilgisiz özellik mesafelere gürültü ekler ve boyutun lanetini derinleştirir. Önce özellik seçimi ya da boyut azaltma yap.
- **Kategorik değişkenleri sayı gibi kodlayıp Öklid mesafesi kullanmak.** İstanbul = 1, Ankara = 2, İzmir = 3 kodlarsan İstanbul ile İzmir'in "mesafesi" Ankara'nınkinin iki katı olur; bu anlamsızdır. One-hot, Hamming ya da Gower kullan.
- **Dengesiz sınıfları gözden kaçırmak.** Nadir sınıf (örneğin fraud) çoğu komşulukta azınlıkta kalacağı için k-NN onu neredeyse hiç tahmin etmeyebilir. Ağırlıklı oylama, eşik ayarı ya da yeniden örnekleme düşün ([Dengesiz veri](#dengesiz-veri)).

## Kendini test et

<details><summary><b>1. a = (2, 5) ve b = (6, 2) noktaları arasındaki Öklid ve Manhattan mesafeleri nedir?</b></summary>

Farklar 4 ve −3. Öklid $\sqrt{16 + 9} = $ **5**, Manhattan $4 + 3 = $ **7**.
</details>

<details><summary><b>2. k = 5 ile yeni bir noktanın en yakın komşularının etiketleri Evet, Hayır, Evet, Hayır, Hayır; mesafeleri 1, 2, 2, 4, 5. Eşit oylama ve 1/mesafe ağırlıklı oylama ne der?</b></summary>

Eşit oylama: 2 Evet, 3 Hayır, **Hayır**. Ağırlıklı: Evet $1 + 0{,}5 = 1{,}5$; Hayır $0{,}5 + 0{,}25 + 0{,}2 = 0{,}95$; **Evet**. En yakın komşunun Evet olması ağırlıklı oylamada kararı değiştiriyor.
</details>

<details><summary><b>3. Bir müşteri {ekmek, süt, peynir, zeytin}, diğeri {süt, zeytin, bal} almış. Jaccard benzerliği nedir?</b></summary>

Ortak: {süt, zeytin} = 2. Birleşim: {ekmek, süt, peynir, zeytin, bal} = 5. Benzerlik $2/5 = $ **0,4**.
</details>

<details><summary><b>4. 20 boyutlu birim küpte verinin %1'ini içine alan küçük küpün kenarı yaklaşık kaçtır? Bu ne anlatır?</b></summary>

$0{,}01^{1/20} = e^{\ln 0{,}01 / 20} = e^{-0{,}23} \approx$ **0,79**. Her özellikte aralığın %79'unu kapsamak gerekiyor; yani "en yakın %1" bile aslında çok geniş bir bölge ve komşuluk yerel değil.
</details>

<details><summary><b>5. k = 1 ile eğitim doğruluğu %100, test doğruluğu %82. k = 15 ile eğitim %90, test %89. Hangisini seçersin ve neden?</b></summary>

**k = 15**. k = 1'in %100 eğitim doğruluğu, her noktanın kendisinin en yakın komşusu olmasından gelir ve ezberi gösterir. Asıl önemli olan görmediği verideki başarıdır; orada k = 15 daha iyi.
</details>

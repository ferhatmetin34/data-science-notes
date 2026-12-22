## Bu konu neden var?

**Kümeleme (clustering)**, etiketi olmayan bir veri kümesindeki örnekleri birbirine benzeyenler aynı gruba, benzemeyenler farklı gruplara düşecek şekilde ayırma işidir. Gözetimli öğrenmeden farkı, doğru cevabın baştan verilmemesidir: hangi grupların olduğunu algoritma verinin kendisinden çıkarır. Bu yüzden kümeleme [gözetimsiz öğrenmenin](#ml-haritasi) en temel görevidir.

**K-Means**, veriyi önceden seçilen $k$ sayıda kümeye ayıran ve her örneği kendisine en yakın küme merkezine bağlayan bir kümeleme algoritmasıdır. Her kümenin merkezi, o kümedeki örneklerin ortalamasıdır; algoritmanın adı da buradan gelir ($k$ tane ortalama). Basit, hızlı ve milyonlarca satıra ölçeklenebildiği için en çok kullanılan kümeleme yöntemidir.

Kullanım alanları çok çeşitlidir. Bir banka müşterilerini harcama alışkanlıklarına göre birkaç segmente ayırıp her segmente farklı kampanya gönderebilir. Bir fotoğraftaki milyonlarca rengi 16 renge indirmek için piksellerin renkleri 16 kümeye ayrılır ve her piksel kendi kümesinin ortalama rengiyle boyanır. Bir lojistik şirketi teslimat adreslerini kümeleyip her kümenin ortasına bir dağıtım noktası koyabilir; küme merkezi, o bölgedeki adreslere ortalamada en yakın noktadır.

**Kısaca:** kümeleme etiketsiz veride benzer örnekleri gruplar; K-Means bunu $k$ merkez seçip her örneği en yakın merkeze bağlayarak yapar.

## K-Means neyi en aza indirir?

K-Means, her örneğin kendi küme merkezine olan uzaklığının karesini toplayan bir ölçütü en küçük yapmaya çalışır. Bu ölçüte **küme içi kareler toplamı** denir; scikit-learn'de `inertia_`, bazı kaynaklarda WCSS (within-cluster sum of squares) ya da SSE adıyla geçer.

$$E = \sum_{k=1}^{K}\sum_{x\in C_k}\|x-\mu_k\|^2$$

**Terimler:**
- $E$: küme içi kareler toplamı; küçüldükçe kümeler daha sıkıdır.
- $K$: küme sayısı. Kullanıcı tarafından önceden seçilir.
- $C_k$: $k$. kümeye atanmış örneklerin kümesi.
- $x$: bir örneğin özellik vektörü, yani tablodaki bir satır.
- $\mu_k$: $k$. kümenin merkezi; o kümedeki örneklerin ortalaması.
- $\|x-\mu_k\|^2$: örnek ile merkez arasındaki Öklid uzaklığının karesi; her özellikteki farkların karelerinin toplamıdır.

Merkezin neden ortalama olduğunu tek boyutlu bir örnekle görmek kolaydır. 2, 4 ve 9 sayılarına kare uzaklıkları toplamı en küçük olan nokta, bu sayıların ortalaması olan 5'tir: $(2-5)^2+(4-5)^2+(9-5)^2 = 9+1+16 = 26$. Merkezi 4'e koysaydık toplam $4+0+25 = 29$, 6'ya koysaydık $16+4+9 = 29$ olurdu. Kare uzaklığı en aza indiren nokta her zaman ortalamadır; mutlak uzaklığı en aza indiren nokta ise medyandır (burada 4). Bu ayrım, K-Means'in aykırı değerlere neden duyarlı olduğunu da açıklar: ortalama, uçtaki tek bir değere doğru kolayca kayar.

$E$'nin en küçük değerini bulmak teoride çok zordur (NP-hard bir problemdir), çünkü $n$ örneği $k$ kümeye ayırmanın yolu sayısı astronomiktir. K-Means bu yüzden en iyi çözümü garanti etmez; iyi bir çözümü hızla bulan yerel bir arama yapar.

**Kısaca:** K-Means örneklerin kendi merkezlerine kare uzaklıklarının toplamını küçültür; kare uzaklığı en aza indiren merkez ortalama olduğu için her küme merkezi kümenin ortalamasıdır.

## Algoritma adım adım

En yaygın K-Means algoritması, Lloyd'un 1957'de geliştirdiği (1982'de yayımlanan) yöntemdir. İki adımı sırayla tekrarlar: önce her örneği en yakın merkeze **atar**, sonra her merkezi kendi kümesinin ortalamasına **taşır**. Atamalar artık değişmediğinde durur.

```mermaid
flowchart LR
    A[k seç] --> B[Başlangıç merkezleri]
    B --> C[Her noktayı en yakın merkeze ata]
    C --> D[Merkezleri yeniden hesapla]
    D --> E{Atama değişti mi?}
    E -- Evet --> C
    E -- Hayır --> F[Bitir]
```

Bu döngünün mutlaka bittiğini görmek için iki adımın $E$'ye etkisine bakmak yeterlidir. Atama adımında her örnek daha yakın bir merkeze geçer ya da yerinde kalır, bu yüzden $E$ artamaz. Güncelleme adımında her merkez kendi kümesinin ortalamasına gider; ortalama, kare uzaklığı en aza indiren nokta olduğu için $E$ yine artamaz. $E$ her turda ya azalır ya aynı kalır ve örnekleri kümelere ayırmanın sonlu sayıda yolu vardır; bu yüzden algoritma sonlu sayıda turda durur. Pratikte genellikle birkaç ile birkaç düzine tur yeterlidir.

Durduğu nokta ise **yerel minimumdur**: hiçbir tek atama ya da merkez değişikliği $E$'yi küçültmez, ama tamamen farklı bir gruplama daha küçük bir $E$ verebilir. Hangi yerel minimuma varılacağını başlangıç merkezleri belirler.

**Kısaca:** K-Means "ata" ve "ortalamaya taşı" adımlarını sırayla tekrarlar; her adım $E$'yi küçülttüğü ya da aynı bıraktığı için algoritma mutlaka durur, ama durduğu yer başlangıca bağlı bir yerel minimumdur.

## Çözümlü örnek: beş mağaza, iki küme

Bir zincirin beş mağazasını iki özelliğe göre gruplamak istiyoruz: $x$ günlük ziyaretçi sayısı (yüz kişi), $y$ ortalama sepet tutarı (yüz TL). Mağazalar x1(4, 2), x2(6, 4), x3(5, 1), x4(10, 6) ve x5(11, 8). İki özellik benzer aralıkta olduğu için burada ölçeklemeye gerek yok.

Başlangıç olarak mağazaları rastgele iki kümeye bölüyoruz: C1 = {x1, x2, x4}, C2 = {x3, x5}. Bu, bazı ders kitaplarının kullandığı "rastgele bölme" başlangıcıdır.

**1. tur, merkezleri hesapla.** C1'in merkezi $M_1 = \big((4+6+10)/3,\;(2+4+6)/3\big) = (6{,}67;\,4)$, C2'nin merkezi $M_2 = \big((5+11)/2,\;(1+8)/2\big) = (8;\,4{,}5)$. Bu başlangıç gruplamasının hatası $E = 26{,}67 + 42{,}5 = 69{,}17$.

**1. tur, yeniden ata.** Her mağazanın iki merkeze uzaklığını hesaplayıp yakın olana bağlıyoruz. Örneğin x1 için $\sqrt{(4-6{,}67)^2 + (2-4)^2} = 3{,}33$ ve $\sqrt{(4-8)^2+(2-4{,}5)^2} = 4{,}72$; x1 C1'de kalır.

| Mağaza | M1'e uzaklık | M2'ye uzaklık | Yeni küme |
|---|---|---|---|
| x1 (4, 2) | 3,33 | 4,72 | C1 |
| x2 (6, 4) | 0,67 | 2,06 | C1 |
| x3 (5, 1) | 3,43 | 4,61 | C1 |
| x4 (10, 6) | 3,89 | 2,50 | C2 |
| x5 (11, 8) | 5,90 | 4,61 | C2 |

x3 C2'den C1'e, x4 C1'den C2'ye geçti.

**2. tur.** Yeni merkezler $M_1 = (5;\,2{,}33)$ ve $M_2 = (10{,}5;\,7)$. Hata $E = 6{,}67 + 2{,}5 = 9{,}17$'ye düştü. Uzaklıklar yeniden hesaplanınca atamalar değişmiyor:

| Mağaza | M1'e uzaklık | M2'ye uzaklık | Küme |
|---|---|---|---|
| x1 | 1,05 | 8,20 | C1 |
| x2 | 1,94 | 5,41 | C1 |
| x3 | 1,33 | 8,14 | C1 |
| x4 | 6,20 | 1,12 | C2 |
| x5 | 8,25 | 1,12 | C2 |

Algoritma durur. Sonuç iki segmenttir: az ziyaretçili ve küçük sepetli üç mağaza, çok ziyaretçili ve büyük sepetli iki mağaza. Beş noktayı iki kümeye ayırmanın 15 yolunun hepsini denediğimizde en küçük $E$'nin gerçekten 9,17 olduğunu görüyoruz; bu küçük örnekte yerel minimum aynı zamanda en iyi çözüm.

Kontrol: C1 = {(4, 2), (6, 4), (5, 1)} için merkez (5; 2,33) ve kare uzaklıklar $1{,}78 + 3{,}78 + 1{,}11 = 6{,}67$; C2'nin payı 2,5 olduğundan 2. turun hatası $6{,}67 + 2{,}5 = 9{,}17$'dir. Elle çözerken bir merkezi yanlış yuvarlamak bu toplamı kolayca bozar, bu yüzden her turda merkezi yeniden hesaplamak gerekir.

**Kısaca:** iki turda x3 ve x4 yer değiştirdi, $E$ 69,17'den 9,17'ye indi ve atamalar sabitlenince algoritma durdu.

## Başlangıç neden önemli?

K-Means'in en bilinen zayıflığı başlangıca duyarlılığıdır. Bir sahil yolu üzerindeki altı köyü düşünelim; yolun başından itibaren 1, 2, 6, 7, 11 ve 12. kilometrelerdeler ve üç sağlık ocağı kurulacak. Doğal çözüm her ocağı bir köy çiftinin ortasına koymaktır: 1,5, 6,5 ve 11,5. kilometreler; $E = 0{,}5 + 0{,}5 + 0{,}5 = 1{,}5$.

Başlangıç merkezleri 1, 2 ve 9 seçilirse ne olur? 1. ve 2. kilometredeki köyler kendi merkezlerine bağlanır, 6, 7, 11 ve 12 ise 9'a. Üçüncü merkezin ortalaması $(6+7+11+12)/4 = 9$ olduğundan merkez yerinden kıpırdamaz ve algoritma hemen durur. Sonuçta $E = 9+4+4+9 = 26$ olur, en iyi çözümün 17 katı. İki merkez yan yana iki köyü paylaşırken dört köy tek bir merkeze kalmıştır ve hiçbir tek adım bu durumu düzeltemez.

### k-means++: merkezleri birbirinden uzak seçmek

**k-means++**, başlangıç merkezlerini birbirinden uzak olacak şekilde, rastgelelik içeren bir kuralla seçen bir başlangıç yöntemidir (Arthur ve Vassilvitskii, 2007). İlk merkez örnekler arasından tamamen rastgele seçilir. Sonraki her merkez için her örneğin, şimdiye kadar seçilen en yakın merkeze uzaklığının karesi ($D(x)^2$) hesaplanır ve bir örneğin seçilme olasılığı bu değerle orantılı tutulur. Böylece mevcut merkezlerden uzak örneklerin seçilme şansı yüksek olur, ama aykırı bir noktanın her seferinde seçilmesi de garanti edilmez.

$$P(x \text{ seçilir}) = \frac{D(x)^2}{\sum_{x'} D(x')^2}$$

**Terimler:**
- $D(x)$: $x$ örneğinin, o ana kadar seçilmiş merkezlerin en yakınına uzaklığı.
- $\sum_{x'} D(x')^2$: bu kare uzaklıkların tüm örnekler üzerinden toplamı; olasılıkların toplamını 1 yapan bölendir.

Mağaza örneğinde ilk merkez rastgele x1(4, 2) çıksın. Diğer mağazaların x1'e kare uzaklıkları x2 için $2^2+2^2 = 8$, x3 için 2, x4 için 52 ve x5 için 85'tir; toplam 147. Seçilme olasılıkları x2 için %5,4, x3 için %1,4, x4 için %35,4 ve x5 için %57,8 olur. Yakındaki x2 ve x3'ün şansı çok düşük, uzaktaki x4 ve x5'in şansı yüksektir. x5 seçilirse merkezler (4, 2) ve (11, 8) olur; ilk atamada {x1, x2, x3} ve {x4, x5} kümeleri oluşur ve algoritma tek turda en iyi çözüme ulaşır.

Köy örneğinde de kötü başlangıç k-means++ ile neredeyse imkânsızdır. İlk merkez 1. kilometre olursa ikinci merkezin 2. kilometre olma olasılığı $1/(1+25+36+100+121) = 1/283$, yani %0,4'tür.

k-means++ en iyi çözümü garanti etmez, ama yazarlar beklenen $E$'nin en iyi çözümden en fazla $O(\log k)$ kat kötü olduğunu kanıtlamıştır. Pratikte ikinci önlem, algoritmayı farklı başlangıçlarla birkaç kez çalıştırıp en küçük $E$'yi vereni tutmaktır; scikit-learn'deki `n_init` parametresi budur.

**Kısaca:** kötü başlangıç K-Means'i kötü bir yerel minimumda bırakabilir; k-means++ merkezleri uzak noktalardan seçerek bu riski azaltır, `n_init` ise birkaç başlangıçtan en iyisini alarak riski bir kez daha düşürür.

## Kaynaklar nerede ayrışıyor?

"K-Means" adı tek bir algoritmayı değil, aynı amacı (küçük $E$) güden birkaç yöntemi kapsar ve kaynaklar farklı olanları anlatır. Bunu bilmek, aynı veride farklı yazılımların farklı sonuç vermesini açıklar.

| Konu | Seçenekler | Nerede kullanılıyor |
|---|---|---|
| Başlangıç | Rastgele bölme: her örneğe rastgele bir küme numarası verilir | Giriş ders kitapları, bu sayfadaki çözümlü örnek |
| | Forgy: rastgele $k$ örnek merkez olur | scikit-learn `init="random"`, R `kmeans` |
| | k-means++ | scikit-learn varsayılanı |
| Güncelleme | Lloyd: tüm atamalar yapılır, sonra merkezler güncellenir | scikit-learn `algorithm="lloyd"` |
| | MacQueen (1967): her örnek atanır atanmaz merkez güncellenir | "k-means" adını veren ilk makale, çevrimiçi (online) sürümler |
| | Hartigan-Wong: bir örneği başka kümeye taşımak $E$'yi düşürüyorsa taşır | R `kmeans` fonksiyonunun varsayılanı |
| Hız | Elkan: üçgen eşitsizliğiyle gereksiz uzaklık hesaplarını atlar, sonuç Lloyd ile aynıdır | scikit-learn `algorithm="elkan"` |

Hartigan-Wong, Lloyd'un durduğu bazı noktalarda $E$'yi biraz daha düşürebilir, çünkü bir noktayı taşırken merkezlerin de yer değiştireceğini hesaba katar. Bu yüzden R ve Python aynı veride aynı başlangıçla bile biraz farklı kümeler verebilir. Kaynaklar sonucun yorumunda ise birleşir: hepsi yerel minimum bulur ve hepsi birkaç başlangıç denenmesini önerir.

**Kısaca:** ders kitapları çoğu zaman rastgele bölme ve Lloyd'u anlatır, scikit-learn k-means++ ve Lloyd'u, R ise Hartigan-Wong'u kullanır; amaç aynı olsa da sonuçlar küçük farklar gösterebilir.

## Varsayımlar: K-Means ne zaman yanılır ve nasıl düzeltilir?

K-Means, $E$'yi küçültmek için her örneği en yakın merkeze bağlar. Bu basit kural, verinin bazı özelliklere sahip olduğunu örtük olarak varsayar: kümeler yaklaşık yuvarlak ve benzer büyüklüktedir, tüm özellikler uzaklığa eşit katkı yapar ve kümeler arasındaki sınırlar düz çizgilerle çizilebilir. Gerçek veri bu varsayımlardan uzaklaştığında K-Means yine bir sonuç üretir, ama bu sonuç verinin gerçek yapısını yansıtmayabilir.

| Durum | Ne oluyor? | Nasıl çözülür? |
|---|---|---|
| Özelliklerin birimleri farklı | Geniş aralıklı özellik (örneğin TL cinsinden gelir) uzaklığı tek başına belirler | Özellikleri standartlaştır (`StandardScaler`) ya da alan bilgisiyle ağırlıklandır |
| Kümeler uzamış ya da eğik | Uzun bir küme enlemesine bölünür | [Gaussian karışım modeli (GMM)](#gmm) ya da önce [PCA](#pca) ile döndürüp ölçekle |
| Kümelerin boyutları ve yayılımları çok farklı | Büyük kümenin kenarındaki örnekler küçük kümelere verilir, büyük küme bölünebilir | GMM (her küme kendi yayılımını öğrenir) ya da daha büyük $k$ seçip küçük kümeleri birleştir |
| Kümeler dışbükey değil (hilal, halka) | Düz sınırlar şekli takip edemez | [DBSCAN](#hiyerarsik), spectral clustering ya da tek bağlantılı hiyerarşik kümeleme |
| Aykırı değerler var | Ortalama aykırı değerlere kayar ya da onlar için ayrı bir küme açılır | Önce aykırı değerleri ayıkla, ya da merkez olarak medyan/gerçek örnek kullanan K-Medians, K-Medoids (PAM) |
| Kategorik özellikler | Ortalama ve Öklid uzaklığı anlamsız | K-Modes (kategorik), K-Prototypes (karışık) |
| $k$ bilinmiyor | $E$ her zaman $k$ arttıkça düşer, tek başına $k$'yı seçemez | Dirsek yöntemi, silhouette, gap istatistiği ([küme sayısı ve kalitesi](#kume-kalitesi)) |
| Çok büyük veri | Her turda tüm veri üzerinden uzaklık hesabı yavaşlar | `MiniBatchKMeans`: her adımda küçük bir alt örneklemle merkezleri günceller |

Bu tablodaki birçok durum aşağıdaki simülasyonda denenebilir.

**Kısaca:** K-Means yuvarlak, benzer boyutlu, aynı ölçekteki kümelerde iyi çalışır; bu varsayımlar bozulduğunda çözüm çoğu zaman ölçekleme, aykırı değer temizliği ya da GMM ve DBSCAN gibi başka bir yöntemdir.

## Simülasyon: K-Means adım adım

Simülasyonda altı farklı veri kümesi üzerinde K-Means'i adım adım çalıştırabilirsin. "1 adım" düğmesi sırayla bir atama ya da bir güncelleme yapar; "Sonuna kadar" algoritmayı durana kadar çalıştırır; "Yeni başlangıç" aynı veride başka başlangıç merkezleri seçer.

<!-- sim -->

Denemeye değer birkaç şey:

- **Üç yuvarlak küme, rastgele başlangıç:** "Yeni başlangıç" düğmesine birkaç kez bas. Bazı başlangıçlarda iki merkez aynı kümeye düşer ve sonuç kötü olur. 20 farklı veri tohumunda yaptığımız denemede, 10 başlangıcın hepsinin aynı $E$'ye ulaştığı durum rastgele başlangıçta 6, k-means++'ta 13 kez görüldü. En kötü başlangıcın $E$'si en iyisinin ortalama 3,8 katı (rastgele) ve 2,3 katı (k-means++) çıktı.
- **Birimleri farklı iki özellik, $k = 2$:** ham veride K-Means grupları dikey eksen boyunca böler. "Standartlaştırılmış" seçilince iki grup doğru bulunur. Aynı yapıdaki veriyle Python'da 20 denemede uyum (ARI) ham veride 0,01, standartlaştırılmış veride 0,99 çıktı.
- **İç içe hilaller, $k = 2$:** hangi başlangıç seçilirse seçilsin, sınır düz bir çizgidir ve hilaller ikiye kesilir. Burada sorun başlangıç değil yöntemin kendisidir.
- **Aykırı noktalı kümeler:** sağ üstteki dört nokta ya bir merkezi kendine çeker ya da kendi kümesini oluşturur; $k = 4$ ile dene.

**Kısaca:** kötü sonucun nedeni başlangıçsa "Yeni başlangıç" ve k-means++ işe yarar; nedeni verinin şekli ya da ölçeğiyse başlangıcı değiştirmek hiçbir şeyi düzeltmez.

## Python ile

Üç deney yaptık. Birincisinde, 3 üzüm türünden 178 şarabın 13 kimyasal ölçümünü ham ve standartlaştırılmış olarak kümeledik ve bulunan kümelerin gerçek türlerle uyumunu ARI (adjusted Rand index; 1 tam uyum, 0 rastgele) ile ölçtük. İkincisinde, 12 küme içeren 1500 noktalık yapay veride k-means++ ve rastgele başlangıcı tek başlangıçla 200 kez çalıştırdık. Üçüncüsünde, 200 bin satırlık veride K-Means ile MiniBatchKMeans'in süresini ve $E$'sini karşılaştırdık.

```python
import numpy as np, pandas as pd, time
from sklearn.datasets import load_wine, make_blobs
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans, MiniBatchKMeans
from sklearn.metrics import adjusted_rand_score as ari

# 1) Ölçekleme: şarap verisi (13 kimyasal ölçüm, 3 üzüm türü)
X, y = load_wine(return_X_y=True)
print("özelliklerin standart sapması (en küçük / en büyük):", X.std(0).min().round(2), "/", X.std(0).max().round(1))
for ad, Z in [("ham", X), ("standartlaştırılmış", StandardScaler().fit_transform(X))]:
    km = KMeans(3, n_init=10, random_state=0).fit(Z)
    print(f"{ad:20s} ARI = {ari(y, km.labels_):.3f}")

# 2) Başlangıç: k-means++ ile rastgele noktalar, tek başlangıç, 200 tohum
Xb, _ = make_blobs(n_samples=1500, centers=12, cluster_std=0.8, random_state=3)
en_iyi = KMeans(12, n_init=50, random_state=0).fit(Xb).inertia_
satir = []
for init in ["k-means++", "random"]:
    E = np.array([KMeans(12, init=init, n_init=1, random_state=s).fit(Xb).inertia_ for s in range(200)])
    satir.append({"başlangıç": init, "en iyiye ulaşan (%)": round(100 * np.mean(E < en_iyi * 1.001), 1),
                  "ortalama E / en iyi E": round(E.mean() / en_iyi, 3), "en kötü E / en iyi E": round(E.max() / en_iyi, 2)})
print(pd.DataFrame(satir).to_string(index=False))
for n in [1, 5, 10]:
    E = np.array([KMeans(12, init="random", n_init=n, random_state=s).fit(Xb).inertia_ for s in range(100)])
    print(f"rastgele başlangıç, n_init={n:2d}: en iyiye ulaşma oranı %{100*np.mean(E < en_iyi*1.001):.0f}")

# 3) Büyük veri: KMeans ile MiniBatchKMeans
Xm, _ = make_blobs(n_samples=200_000, centers=8, n_features=10, random_state=1)
for M in [KMeans(8, n_init=3, random_state=0), MiniBatchKMeans(8, n_init=3, batch_size=2048, random_state=0)]:
    t = time.perf_counter(); M.fit(Xm); sure = time.perf_counter() - t
    print(f"{type(M).__name__:16s} süre {sure:5.2f} sn, E = {M.inertia_:,.0f}")
```

Çıktı:

```
özelliklerin standart sapması (en küçük / en büyük): 0.12 / 314.0
ham                  ARI = 0.371
standartlaştırılmış  ARI = 0.897
başlangıç  en iyiye ulaşan (%)  ortalama E / en iyi E  en kötü E / en iyi E
k-means++                 11.0                  1.055                  1.47
   random                  4.0                  1.521                  5.13
rastgele başlangıç, n_init= 1: en iyiye ulaşma oranı %6
rastgele başlangıç, n_init= 5: en iyiye ulaşma oranı %16
rastgele başlangıç, n_init=10: en iyiye ulaşma oranı %24
KMeans           süre  0.34 sn, E = 1,997,780
MiniBatchKMeans  süre  0.20 sn, E = 1,997,846
```

Sonuçları şöyle okuyabiliriz:

1. **Ölçekleme sonucu tamamen değiştiriyor.** Şarap verisinde en küçük standart sapma 0,12, en büyüğü (prolin miktarı) 314. Ham veride uzaklığı neredeyse sadece prolin belirlediği için kümeler türlerle zayıf örtüşüyor (ARI 0,37). Özellikler standartlaştırılınca 13 ölçümün hepsi eşit söz sahibi oluyor ve ARI 0,90'a çıkıyor. K-Means'ten önce ölçekleme bir seçenek değil, neredeyse her zaman zorunlu bir adımdır.
2. **k-means++ kötü sonuçları büyük ölçüde engelliyor.** Tek başlangıçla k-means++'ın ortalama $E$'si en iyi çözümden sadece %5,5 kötü, en kötü denemesi %47 kötü. Rastgele başlangıçta ortalama %52, en kötü deneme 5,1 kat kötü. 12 kümede en iyi çözümün tam olarak bulunması iki yöntemde de nadir (%11 ve %4); bu yüzden birden fazla başlangıç denemek gerekir.
3. **`n_init` başarıyı artırıyor ama tek başına yetmiyor.** Rastgele başlangıçla 10 deneme yapmak, en iyi çözüme ulaşma oranını %6'dan %24'e çıkardı. k-means++ ile birden fazla başlangıcı birleştirmek en güvenli yoldur; scikit-learn'ün varsayılanı da budur.
4. **MiniBatchKMeans büyük veride neredeyse aynı $E$'yi veriyor.** 200 bin satırda iki yöntemin $E$'si binde birden az farklı. Bu boyuttaki veride süre farkı küçük, ama veri milyonlarca satıra çıktığında mini-batch güncelleme belirgin biçimde hızlanır, çünkü her adımda verinin tamamına bakmaz.

**Kısaca:** K-Means'ten önce ölçekle, k-means++ ile birkaç başlangıç dene ve veri çok büyükse MiniBatchKMeans kullan.

## Sık görülen sorunlar ve nasıl çözülür?

**Her çalıştırmada farklı kümeler çıkıyor.** K-Means farklı başlangıçlarla farklı yerel minimumlara ulaşır. `n_init` değerini artır (örneğin 10–20), `init="k-means++"` kullan ve sonuçların tekrarlanabilir olması için `random_state` sabitle. Farklı başlangıçlar hâlâ çok farklı kümeler veriyorsa veride belirgin bir küme yapısı olmayabilir; bunu [küme kalitesi ölçütleriyle](#kume-kalitesi) kontrol et.

**Bir kümede çok az örnek var ya da bir küme boş kaldı.** Genellikle aykırı değerlerin kendi kümesini oluşturduğunu ya da $k$'nın gereğinden büyük seçildiğini gösterir. Önce aykırı değerleri ayıkla, ardından $k$'yı küçült. Boş küme oluşursa scikit-learn o merkezi en uzaktaki örneğe taşır, ama bu durum yine de seçimlerin gözden geçirilmesi gerektiğine işaret eder.

**Kümeler tek bir özelliğe göre ayrılmış görünüyor.** Neredeyse her zaman ölçekleme sorunudur: aralığı en geniş özellik uzaklığa hâkim olur. Özellikleri standartlaştır; bazı özelliklerin gerçekten daha önemli olduğu biliniyorsa standartlaştırdıktan sonra bilinçli olarak ağırlıklandır.

**Kümeler bilinen grupları yakalamıyor.** Önce simülasyondaki gibi verinin şekline bak: uzamış kümeler için [GMM](#gmm), hilal ya da halka gibi şekiller için [DBSCAN](#hiyerarsik) daha uygundur. Çok boyutlu veride kümeleri görmek için [PCA ya da t-SNE/UMAP](#pca) ile iki boyuta indirip çiz.

**$k$ arttıkça $E$ hep düşüyor, hangi $k$ doğru?** $E$ her zaman $k$ ile birlikte azalır; $k = n$ olduğunda sıfır olur. Bu yüzden $E$'nin kendisine değil, azalmanın nerede yavaşladığına (dirsek yöntemi) ve silhouette gibi kümelerin ne kadar iyi ayrıldığını ölçen ölçütlere bakılır. İş açısından anlamlı bir $k$ (örneğin yönetilebilir segment sayısı) da geçerli bir seçimdir.

**Kategorik değişkenler var.** One-hot kodlama yapıp K-Means uygulamak çalışır görünür ama 0/1 sütunların ortalaması anlamlı bir merkez değildir ve kategorili sütunlar uzaklığa orantısız katkı yapar. Kategorik veri için K-Modes, karışık veri için K-Prototypes ya da Gower uzaklığıyla K-Medoids kullan.

**Kısaca:** dengesiz ya da tutarsız sonuçların çoğu ölçek, başlangıç, aykırı değer ya da yanlış yöntem seçiminden kaynaklanır; her birinin çözümü yukarıda sırasıyla standartlaştırma, `n_init` ve k-means++, ön temizleme ve GMM/DBSCAN'dir.

## Kendini sına

<details><summary>1. Bir kümedeki üç örnek 3, 5 ve 10. Merkez nerede olur ve bu kümenin E'ye katkısı nedir?</summary>

Merkez ortalamadır: $(3+5+10)/3 = 6$. Katkı $(3-6)^2+(5-6)^2+(10-6)^2 = 9+1+16 = 26$.
</details>

<details><summary>2. Algoritma bir turda hiçbir atamayı değiştirmedi. Bundan sonraki turlarda bir şey değişebilir mi?</summary>

Hayır. Atamalar değişmediyse merkezler de aynı kalır; aynı merkezlerle yapılan sonraki atama da aynı olur. Algoritma bu noktada durur.
</details>

<details><summary>3. k-means++'ta ilk merkez seçildikten sonra kalan üç örneğin bu merkeze kare uzaklıkları 1, 4 ve 15. İkinci merkezin hangi örnek olma olasılığı en yüksektir?</summary>

Olasılıklar kare uzaklıklarla orantılıdır: toplam 20, olasılıklar %5, %20 ve %75. En uzaktaki örnek %75 olasılıkla seçilir, ama diğerlerinin şansı sıfır değildir.
</details>

<details><summary>4. Müşteri verisinde yaş (18–80) ve yıllık harcama (0–2 milyon TL) var. Ölçeklemeden K-Means uygulanırsa ne olur?</summary>

Harcama farkları milyonlar mertebesinde, yaş farkları ise onlar mertebesinde olduğu için uzaklığı neredeyse yalnızca harcama belirler. Kümeler harcama aralıklarına bölünür ve yaş hiçbir rol oynamaz. Özellikleri standartlaştırmak gerekir.
</details>

<details><summary>5. Veri iki iç içe halkadan oluşuyor. n_init = 100 yapmak işe yarar mı?</summary>

Hayır. Sorun başlangıç değil, K-Means'in kümeler arasına düz sınırlar çizmesidir; hiçbir başlangıç halkaları ayıramaz. DBSCAN ya da spectral clustering gibi şekli takip edebilen bir yöntem gerekir.
</details>

<details><summary>6. Aynı veride R'nin kmeans fonksiyonu ve scikit-learn biraz farklı kümeler verdi. Hangisi hatalıdır?</summary>

Büyük olasılıkla hiçbiri. R varsayılan olarak Hartigan-Wong güncellemesini, scikit-learn ise Lloyd güncellemesini ve k-means++ başlangıcını kullanır. İkisi de yerel minimum bulur ve farklı yerel minimumlara ulaşabilir. Karşılaştırmak için her iki sonucun $E$ değerine bakılabilir.
</details>

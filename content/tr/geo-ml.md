## Bu konu neden var?

Bir emlak sitesi için daire fiyatı tahmin eden bir model kurduğunu düşün. Metrekare, oda sayısı ve bina yaşı gibi bilgileri modele vermek kolay. Ama fiyatı belki de en çok belirleyen şey **konum**: aynı daire bir semtte 3 milyon, iki kilometre ötede 6 milyon edebilir. Bu konu, konumu bir ML modeline nasıl anlatacağımızı ve bu tür modellerin başarısını nasıl dürüstçe ölçeceğimizi anlatıyor.

İki ayrı sorunla karşı karşıyayız. Birincisi, enlem ve boylam modele iki sıradan sayı olarak gider; model "denize yakın", "metroya yürüme mesafesinde" ya da "pahalı bir semtin içinde" gibi anlamları bu iki sayıdan kendiliğinden çıkaramaz. Bu anlamları **mekânsal feature**'lar olarak bizim hazırlamamız gerekir. İkincisi, birbirine yakın gözlemler birbirine benzer ([Spatial autocorrelation](#geo-otokorelasyon)). Veriyi rastgele eğitim ve test olarak böldüğünde, test setindeki her dairenin birkaç yüz metre yanında eğitim setinden neredeyse aynı fiyatlı bir komşusu bulunur. Model o komşuyu kopyalayarak iyi görünür, ama hiç ilan olmayan bir semtte aynı başarıyı gösteremez. Bunu ölçmenin dürüst yolu **spatial cross-validation**'dır.

> **Gerçek hayatta:** bir perakende zinciri yeni şube açacağı yerlerin cirosunu tahmin etmek istiyor. Model, mevcut 400 şubede rastgele bölünmüş cross-validation ile %8 hata gösteriyor. Ama ilk açılan 20 yeni şubede ortalama hata %21 çıkıyor. Sebep, yeni şubelerin mevcut şubelerin olmadığı semtlerde açılması; mevcut şubelerin rastgele bölünmesi ise hep yakın bir komşu bırakıyordu. Şehirleri ilçe bloklarına bölerek yapılan spatial CV en baştan %19 civarında bir hata gösterecekti.

**Kısaca:** konumu modele anlamlı feature'lar olarak vermek ve modelin başarısını konumun "kopya çekmesine" izin vermeden ölçmek gerekir.

## A. Konumu modele anlatmak: mekânsal feature'lar

Aşağıdaki örneklerde hep aynı küçük veriyle çalışacağız. Koordinatlar km cinsinden, metre bazlı bir projeksiyonda ([Koordinat sistemleri](#geo-temel)). Şehirde iki metro istasyonu var: M1 (0; 0) ve M2 (3; 1).

| Daire | Konum (km) | Fiyat (bin TL/m²) |
|---|---|---|
| A | (0,4; 0,3) | 72 |
| B | (0,9; 0,2) | 68 |
| C | (2,6; 1,4) | 55 |
| D | (3,2; 0,6) | 60 |
| E | (1,8; 2,6) | 45 |

### 1. Ham koordinatlar ve döndürülmüş koordinatlar

En kolay yol, $x$ ve $y$ koordinatlarını doğrudan feature olarak vermektir. Random forest ve gradient boosting gibi ağaç modelleri bununla bir yere kadar iş görür: "x < 1,5 ve y < 0,8 ise pahalı" gibi kurallar öğrenirler. Ama ağaçlar her seferinde tek bir eksene paralel bir çizgiyle böldüğü için, çapraz uzanan bir sahil şeridini ya da çapraz giden bir caddeyi ancak çok sayıda küçük basamakla, merdiven gibi taklit edebilirler. Bunun bilinen basit bir çaresi, koordinatları birkaç farklı açıyla döndürüp bunları da feature olarak eklemektir:

$$x_\theta = x \cos\theta + y \sin\theta$$

**Terimler:**
- $x, y$: noktanın doğu ve kuzey yönündeki koordinatı (km).
- $\theta$ (teta): döndürme açısı. Genellikle 15°, 30°, 45°, 60° gibi birkaç açı birlikte kullanılır.
- $x_\theta$: noktanın, $\theta$ açısıyla dönmüş bir eksen üzerindeki konumu. Örneğin $\theta = 45°$ için kuzeydoğu yönünde ne kadar ilerlendiğini ölçer.

Örneğin A için $\theta = 45°$: $x_{45} = 0{,}4 \cdot 0{,}707 + 0{,}3 \cdot 0{,}707 = 0{,}49$; E için $1{,}8 \cdot 0{,}707 + 2{,}6 \cdot 0{,}707 = 3{,}11$. Artık ağaç, "kuzeydoğu yönünde 2 km'den az ilerlemiş daireler" gibi çapraz bir sınırı tek bir bölmeyle ifade edebilir.

Ham koordinatların bir riski de vardır: model konumu çok ince ayrıntısıyla ezberleyebilir. Bunun ne kadar yanıltıcı olabileceğini aşağıdaki spatial CV bölümünde göreceğiz.

### 2. Bir şeye olan mesafe

Çoğu zaman fiyatı belirleyen, koordinatın kendisi değil, önemli bir yere ne kadar yakın olunduğudur: metro, sahil, şehir merkezi, okul, otoyol, sanayi bölgesi. Her daire için en yakın metroya mesafeyi hesaplayalım. A için M1'e mesafe $\sqrt{0{,}4^2 + 0{,}3^2} = 0{,}5$ km, M2'ye $\sqrt{2{,}6^2 + 0{,}7^2} = 2{,}69$ km; en yakını 0,5 km.

| Daire | M1'e | M2'ye | En yakın metroya mesafe |
|---|---|---|---|
| A | 0,50 | 2,69 | **0,50** |
| B | 0,92 | 2,25 | **0,92** |
| C | 2,95 | 0,57 | **0,57** |
| D | 3,26 | 0,45 | **0,45** |
| E | 3,16 | 2,00 | **2,00** |

Metroya en uzak daire olan E'nin aynı zamanda en ucuz daire olması tesadüf değil. Bu tek feature, modelin iki koordinattan zorla çıkarmaya çalışacağı bir ilişkiyi doğrudan önüne koyuyor. Dikkat edilmesi gereken bir nokta: enlem-boylam ile çalışıyorsan bu mesafeyi haversine formülüyle hesaplamalısın ([Mesafeler ve spatial join](#geo-mesafe)). Gerçek hayatta yürüme mesafesi ile kuş uçuşu mesafe de çok farklı olabilir; bir nehir ya da otoyol yürüyüşü uzatıyorsa yol ağı üzerinden hesaplanan mesafe daha anlamlıdır.

### 3. Çevredeki yoğunluk

İkinci güçlü feature türü, "bu noktanın çevresinde ne kadar şey var?" sorusunun cevabıdır: 500 metre içindeki kafe sayısı, 1 km içindeki okul sayısı, aynı sokaktaki satılık ilan sayısı ya da bir mahallenin nüfus yoğunluğu gibi. Bunlar bir spatial join ile, yani her dairenin etrafına bir daire çizip içine düşen noktaları sayarak hesaplanır. Böyle feature'lar bir semtin "karakterini" özetler: çok sayıda kafe ve restoranı olan bir sokak, aynı uzaklıktaki sessiz bir konut sokağından farklı bir fiyat seviyesine sahiptir.

### 4. Komşuların ortalaması (spatial lag feature)

En güçlü ama en tehlikeli feature budur: her dairenin, **kendisi hariç** en yakın $k$ dairesinin ortalama fiyatı. Mantığı, bir emlakçının "bu sokakta daireler metrekaresi şu kadardan satılıyor" demesine benzer.

$k = 2$ ile A'yı hesaplayalım. A'ya en yakın iki daire B (0,51 km) ve C (2,46 km); fiyatları 68 ve 55. A'nın komşu ortalaması $(68 + 55)/2 = 61{,}5$. Diğerleri için aynı işlemle: B için A ve C, ortalama 63,5; C için D ve E, ortalama 52,5; D için C ve B, ortalama 61,5; E için C ve D, ortalama 57,5.

Şimdi tehlikeyi görelim. Hesaplarken A'nın kendisini dışarıda bırakmayı unutsaydık, A'ya en yakın iki "daire" A'nın kendisi (0 km) ve B olurdu, ortalama $(72 + 68)/2 = 70$ çıkardı. Bu feature A'nın kendi fiyatını içerdiği için model ona çok güvenir, eğitimde neredeyse kusursuz görünür, ama yeni bir dairede (fiyatı henüz bilinmeyen) bu bilgi hiç olmayacaktır. Bu bir [data leakage](#leakage) örneğidir. Aynı sorun daha sinsi bir biçimde de ortaya çıkar: komşu ortalamasını bütün veriyle hesaplayıp sonra cross-validation yaparsan, test dairesinin fiyatı eğitim dairelerinin feature'ına karışmış olur. Doğru yol, komşu ortalamasını her fold'da **yalnızca o fold'un eğitim verisinden** hesaplamaktır.

### 5. Bölge kimliği ve target encoding

Şehri eşit büyüklükte hücrelere bölüp (örneğin H3 altıgenleri ya da geohash, [Koordinat sistemleri](#geo-temel)) her daireye bulunduğu hücrenin kimliğini verebilirsin. Hücre kimliği yüzlerce kategorisi olan bir değişken olduğu için genellikle o hücredeki ortalama fiyatla değiştirilir; buna target encoding denir ([Kategorik kodlama](#kodlama)). Az ilan olan hücrelerde ortalama çok oynak olacağı için şehir ortalamasına doğru çekilerek yumuşatılır. Komşu ortalamasındaki sızıntı uyarısı burada da aynen geçerlidir: encoding her fold'da yalnızca eğitim verisiyle hesaplanmalıdır.

### 6. Modelin kalanlarına kriging

Son bir yöntem, işi ikiye bölmektir. Önce metrekare, oda sayısı ve mesafe feature'larıyla bir model kurarsın. Sonra modelin hatalarına (residual'larına) bakarsın: hatalar haritada kümeleniyorsa, yani bazı semtlerde model hep düşük, bazılarında hep yüksek tahmin ediyorsa, bu hataları [kriging](#geo-interpolasyon) ile haritanın her yerine yayıp tahmine eklersin. Buna **regression kriging** denir ve modelin göremediği mekânsal yapıyı sonradan yakalamanın klasik yoludur.

**Kısaca:** konumu modele ham koordinatlarla değil, mesafe, yoğunluk, komşu ortalaması ve bölge kimliği gibi anlamlı feature'larla anlatırız; komşu ortalaması ve target encoding'i her zaman sızıntı yapmadan hesaplarız.

## B. Spatial cross-validation: sınavda kopya çekmeyi önlemek

### Sorun: rastgele bölmenin gizli kopyası

Bir öğretmen sınav sorularını, öğrencilerin evde çözdüğü ödev sorularının neredeyse aynısından seçerse, öğrenciler konuyu anlamasalar bile yüksek not alır. Rastgele bölünmüş cross-validation, mekânsal veride tam olarak bunu yapar. Daireleri rastgele beş gruba ayırıp birini test için ayırdığında, test dairelerinin hemen hepsinin birkaç yüz metre yanında eğitim setinden bir komşu kalır. Komşu daireler birbirine benzediği için model, özellikle ham koordinatları ya da komşu ortalamasını kullanıyorsa, o komşuyu kopyalayarak test dairesini çok iyi tahmin eder.

Sorun, modeli kullanacağın yerde böyle yakın bir komşunun olmamasıdır. Ya yeni bir semtte tahmin yapacaksındır, ya da ilanların az olduğu bölgelerde. Aşağıdaki simulation'da ilanlar belli semtlerde kümelendiğinde rastgele CV'nin, modelin şehrin her yerindeki gerçek hatasının yaklaşık yarısını gösterdiğini göreceksin. Yani rastgele CV hatayı iki kat iyimser ölçüyor.

### Çözüm: test verisini eğitimden uzak tutmak

Spatial CV'nin bütün çeşitleri aynı fikre dayanır: test edilen her gözlemin eğitim setinde yakın bir komşusu kalmasın. Bunu yapmanın dört yaygın yolu var.

**Mekânsal bloklar.** Haritayı örneğin 2,5 km × 2,5 km'lik karelere böler, kareleri rastgele beş fold'a dağıtırsın. Bir karedeki bütün daireler aynı fold'a düştüğü için, test dairelerinin çoğu eğitim verisinden en az birkaç yüz metre, çoğu zaman kilometrelerce uzakta olur. En yaygın ve uygulaması en kolay yöntemdir.

**Kümeye göre bölme.** Koordinatlara k-means uygulayıp her kümeyi bir grup sayarsın. Bloklardan farkı, sınırların veriye göre şekillenmesidir; kümelenmiş verilerde, örneğin ilanların semt semt toplandığı durumda, doğal semt sınırlarına yakın gruplar çıkar.

**Tamponlu leave-one-out.** Her daireyi tek tek test edersin, ama test ederken o dairenin çevresindeki belirli bir yarıçap, örneğin 2,5 km, içindeki bütün daireleri de eğitimden çıkarırsın. Yarıçap, "model en az bu kadar uzaktaki bilgiyle tahmin etmek zorunda kalsın" demektir. Hesabı pahalıdır ama nereden ölçüldüğü en net olan yöntemdir.

**Bölge bazlı (leave-one-region-out).** Veride doğal bölgeler varsa, örneğin ilçeler ya da şehirler, her seferinde bir bölgeyi tamamen test için ayırırsın. Modeli yeni bir şehirde ya da ilçede kullanacaksan bu, o durumun birebir provasıdır.

### Blok ne kadar büyük olmalı?

Blok kenarı ya da tampon yarıçapı, gözlemlerin birbirini "etkilediği" mesafeden büyük olmalıdır. Bunu ölçmenin yolu, modelin hatalarının (residual'ların) [variogramına](#geo-interpolasyon) bakmaktır: variogramın tavana ulaştığı mesafe, yani range, iki gözlemin artık birbiri hakkında bilgi taşımadığı mesafedir. Blok bunun altında kalırsa, test dairesinin komşuları sınırın öbür tarafında eğitimde kalır ve kopya devam eder. Kümelenmiş verilerde blok, kümelerin boyundan da büyük olmalıdır; aksi halde blok sınırı bir kümenin tam ortasından geçer.

### Hangi CV doğru? Hangi soruyu sorduğuna bağlı

Spatial CV her zaman "daha doğru" değildir; doğru CV, modeli kullanacağın durumu taklit eden CV'dir. İki farklı soru düşünelim. Birinci soru: "Satılık ilanların yoğun olduğu bu şehirde, ilanların arasındaki boşluklarda fiyat ne olur?" Bu durumda tahmin yapacağın her yerin birkaç yüz metre ötesinde zaten bir ilan vardır; rastgele CV de tam olarak bu durumu taklit ettiği için gerçeğe yakın sonuç verir, büyük bloklarla yapılan spatial CV ise hatayı olduğundan büyük gösterir. İkinci soru: "Hiç ilan toplamadığımız yeni bir semtte ya da şehirde model ne kadar iyi çalışır?" Burada rastgele CV fazla iyimserdir ve blok ya da bölge bazlı CV kullanmak gerekir. Simulation'da örneklerin dağılımını "haritaya eşit yayılmış" yaptığında bu farkı kendin görebilirsin.

### Sadece son ölçüm değil, bütün seçimler

Spatial CV'yi yalnızca en sonda raporlanan hatayı hesaplamak için kullanmak yetmez. Hiperparametre seçimi (örneğin kNN'deki $k$ ya da ağaç derinliği) ve feature seçimi de aynı CV ile yapılmalıdır. Rastgele CV ile seçim yaparsan, ezberlemeye en yatkın ayarlar ödüllendirilir: çok küçük $k$, çok derin ağaçlar ve ham koordinatlar ya da komşu ortalaması gibi feature'lar en iyi görünür. Spatial CV ile seçim yaptığında ise yeni yerlere genellenen ayarlar öne çıkar.

**Kısaca:** rastgele CV, test noktasının yanında eğitimden bir komşu bıraktığı için hatayı olduğundan küçük gösterir; blok, küme, tampon ya da bölge bazlı CV test verisini eğitimden uzak tutar ve modeli kullanacağın durumu daha dürüst taklit eder.

## Simulation

<!-- sim -->

Bu simulation'da bilerek kötü bir model kullanıyoruz: yalnızca koordinatlara bakan bir kNN. Bir dairenin fiyatını, haritadaki en yakın $k$ dairenin ortalaması olarak tahmin ediyor. Bu model tamamen "komşuyu kopyalamaya" dayandığı için rastgele CV'nin neden yanıldığını çok net gösteriyor. Sağdaki son çubuk, modelin şehrin rastgele seçilmiş 900 noktasındaki gerçek hatası; pratikte bunu hiçbir zaman bilemezsin, burada yalnızca CV yöntemlerini karşılaştırmak için gösteriliyor.

Varsayılan ayarlarla başla: ilanlar belli semtlerde kümelenmiş, blok kenarı 2,5 km. Rastgele CV'nin çubuğunun gerçek hatanın aşağı yukarı yarısında kaldığını, blok CV ve tamponlu leave-one-out'un ise gerçek hataya çok daha yaklaştığını göreceksin. Haritada rastgele CV'yi seçtiğinde beş rengin her semtte karışık durduğunu, blok CV'yi seçtiğinde ise her karenin tek renk olduğunu fark et: bu, testin kopya çekilemeyecek biçimde düzenlendiğini gösterir.

Sonra blok kenarını 0,5 km'ye indir. Küçük bloklar kümelerin ortasından geçtiği için test dairelerinin komşuları yine eğitimde kalır ve blok CV de iyimserleşir. Ardından $k$'yi 1 yap: tek komşuyu kopyalayan model rastgele CV'de iyi görünmeye devam eder, ama gerçek hata yükselir. Son olarak örnekleri "haritaya eşit yayılmış" yap. Bu kez rastgele CV gerçek hataya yaklaşır, blok CV ise kötümser olur; çünkü artık şehrin her yeri bir ilana yakındır ve modeli kullanacağın durum, rastgele bölmenin taklit ettiği durumun ta kendisidir.

## Python

```python
import numpy as np, pandas as pd
from sklearn.model_selection import GroupKFold, cross_val_score
from sklearn.ensemble import RandomForestRegressor
from sklearn.neighbors import BallTree

# 1) En yakın metroya mesafe (enlem-boylam, haversine ile, km)
tree = BallTree(np.radians(metro[["lat", "lon"]]), metric="haversine")
d, _ = tree.query(np.radians(df[["lat", "lon"]]), k=1)
df["metro_km"] = d[:, 0] * 6371

# 2) 500 m içindeki kafe sayısı
cafe_tree = BallTree(np.radians(cafes[["lat", "lon"]]), metric="haversine")
df["cafe_500m"] = cafe_tree.query_radius(np.radians(df[["lat", "lon"]]), r=0.5 / 6371, count_only=True)

# 3) Mekânsal bloklar: metre cinsinden projeksiyonda 2,5 km'lik kareler
block = (df.x_m // 2500).astype(int).astype(str) + "_" + (df.y_m // 2500).astype(int).astype(str)

model = RandomForestRegressor(n_estimators=300, random_state=0)
rnd = cross_val_score(model, X, y, cv=5, scoring="neg_root_mean_squared_error")
spt = cross_val_score(model, X, y, cv=GroupKFold(5), groups=block, scoring="neg_root_mean_squared_error")
print("rastgele CV RMSE:", -rnd.mean(), " blok CV RMSE:", -spt.mean())
```

Komşu ortalaması ya da target encoding gibi hedeften türetilen feature'lar kullanıyorsan, bunları `cross_val_score`'dan önce bütün veriyle hesaplama; her fold'un içinde yalnızca eğitim kısmından hesaplayan bir `Pipeline` adımı yaz. Aksi halde blok CV bile sızıntıyı engelleyemez.

## Sık yapılan hatalar

- **Komşu ortalamasını hesaplarken dairenin kendisini dahil etmek.** Feature hedefin kendisini içerir ve model eğitimde kusursuz, gerçekte işe yaramaz görünür. Kendisini her zaman dışarıda bırak ve bu feature'ı her fold'da yalnızca eğitim verisinden hesapla.
- **Enlem ve boylamla doğrudan mesafe ya da blok hesaplamak.** Bir derecelik enlem ve boylam farkı farklı kilometrelere denk geldiği için bloklar kare değil dikdörtgen olur ve mesafeler bozulur. Önce metre cinsinden bir projeksiyona geç ya da haversine kullan.
- **Blokları mekânsal yapıdan küçük seçmek.** Blok, kalan hataların variogram menzilinden ve kümelerin boyundan küçükse kopya devam eder. Birkaç blok boyutu deneyip CV hatasının artmayı bıraktığı boyutu seçmek iyi bir pratiktir.
- **Hiperparametreleri rastgele CV ile seçip sonucu spatial CV ile raporlamak.** Ezberlemeye yatkın ayarlar seçilmiş olur; seçim de aynı spatial CV ile yapılmalıdır.
- **Spatial CV'yi her durumda doğru sanmak.** Modeli yoğun örneklenmiş bir alanın içindeki boşlukları doldurmak için kullanacaksan, büyük bloklar hatayı olduğundan büyük gösterir. CV'yi, modeli kullanacağın durumu taklit edecek şekilde kur.
- **Zamanı unutmak.** Veri hem mekânsal hem zamansalsa (örneğin aylık satışlar), test verisi hem yer hem zaman olarak eğitimden ayrı tutulmalıdır ([Zaman serisi backtest](#ts-backtest)).

## Kendini dene

<details><summary><b>1. Yukarıdaki örnekte E dairesinin, kendisi hariç en yakın 2 komşusunun ortalama fiyatı kaç? Kendisini dahil etseydin kaç olurdu?</b></summary>

E'ye en yakın iki daire C (1,44 km) ve D (2,44 km): $(55 + 60)/2 = $ **57,5**. Kendisi dahil olsaydı E (0 km) ve C: $(45 + 55)/2 = $ **50**; bu değer E'nin kendi fiyatını içerdiği için sızıntıdır.
</details>

<details><summary><b>2. Bir model rastgele 5-fold CV ile RMSE 1,2, 3 km'lik bloklarla RMSE 2,6 veriyor. Model hiç ilan olmayan yeni bir ilçede kullanılacak. Hangi sayıya güvenirsin?</b></summary>

**2,6**. Yeni ilçede test noktasının yakınında eğitim verisi olmayacak; blok CV bu durumu taklit ediyor, rastgele CV ise yakın komşuların kopyalanmasına izin verdiği için iyimser.
</details>

<details><summary><b>3. Residual variogram'ı yaklaşık 1,8 km'de tavana ulaşıyor. Blok kenarı için 0,5 km mi, 2,5 km mi seçersin?</b></summary>

**2,5 km**. 0,5 km, gözlemlerin birbirini etkilediği 1,8 km'lik mesafeden küçük; blok sınırının öbür tarafındaki komşular hâlâ test noktası hakkında bilgi taşır.
</details>

<details><summary><b>4. θ = 45° için (2; 2) noktasının döndürülmüş koordinatı x₄₅ kaç?</b></summary>

$2 \cdot 0{,}707 + 2 \cdot 0{,}707 = $ **2,83** (noktanın başlangıçtan kuzeydoğu yönündeki uzaklığı).
</details>

<details><summary><b>5. Şehrin her yerinde sık sık ilan var ve model sadece bu ilanların arasındaki boşlukları dolduracak. Rastgele CV burada neden kabul edilebilir?</b></summary>

Çünkü modeli kullanacağın her yerin birkaç yüz metre ötesinde zaten bir ilan olacak; rastgele bölmedeki test noktaları da tam bu durumda. **CV, kullanım durumunu taklit ettiği sürece doğrudur.**
</details>

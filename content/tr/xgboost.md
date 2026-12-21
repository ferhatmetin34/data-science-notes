## Bu konu neden var?

[Gradient boosting](#boosting) fikri 2001'den beri biliniyordu, ama 2010'ların ortasında üç kütüphane onu tablo verisinde neredeyse rakipsiz hâle getirdi. **XGBoost** (Chen ve Guestrin, 2016) düzenlileştirmeyi ve ikinci türevleri amaç fonksiyonunun merkezine koydu ve Kaggle yarışmalarında bir anda en çok kazanan yöntem oldu. **LightGBM** (Microsoft, Ke ve arkadaşları, 2017) histogramlar, yaprak yaprak büyütme ve örnekleme hileleriyle hızı katladı. **CatBoost** (Yandex, Prokhorenkova ve arkadaşları, 2018) kategorik değişkenleri hedef sızıntısı olmadan kodlamaya ve varsayılan ayarlarla iyi çalışmaya odaklandı.

Üçü de aynı motoru kullanır: ağaçları sırayla ekleyip her birini kaybın gradyanına uydurmak. Farkları, bu motorun hangi parçasını iyileştirdiklerindedir. Aynı motoru kullanan üç otomobil üreticisi gibi düşünebiliriz: biri yol tutuşuna (düzenlileştirme), biri hıza, biri de zor yol koşullarına (kategorik veri) yatırım yapmış.

> **Gerçek hayatta:** bir bankada kredi kartı başvurularının temerrüt riskini tahmin eden ekip, önce LightGBM ile hızlı denemeler yapıyor, sonra kategorik özelliklerin (meslek, şehir, şube) çok olduğu son modelde CatBoost'u karşılaştırıyor; canlıdaki skorlama servisinde ise gecikmesi en düşük olan modeli seçiyor. Üç kütüphanenin de sonuçları birbirine yakın; seçimi veri yapısı, hız ve bakım kolaylığı belirliyor.

**Kısaca:** XGBoost, LightGBM ve CatBoost aynı gradient boosting fikrinin optimize edilmiş uygulamalarıdır; XGBoost düzenlileştirme ve ikinci türevler, LightGBM hız, CatBoost kategorik değişkenler ve sağlam varsayılanlar konusunda öne çıkar.

## XGBoost: ikinci türevler ve düzenlileştirme

Klasik gradient boosting her adımda bir ağacı gradyanlara uydurur ve yaprak değerlerini ayrıca hesaplar. XGBoost ise her adımda açık bir **amaç fonksiyonunu** en küçük yapan ağacı arar. Amaç, eğitim kaybı ile ağacın karmaşıklığının cezasının toplamıdır:

$$\text{Amaç} = \sum_{i=1}^{N} L\big(y_i, \hat y_i\big) + \sum_{k} \Omega(f_k), \qquad \Omega(f) = \gamma T + \frac12 \lambda \sum_{j=1}^{T} w_j^2$$

**Terimler:**
- $L(y_i, \hat y_i)$: gözlem $i$'nin kaybı; regresyonda karesel hata, sınıflandırmada log-loss gibi.
- $f_k$: $k$. ağaç; $\Omega(f_k)$ o ağacın karmaşıklık cezası.
- $T$: ağaçtaki yaprak sayısı; $\gamma$ (gamma) her yaprak için ödenen ceza. Bir bölme bir yaprak eklediği için, bölmenin kazancı en az $\gamma$ olmalıdır.
- $w_j$: yaprak $j$'nin ağırlığı, yani o yaprağa düşen gözlemler için tahmine eklenen değer.
- $\lambda$ (lambda, `reg_lambda`): yaprak ağırlıklarının karelerine uygulanan L2 cezası; büyük ağırlıkları, özellikle az gözlemli yapraklarda küçültür.

Kaybın mevcut tahmin etrafında ikinci dereceden Taylor açılımı alınırsa, her yaprak için en iyi ağırlık ve her bölmenin kazancı kapalı formda bulunur:

$$w_j^{*} = -\frac{G_j}{H_j + \lambda}, \qquad \text{Kazanç} = \frac12\left[\frac{G_L^2}{H_L + \lambda} + \frac{G_R^2}{H_R + \lambda} - \frac{(G_L + G_R)^2}{H_L + H_R + \lambda}\right] - \gamma$$

**Terimler:**
- $g_i$, $h_i$: gözlem $i$'de kaybın mevcut tahmine göre birinci ve ikinci türevi. Karesel hatada $g_i = \hat y_i - y_i$, $h_i = 1$; log-loss'ta $g_i = p_i - y_i$, $h_i = p_i(1 - p_i)$.
- $G_j$, $H_j$: yaprak $j$'ye düşen gözlemlerin $g$ ve $h$ toplamları; $G_L, H_L, G_R, H_R$ bölmenin sol ve sağ çocukları için aynı toplamlar.
- $w_j^{*}$: bir Newton adımı; $\lambda = 0$ ve karesel hatada yapraktaki artıkların ortalamasıdır. $\lambda > 0$ olunca sıfıra doğru çekilir.
- Kazanç negatifse, yani iyileşme $\gamma$'dan küçükse, bölme yapılmaz; bu bir tür budamadır.

**El örneği 1: λ yaprakları küçültür.** [Boosting sayfasındaki](#boosting) churn örneğinde bir yaprakta 2 ayrılan ve 1 kalan müşteri vardı; herkesin mevcut olasılığı 0,3. XGBoost'un işaretiyle gradyanlar $p - y$: −0,7, −0,7, +0,3; $G = -1{,}1$, $H = 3 \times 0{,}21 = 0{,}63$. Yaprak ağırlığı $\lambda = 0$ iken $1{,}1/0{,}63 \approx 1{,}746$ (boosting sayfasındaki Newton adımının aynısı), $\lambda = 1$ iken $1{,}1/1{,}63 \approx 0{,}675$, $\lambda = 5$ iken 0,195. Üç gözlemli bir yaprağa aşırı güvenmek istemiyorsak λ bunu sağlar.

**El örneği 2: λ ve γ bölmeleri nasıl etkiler?** [Histogram boosting sayfasındaki](#hist-boosting) 10 teslimatlık örnekte en iyi bölme (6,75 km) $\lambda = 0$ iken 392,4 kazanç veriyordu; yaprak ağırlıkları solda −7,23, sağda +10,85 dakikaydı. $\lambda = 10$ ile kazanç 126,1'e, ağırlıklar −2,71 ve +3,10'a iner. $\gamma = 150$ seçilmiş olsaydı, $\lambda = 0$ iken bu bölme yapılırdı ($392{,}4 > 150$) ama $\lambda = 10$ iken yapılmazdı ($126{,}1 < 150$).

**min_child_weight neden "ağırlık"?** XGBoost'ta yapraktaki en az veri miktarı gözlem sayısıyla değil, hessian toplamıyla ($H$) ölçülür. Karesel hatada bu gözlem sayısıdır. Log-loss'ta ise $h_i = p_i(1 - p_i)$ olduğu için, olasılığı 0'a veya 1'e çok yakın, yani model için zaten "kesin" olan gözlemler çok küçük ağırlık taşır: olasılığı 0,99 olan 100 müşterinin $H$'si sadece $100 \times 0{,}0099 \approx 1$'dir. Bu yüzden `min_child_weight=1`, sınıflandırmada sanılandan çok daha fazla gözlem gerektirebilir.

**Kısaca:** XGBoost her ağacı düzenlileştirilmiş bir amaç fonksiyonunu ikinci dereceden yaklaşımla en küçükleyerek kurar; λ yaprak ağırlıklarını sıfıra doğru çeker, γ küçük kazançlı bölmeleri budar, min_child_weight ise hessian toplamına bir alt sınır koyar.

## Ağaç nasıl büyütülür: seviye seviye mi, yaprak yaprak mı?

**Seviye seviye (depth-wise, level-wise):** ağaç her seviyedeki bütün düğümleri bölmeye çalışır, sonra bir sonraki seviyeye geçer. Derinlik sınırı 3 ise en fazla 8 yapraklı, dengeli bir ağaç çıkar. XGBoost'un varsayılanı budur (`grow_policy="depthwise"`).

**Yaprak yaprak (leaf-wise, best-first):** her adımda, bütün mevcut yapraklar arasından kaybı **en çok azaltan** yaprak bölünür. Aynı yaprak sayısıyla, ağaç zor bölgelerde derinleşir, kolay bölgelerde sığ kalır; aynı yaprak bütçesiyle kayıp daha çok düşer. LightGBM'in yaklaşımı budur; scikit-learn'ün histogram sınıfları ve XGBoost'un `grow_policy="lossguide"` seçeneği de böyle büyür.

Notlardaki LightGBM bölümünden:

- **Leaf-wise** büyür: en çok kazanç getiren yaprağı böler. Hızlı yakınsar ama overfit'e yatkındır. XGBoost varsayılan olarak depth-wise büyür.
- Kabaca 10.000 satırın altında dikkatli kullan.

Yaprak yaprak büyütmede ağaç bir dalda çok derinleşebileceği için, küçük verilerde birkaç gözlemlik çok derin yapraklar oluşabilir. Bu yüzden LightGBM'de asıl karmaşıklık ayarı `num_leaves`'tir ve `min_data_in_leaf` ile `max_depth` ona eşlik eder.

**Kısaca:** seviye seviye büyütme dengeli ağaçlar üretir; yaprak yaprak büyütme aynı yaprak sayısıyla kaybı daha çok düşürür ama küçük verilerde aşırı uyuma daha yatkındır ve `num_leaves`, `min_data_in_leaf` ile sınırlanmalıdır.

## LightGBM'in hız hileleri: histogram, GOSS ve EFB

LightGBM, [histogram tabanlı bölme aramasını](#hist-boosting) ve histogram çıkarma hilesini kullanır. Bunlara ek olarak iki fikir getirir.

**GOSS (Gradient-based One-Side Sampling).** Gradyanı büyük olan gözlemler, model tarafından henüz iyi öğrenilmemiş olanlardır ve kazanç hesabına en çok onlar katkı yapar. GOSS her adımda gradyanı mutlak değerce en büyük $a$ oranındaki gözlemleri tutar, geri kalanlardan rastgele $b$ oranında örnek alır ve örneklenenleri $(1-a)/b$ ile ağırlıklandırır; böylece gradyan toplamlarının beklenen değeri bozulmaz.

*El örneği.* On gözlemin gradyanları: −9,0, 7,5, 2,0, −1,5, 1,0, −0,8, 0,6, −0,5, 0,3, −0,2; gerçek toplam −0,6. $a = b = 0{,}2$ ile en büyük iki gradyan (−9,0 ve 7,5) tutulur, kalan sekizden ikisi rastgele seçilir ve ağırlıkları $(1 - 0{,}2)/0{,}2 = 4$ olur. Örneğin 2,0 ve −0,5 seçilirse tahmini toplam $-9{,}0 + 7{,}5 + 4 \times (2{,}0 - 0{,}5) = 4{,}5$; bu tek örnekte gerçek değerden epey uzak. Ama sekizden ikinin seçilebileceği 28 olasılığın hepsinin ortalaması tam olarak −0,6'dır: tahmin yansızdır, sadece varyansı vardır. Veri büyüdükçe bu varyans küçülür ve GOSS büyük veride çok az doğruluk kaybıyla ciddi hız kazandırır.

**EFB (Exclusive Feature Bundling).** Seyrek verilerde birçok sütun aynı anda sıfırdan farklı olmaz: one-hot kodlanmış "ödeme türü" sütunlarından (kart, nakit, havale) bir satırda sadece biri 1'dir. LightGBM bu tür birbirini dışlayan sütunları, değer aralıklarını kaydırarak tek bir sütunda birleştirir (örneğin kart 1, nakit 2, havale 3). Histogram sayısı azalır, arama hızlanır.

**Kaynaklar arasındaki fark.** Notlarda GOSS, gbdt ve dart ile birlikte bir boosting türü olarak geçer:

- **gbdt:** klasik. **dart:** ağaçlara dropout uygular. **goss:** büyük gradyanlı gözlemleri tutar, küçükleri örnekler.

LightGBM 4 sürümünden itibaren GOSS bir boosting türü değil, bir **örnekleme stratejisi** olarak tanımlanır: doğru ayar `data_sample_strategy="goss"`'tur. Eski yazım (`boosting="goss"`) hâlâ kabul edilir ama kütüphane bunu "gbdt + goss örnekleme" olarak yorumladığını belirten bir uyarı verir.

**Kısaca:** LightGBM histogramlara ek olarak GOSS ile küçük gradyanlı gözlemleri örnekler ve EFB ile birbirini dışlayan seyrek sütunları birleştirir; GOSS yansızdır ama küçük veride gürültü ekleyebilir.

## CatBoost: kategoriler için sıralı hedef istatistikleri

Kategorik değişkenleri sayıya çevirmenin güçlü bir yolu **hedef kodlamadır** (target encoding): her kategoriyi, o kategorideki hedefin ortalamasıyla değiştirmek. Ama bu ortalama aynı satırların hedefleriyle hesaplanırsa **hedef sızıntısı** oluşur. Uç bir örnek: veride sadece bir kez görülen bir şehrin kodu, o tek satırın kendi etiketidir; model bu sütuna bakarak cevabı "görür", eğitimde harika, testte kötü olur.

CatBoost bu sorunu **sıralı hedef istatistikleriyle** (ordered target statistics) çözer: veriyi rastgele bir sıraya koyar ve her satırın kodunu **sadece kendisinden önce gelen** aynı kategorideki satırlarla hesaplar:

$$\text{TS}_i = \frac{\sum_{j < i,\ c_j = c_i} y_j + a \cdot P}{\#\{j < i : c_j = c_i\} + a}$$

**Terimler:**
- $c_i$: satır $i$'nin kategorisi (örneğin şehir); $y_j$: önceki satırların hedefleri.
- $j < i$: rastgele permütasyonda $i$'den önce gelen satırlar. Satırın kendi hedefi hesaba hiç girmez.
- $P$: önsel değer, genellikle hedefin genel ortalaması; $a$: önsel değere verilen ağırlık (sahte gözlem sayısı gibi). Az görülen kategorilerin kodu $P$'ye yakın kalır.

*El örneği.* Rastgele sıraya konmuş 6 satır, "yüksek tutarlı sepet mi?" hedefiyle (1 = evet): İzmir 1, Ankara 0, İzmir 1, İzmir 0, Ankara 1, Bursa 1. $a = 1$, $P = 0{,}5$ ile:

| Sıra | Şehir | $y$ | Önceki aynı şehir hedefleri | Sıralı TS | Saf ortalama kodu |
|---|---|---|---|---|---|
| 1 | İzmir | 1 | yok | $(0 + 0{,}5)/(0 + 1) = 0{,}5$ | 0,667 |
| 2 | Ankara | 0 | yok | 0,5 | 0,5 |
| 3 | İzmir | 1 | 1 | $(1 + 0{,}5)/(1 + 1) = 0{,}75$ | 0,667 |
| 4 | İzmir | 0 | 1, 1 | $(2 + 0{,}5)/(2 + 1) \approx 0{,}833$ | 0,667 |
| 5 | Ankara | 1 | 0 | $(0 + 0{,}5)/(1 + 1) = 0{,}25$ | 0,5 |
| 6 | Bursa | 1 | yok | 0,5 | **1,0** |

Saf ortalamada Bursa'nın tek satırının kodu 1,0'dır: kendi etiketinin aynısı. Sıralı TS'de ise 0,5'tir, çünkü öncesinde Bursa yoktur. CatBoost farklı permütasyonlar kullanarak bu kodların gürültüsünü azaltır.

CatBoost aynı fikri modelin kendisine de uygular: **sıralı boosting** (ordered boosting) ile bir satırın artığı, o satırı eğitimde görmemiş bir modelle hesaplanır; bu, klasik boosting'deki küçük bir yanlılığı (prediction shift) giderir. Ayrıca CatBoost varsayılan olarak **simetrik ağaçlar** (oblivious trees) kurar: aynı seviyedeki bütün düğümler aynı koşulla bölünür. Bu ağaçlar tek tek daha zayıftır ama aşırı uyuma dirençlidir ve tahmin çok hızlıdır.

**Kısaca:** CatBoost kategorik değişkenleri, her satır için sadece önceki satırları kullanan sıralı hedef istatistikleriyle kodlar ve hedef sızıntısını önler; sıralı boosting ve simetrik ağaçlar da aşırı uyuma karşı korur.

## Simülasyon: λ, γ, min_child_weight ve büyütme biçimi

<!-- sim -->

**Grafik nasıl okunur?** Yatay eksen sepetteki farklı ürün sayısı, dikey eksen her sepetin artığıdır (sepet tutarı eksi ortalama, TL). Gri noktalar sepetler, gri kesikli dikey çizgiler ağacın bölme sınırlarıdır (kalın olanlar üst seviyedeki bölmeler). Kalın mavi yatay çizgiler her yaprağın ağırlığıdır ($w = -G/(H+\lambda)$), turuncu kesikli çizgiler aynı yaprakta λ = 0 olsaydı verilecek değerdir; yaprakların üstünde H, yani yapraktaki gözlem sayısı yazar. Kutucuklar yaprak sayısını ve en derin yaprağın seviyesini, ağacın karesel hatada sağladığı azalmayı ve λ'nın en çok küçülttüğü yapraktaki küçülme oranını gösterir.

Varsayılan ayarlarda (seviye seviye, en fazla 8 yaprak, λ = 1) ağaç 7 yapraklıdır ve hatayı %82 azaltır. λ'yı 20'ye çıkar: az gözlemli yaprakların ağırlığı sıfıra doğru çekilir ve hata azalması %55'e iner. γ'yı 2.000'e çıkar: küçük kazançlı bölmeler kaybolur ve 4 yaprak kalır; 5.000'de tek bölme kalır. Büyütme biçimini "yaprak yaprak" yapınca 8 yaprağın hepsi kullanılır ve en derin yaprak 4. seviyeye iner.

## Hiperparametreler: üç kütüphanede aynı kavramlar

| Kavram | XGBoost (varsayılan) | LightGBM (varsayılan) | CatBoost (varsayılan) |
|---|---|---|---|
| Ağaç sayısı | `n_estimators` (100) | `n_estimators` / `num_iterations` (100) | `iterations` (1000) |
| Learning rate | `learning_rate` / `eta` (0,3) | `learning_rate` (0,1) | `learning_rate` (otomatik seçilir) |
| Ağaç boyutu | `max_depth` (6) | `num_leaves` (31), `max_depth` (−1) | `depth` (6) |
| Yapraktaki en az veri | `min_child_weight` (1, H toplamı) | `min_data_in_leaf` (20) | `min_data_in_leaf` (sadece simetrik olmayan ağaçlarda) |
| L2 cezası | `reg_lambda` (1) | `lambda_l2` (0) | `l2_leaf_reg` (3) |
| En az bölme kazancı | `gamma` (0) | `min_split_gain` (0) | yok |
| Satır örnekleme | `subsample` (1) | `bagging_fraction` + `bagging_freq` | `subsample` (bootstrap türüne bağlı) |
| Sütun örnekleme | `colsample_bytree` (1) | `feature_fraction` (1) | `rsm` (1) |

Notlardaki LightGBM ayar tablosu:

| Parametre | Varsayılan | Etkisi |
|---|---|---|
| `num_leaves` | 31 | Ana karmaşıklık ayarı. $2^{max\_depth}$'ten küçük tut |
| `max_depth` | −1 | Derinlik sınırı |
| `learning_rate` | 0,1 | Küçült + ağaç sayısını artır |
| `num_iterations` | 100 | Early stopping ile belirle |
| `min_data_in_leaf` | 20 | Artır: overfit azalır |
| `feature_fraction` | 1,0 | 0,6 ise her ağaçta değişkenlerin %60'ı |
| `bagging_fraction` + `bagging_freq` | 1,0 / 0 | İkisi birlikte ayarlanmalı |
| `lambda_l1`, `lambda_l2` | 0 | Regularization |
| `max_bin` | 255 | Küçük: hızlı. Büyük: daha hassas |

- **`categorical_feature`:** Kategorileri gradyan istatistiğine göre sıralayıp böler (Fisher yöntemi). Çoğu zaman one-hot'tan iyidir.
- **Dengesiz veri:** `is_unbalance=True` **veya** `scale_pos_weight = negatif / pozitif`. İkisini birlikte kullanma. Bu ayarlar olasılıkları kaydırır; olasılığın kendisi lazımsa kalibre et.

Pratik bir ayar sırası üç kütüphanede de benzerdir: learning rate'i 0,05 ile 0,1 arasında sabitleyip ağaç sayısını early stopping'e bırak; sonra ağaç boyutunu (`max_depth`, `num_leaves`, `depth`) ve yapraktaki en az veriyi ayarla; sonra satır ve sütun örneklemeyi; en son L1 ve L2 cezalarını. Bittiğinde learning rate'i küçültüp ağaç sayısını artırmak genellikle son bir küçük iyileşme sağlar ([hiperparametre ayarı](#hiperparametre)).

**Kısaca:** üç kütüphane aynı kavramlara farklı adlar ve farklı varsayılanlar verir; karşılaştırma yaparken eşdeğer ayarları ve early stopping'i kullanmak gerekir.

## Sık görülen sorunlar ve nasıl çözülür?

**Küçük veride yaprak yaprak büyütmenin aşırı uyumu.** LightGBM'in varsayılanları birkaç bin satırlık veride çok derin yapraklar oluşturabilir. *Çözüm:* `num_leaves`'i küçültmek (örneğin 15), `min_data_in_leaf`'i artırmak, `max_depth` koymak, ya da seviye seviye büyüyen XGBoost veya simetrik ağaçlı CatBoost'u denemek.

**Kategorik değişkenlerde hedef sızıntısı.** Hedef kodlamasını bütün eğitim verisiyle hesaplamak, modelin eğitimde sahte biçimde iyi görünmesine yol açar. Python örneğinde böyle bir kodlamayla LightGBM'in eğitim RMSE'si 15,41, test RMSE'si 17,91 oldu; doğal kategori desteği kullanan modeller 16,35 ile 16,92 arasında kaldı. *Çözüm:* CatBoost'un sıralı istatistikleri, kütüphanelerin doğal kategori desteği veya **katlama dışı** (out-of-fold) hesaplanan hedef kodlaması ([kodlama](#kodlama), [sızıntı](#leakage)).

**Dengesiz veri ayarları olasılıkları bozar.** `scale_pos_weight`, `is_unbalance` veya `class_weight` sıralamayı pek değiştirmez ama olasılıkları kaydırır. *Çözüm:* olasılıklar karar için kullanılacaksa [kalibrasyon](#kalibrasyon) veya [churn sayfasında](#churn) gösterilen odds düzeltmesi.

**Adil olmayan karşılaştırma.** Farklı varsayılanlarla (XGBoost'ta learning rate 0,3, LightGBM'de 0,1) yapılan karşılaştırma yanıltır. *Çözüm:* aynı learning rate, early stopping ve aynı doğrulama kümesiyle karşılaştırmak; tek bir veri bölünmesi yerine [çapraz doğrulama](#capraz-dogrulama) kullanmak.

**Sürüme göre değişen parametre adları ve sonuçlar.** GOSS örneğindeki gibi parametreler sürümler arasında yer değiştirir; çok çekirdekli eğitim ve GPU küçük sayısal farklar üretebilir. *Çözüm:* kütüphane sürümünü sabitlemek, `random_state` ve iş parçacığı sayısını belirtmek ([tekrarlanabilirlik](#reproducibility)).

**Ekstrapolasyon ve iş mantığı.** Bu kütüphaneler de ağaç tabanlıdır: eğitim aralığının dışına çıkamazlar ve gürültülü veride iş mantığına aykırı ilişkiler öğrenebilirler. *Çözüm:* [bagging sayfasındaki](#bagging) ekstrapolasyon çözümleri, LightGBM `linear_tree`, ve üç kütüphanede de bulunan **monoton kısıtlar** (`monotone_constraints`).

**Kısaca:** bu kütüphanelerde en sık sorunlar küçük veride aşırı uyum, kategori kodlamasında sızıntı, olasılıkları bozan dengesizlik ayarları ve adil olmayan karşılaştırmalardır; uygun düzenlileştirme, sıralı veya katlama dışı kodlama, kalibrasyon ve eşdeğer ayarlarla karşılaştırma bunları çözer.

## Python ile

Aşağıdaki kod bir pazaryerinde sepet tutarlarını tahmin eden sentetik bir veri üretiyor: ürün sayısı, indirim oranı, saat, %15'i eksik olan üyelik süresi ve 5.000 olası değeri olan bir satıcı kimliği. Çoğu satıcı çok az satırda görülüyor. Üç kütüphane doğal kategori desteği ve early stopping ile eğitiliyor; sonra bütün eğitim verisiyle hesaplanan saf hedef kodlamasının yarattığı sızıntı gösteriliyor.

```python
import time, warnings
import numpy as np
import pandas as pd
import xgboost as xgb
import lightgbm as lgb
from catboost import CatBoostRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error
warnings.filterwarnings("ignore")

# 1) Sentetik pazaryeri sepetleri: sayısal özellikler, 5.000 değerli satıcı kimliği, eksik değerler
rng = np.random.default_rng(0)
n, n_sellers = 60000, 5000
seller_effect = rng.normal(0, 40, n_sellers)
seller_pop = rng.zipf(1.6, n_sellers).astype(float); seller_pop /= seller_pop.sum()
seller = rng.choice(n_sellers, n, p=seller_pop)
items = rng.poisson(3, n) + 1
discount = rng.uniform(0, 0.4, n)
hour = rng.integers(0, 24, n)
member_days = rng.exponential(300, n)
y = 40 + 18 * items - 60 * discount + 8 * np.sin(hour / 24 * 2 * np.pi) + 0.02 * np.minimum(member_days, 600) \
    + seller_effect[seller] + rng.normal(0, 15, n)
member_days[rng.random(n) < 0.15] = np.nan                                   # üyelik süresinin %15'i bilinmiyor
X = pd.DataFrame({"items": items, "discount": discount, "hour": hour, "member_days": member_days,
                  "seller": pd.Categorical(seller)})
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.25, random_state=0)
X_fit, X_val, y_fit, y_val = train_test_split(X_tr, y_tr, test_size=0.15, random_state=0)
vc = X_tr.seller.value_counts(); vc = vc[vc > 0]
print("sellers in training:", len(vc), " median rows per seller:", int(vc.median()), " sellers with a single row:", int((vc == 1).sum()))

def report(name, model, Xte, t):
    print(f"{name:28s} fit {t:5.1f} s   test RMSE {mean_squared_error(y_te, model.predict(Xte)) ** 0.5:.2f}")

# 2) Doğal kategori desteği ve doğrulama kümesinde early stopping ile üç kütüphane
t = time.perf_counter()
m_xgb = xgb.XGBRegressor(n_estimators=3000, learning_rate=0.05, max_depth=6, tree_method="hist", enable_categorical=True,
                         max_cat_to_onehot=1, reg_lambda=1.0, early_stopping_rounds=100)
m_xgb.fit(X_fit, y_fit, eval_set=[(X_val, y_val)], verbose=False); report("XGBoost (depth-wise)", m_xgb, X_te, time.perf_counter() - t)

t = time.perf_counter()
m_lgb = lgb.LGBMRegressor(n_estimators=3000, learning_rate=0.05, num_leaves=31, min_child_samples=20, verbose=-1)
m_lgb.fit(X_fit, y_fit, eval_set=[(X_val, y_val)], callbacks=[lgb.early_stopping(100, verbose=False)])
report("LightGBM (leaf-wise)", m_lgb, X_te, time.perf_counter() - t)

t = time.perf_counter()
cat_cols = ["seller"]
to_str = lambda d: d.assign(seller=d.seller.astype(str))
m_cat = CatBoostRegressor(iterations=3000, learning_rate=0.05, depth=6, verbose=0, random_seed=0, od_type="Iter", od_wait=100)
m_cat.fit(to_str(X_fit), y_fit, cat_features=cat_cols, eval_set=(to_str(X_val), y_val))
report("CatBoost (ordered TS)", m_cat, to_str(X_te), time.perf_counter() - t)

# 3) Hedef sızıntısı: bütün eğitim verisiyle hesaplanan saf ortalama-hedef kodlaması
means = pd.Series(y_fit).groupby(X_fit.seller.values, observed=True).mean()
enc = lambda d: d.assign(seller=d.seller.map(means).astype(float))
t = time.perf_counter()
m_naive = lgb.LGBMRegressor(n_estimators=3000, learning_rate=0.05, num_leaves=31, verbose=-1)
m_naive.fit(enc(X_fit), y_fit, eval_set=[(enc(X_val), y_val)], callbacks=[lgb.early_stopping(100, verbose=False)])
print(f"naive target encoding: train RMSE {mean_squared_error(y_fit, m_naive.predict(enc(X_fit))) ** 0.5:.2f}", end="  ")
report("| LightGBM + naive encoding", m_naive, enc(X_te), time.perf_counter() - t)
print("trees used: XGBoost", m_xgb.best_iteration + 1, " LightGBM", m_lgb.best_iteration_, " CatBoost", m_cat.get_best_iteration() + 1)
```

Eğitimde 666 farklı satıcı görülüyor; satıcı başına medyan satır sayısı 1 ve 356 satıcının tek bir satırı var. Gürültünün standart sapması 15 olduğu için hiçbir model 15'in altında RMSE elde edemez. Test RMSE'leri: XGBoost 16,35, CatBoost 16,44, LightGBM 16,92. Bu veride XGBoost ve CatBoost biraz önde; ama farklar küçük ve başka bir veride sıralama değişebilir. Saf hedef kodlamasıyla LightGBM'in eğitim RMSE'si 15,41'e düşerken test RMSE'si 17,91'e çıkıyor: model, tek satırlık satıcıların kodunda kendi cevabını görmüş. Early stopping'in seçtiği ağaç sayıları XGBoost 148, LightGBM 135, CatBoost 567; eğitim süreleri bu sayfayı hazırladığım makinede 0,3 ile 3 saniye arasında.

## Kendini sına

<details><summary>1. Karesel hatada bir yaprağa 4 gözlem düşmüş, artıkları toplamı 40 (yani G = −40). λ = 0 ve λ = 4 için yaprak ağırlığı nedir?</summary>

$w = -G/(H + \lambda)$. $\lambda = 0$ iken $40/4 = 10$, $\lambda = 4$ iken $40/8 = 5$. λ ağırlığı yarıya indirdi.
</details>

<details><summary>2. Bir bölmenin γ'sız kazancı 80. γ = 100 ise bölme yapılır mı?</summary>

Hayır. XGBoost'ta kazanç $80 - 100 = -20$ olur; negatif kazançlı bölmeler yapılmaz.
</details>

<details><summary>3. Log-loss ile eğitilen bir modelde min_child_weight = 1. Olasılığı 0,98 olan 30 gözlemlik bir grup, tek başına bir yaprak olabilir mi?</summary>

Her gözlemin $h = 0{,}98 \times 0{,}02 = 0{,}0196$; toplam $H \approx 0{,}59 < 1$. Bu grup tek başına bir yaprak olamaz. min_child_weight gözlem sayısını değil hessian toplamını sınırlar.
</details>

<details><summary>4. 3.000 satırlık bir veride LightGBM eğitimde çok iyi, testte kötü sonuç veriyor. İlk bakılacak ayarlar nelerdir?</summary>

Yaprak yaprak büyütme küçük veride aşırı uyuma yatkındır: `num_leaves`'i küçültmek, `min_data_in_leaf`'i artırmak, `max_depth` koymak, `feature_fraction` ve `bagging_fraction` ile örnekleme eklemek, `lambda_l2` vermek ve early stopping kullanmak.
</details>

<details><summary>5. Bir şehir verisinde sadece bir kez görülen bir şehrin saf hedef kodlaması neden tehlikelidir, CatBoost bunu nasıl önler?</summary>

O şehrin kodu, o tek satırın kendi hedefine eşittir; model bu sütundan cevabı okur ve eğitimde sahte bir başarı elde eder. CatBoost her satırın kodunu rastgele bir sıralamada sadece kendisinden önceki satırlarla hesaplar; tek görülen şehrin kodu önsel değere eşit kalır.
</details>

<details><summary>6. GOSS'ta a = 0,1, b = 0,1 seçildi. Örneklenen küçük gradyanlı gözlemlerin ağırlığı nedir, neden?</summary>

$(1 - a)/b = 0{,}9/0{,}1 = 9$. Küçük gradyanlı gözlemlerin %90'ı içinden sadece %10'luk bir örnek alındığı için, her örneklenen gözlem kabaca 9 gözlemi temsil eder; bu ağırlık gradyan toplamlarının beklenen değerini korur.
</details>

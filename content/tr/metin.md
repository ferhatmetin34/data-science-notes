## Bu konu neden var?

Makine öğrenmesi modelleri sayılarla çalışır; bir müşteri yorumunu, bir haber metnini ya da bir destek talebini doğrudan anlayamaz. **Doğal dil işleme (natural language processing, NLP)**, metni bilgisayarın işleyebileceği bir biçime çevirip ondan anlam çıkarmayı amaçlayan alandır. Bunun ilk adımı metni bir sayı vektörüne çevirmektir ve bu çevirinin nasıl yapıldığı, modelin metinden neyi görebileceğini belirler. Bu sayfa metni vektöre çevirmenin iki ana ailesini anlatır: kelimeleri sayan seyrek temsiller (bag of words ve TF-IDF) ve anlamı yoğun vektörlere sıkıştıran temsiller (embedding'ler). Arada, metnin bu vektörlere girmeden önce nasıl temizlendiğini ve Türkçenin bu adımlarda neden özel dikkat istediğini tartışır.

Aşağıdaki şema bir metnin modele kadar geçtiği yolu özetler:

```mermaid
flowchart LR
    A["Ham metin"] --> B["Temizleme: HTML, URL, emoji"]
    B --> C["Tokenization: metni parçalara ayırma"]
    C --> D["Normalizasyon: küçük harf, stop word, kök bulma"]
    D --> E1["Seyrek vektör: bag of words, TF-IDF"]
    C --> E2["Yoğun vektör: embedding"]
    E1 --> F["Model: sınıflandırma, arama, kümeleme"]
    E2 --> F
```

İki yolun farkı önemlidir. TF-IDF gibi sayıma dayalı yöntemler ön işlemeye çok duyarlıdır, çünkü yalnızca birebir aynı terimleri eşleştirir. Embedding modelleri ise genellikle ham metni kendi tokenizer'ıyla alır ve ağır ön işleme gerektirmez; ön işleme bazen onlara zarar bile verir.

**Kısaca:** NLP'nin ilk adımı metni sayı vektörüne çevirmektir; kelime sayımına dayalı seyrek temsiller ön işlemeye çok duyarlıdır, anlamı yoğun vektörlere sıkıştıran embedding'ler ise daha az ön işleme ister.

## Tokenization: metni parçalara ayırmak

**Tokenization**, metni modelin temel birimleri olan parçalara (token) ayırma işlemidir. Üç düzey vardır. **Kelime düzeyinde** tokenization metni boşluk ve noktalama işaretlerinden böler; basittir ama sözlük çok büyür ve eğitimde görülmemiş kelimeler (out-of-vocabulary, OOV) temsil edilemez. **Karakter düzeyinde** tokenization her harfi bir token yapar; OOV sorunu yoktur ama diziler çok uzar ve tek bir karakter anlam taşımaz. **Alt-kelime (subword)** tokenization ikisinin arasındadır: sık kelimeleri tek token, nadir kelimeleri anlamlı parçalara ayırır. BPE algoritması [Bir LLM nasıl çalışır](#llm) sayfasında anlatılır.

Türkçe **eklemeli (agglutinative)** bir dildir: bir kök ardı ardına eklerle çok sayıda farklı kelime biçimine dönüşür. "ev" kökünden "evler", "evlerimiz", "evlerimizden", "evlerimizdendir" gibi yüzlerce biçim türer. Kelime düzeyinde çalışan bir yöntem bunların her birini ayrı ve ilgisiz bir terim sayar. Bu yüzden Türkçede sözlük İngilizceye göre çok daha hızlı büyür ve aynı anlamı taşıyan biçimler birbirinden kopar.

Sözlüğün büyüme hızı iki deneysel yasayla anlatılır. **Zipf yasası**, bir derlemde kelimelerin sıklığının sıralarıyla ters orantılı olduğunu söyler: en sık ikinci kelime en sık kelimenin yaklaşık yarısı kadar, üçüncüsü üçte biri kadar geçer. **Heaps yasası** ise derlem büyüdükçe farklı kelime sayısının nasıl arttığını verir:

$$
f(r) \approx \frac{C}{r^{s}}, \qquad V(N) \approx K\, N^{\beta}
$$

Terimler:
- $r$: bir kelimenin sıklık sıralamasındaki yeri (1 en sık kelime).
- $f(r)$: $r$. sıradaki kelimenin geçme sayısı; $C$ bir sabit, $s$ çoğu dilde 1'e yakın bir üs.
- $N$: derlemdeki toplam kelime (token) sayısı.
- $V(N)$: $N$ kelimelik bir derlemdeki farklı kelime sayısı.
- $K$, $\beta$: dile ve derleme bağlı sabitler; $\beta$ genellikle 0,4 ile 0,7 arasındadır ve eklemeli dillerde daha büyüktür.

Bu iki yasanın pratik sonucu şudur: sözlüğün büyük kısmı çok nadir kelimelerden oluşur ve derlem ne kadar büyürse büyüsün yeni kelimeler görülmeye devam eder. Kelimeleri sayan bir temsilde bu, çok sayıda sütunun neredeyse hep sıfır olması demektir.

**Kısaca:** tokenization metni kelime, karakter ya da alt-kelime parçalarına ayırır. Türkçe gibi eklemeli dillerde kelime düzeyinde sözlük çok hızlı büyür; Zipf ve Heaps yasaları sözlüğün nadir kelimelerle dolu olduğunu ve büyümenin durmadığını anlatır.

## Normalizasyon: küçük harf, stop word, kök bulma

**Normalizasyon**, aynı anlamı taşıyan farklı yazımları aynı terime indirmektir. Sayıma dayalı yöntemler için en önemli adımlar şunlardır.

**Küçük harfe çevirme.** "Otel", "otel" ve "OTEL" aynı terim olmalıdır. Türkçede bunun bir tuzağı vardır: birçok programlama dilinin varsayılan küçük harf fonksiyonu "I" harfini "i"ye, "İ" harfini de "i" ile bir nokta işaretine çevirir. Türkçe kuralında "I" → "ı" ve "İ" → "i" olmalıdır; aksi halde "IĞDIR" ve "İSTANBUL" doğru eşleşmez. Bu sorun [Elasticsearch](#arama-motorlari) sayfasında da anlatılır.

**Stop word çıkarma.** **Stop word**'ler "ve", "bir", "bu", "çok" gibi çok sık geçen ama tek başına konu hakkında az bilgi taşıyan kelimelerdir. Bunları atmak sözlüğü küçültür ve TF-IDF vektörlerinin anlamlı kelimelere odaklanmasını sağlar. Ama dikkat gerekir: duygu analizinde "değil", "hiç", "ama" gibi kelimeler anlamı tersine çevirir ve atılırlarsa "temiz değildi" ile "temizdi" aynı görünür. Stop word listesi göreve göre seçilmelidir.

**Kök bulma (stemming) ve lemmatization.** **Stemming**, kelimelerin sonundaki ekleri kurallarla kesip bir köke indirmektir; hızlıdır ama bazen gerçek bir kelime olmayan köklere ulaşır ya da farklı kelimeleri aynı köke indirir. **Lemmatization**, kelimenin sözlükteki temel biçimini (lemma) morfolojik çözümlemeyle bulmaktır; daha doğrudur ama daha yavaştır ve dile özel araçlar gerektirir. Türkçe için Zemberek gibi morfolojik çözümleyiciler ve Snowball'ın Türkçe kök bulucusu kullanılır. Aşağıdaki tablo, ideal bir lemmatization'ın bazı kelimeleri nereye indireceğini ve bunun neden önemli olduğunu gösterir:

| Kelime | Ekleri | İdeal lemma | Neden önemli? |
|---|---|---|---|
| odası | oda + sı | oda | "oda" araması "odası" geçen yorumu bulmalı |
| temizdi | temiz + di | temiz | "temiz" sorgusu geçmiş zamanlı cümleyle eşleşmeli |
| kitaplarımızdan | kitap + lar + ımız + dan | kitap | dört ek tek bir terime iner |
| yüzlüydü | yüz + lü + ydü | yüzlü | "güler yüzlü" ifadesinin parçası, "yüz" ile karışmamalı |
| koşucu | koş + ucu | koşucu ya da koş | kök bulucu "koş"a indirirse "koşmak" ile birleşir; amaç bu mu? |

Son satır kök bulmanın bir ödünleşim olduğunu gösterir: kökleri birleştirmek eşleşmeleri artırır (recall) ama farklı anlamları birbirine karıştırabilir (precision).

**Kısaca:** normalizasyon aynı anlamdaki yazımları aynı terime indirir; Türkçede küçük harf kuralı, göreve göre seçilmiş bir stop word listesi ve eklerin atılması özellikle önemlidir. Kök bulma eşleşmeleri artırır ama farklı anlamları karıştırabilir.

## Bag of words: metni kelime sayılarına çevirmek

**Bag of words (kelime torbası)**, bir belgeyi içindeki kelimelerin sırasını yok sayıp her kelimenin kaç kez geçtiğini sayarak temsil etmektir. Bütün belgeler için bu sayılar bir **belge-terim matrisi (document-term matrix)** oluşturur: satırlar belgeler, sütunlar sözlükteki terimler, hücreler sayımlardır. Adındaki "torba", kelimelerin bir torbaya atılıp sıralarının kaybolmasından gelir: "köpek adamı ısırdı" ile "adam köpeği ısırdı" aynı vektöre çok yaklaşır.

Kelime sırasının bir kısmını korumak için **n-gram**'lar kullanılır: yan yana iki kelime (bigram) ya da üç kelime (trigram) da birer terim olur. "temiz değil" bigram'ı, "temiz" ve "değil" kelimelerinin tek tek taşımadığı bir anlamı taşır. Bedeli sözlüğün çok daha hızlı büyümesidir.

**Çözümlü örnek.** Bir otel için beş kısa yorum olsun:

1. Otelin odası temizdi ve personel çok ilgiliydi
2. Oda kirliydi, personel ilgisizdi ve kahvaltı soğuktu
3. Kahvaltı zengindi, kahve çok güzeldi
4. Otel denize yakın ama oda küçüktü
5. Personel güler yüzlüydü, otel temizdi

Hiçbir ön işleme yapmadan beş yorumda 26 farklı kelime vardır. Türkçe kurala göre küçük harfe çevirip "ve", "çok", "ama" kelimelerini atınca ve ekleri kesince sözlük 17 terime iner. Belge-terim matrisi $5 \times 17 = 85$ hücreden oluşur ve yalnızca 25'i sıfırdan farklıdır; matrisin %70,6'sı sıfırdır. Gerçek derlemlerde sözlük on binlerce terime ulaşır ve bir belge bunların yalnızca birkaç düzinesini içerir; seyreklik %99'un üstüne çıkar. Bu yüzden bu matrisler yalnızca sıfır olmayan hücreleri tutan seyrek (sparse) biçimde saklanır.

**Kısaca:** bag of words bir belgeyi kelime sayılarıyla temsil eder ve kelime sırasını yok sayar; n-gram'lar sıranın bir kısmını geri getirir. Belge-terim matrisi çok seyrektir ve seyrek biçimde saklanır.

## TF-IDF: ayırt edici kelimelere ağırlık vermek

Ham sayımların bir sorunu vardır: neredeyse her belgede geçen bir kelime, bir belgeyi diğerlerinden ayırmaya yardım etmez. Otel yorumlarında "otel" kelimesi pek çok yorumda geçer; "kirli" ise yalnızca birinde geçer ve o yorum hakkında çok şey söyler. **TF-IDF (term frequency–inverse document frequency)**, bir terimin bir belgedeki ağırlığını, o belgede ne kadar sık geçtiğiyle (TF) ve bütün derlemde ne kadar nadir olduğuyla (IDF) birlikte belirler. scikit-learn'ün varsayılan biçimi şöyledir:

$$
\text{tfidf}(t, d) = \text{tf}(t, d) \cdot \text{idf}(t), \qquad \text{idf}(t) = \ln\frac{1 + n}{1 + \text{df}(t)} + 1
$$

Terimler:
- $t$: terim; $d$: belge.
- $\text{tf}(t, d)$: $t$'nin $d$ içinde kaç kez geçtiği.
- $n$: derlemdeki belge sayısı.
- $\text{df}(t)$: $t$'nin geçtiği belge sayısı (document frequency).
- $\text{idf}(t)$: ters belge sıklığı; terim ne kadar az belgede geçerse o kadar büyük olur. Paydaki ve paydadaki 1'ler sıfıra bölmeyi önler, sondaki +1 her belgede geçen terimlerin ağırlığının sıfır olmasını önler.

Ağırlıklar hesaplandıktan sonra her belge vektörü uzunluğu 1 olacak biçimde bölünür (L2 normalleştirme). Böylece uzun belgeler yalnızca uzun oldukları için daha yüksek puan almaz. İki belgenin ya da bir sorgu ile bir belgenin benzerliği **kosinüs benzerliği** ile ölçülür; vektörler zaten birim uzunlukta olduğu için bu, ortak terimlerdeki ağırlıkların çarpımlarının toplamıdır.

IDF'in bir bilgi kuramı yorumu vardır. Rastgele seçilen bir belgede $t$'nin geçme olasılığı yaklaşık $\text{df}(t)/n$'dir. Bir olayın **öz-bilgisi (self-information)** $-\log P$'dir: olasılığı düşük bir olay gerçekleştiğinde daha çok şey öğreniriz. IDF'in çekirdeği $\log(n/\text{df})$ tam olarak bu öz-bilgidir: beş yorumdan üçünde geçen "otel" $-\log_2(3/5) = 0{,}74$ bit, yalnızca birinde geçen "kirli" $-\log_2(1/5) = 2{,}32$ bit bilgi taşır. Bu yorum sezgiseldir; TF-IDF olasılıksal bir modelden türetilmemiştir ve terimlerin bağımsız olduğunu örtük olarak varsayar.

**Çözümlü örnek.** Önceki beş yorumda 1. yorumun TF-IDF vektörünü ve "temiz oda" sorgusuyla benzerliğini adım adım hesaplayalım. Her terim yorumda bir kez geçtiği için $\text{tf} = 1$'dir.

| Terim | df | idf $= \ln(6/(1+\text{df})) + 1$ | Ham ağırlık | Normalleştirilmiş ($\div 3{,}633$) |
|---|---|---|---|---|
| otel | 3 | 1,4055 | 1,4055 | 0,3869 |
| oda | 3 | 1,4055 | 1,4055 | 0,3869 |
| temiz | 2 | 1,6931 | 1,6931 | 0,4661 |
| personel | 3 | 1,4055 | 1,4055 | 0,3869 |
| ilgili | 1 | 2,0986 | 2,0986 | 0,5777 |

Vektörün uzunluğu $\sqrt{3 \cdot 1{,}4055^2 + 1{,}6931^2 + 2{,}0986^2} = 3{,}633$'tür. Yalnızca bir yorumda geçen "ilgili" en büyük ağırlığı alır. Sorgu "temiz oda" aynı yolla $(\text{temiz}: 0{,}769;\ \text{oda}: 0{,}639)$ vektörüne çevrilir. Benzerlik, ortak terimlerin ağırlık çarpımlarının toplamıdır:

$$
\cos = 0{,}769 \cdot 0{,}466 + 0{,}639 \cdot 0{,}387 = 0{,}606
$$

Beş yorumun bu sorguya benzerlikleri sırasıyla 0,606; 0,201; 0; 0,217 ve 0,330'dur. 1. yorum hem "temiz" hem "oda" içerdiği için birinci gelir. 2. yorum da "oda" içerir ama "kirli" olduğunu söyler; TF-IDF bunu bilemez ve ona pozitif bir benzerlik verir.

**Kısaca:** TF-IDF bir terimin ağırlığını belgedeki sıklığı ve derlemdeki nadirliğiyle belirler; IDF terimin taşıdığı öz-bilgi olarak yorumlanabilir. Normalleştirilmiş vektörler arasındaki kosinüs benzerliği ortak terimlerin ağırlıklarıyla hesaplanır.

## Seyrek temsillerin sınırları

TF-IDF hızlı, yorumlanabilir ve küçük veride şaşırtıcı derecede güçlüdür, ama üç temel sınırı vardır. Birincisi, **eş anlamlıları tanımaz**: "araba" ve "otomobil" iki ayrı sütundur ve birinde "araba", diğerinde "otomobil" geçen iki belgenin benzerliği sıfırdır. İkincisi, **kelime sırasını ve olumsuzlamayı** büyük ölçüde kaybeder: "temiz değildi" ile "temizdi" n-gram'lar olmadan neredeyse aynıdır. Üçüncüsü, **boyut çok yüksektir**: on binlerce sütun, az sayıda örnekle eğitilen bir modelde aşırı uydurma riskini artırır.

Bu sınırların her birinin bir çözümü vardır. Eş anlamlılar için anlamı yoğun vektörlere taşıyan embedding'ler, sıra ve olumsuzlama için n-gram'lar ya da bağlamı okuyan modeller, yüksek boyut için seyrek modellerde düzenlileştirme (regularization) ya da boyut indirgeme (örneğin TF-IDF matrisine uygulanan SVD, yani latent semantic analysis) kullanılır.

**Kısaca:** seyrek temsiller eş anlamlıları, kelime sırasını ve olumsuzlamayı kaçırır ve çok yüksek boyutludur; embedding'ler, n-gram'lar ve boyut indirgeme bu sınırları gevşetir.

## Embedding'ler: anlamı yoğun vektörlere sıkıştırmak

**Embedding**, bir kelimeyi, cümleyi ya da belgeyi genellikle birkaç yüz boyutlu, çoğu elemanı sıfırdan farklı (yoğun, dense) bir vektörle temsil etmektir. Amaç, anlamca yakın metinlerin vektörlerinin de yakın olmasıdır. Embedding'lerin dayandığı fikir **dağılımsal hipotezdir (distributional hypothesis)**: benzer bağlamlarda geçen kelimeler benzer anlamlara sahiptir. "araba" ve "otomobil" aynı cümlede neredeyse hiç geçmez, ama ikisi de "lastiği patladı", "servise gitti", "yakıt yaktı" gibi aynı bağlamlarda geçer; bu ortak bağlamlar onları yakınlaştırır.

**Word2vec** (Mikolov ve ark., 2013) bu fikri bir tahmin problemine çevirir. Skip-gram modelinde her kelime $w$ için bir vektör $\mathbf{v}_w$ ve bağlam rolü için ayrı bir vektör $\mathbf{u}_c$ öğrenilir; model bir kelimenin çevresinde hangi kelimelerin geçeceğini tahmin eder. Negatif örneklemeli (negative sampling) biçimde gerçek kelime-bağlam çiftlerinin puanı artırılır, rastgele seçilmiş $k$ sahte bağlamın puanı düşürülür:

$$
\mathcal{L} = -\log \sigma(\mathbf{v}_w^{\top} \mathbf{u}_c) - \sum_{j=1}^{k} \log \sigma(-\mathbf{v}_w^{\top} \mathbf{u}_{c_j})
$$

Terimler:
- $w$: merkez kelime; $c$: onun gerçek bağlamındaki bir kelime.
- $\mathbf{v}_w$, $\mathbf{u}_c$: kelimenin ve bağlam kelimesinin öğrenilen vektörleri.
- $c_j$: kelime sıklığına göre rastgele seçilen $k$ sahte bağlam kelimesi.
- $\sigma$: lojistik fonksiyon; $\sigma(\mathbf{v}_w^{\top}\mathbf{u}_c)$, çiftin gerçek olma olasılığı olarak yorumlanır.

Levy ve Goldberg (2014) bu eğitimin örtük olarak bir sayım matrisini çarpanlara ayırdığını gösterdi: optimumda $\mathbf{v}_w^{\top}\mathbf{u}_c = \text{PMI}(w, c) - \log k$ olur. Burada **PMI (pointwise mutual information)**, iki kelimenin birlikte geçme olasılığının, bağımsız olsalardı beklenen olasılığa oranının logaritmasıdır: $\text{PMI}(w, c) = \log \frac{P(w, c)}{P(w) P(c)}$. Bu sonuç, tahmine dayalı embedding'ler ile sayıma dayalı yöntemleri birbirine bağlar: kelimelerin eş-oluşum matrisinden PMI hesaplayıp negatif değerleri sıfırlamak (PPMI) ve tekil değer ayrışımıyla (SVD) boyutunu düşürmek de anlamlı yoğun vektörler verir.

**Çözümlü örnek.** Kodla 19 kısa cümlelik bir derlem kurduk: araba ve otomobil hiçbir cümlede birlikte geçmiyor ama "lastiği patladı", "yakıt yaktı", "çok hızlı" gibi aynı bağlamlarda geçiyor; elma ve armut da birlikte geçmiyor ama "ağaçtan düştü", "kabuğu ince", "çok tatlı" bağlamlarını paylaşıyor. Cümle düzeyinde eş-oluşumdan PPMI matrisini hesaplayıp SVD ile 2 boyutlu vektörler elde ettik:

| Kelime çifti | Aynı cümlede birlikte geçme | TF-IDF ile benzerlik | PPMI + SVD embedding kosinüsü |
|---|---|---|---|
| araba, otomobil | 0 | 0 | 0,944 |
| elma, armut | 0 | 0 | 0,987 |
| araba, elma | 0 | 0 | 0,122 |

Birlikte hiç geçmeyen eş anlamlı kelimeler, yalnızca bağlamlarını paylaştıkları için yüksek benzerlik aldı; farklı anlam kümelerinden kelimelerin benzerliği düşük kaldı ("kırmızı renkli" bağlamını paylaştıkları için sıfır değil).

**FastText** (Bojanowski ve ark., 2017) her kelimeyi karakter n-gram'larının vektörlerinin toplamı olarak temsil eder. "evlerimizden" kelimesi eğitimde hiç görülmemiş olsa bile "evl", "ler", "imi" gibi parçalarından bir vektör alır; bu, Türkçe gibi eklemeli dillerde OOV sorununu büyük ölçüde çözer.

**Kısaca:** embedding'ler dağılımsal hipoteze dayanır: aynı bağlamlarda geçen kelimeler yakın vektörler alır. Word2vec örtük olarak kaydırılmış bir PMI matrisini çarpanlara ayırır; FastText alt-kelime parçalarıyla eklemeli dillerde görülmemiş kelimelere de vektör verir.

### Bağlamsal embedding'ler ve cümle embedding'leri

Word2vec ve FastText **statik** embedding'lerdir: bir kelimenin her zaman tek bir vektörü vardır. Türkçede "yüz" kelimesi "yüzünü yıkadı" cümlesinde surat, "yüz lira" ifadesinde bir sayı, "denizde yüzdü" cümlesinde bir eylemdir; statik bir vektör bu anlamların ortalamasına sıkışır. **Bağlamsal (contextual) embedding'ler**, BERT gibi transformer modellerinin her token için cümlenin tamamına bakarak ürettiği vektörlerdir; aynı kelime farklı cümlelerde farklı vektörler alır. Attention mekanizması [Bir LLM nasıl çalışır](#llm) sayfasında anlatılır.

Arama, kümeleme ve [RAG](#rag) gibi işlerde kelime değil bütün bir metnin vektörü gerekir. **Cümle embedding'i (sentence embedding)**, bir cümleyi ya da paragrafı tek bir vektörle temsil eder. Bunun en basit yolu token vektörlerinin ortalamasını almaktır (mean pooling), ama ön eğitimli bir modelin ham ortalaması iyi sonuç vermez. Sentence-BERT gibi modeller, anlamca benzer cümle çiftlerinin vektörlerini yaklaştıran ve farklı olanları uzaklaştıran **contrastive** bir hedefle ayrıca eğitilir. Türkçe için çok dilli modeller (örneğin çok dilli E5 ya da BGE-M3) ve Türkçe metinlerle eğitilmiş modeller kullanılır.

**Kısaca:** bağlamsal embedding'ler aynı kelimeye cümlesine göre farklı vektör verir ve çok anlamlı kelimeleri ayırır; cümle embedding'leri bütün bir metni tek vektöre sıkıştırır ve arama ile RAG'in temelidir.

## Hangi temsil ne zaman? Fayda, zarar ve kullanım alanları

| Temsil | Güçlü yanı | Zayıf yanı | Nerede kullanılır? |
|---|---|---|---|
| Bag of words, TF-IDF | Hızlı, ucuz, yorumlanabilir (hangi kelime ne kadar etkili görülür); küçük veride güçlü bir taban çizgisi | Eş anlam, sıra ve olumsuzluğu kaçırır; ön işlemeye çok duyarlı; çok yüksek boyut | Kısa metin sınıflandırma taban çizgisi, anahtar kelime araması, spam filtresi, açıklanabilirlik gereken işler |
| Statik embedding (word2vec, FastText) | Eş anlamlıları yakınlaştırır; küçük ve hızlı; FastText görülmemiş kelimelere de vektör verir | Çok anlamlılığı ayırmaz; cümle anlamı için ortalama almak kaba kalır | Kelime benzerliği, eş anlamlı genişletme, hafif modellerde özellik |
| Bağlamsal ve cümle embedding'leri | Anlamı ve bağlamı yakalar; farklı ifadeleri eşleştirir; çok dilli olabilir | Daha pahalı; yorumlaması zor; nadir terimleri ve ürün kodlarını kaçırabilir | Semantik arama, RAG, kümeleme, yinelenen içerik bulma, az etiketli sınıflandırma |

Pratikte iki yaklaşım çoğu zaman birlikte kullanılır. Aramada BM25 ya da TF-IDF ile embedding araması birleştirilir (hybrid search), çünkü biri birebir terimleri ve kodları, diğeri anlamı yakalar. Sınıflandırmada önce TF-IDF ile lojistik regresyon gibi basit bir taban çizgisi kurulur; embedding tabanlı model ancak bu taban çizgisini anlamlı biçimde geçiyorsa maliyetine değer.

**Kısaca:** TF-IDF hızlı, yorumlanabilir ve güçlü bir taban çizgisidir; statik embedding'ler eş anlamlıları, bağlamsal embedding'ler bağlamı yakalar. İkisini birleştirmek ve her zaman basit bir taban çizgisiyle karşılaştırmak en güvenli yoldur.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Stop word çıkarma | Klasik bilgi erişimi kitapları stop word'leri atmayı önerir; duygu analizi ve modern arama çalışmaları "değil", "hiç" gibi kelimelerin atılmasının anlamı bozduğunu, BM25 gibi yöntemlerin sık kelimeleri zaten az ağırlıkla saydığını gösterir. | Göreve göre liste kullanın; olumsuzluk kelimelerini koruyun; etkisini ölçün. |
| Türkçede kök bulma | Bazı çalışmalar kök bulmanın Türkçe aramada büyük kazanç getirdiğini bulur; diğerleri ilk birkaç harfi almak (örneğin ilk 5 karakter) gibi basit yöntemlerin morfolojik çözümleyiciler kadar iyi olabildiğini gösterir. | Basit yöntemle başlayın, morfolojik çözümlemeyi ölçerek ekleyin. |
| TF-IDF formülü | Ders kitapları idf'i $\log(n/\text{df})$ olarak verir; scikit-learn düzeltilmiş $\ln((1+n)/(1+\text{df})) + 1$ biçimini, Lucene ise yine farklı bir biçimi kullanır. | Kütüphanenin hangi formülü kullandığını bilin; farklı araçların puanlarını doğrudan karşılaştırmayın. |
| Sayım mı, tahmin mi? | Baroni ve ark. (2014) tahmine dayalı embedding'lerin (word2vec) sayıma dayalı yöntemleri açıkça geçtiğini bildirdi; Levy, Goldberg ve Dagan (2015) farkın büyük kısmının hiperparametrelerden geldiğini ve iyi ayarlanmış PPMI-SVD'nin benzer sonuç verdiğini gösterdi. | Yöntem kadar ayarların da önemli olduğunu bilin; aynı koşullarda karşılaştırın. |
| Embedding her zaman daha mı iyi? | Birçok uygulama yazısı embedding'leri varsayılan sayar; BEIR karşılaştırmasında (Thakur ve ark., 2021) BM25 birçok alanda yoğun arama modellerine yakın ya da onlardan iyi çıktı. | Kendi verinizde TF-IDF ya da BM25 taban çizgisiyle karşılaştırın; hibrit yaklaşımı deneyin. |

**Kısaca:** kaynaklar stop word çıkarmanın ve Türkçede kök bulmanın faydasında, TF-IDF formülünde, sayıma ve tahmine dayalı yöntemlerin farkında ve embedding'lerin her zaman daha iyi olup olmadığında ayrışır.

Kaynaklar: Jurafsky ve Martin, *Speech and Language Processing*, 3. baskı taslağı (6. bölüm: vektör semantiği); Manning, Raghavan ve Schütze, *Introduction to Information Retrieval* (2008); Mikolov ve ark., "Distributed Representations of Words and Phrases" (NeurIPS 2013); Levy ve Goldberg, "Neural Word Embedding as Implicit Matrix Factorization" (NeurIPS 2014); Levy, Goldberg ve Dagan, "Improving Distributional Similarity with Lessons Learned from Word Embeddings" (TACL 2015); Baroni, Dinu ve Kruszewski, "Don't count, predict!" (ACL 2014); Bojanowski ve ark., "Enriching Word Vectors with Subword Information" (TACL 2017); Reimers ve Gurevych, "Sentence-BERT" (EMNLP 2019); Thakur ve ark., "BEIR" (NeurIPS 2021); Can ve ark., Türkçe bilgi erişiminde kök bulma (JASIST, 2008); scikit-learn belgeleri.

## Simülasyon: TF-IDF ile arama

Simülasyonda aynı beş otel yorumunda bir sorgu seçip kök bulmayı, stop word çıkarmayı ve idf ağırlığını açıp kapatarak her yorumun sorguya benzerliğinin ve terim ağırlıklarının nasıl değiştiğini görebilirsin.

<!-- sim -->

Denemeye değer birkaç şey:

- Varsayılan ayarlarda "temiz oda" sorgusunun benzerlikleri 0,606; 0,201; 0; 0,217 ve 0,330'dur; elle hesapladığımız değerlerle aynıdır. Sözlükte 17 terim vardır ve matrisin %70,6'sı sıfırdır.
- Kök bulmayı kapatınca "temiz" hiçbir yorumda bu biçimiyle geçmediği için sözlükte bulunamaz; yorumlarda "temizdi" vardır. En benzer yorum 1. yorumdan 4. yoruma (0,389) geçer, çünkü 4. yorumda ekli olmayan "oda" kelimesi vardır. Ekler yüzünden en uygun yorum kaybolur.
- Aynı durumda sorguyu "otel çok temizdi" yapınca bu kez "temizdi" biçimi birebir geçtiği için 5. yorum 0,589 ile birinci olur; 1. yorum "otelin" içerdiği için yalnızca 0,282 alır.
- Kök bulma açıkken stop word çıkarmayı kapatınca sözlük 20 terime çıkar ve "temiz oda" için en yüksek benzerlik 0,606'dan 0,506'ya düşer: "ve" ve "çok" 1. yorumun vektöründe yer kapladığı için anlamlı terimlerin ağırlığı azalır.
- idf'i kapatınca (yalnızca sayım) en yüksek benzerlik 0,632 olur; bütün terimler eşit ağırlık aldığı için nadir ve ayırt edici kelimelerin üstünlüğü kaybolur.

**Kısaca:** Türkçede kök bulmanın yokluğu doğru belgeyi tamamen kaçırmaya yol açabilir; stop word'ler vektörleri anlamsız terimlerle doldurur ve idf ayırt edici kelimeleri öne çıkarır.

## Python ile

Aşağıdaki kod yalnızca sayfadaki sayıları doğrular. Beş yorumla belge-terim matrisini ve seyrekliği hesaplar, scikit-learn'ün TF-IDF sonucunu elle hesapladığımız vektörle karşılaştırır, üç sorgunun benzerliklerini bulur ve küçük bir derlemde PPMI ile SVD'den elde edilen embedding'lerin birlikte hiç geçmeyen eş anlamlı kelimeleri yakınlaştırdığını gösterir.

```python
import math, re
import numpy as np, pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer, CountVectorizer

# Beş kısa otel yorumu
yorumlar = ["Otelin odası temizdi ve personel çok ilgiliydi",
            "Oda kirliydi, personel ilgisizdi ve kahvaltı soğuktu",
            "Kahvaltı zengindi, kahve çok güzeldi",
            "Otel denize yakın ama oda küçüktü",
            "Personel güler yüzlüydü, otel temizdi"]
def kucuk_harf(s):                                    # Türkçe kurala göre küçük harf
    return s.replace("I", "ı").replace("İ", "i").lower()
govde = {"otelin": "otel", "odası": "oda", "temizdi": "temiz", "ilgiliydi": "ilgili", "kirliydi": "kirli",
         "ilgisizdi": "ilgisiz", "soğuktu": "soğuk", "zengindi": "zengin", "güzeldi": "güzel",
         "küçüktü": "küçük", "yüzlüydü": "yüzlü", "denize": "deniz"}
durak = {"ve", "çok", "ama"}
def tokenlar(s, gov=True, dur=True):
    t = re.findall(r"\w+", kucuk_harf(s))
    if dur: t = [w for w in t if w not in durak]
    if gov: t = [govde.get(w, w) for w in t]
    return t

# 1) Bag of words: belge-terim matrisi ve seyreklik
cv = CountVectorizer(tokenizer=tokenlar, lowercase=False, token_pattern=None)
X = cv.fit_transform(yorumlar)
print("sözlük:", len(cv.vocabulary_), "terim | sıfır olmayan hücre:", X.nnz, "/", X.shape[0] * X.shape[1],
      "| seyreklik:", round(1 - X.nnz / (X.shape[0] * X.shape[1]), 3))
ham = CountVectorizer(lowercase=False, token_pattern=r"\w+").fit(yorumlar)
print("ön işlemesiz sözlük:", len(ham.vocabulary_), "terim")

# 2) TF-IDF (scikit-learn varsayılanı: idf = ln((1+n)/(1+df)) + 1, sonra L2 normalleştirme)
tv = TfidfVectorizer(tokenizer=tokenlar, lowercase=False, token_pattern=None)
T = tv.fit_transform(yorumlar)
terimler = tv.get_feature_names_out()
df = (X > 0).sum(0).A1
print(pd.DataFrame({"terim": terimler, "df": df, "idf": tv.idf_.round(4)}).sort_values("idf").to_string(index=False))
# elle: 1. yorumun vektörü
n = len(yorumlar)
idf_el = {t: math.log((1 + n) / (1 + d)) + 1 for t, d in zip(terimler, df)}
v = {t: idf_el[t] for t in tokenlar(yorumlar[0])}     # her terim bir kez geçiyor: tf = 1
norm = math.sqrt(sum(x * x for x in v.values()))
print("1. yorum, elle:", {t: round(x / norm, 4) for t, x in v.items()})
print("1. yorum, sklearn:", {terimler[j]: round(float(T[0, j]), 4) for j in T[0].indices})

# 3) Sorgu ile kosinüs benzerliği
for sorgu in ["temiz oda", "kahvaltı", "ilgili personel"]:
    q = tv.transform([sorgu])
    print(sorgu, "->", (T @ q.T).toarray().ravel().round(3))

# 4) Eş anlamlı kelimeler: TF-IDF bunları ilişkilendiremez, dağılımsal embedding ilişkilendirir
kume = ["araba servise gitti", "araba lastiği patladı", "araba yakıt yaktı", "araba kırmızı renkli",
        "araba çok hızlı", "otomobil lastiği patladı", "otomobil yakıt yaktı", "yeni otomobil aldım",
        "otomobil kırmızı renkli", "otomobil çok hızlı",
        "elma çok tatlı", "elma ağaçtan düştü", "elma kabuğu ince", "elma kırmızı renkli",
        "armut ağaçtan düştü", "armut kabuğu ince", "taze armut aldım", "armut suyu sıktım", "armut çok tatlı"]
cv2 = CountVectorizer(token_pattern=r"\w+").fit(kume)
D = (cv2.transform(kume) > 0).astype(float).toarray()
voc = cv2.vocabulary_
def kos(a, b): return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b)))
print("aynı belgede birlikte geçme (araba, otomobil):", int(D[:, voc["araba"]] @ D[:, voc["otomobil"]]))
# eş-oluşum (pencere = cümle), PPMI ve SVD ile 2 boyutlu yoğun vektörler
C = D.T @ D; np.fill_diagonal(C, 0)
toplam = C.sum(); pw = C.sum(1) / toplam
with np.errstate(divide="ignore"):
    pmi = np.log((C / toplam) / np.outer(pw, pw))
ppmi = np.maximum(pmi, 0); ppmi[~np.isfinite(ppmi)] = 0
U, s, _ = np.linalg.svd(ppmi)
E = U[:, :2] * s[:2]
for a, b in [("araba", "otomobil"), ("elma", "armut"), ("araba", "elma")]:
    print(f"{a}-{b}: embedding kosinüs {kos(E[voc[a]], E[voc[b]]):.3f} | birlikte geçme sayısı {int(D[:, voc[a]] @ D[:, voc[b]])}")
```

Çıktı:

```
sözlük: 17 terim | sıfır olmayan hücre: 25 / 85 | seyreklik: 0.706
ön işlemesiz sözlük: 26 terim
   terim  df    idf
    otel   3 1.4055
personel   3 1.4055
     oda   3 1.4055
kahvaltı   2 1.6931
   temiz   2 1.6931
   deniz   1 2.0986
   güzel   1 2.0986
   güler   1 2.0986
   kirli   1 2.0986
   kahve   1 2.0986
 ilgisiz   1 2.0986
  ilgili   1 2.0986
   küçük   1 2.0986
   soğuk   1 2.0986
   yakın   1 2.0986
   yüzlü   1 2.0986
  zengin   1 2.0986
1. yorum, elle: {'otel': 0.3869, 'oda': 0.3869, 'temiz': 0.4661, 'personel': 0.3869, 'ilgili': 0.5777}
1. yorum, sklearn: {'otel': 0.3869, 'oda': 0.3869, 'temiz': 0.4661, 'personel': 0.3869, 'ilgili': 0.5777}
temiz oda -> [0.606 0.201 0.    0.217 0.33 ]
kahvaltı -> [0.    0.378 0.422 0.    0.   ]
ilgili personel -> [0.695 0.175 0.    0.    0.198]
aynı belgede birlikte geçme (araba, otomobil): 0
araba-otomobil: embedding kosinüs 0.944 | birlikte geçme sayısı 0
elma-armut: embedding kosinüs 0.987 | birlikte geçme sayısı 0
araba-elma: embedding kosinüs 0.122 | birlikte geçme sayısı 0
```

Çıktı elle yaptığımız hesapları doğrular: idf değerleri 1,4055; 1,6931 ve 2,0986'dır, 1. yorumun elle hesaplanan vektörü scikit-learn'ünkiyle aynıdır ve "temiz oda" sorgusunun benzerlikleri 0,606; 0,201; 0; 0,217 ve 0,330'dur. Son üç satır sayfanın ana fikrini gösterir: "araba" ile "otomobil" ve "elma" ile "armut" hiçbir cümlede birlikte geçmediği için TF-IDF açısından ilgisizdir, ama aynı bağlamlarda geçtikleri için embedding benzerlikleri 0,944 ve 0,987'dir.

**Kısaca:** kod TF-IDF'in formülünü ve kosinüs benzerliğini elle ve kütüphaneyle doğrular, dağılımsal embedding'lerin eş anlamlıları ortak bağlamlardan nasıl bulduğunu sayılarla gösterir.

## Sık görülen sorunlar ve nasıl çözülür?

- **Türkçe metinlerde aynı kelime farklı terimler olarak sayılıyor.** Ekler kelimeleri ayırıyordur ya da küçük harf dönüşümü yanlıştır. Türkçe kurala göre küçük harfe çevirin, bir kök bulucu ya da morfolojik çözümleyici kullanın veya alt-kelime tokenization'a geçin.
- **Duygu analizinde olumsuz yorumlar olumlu sınıflanıyor.** "değil", "hiç", "ama" gibi kelimeler stop word olarak atılmış ya da kelime sırası kaybolmuştur. Olumsuzluk kelimelerini koruyun, bigram ekleyin ya da bağlamsal bir model kullanın.
- **TF-IDF ile model eğitimde çok iyi, testte kötü.** Sözlük çok büyük ve örnek az olduğu için model nadir kelimeleri ezberliyordur. Çok nadir terimleri atın (`min_df`), düzenlileştirmeyi artırın, sözlüğü sınırlayın ya da embedding'lere geçin.
- **Arama, aynı anlamı farklı kelimelerle yazan belgeleri bulmuyor.** TF-IDF eş anlamlıları tanımaz. Embedding araması ekleyin ve BM25 ile birleştiren hibrit aramayı kullanın.
- **Embedding araması ürün kodlarını, kişi adlarını ya da nadir terimleri kaçırıyor.** Yoğun vektörler nadir ve birebir eşleşmesi gereken terimlerde zayıftır. Hibrit arama kullanın; kodlar için ayrı bir anahtar kelime alanı tutun.
- **Embedding modeliyle Türkçe sonuçlar zayıf.** Model ağırlıklı olarak İngilizce verilerle eğitilmiştir. Çok dilli ya da Türkçe verilerle eğitilmiş bir model seçin ve kendi örneklerinizden küçük bir test setiyle karşılaştırın.
- **Embedding'leri hesaplamadan önce ağır ön işleme yapılmış ve sonuçlar kötüleşmiş.** Kök bulma ve stop word çıkarma bağlamsal modellerin ihtiyaç duyduğu bilgiyi siler. Bu modellere ham ya da yalnızca hafif temizlenmiş metin verin.

**Kısaca:** Türkçe kurala uygun normalizasyon, olumsuzluk kelimelerini korumak, nadir terimleri sınırlamak, hibrit arama, Türkçeyi bilen bir embedding modeli ve bağlamsal modellere ham metin vermek yaygın sorunları çözer.

## Kendini sına

<details><summary>1. 1.000 belgelik bir derlemde bir terim 10 belgede, başka bir terim 500 belgede geçiyor. scikit-learn formülüne göre idf değerleri nedir? Hangisi bir belgeyi daha iyi ayırt eder?</summary>

$\ln(1001/11) + 1 \approx 5{,}51$ ve $\ln(1001/501) + 1 \approx 1{,}69$. 10 belgede geçen terim çok daha yüksek ağırlık alır ve geçtiği belgeleri diğerlerinden daha iyi ayırt eder.
</details>

<details><summary>2. Neden TF-IDF vektörleri L2 ile normalleştirilir?</summary>

Uzun belgelerde terim sayıları ve dolayısıyla vektör uzunluğu büyür. Normalleştirme her vektörün uzunluğunu 1 yapar; böylece benzerlik belgenin uzunluğuna değil, terimlerin göreli ağırlıklarına bağlı olur ve kosinüs benzerliği basit bir iç çarpıma dönüşür.
</details>

<details><summary>3. "Ürün hiç güzel değil" ve "Ürün çok güzel" cümleleri stop word'ler ("hiç", "değil", "çok") atıldıktan sonra bag of words ile nasıl görünür? Ne yapılmalı?</summary>

İkisi de yalnızca "ürün" ve "güzel" terimlerinden oluşur ve vektörleri aynıdır; olumsuzluk tamamen kaybolur. Olumsuzluk kelimeleri stop word listesinden çıkarılmalı, "güzel değil" gibi bigram'lar eklenmeli ya da bağlamsal bir model kullanılmalıdır.
</details>

<details><summary>4. "Araba" ve "otomobil" hiçbir belgede birlikte geçmiyor. TF-IDF ve word2vec bu iki kelimeyi nasıl görür?</summary>

TF-IDF'te iki ayrı sütundurlar ve birinde biri, diğerinde öbürü geçen iki belgenin benzerliği sıfırdır. Word2vec ise kelimeleri bağlamlarından öğrenir; ikisi de "lastiği patladı", "servise gitti" gibi aynı bağlamlarda geçtiği için vektörleri yakın olur. Dağılımsal hipotezin özü budur.
</details>

<details><summary>5. "Yüz" kelimesi için word2vec ile BERT'in verdiği vektörler arasındaki fark nedir?</summary>

Word2vec statiktir ve "yüz" için tek bir vektör verir; bu vektör surat, sayı ve yüzmek anlamlarının bir karışımıdır. BERT her cümlede kelimeye bağlamına göre ayrı bir vektör verir; "yüzünü yıkadı" ve "yüz lira" cümlelerindeki "yüz" farklı vektörler alır.
</details>

<details><summary>6. Bir destek talebi sınıflandırma projesine başlıyorsunuz ve 2.000 etiketli örneğiniz var. Hangi temsille başlarsınız?</summary>

Önce TF-IDF ile lojistik regresyon gibi basit bir taban çizgisi kurulur: hızlıdır, yorumlanabilir ve bu veri boyutunda çoğu zaman güçlüdür. Sonra cümle embedding'leriyle eğitilen bir model aynı test setinde karşılaştırılır; ancak anlamlı bir fark varsa ek maliyete değer.
</details>

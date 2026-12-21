## Bu konu neden var?

**Büyük dil modeli (Large Language Model, LLM)**, çok büyük metin derlemleri üzerinde bir metnin devamında hangi parçanın geleceğini tahmin etmek için eğitilmiş, milyarlarca parametreli bir [Transformer](#transformer) ağıdır. Soru cevaplama, özetleme, çeviri, kod yazma ya da sohbet gibi görünen her şey, aslında bu tek işlemin, yani "sıradaki parçanın olasılık dağılımını hesapla ve bu dağılımdan bir parça seç" adımının art arda yüzlerce kez tekrarlanmasıdır.

Bu sayfa bir LLM'i kara kutu olarak değil, adım adım işleyen bir olasılık makinesi olarak anlatır. Önce modelin neyi öğrendiğini (bir metnin olasılığını parçalara ayırmak), sonra metnin nasıl sayılara çevrildiğini (tokenization ve embedding), ardından olasılıkların nasıl hesaplandığını (attention ve softmax) ve en son, API'lerde ayarladığımız temperature, top-k, top-p, max tokens, stop ve penalty parametrelerinin bu olasılıklara tam olarak ne yaptığını türeteceğiz. Bu parametreleri anlamak pratik açıdan önemlidir: aynı model, aynı soruya bir ayarla tutarlı ve doğru, başka bir ayarla dağınık ve hatalı cevap verebilir. Maliyetin, gecikmenin ve bağlam sınırının da hep aynı birimle, yani token ile ölçüldüğünü göreceğiz.

```mermaid
flowchart LR
    A[Metin] --> B[Tokenization]
    B --> C[Embedding]
    C --> D[Attention + FFN katmanları]
    D --> E[Sonraki token için logitler]
    E --> F[Temperature, top-k, top-p]
    F --> G[Token seç]
    G -->|metne ekle| D
```

**Kısaca:** bir LLM, metni token adı verilen parçalara bölüp her adımda sıradaki tokenın olasılık dağılımını hesaplayan ve bu dağılımdan seçim yaparak metni parça parça üreten bir modeldir; API parametreleri yalnızca bu seçim adımını değiştirir.

## Dil modeli: bir metnin olasılığını parçalara ayırmak

**Dil modeli (language model)**, bir token dizisine olasılık atayan bir olasılık modelidir. Bir cümlenin olasılığını doğrudan tahmin etmek imkânsızdır, çünkü olası cümle sayısı sonsuzdur ve hemen hiçbir cümle eğitim verisinde ikinci kez görülmez. Olasılık teorisinin **zincir kuralı** bu sorunu çözer: bir dizinin ortak olasılığı, her parçanın kendisinden öncekiler verildiğinde koşullu olasılıklarının çarpımına eşittir.

$$P(x_1, x_2, \dots, x_n) = \prod_{t=1}^{n} P(x_t \mid x_1, \dots, x_{t-1})$$

**Terimler:**
- $x_t$: dizinin $t$'inci tokenı; bir kelime, kelime parçası ya da noktalama işareti olabilir.
- $x_1, \dots, x_{t-1}$: $t$'inci tokendan önce gelen bütün tokenlar; buna **bağlam (context)** denir.
- $P(x_t \mid x_{<t})$: bağlam verildiğinde sıradaki tokenın $x_t$ olma olasılığı. Bir LLM'in her adımda hesapladığı tek şey budur.
- $n$: dizideki token sayısı.

Bu eşitlik bir yaklaşım değil, olasılığın tanımından gelen kesin bir özdeşliktir. Yaklaşım, koşullu olasılığı hesaplayan fonksiyonda yapılır. Eski n-gram modelleri bağlamı son bir ya da iki kelimeyle sınırlayarak bu fonksiyonu sayım tablolarıyla tahmin ederdi. LLM ise bağlamın tamamını bir sinir ağına verir ve ağın son katmanı sözlükteki her token için bir puan üretir. Bu yaklaşıma **sonraki token tahmini (next-token prediction)** ya da **özbağlanımlı (autoregressive) modelleme** denir: model kendi ürettiği tokenı bağlama ekler ve bir sonraki adımda onu da girdi olarak kullanır.

### Eğitim: en çok olabilirlik ve çapraz entropi

Model, eğitim metinlerine yüksek olasılık verecek biçimde eğitilir. Parametreler $\theta$ ile gösterilirse en çok olabilirlik (maximum likelihood) ilkesi, eğitim metinlerinin log-olasılığını en büyük yapmayı ister. Zincir kuralı sayesinde log-olasılık bir toplama dönüşür ve işaretini değiştirip token sayısına bölünce bütün dil modellerinin kullandığı kayıp fonksiyonu elde edilir:

$$\mathcal{L}(\theta) = -\frac{1}{n}\sum_{t=1}^{n} \log P_\theta(x_t \mid x_{<t})$$

**Terimler:**
- $\mathcal{L}(\theta)$: token başına ortalama **çapraz entropi (cross-entropy)** kaybı; birimi doğal logaritmayla "nat", 2 tabanlı logaritmayla "bit"tir.
- $P_\theta(x_t \mid x_{<t})$: modelin, eğitim metninde gerçekten gelen tokena verdiği olasılık. Bu olasılık 1'e yaklaştıkça o adımın kaybı 0'a iner.
- $\theta$: ağın bütün ağırlıkları.

Bu kayıp, gerçek dil dağılımı $p$ ile model dağılımı $q_\theta$ arasındaki çapraz entropinin örneklemdeki tahminidir. $H(p, q) = H(p) + D_{KL}(p \,\|\, q)$ olduğundan ve $H(p)$ modele bağlı olmadığından, kaybı en küçüklemek modelin dağılımını gerçek dağılıma [KL ıraksaması](#bilgi-teorisi) anlamında yaklaştırmak demektir. Eğitim sırasında model her konumda gerçek önceki tokenları görür; buna **teacher forcing** denir ve bir metindeki $n$ konumun kaybı tek bir ileri geçişte paralel olarak hesaplanabilir. Bunu mümkün kılan, her tokenın yalnızca kendinden öncekilere bakmasını sağlayan **nedensel maske (causal mask)**'tir.

### Perplexity

Kaybın üstel fonksiyonuna **perplexity (şaşkınlık)** denir:

$$\text{PPL} = \exp\big(\mathcal{L}\big) = \Big(\prod_{t=1}^{n} P(x_t \mid x_{<t})\Big)^{-1/n}$$

**Terimler:**
- $\text{PPL}$: doğru tokenlara verilen olasılıkların geometrik ortalamasının tersi. Model her adımda doğru tokena $1/k$ olasılık verseydi perplexity tam olarak $k$ olurdu; bu yüzden "model her adımda ortalama kaç eşit seçenek arasında kararsız kalıyor?" sorusunun cevabı olarak okunur.

**Çözümlü örnek.** Üç tokenlık "Kahve / soğumadan / iç" dizisinde model sırayla doğru tokenlara 0,2, 0,5 ve 0,4 olasılık versin. Dizinin olasılığı $0{,}2 \times 0{,}5 \times 0{,}4 = 0{,}04$'tür. Token başına kayıp $-(\ln 0{,}2 + \ln 0{,}5 + \ln 0{,}4)/3 = (1{,}609 + 0{,}693 + 0{,}916)/3 = 1{,}073$ nat'tır. Perplexity $e^{1{,}073} = 2{,}92$ çıkar: model bu cümlede ortalama olarak yaklaşık üç eşit seçenek arasında kalmış gibi davranmıştır. Aynı kayıp bit cinsinden $1{,}55$'tir.

Perplexity iki model ancak aynı tokenizer'ı kullanıyorsa doğrudan karşılaştırılabilir. Metni daha çok parçaya bölen bir tokenizer, her adımda daha kolay bir tahmin işi yaratır ve token başına perplexity'yi yapay olarak düşürür. Farklı tokenizer'lı modelleri karşılaştırmak için bit-per-byte ya da kelime başına perplexity gibi tokenizer'dan bağımsız ölçüler kullanılır.

### Ön eğitimden sohbet asistanına

Yalnızca sonraki token tahminiyle eğitilen modele **temel model (base model)** denir. Temel model bir soruya cevap vermek yerine soruya benzeyen başka sorular üretebilir, çünkü internette bir sorunun ardından çoğu zaman başka sorular gelir. Sohbet asistanları iki ek aşamadan geçer. **Talimat ince ayarı (instruction tuning, SFT)**, insanların yazdığı talimat-cevap çiftleriyle aynı kayıp fonksiyonu üzerinden yapılan ek eğitimdir. **İnsan geri bildirimiyle pekiştirmeli öğrenme (RLHF)** ya da onun daha basit bir türevi olan **DPO**, aynı soruya verilen iki cevaptan insanların tercih ettiğine daha yüksek olasılık verdirecek biçimde modeli ayarlar. Bu aşamalar modelin bilgisini değil, davranışını, yani cevap verme biçimini, üslubunu ve neyi reddettiğini şekillendirir. Modelin bildiği olgular büyük ölçüde ön eğitimden gelir; bu yüzden yeni ya da kuruma özel bilgi gerektiğinde [RAG](#rag) kullanılır.

**Kısaca:** zincir kuralı bir metnin olasılığını sonraki token olasılıklarının çarpımına ayırır; LLM bu koşullu olasılıkları bir sinir ağıyla hesaplar ve gerçek tokenlara verdiği log-olasılığı en büyük yapacak biçimde, yani çapraz entropiyi en küçük yapacak biçimde eğitilir; perplexity bu kaybın üstelidir ve "her adımda kaç eşit seçenek" diye okunur.

## Tokenization: metni sayılara çevirmek

**Token**, bir dil modelinin metni işlerken kullandığı en küçük birimdir; tam bir kelime, bir kelime parçası, bir ek, tek bir harf ya da bir bayt olabilir. **Tokenization (parçalama)**, ham metni sabit bir sözlükteki tokenlara bölüp her tokenı bir tamsayı kimliğe (token id) çeviren işlemdir. Sözlük eğitimden önce kurulur ve model ömrü boyunca değişmez.

Kelime düzeyinde bir sözlük iki sorun yaratır: sözlükte olmayan her kelime (yeni bir isim, yazım hatası, Türkçedeki sayısız ek kombinasyonu) bilinmeyen token olur ve sözlük milyonlarca kelimeye şişer. Harf düzeyinde bir sözlükte ise hiç bilinmeyen kelime kalmaz, ama diziler çok uzar ve attention maliyeti uzunluğun karesiyle büyüdüğü için hesap pahalılaşır. **Alt kelime (subword) tokenization** bu ikisinin arasında durur: sık kelimeler tek token, seyrek kelimeler birkaç parça olur.

### BPE algoritması

**Byte Pair Encoding (BPE)**, en sık yan yana gelen iki sembolü tekrar tekrar birleştirerek alt kelime sözlüğü kuran açgözlü bir algoritmadır. Sennrich ve arkadaşları (2016) bunu bir sıkıştırma algoritmasından uyarlamıştır; GPT ailesi ve çoğu güncel model BPE'nin bir türünü kullanır.

1. Her kelimeyi harflerine böl; başlangıç sözlüğü tek harflerdir (bayt düzeyi BPE'de 256 bayt değeri).
2. Derlemdeki her kelimeyi sıklığıyla say ve bütün yan yana sembol çiftlerinin toplam sıklığını hesapla.
3. En sık çifti tek bir yeni sembolde birleştir, bu birleştirme kuralını listeye ekle.
4. İstenen sözlük büyüklüğüne ulaşana kadar 2. ve 3. adımları tekrarla.

Yeni bir metni parçalarken öğrenilen birleştirme kuralları öğrenildikleri sırayla uygulanır.

**Çözümlü örnek.** Derlem dört kelimeden oluşsun: "evler" 7 kez, "evde" 6 kez, "işler" 3 kez, "işle" 2 kez geçiyor.

- Başlangıçta çiftlerin sıklıkları şöyledir: e-v 13 (7 + 6), l-e 12 (7 + 3 + 2), e-r 10 (7 + 3), v-l 7, v-d 6, d-e 6, i-ş 5, ş-l 5. En sık çift e-v'dir, bu yüzden 1. birleştirme "ev"dir.
- "ev" oluştuktan sonra en sık çift 12 sıklıkla l-e olur ve 2. birleştirme "le"dir.
- Şimdi "evler" kelimesi ev + le + r, "işler" kelimesi i + ş + le + r biçimindedir. le-r çifti 7 + 3 = 10 kez geçer ve 3. birleştirme "ler" olur.
- Son olarak ev-ler çifti 7 kez geçer ve 4. birleştirme "evler"dir.

Dört birleştirmeden sonra "evler" tek token, "evde" üç token (ev, d, e), "işler" üç token (i, ş, ler) olarak kalır. Algoritma hiçbir dilbilgisi bilgisi kullanmadan, yalnızca sıklıkla, Türkçenin çoğul ekini ayrı bir parça olarak bulmuştur. Bu, BPE'nin hem gücünü hem sınırını gösterir: sık görülen yapı parçalarını yakalar, ama hangi parçaların öğrenileceğini tamamen eğitim derleminin içeriği belirler.

### Neden Türkçe daha çok token tutar?

İki neden üst üste biner. Birincisi Türkçenin **sondan eklemeli** yapısıdır: "yürüyeceğiz" gibi tek bir kelime İngilizcede "we will walk" diye üç kelimeyle söylenen bilgiyi taşır ve olası ek kombinasyonlarının sayısı çok büyük olduğu için bunların çoğu sözlüğe tek token olarak giremez. İkincisi tokenizer'ın eğitim derleminin çoğunlukla İngilizce olmasıdır: birleştirme kuralları sık İngilizce parçalara harcanır, Türkçe kelimeler daha küçük parçalara bölünür. Bayt düzeyi BPE'de bir üçüncü etki daha vardır: "ş", "ğ", "ü" gibi harfler UTF-8'de iki bayt tutar, bu yüzden 11 harflik "yürüyeceğiz" 14 bayttır ve sözlükte karşılığı olmayan bir Türkçe parça iki bayt tokenına bölünebilir.

Bunun pratik sonuçları doğrudandır. API'ler token başına ücret alır, bağlam sınırı token ile ölçülür ve üretim süresi üretilen token sayısıyla orantılıdır. Aynı içerikli bir Türkçe metin İngilizcesinden daha pahalıdır, bağlam penceresine daha az Türkçe metin sığar ve cevap daha geç tamamlanır. Petrov ve arkadaşları (2023) bu farkın bazı diller için birkaç katına çıktığını göstermiştir; Türkçe için oran kullanılan tokenizer'a göre değişir, bu yüzden bütçe planlarken kendi metinlerinizle ölçmek gerekir. Aşağıdaki Python bölümünde, İngilizce ağırlıklı küçük bir derlemle eğitilen BPE'nin aynı anlamdaki Türkçe cümleleri belirgin biçimde daha çok parçaya böldüğünü göreceğiz.

**Kısaca:** tokenization metni sabit bir sözlüğün parçalarına böler; BPE en sık yan yana gelen sembolleri birleştirerek bu sözlüğü kurar; Türkçe hem eklemeli yapısı hem de tokenizer'ların İngilizce ağırlıklı eğitimi yüzünden aynı içerik için daha çok token tutar, bu da maliyeti, gecikmeyi ve bağlama sığan metin miktarını doğrudan etkiler.

## Embedding: tokenlardan anlam vektörlerine

**Embedding (gömme)**, her tokenı sabit uzunlukta, gerçek sayılardan oluşan bir vektöre eşleyen ve bu vektörleri eğitim sırasında öğrenen bir temsil yöntemidir. Teknik olarak bir arama tablosudur: $V$ tokenlık bir sözlük ve $d$ boyutlu vektörler için $V \times d$ boyutlu bir $E$ matrisi vardır ve $i$ kimlikli token bu matrisin $i$'inci satırıyla temsil edilir. Model, sonraki tokenı doğru tahmin edebilmek için benzer bağlamlarda geçen tokenlara benzer vektörler vermeyi öğrenir. Bu, dilbilimdeki **dağılımsal hipotezin** ("bir kelimeyi çevresindeki kelimelerden tanırsın") sayısal karşılığıdır.

İki vektörün anlamca yakınlığı genellikle **kosinüs benzerliğiyle** ölçülür:

$$\cos(a, b) = \frac{a \cdot b}{\lVert a \rVert\, \lVert b \rVert}$$

**Terimler:**
- $a \cdot b$: iki vektörün iç çarpımı, yani karşılıklı bileşenlerin çarpımlarının toplamı.
- $\lVert a \rVert$: vektörün uzunluğu (normu).
- Sonuç $-1$ ile $1$ arasındadır; $1$ aynı yön, $0$ dik (ilgisiz) yön demektir. Kosinüs vektörlerin uzunluğunu değil yönünü karşılaştırır.

**Çözümlü örnek.** Üç boyutlu oyuncak vektörler alalım: kedi = (0,8; 0,6; 0,1), köpek = (0,7; 0,7; 0,2), fatura = (0,1; 0,2; 0,9). Kedi ile köpeğin iç çarpımı $0{,}56 + 0{,}42 + 0{,}02 = 1{,}00$, uzunlukları $1{,}005$ ve $1{,}010$'dur; kosinüs benzerliği $0{,}985$ çıkar. Kedi ile faturanın iç çarpımı $0{,}08 + 0{,}12 + 0{,}09 = 0{,}29$, faturanın uzunluğu $0{,}927$'dir; benzerlik yalnızca $0{,}311$'dir. Gerçek modellerde $d$ birkaç binlik bir sayıdır ve tek tek boyutların insan diliyle bir anlamı yoktur; anlam, vektörlerin birbirine göre konumundadır.

Girdi embedding'i bağlamdan bağımsızdır: "yüz" tokenı hem sayıyı hem suratı hem de yüzmeyi anlatırken aynı vektörle başlar. Bağlama göre anlamı ayırt etmek, üstteki attention katmanlarının işidir. Son katmanın çıktısı ise bağlama bağlıdır ve [RAG](#rag) sayfasında kullanılacak cümle embedding'leri bu tür bağlamsal temsillerden üretilir.

**Kısaca:** embedding her tokenı öğrenilmiş bir vektöre çevirir; benzer bağlamlarda geçen tokenların vektörleri birbirine yakın olur ve yakınlık kosinüs benzerliğiyle ölçülür.

## Attention: bağlamdan bilgi toplamak

**Self-attention (öz-dikkat)**, dizideki her tokenın temsilini diğer tokenların temsillerinin ağırlıklı ortalamasıyla güncelleyen ve ağırlıkları tokenlar arasındaki uygunluk puanlarından hesaplayan bir katmandır. Her token üç vektöre dönüştürülür: **Query** (ne arıyorum?), **Key** (bende ne var?) ve **Value** (aktaracağım bilgi). Ayrıntılı türetme ve elle çözülmüş örnek [Transformer](#transformer) sayfasındadır; burada LLM için önemli olan üç sonucu özetliyoruz.

$$\text{Attention}(Q, K, V) = \text{softmax}\!\left(\frac{QK^{\top}}{\sqrt{d_k}} + M\right)V$$

**Terimler:**
- $Q, K, V$: bütün tokenların query, key ve value vektörlerinden oluşan matrisler ($n \times d_k$).
- $QK^{\top}$: her token çiftinin uygunluk puanları; $n \times n$ boyutludur.
- $\sqrt{d_k}$: puanların büyüklüğünü boyuttan bağımsız tutan ölçek; bölünmezse softmax doyar ve gradyanlar kaybolur.
- $M$: nedensel maske; bir tokenın kendisinden sonraki tokenlara verdiği puanı $-\infty$ yaparak geleceği görmesini engeller.

Birinci sonuç maliyettir: $QK^{\top}$ matrisi $n \times n$ olduğu için standart attention'ın hesap ve bellek maliyeti bağlam uzunluğunun karesiyle artar. İkinci sonuç **KV önbelleğidir (KV cache)**: üretim sırasında önceki tokenların key ve value vektörleri değişmediği için her adımda yeniden hesaplanmaz, bellekte tutulur. Böylece her yeni token yalnızca kendi query'siyle önbelleğe bakar ve üretim adımı karesel değil doğrusal maliyetli olur. Bunun bedeli bellektir. Token başına önbellek büyüklüğü şudur:

$$\text{KV bellek} = 2 \times L \times d_{\text{model}} \times b \quad \text{(token başına)}$$

**Terimler:**
- $2$: hem key hem value saklandığı için.
- $L$: katman sayısı.
- $d_{\text{model}}$: modelin gizli boyutu (bütün attention başlıklarının toplam boyutu).
- $b$: bir sayının bayt cinsinden büyüklüğü; 16 bitlik (fp16) sayılarda 2.

**Çözümlü örnek.** 32 katmanlı, $d_{\text{model}} = 4096$ olan bir modelde fp16 ile token başına $2 \times 32 \times 4096 \times 2 = 524\,288$ bayt, yani tam 0,5 MiB önbellek gerekir. 8000 tokenlık bir sohbet tek başına 3,91 GiB önbellek tutar. Birçok güncel model bu yüzden **grouped-query attention (GQA)** kullanır: örneğin 32 query başlığı 8 ortak key-value başlığını paylaşırsa önbellek 4'te birine, yaklaşık 0,98 GiB'a iner. Uzun bağlamın neden pahalı olduğu ve sağlayıcıların neden uzun bağlam için ayrı fiyat uyguladığı bu hesaptan anlaşılır.

Üçüncü sonuç konumla ilgilidir. Attention tek başına sıra bilgisi taşımaz; konum bilgisi pozisyon kodlamasıyla (güncel modellerde çoğunlukla RoPE) eklenir. Model eğitimde görmediği uzunluklara iyi genelleşmeyebilir ve uzun bağlamda bilginin konumu önem kazanır; bunu aşağıda "lost in the middle" başlığında göreceğiz.

**Kısaca:** attention her tokenın bağlamdaki diğer tokenlardan ağırlıklı bilgi toplamasını sağlar; maliyeti bağlam uzunluğunun karesiyle artar, üretim sırasında KV önbelleği hesabı doğrusala indirir ama token başına sabit bir bellek tüketir.

## Logitlerden olasılığa: softmax ve temperature

Son Transformer katmanının çıktısı sözlükteki her token için bir gerçek sayı üretir. Bu sayılara **logit** denir; logit, bir tokenın sıradaki token olmaya ne kadar uygun olduğunu gösteren, henüz olasılığa çevrilmemiş ham puandır. Logitler **softmax** fonksiyonuyla olasılığa çevrilir ve **temperature (sıcaklık)** bu çevirmeden önce bütün logitlerin bölündüğü pozitif bir sayıdır:

$$p_i(T) = \frac{\exp(z_i / T)}{\sum_{j=1}^{V} \exp(z_j / T)}$$

**Terimler:**
- $z_i$: $i$'inci tokenın logiti.
- $T$: temperature; $T = 1$ modelin eğittiği dağılımı aynen verir.
- $V$: sözlükteki token sayısı (güncel modellerde 30 bin ile 250 bin arası).
- $p_i(T)$: $i$'inci tokenın seçilme olasılığı; bütün tokenlar üzerinden toplamı 1'dir.

Temperature'ın etkisini görmenin en temiz yolu iki tokenın olasılık oranına bakmaktır. Paydalar sadeleşir ve şu kalır:

$$\log \frac{p_i(T)}{p_j(T)} = \frac{z_i - z_j}{T}$$

Logit farkı sabit kalırken $T$ küçüldükçe log-oran büyür, yani güçlü aday zayıf adaya göre daha da güçlenir. $T \to 0$ limitinde en büyük logitli tokenın olasılığı 1'e gider ve seçim **açgözlü (greedy)** seçime dönüşür. $T \to \infty$ limitinde bütün oranlar 1'e gider ve dağılım bütün sözlük üzerinde düzgün dağılıma yaklaşır. Temperature sıralamayı hiçbir zaman değiştirmez; yalnızca farkları büyütür ya da küçültür.

Bu formülün nereden geldiği de açıklayıcıdır. İstatistiksel fizikte, ortalama enerjisi sabit tutulan sistemler arasında entropisi en büyük olan dağılım Boltzmann (Gibbs) dağılımıdır ve olasılıklar $\exp(-E_i / kT)$ ile orantılıdır. Logiti eksi enerji olarak düşünürsek softmax tam olarak bu dağılımdır; $T$ de beklenen logit kısıtının Lagrange çarpanının tersidir. Bu yüzden sıcaklığı artırmak, "beklenen puandan biraz vazgeçip daha çok belirsizliğe (entropiye) izin vermek" anlamına gelir. Aynı fikir [Simulated annealing](#simulated-annealing) sayfasında da karşımıza çıkmıştı.

**Çözümlü örnek.** "Hafta sonu sahilde uzun bir …" bağlamında beş aday tokenın logitleri yürüyüş 3,0, gezinti 2,2, koşu 1,5, sohbet 0,8 ve uyku −1,0 olsun.

| Token | Logit | $T = 1$ | $T = 0{,}5$ | $T = 2$ |
|---|---|---|---|---|
| yürüyüş | 3,0 | 0,555 | 0,791 | 0,383 |
| gezinti | 2,2 | 0,249 | 0,160 | 0,257 |
| koşu | 1,5 | 0,124 | 0,039 | 0,181 |
| sohbet | 0,8 | 0,062 | 0,010 | 0,127 |
| uyku | −1,0 | 0,010 | 0,000 | 0,052 |
| entropi (bit) | | 1,66 | 0,94 | 2,08 |

$T = 1$ için $e^{3{,}0}, e^{2{,}2}, \dots$ değerleri toplanıp her biri toplama bölünür. Yürüyüş ile gezinti arasındaki oran $T = 1$'de $e^{0{,}8} = 2{,}23$, $T = 0{,}5$'te $e^{1{,}6} = 4{,}95$'tir; formülün söylediği gibi sıcaklığı yarıya indirmek log-oranı ikiye katlamıştır. $T = 2$'de ise uyku gibi bağlama pek uymayan bir tokenın olasılığı %1'den %5,2'ye çıkar.

**Entropi**, $H = -\sum_i p_i \log_2 p_i$, dağılımın ne kadar yayıldığını bit cinsinden ölçer. $2^H$ değeri "etkin seçenek sayısı" olarak okunur ve perplexity ile aynı fikirdir: $T = 1$'deki 1,66 bitlik entropi yaklaşık 3,2 eşit seçeneğe karşılık gelir.

**Kısaca:** softmax logitleri olasılığa çevirir; temperature bütün logitleri böler, iki token arasındaki log-oranı $1/T$ ile ölçekler, sıralamayı değiştirmez; düşük sıcaklık dağılımı sivriltip tutarlılığı, yüksek sıcaklık dağılımı düzleştirip çeşitliliği artırır.

## Kuyruğu kesmek: top-k, top-p ve diğer yöntemler

Yüksek olasılıklı birkaç tokendan sonra gelen, tek tek çok küçük ama sayıca on binlerce olan olasılıklara **dağılımın kuyruğu** denir. Kuyruktaki her tokenın olasılığı çok küçük olsa da toplamı küçük değildir ve uzun bir metinde her adımda kuyruktan bir token çekme şansı birikir. Kuyruktan çekilen tek bir anlamsız token metnin geri kalanını bozabilir, çünkü model bir sonraki adımda bu tokenı bağlam olarak kullanır. Örnekleme yöntemleri bu yüzden kuyruğu keser ve kalan olasılıkları yeniden 1'e tamamlar.

- **Top-k örnekleme**, en olası $k$ tokenı tutup diğerlerinin olasılığını sıfırlayan ve kalanları yeniden normalleştiren yöntemdir (Fan ve arkadaşları, 2018). Sorunu, $k$'nin bağlamdan bağımsız sabit olmasıdır: tek doğru cevabı olan bir soruda $k = 40$ çok fazla, pek çok makul devamı olan bir masal cümlesinde $k = 3$ çok azdır.
- **Top-p (nucleus) örnekleme**, tokenları olasılığa göre büyükten küçüğe sıralayıp birikimli olasılığı en az $p$ olan en küçük kümeyi tutan yöntemdir (Holtzman ve arkadaşları, 2020). Tutulan aday sayısı dağılıma uyum sağlar: dağılım sivriyse bir iki token, düzse çok sayıda token kalır.
- **Min-p örnekleme**, en olası tokenın olasılığının belli bir oranından (örneğin %5'inden) küçük olasılıklı tokenları kesen daha yeni bir yöntemdir; eşik, modelin o adımdaki güvenine göre kendiliğinden ayarlanır.

Top-p kuralı biçimsel olarak şöyle yazılır:

$$V^{(p)} = \text{en küçük } S \subseteq V \;\text{ öyle ki }\; \sum_{i \in S} p_i \ge p, \qquad p'_i = \begin{cases} p_i \,/\, \sum_{j \in V^{(p)}} p_j & i \in V^{(p)} \\ 0 & \text{aksi halde} \end{cases}$$

**Terimler:**
- $V^{(p)}$: çekirdek (nucleus); olasılık sırasına göre alınan ve toplam olasılığı $p$'ye ilk ulaşan token kümesi.
- $p$: top-p parametresi; 1 kesme yapmaz, küçük değerler daha agresif keser.
- $p'_i$: kesmeden sonra yeniden normalleştirilmiş olasılık.

**Çözümlü örnek.** Sahil örneğinde $T = 1$ olasılıkları büyükten küçüğe birikimli olarak 0,555, 0,804, 0,928, 0,990, 1,000'dır.

- **Top-k = 2**: yürüyüş ve gezinti kalır. Toplamları 0,804'tür; yeniden normalleştirilmiş olasılıklar $0{,}555/0{,}804 = 0{,}69$ ve $0{,}31$ olur.
- **Top-p = 0,9**: birikimli olasılık 0,9'u ilk kez üçüncü tokenda (0,928) geçer, bu yüzden yürüyüş, gezinti ve koşu kalır. Yeni olasılıklar 0,598, 0,269 ve 0,133'tür. Bu dağılımdan 10 000 kez örnek çektiğimizde frekanslar 5997, 2704 ve 1299 çıkar, yani beklenen değerlere çok yakındır.
- **Top-p = 0,8**: birikimli olasılık ikinci tokenda 0,804 ile 0,8'i geçer ve sonuç bu örnekte top-k = 2 ile aynı olur. Başka bir bağlamda, örneğin olasılıkları birbirine yakın on aday varken, aynı top-p değeri sekiz dokuz aday bırakırdı.

İşlem sırası sonucu değiştirir. Hugging Face `generate` fonksiyonu önce temperature'ı uygular, sonra top-k ve top-p ile keser; bu sırada sıcaklık hangi tokenların çekirdeğe gireceğini de etkiler. Bazı sistemler kesmeyi ham olasılıklar üzerinde yapıp sıcaklığı sonra uygular. Çoğu sağlayıcının belgesi temperature ile top-p'den yalnızca birini değiştirmeyi önerir, çünkü ikisi aynı amaca farklı yollardan hizmet eder ve birlikte ayarlandıklarında etkilerini ayırt etmek zorlaşır.

### Açgözlü seçim ve beam search neden yetmez?

**Açgözlü kod çözme (greedy decoding)**, her adımda en olası tokenı seçen deterministik yöntemdir. **Beam search** ise her adımda en yüksek ortak olasılıklı $b$ diziyi birlikte izleyerek toplam olasılığı en büyük diziyi arar. Çeviri ve özetleme gibi tek doğru cevaba yakın görevlerde iyi çalışırlar. Açık uçlu metin üretiminde ise Holtzman ve arkadaşları en olası dizilerin insan metnine benzemediğini, sıkıcı ve kendini tekrar eden metinler olduğunu göstermiştir. Bunun bir nedeni, bir ifade bir kez tekrar edildiğinde modelin aynı ifadeye bir sonraki adımda daha yüksek olasılık vermesidir; açgözlü seçim bu kısır döngüye girer. İnsan metninde ise her token en olası token değildir; insanlar sıklıkla ikinci üçüncü sıradaki kelimeyi seçer. Örnekleme bu çeşitliliği taklit eder, kuyruğu kesmek de örneklemenin saçmalamasını engeller.

### Tekrar cezaları

**Frequency penalty** ve **presence penalty**, daha önce üretilmiş tokenların logitlerini düşürerek tekrarı azaltan parametrelerdir. OpenAI tarzı API'lerde her tokenın logiti şöyle güncellenir:

$$z'_i = z_i - \alpha_{\text{freq}} \cdot c_i - \alpha_{\text{pres}} \cdot \mathbb{1}[c_i > 0]$$

**Terimler:**
- $c_i$: $i$'inci tokenın şu ana kadar üretilen metinde kaç kez geçtiği.
- $\alpha_{\text{freq}}$: frequency penalty; her tekrar için ek ceza, yani tekrar arttıkça büyüyen ceza.
- $\alpha_{\text{pres}}$: presence penalty; token en az bir kez geçtiyse bir kerelik sabit ceza. Yeni konulara geçmeyi teşvik eder.
- $\mathbb{1}[\cdot]$: koşul doğruysa 1, değilse 0 olan gösterge fonksiyonu.

**Çözümlü örnek.** Bir ürün açıklamasında "harika" kelimesi zaten 2 kez geçmiş ve şimdiki logiti 2,5 olsun. Frequency penalty 0,5 ve presence penalty 0,3 ile yeni logit $2{,}5 - 0{,}5 \times 2 - 0{,}3 = 1{,}2$ olur. Hugging Face'teki `repetition_penalty` ise farklı çalışır: pozitif logitleri bir sayıya böler, negatifleri o sayıyla çarpar. İki yöntemin ölçekleri farklı olduğu için aynı sayısal değer aynı etkiyi vermez.

**Kısaca:** top-k sabit sayıda, top-p sabit olasılık kütlesi kadar aday bırakır ve top-p dağılımın sivriliğine uyum sağladığı için genellikle tercih edilir; açık uçlu üretimde örnekleme açgözlü seçimden daha doğal metin verir, tekrar cezaları ise önceden geçen tokenların logitlerini düşürür.

## Üretimi sınırlayan parametreler: max tokens, stop ve bağlam penceresi

**Bağlam penceresi (context window)**, modelin tek bir istekte işleyebildiği en fazla token sayısıdır ve girdi tokenlarıyla üretilecek çıktı tokenlarının toplamı için geçerlidir:

$$n_{\text{girdi}} + n_{\text{çıktı}} \le N_{\text{bağlam}}$$

**Terimler:**
- $n_{\text{girdi}}$: sistem talimatı, sohbet geçmişi, eklenen belgeler ve soru dahil bütün girdi tokenları.
- $n_{\text{çıktı}}$: modelin üreteceği token sayısı; üst sınırını **max tokens** parametresi belirler.
- $N_{\text{bağlam}}$: modelin bağlam penceresi.

**Max tokens**, bir yanıtta üretilebilecek en fazla çıktı token sayısıdır. Model bu sınıra ulaştığında cümlenin ortasında bile olsa durur ve API yanıtında durma nedeni olarak `length` (ya da `max_tokens`) döner. **Stop dizileri (stop sequences)**, üretildiği anda üretimi durduran ve yanıta dahil edilmeyen metin parçalarıdır; örneğin bir sınıflandırma görevinde satır sonu karakteri stop dizisi yapılarak modelin tek satırlık bir etiketten sonra açıklama yazmaya devam etmesi engellenir. Modelin kendi isteğiyle bitirdiği durumda durma nedeni `stop` (ya da `end_turn`) olur. Durma nedenini her yanıtta kontrol etmek, yarım kalmış JSON'ların ve kesik cevapların sessizce kullanılmasını önler.

**Çözümlü örnek.** Bağlam penceresi 8192 token olan bir modele 6500 tokenlık bir sözleşme ve 200 tokenlık bir talimat gönderiyoruz. Çıktı için en fazla $8192 - 6700 = 1492$ token kalır. Max tokens 2000 yapılırsa bazı API'ler isteği hata ile reddeder, bazıları sessizce kalan alanla sınırlar. Sözleşme Türkçe olduğu için, aynı içeriğin İngilizcesinden daha çok token tuttuğunu ve bu hesabın kendi tokenizer'ınızla yapılması gerektiğini unutmayın.

### Lost in the middle

Bağlam penceresinin büyük olması, içindeki bilginin her yerde eşit kullanıldığı anlamına gelmez. Liu ve arkadaşları (2023), cevabı içeren belgenin bağlamdaki konumunu değiştirerek modelleri test etmiş ve doğruluğun U biçimli bir eğri çizdiğini bulmuştur: ilgili bilgi bağlamın başında ya da sonundayken modeller iyi, ortasındayken belirgin biçimde daha kötü sonuç verir. Bu etkiye **lost in the middle (ortada kaybolma)** denir. Bilişsel psikolojideki ilklik ve sonluk etkisine benzer, ama nedeni eğitim verisindeki yapıdır: metinlerde önemli bilgi çoğunlukla başta (başlık, özet) ya da sona yakın (sonuç, soru) yer alır ve attention bu konumlara daha çok ağırlık vermeyi öğrenir.

**Kısaca:** girdi ve çıktı birlikte bağlam penceresine sığmalıdır; max tokens çıktıyı keser, stop dizileri belirli bir metinde durdurur ve durma nedeni her yanıtta kontrol edilmelidir; uzun bağlamda bilginin konumu önemlidir ve kritik bilgi başa ya da sona konmalıdır.

## API parametreleri: hangi görevde ne kullanılır?

| Görev | temperature | top-p | Diğer |
|---|---|---|---|
| Sınıflandırma, veri çıkarma, JSON | 0 ya da 0,0–0,2 | 1 | stop dizisi, yapılandırılmış çıktı, max tokens küçük |
| Olgusal soru-cevap, RAG | 0–0,3 | 1 ya da 0,9 | kaynaktan cevap ver talimatı |
| Kod üretimi | 0–0,4 | 0,95 | test ile doğrulama |
| Özet, e-posta taslağı | 0,3–0,7 | 0,9–1 | max tokens ile uzunluk sınırı |
| Yaratıcı yazı, beyin fırtınası | 0,8–1,2 | 0,9–0,95 | presence penalty ile konu çeşitliliği |
| Aynı sorudan çok cevap üretip oylama (self-consistency) | 0,7–1 | 1 | $n$ cevap, çoğunluk oyu |

Bu değerler başlangıç noktasıdır, kural değildir; doğru ayar kendi test setiniz üzerinde ölçülerek bulunur ([LLMOps](#llmops)). `temperature = 0` her zaman tamamen aynı çıktıyı garanti etmez. Paralel donanımda kayan nokta toplamalarının sırası değişebilir, bir isteğin hangi istekle aynı yığında (batch) işlendiği sonucu etkileyebilir ve iki tokenın logitleri neredeyse eşitse bu küçük farklar seçimi değiştirebilir. Bazı API'ler bu yüzden bir `seed` parametresi sunar, ama o da yalnızca "büyük ölçüde" tekrarlanabilirlik vaat eder. `logprobs` seçeneği ise seçilen ve en olası alternatif tokenların log-olasılıklarını döndürür; bir sınıflandırmada modelin güvenini ölçmek ya da düşük güvenli cevapları insana yönlendirmek için kullanılabilir.

**Kısaca:** tek doğru cevaplı görevlerde düşük sıcaklık, açık uçlu görevlerde orta sıcaklıkla top-p kullanılır; sıfır sıcaklık bile tam tekrarlanabilirlik garanti etmez ve ayarlar kendi test setiyle doğrulanmalıdır.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| İşlem sırası | Hugging Face önce temperature, sonra top-k ve top-p uygular; bazı çıkarım motorları kesmeyi ham olasılıkta yapar | Kullandığınız kütüphanenin belgesine bakın; temperature ve top-p'den yalnızca birini değiştirin |
| "Token ≈ 4 karakter" kuralı | OpenAI belgelerindeki bu kural İngilizce içindir; Türkçede kelime başına token sayısı belirgin biçimde yüksektir | Bütçeyi kendi metinlerinizi ilgili tokenizer ile sayarak hesaplayın |
| Tokenization algoritması | GPT ailesi bayt düzeyi BPE, BERT WordPiece, T5 ve birçok çok dilli model SentencePiece Unigram kullanır; BPE birleştirme, Unigram ise olasılıklı budama yapar | Sonuçları karşılaştırırken aynı tokenizer'ı kullanın; çok dilli işte çok dilli eğitilmiş tokenizer seçin |
| Perplexity tabanı | Bazı kaynaklar $e$, bazıları 2 tabanlı logaritma kullanır; ikisi aynı perplexity'yi verir ama kayıp nat ya da bit olur | Kaybı raporlarken birimini yazın; farklı tokenizer'lar arasında bit-per-byte kullanın |
| Tekrar cezası | OpenAI frequency/presence penalty logitten çıkarır, Hugging Face `repetition_penalty` logiti böler ya da çarpar | Parametre değerlerini sağlayıcılar arasında taşımayın; yeniden ayarlayın |
| `temperature = 0` | Bazı belgeler deterministik der; pratikte donanım ve yığın etkileri yüzünden küçük farklar olur | Tekrarlanabilirlik gerekiyorsa çıktıları kaydedin, `seed` kullanın ve değerlendirmeyi birkaç tekrarla yapın |
| Bağlam uzunluğu | Sağlayıcıların ilan ettiği pencere, modelin o uzunlukta iyi çalıştığı anlamına gelmez | Kendi görevinizde bilgiyi farklı konumlara koyarak test edin |

**Kısaca:** kaynaklar işlem sırası, token-karakter oranı, tokenizer türü, kayıp birimi ve ceza formülü konusunda farklı şeyler söyler; değerler sağlayıcılar arasında taşınmaz, kendi verinizle ölçülmelidir.

## Simülasyon: sonraki token nasıl seçilir?

Simülasyonda üç farklı bağlam var: birkaç makul devamı olan bir sahil cümlesi, tek doğru cevabı olan bir başkent sorusu ve pek çok makul devamı olan bir masal cümlesi. Her bağlamda 12 aday tokenın logitleri sabittir. Temperature, top-k ve top-p ile oynayarak gerçek seçilme olasılıklarının nasıl değiştiğini, bunların entropisini ve 20 bağımsız örnekte hangi kelimelerin çıktığını görebilirsin.

<!-- sim -->

Denemeye değer birkaç şey:

- Sahil bağlamında $T = 1$'de entropi 2,18 bit ve etkin seçenek sayısı 4,5'tir. $T = 0{,}5$'te entropi 1,02 bite iner ve en olası tokenın payı %49,8'den %78,4'e çıkar. $T = 2$'de entropi 3,05 bite çıkar ve ham olasılığı %2'nin altındaki tokenların toplam payı %2,65'ten %12,24'e yükselir.
- Aynı $T = 2$ ayarına top-p = 0,9 eklendiğinde 12 adaydan 8'i kalır ve kuyruktaki tokenların payı %4,49'a iner; çeşitlilik büyük ölçüde korunur, saçmalama payı azalır.
- Başkent sorusunda $T = 1$'de yanlış bir şehir seçilme olasılığı %5,25'tir. $T = 2$'de bu oran %22,66'ya çıkar. Top-p = 0,9 ve $T = 1$ ile çekirdekte yalnızca "Ankara" kalır, çünkü onun olasılığı (%91,3) tek başına 0,9'u geçer.
- Masal bağlamında aynı top-p = 0,9 ayarı 12 adaydan 8'ini tutar; top-k = 3 ise dokuz makul adaydan altısını keser. Top-p'nin dağılımın biçimine uyum sağladığını burada açıkça görürsün.
- Masal bağlamında $T = 0{,}1$ yapıldığında bile tilki ve kurt arasında seçim kalır (en olası tokenın payı %64), çünkü logit farkları yalnızca 0,1'dir ve olasılık oranı $e^{0{,}1/0{,}1} = e \approx 2{,}7$ olur.

**Kısaca:** aynı top-p değeri sivri dağılımda tek aday, düz dağılımda çok aday bırakır; yüksek sıcaklık olgusal sorularda yanlış cevap olasılığını belirgin biçimde artırır ve kuyruk kesme bu artışın bir kısmını geri alır.

## Python ile

Aşağıdaki kod internet bağlantısı ve API anahtarı gerektirmez. BPE'yi sıfırdan yazıp elle çözdüğümüz örneği doğrular, İngilizce ağırlıklı bir derlemle eğitilen BPE'nin Türkçe cümleleri kaç parçaya böldüğünü ölçer, temperature, top-k ve top-p'yi uygular, perplexity ve KV önbelleği hesaplarını tekrarlar.

```python
import re
from collections import Counter
import numpy as np

# 1) BPE: en sık yan yana gelen sembol çiftini tekrar tekrar birleştir
def bpe_egit(kelime_sayilari, birlesme_sayisi):
    sozluk = {tuple(k): n for k, n in kelime_sayilari.items()}
    birlesmeler = []
    for _ in range(birlesme_sayisi):
        ciftler = Counter()
        for semboller, n in sozluk.items():
            for a, b in zip(semboller, semboller[1:]):
                ciftler[(a, b)] += n
        if not ciftler:
            break
        (a, b), n = ciftler.most_common(1)[0]
        birlesmeler.append((a + b, n))
        yeni = {}
        for semboller, m in sozluk.items():
            s, i = [], 0
            while i < len(semboller):
                if i < len(semboller) - 1 and semboller[i] == a and semboller[i + 1] == b:
                    s.append(a + b); i += 2
                else:
                    s.append(semboller[i]); i += 1
            yeni[tuple(s)] = m
        sozluk = yeni
    return birlesmeler, sozluk

birlesmeler, sozluk = bpe_egit({"evler": 7, "evde": 6, "işler": 3, "işle": 2}, 4)
print("Birleşmeler:", birlesmeler)
print("Son bölünme:", {"".join(k): list(k) for k in sozluk})

# 2) İngilizce ağırlıklı veriyle eğitilen BPE Türkçeyi daha çok parçaya böler
ing = ("the weather is nice today and we will walk to the park after lunch "
       "she reads a book every evening before going to sleep "
       "the train to the city leaves at nine in the morning "
       "we bought fresh bread and cheese from the market near our house "
       "he could not find his keys so he was late for work again "
       "the children are playing in the garden with their friends ")
tr = ("bugün hava güzel ve öğle yemeğinden sonra parka yürüyeceğiz "
      "her akşam uyumadan önce bir kitap okur ")
kelimeler = Counter()
for w in ing.split(): kelimeler[w + "_"] += 9   # İngilizce 9 kat fazla
for w in tr.split():  kelimeler[w + "_"] += 1
birlesmeler, _ = bpe_egit(kelimeler, 150)
kurallar = [b for b, _ in birlesmeler]

def parcala(metin):
    toplam = 0
    for w in metin.split():
        s = list(w + "_")
        for kural in kurallar:            # birleşmeleri öğrenildiği sırayla uygula
            i, t = 0, []
            while i < len(s):
                if i < len(s) - 1 and s[i] + s[i + 1] == kural:
                    t.append(kural); i += 2
                else:
                    t.append(s[i]); i += 1
            s = t
        toplam += len(s)
    return toplam

ciftler = [("we will read the book in the evening", "akşam kitabı okuyacağız"),
           ("the children are walking to the market", "çocuklar markete yürüyorlar"),
           ("he bought bread after work", "işten sonra ekmek aldı")]
for e, t in ciftler:
    print(f"EN {parcala(e):2d} token / {len(e.split())} kelime   TR {parcala(t):2d} token / {len(t.split())} kelime")

# 3) Logit -> olasılık: sıcaklık, top-k, top-p
kelime = np.array(["yürüyüş", "gezinti", "koşu", "sohbet", "uyku"])
z = np.array([3.0, 2.2, 1.5, 0.8, -1.0])

def dagilim(z, T=1.0, k=0, p=1.0):
    q = np.exp((z - z.max()) / T); q /= q.sum()
    sira = np.argsort(-q)
    tut = np.ones(len(q), bool)
    if k: tut[sira[k:]] = False
    if p < 1:
        kum = np.cumsum(q[sira])
        tut[sira[np.searchsorted(kum, p) + 1:]] = False
    q = np.where(tut, q, 0); return q / q.sum()

def entropi(q): q = q[q > 0]; return -(q * np.log2(q)).sum()
for ayar in [dict(T=1), dict(T=0.5), dict(T=2), dict(k=2), dict(p=0.9)]:
    q = dagilim(z, **ayar)
    print(ayar, np.round(q, 3), "entropi", round(entropi(q), 2), "bit")

rng = np.random.default_rng(0)
ornek = rng.choice(kelime, size=10_000, p=dagilim(z, p=0.9))
print("10 000 örnekte frekans:", dict(Counter(map(str, ornek))))

# 4) Perplexity: modelin her adımda kaç seçenek arasında kaldığı
p_dogru = np.array([0.2, 0.5, 0.4])
ce = -np.log(p_dogru).mean()
print(f"ortalama kayıp {ce:.3f} nat, perplexity {np.exp(ce):.2f}")

# 5) KV önbelleği: 32 katman, d_model 4096, fp16, 8000 token
katman, d, bayt, n = 32, 4096, 2, 8000
token_basina = 2 * katman * d * bayt
print(f"token başına {token_basina/2**20:.2f} MiB, 8000 token {token_basina*n/2**30:.2f} GiB")
```

Çıktı:

```
Birleşmeler: [('ev', 13), ('le', 12), ('ler', 10), ('evler', 7)]
Son bölünme: {'evler': ['evler'], 'evde': ['ev', 'd', 'e'], 'işler': ['i', 'ş', 'ler'], 'işle': ['i', 'ş', 'le']}
EN  9 token / 8 kelime   TR 22 token / 3 kelime
EN  9 token / 7 kelime   TR 18 token / 3 kelime
EN  5 token / 5 kelime   TR 18 token / 4 kelime
{'T': 1} [0.555 0.249 0.124 0.062 0.01 ] entropi 1.66 bit
{'T': 0.5} [0.791 0.16  0.039 0.01  0.   ] entropi 0.94 bit
{'T': 2} [0.383 0.257 0.181 0.127 0.052] entropi 2.08 bit
{'k': 2} [0.69 0.31 0.   0.   0.  ] entropi 0.89 bit
{'p': 0.9} [0.598 0.269 0.133 0.    0.   ] entropi 1.34 bit
10 000 örnekte frekans: {'gezinti': 2704, 'yürüyüş': 5997, 'koşu': 1299}
ortalama kayıp 1.073 nat, perplexity 2.92
token başına 0.50 MiB, 8000 token 3.91 GiB
```

Çıktıyı okurken iki noktaya dikkat edelim. Birincisi, BPE elle bulduğumuz dört birleştirmeyi aynı sırayla ve aynı sıklıklarla üretmiştir. İkincisi, oyuncak derlemde İngilizce cümleler kelime başına yaklaşık bir token tutarken Türkçe cümleler kelime başına 4,5 ile 7 token tutmuştur. Bu oran gerçek tokenizer'larda çok daha küçüktür, çünkü onlar milyarlarca kelimelik ve Türkçe de içeren derlemlerle eğitilir; ama yön aynıdır: derlemde az temsil edilen ve eklemeli bir dil daha çok parçaya bölünür. Gerçek bir modelin tokenizer'ı ile ölçmek için `tiktoken` ya da Hugging Face `AutoTokenizer` kullanılabilir; bunlar ilk çalıştırmada sözlük dosyasını indirir.

**Kısaca:** kod BPE'nin birleştirme sırasını, Türkçe metnin daha çok token tutmasını, örnekleme ayarlarının olasılıklara etkisini ve perplexity ile KV önbelleği hesaplarını sayısal olarak doğrular.

## Sık görülen sorunlar ve nasıl çözülür?

- **Model aynı cümleyi ya da paragrafı tekrar ediyor.** Neden açgözlü seçim ya da çok düşük sıcaklıkla kendini güçlendiren tekrar döngüsüdür. Çözüm sıcaklığı biraz artırmak, top-p ile örnekleme yapmak ve frequency ya da presence penalty eklemektir; uzun metinlerde metni bölümler hâlinde üretmek de döngüyü kırar.
- **Cevap cümlenin ortasında kesiliyor ya da JSON yarım kalıyor.** Max tokens sınırına ulaşılmıştır. Durma nedenini (`length`) kontrol edin, max tokens değerini artırın ya da cevabı daha kısa isteyin; JSON için sağlayıcının yapılandırılmış çıktı (JSON şeması) özelliğini kullanın ve yanıtı bir şema doğrulayıcıdan geçirin.
- **Bağlam sınırı aşıldı hatası alınıyor.** Girdi ve istenen çıktı toplamı pencereyi geçmiştir. Tokenları gönderimden önce sayın, eski sohbet adımlarını özetleyin ya da çıkarın, uzun belgelerde yalnızca ilgili parçaları gönderin ([RAG](#rag)).
- **Olgusal sorularda tutarsız ya da uydurma cevaplar geliyor.** Yüksek sıcaklık doğru cevabın olasılığını sulandırır. Sıcaklığı 0–0,3 aralığına indirin; ama modelin bilmediği bir şeyi düşük sıcaklık da doğru yapamaz. Bilgi gerekiyorsa kaynak belge verin ve "belgede yoksa bilmiyorum de" talimatı ekleyin.
- **Aynı ayarlarla farklı sonuçlar alınıyor.** Örnekleme rastlantısaldır ve sıfır sıcaklık bile donanım etkileri yüzünden küçük farklar verebilir. Değerlendirmeyi birkaç tekrarla yapıp ortalama alın, `seed` destekleniyorsa kullanın, üretimde verilen cevabı kayda alın.
- **Uzun bağlamda önemli bilgi gözden kaçıyor.** Lost in the middle etkisidir. Kritik talimatları ve soruyu bağlamın sonuna, en ilgili belgeleri başa ya da sona koyun; gereksiz metni çıkarıp bağlamı kısaltın; belgeleri ilgililiğe göre sıralayın.
- **Türkçe metinlerde maliyet ve gecikme beklenenden yüksek.** Türkçe daha çok token tutar. Bütçeyi gerçek metinleri sayarak yapın, gereksiz talimat tekrarlarını kaldırın, sağlayıcının önbelleğe alma (prompt caching) özelliğinden yararlanın ve çok dilli tokenizer'ı verimli olan modelleri karşılaştırın.

**Kısaca:** tekrar döngüsüne örnekleme ve ceza, kesik çıktıya durma nedeni kontrolü ve şema, bağlam aşımına sayım ve özetleme, uydurmaya düşük sıcaklık ve kaynak belge, tutarsızlığa tekrar ve kayıt, ortada kaybolmaya bilgiyi başa ya da sona koymak çözümdür.

## Kendini sına

<details><summary>1. Bir model üç tokenlık bir cümlede doğru tokenlara 0,5, 0,25 ve 0,5 olasılık veriyor. Perplexity kaçtır ve nasıl yorumlanır?</summary>

Geometrik ortalama $(0{,}5 \times 0{,}25 \times 0{,}5)^{1/3} = 0{,}0625^{1/3} \approx 0{,}397$'dir ve perplexity bunun tersi, yaklaşık 2,52'dir. Model her adımda ortalama olarak iki buçuk eşit seçenek arasında kalmış gibi davranmıştır.
</details>

<details><summary>2. İki tokenın logitleri 4 ve 2'dir. $T = 1$ ve $T = 0{,}5$'te birincinin ikinciye göre kaç kat daha olası olduğunu bulun.</summary>

Oran $e^{(z_1 - z_2)/T}$'dir. $T = 1$'de $e^2 \approx 7{,}39$, $T = 0{,}5$'te $e^4 \approx 54{,}6$ kat. Sıcaklık yarıya inince log-oran iki katına çıkar.
</details>

<details><summary>3. Olasılıkları 0,50, 0,30, 0,15 ve 0,05 olan dört tokenda top-p = 0,7 ile hangi tokenlar kalır, yeni olasılıklar nedir?</summary>

Birikimli olasılık 0,50, 0,80, ... olduğu için 0,7 ikinci tokenda geçilir; ilk iki token kalır. Yeni olasılıklar $0{,}5/0{,}8 = 0{,}625$ ve $0{,}3/0{,}8 = 0{,}375$'tir.
</details>

<details><summary>4. Top-p neden çoğu durumda top-k'den daha iyi bir kesme yöntemi sayılır?</summary>

Top-k her adımda aynı sayıda aday bırakır; tek doğru cevaplı sivri bir dağılımda bu gereksiz yanlış adaylar, düz bir dağılımda ise makul adayların kesilmesi demektir. Top-p sabit olasılık kütlesi bıraktığı için sivri dağılımda az, düz dağılımda çok aday tutar ve modelin o adımdaki belirsizliğine uyum sağlar.
</details>

<details><summary>5. Bağlam penceresi 16 000 token olan bir modele 15 200 tokenlık girdi gönderip max tokens = 1500 istiyorsunuz. Ne olur, ne yapmalısınız?</summary>

Toplam 16 700 token pencereyi aşar; API ya hata döndürür ya da çıktıyı 800 tokenla sınırlar ve cevap yarım kalabilir. Girdiyi kısaltın (eski adımları özetleyin, yalnızca ilgili belge parçalarını gönderin) ya da çıktı sınırını gerçekten gereken uzunluğa göre ayarlayıp durma nedenini kontrol edin.
</details>

<details><summary>6. Aynı içerikli Türkçe bir metin neden İngilizcesinden daha pahalıdır? İki neden söyleyin.</summary>

Birincisi Türkçenin eklemeli yapısıdır: bir kelime çok sayıda ek taşır ve ek kombinasyonlarının çoğu sözlükte tek token değildir. İkincisi tokenizer'ların ağırlıklı olarak İngilizce metinle eğitilmesidir: birleştirme kuralları İngilizce parçalara harcanır ve Türkçe kelimeler daha küçük parçalara bölünür. Bayt düzeyi BPE'de ş, ğ, ü gibi harflerin iki bayt tutması da etkiyi artırabilir.
</details>

<details><summary>7. Frequency penalty 0,4 ve presence penalty 0,6 iken daha önce 3 kez geçmiş, logiti 1,8 olan bir tokenın yeni logiti nedir?</summary>

$1{,}8 - 0{,}4 \times 3 - 0{,}6 = 0{,}0$. Token hâlâ seçilebilir, ama diğer adaylara göre olasılığı belirgin biçimde azalmıştır.
</details>

## Bu konu neden var?

Bir dil modeli verilen metni koşul alarak bir sonraki token'ın olasılık dağılımını hesaplar; [Bir LLM nasıl çalışır](#llm) sayfasında bu dağılımın nasıl kurulduğunu ve temperature, top-p, max tokens gibi parametrelerle nasıl örneklendiğini gördük. **Prompt**, modelin cevabını koşullandırdığımız metnin tamamıdır: talimatlar, örnekler, bağlam belgeleri ve kullanıcının sorusu. Aynı model aynı soruya prompt'a göre çok farklı cevaplar verir, çünkü değişen şey modelin ağırlıkları değil, çıktı dağılımının koşullandığı metindir. **Prompt engineering**, istenen çıktıyı olası, istenmeyen çıktıyı olasılıksız kılacak koşul metnini sistematik biçimde tasarlama, ölçme ve iyileştirme işidir.

Bu tanımın iki sonucu vardır. Birincisi, prompt bir modeli yeni bir şey öğretmez; yalnızca modelin ön eğitim ve hizalama sırasında öğrendiği davranışlardan hangisinin ortaya çıkacağını seçer. İkincisi, prompt'lar bir modelin hiperparametreleri gibi davranır: küçük biçim değişiklikleri sonuçları büyük ölçüde değiştirebilir, bu yüzden sezgiyle değil, bir test setiyle ölçülerek seçilmelidir. Bu sayfa önce bir prompt'un modele nasıl ulaştığını, sonra zero-shot ve few-shot öğrenmenin kuramını, few-shot örneklerin getirdiği önyargıları ve düzeltmesini, chain-of-thought ve self-consistency'yi, yapılandırılmış çıktıyı, çok turlu sohbetin maliyetini ve prompt'ları sistematik geliştirmeyi anlatır.

**Kısaca:** prompt, modelin çıktı dağılımını koşullandıran metnin tamamıdır; prompt engineering ağırlıkları değiştirmeden bu koşulu tasarlayıp ölçerek istenen davranışı ortaya çıkarma işidir.

## Bir prompt modele nasıl ulaşır?

Sohbet API'leri mesajları rollerle alır. **System message**, sohbetin başında modelin genel davranışını, rolünü, kurallarını ve çıktı biçimini tanımlayan mesajdır. **User message** kullanıcının girdisi, **assistant message** modelin önceki cevaplarıdır. Model bu yapıyı ayrı ayrı görmez: API mesajları bir **chat template** ile tek bir token dizisine çevirir; her rolün başına ve sonuna özel token'lar konur ve model bu dizinin devamını üretir. System message'ın etkisi büyülü değildir; model hizalama eğitiminde o özel token'lar arasındaki talimatlara daha çok uymayı öğrenmiştir. Birçok sağlayıcı modellerini bir **talimat hiyerarşisi (instruction hierarchy)** ile eğitir: system message'daki kural, kullanıcı mesajındaki çelişen bir isteğe, kullanıcı mesajı da bir araç çıktısındaki ya da belgedeki metne üstün gelmelidir.

İyi bir prompt'un parçaları genellikle şunlardır: görevin açık tanımı, modelin bilmediği bağlam (hedef kitle, kısıtlar, terimler), çıktının biçimi, gerekiyorsa örnekler ve belirsiz durumlarda ne yapılacağı. Belgeler ya da kullanıcı verisi talimatlardan ayırıcılarla (örneğin XML etiketleri ya da üçlü tırnak) ayrılır; böylece model hangi metnin talimat, hangisinin veri olduğunu ayırt edebilir. Bu ayrım prompt injection'a karşı tam bir koruma değildir; korumalar [Function calling, ajanlar ve MCP](#ajanlar) sayfasında anlatılır.

**Role prompting** ("Sen deneyimli bir veri mühendisisin") yaygın bir tekniktir, ama etkisi tartışmalıdır: bazı çalışmalar üslup ve ayrıntı düzeyinde fayda bulurken, olgusal doğrulukta tutarlı bir kazanç bulamamıştır. Rol vermek yerine görevin hangi bilgiyi ve hangi ayrıntı düzeyini istediğini açıkça yazmak daha güvenilirdir.

**Kısaca:** mesajlar rolleriyle birlikte chat template üzerinden tek bir token dizisine çevrilir; system message modelin uymayı öğrendiği bir koşuldur. İyi bir prompt görevi, bağlamı, biçimi ve belirsiz durumları açıkça tanımlar ve veriyi talimatlardan ayırır.

## Zero-shot, few-shot ve in-context learning

**Zero-shot prompting**, modele görevi yalnızca talimatla tarif edip hiç örnek vermemektir. **Few-shot prompting**, talimatın yanına birkaç girdi-çıktı örneği (demonstration) eklemektir. Brown ve arkadaşları (2020) GPT-3'te modelin ağırlıkları hiç güncellenmeden, yalnızca prompt'taki örneklerle yeni görevleri yapabildiğini gösterdi ve buna **in-context learning (bağlam içi öğrenme)** adını verdi.

Ağırlıklar değişmediğine göre model ne "öğreniyor"? Xie ve arkadaşlarının (2022) Bayesçi yorumuna göre ön eğitim verisi birçok gizli "görev" ya da "kavram" $\theta$'dan üretilmiştir ve model bu görevlerin karışımını modellemeyi öğrenir. Prompt'taki örnekler $D$, hangi görevin söz konusu olduğuna dair kanıttır:

$$
p(y \mid x, D) = \sum_{\theta} p(y \mid x, \theta)\, p(\theta \mid D), \qquad p(\theta \mid D) \propto p(\theta) \prod_{i=1}^{k} p(x_i, y_i \mid \theta)
$$

Terimler:
- $x$, $y$: yeni girdi ve modelin üreteceği çıktı.
- $D = \{(x_1, y_1), \dots, (x_k, y_k)\}$: prompt'taki $k$ örnek.
- $\theta$: gizli görev, örneğin "duygu sınıflandırma" ya da "konu sınıflandırma".
- $p(\theta)$: modelin ön eğitimden gelen, görevler hakkındaki önsel inancı.
- $p(x_i, y_i \mid \theta)$: bir örneğin o görev altında görülme olasılığı.
- $p(\theta \mid D)$: örneklerden sonra görev hakkındaki sonsal inanç.

Bu yoruma göre örnekler modele görevi öğretmez, görevi tanımlar: örnek sayısı arttıkça sonsal inanç doğru göreve yoğunlaşır ve model o görevin çıktı biçimini ve etiket uzayını kullanır.

**Çözümlü örnek.** Bir e-ticaret yorumunu sınıflandıran bir prompt düşünelim. Model için iki makul görev var: $\theta_1$ duygu sınıflandırma (olumlu/olumsuz), $\theta_2$ konu sınıflandırma (kargo/ürün). Önsel inanç eşittir. "Kulaklık iki günde bozuldu → olumsuz" gibi her örnek $\theta_1$ altında 0,60, $\theta_2$ altında 0,15 olasılıklıdır; yani her örnek olabilirlik oranını 4 kat $\theta_1$ lehine değiştirir. Görev doğru anlaşılırsa model doğru biçimde etiketi 0,9, yanlış anlaşılırsa 0,1 olasılıkla üretir.

| Örnek sayısı, $k$ | Sonsal oran, $4^k$ | $p(\theta_1 \mid D) = 4^k/(4^k + 1)$ | Doğru etiket olasılığı, $0{,}9\,p + 0{,}1\,(1-p)$ |
|---|---|---|---|
| 0 | 1 | 0,5000 | 0,5000 |
| 1 | 4 | 0,8000 | 0,7400 |
| 2 | 16 | 0,9412 | 0,8529 |
| 3 | 64 | 0,9846 | 0,8877 |
| 4 | 256 | 0,9961 | 0,8969 |

İlk iki örnek büyük kazanç getirir, dördüncü örnek neredeyse hiçbir şey eklemez; doğruluk görevin kendisindeki 0,9 sınırına yaklaşır. Pratikteki gözlem de buna benzer: birkaç örnek çok yardım eder, sonrası azalan getiridir. Örnekler görevi tanımlıyorsa, bir talimat görevi zaten açıkça tanımlıyorsa örneklerin katkısı da küçük olur; güçlü talimat modelleriyle zero-shot'ın çoğu görevde yeterli olmasının bir açıklaması budur.

**Kısaca:** few-shot örnekler modelin ağırlıklarını değiştirmez; Bayesçi yorumla, modelin hangi görevi yapacağına dair inancını günceller. Birkaç örnek görevi netleştirir, sonrası azalan getiridir.

### Few-shot örneklerin önyargıları ve contextual calibration

Zhao ve arkadaşları (2021) few-shot prompt'ların üç sistematik önyargı yarattığını gösterdi. **Majority label bias**: örneklerde sık geçen etiket daha sık tahmin edilir. **Recency bias**: son örneğin etiketi daha sık tahmin edilir. **Common token bias**: ön eğitimde sık geçen etiket kelimeleri tercih edilir. Lu ve arkadaşları (2022) da yalnızca aynı örneklerin sırasını değiştirmenin doğruluğu rastgele tahmin düzeyinden en iyi sonuca kadar oynatabildiğini buldu.

**Contextual calibration**, bu önyargıyı ölçüp düzeltme yöntemidir. Prompt'a gerçek bir girdi yerine içeriksiz bir girdi ("N/A" ya da boş metin) konur. İdeal bir modelin bu girdiye bütün etiketlere eşit olasılık vermesi gerekir; verdiği olasılıklar $p_{\text{cf}}$ doğrudan önyargıyı gösterir. Her gerçek girdinin olasılıkları bu önyargıya bölünüp yeniden normalleştirilir:

$$
q_j = \frac{p_j / p_{\text{cf},j}}{\sum_{l} p_l / p_{\text{cf},l}}
$$

Terimler:
- $p_j$: modelin gerçek girdi için $j$ etiketine verdiği olasılık.
- $p_{\text{cf},j}$: modelin içeriksiz girdi için $j$ etiketine verdiği olasılık (cf, content-free).
- $q_j$: düzeltilmiş olasılık; paydadaki toplam, olasılıkların toplamını 1 yapar.

**Çözümlü örnek.** Prompt'taki dört örnekten üçü olumlu olsun. İçeriksiz girdiye model olumlu için 0,70, olumsuz için 0,30 veriyor. Bir yorum için ham olasılıklar 0,62 ve 0,38'dir; ham tahmin olumludur.

| Adım | Olumlu | Olumsuz |
|---|---|---|
| Ham olasılık, $p$ | 0,62 | 0,38 |
| Önyargı, $p_{\text{cf}}$ | 0,70 | 0,30 |
| Oran, $p/p_{\text{cf}}$ | 0,886 | 1,267 |
| Normalleştirilmiş, $q$ | 0,412 | 0,588 |

Düzeltilmiş tahmin olumsuzdur: model bu yorumda olumluya, içeriksiz girdiye verdiğinden daha az olasılık vermiştir. Kodla 2.000 yorumluk bir benzetimde, olumlu yönde 0,7/0,3 önyargılı bir modelin ham doğruluğu 0,8005 iken kalibrasyonla 0,8835'e çıktı ve olumlu tahmin oranı %66,5'ten %49,3'e indi (gerçek oran yaklaşık %50).

**Kısaca:** few-shot örneklerin etiket dağılımı ve sırası tahminleri sistematik olarak kaydırır; içeriksiz bir girdiyle önyargıyı ölçüp olasılıkları ona bölmek bu kaymayı düzeltir. Örnekleri dengeli ve karışık sırada seçmek önyargıyı baştan azaltır.

## Chain-of-thought ve self-consistency

**Chain-of-thought (CoT) prompting**, modelden cevabı vermeden önce ara adımlarını yazmasını istemektir. Wei ve arkadaşları (2022) çözümlü örneklerle, Kojima ve arkadaşları (2022) yalnızca "Adım adım düşünelim" cümlesiyle aritmetik ve mantık görevlerinde büyük kazançlar buldu.

Neden işe yaradığını hesap kapasitesiyle açıklamak mümkündür. Bir transformer her token için sabit sayıda katmandan geçer, yani bir token üretmek için harcanan hesap sınırlıdır. Çok adımlı bir problemin cevabını tek token'da vermek, bütün ara hesapları bu sabit bütçeye sığdırmayı gerektirir. Ara adımları yazdırmak her adım için ayrı token'lar ve dolayısıyla ek hesap sağlar; yazılan ara sonuçlar da sonraki adımlarda attention ile okunabilen bir karalama kâğıdı (scratchpad) gibi çalışır. Bedeli daha fazla çıktı token'ı, yani daha yüksek maliyet ve gecikmedir. Son nesil "reasoning" modelleri bu ara adımları eğitimle kazanılmış bir iç düşünme aşamasında kendiliğinden üretir; bu modellerde açık CoT talimatının katkısı küçüktür ve bazen zararlıdır.

**Self-consistency** (Wang ve ark., 2023), aynı soruya temperature sıfırdan büyükken $m$ farklı akıl yürütme yolu örnekleyip en sık çıkan son cevabı seçmektir. Fikir, doğru cevaba giden birçok yol olduğu, yanlış yolların ise farklı yanlış cevaplara dağıldığıdır. İki olası cevap varsa ve her yol birbirinden bağımsız olarak $p$ olasılıkla doğruysa, $m$ (tek sayı) yolun çoğunluğunun doğru olma olasılığı binom dağılımından gelir:

$$
P(\text{çoğunluk doğru}) = \sum_{j = \lceil m/2 \rceil}^{m} \binom{m}{j} p^{j} (1-p)^{m-j}
$$

Terimler:
- $m$: örneklenen akıl yürütme yolu sayısı.
- $p$: tek bir yolun doğru cevaba ulaşma olasılığı.
- $j$: doğru cevaba ulaşan yol sayısı; çoğunluk için $j > m/2$ olmalıdır.
- $\binom{m}{j}$: $m$ yoldan $j$ tanesinin doğru olduğu kombinasyon sayısı.

| $m$ | $p = 0{,}6$ | $p = 0{,}4$ |
|---|---|---|
| 1 | 0,6000 | 0,4000 |
| 5 | 0,6826 | 0,3174 |
| 11 | 0,7535 | 0,2465 |
| 21 | 0,8256 | 0,1744 |

Tablo, Condorcet'nin jüri teoremini gösterir: $p > 0{,}5$ ise oylama doğruluğu artırır, $p < 0{,}5$ ise azaltır. Ama gerçek görevlerde yanlış cevaplar tek bir yanlışta toplanmaz. Tek bir yolun doğruluğu 0,4 olsa bile, yanlış cevaplar beş farklı değere eşit dağılıyorsa her yanlış cevabın olasılığı 0,12'dir ve doğru cevap en sık görülen cevap olmaya devam eder. Kodla yapılan benzetimde bu durumda doğruluk $m = 5$'te 0,5756'ya, $m = 11$'de 0,7568'e çıktı. Self-consistency'nin $p < 0{,}5$ olan zor sorularda bile işe yaramasının nedeni budur.

Bağımsızlık varsayımı ise iyimserdir: aynı model aynı soruda çoğu zaman aynı hatayı yapar. Yolların bir $\rho$ olasılıkla tamamen aynı cevabı paylaştığı bir model kuralım. $m$ sonsuza giderken bağımsız kısımda çoğunluk her zaman doğru olur, ortak kısımda ise doğruluk tek yolunkine eşit kalır; doğruluğun üst sınırı $\rho\, p + (1-\rho)$ olur. $p = 0{,}6$ ve beş yanlış cevapla benzetimde $m = 11$ için doğruluk $\rho = 0$'da 0,9739, $\rho = 0{,}5$'te ise 0,7856'da kaldı (sınır $0{,}5 \cdot 0{,}6 + 0{,}5 = 0{,}8$). Maliyet ise her durumda $m$ katıdır.

**Kısaca:** chain-of-thought modelin ara adımları için ek hesap ve bir karalama alanı sağlar. Self-consistency birçok yolu oylatır; yanlış cevaplar dağınıksa zor sorularda bile doğruluğu artırır, ama yollar arasındaki benzerlik kazancı $\rho p + (1-\rho)$ ile sınırlar ve maliyet $m$ katına çıkar.

## Yapılandırılmış çıktı: JSON ve doğrulama

Bir LLM'in çıktısını bir program kullanacaksa serbest metin yerine **yapılandırılmış çıktı (structured output)**, yani belirli bir şemaya uyan JSON istenir. Bunun üç düzeyi vardır. En zayıfı prompt'ta "yalnızca JSON döndür" yazmaktır; model çoğu zaman uyar ama bazen açıklama ekler, bir alanı unutur ya da metni yarıda keser. Ortası sağlayıcının JSON modudur; çıktının geçerli JSON olması garanti edilir ama şemaya uyması garanti edilmez. En güçlüsü şemaya bağlı üretimdir (strict structured outputs, constrained decoding): model her adımda yalnızca şemayı bozmayacak token'ları seçebilir. Bu mekanizma [Function calling, ajanlar ve MCP](#ajanlar) sayfasında anlatılır.

Hangi düzey kullanılırsa kullanılsın çıktı programda doğrulanmalıdır: JSON ayrıştırılır, alanların varlığı, türleri ve değer aralıkları kontrol edilir (Python'da Pydantic ya da jsonschema ile). Doğrulama başarısız olursa hata mesajıyla birlikte yeniden istenir. Her denemenin bağımsız olarak $s$ olasılıkla geçerli olduğunu varsayarsak $r$ deneme hakkıyla başarı olasılığı $1 - (1-s)^r$'dir.

| Deneme hakkı, $r$ | Teorik başarı, $1 - 0{,}1^r$ | Kodla ölçülen (10.000 istek) |
|---|---|---|
| 1 | 0,900 | 0,8958 |
| 2 | 0,990 | 0,9884 |
| 3 | 0,999 | 0,9981 |

Bağımsızlık varsayımı burada da iyimser olabilir: bir girdi modeli sürekli aynı hataya itiyorsa yeniden denemek işe yaramaz. Bu yüzden yeniden denemede hatanın kendisini prompt'a eklemek ("`puan` alanı 1 ile 5 arasında bir tamsayı olmalı") ve sınırlı sayıda denemeden sonra isteği bir insana ya da yedek bir akışa yönlendirmek gerekir. Şema da modele yardım edecek biçimde tasarlanmalıdır: alan adları açıklayıcı olmalı, kategoriler bir liste (enum) olarak verilmeli ve modelin akıl yürütmesine ihtiyaç varsa bir `gerekce` alanı cevap alanından önce konmalıdır, çünkü model token'ları soldan sağa üretir.

**Kısaca:** yapılandırılmış çıktı için en güvenilir yol şemaya bağlı üretimdir; her durumda çıktı programda doğrulanır, hata mesajıyla sınırlı sayıda yeniden denenir ve şema modelin işini kolaylaştıracak biçimde tasarlanır.

## Çok turlu sohbetler ve bağlam yönetimi

Sohbet API'leri **durumsuzdur (stateless)**: sunucu önceki turları hatırlamaz, her istekte system message ve bütün sohbet geçmişi yeniden gönderilir. System message $S$ token, her tur (kullanıcı mesajı ve model cevabı birlikte) ortalama $u$ token olsun. $t$. turda gönderilen girdi $S + t\,u$ token'dır ve $T$ turluk bir sohbette toplam:

$$
\sum_{t=1}^{T} (S + t\,u) = T\,S + u\,\frac{T(T+1)}{2}
$$

Terimler:
- $S$: system message'ın token sayısı.
- $u$: bir turun (soru ve cevap) ortalama token sayısı.
- $T$: tur sayısı.
- $T(T+1)/2$: $1 + 2 + \dots + T$ toplamı; maliyetin tur sayısıyla karesel büyümesinin kaynağı.

**Çözümlü örnek.** Bir destek asistanında $S = 500$, $u = 300$ ve sohbet 20 tur sürüyor.

| Strateji | Hesap | Toplam girdi token'ı |
|---|---|---|
| Bütün geçmiş her turda | $20 \cdot 500 + 300 \cdot 210$ | 73.000 |
| Yalnızca son 4 tur (kayan pencere) | $4 \cdot 500 + 300 \cdot 10 + 16 \cdot (500 + 4 \cdot 300)$ | 32.200 |
| Geçmişsiz (her tur bağımsız) | $20 \cdot (500 + 300)$ | 16.000 |

Bütün geçmişi göndermek, geçmişsiz duruma göre 4,56 kat daha pahalıdır ve fark tur sayısıyla büyür. Uzun sohbetlerde üç teknik kullanılır. **Kayan pencere (sliding window)** yalnızca son birkaç turu tutar ama eski bilgiyi tamamen kaybeder. **Özetleme** eski turları kısa bir özetle değiştirir; bilgi kısmen korunur ama özetleme de bir model çağrısıdır ve ayrıntı kaybedebilir. **Prompt caching** ise değişmeyen başlangıç kısmının (system message, sabit belgeler, eski turlar) sağlayıcı tarafında önbelleğe alınmasıdır; önbellekten okunan token'lar çok daha ucuzdur ve ilk token'a kadar geçen süre kısalır. Önbelleğin işe yaraması için sabit kısım prompt'un başında, değişen kısım sonunda olmalıdır; maliyet hesabı [LLMOps](#llmops) sayfasındadır. Uzun bağlamda modelin ortadaki bilgiyi gözden kaçırması (lost in the middle) da önemli talimatların ve soruların bağlamın sonuna yakın yazılmasının bir nedenidir.

**Kısaca:** sohbet API'leri durumsuz olduğu için geçmiş her turda yeniden gönderilir ve maliyet tur sayısıyla karesel büyür; kayan pencere, özetleme ve prompt caching bu maliyeti düşürür.

## Prompt'ları sistematik geliştirmek

Prompt'lar küçük değişikliklere şaşırtıcı derecede duyarlıdır. Sclar ve arkadaşları (2024), anlamı değiştirmeyen biçim farklarının (ayırıcı karakterler, boşluklar, büyük-küçük harf) bazı modellerde doğrulukta onlarca puanlık fark yaratabildiğini gösterdi. Bu duyarlılık, bir prompt'un birkaç örneğe bakılarak "iyi" ilan edilmesini güvenilmez kılar. Prompt geliştirmek bir model geliştirme döngüsü gibi ele alınmalıdır:

1. Gerçek kullanımı temsil eden, zor ve sınır durumları da içeren bir test seti hazırlayın.
2. Başarıyı ölçülebilir bir metrikle tanımlayın: doğruluk, şemaya uygunluk, uzunluk, insan ya da LLM-as-a-judge puanı.
3. Prompt değişikliklerini bu sette karşılaştırın; iki sürüm aynı sorularda karşılaştırıldığı için eşleştirilmiş bir test (McNemar) kullanın. Örneklem büyüklüğü ve testler [LLMOps](#llmops) sayfasında anlatılır.
4. Prompt'u test setine aşırı uydurmaktan (overfitting) kaçınmak için ayrı bir doğrulama setinde son kontrolü yapın.
5. Prompt'ları kod gibi sürümleyin; her model değişikliğinde testleri yeniden çalıştırın, çünkü bir modelde iyi çalışan prompt başka bir modelde aynı sonucu vermeyebilir.

Bu döngü otomatikleştirilebilir: DSPy gibi araçlar talimatları ve few-shot örnekleri bir metriği en üst düzeye çıkaracak biçimde arar. Bu, prompt'u elle değil, bir eğitim verisi ve metrikle optimize etmek demektir ve aşırı uydurma riski aynen geçerlidir.

**Kısaca:** prompt'lar küçük biçim değişikliklerine duyarlı hiperparametrelerdir; bir test seti, açık bir metrik, eşleştirilmiş karşılaştırma, ayrı bir doğrulama seti ve sürümleme ile geliştirilmelidir.

## Bir API, birçok sağlayıcı

Farklı sağlayıcıların sohbet API'leri benzer ama aynı değildir. OpenAI biçiminde system message, mesaj listesinin içinde `role: "system"` olarak durur; Anthropic'in Messages API'sinde ise ayrı bir `system` parametresidir. Parametre aralıkları da farklıdır: örneğin temperature OpenAI'da 0 ile 2, Anthropic'te 0 ile 1 arasındadır. Her modelin tokenizer'ı farklı olduğu için aynı metnin token sayısı ve dolayısıyla fiyatı modelden modele değişir; desteklenen özellikler (JSON şeması, araç çağırma biçimi, önbellekleme) de farklılaşır.

**LiteLLM** gibi kütüphaneler bu farkları tek bir arayüzün arkasına saklar: kod OpenAI biçiminde yazılır ve kütüphane isteği seçilen sağlayıcının biçimine çevirir; yanıtı da ortak biçime geri dönüştürür. Bu, modelleri karşılaştırmayı ve bir sağlayıcı çöktüğünde yedeğine geçmeyi kolaylaştırır. Ama ortak arayüz anlamsal farkları ortadan kaldırmaz: aynı prompt farklı modellerde farklı davranır ve aynı temperature değeri farklı modellerde aynı çeşitliliği üretmez. Bu yüzden model değiştirmek her zaman test setini yeniden çalıştırmayı gerektirir.

**Kısaca:** sağlayıcılar system message'ın yerinde, parametre aralıklarında, tokenizer'da ve özelliklerde ayrışır; LiteLLM gibi bir katman biçim farklarını giderir ama davranış farkları için her modelde yeniden test gerekir.

## Hangi teknik ne zaman? Fayda, zarar ve kullanım alanları

Aşağıdaki tablo bu sayfadaki teknikleri ne işe yaradıkları, bedelleri ve en çok nerede kullanıldıklarıyla özetler. Tablodaki "zarar" sütunu bir tekniğin yanlış yerde kullanıldığında ne kaybettirdiğini gösterir.

| Teknik | Ne sağlar? | Bedeli ya da riski | Nerede kullanılır? |
|---|---|---|---|
| Açık talimat (zero-shot) | En ucuz başlangıç; talimat eğitimli modellerde çoğu görev için yeterli. | Biçim ve etiket uzayı belirsiz kalabilir. | Özetleme, çeviri, yeniden yazma, basit sınıflandırma. |
| Few-shot örnekler | Biçimi ve etiket uzayını netleştirir; alışılmadık görevleri tanımlar. | Her istekte ek token; etiket dağılımı ve sıra önyargısı. | Özel bir çıktı biçimi, şirkete özgü kategoriler, üslup taklidi. |
| Contextual calibration | Few-shot önyargısını tek bir ek çağrıyla düzeltir. | Token olasılıklarına (logprobs) erişim gerekir. | Olasılık döndüren API'lerle sınıflandırma. |
| Chain-of-thought | Çok adımlı hesap ve mantıkta doğruluğu artırır; hatayı izlemeyi kolaylaştırır. | Daha çok çıktı token'ı ve gecikme; basit görevlerde kazanç yok. | Matematik, mantık, çok adımlı karar; reasoning olmayan modeller. |
| Self-consistency | Kesin cevabı olan sorularda doğruluğu artırır; cevaplar arasındaki uyuşma bir güven ölçüsü verir. | Maliyet $m$ katı; serbest metin cevaplarda oylama tanımsız. | Sayısal cevaplar, çoktan seçmeli sorular, etiketleme. |
| Şemaya bağlı yapılandırılmış çıktı | Programın kullanabileceği, her zaman ayrıştırılabilen çıktı. | Çok katı şemalar cevap kalitesini düşürebilir; her sağlayıcıda yok. | Bilgi çıkarma, araç çağırma, veri hattına giren her çıktı. |
| Geçmiş yönetimi ve prompt caching | Uzun sohbetlerde maliyeti ve gecikmeyi düşürür. | Pencere ve özetleme bilgi kaybettirir; cache sabit bir önek ister. | Destek asistanları, uzun belge üzerine soru-cevap. |
| Test setiyle sistematik geliştirme | Değişikliklerin gerçekten iyileştirip iyileştirmediğini gösterir. | Test seti hazırlamak emek ister; aşırı uydurma riski. | Yayına alınacak her prompt. |

Pratikte izlenecek yol şöyledir: açık bir zero-shot talimatla başlanır, bir test setinde ölçülür, sonuç yetersizse örnek, chain-of-thought ya da yapılandırılmış çıktı ölçerek eklenir. Prompt değişiklikleriyle kapanmayan bir boşluk kalırsa, model eksik bilgiden dolayı hata yapıyorsa [RAG](#rag), görev davranışını öğrenmesi gerekiyorsa fine-tuning düşünülür.

**Kısaca:** her teknik bir bedel karşılığında bir sorunu çözer; en ucuz teknikle başlayıp her eklemeyi test setinde ölçmek, prompt'la çözülemeyen sorunları RAG ya da fine-tuning'e bırakmak doğru sıralamadır.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Örneklerdeki etiketlerin önemi | Min ve arkadaşları (2022) örneklerdeki etiketleri rastgele değiştirmenin doğruluğu az düşürdüğünü, asıl önemli olanın biçim ve etiket uzayı olduğunu buldu; Yoo ve arkadaşları (2022) ile daha büyük modellerde yapılan çalışmalar doğru etiketlerin önemli olduğunu gösterdi. | Örneklerin hem biçimini hem etiketlerini doğru tutun; etkisini kendi görevinizde ölçün. |
| Chain-of-thought | Wei ve ark. (2022) büyük kazançlar bildirir; sonraki çalışmalar kazancın çoğunlukla matematik ve mantık görevlerinde olduğunu, reasoning modellerinde açık CoT talimatının katkısının küçük olduğunu gösterir. | CoT'yi her görevde varsayılan yapmayın; maliyetini ve kazancını ölçün. |
| Role prompting | Bazı rehberler rol vermeyi temel teknik sayar; Zheng ve ark. (2024) olgusal sorularda tutarlı bir kazanç bulmadı. | Rol yerine görevin ihtiyacını ve hedef kitleyi açıkça yazın. |
| Few-shot ve zero-shot | Erken çalışmalar few-shot'ın her zaman zero-shot'tan iyi olduğunu söyler; talimat eğitimli modellerde fark birçok görevde küçüktür ve örnekler önyargı da getirebilir. | Önce açık bir zero-shot talimatla başlayın, örnekleri ölçerek ekleyin. |
| "Prompt engineering" kalıcı mı? | Bir görüş modellerin gelişmesiyle prompt engineering'in gereksizleşeceğini söyler; diğeri işin bağlam tasarımına (context engineering), yani modele hangi bilginin hangi sırayla verileceğine dönüştüğünü savunur. | Talimat yazmaktan çok bağlamı, test setini ve değerlendirmeyi tasarlamaya yatırım yapın. |

**Kısaca:** kaynaklar örnek etiketlerinin, chain-of-thought'un ve rol vermenin ne kadar önemli olduğunda ve few-shot'ın zero-shot'a üstünlüğünde ayrışır; güvenli yol her tekniği kendi test setinizde ölçmektir.

Kaynaklar: Brown ve ark., "Language Models are Few-Shot Learners" (2020); Xie ve ark., "An Explanation of In-context Learning as Implicit Bayesian Inference" (ICLR 2022); Zhao ve ark., "Calibrate Before Use" (ICML 2021); Lu ve ark., "Fantastically Ordered Prompts" (ACL 2022); Min ve ark., "Rethinking the Role of Demonstrations" (EMNLP 2022); Wei ve ark., "Chain-of-Thought Prompting" (NeurIPS 2022); Kojima ve ark., "Large Language Models are Zero-Shot Reasoners" (2022); Wang ve ark., "Self-Consistency" (ICLR 2023); Sclar ve ark., "Quantifying Language Models' Sensitivity to Spurious Features in Prompt Design" (ICLR 2024); Anthropic ve OpenAI prompt engineering rehberleri; LiteLLM belgeleri.

## Simülasyon: self-consistency ne zaman işe yarar?

Simülasyonda tek bir akıl yürütme yolunun doğruluğunu, yanlış cevapların kaç farklı değere dağıldığını, yollar arasındaki benzerliği ve örneklenen yol sayısını değiştirerek oylamanın doğruluğunu ve maliyetini görebilirsin.

<!-- sim -->

Denemeye değer birkaç şey:

- Varsayılan ayarlarda ($p = 0{,}6$, beş yanlış cevap, bağımsız yollar) 5 yolla doğruluk 0,855'e, 11 yolla 0,977'ye çıkar. Kazancın büyük kısmı ilk birkaç yolda gelir, maliyet ise yol sayısıyla doğrusal artar.
- $p = 0{,}4$ ve tek bir yanlış cevapla 11 yolun oylaması doğruluğu 0,271'e düşürür. Aynı $p$ ile yanlış cevaplar beş değere dağılınca doğruluk 0,767'ye çıkar: oylamanın işe yaraması için doğru cevabın en sık tek cevap olması yeterlidir.
- Benzerliği $\rho = 0{,}5$ yapınca 11 yolla doğruluk 0,792'de, 41 yolla 0,807 civarında kalır; üst sınır $0{,}5 \cdot 0{,}6 + 0{,}5 = 0{,}8$'dir ve aradaki küçük fark benzetimin rastgeleliğinden gelir.
- $p = 0{,}3$ ve iki yanlış cevapla her yanlış cevabın olasılığı 0,35'tir, doğru cevabınkinden büyüktür; oylama doğruluğu 0,254'e düşürür.

**Kısaca:** self-consistency doğru cevap tek tek her yanlış cevaptan daha olası olduğunda kazandırır; yollar birbirine benzedikçe kazanç $\rho p + (1-\rho)$ sınırında durur ve maliyet her durumda yol sayısıyla artar.

## Python ile

Aşağıdaki kod yalnızca sayfadaki sayıları doğrulamak içindir ve hiçbir API çağrısı yapmaz. Bayesçi in-context learning tablosunu, contextual calibration örneğini ve 2.000 yorumluk benzetimi, self-consistency'nin binom hesabını ve benzetimlerini, yeniden denemeli JSON doğrulamasını ve çok turlu sohbetin token hesabını üretir.

```python
import json, math, random
import numpy as np, pandas as pd

rng = np.random.default_rng(3)

# 1) In-context learning'in Bayesçi yorumu: örnekler gizli görev hakkındaki inancı günceller
# θ1 = duygu sınıflandırma, θ2 = konu sınıflandırma; her örnek θ1 altında 0,60, θ2 altında 0,15 olasılıklı
onsel, l1, l2 = 0.5, 0.60, 0.15
satirlar = []
for k in range(5):
    sonsal = onsel * l1**k / (onsel * l1**k + (1 - onsel) * l2**k)
    satirlar.append({"ornek_sayisi": k, "P(gorev=duygu | ornekler)": round(sonsal, 4),
                     "P(dogru etiket)": round(0.9 * sonsal + 0.1 * (1 - sonsal), 4)})
print(pd.DataFrame(satirlar).to_string(index=False))

# 2) Contextual calibration: içeriksiz girdiyle modelin etiket önyargısını ölçüp düzeltmek
p_icerksiz = np.array([0.70, 0.30])                 # "N/A" girdisine olumlu/olumsuz olasılıkları
p_girdi = np.array([0.62, 0.38])
q = (p_girdi / p_icerksiz) / (p_girdi / p_icerksiz).sum()
print("ham:", p_girdi, "-> düzeltilmiş:", q.round(3))
# 2000 yorumluk bir benzetim: önyargı olumluya 0,7/0,3 ağırlık veriyor
n = 2000
y = rng.integers(0, 2, n)                            # 1 = olumlu
z = np.where(y == 1, 1.2, -1.2) + rng.normal(0, 1, n)
u = 1 / (1 + np.exp(-z))                             # önyargısız olasılık
p = np.c_[u * 0.7, (1 - u) * 0.3]; p /= p.sum(1, keepdims=True)
p_cf = np.array([0.7, 0.3])
q = p / p_cf; q /= q.sum(1, keepdims=True)
print(pd.DataFrame({"yontem": ["ham", "kalibre"],
                    "dogruluk": [round(((p[:, 0] > 0.5) == y).mean(), 4), round(((q[:, 0] > 0.5) == y).mean(), 4)],
                    "olumlu_tahmin_orani": [round((p[:, 0] > 0.5).mean(), 4), round((q[:, 0] > 0.5).mean(), 4)]}).to_string(index=False))

# 3) Self-consistency: m akıl yürütme yolu örneklenir, en sık cevap seçilir
def cogunluk_ikili(p, m):                            # iki olası cevap, m tek sayı
    return sum(math.comb(m, j) * p**j * (1 - p)**(m - j) for j in range(m // 2 + 1, m + 1))
print(pd.DataFrame([{"m": m, "p=0,6": round(cogunluk_ikili(0.6, m), 4), "p=0,4": round(cogunluk_ikili(0.4, m), 4)}
                    for m in [1, 5, 11, 21]]).to_string(index=False))
def benzetim(p, m, K, rho, deneme=20_000, seed=0):
    r = np.random.default_rng(seed); dogru = 0
    for _ in range(deneme):
        if r.random() < rho:                         # bütün yollar aynı hatayı/doğruyu paylaşır
            cevaplar = [0 if r.random() < p else 1 + r.integers(K)] * m
        else:
            cevaplar = [0 if r.random() < p else 1 + r.integers(K) for _ in range(m)]
        say = np.bincount(cevaplar, minlength=K + 1)
        en_cok = np.flatnonzero(say == say.max())
        dogru += r.choice(en_cok) == 0
    return round(dogru / deneme, 4)
print(pd.DataFrame([{"m": m, "p0,4_K1": benzetim(0.4, m, 1, 0), "p0,4_K5": benzetim(0.4, m, 5, 0),
                     "p0,6_K5_rho0": benzetim(0.6, m, 5, 0), "p0,6_K5_rho0,5": benzetim(0.6, m, 5, 0.5)}
                    for m in [1, 5, 11]]).to_string(index=False))

# 4) Yapılandırılmış çıktı: doğrula ve yeniden dene
random.seed(1)
def sahte_model():                                   # %10 olasılıkla bozuk JSON döndürür
    if random.random() < 0.10:
        return '{"urun": "kulaklık", "puan": 4,'      # kapanmamış
    return json.dumps({"urun": "kulaklık", "puan": random.randint(1, 5), "duygu": "olumlu"})
def gecerli(metin):
    try:
        d = json.loads(metin)
    except json.JSONDecodeError:
        return False
    return set(d) == {"urun", "puan", "duygu"} and isinstance(d["puan"], int) and 1 <= d["puan"] <= 5
sonuc = []
for r in [1, 2, 3]:
    basari = sum(any(gecerli(sahte_model()) for _ in range(r)) for _ in range(10_000)) / 10_000
    sonuc.append({"deneme_hakki": r, "olculen": basari, "teorik": round(1 - 0.10**r, 4)})
print(pd.DataFrame(sonuc).to_string(index=False))

# 5) Çok turlu sohbet: API durumsuz olduğu için geçmiş her turda yeniden gönderilir
S, u, T = 500, 300, 20
toplam = sum(S + t * u for t in range(1, T + 1))
print("20 turda gönderilen girdi tokeni:", toplam, "| yalnızca son tur gönderilseydi:", T * (S + u),
      "| oran:", round(toplam / (T * (S + u)), 2))
# kayan pencere: yalnızca son w tur tutulursa
w = 4
pencere = sum(S + min(t, w) * u for t in range(1, T + 1))
print("son 4 tur tutulursa:", pencere)
```

Çıktı:

```
 ornek_sayisi  P(gorev=duygu | ornekler)  P(dogru etiket)
            0                     0.5000           0.5000
            1                     0.8000           0.7400
            2                     0.9412           0.8529
            3                     0.9846           0.8877
            4                     0.9961           0.8969
ham: [0.62 0.38] -> düzeltilmiş: [0.412 0.588]
 yontem  dogruluk  olumlu_tahmin_orani
    ham    0.8005               0.6645
kalibre    0.8835               0.4925
 m  p=0,6  p=0,4
 1 0.6000 0.4000
 5 0.6826 0.3174
11 0.7535 0.2465
21 0.8256 0.1744
 m  p0,4_K1  p0,4_K5  p0,6_K5_rho0  p0,6_K5_rho0,5
 1   0.3924   0.3948        0.5964          0.5964
 5   0.3180   0.5756        0.8493          0.7255
11   0.2468   0.7568        0.9739          0.7856
 deneme_hakki  olculen  teorik
            1   0.8958   0.900
            2   0.9884   0.990
            3   0.9981   0.999
20 turda gönderilen girdi tokeni: 73000 | yalnızca son tur gönderilseydi: 16000 | oran: 4.56
son 4 tur tutulursa: 32200
```

Çıktı sayfadaki tabloları doğrular: dört örnekten sonra doğru görev olasılığı 0,9961'e ulaşır, kalibrasyon doğruluğu 0,8005'ten 0,8835'e çıkarır, binom tablosu ve yeniden deneme sonuçları teorik değerlerle uyuşur. Self-consistency benzetimindeki en öğretici sonuç, tek yolun doğruluğu 0,4 iken yanlış cevaplar dağınıksa 11 yolun oylamasının doğruluğu 0,7568'e çıkarması, yollar yarı yarıya benzer olduğunda ise 0,6'lık tek yol doğruluğunun ancak 0,7856'ya çıkabilmesidir.

**Kısaca:** kod, few-shot önyargısının düzeltilmesini, oylamanın ne zaman kazandırdığını ve geçmişi yeniden göndermenin maliyetini çalışan bir model olmadan sayılarla doğrular.

## Sık görülen sorunlar ve nasıl çözülür?

- **Model talimatı görmezden geliyor ya da yarı yarıya uyguluyor.** Talimat belirsiz, uzun bir bağlamın ortasında kalmış ya da başka bir talimatla çelişiyordur. Görevi kısa ve tek anlamlı yazın, önemli talimatı ve soruyu bağlamın sonuna yakın koyun, çelişen kuralları ayıklayın ve ne yapılmaması gerektiği yerine ne yapılması gerektiğini söyleyin.
- **Few-shot sınıflandırma hep aynı etiketi seçiyor.** Örneklerin etiket dağılımı dengesizdir ya da son örnek baskındır. Örnekleri sınıflar arasında dengeleyin, sırasını karıştırın, logprob erişimi varsa contextual calibration uygulayın.
- **Çıktı bazen geçerli JSON değil.** Yalnızca prompt'a güveniliyordur. Şemaya bağlı yapılandırılmış çıktıyı kullanın; kullanılamıyorsa çıktıyı doğrulayıp hata mesajıyla sınırlı sayıda yeniden isteyin.
- **Aynı soruya her seferinde farklı cevap geliyor.** Temperature yüksektir ya da görev belirsizdir. Kesin cevap isteyen görevlerde temperature'ı düşürün; tutarlılık önemliyse self-consistency ile birkaç cevabı oylatın ve uyuşma oranını bir güven ölçüsü olarak kullanın.
- **Chain-of-thought maliyeti artırdı ama doğruluk değişmedi.** Görev çok adımlı akıl yürütme gerektirmiyordur ya da model zaten içten düşünen bir reasoning modelidir. CoT'yi kaldırıp test setinde karşılaştırın.
- **Uzun sohbetlerde maliyet hızla artıyor ve model eski bilgileri karıştırıyor.** Bütün geçmiş her turda gönderiliyordur. Kayan pencere ya da özetleme kullanın, sabit kısmı prompt'un başına koyup prompt caching'i etkinleştirin.
- **Birkaç örnekte mükemmel görünen prompt gerçek kullanımda kötü sonuç veriyor.** Prompt az sayıda örneğe göre ayarlanmıştır. Gerçek kullanımı temsil eden bir test seti kurun, değişiklikleri eşleştirilmiş testle karşılaştırın ve son kontrolü ayrı bir sette yapın.
- **Model değiştirince prompt bozuldu.** Prompt'lar modele özgü davranışlara dayanır. Her model değişikliğinde test setini yeniden çalıştırın ve model ailesinin kendi rehberine göre prompt'u uyarlayın.

**Kısaca:** açık ve kısa talimat, dengeli örnekler, şemaya bağlı çıktı, düşük temperature ya da oylama, ölçerek CoT, geçmiş yönetimi ve test setiyle geliştirme prompt'larla ilgili yaygın sorunları çözer.

## Kendini sına

<details><summary>1. Few-shot örnekler modelin ağırlıklarını değiştirmiyorsa model nasıl daha iyi sonuç veriyor?</summary>

Bayesçi yoruma göre örnekler modelin hangi görevi yapacağına dair inancını günceller: her örnek doğru görev altında daha olasıdır ve sonsal inanç o göreve yoğunlaşır. Model yeni bir yetenek öğrenmez; zaten sahip olduğu yeteneklerden doğru olanı, doğru biçim ve etiket uzayıyla kullanır.
</details>

<details><summary>2. Her örnek olabilirlik oranını 3 kat doğru görev lehine değiştiriyor ve önsel olasılık 0,25. İki örnekten sonra doğru görev olasılığı nedir?</summary>

Önsel oran $0{,}25/0{,}75 = 1/3$'tür. İki örnekten sonra oran $1/3 \cdot 3^2 = 3$, olasılık $3/(3+1) = 0{,}75$ olur.
</details>

<details><summary>3. İçeriksiz girdiye model üç sınıfa (0,5; 0,3; 0,2) veriyor. Bir girdi için ham olasılıklar (0,45; 0,30; 0,25). Kalibrasyondan sonra hangi sınıf seçilir?</summary>

Oranlar $0{,}45/0{,}5 = 0{,}9$, $0{,}30/0{,}3 = 1{,}0$ ve $0{,}25/0{,}2 = 1{,}25$'tir; toplam 3,15. Düzeltilmiş olasılıklar yaklaşık 0,286, 0,317 ve 0,397'dir. Ham tahmin birinci sınıfken düzeltilmiş tahmin üçüncü sınıftır.
</details>

<details><summary>4. Tek bir yolun doğruluğu 0,45 ve iki olası cevap var. Self-consistency kullanmalı mısınız? Yanlış cevaplar altı farklı değere dağılıyor olsaydı ne değişirdi?</summary>

İki cevapta $p < 0{,}5$ olduğu için oylama doğruluğu düşürür; kullanılmamalıdır. Yanlış cevaplar altı değere dağılırsa her birinin olasılığı $0{,}55/6 \approx 0{,}092$ olur ve doğru cevap en sık tek cevaptır; bu durumda oylama doğruluğu artırır.
</details>

<details><summary>5. Yollar 0,3 olasılıkla aynı cevabı paylaşıyor ve tek yolun doğruluğu 0,7. Yol sayısı sınırsız artırılırsa doğruluk en çok kaç olur?</summary>

$\rho p + (1-\rho) = 0{,}3 \cdot 0{,}7 + 0{,}7 = 0{,}91$. Bağımsız kısımda oylama her zaman doğru olur, ortak kısımda doğruluk tek yolun 0,7'si olarak kalır.
</details>

<details><summary>6. System message 800 token, her tur 200 token ve sohbet 30 tur sürüyor. Bütün geçmiş her turda gönderilirse toplam kaç girdi token'ı gider?</summary>

$30 \cdot 800 + 200 \cdot 30 \cdot 31/2 = 24.000 + 93.000 = 117.000$ token. Geçmiş gönderilmeseydi $30 \cdot (800 + 200) = 30.000$ token giderdi; bütün geçmişi göndermek 3,9 kat daha pahalıdır.
</details>

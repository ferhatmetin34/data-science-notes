## Bu konu neden var?

Bir LLM uygulamasını demo olarak çalıştırmak kolaydır; onu her gün binlerce kullanıcıya güvenilir, ölçülebilir ve kabul edilebilir maliyetle sunmak ise ayrı bir mühendislik işidir. **LLMOps**, LLM tabanlı uygulamaların değerlendirilmesini, sürümlenmesini, yayına alınmasını, izlenmesini ve maliyet, gecikme ve güvenlik açısından yönetilmesini kapsayan uygulamalar bütünüdür. Klasik [MLOps](#mlops) ile aynı amaca hizmet eder, ama birkaç noktada temelden farklıdır:

- **Çıktı açık uçludur.** Bir sınıflandırıcının tahmini doğru ya da yanlıştır; bir LLM'in cevabı ise doğru, kısmen doğru, doğru ama gereksiz uzun ya da kaynağa sadık olmayan biçimde doğru olabilir. Tek bir doğruluk sayısı yetmez.
- **Davranış koddan çok metinle belirlenir.** Bir prompt'taki tek bir cümle, bir kod değişikliği kadar büyük davranış değişikliğine yol açabilir; bu yüzden prompt'lar kod gibi sürümlenmeli ve test edilmelidir.
- **Model sizin kontrolünüzde olmayabilir.** API ile kullanılan bir modeli sağlayıcı güncelleyebilir ve davranışı siz hiçbir şeyi değiştirmeden değişebilir.
- **Çıktı rastlantısaldır.** Aynı girdi farklı çalıştırmalarda farklı cevap verebilir; değerlendirme istatistiksel yapılmalıdır.
- **Maliyet her istekte ödenir.** Eğitim maliyeti olmasa bile token başına ödeme, kullanım büyüdükçe ana gider kalemine dönüşür.

Bu sayfa bu farklardan doğan dört soruya cevap arar: Sistemim ne kadar iyi ve yeni sürüm gerçekten daha mı iyi? Bir sorun olduğunda nedenini nasıl bulurum? Maliyet ve gecikme nereden gelir? Canlı sistemde bir şeyin bozulduğunu ne zaman ve nasıl fark ederim?

**Kısaca:** LLMOps, açık uçlu ve rastlantısal çıktılar üreten, davranışı prompt'larla belirlenen ve maliyeti her istekte ödenen sistemlerin değerlendirme, sürümleme, izleme ve maliyet yönetimidir.

## Değerlendirme: test seti ve istatistik

**Değerlendirme seti (eval set, golden set)**, sistemin karşılaşması beklenen soruları ve her biri için doğru cevabı ya da bir cevabın iyi sayılması için gereken ölçütleri içeren, sürümler arasında sabit tutulan bir veri kümesidir. İyi bir değerlendirme seti üç kaynaktan beslenir: alan uzmanlarının yazdığı tipik sorular, canlı sistemin kayıtlarından seçilen gerçek sorular (özellikle şikâyet alan ve başarısız olanlar) ve bilinçli olarak zorlayıcı yazılmış uç durumlar (belgede cevabı olmayan sorular, belirsiz sorular, kötü niyetli girdiler). Sistemin her hatası sete yeni bir test olarak eklendiğinde set zamanla sistemin "regresyon testine" dönüşür.

Cevabın nasıl puanlanacağı göreve bağlıdır. Tek doğru cevabı olan görevlerde **birebir eşleşme** ya da kelime örtüşmesine dayanan **F1** yeterlidir. Biçimi belli çıktılarda (JSON, SQL) şema ve çalıştırma testi kullanılır. Açık uçlu cevaplarda ise bir **değerlendirme ölçeği (rubric)** yazılır: "cevap soruyu yanıtlıyor mu, yalnızca verilen belgelere dayanıyor mu, gereksiz bilgi içeriyor mu?" gibi maddeler. Bu maddeler bir insan ya da bir LLM hakem tarafından puanlanır. [RAG](#rag) sistemlerinde getirme ölçütleri ayrıca hesaplanır.

### Kaç soru yeter?

Değerlendirme seti bir örneklemdir ve ölçülen başarı oranı bir tahmindir. $n$ sorudan $\hat{p}$ oranında başarı ölçüldüğünde gerçek başarının yaklaşık %95 [güven aralığı](#guven-araligi):

$$\hat{p} \pm 1{,}96\,\sqrt{\frac{\hat{p}(1-\hat{p})}{n}}$$

**Terimler:**
- $\hat{p}$: test setinde gözlenen başarı oranı.
- $n$: soru sayısı.
- $1{,}96$: standart normal dağılımın %97,5'lik değeri; iki yönlü %95 güven için.
- Kökün içi, bir oranın binom varyansıdır; en büyük değerini $\hat{p} = 0{,}5$'te alır.

**Çözümlü örnek.** %80 başarı ölçülen bir sistemde 100 soruyla aralığın yarı genişliği $1{,}96\sqrt{0{,}16/100} = 0{,}078$, yani ±7,8 puandır. 400 soruyla ±3,9 puana iner. Yarı genişliği ±3 puanın altına, en kötü durum olan $p = 0{,}5$ için bile, indirmek için $n = 1{,}96^2 \times 0{,}25 / 0{,}03^2 \approx 1068$ soru gerekir. Bu hesap pratik bir ders verir: 50 soruluk bir setle "yeni prompt %4 daha iyi" demek istatistiksel olarak anlamsızdır.

### İki sürümü karşılaştırmak: eşleştirilmiş test

İki prompt sürümünü ya da iki modeli karşılaştırırken her iki sürüm aynı sorularda çalıştırılır. Bu durumda iki ayrı oranı karşılaştırmak yerine **eşleştirilmiş (paired)** bir test kullanmak çok daha güçlüdür, çünkü soruların zorluğundan gelen değişkenlik ortadan kalkar. İkili sonuçlar için uygun test **McNemar testidir**: yalnızca iki sürümün farklı sonuç verdiği sorulara bakar.

$$\chi^2 = \frac{(|b - c| - 1)^2}{b + c}$$

**Terimler:**
- $b$: A sürümünün doğru, B sürümünün yanlış cevapladığı soru sayısı.
- $c$: A'nın yanlış, B'nin doğru cevapladığı soru sayısı.
- İki sürümün de doğru ya da ikisinin de yanlış cevapladığı sorular farka bilgi taşımaz ve formüle girmez.
- $-1$: süreklilik düzeltmesi. İstatistik, iki sürüm eşitse 1 serbestlik dereceli ki-kare dağılımına uyar.

Testin mantığı şudur: iki sürüm gerçekte eşit iyiyse, farklı sonuç verdikleri her soruda kazananın A ya da B olması yazı-tura gibidir, yani $b$, $b + c$ denemeli ve olasılığı 0,5 olan bir binom dağılımına uyar. Ki-kare formülü bu binom testinin normal yaklaşımıdır; $b + c$ küçükse kesin binom testi kullanılır.

**Çözümlü örnek.** 200 soruluk bir sette A sürümünün doğru, B'nin yanlış bildiği 12, tersi 25 soru olsun. $\chi^2 = (13 - 1)^2 / 37 = 3{,}89$ ve $p = 0{,}049$'dur; kesin binom testi $p = 0{,}047$ verir. B sürümü %5 düzeyinde anlamlı biçimde daha iyidir. Aynı 37 farklı sonuç 2000 soruluk bir sette ortaya çıksaydı da sonuç aynı olurdu, çünkü test yalnızca farklı sonuçlara bakar. Sistemin rastlantısal olduğunu unutmamak gerekir: her soru birkaç kez çalıştırılıp çoğunluk sonucu alınırsa ölçüm gürültüsü de azalır.

**Kısaca:** değerlendirme seti sürümler arasında sabit tutulan, gerçek ve zorlayıcı sorulardan oluşan bir regresyon testidir; ölçülen başarı bir tahmindir ve güven aralığıyla raporlanmalı, iki sürüm aynı sorularda eşleştirilmiş bir testle (McNemar) karşılaştırılmalıdır.

## LLM-as-a-judge: modelle değerlendirmek

**LLM-as-a-judge (hakem olarak LLM)**, açık uçlu cevapları bir değerlendirme ölçeğine göre puanlamak için başka bir LLM'in kullanılmasıdır. İnsan değerlendirmesinin binlerce cevaba ölçeklenemediği durumlarda pratik bir çözümdür ve iyi tasarlandığında insan değerlendiricilerle yüksek uyum gösterebilir (Zheng ve arkadaşları, 2023). Ama hakem de bir ölçüm aracıdır ve kendi hataları vardır:

- **Konum yanlılığı (position bias)**, iki cevap karşılaştırılırken hakemin içerikten bağımsız olarak ilk (ya da ikinci) sıradaki cevabı tercih etmesidir. Çözüm her karşılaştırmayı iki sırayla yapıp yalnızca tutarlı kararları saymaktır.
- **Uzunluk yanlılığı (verbosity bias)**, daha uzun cevapların daha iyi bulunmasıdır. Çözüm ölçeğe uzunluk ölçütünü açıkça yazmak ve uzunluğu kontrol ederek analiz etmektir.
- **Kendini kayırma (self-preference)**, bir modelin kendi ürettiği ya da kendine benzeyen cevapları kayırmasıdır. Çözüm hakemi değerlendirilen modelden farklı bir aileden seçmektir.

Hakemin güvenilirliği, insanların da etiketlediği küçük bir **kalibrasyon seti** üzerinde ölçülür. Rastlantısal uyumu düzelten ölçüt **Cohen'in kappa**'sıdır:

$$\kappa = \frac{p_o - p_e}{1 - p_e}$$

**Terimler:**
- $p_o$: hakem ile insanın aynı kararı verdiği örneklerin oranı (gözlenen uyum).
- $p_e$: iki tarafın kararları bağımsız olsaydı beklenecek uyum; her sınıf için iki tarafın o sınıfı seçme oranlarının çarpımlarının toplamı.
- $\kappa = 1$ tam uyum, $\kappa = 0$ şans düzeyinde uyum demektir; 0,6'nın üstü genellikle iyi kabul edilir.

**Çözümlü örnek.** 100 cevapta hakem ile insan 60 cevaba birlikte "iyi", 20 cevaba birlikte "kötü" demiş; hakem 15 cevaba insanın aksine "iyi", 5 cevaba insanın aksine "kötü" demiş olsun. Gözlenen uyum $p_o = 0{,}80$'dir. Hakem cevapların %75'ine, insan %65'ine "iyi" demiştir; şans uyumu $p_e = 0{,}75 \times 0{,}65 + 0{,}25 \times 0{,}35 = 0{,}575$'tir. Kappa $(0{,}80 - 0{,}575)/(1 - 0{,}575) = 0{,}53$ çıkar: %80'lik ham uyum, şansı düzeltince orta düzeyde bir uyuma karşılık gelir.

Hakem yanlı olsa bile onun ölçtüğü başarı oranı düzeltilebilir. Hakemin iyi bir cevaba "iyi" deme olasılığı (duyarlılık) $se$, kötü bir cevaba "kötü" deme olasılığı (özgüllük) $sp$ ise, hakemin "iyi" dediği oran $q = p\,se + (1 - p)(1 - sp)$'dir. Bu eşitliği gerçek oran $p$ için çözmek, epidemiyolojideki Rogan-Gladen düzeltmesini verir:

$$\hat{p} = \frac{q + sp - 1}{se + sp - 1}$$

**Terimler:**
- $q$: hakemin "iyi" dediği cevapların oranı.
- $se$, $sp$: hakemin kalibrasyon setinde ölçülen duyarlılık ve özgüllüğü.
- Payda $se + sp - 1$, hakemin şanstan ne kadar iyi olduğunu ölçer (Youden indeksi); sıfıra yaklaşırsa düzeltme kararsızlaşır.

**Çözümlü örnek.** Hakem cevapların %80'ine "iyi" desin; kalibrasyonda duyarlılığı 0,95, özgüllüğü 0,70 çıkmış olsun. Gerçek oranın tahmini $(0{,}80 + 0{,}70 - 1)/(0{,}95 + 0{,}70 - 1) = 0{,}50 / 0{,}65 = 0{,}769$'dur. Hakem kötü cevapların %30'una yanlışlıkla "iyi" dediği için sistemi gerçekte olduğundan iyi göstermektedir. Düzeltmenin kendisi de belirsizdir, çünkü $se$ ve $sp$ küçük bir kalibrasyon setinden tahmin edilir; Python bölümünde bu belirsizliği göreceğiz.

**Kısaca:** LLM hakem açık uçlu cevapları ölçeklenebilir biçimde puanlar, ama konum, uzunluk ve kendini kayırma yanlılıkları taşır; güvenilirliği insan etiketli bir kalibrasyon setinde kappa ile ölçülür ve ölçtüğü başarı oranı duyarlılık ile özgüllük kullanılarak düzeltilebilir.

## İzlenebilirlik: her isteği kayda almak

**İzlenebilirlik (observability)**, canlı sistemde her isteğin hangi girdiyle, hangi sürümle, hangi ara adımlardan geçerek, ne kadar sürede ve ne maliyetle cevaplandığının sonradan yeniden kurulabilmesidir. Bir LLM isteği birden çok adımdan oluştuğu için (getirme, birkaç araç çağrısı, model çağrısı, koruma filtreleri) kayıt bir **iz (trace)** olarak tutulur; izin her adımı bir **span**'dir. Bir iz kaydında en az şunlar bulunmalıdır:

- prompt sürümü, model adı ve sürümü, temperature ve max tokens gibi parametreler;
- getirilen belge parçalarının kimlikleri ve puanları;
- her araç çağrısının adı, argümanları, sonucu, süresi ve hata durumu;
- girdi ve çıktı token sayıları, ilk tokena kadar geçen süre ve toplam süre;
- koruma filtrelerinin kararları ve durma nedeni (`stop` ya da `length`);
- kullanıcı geri bildirimi (beğeni, şikâyet, düzeltme) ve isteğin kimliği.

Bu kayıtlar iki işe yarar. Birincisi hata ayıklamadır: kullanıcı yanlış bir cevaptan şikâyet ettiğinde, sorunun yanlış getirilen bir parçadan mı, bir aracın hatasından mı yoksa modelin akıl yürütmesinden mi geldiği iz üzerinden görülür. İkincisi değerlendirme setini büyütmektir: başarısız istekler etiketlenip sete eklenir. Kayıtlar kişisel veri içerebileceği için saklanmadan önce maskelenmeli, erişim yetkisi sınırlanmalı ve saklama süresi belirlenmelidir.

**Kısaca:** her istek prompt sürümü, model, getirilen parçalar, araç çağrıları, tokenlar, süreler ve koruma kararlarıyla bir iz olarak kaydedilir; bu iz hem hata ayıklamayı hem de değerlendirme setinin büyümesini sağlar, kişisel veriler ise maskelenir.

## Sürümleme ve yayına alma

Bir LLM uygulamasında **sürüm**, birlikte davranışı belirleyen bütün parçaların ortak kimliğidir: prompt metni, model adı ve tarihli sürümü, örnekleme parametreleri, araç tanımları, embedding modeli ve dizinin oluşturulduğu tarih. Bunlardan biri değiştiğinde davranış değişebilir, bu yüzden hepsi birlikte sürümlenir ve her iz kaydına sürüm kimliği yazılır.

Prompt'lar kod gibi ele alınır: sürüm kontrolünde saklanır, değişiklikler gözden geçirilir ve her değişiklik değerlendirme setinden geçmeden yayına alınmaz. Bu, yazılımdaki **sürekli entegrasyonun (CI)** LLM'deki karşılığıdır: bir eşik belirlenir (örneğin "başarı oranı mevcut sürümden anlamlı biçimde düşük olmayacak, güvenlik testlerinin hepsi geçecek") ve eşiği geçemeyen sürüm yayına çıkmaz.

Değerlendirme seti ne kadar iyi olursa olsun canlı trafiği tam temsil etmez. Bu yüzden yeni sürüm önce trafiğin küçük bir kısmına (**kanarya yayını**) verilir, ya da eski ve yeni sürüm rastgele bölünmüş kullanıcılarda bir [A/B testiyle](#ab-testi) karşılaştırılır. Ölçütler kullanıcı geri bildirimi, şikâyet oranı, "bulunamadı" oranı, görev tamamlama oranı, maliyet ve gecikmedir. API ile kullanılan modellerde takma ad yerine tarihli model sürümü kullanmak, sağlayıcının sessiz güncellemelerine karşı da korur.

**Kısaca:** prompt, model sürümü, parametreler, araçlar ve dizin birlikte sürümlenir; her değişiklik önce değerlendirme setinden geçer, sonra kanarya ya da A/B testiyle gerçek trafikte doğrulanır ve modeller tarihli sürümleriyle sabitlenir.

## Maliyet ve gecikme

Bir isteğin maliyeti, [LLM](#llm) sayfasında gördüğümüz gibi token sayılarıyla doğrusaldır; girdi ve çıktı tokenları farklı fiyatlandırılır ve çıktı tokenları genellikle birkaç kat pahalıdır. Birçok sağlayıcı, istekler arasında değişmeyen girdinin (sistem talimatı, araç tanımları, sabit belgeler) önbellekten okunan kısmı için çok daha düşük fiyat uygular:

$$\text{maliyet} = \frac{(n_{\text{girdi}} - n_{\text{önbellek}})\, f_{\text{girdi}} + n_{\text{önbellek}}\, f_{\text{önbellek}} + n_{\text{çıktı}}\, f_{\text{çıktı}}}{10^6}$$

**Terimler:**
- $n_{\text{girdi}}$, $n_{\text{çıktı}}$: istekteki girdi ve çıktı tokenları.
- $n_{\text{önbellek}}$: girdinin önbellekten okunan kısmı.
- $f$: milyon token başına fiyatlar; önbellek fiyatı çoğunlukla normal girdi fiyatının küçük bir kesridir.

**Çözümlü örnek.** Örnek fiyatlar girdi için 3, önbellekten girdi için 0,3 ve çıktı için 15 birim (milyon token başına) olsun. 2000 girdi ve 400 çıktı tokenlık bir istek $(2000 \times 3 + 400 \times 15)/10^6 = 0{,}012$ birim tutar; günde 50 000 istekle günlük maliyet 600 birimdir. Girdinin 1500 tokenı her istekte aynı olan sistem talimatı ve araç tanımlarıysa ve önbellekten okunursa istek başına maliyet $(500 \times 3 + 1500 \times 0{,}3 + 400 \times 15)/10^6 = 0{,}00795$'e, günlük maliyet 397,5 birime iner. Aynı örnek maliyetin yarısının çıktıdan geldiğini de gösterir: cevapları gereksiz uzatmamak doğrudan tasarruftur.

Gecikmenin iki bileşeni vardır. **İlk tokena kadar geçen süre (time to first token, TTFT)**, girdinin işlenmesi ve kuyrukta bekleme süresidir ve girdi uzunluğuyla artar. Sonrasında model tokenları tek tek üretir; her token yaklaşık sabit bir süre alır:

$$t_{\text{toplam}} \approx t_{\text{ilk token}} + n_{\text{çıktı}} \times t_{\text{token}}$$

**Terimler:**
- $t_{\text{ilk token}}$: girdinin işlenmesi ve ilk tokenın üretilmesine kadar geçen süre.
- $t_{\text{token}}$: bir çıktı tokenının üretim süresi; modelin büyüklüğüne ve donanıma bağlıdır.

**Çözümlü örnek.** İlk token 0,4 saniyede geliyor ve her token 30 ms sürüyorsa 300 tokenlık bir cevap $0{,}4 + 300 \times 0{,}03 = 9{,}4$ saniye sürer. Cevap akış hâlinde (streaming) gösterilirse kullanıcı 0,4 saniyede okumaya başlar; bu yüzden kullanıcı deneyimi için TTFT, toplam iş yükü için toplam süre izlenir. Gecikmeyi en çok azaltan şey çıktıyı kısaltmaktır, çünkü toplam süre çıktı token sayısıyla doğrusaldır.

Gecikme dağılımı sağa çarpıktır: çoğu istek hızlı biter, birkaçı çok uzun sürer (uzun cevaplar, araç çağrıları, sağlayıcıdaki yoğunluk). Bu yüzden ortalama yanıltıcıdır ve **yüzdelikler** izlenir. p95, isteklerin %95'inin bu süreden kısa sürdüğü değerdir; en kötü deneyim yaşayan kullanıcıları temsil eder. Python bölümündeki benzetimde ortalama 9,46 saniye, medyan 7,95 saniye, p95 ise 21,04 saniyedir; ortalamayı düşürmek p95'i düşürmeyi garanti etmez.

**Kısaca:** maliyet girdi, önbellekli girdi ve çıktı tokenlarının ağırlıklı toplamıdır ve önbellek ile kısa cevaplar en büyük tasarrufu sağlar; gecikme ilk token süresi ile çıktı uzunluğunun toplamıdır ve çarpık dağılımı nedeniyle ortalama yerine p95 ile izlenir.

## Canlı sistemi izlemek: kontrol grafikleri ve kayma

Yayındaki bir LLM sistemi, kodu hiç değişmese bile bozulabilir: sağlayıcı modeli güncelleyebilir, dizinden bir belge grubu yanlışlıkla silinebilir, yeni bir kampanya kullanıcılara sistemin hiç hazırlanmadığı sorular sordurabilir. Bu tür değişikliklerin çoğu hata mesajı üretmez; sistem çalışmaya devam eder ama daha kötü cevap verir. İzlemenin amacı bu sessiz bozulmayı erken fark etmektir. Klasik model izleme [izleme](#izleme) sayfasında anlatılmıştır; LLM'e özgü göstergeler şunlardır:

- **"Bulunamadı" oranı**, sistemin "bu bilgi belgelerde yok" ya da benzeri bir cevap verdiği isteklerin oranıdır; getirmedeki bir bozulmanın en hızlı belirtisidir.
- **Koruma filtresi tetiklenme oranı**, girdi ya da çıktı filtrelerinin devreye girdiği isteklerin oranıdır; ani artış bir saldırıya ya da filtrenin bozulmasına işaret eder.
- **Kullanıcı geri bildirimi**, beğenmeme, şikâyet ve aynı soruyu kısa süre içinde yeniden sorma oranlarıdır.
- **Maliyet ve gecikme**, istek başına token sayısı, TTFT ve p95 gecikmedir; model güncellemeleri sıklıkla cevap uzunluğunu değiştirir.
- **Soru konularının dağılımı**, gelen soruların konulara göre (sınıflandırıcı ya da embedding kümelemesiyle) dağılımıdır; dağılımın kayması, değerlendirme setinin artık gerçek trafiği temsil etmediğini gösterir.

Bir oranın günlük değeri her gün biraz oynar ve her oynama alarm sebebi değildir. Bir değişikliğin gürültüden ayırt edilmesi için istatistiksel süreç kontrolündeki **p-grafiği** kullanılır: taban dönemden ortalama oran $\bar{p}$ hesaplanır ve günlük örneklem büyüklüğü $n$ ile kontrol sınırları çizilir.

$$\text{ÜKS} = \bar{p} + k\sqrt{\frac{\bar{p}(1 - \bar{p})}{n}}, \qquad \text{AKS} = \bar{p} - k\sqrt{\frac{\bar{p}(1 - \bar{p})}{n}}$$

**Terimler:**
- $\bar{p}$: taban dönemde (değişiklik olmadığı bilinen günlerde) gözlenen ortalama oran.
- $n$: bir günün istek sayısı; büyüdükçe günlük oran daha az oynar ve sınırlar daralır.
- $k$: sınırın kaç standart sapma uzakta çizileceği; genellikle 3. $k = 3$ ile, süreç değişmemişken tek bir günün üst sınırı aşma olasılığı normal yaklaşımla yaklaşık binde 1,3'tür.
- ÜKS ve AKS: üst ve alt kontrol sınırı. Bir gün sınırın dışına çıkarsa alarm verilir.

**Çözümlü örnek.** Taban dönemde "bulunamadı" oranı %8 ve günde 500 istek varsa sınırlar $0{,}08 \pm 3\sqrt{0{,}08 \times 0{,}92 / 500} = 0{,}08 \pm 0{,}036$, yani %4,4 ile %11,6 arasıdır. Bir gün oran %13 çıkarsa bu, gürültüyle açıklanması çok zor bir sapmadır ve dizinin ya da getirme hattının kontrol edilmesi gerekir. Aynı %13 günde yalnızca 100 istek olan bir sistemde sınırın içinde kalırdı (üst sınır %16,1); az trafikli sistemlerde günlük yerine haftalık pencere kullanmak gerekir.

Kategorik bir dağılımın, örneğin soru konularının, kaymasını ölçmek için kredi riskinden bilinen **PSI (population stability index)** kullanılır:

$$\text{PSI} = \sum_{i} (a_i - b_i)\,\ln\frac{a_i}{b_i}$$

**Terimler:**
- $b_i$: taban dönemde $i$'inci konunun payı.
- $a_i$: izlenen dönemde aynı konunun payı.
- Her terim negatif değildir; PSI iki yönlü KL ıraksamalarının toplamına eşittir. Yaygın kural: 0,1'in altı kararlı, 0,1–0,25 arası izlenmeli, 0,25'in üstü belirgin kayma.

**Çözümlü örnek.** Taban dönemde soruların %40'ı kargo, %30'u iade, %20'si ödeme ve %10'u diğer konulardadır. Yeni bir kampanya haftasında bu paylar %30, %25, %20 ve %25 olur. PSI $= (-0{,}10)\ln 0{,}75 + (-0{,}05)\ln 0{,}833 + 0 + 0{,}15 \ln 2{,}5 = 0{,}029 + 0{,}009 + 0 + 0{,}137 = 0{,}175$ çıkar: izlenmesi gereken bir kayma. Artışın neredeyse tamamı "diğer" konulardan gelmektedir; bu soruların örnekleri incelenip değerlendirme setine ve gerekiyorsa dizine eklenmelidir.

**Kısaca:** LLM sistemleri hata vermeden bozulabilir; bulunamadı oranı, filtre tetiklenmesi, geri bildirim, maliyet, gecikme ve konu dağılımı izlenir, oranlar p-grafiğiyle gürültüden ayrılır ve konu kayması PSI ile ölçülür.

## Korumalar (guardrails)

**Koruma (guardrail)**, modelin girdisini ya da çıktısını belirli kurallara göre denetleyen ve gerekirse isteği reddeden, değiştiren ya da insana yönlendiren bir kontrol katmanıdır. Korumalar modelin talimatına güvenmek yerine modelin dışında, uygulamada çalışır:

- **Girdi korumaları**, konu dışı istekleri, kişisel verileri (kimlik numarası, kart numarası) ve bilinen saldırı kalıplarını model çağrılmadan önce yakalar; kişisel veriler maskelenebilir.
- **Çıktı korumaları**, cevabın şemaya uygunluğunu, getirilen kaynaklara dayanıp dayanmadığını, yasaklı içerik ya da kişisel veri içerip içermediğini ve verilen atıfların gerçek olup olmadığını denetler.
- **Eylem korumaları**, [ajanlar](#ajanlar) sayfasında anlatılan yetki sınırları, köken kontrolü ve insan onayıdır.

Her koruma bir sınıflandırıcıdır ve iki tür hata yapar: zararlı bir isteği geçirmek (yanlış negatif) ya da zararsız bir isteği engellemek (yanlış pozitif). Çok sıkı bir koruma kullanıcıları gereksiz reddedişlerle bıktırır, çok gevşek bir koruma riski geçirir. Doğru eşik, iki hatanın maliyetine göre seçilir ve her iki oran da değerlendirme setinde ayrı ayrı ölçülür: zararlı örneklerden oluşan bir sette yakalama oranı, normal kullanıcı sorularından oluşan bir sette gereksiz engelleme oranı.

**Kısaca:** korumalar girdiyi, çıktıyı ve eylemleri modelin dışında denetleyen katmanlardır; her koruma hem kaçırma hem gereksiz engelleme hatası yapar ve eşiği iki hatanın maliyetine göre, ayrı test setlerinde ölçülerek seçilir.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| LLM hakemin güvenilirliği | Bazı çalışmalar güçlü hakemlerin insanlarla insanlar arası uyum kadar uyuştuğunu bildirir; diğerleri alan bilgisi gerektiren görevlerde belirgin hatalar bulur | Hakemi her görevde insan etiketli bir kalibrasyon setinde ölçün; kappa'yı ve duyarlılık-özgüllüğü raporlayın |
| Puanlama biçimi | Bazı kaynaklar 1–10 arası puan, bazıları ikili geçti-kaldı, bazıları iki cevabı karşılaştırmayı önerir | Mutlak puanlar kayar; ikili ölçüt maddeleri ya da ikili karşılaştırma daha tutarlıdır |
| Değerlendirme seti büyüklüğü | Pratik rehberler 50–100 örnekle başlamayı önerir; istatistik ±3 puan için yaklaşık bin soru gerektirir | Küçük setle başlayın ama farkları güven aralığıyla raporlayın; kararları eşleştirilmiş testle verin |
| PSI eşikleri | 0,1 ve 0,25 eşikleri kredi riskinden gelen geleneksel değerlerdir, teorik bir temeli yoktur | Kendi verinizde geçmiş haftalar arasındaki doğal PSI değişkenliğini ölçüp eşiği ona göre ayarlayın |
| Kontrol sınırı | Klasik SPC $k = 3$ önerir; tek bir sınır yavaş ve küçük kaymaları geç yakalar | Küçük kaymalar için birikimli toplam (CUSUM) ya da üssel ağırlıklı (EWMA) grafikleri ekleyin |

**Kısaca:** kaynaklar hakemlerin güvenilirliği, puanlama biçimi, set büyüklüğü, PSI eşikleri ve alarm kuralları konusunda farklı şeyler söyler; ortak ilke, her ölçüm aracının kendi verinizde doğrulanmasıdır.

## Simülasyon: bir değişikliği ne zaman fark ederiz?

Simülasyonda bir müşteri asistanının 60 günlük izleme panosu var. 30. günde seçtiğin olay gerçekleşiyor; "bulunamadı" oranı, p95 gecikme ve konu kayması (PSI) göstergeleri arasında geçiş yaparak hangi sorunun hangi göstergede ve ne kadar gecikmeyle görüldüğünü inceleyebilirsin.

<!-- sim -->

Denemeye değer birkaç şey:

- Varsayılan ayarlarda (günde 500 istek, belge silme, büyüklük 1, $k = 3$) taban dönem ortalaması %7,8 ve üst sınır %11,4'tür. 20 farklı veri tohumunda değişiklik 7 kez aynı gün, 13 kez en geç iki gün içinde, en geç 10 günde yakalandı; medyan gecikme 1,5 gündür.
- Günlük istek sayısını 200'e indirince sınır genişler ve medyan gecikme 3,5 güne çıkar; bazı tohumlarda değişiklik 18–26 gün sonra fark edilir.
- Olayı "hiçbir şey" ve sınırı 2 standart sapma yaparak gürültünün ürettiği yanlış alarmları say: 20 tohumda değişiklikten önceki 30 günde ortalama 1,05 yanlış alarm çıkar. $k = 3$'te yanlış alarm çok daha seyrektir.
- Model güncellemesi "bulunamadı" oranında görünmez ama p95 gecikmede hemen alarm verir. Yeni soru türleri ise PSI'da büyüklük 1 ile hemen görünür, büyüklük 0,5'te 0,1 eşiğinin altında kalır.

**Kısaca:** her sorun farklı bir göstergede görünür; trafik arttıkça kontrol sınırları daralır ve değişiklikler daha erken yakalanır; sınırı daraltmak tespiti hızlandırır ama yanlış alarmları artırır.

## Python ile

Aşağıdaki kod internet bağlantısı ve API anahtarı gerektirmez; `numpy`, `scipy` ve `scikit-learn` kullanır. Test seti büyüklüğünün güven aralığına etkisini, iki prompt sürümünün McNemar testiyle karşılaştırılmasını, bir LLM hakemin kalibrasyonunu ve yanlılık düzeltmesini, gecikme yüzdeliklerini, önbellekli maliyeti, p-grafiğiyle izlemeyi, PSI'ı ve bir iz kaydının yapısını gösterir.

```python
import json, math
import numpy as np
from scipy import stats
from sklearn.metrics import cohen_kappa_score

rng = np.random.default_rng(3)

# 1) Test seti ne kadar büyük olmalı? Doğruluk için %95 güven aralığının yarı genişliği
for n in [100, 400, 1068]:
    print(f"n={n:5d}: doğruluk %80 ise ± {1.96*math.sqrt(0.8*0.2/n)*100:.1f} puan")

# 2) İki prompt sürümü aynı 200 soruda: eşleştirilmiş karşılaştırma (McNemar)
b, c = 12, 25          # b: A doğru B yanlış, c: A yanlış B doğru
chi2 = (abs(b - c) - 1) ** 2 / (b + c)
print(f"McNemar ki-kare {chi2:.2f}, p = {stats.chi2.sf(chi2, 1):.3f}, "
      f"kesin binom p = {stats.binomtest(b, b + c, 0.5).pvalue:.3f}")

# 3) LLM-as-a-judge: 400 cevapta insan etiketi ile hakem modelin kararı
gercek = rng.random(400) < 0.70                      # cevapların %70'i gerçekten iyi
hakem = np.where(gercek, rng.random(400) < 0.95,     # iyi cevabı %95 "iyi" der
                         rng.random(400) < 0.30)     # kötü cevabı %30 yanlışlıkla "iyi" der
kal = slice(0, 100)                                  # insanların da etiketlediği 100 cevap (kalibrasyon)
se = hakem[kal][gercek[kal]].mean(); sp = 1 - hakem[kal][~gercek[kal]].mean()
q = hakem[100:].mean()                               # kalan 300 cevapta yalnızca hakem var
print(f"kalibrasyon: kappa {cohen_kappa_score(gercek[kal], hakem[kal]):.3f}, duyarlılık {se:.3f}, özgüllük {sp:.3f}")
print(f"300 cevapta hakemin 'iyi' oranı {q:.3f}, düzeltilmiş tahmin {(q + sp - 1) / (se + sp - 1):.3f}, "
      f"gerçek oran {gercek[100:].mean():.3f}")

# Konum yanlılığı: iki cevap yer değiştirince karar tersine dönmüyorsa hakem sıraya bakıyordur
ilk_tercih = rng.random(300) < 0.62     # A önce verilince A'yı seçme
ters_tercih = rng.random(300) < 0.55    # B önce verilince B'yi seçme
tutarli = np.mean(ilk_tercih != ters_tercih)
print(f"yer değiştirince tutarlı karar oranı {tutarli:.3f}")

# 4) Gecikme: ortalama, medyan ve p95 aynı şeyi söylemez
ilk_token = rng.lognormal(math.log(0.4), 0.3, 5000)          # saniye
cikti_token = rng.lognormal(math.log(250), 0.6, 5000)
gecikme = ilk_token + cikti_token * 0.03                     # token başına 30 ms
print(f"gecikme ortalama {gecikme.mean():.2f} s, medyan {np.median(gecikme):.2f} s, p95 {np.percentile(gecikme, 95):.2f} s")

# 5) Maliyet: milyon token başına örnek fiyat (girdi 3, önbellekten girdi 0,3, çıktı 15 birim)
def maliyet(girdi, cikti, onbellek=0):
    return ((girdi - onbellek) * 3 + onbellek * 0.3 + cikti * 15) / 1e6
print(f"istek başına {maliyet(2000, 400):.4f}, önbellekle {maliyet(2000, 400, 1500):.4f}; "
      f"günde 50 000 istek: {50_000*maliyet(2000, 400):.0f} ve {50_000*maliyet(2000, 400, 1500):.0f}")

# 6) İzleme: günlük "bulunamadı" oranı için p-grafiği; 30. günde dizinden belgeler silindi
gun, n_gun = 50, 500
oran = np.where(np.arange(gun) < 30, 0.08, 0.12)
bulunamadi = rng.binomial(n_gun, oran) / n_gun
p_ort = bulunamadi[:14].mean()                               # ilk iki hafta taban
ust = p_ort + 3 * math.sqrt(p_ort * (1 - p_ort) / n_gun)
alarm = np.where(bulunamadi > ust)[0]
print(f"taban {p_ort:.3f}, üst sınır {ust:.3f}, alarm günleri {alarm.tolist()}")

# 7) Soru konularındaki kayma: PSI (population stability index)
taban = np.array([0.40, 0.30, 0.20, 0.10])    # kargo, iade, ödeme, diğer
bu_hafta = np.array([0.30, 0.25, 0.20, 0.25])
psi = np.sum((bu_hafta - taban) * np.log(bu_hafta / taban))
print(f"PSI {psi:.3f}")

# 8) Tek bir isteğin iz kaydı: sonradan hatayı bulmak için gereken alanlar
kayit = {"istek_id": "r-7f3a", "prompt_surumu": "destek-v14", "model": "ornek-model-2026-10",
         "parametreler": {"temperature": 0.2, "max_tokens": 400},
         "getirilen_parcalar": ["iade-politikasi#3", "kargo-sss#7"],
         "arac_cagrilari": [{"ad": "siparis_durumu", "sure_ms": 180, "durum": "ok"}],
         "token": {"girdi": 2140, "cikti": 312}, "gecikme_ms": {"ilk_token": 420, "toplam": 9800},
         "koruma": {"girdi": "geçti", "cikti": "geçti"}, "kullanici_geri_bildirimi": None}
print(json.dumps(kayit, ensure_ascii=False)[:120] + " ...")
```

Çıktı:

```
n=  100: doğruluk %80 ise ± 7.8 puan
n=  400: doğruluk %80 ise ± 3.9 puan
n= 1068: doğruluk %80 ise ± 2.4 puan
McNemar ki-kare 3.89, p = 0.049, kesin binom p = 0.047
kalibrasyon: kappa 0.719, duyarlılık 0.971, özgüllük 0.700
300 cevapta hakemin 'iyi' oranı 0.757, düzeltilmiş tahmin 0.680, gerçek oran 0.707
yer değiştirince tutarlı karar oranı 0.487
gecikme ortalama 9.46 s, medyan 7.95 s, p95 21.04 s
istek başına 0.0120, önbellekle 0.0080; günde 50 000 istek: 600 ve 398
taban 0.078, üst sınır 0.114, alarm günleri [0, 31, 32, 34, 35, 36, 38, 39, 40, 41, 43, 44, 45, 46, 47, 48, 49]
PSI 0.175
{"istek_id": "r-7f3a", "prompt_surumu": "destek-v14", "model": "ornek-model-2026-10", "parametreler": {"temperature": 0. ...
```

Çıktıdaki sayılar metindeki elle yapılan hesaplarla uyuşuyor, ama iki nokta ayrıca dikkat çekiyor. Birincisi hakem düzeltmesidir: hakem tek başına başarıyı %75,7 ölçerken gerçek oran %70,7'dir; 100 cevaplık kalibrasyon setinden tahmin edilen duyarlılık ve özgüllükle yapılan düzeltme %68,0 verir. Düzeltme yanlılığı büyük ölçüde gidermiştir ama kalibrasyon setinin küçüklüğünden gelen bir belirsizlik taşır; bu yüzden düzeltilmiş tahmin de bir güven aralığıyla raporlanmalıdır. Konum yanlılığı denemesinde ise hakem, iki cevabın yeri değiştirildiğinde yalnızca %48,7 oranında aynı cevabı seçmeye devam etmiştir; kalan kararlarda belirleyici olan içerik değil sıradır ve bu tutarsız kararlar sayılmamalıdır. İkincisi izleme sonucudur: belgelerin silindiği 30. günden sonra ilk alarm 31. günde gelir, ama taban dönemin ilk günü (0. gün) de sınırı aşmıştır. Bu bir yanlış alarmdır ve tek günlük aşımlar yerine "art arda iki gün" gibi ek kuralların neden kullanıldığını gösterir.

**Kısaca:** kod değerlendirme istatistiklerini, hakem düzeltmesini, maliyet ve gecikme hesaplarını ve izleme kurallarını doğrular; hakem düzeltmesinin kendi belirsizliği ve tek günlük yanlış alarmlar pratikte hesaba katılmalıdır.

## Sık görülen sorunlar ve nasıl çözülür?

- **Yeni prompt sürümü testte daha iyi görünüyor ama canlıda şikâyet artıyor.** Değerlendirme seti gerçek trafiği temsil etmiyor olabilir. Seti canlı kayıtlardan seçilen gerçek sorularla ve özellikle başarısız örneklerle büyütün, farkı güven aralığı ve eşleştirilmiş testle değerlendirin ve sürümü önce kanarya ya da A/B testiyle yayına alın.
- **LLM hakemin puanları insan değerlendirmesiyle uyuşmuyor.** Hakemi insan etiketli bir kalibrasyon setinde ölçün, ölçeği ikili ve somut maddelere bölün, karşılaştırmaları iki sırayla yapın, hakemi farklı bir model ailesinden seçin ve ölçülen oranı duyarlılık ile özgüllükle düzeltin.
- **Kod değişmediği hâlde davranış değişti.** Sağlayıcı modeli güncellemiş olabilir. Tarihli model sürümü kullanın, her iz kaydına model sürümünü yazın ve değerlendirme setini düzenli aralıklarla canlı sürüme karşı otomatik çalıştırın.
- **Maliyet beklenenden hızlı büyüyor.** İz kayıtlarından token dağılımını inceleyin: uzun sohbet geçmişleri, gereksiz büyük getirilen parçalar ya da uzun cevaplar en sık nedenlerdir. Önbelleği kullanın, geçmişi özetleyin, max tokens ve cevap uzunluğu talimatıyla çıktıyı sınırlayın, basit istekleri daha küçük bir modele yönlendirin.
- **Ortalama gecikme iyi ama kullanıcılar yavaşlıktan şikâyet ediyor.** Ortalama yerine p95 ve p99'u izleyin, cevapları akış hâlinde gösterin, araç çağrılarını paralelleştirin ve uzun süren istek türlerini iz kayıtlarından bulun.
- **Bir sorun günler sonra kullanıcı şikâyetiyle fark ediliyor.** "Bulunamadı" oranı, filtre tetiklenmesi, geri bildirim ve konu dağılımı için kontrol grafikleri kurun, alarm sınırlarını trafik hacmine göre ayarlayın ve küçük kaymalar için CUSUM ya da EWMA ekleyin.
- **Kayıtlarda kişisel veri birikiyor.** Kayıttan önce kişisel verileri maskeleyin, erişimi rol bazlı sınırlayın ve saklama süresi belirleyin.

**Kısaca:** temsil gücü yüksek bir değerlendirme seti, kalibre edilmiş hakem, sabitlenmiş model sürümü, iz kayıtlarına dayalı maliyet analizi, yüzdelik tabanlı gecikme takibi, istatistiksel alarm kuralları ve maskelenmiş kayıtlar LLMOps sorunlarının çoğunu çözer.

## Kendini sına

<details><summary>1. 250 soruluk bir değerlendirme setinde başarı %72 ölçüldü. %95 güven aralığı yaklaşık nedir?</summary>

$1{,}96\sqrt{0{,}72 \times 0{,}28 / 250} = 0{,}056$; aralık yaklaşık %66,4 ile %77,6 arasıdır.
</details>

<details><summary>2. İki sürüm 300 soruda karşılaştırıldı: A'nın doğru B'nin yanlış bildiği 20, tersi 30 soru var. McNemar istatistiği nedir? B daha iyi denebilir mi?</summary>

$\chi^2 = (|20 - 30| - 1)^2 / 50 = 81/50 = 1{,}62$; 1 serbestlik dereceli ki-kare dağılımında $p \approx 0{,}20$'dir. %5 düzeyinde B'nin daha iyi olduğu söylenemez.
</details>

<details><summary>3. Hakem ile insan 200 cevabın 170'inde aynı kararı vermiş; ikisi de cevapların %80'ine "iyi" demiş. Kappa nedir?</summary>

$p_o = 0{,}85$, $p_e = 0{,}8 \times 0{,}8 + 0{,}2 \times 0{,}2 = 0{,}68$; $\kappa = (0{,}85 - 0{,}68)/(1 - 0{,}68) = 0{,}53$.
</details>

<details><summary>4. Hakemin duyarlılığı 0,90, özgüllüğü 0,80 ve cevapların %70'ine "iyi" diyor. Gerçek başarı oranının düzeltilmiş tahmini nedir?</summary>

$(0{,}70 + 0{,}80 - 1)/(0{,}90 + 0{,}80 - 1) = 0{,}50 / 0{,}70 = 0{,}714$.
</details>

<details><summary>5. Örnek fiyatlarla (girdi 3, önbellek 0,3, çıktı 15 birim / milyon token) 3000 girdi tokenının 2500'ü önbellekten okunan ve 200 çıktı tokenı olan bir isteğin maliyeti nedir?</summary>

$(500 \times 3 + 2500 \times 0{,}3 + 200 \times 15)/10^6 = (1500 + 750 + 3000)/10^6 = 0{,}00525$ birim.
</details>

<details><summary>6. "Bulunamadı" oranının tabanı %5, günlük istek 2000 ise $k = 3$ ile üst kontrol sınırı nedir? Bir gün oran %6,5 çıkarsa ne yaparsınız?</summary>

$0{,}05 + 3\sqrt{0{,}05 \times 0{,}95 / 2000} = 0{,}05 + 0{,}0146 = 0{,}0646$. %6,5 sınırı az da olsa aşar; alarm verilir ve o günün kayıtlarında getirme hattı, dizin ve konu dağılımı incelenir, ertesi gün de sınır aşılırsa sorun büyük olasılıkla gerçektir.
</details>

<details><summary>7. Bir model güncellemesinden sonra cevapların ortalama uzunluğu 250 tokendan 330 tokena çıktı. Token başına 30 ms ile toplam gecikme ve çıktı maliyeti nasıl değişir?</summary>

Gecikme yaklaşık $80 \times 0{,}03 = 2{,}4$ saniye artar; çıktı maliyeti %32 artar, çünkü ikisi de çıktı token sayısıyla doğrusaldır.
</details>

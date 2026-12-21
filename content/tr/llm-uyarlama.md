## Bu konu neden var?

Hazır bir dil modelini kendi işimize uydurmanın üç yolu vardır. [Prompt engineering](#prompt) modelin ağırlıklarına dokunmadan talimat ve örneklerle davranışını seçer. [RAG](#rag) modele soru anında ilgili belgeleri vererek bilmediği bilgiyi sağlar. **Fine-tuning (ince ayar)** ise önceden eğitilmiş bir modelin ağırlıklarını, kendi görevimize ait örneklerle eğitime devam ederek değiştirmektir. İlk ikisi modeli olduğu gibi kullanır; fine-tuning modelin kendisini değiştirir. Bu yüzden en güçlü ama en pahalı ve geri alınması en zor yoldur.

Fine-tuning'in birkaç türü vardır. **Supervised fine-tuning (SFT)**, modele girdi ve istenen çıktı çiftleri gösterilerek yapılan eğitimdir; bir talimat modelinin üslubunu, çıktı biçimini ya da belirli bir görevi öğretmek için kullanılır. **Preference tuning**, modele aynı soruya verilmiş iyi ve kötü iki cevap gösterilerek iyi olanı tercih etmesinin öğretilmesidir (RLHF, DPO). **Continued pretraining**, modelin ham alan metinleriyle (örneğin hukuk ya da tıp metinleri) ön eğitim hedefiyle eğitilmeye devam etmesidir. Bu sayfa önce hangi yolun ne zaman seçileceğini tartışır, sonra tam fine-tuning'in bellek maliyetini türetir, LoRA'nın matematiğini ve neden işe yaradığını açıklar, QLoRA ve diğer parametre verimli yöntemlere değinir, eğitim verisinin nasıl hazırlanacağını ve sonuçların nasıl değerlendirileceğini anlatır.

**Kısaca:** fine-tuning, önceden eğitilmiş bir modelin ağırlıklarını kendi örneklerimizle eğitmeye devam ederek değiştirmektir; prompt ve RAG'den daha güçlü ama daha pahalı ve geri alması daha zor bir yoldur.

## Prompting, RAG ya da fine-tuning: hangisi ne zaman?

Doğru yolu seçmenin anahtarı, sorunun kaynağını ayırt etmektir. Model gerekli **bilgiye** sahip değilse (şirketin güncel ürün listesi, iç belgeler, dün değişen bir kural) sorun bilgi eksikliğidir ve RAG'in işidir; bilgiyi ağırlıklara gömmek hem güncellemeyi zorlaştırır hem de modelin bilgiyi uydurma (hallucination) eğilimini azaltmaz. Model bilgiye sahip ama istenen **davranışı** göstermiyorsa (belirli bir üslup, katı bir çıktı biçimi, şirkete özgü bir sınıflandırma, çok uzun bir talimatın her istekte tekrarlanması) sorun davranıştır ve fine-tuning'in işidir. Sorun yalnızca talimatın belirsizliğiyse prompt yeterlidir.

| Yol | Neyi değiştirir? | Fayda | Bedel ya da risk | Tipik kullanım |
|---|---|---|---|---|
| Prompt engineering | Koşul metnini | Ucuz, hızlı, geri alınabilir | Uzun prompt her istekte token maliyeti; sınırlı kontrol | Çoğu görevin başlangıç noktası |
| RAG | Modele verilen bilgiyi | Güncel ve kaynaklı bilgi; ağırlıklara dokunmaz | Arama altyapısı; arama kötüyse cevap da kötü | Belgelere dayalı soru-cevap, destek asistanı |
| Fine-tuning (SFT, LoRA) | Ağırlıkları | Tutarlı biçim ve üslup, kısa prompt, küçük modelle büyük modelin işini yapmak | Veri hazırlama emeği, eğitim maliyeti, unutma, her temel model değişikliğinde yeniden eğitim | Sınıflandırma, bilgi çıkarma, üslup, düşük gecikmeli sistemler |
| Preference tuning (DPO) | Ağırlıkları, tercih yönünde | Cevap kalitesini ve güvenliği insan tercihine yaklaştırır | Tercih verisi pahalı; ödül istismarı (reward hacking) | Sohbet asistanlarının hizalanması |

Karar sırası şöyle bir akışla özetlenebilir:

```mermaid
flowchart TD
    S["Model istenen sonucu vermiyor"] --> Q1{"Talimat açık ve ölçülmüş mü?"}
    Q1 -- Hayır --> P["Prompt'u iyileştir, test setinde ölç"]
    Q1 -- Evet --> Q2{"Eksik olan bilgi mi?"}
    Q2 -- Evet --> R["RAG: belgeleri soru anında ver"]
    Q2 -- Hayır --> Q3{"Eksik olan davranış, biçim ya da üslup mu?"}
    Q3 -- Evet --> F["Fine-tuning: SFT, LoRA"]
    Q3 -- "İki cevaptan iyisini seçmek" --> D["Preference tuning: DPO"]
```

Bu yollar birbirini dışlamaz. Yaygın bir mimari, cevap biçimini öğrenmiş küçük bir fine-tuned modeli RAG ile birleştirmektir. Pratik sıra yine en ucuzdan başlamaktır: önce prompt, sonra RAG, en son fine-tuning; ve her adımda aynı test setiyle ölçmek.

**Kısaca:** eksik olan bilgiyse RAG, eksik olan davranışsa fine-tuning, belirsiz olan talimatsa prompt seçilir; yollar birleştirilebilir ve en ucuzundan başlanır.

## Tam fine-tuning neden pahalı?

Tam fine-tuning'de modelin bütün parametreleri güncellenir. Bellek ihtiyacını parametre başına bayt sayısıyla hesaplayabiliriz. Yaygın karma hassasiyetli (mixed precision) eğitimde ve Adam optimizer'ıyla her parametre için şunlar tutulur:

| Tutulan değer | Biçim | Parametre başına bayt |
|---|---|---|
| Ağırlık | bf16 | 2 |
| Gradyan | bf16 | 2 |
| Adam'ın birinci ve ikinci moment tahminleri ($m$, $v$) | fp32 | 8 |
| Ağırlıkların fp32 ana kopyası | fp32 | 4 |
| Toplam | | 16 |

$\Phi$ parametreli bir model için tam fine-tuning, aktivasyonlar hariç yaklaşık $16\,\Phi$ bayt bellek ister. 7 milyar parametreli bir model 112 GB, 70 milyarlık bir model 1.120 GB ister; bu, tek bir GPU'nun belleğinin çok üstündedir. Üstelik eğitilen her görev için modelin tam bir kopyası saklanmalıdır.

**Kısaca:** Adam ile karma hassasiyetli eğitimde her parametre yaklaşık 16 bayt bellek ister; bu yüzden tam fine-tuning büyük modellerde birden çok GPU ve görev başına modelin tam bir kopyasını gerektirir.

## LoRA: düşük ranklı güncelleme

**LoRA (Low-Rank Adaptation)**, Hu ve arkadaşlarının (2021) önerdiği, modelin ağırlıklarını dondurup her ağırlık matrisine öğrenilebilen düşük ranklı bir düzeltme ekleyen yöntemdir. Bir katmanın ağırlık matrisi $W_0 \in \mathbb{R}^{d \times k}$ olsun. Tam fine-tuning bu matrisi $W_0 + \Delta W$'ye çevirir ve $\Delta W$'nin $d \cdot k$ elemanının hepsini öğrenir. LoRA ise $\Delta W$'yi iki ince matrisin çarpımı olarak yazar:

$$
h = W_0 x + \Delta W x = W_0 x + \frac{\alpha}{r} B A x, \qquad B \in \mathbb{R}^{d \times r},\; A \in \mathbb{R}^{r \times k},\; r \ll \min(d, k)
$$

Terimler:
- $x$: katmana giren vektör; $h$: katmanın çıktısı.
- $W_0$: önceden eğitilmiş, eğitim boyunca dondurulan ağırlık matrisi.
- $\Delta W = \frac{\alpha}{r} B A$: öğrenilen düzeltme; rankı en çok $r$'dir.
- $B$, $A$: öğrenilen iki matris; $A$ girdiyi $r$ boyuta indirir, $B$ geri $d$ boyuta çıkarır.
- $r$: LoRA rankı; düzeltmenin kaç bağımsız yönde değişebileceğini belirler.
- $\alpha$: ölçek katsayısı; $\alpha/r$ ile çarpmak, $r$ değiştiğinde öğrenme hızının yeniden ayarlanmasını büyük ölçüde gereksiz kılar.

Aşağıdaki şema bir katmanda LoRA'nın nasıl çalıştığını gösterir: girdi iki yoldan geçer, donmuş ağırlık yolu ve öğrenilen dar yol; çıktılar toplanır.

```mermaid
flowchart LR
    X["girdi x (k boyutlu)"] --> W0["W0: donmuş, d × k"]
    X --> A["A: öğrenilir, r × k (boyutu r'ye indirir)"]
    A --> B["B: öğrenilir, d × r (boyutu d'ye çıkarır), sıfırla başlar"]
    W0 --> P(("+"))
    B -- "× α/r" --> P
    P --> H["çıktı h (d boyutlu)"]
```

Öğrenilen parametre sayısı $d \cdot k$ yerine $r(d + k)$ olur. Bir transformer katmanındaki $4096 \times 4096$ boyutlu bir attention matrisi için:

| Rank, $r$ | LoRA parametresi, $r(d+k)$ | Tam matris, $d k$ | Oran |
|---|---|---|---|
| 1 | 8.192 | 16.777.216 | %0,049 |
| 8 | 65.536 | 16.777.216 | %0,391 |
| 64 | 524.288 | 16.777.216 | %3,125 |

Eğitim başında $B$ sıfır, $A$ küçük rastgele değerlerle başlatılır. Böylece $\Delta W = 0$ olur ve model ilk adımda temel modelle tıpatıp aynıdır; eğitim temel modelin davranışından başlayıp onu yavaş yavaş değiştirir. Gradyanlar zincir kuralıyla yalnızca $B$ ve $A$ için hesaplanır: $g = \partial L / \partial h$ olmak üzere $\partial L / \partial B = \frac{\alpha}{r}\, g\, (A x)^{\top}$ ve $\partial L / \partial A = \frac{\alpha}{r}\, B^{\top} g\, x^{\top}$'dir. $W_0$ için gradyan tutulmadığından Adam'ın momentleri de yalnızca küçük matrisler için saklanır; bellekte 16 baytlık maliyet yalnızca öğrenilen parametrelere düşer, dondurulmuş ağırlıklar 2 bayt (bf16) yer kaplar.

Eğitim bittikten sonra $W = W_0 + \frac{\alpha}{r} B A$ hesaplanıp tek bir matrise birleştirilebilir (merge). Bu durumda çıkarım (inference) sırasında hiçbir ek hesap ya da gecikme yoktur. Birleştirmeden saklanırsa tek bir temel model üzerinde farklı görevler için yalnızca birkaç megabaytlık farklı adaptörler taşınabilir ve istek başına değiştirilebilir.

**Kısaca:** LoRA ağırlıkları dondurur ve her matrise rankı en çok $r$ olan bir $BA$ düzeltmesi ekler; öğrenilen parametre sayısı $dk$'dan $r(d+k)$'ya iner, $B = 0$ başlangıcı eğitimi temel modelden başlatır ve eğitim sonunda düzeltme ağırlıklara birleştirilerek ek gecikme olmadan kullanılır.

### Düşük rank neden yeterli?

LoRA'nın dayandığı varsayım, fine-tuning sırasında ağırlıklarda gereken değişikliğin düşük ranklı olduğudur. Bunun iki gerekçesi vardır. Aghajanyan ve arkadaşları (2021) önceden eğitilmiş modellerin bir görevi öğrenmek için gereken **intrinsic dimension (içsel boyut)** değerinin, parametre sayısına göre çok küçük olduğunu gösterdi: milyonlarca parametreli bir modeli birkaç yüz boyutlu rastgele bir alt uzayda eğitmek bile tam eğitimin performansının büyük kısmına ulaşabilir. İkincisi, ön eğitim modele genel temsilleri zaten öğretmiştir; bir görevi öğrenmek bu temsillerin birkaç yönde yeniden ağırlıklandırılmasıdır, yeni temsiller kurmak değildir.

Düşük ranklı yaklaşımın ne kadar kayıp getirdiğini **Eckart–Young teoremi** söyler: bir matrisin rankı en çok $r$ olan en iyi yaklaşımı, tekil değer ayrışımında (SVD) en büyük $r$ tekil değeri tutup diğerlerini sıfırlamakla elde edilir ve hatası atılan tekil değerlerle belirlenir:

$$
\min_{\operatorname{rank}(M) \le r} \lVert \Delta W - M \rVert_F^2 = \sum_{i > r} \sigma_i^2
$$

Terimler:
- $\Delta W$: yaklaşılan matris, burada istenen ağırlık değişikliği.
- $M$: rankı en çok $r$ olan herhangi bir matris; LoRA'nın $BA$ çarpımı bu kümeye aittir.
- $\lVert \cdot \rVert_F$: Frobenius normu, bütün elemanların karelerinin toplamının karekökü.
- $\sigma_i$: $\Delta W$'nin büyükten küçüğe sıralanmış tekil değerleri; $\sigma_i^2$ o yöndeki "enerji"dir.

Yani LoRA'nın ulaşabileceği en iyi sonuç, gereken değişikliğin tekil değerlerinin ne kadar hızlı azaldığına bağlıdır. Tekil değerler hızlı azalıyorsa küçük bir $r$ değişikliğin neredeyse tamamını yakalar.

**Çözümlü örnek.** Kodla $64 \times 64$ boyutlu bir $\Delta W$ ürettik: gerçek rankı 4 olan bir matrise küçük gürültü eklendi. Sonra iki şey yaptık: SVD ile her $r$ için Eckart–Young sınırını hesapladık ve donmuş bir $W_0$ üzerinde yalnızca $B$ ile $A$'yı gradyan inişiyle eğiterek LoRA'nın gerçekte ne kadar yaklaştığını ölçtük.

| Rank, $r$ | SVD ile yakalanan enerji | Eckart–Young göreli hatası | Eğitilmiş LoRA'nın göreli hatası |
|---|---|---|---|
| 1 | 0,4678 | 0,7295 | 0,7300 |
| 2 | 0,6802 | 0,5655 | 0,5638 |
| 4 | 0,9995 | 0,0226 | 0,0225 |
| 8 | 0,9996 | 0,0199 | 0,0198 |

Eğitilen LoRA her rankta teorik sınıra ulaştı. Rank gerçek değişikliğin rankından (4) küçükken hata büyüktür, 4'e ulaştığında hata gürültü düzeyine iner ve 8'e çıkmak neredeyse hiçbir şey kazandırmaz. Gerçek modellerde de benzer bir tablo görülür: birçok görevde $r = 8$ ile 16 arası yeterlidir, ama görev temel modelin bilmediği yeni bilgi ya da beceri gerektiriyorsa gereken değişiklik düşük ranklı değildir ve LoRA tam fine-tuning'in gerisinde kalır.

**Kısaca:** önceden eğitilmiş modellerde bir görevin gerektirdiği ağırlık değişikliği genellikle düşük ranklıdır; Eckart–Young teoremine göre rank-$r$ bir düzeltmenin kaybı atılan tekil değerlerin enerjisidir ve LoRA bu sınıra ulaşabilir.

### LoRA'yı uygularken verilen kararlar

**Hangi matrislere eklenir?** Hu ve arkadaşları yalnızca attention'ın query ve value matrislerine eklemenin yeterli olduğunu bildirdi; sonraki çalışmalar (QLoRA dahil) bütün doğrusal katmanlara (attention ve MLP) eklemenin daha iyi sonuç verdiğini gösterdi. Bütün katmanlara eklemek parametre sayısını artırır ama hâlâ modelin yüzde birinin altında kalır.

**Rank ve $\alpha$.** $r$ 8 ile 64 arasında, $\alpha$ çoğunlukla $r$'nin bir ya da iki katı seçilir. Rankı büyütmek ifade gücünü artırır ama küçük veri setlerinde aşırı uydurma riskini de artırır. **Öğrenme hızı** LoRA'da tam fine-tuning'e göre genellikle 10 kat kadar daha yüksek seçilir, çünkü yalnızca küçük matrisler eğitilir ve $B = 0$ başlangıcı güncellemeleri küçük tutar.

**Kısaca:** LoRA genellikle bütün doğrusal katmanlara, 8 ile 64 arası bir rankla ve tam fine-tuning'den daha yüksek bir öğrenme hızıyla uygulanır.

## QLoRA ve diğer parametre verimli yöntemler

**QLoRA** (Dettmers ve ark., 2023), dondurulmuş temel modeli 4 bit'e sıkıştırıp (quantization) LoRA adaptörlerini onun üzerinde eğitir. Temel ağırlıklar NF4 (4-bit NormalFloat) adlı, normal dağılımlı ağırlıklar için tasarlanmış bir biçimde saklanır; ileri ve geri geçişte gerektiği anda bf16'ya açılır. Gradyanlar dondurulmuş 4 bitlik ağırlıklardan geçerek yalnızca LoRA matrislerine ulaşır. Bellek ihtiyacını parametre başına bayt sayısıyla karşılaştıralım; burada öğrenilen LoRA parametrelerinin modelin %0,5'i olduğunu varsayıyoruz ve aktivasyonları dahil etmiyoruz:

| Model | Tam fine-tuning, $16\Phi$ | LoRA, $2\Phi + 16 \cdot 0{,}005\,\Phi$ | QLoRA, $0{,}5\Phi + 16 \cdot 0{,}005\,\Phi$ |
|---|---|---|---|
| 1 milyar | 16 GB | 2,1 GB | 0,6 GB |
| 7 milyar | 112 GB | 14,6 GB | 4,1 GB |
| 70 milyar | 1.120 GB | 145,6 GB | 40,6 GB |

QLoRA sayesinde 7 milyarlık bir model tek bir tüketici GPU'sunda, 70 milyarlık bir model tek bir 48 ya da 80 GB'lık GPU'da fine-tune edilebilir. Bedeli, ağırlıkların her adımda açılmasından gelen yavaşlama ve 4 bitlik sıkıştırmanın getirdiği küçük bir doğruluk kaybıdır.

LoRA'nın dışında başka parametre verimli yöntemler (PEFT, parameter-efficient fine-tuning) de vardır. **Adapter**'lar katmanların arasına küçük, öğrenilebilir ara ağlar ekler; LoRA'dan farklı olarak birleştirilemezler ve çıkarımda ek gecikme getirirler. **Prefix tuning** ve **prompt tuning** her katmanın ya da girdinin başına öğrenilebilen sanal token vektörleri ekler; çok az parametre öğrenirler ama büyük modellerde ve karmaşık görevlerde LoRA'nın gerisinde kalırlar. **DoRA**, ağırlık güncellemesini büyüklük ve yön olarak ikiye ayırıp yönü LoRA ile öğrenir ve bazı görevlerde LoRA'yı geçer.

**Kısaca:** QLoRA temel modeli 4 bit'e sıkıştırıp LoRA'yı onun üzerinde eğiterek belleği bir kez daha birkaç kat düşürür; adapter'lar, prefix tuning ve DoRA diğer parametre verimli seçeneklerdir.

## Eğitim verisini hazırlamak

Fine-tuning'in başarısını en çok verinin kalitesi belirler. Zhou ve arkadaşlarının (2023) LIMA çalışması, özenle seçilmiş yalnızca 1.000 örnekle eğitilen bir modelin çok daha büyük veri setleriyle eğitilmiş modellerle yarışabildiğini gösterdi; bu, SFT'nin modele yeni bilgi değil, zaten bildiklerini hangi biçimde sunacağını öğrettiği görüşünü destekler. Verinin hazırlanmasında şu adımlar önemlidir:

1. **Biçim.** Örnekler, modelin çıkarımda göreceği chat template ile aynı biçimde hazırlanmalıdır; system message, kullanıcı mesajı ve beklenen cevap ayrı rollerde durur. Eğitim ve kullanım biçimi arasındaki her fark performansı düşürür.
2. **Kayıp maskeleme.** Kayıp yalnızca modelin üretmesi gereken cevap token'ları üzerinden hesaplanır; prompt token'ları maskelenir. Aksi halde model kullanıcının sorusunu da taklit etmeyi öğrenir.
3. **Kalite ve çeşitlilik.** Hatalı, çelişkili ya da tekrarlanan örnekler ayıklanmalıdır; model hataları da öğrenir. Örnekler gerçek kullanımın dağılımını ve zor durumları kapsamalıdır.
4. **Eğitim, doğrulama ve test ayrımı.** Doğrulama seti aşırı uydurmayı izlemek, test seti son değerlendirme için ayrılır; aynı ya da çok benzer örnekler iki sete birden düşmemelidir.
5. **Miktar ve epoch.** Sınıflandırma ya da bilgi çıkarma gibi dar görevlerde birkaç yüz ile birkaç bin örnek çoğu zaman yeterlidir; genellikle 1 ile 3 epoch eğitilir, daha fazlası ezberlemeye yol açar.

**Catastrophic forgetting (felaket unutma)**, bir modelin yeni bir görevde eğitilirken önceden bildiği becerileri kaybetmesidir. Dar bir veriyle uzun süre eğitilen bir model genel sohbet, kod ya da akıl yürütme yeteneğini kaybedebilir. Biderman ve arkadaşları (2024) LoRA'nın tam fine-tuning'e göre hem daha az öğrendiğini hem de daha az unuttuğunu gösterdi; bu, LoRA'nın küçük ve düşük ranklı güncellemesinin bir sonucudur. Unutmayı izlemek için test setinin yanına modelin genel yeteneklerini ölçen küçük bir set eklenir; gerekirse eğitim verisine genel amaçlı örnekler karıştırılır.

**Kısaca:** fine-tuning verisi kullanımdaki chat template ile aynı biçimde, prompt token'ları maskelenerek, az ama temiz ve çeşitli örneklerle hazırlanır; eğitim birkaç epoch ile sınırlanır ve unutma genel yetenekleri ölçen ayrı bir setle izlenir.

## Preference tuning: DPO

SFT modele tek bir doğru cevabı taklit etmeyi öğretir. Birçok görevde ise tek bir doğru cevap yoktur, ama iki cevaptan hangisinin daha iyi olduğunu söylemek kolaydır. Klasik **RLHF**, bu tercihlerden bir ödül modeli eğitip modeli pekiştirmeli öğrenmeyle (PPO) bu ödülü artıracak biçimde günceller; güçlü ama karmaşık ve kararsız bir süreçtir. **DPO (Direct Preference Optimization)** (Rafailov ve ark., 2023), ödül modeli kurmadan tercih çiftlerinden doğrudan bir sınıflandırma kaybıyla eğitir:

$$
\mathcal{L}_{\text{DPO}} = -\log \sigma\!\left( \beta \log \frac{\pi_\theta(y_w \mid x)}{\pi_{\text{ref}}(y_w \mid x)} - \beta \log \frac{\pi_\theta(y_l \mid x)}{\pi_{\text{ref}}(y_l \mid x)} \right)
$$

Terimler:
- $x$: prompt; $y_w$: tercih edilen cevap; $y_l$: tercih edilmeyen cevap.
- $\pi_\theta$: eğitilen model; $\pi_{\text{ref}}$: başlangıçtaki (genellikle SFT sonrası) dondurulmuş model.
- $\log \frac{\pi_\theta}{\pi_{\text{ref}}}$: eğitilen modelin bir cevaba başlangıç modeline göre ne kadar fazla olasılık verdiği.
- $\beta$: modelin başlangıç modelinden ne kadar uzaklaşabileceğini ayarlayan katsayı; küçük $\beta$ daha büyük değişikliğe izin verir.
- $\sigma$: lojistik fonksiyon.

Kayıp, tercih edilen cevabın olasılığını başlangıç modeline göre artırıp tercih edilmeyeninkini azalttıkça küçülür. Bu biçim, RLHF'nin "ödülü en üst düzeye çıkar ama başlangıç modelinden fazla uzaklaşma" hedefinin kapalı biçimli çözümünden türetilir. DPO da LoRA ile birlikte uygulanabilir.

**Kısaca:** preference tuning tek bir doğru cevap yerine iki cevaptan hangisinin daha iyi olduğunu öğretir; DPO bunu ödül modeli kurmadan, tercih edilen cevabın göreli olasılığını artıran bir sınıflandırma kaybıyla yapar.

## Sonucu değerlendirmek ve yorumlamak

Fine-tuning'in işe yarayıp yaramadığı yalnızca eğitim kaybına bakılarak anlaşılamaz. Eğitim kaybının düşmesi modelin eğitim örneklerini taklit ettiğini gösterir; doğrulama kaybı bir noktadan sonra yükselmeye başlıyorsa model ezberlemeye başlamıştır ve eğitim orada durdurulmalıdır. Asıl ölçü, görevin metriğinin ayrılmış test setinde temel modele ve iyi bir prompt'la çalışan temel modele göre karşılaştırılmasıdır. Fine-tuned model ancak iyi bir prompt'un ulaşamadığı bir sonuca ulaşıyorsa ya da aynı sonuca daha küçük bir modelle, daha kısa prompt'la veya daha düşük maliyetle ulaşıyorsa eğitim maliyetini haklı çıkarır. Karşılaştırma aynı sorular üzerinde yapıldığı için eşleştirilmiş testler kullanılır; ayrıntılar [LLMOps](#llmops) sayfasındadır.

**Kısaca:** eğitim kaybı değil, ayrılmış test setinde görev metriği ve genel yetenekler ölçülür; fine-tuned model iyi bir prompt'tan daha iyi ya da daha ucuz değilse eğitim maliyetine değmez.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| LoRA tam fine-tuning kadar iyi mi? | Hu ve ark. (2021) ve Dettmers ve ark. (2023) LoRA'nın tam fine-tuning'e eşit sonuç verdiğini bildirir; Biderman ve ark. (2024) kod ve matematik gibi yeni beceri gerektiren alanlarda LoRA'nın geride kaldığını, ama daha az unuttuğunu gösterir. | Biçim ve üslup için LoRA yeterlidir; yeni beceri ya da çok veri varsa tam fine-tuning'i de deneyin. |
| Fine-tuning bilgi öğretir mi? | LIMA çalışması ve birçok uygulayıcı SFT'nin yeni bilgi değil biçim öğrettiğini savunur; Gekhman ve ark. (2024) yeni bilgiyle fine-tuning'in yavaş öğrenildiğini ve uydurmayı artırabildiğini bulur. Continued pretraining ile alan bilgisi eklemenin mümkün olduğunu gösteren çalışmalar da vardır. | Güncel ya da kurum içi bilgi için RAG'i tercih edin; alan dilini öğretmek için continued pretraining'i ayrıca değerlendirin. |
| LoRA hangi katmanlara? | Orijinal makale query ve value matrislerini önerir; QLoRA ve sonraki çalışmalar bütün doğrusal katmanları önerir. | Bütün doğrusal katmanlarla başlayın; bellek darsa query ve value ile sınırlayın. |
| Rank seçimi | Bazı kaynaklar $r = 8$'in neredeyse her zaman yeterli olduğunu, bazıları büyük veri setlerinde 64 ve üstünün gerektiğini söyler. | Doğrulama setinde birkaç rank deneyin; veri büyüdükçe rankı artırın. |
| RLHF ve DPO | DPO daha basit ve kararlı olduğu için yaygınlaştı; bazı çalışmalar (Xu ve ark., 2024) iyi ayarlanmış PPO'nun hâlâ daha iyi sonuç verebildiğini gösterir. | Çoğu uygulamada DPO ile başlayın; çok büyük ölçekte RLHF de değerlendirilebilir. |

**Kısaca:** kaynaklar LoRA'nın tam fine-tuning'e eşitliğinde, fine-tuning'in bilgi öğretip öğretmediğinde, LoRA'nın hangi katmanlara ve hangi rankla uygulanacağında ve DPO ile RLHF arasındaki farkta ayrışır.

Kaynaklar: Hu ve ark., "LoRA: Low-Rank Adaptation of Large Language Models" (ICLR 2022); Aghajanyan ve ark., "Intrinsic Dimensionality Explains the Effectiveness of Language Model Fine-Tuning" (ACL 2021); Dettmers ve ark., "QLoRA" (NeurIPS 2023); Zhou ve ark., "LIMA: Less Is More for Alignment" (2023); Biderman ve ark., "LoRA Learns Less and Forgets Less" (TMLR 2024); Rafailov ve ark., "Direct Preference Optimization" (NeurIPS 2023); Gekhman ve ark., "Does Fine-Tuning LLMs on New Knowledge Encourage Hallucinations?" (2024); Liu ve ark., "DoRA" (ICML 2024); Eckart ve Young (1936); Hugging Face PEFT belgeleri.

## Simülasyon: rank ne kadar olmalı?

Simülasyonda fine-tuning'in gerektirdiği ağırlık değişikliğinin ne kadar düşük ranklı olduğunu (tekil değerlerin azalma hızı), LoRA rankını, gizli boyutu ve model boyutunu değiştirerek yakalanan enerjiyi, kalan hatayı, öğrenilen parametre sayısını ve üç yöntemin bellek ihtiyacını görebilirsin.

<!-- sim -->

Denemeye değer birkaç şey:

- Varsayılan ayarlarda (7 milyar parametre, $d = 4096$, hızlı azalan tekil değerler) rank 8 değişikliğin enerjisinin %97,7'sini yakalar ve matris başına 65.536 parametre, yani tam matrisin %0,391'ini öğrenir. Rank 2'de yakalanan enerji %62,6'ya düşer; rank 16'da %99,7'ye, rank 32'de %99,8'e çıkar. 16'dan sonra rankı artırmak neredeyse hiçbir şey kazandırmaz.
- Azalma hızını 40'a çıkarınca (görev çok yönlü ve yeni bir değişiklik gerektiriyor) rank 8 enerjinin yalnızca %32,7'sini yakalar; rank 64'te bile %95,6'da kalır. LoRA'nın yeni beceri gerektiren görevlerde tam fine-tuning'in gerisinde kalmasının nedeni budur.
- Bellek göstergesi 7 milyarlık model için tam fine-tuning'de 112 GB, rank 8 LoRA'da 14,4 GB, QLoRA'da 3,9 GB'tır. Belleğin büyük kısmı dondurulmuş temel ağırlıklardır; rankı 64'e çıkarmak LoRA'yı yalnızca 17,5 GB'a taşır. 70 milyarlık modelde rakamlar 1.120, 148,8 ve 43,8 GB olur.

Simülasyondaki bellek değerleri, öğrenilen parametre payını rank ve gizli boyuttan ($2r/d$) hesapladığı için yukarıdaki tabloda varsayılan %0,5'lik paydan biraz farklıdır.

**Kısaca:** gereken değişiklik düşük ranklıysa küçük bir rank onun neredeyse tamamını yakalar ve rankı büyütmek kazandırmaz; değişiklik çok yönlüyse büyük ranklar bile yetmez. Bellekte asıl yükü temel ağırlıklar taşır ve QLoRA bunu küçültür.

## Python ile

Aşağıdaki kod yalnızca sayfadaki sayıları doğrular ve gerçek bir dil modeli kullanmaz. Bellek tablosunu ve LoRA parametre sayılarını hesaplar, Eckart–Young sınırını SVD ile bulur ve donmuş bir doğrusal katman üzerinde yalnızca $B$ ile $A$ matrislerini gradyan inişiyle eğiterek LoRA'nın bu sınıra ulaştığını gösterir.

```python
import numpy as np, pandas as pd

rng = np.random.default_rng(0)

# 1) Tam fine-tuning'in bellek ihtiyacı (karma hassasiyet + Adam): parametre başına bayt
bayt = {"agirlik_bf16": 2, "gradyan_bf16": 2, "adam_m_v_fp32": 8, "ana_kopya_fp32": 4}
print("parametre başına bayt:", sum(bayt.values()))
print(pd.DataFrame([{"model": f"{n}B", "tam_ft_GB": n * 16, "lora_GB": round(n * 2 + n * 0.005 * 16, 1),
                     "qlora_GB": round(n * 0.5 + n * 0.005 * 16, 1)} for n in [1, 7, 70]]).to_string(index=False))

# 2) LoRA parametre sayısı: W (d x k) yerine B (d x r) ve A (r x k)
d = k = 4096
print(pd.DataFrame([{"r": r, "lora_param": r * (d + k), "tam_param": d * k,
                     "oran_%": round(100 * r * (d + k) / (d * k), 3)} for r in [1, 8, 64]]).to_string(index=False))

# 3) Eckart-Young: rank-r en iyi yaklaşımın hatası, atılan tekil değerlerin karelerinin toplamıdır
n, gercek_rank = 64, 4
dW = rng.normal(size=(n, gercek_rank)) @ rng.normal(size=(gercek_rank, n)) + 0.05 * rng.normal(size=(n, n))
U, s, Vt = np.linalg.svd(dW)
toplam = (s**2).sum()
print(pd.DataFrame([{"r": r, "yakalanan_enerji": round((s[:r]**2).sum() / toplam, 4),
                     "goreli_hata_fro": round(np.sqrt((s[r:]**2).sum() / toplam), 4)} for r in [1, 2, 4, 8]]).to_string(index=False))

# 4) Küçük bir LoRA eğitimi: W0 donmuş, yalnızca B ve A gradyan inişiyle öğreniliyor
X = rng.normal(size=(2000, n))
W0 = rng.normal(size=(n, n)) / np.sqrt(n)
Y = X @ (W0 + dW).T
def lora_egit(r, adim=3000, lr=0.01):
    A = rng.normal(size=(r, n)) * 0.1; B = np.zeros((n, r))       # B = 0: başlangıçta model = temel model
    for _ in range(adim):
        H = X @ A.T                                                 # (N, r)
        E = X @ W0.T + H @ B.T - Y                                  # hata
        gB = E.T @ H / len(X); gA = (E @ B).T @ X / len(X)
        B -= lr * gB; A -= lr * gA
    E = X @ (W0 + B @ A).T - Y
    return np.sqrt((E**2).mean() / (Y - X @ W0.T).var())
print(pd.DataFrame([{"r": r, "egitim_sonrasi_goreli_hata": round(lora_egit(r), 4)} for r in [1, 2, 4, 8]]).to_string(index=False))
```

Çıktı:

```
parametre başına bayt: 16
model  tam_ft_GB  lora_GB  qlora_GB
   1B         16      2.1       0.6
   7B        112     14.6       4.1
  70B       1120    145.6      40.6
 r  lora_param  tam_param  oran_%
 1        8192   16777216   0.049
 8       65536   16777216   0.391
64      524288   16777216   3.125
 r  yakalanan_enerji  goreli_hata_fro
 1            0.4678           0.7295
 2            0.6802           0.5655
 4            0.9995           0.0226
 8            0.9996           0.0199
 r  egitim_sonrasi_goreli_hata
 1                      0.7300
 2                      0.5638
 4                      0.0225
 8                      0.0198
```

Çıktının en önemli satırları son iki tablodur: SVD ile hesaplanan teorik en iyi hata (0,7295; 0,5655; 0,0226; 0,0199) ile eğitilen LoRA'nın hatası (0,7300; 0,5638; 0,0225; 0,0198) her rankta neredeyse aynıdır. Gradyan inişi, $B = 0$ başlangıcından başlayarak düşük ranklı en iyi çözümü bulur. Rank 2'de eğitilen modelin hatasının SVD sınırından biraz küçük çıkması, sınırın bütün girdi yönlerini eşit sayan Frobenius normuyla, eğitimin ise sonlu bir örnekle hesaplanmasından gelir.

**Kısaca:** kod, LoRA'nın donmuş bir katman üzerinde eğitildiğinde Eckart–Young teoreminin verdiği en iyi düşük ranklı yaklaşıma ulaştığını ve rank gerçek değişikliğin rankına ulaşınca hatanın gürültü düzeyine indiğini doğrular.

## Sık görülen sorunlar ve nasıl çözülür?

- **Eğitim kaybı düşüyor ama test sonuçları kötüleşiyor.** Model eğitim örneklerini ezberliyor. Epoch sayısını azaltın, doğrulama kaybı yükselmeye başladığında durdurun, rankı ya da öğrenme hızını düşürün ve veriyi çeşitlendirin.
- **Fine-tuned model genel sorulara eskisinden kötü cevap veriyor.** Catastrophic forgetting oluyor. Eğitim verisine genel amaçlı örnekler karıştırın, daha az epoch eğitin, tam fine-tuning yerine LoRA kullanın ve genel yetenekleri ayrı bir sette izleyin.
- **Model yeni bilgileri öğrenmiyor ya da uyduruyor.** Fine-tuning yeni bilgiyi yavaş ve güvenilmez biçimde öğretir. Güncel ve kurum içi bilgiyi RAG ile verin; fine-tuning'i biçim ve davranış için kullanın.
- **Eğitimde çok iyi olan model kullanımda tuhaf cevaplar veriyor.** Eğitim ve kullanım biçimi uyuşmuyor. Örnekleri modelin chat template'iyle hazırlayın, aynı system message'ı kullanın ve prompt token'larını kayıptan maskeleyin.
- **GPU belleği yetmiyor.** Tam fine-tuning'den LoRA'ya, LoRA'dan QLoRA'ya geçin; batch boyutunu küçültüp gradient accumulation kullanın, gradient checkpointing ile aktivasyon belleğini azaltın ve dizi uzunluğunu kısaltın.
- **LoRA ile sonuç tam fine-tuning'in gerisinde.** Rank çok küçük ya da LoRA yalnızca birkaç katmanda. Bütün doğrusal katmanlara ekleyin, rankı artırın, öğrenme hızını yeniden ayarlayın; görev gerçekten yeni beceri gerektiriyorsa tam fine-tuning'i deneyin.
- **Temel model güncellendi ve adaptör artık işe yaramıyor.** Adaptörler eğitildikleri temel modele bağlıdır. Yeni temel modelle yeniden eğitin; bunun için veri hazırlama ve eğitim adımlarını tekrarlanabilir bir iş hattı olarak saklayın.

**Kısaca:** erken durdurma, veri çeşitliliği, LoRA ve genel amaçlı örneklerle unutmayı izleme, bilgi için RAG, eğitim ve kullanım biçiminin aynı olması, QLoRA ve gradient checkpointing, yeterli rank ve tekrarlanabilir bir eğitim hattı fine-tuning'deki yaygın sorunları çözer.

## Kendini sına

<details><summary>1. Bir müşteri destek asistanı şirketin her hafta değişen kampanyalarını bilmiyor. Fine-tuning mi, RAG mi seçersiniz? Neden?</summary>

RAG seçilir. Eksik olan bilgidir ve bilgi her hafta değişir; fine-tuning her değişiklikte yeniden eğitim gerektirir, yeni bilgiyi güvenilir biçimde öğretmez ve uydurmayı azaltmaz. RAG ise güncel belgeyi soru anında verir ve kaynağını gösterebilir.
</details>

<details><summary>2. 13 milyar parametreli bir model için Adam ile karma hassasiyetli tam fine-tuning, aktivasyonlar hariç yaklaşık ne kadar bellek ister?</summary>

$16 \cdot 13 \cdot 10^9$ bayt, yani yaklaşık 208 GB. Parametre başına 2 bayt ağırlık, 2 bayt gradyan, 8 bayt Adam momentleri ve 4 bayt fp32 ana kopya tutulur.
</details>

<details><summary>3. 5120 × 5120 boyutlu bir matrise rank 16 LoRA ekleniyor. Kaç parametre öğrenilir ve bu tam matrisin yüzde kaçıdır?</summary>

$16 \cdot (5120 + 5120) = 163.840$ parametre. Tam matris $5120^2 = 26.214.400$ parametredir; oran yaklaşık %0,625'tir.
</details>

<details><summary>4. LoRA'da B matrisi neden sıfırla başlatılır?</summary>

$B = 0$ olunca $\Delta W = BA = 0$ olur ve model eğitimin ilk adımında temel modelle aynıdır. Eğitim temel modelin davranışından başlar ve onu yavaş yavaş değiştirir; rastgele bir başlangıç modeli ilk adımda bozar. $A$ rastgele başlatılır, çünkü ikisi birden sıfır olsaydı gradyanlar da sıfır olurdu ve öğrenme başlamazdı.
</details>

<details><summary>5. Gereken değişikliğin tekil değerleri 10, 6, 1, 0,5 ve geri kalanları sıfır. Rank 2'lik LoRA'nın en iyi göreli Frobenius hatası nedir?</summary>

Toplam enerji $100 + 36 + 1 + 0{,}25 = 137{,}25$, atılan enerji $1{,}25$'tir. Göreli hata $\sqrt{1{,}25/137{,}25} \approx 0{,}095$, yakalanan enerji yaklaşık %99,1'dir.
</details>

<details><summary>6. DPO kaybında β küçültülürse ne olur?</summary>

β, eğitilen modelin başlangıç modelinden ne kadar uzaklaşabileceğini ayarlar. Küçük β, olasılık oranlarındaki büyük değişikliklerin kaybı daha az etkilemesi demektir; model tercihlere uymak için başlangıç modelinden daha çok uzaklaşabilir. Bu tercihlere daha güçlü uyum sağlayabilir ama genel yetenekleri bozma ve tercih verisindeki tuhaflıkları istismar etme riskini artırır.
</details>

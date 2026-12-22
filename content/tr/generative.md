Şimdiye kadarki modellerin çoğu bir girdiye bakıp bir cevap verdi: bu e-posta spam mi, bu müşteri ayrılır mı? Bunlara **discriminative model** denir; $p(y \mid x)$'i öğrenirler. **Generative model** ise verinin kendisinin nasıl oluştuğunu, yani $p(x)$ dağılımını öğrenir ve bu dağılımdan **yeni örnekler üretebilir**: hiç var olmamış bir yüz fotoğrafı, gerçeğe benzeyen ama kimseye ait olmayan müşteri işlemleri, bir metinden üretilen bir resim. Bu sayfa üç büyük ailenin nasıl çalıştığını, neden çalıştığını ve hangisinin nerede kullanıldığını anlatır: **variational autoencoder** (VAE), **generative adversarial network** (GAN) ve **diffusion model**.

Üçünün ortak fikri şudur: basit, örneklemesi kolay bir dağılımdan (genellikle standart normal gürültü) başlanır ve bir sinir ağı bu gürültüyü gerçek veriye benzeyen bir şeye dönüştürmeyi öğrenir. Farkları bu dönüşümü nasıl öğrendiklerindedir. VAE bir olasılık alt sınırını (ELBO) en büyük yapar, GAN iki ağı birbirine karşı yarıştırır, diffusion ise gürültü eklemeyi tersine çevirmeyi adım adım öğrenir.

**Kısaca:** generative model verinin dağılımını öğrenip yeni örnekler üretir; VAE, GAN ve diffusion gürültüyü veriye dönüştürmeyi üç farklı yolla öğrenir.

## Discriminative ve generative: aynı veriye iki bakış

| | Discriminative | Generative |
|---|---|---|
| Ne öğrenir? | $p(y \mid x)$: girdi verildiğinde etiket | $p(x)$ ya da $p(x, y)$: verinin kendisi |
| Ne yapabilir? | Sınıflandırma, tahmin | Yeni örnek üretme, eksik veriyi doldurma, yoğunluk tahmini, anomali tespiti |
| Örnek | Logistic regression, random forest | Naive Bayes, Gaussian mixture, VAE, GAN, diffusion, LLM |
| Zorluk | Görece kolay | Yüksek boyutlu bir dağılımı öğrenmek çok zordur |

Zorluk boyuttan gelir. 64×64 renkli bir resim 12.288 sayıdır; bu sayıların "gerçek bir yüz" oluşturan kombinasyonları uzayın küçücük, kıvrımlı bir bölgesidir (manifold). Generative model bu bölgeyi bulmak ve oradan örnek çekmek zorundadır. [Autoencoder](#autoencoder) sayfasındaki gizli uzay fikri burada temel yapı taşıdır.

**Kısaca:** discriminative model karar sınırını, generative model verinin tamamını öğrenir; yüksek boyutta bu çok daha zor bir iştir.

## Variational autoencoder (VAE)

**Ne?** VAE, bir **encoder** ile veriyi düşük boyutlu bir gizli uzaya (latent space) sıkıştıran, bir **decoder** ile oradan veriyi geri kuran ve bu gizli uzayın standart normal dağılıma benzemesini zorlayan bir autoencoder'dır. Bu son şart sayesinde gizli uzaydan rastgele bir nokta çekip decoder'a verince anlamlı yeni bir örnek çıkar.

```mermaid
flowchart LR
  X["Girdi x<br/>(örneğin bir resim)"] --> E["Encoder<br/>μ(x), σ(x)"]
  E --> Z["z = μ + σ·ε<br/>ε ~ N(0, 1)"]
  Z --> D["Decoder<br/>p(x | z)"]
  D --> XH["Yeniden kurulan x̂"]
  N["Üretim: z ~ N(0, 1)"] -.-> D
```

**Neden çalışır?** Modelde gizli değişken $z$ önce prior'dan çekilir, $z \sim \mathcal{N}(0, I)$, sonra veri decoder'dan üretilir, $x \sim p_\theta(x \mid z)$. Verinin olasılığı $p_\theta(x) = \int p_\theta(x \mid z)\, p(z)\, dz$ hesaplanamaz. [Bayesian ML](#bayesian-ml) sayfasındaki variational inference'ın aynısı burada uygulanır: encoder yaklaşık bir posterior $q_\phi(z \mid x)$ verir ve eğitim şu alt sınırı en büyük yapar:

$$
\log p_\theta(x) \;\ge\; \text{ELBO} = \underbrace{\mathbb{E}_{q_\phi(z \mid x)}\big[\log p_\theta(x \mid z)\big]}_{\text{yeniden kurma}} - \underbrace{\mathrm{KL}\big(q_\phi(z \mid x) \,\|\, \mathcal{N}(0, I)\big)}_{\text{düzenleme}}
$$

**Terimler:**
- $x$: bir veri örneği; $z$: onun gizli temsili (genellikle 2 ile birkaç yüz boyut arası).
- $q_\phi(z \mid x) = \mathcal{N}(\mu_\phi(x), \sigma^2_\phi(x))$: encoder; her girdi için bir nokta değil, bir dağılım verir.
- $p_\theta(x \mid z)$: decoder; $z$ verildiğinde $x$'in olasılığı.
- Yeniden kurma terimi: decoder'ın girdiyi ne kadar iyi geri kurduğu. Gaussian decoder'da bu, eksi kare hataya karşılık gelir.
- KL terimi: her girdinin gizli dağılımının standart normale ne kadar uzak olduğu. Gizli uzayı düzenli ve boşluksuz tutar.

İki Gaussian arasındaki KL kapalı formdadır: $\mathrm{KL}(\mathcal{N}(\mu, \sigma^2) \,\|\, \mathcal{N}(0, 1)) = -\log\sigma + \frac{\sigma^2 + \mu^2}{2} - \frac12$. Gradient'in $z$'nin örneklenmesinden geçebilmesi için **reparameterization trick** kullanılır: $z = \mu + \sigma \epsilon$, $\epsilon \sim \mathcal{N}(0, 1)$.

**Elle örnek: tek bir gözlemin ELBO'su.** Gözlem $x = 1{,}5$. Encoder $q(z \mid x) = \mathcal{N}(0{,}8;\; 0{,}5^2)$ veriyor, decoder $p(x \mid z) = \mathcal{N}(2z;\; 1)$.

| Adım | Hesap | Sonuç |
|---|---|---|
| 1 | KL: $-\log 0{,}5 + (0{,}25 + 0{,}64)/2 - 0{,}5$ | $0{,}693 + 0{,}445 - 0{,}5 = 0{,}638$ |
| 2 | $2z$'nin dağılımı: $z \sim \mathcal{N}(0{,}8;\, 0{,}25)$ ise $2z \sim \mathcal{N}(1{,}6;\, 1)$ | ortalama 1,6, varyans 1 |
| 3 | $\mathbb{E}[(x - 2z)^2] = (1{,}5 - 1{,}6)^2 + 1$ | 1,01 |
| 4 | Yeniden kurma: $-\frac12 \log(2\pi) - \frac12 \times 1{,}01$ | $-0{,}919 - 0{,}505 = -1{,}424$ |
| 5 | ELBO $= -1{,}424 - 0{,}638$ | $-2{,}062$ |

Encoder $\sigma$'yı küçültürse yeniden kurma iyileşir ama KL büyür; $\mu$'yu sıfıra çekerse KL küçülür ama yeniden kurma kötüleşir. Eğitim bu iki isteği dengeler.

**Yorum, fayda ve zarar.** VAE'nin gizli uzayı düzgün ve anlamlıdır: iki nokta arasında yürüyünce çıktı da yumuşakça değişir (interpolation) ve benzer örnekler yakın durur. Eğitimi kararlıdır ve bir olasılık alt sınırı verdiği için modeller karşılaştırılabilir. Zayıf yanı üretilen örneklerin bulanık olmasıdır: Gaussian decoder kare hatayı en küçük yapar ve belirsiz durumlarda olası çıktıların ortalamasını üretir. Ayrıca güçlü bir decoder gizli değişkeni yok sayabilir (**posterior collapse**).

**Kısaca:** VAE ELBO'yu en büyük yapar; yeniden kurma terimi kaliteyi, KL terimi düzenli bir gizli uzayı sağlar; örnekleri biraz bulanıktır ama gizli uzayı çok kullanışlıdır.

## Generative adversarial network (GAN)

**Ne?** GAN iki ağdan oluşur. **Generator** $G$ gürültüden sahte örnekler üretir; **discriminator** $D$ bir örneğin gerçek mi sahte mi olduğunu tahmin eder. İkisi birbirine karşı oynar: generator discriminator'ı kandırmaya, discriminator kanmamaya çalışır. Sahtecilerle polis arasındaki yarışa benzer; iki taraf da gelişir ve sonunda sahte paralar gerçeğinden ayırt edilemez hâle gelir.

```mermaid
flowchart LR
  Z["Gürültü z ~ N(0, I)"] --> G["Generator G"]
  G --> F["Sahte örnek G(z)"]
  R["Gerçek veri x"] --> D["Discriminator D"]
  F --> D
  D --> O["Gerçek olma olasılığı"]
  O -.->|"G: D'yi kandır"| G
  O -.->|"D: doğru ayır"| D
```

**Neden çalışır?** Oyunun değer fonksiyonu:

$$
\min_G \max_D \; V(D, G) = \mathbb{E}_{x \sim p_{\text{veri}}}\big[\log D(x)\big] + \mathbb{E}_{z \sim p(z)}\big[\log(1 - D(G(z)))\big]
$$

**Terimler:**
- $D(x) \in (0, 1)$: discriminator'ın $x$'in gerçek olduğuna verdiği olasılık.
- $G(z)$: generator'ın gürültü $z$'den ürettiği örnek; ürettiği örneklerin dağılımına $p_g$ denir.
- İlk terim: discriminator gerçek veriye yüksek olasılık verdikçe büyür.
- İkinci terim: discriminator sahte örneklere düşük olasılık verdikçe büyür; generator ise bunu küçültmeye çalışır.

Generator sabitken en iyi discriminator noktasal olarak türev alınıp sıfıra eşitlenerek bulunur: $D^*(x) = \frac{p_{\text{veri}}(x)}{p_{\text{veri}}(x) + p_g(x)}$. Bunu yerine koyunca

$$
V(D^*, G) = -\log 4 + 2\, \mathrm{JSD}\big(p_{\text{veri}} \,\|\, p_g\big)
$$

- $V(D^*, G)$: discriminator en iyi hâlindeyken oyunun değeri; $p_{\text{veri}}$: gerçek verinin dağılımı; $p_g$: generator'ın ürettiği dağılım.
- $\mathrm{JSD}$: Jensen-Shannon divergence, iki dağılımın birbirinden ne kadar farklı olduğu (aynıysa 0).

çıkar (Goodfellow ve ark., 2014). Yani generator'ı eğitmek, ürettiği dağılım ile gerçek dağılım arasındaki **Jensen-Shannon divergence**'ı en küçük yapmaktır; en iyi noktada $p_g = p_{\text{veri}}$ ve $D^* = 1/2$ olur.

**Elle örnek: kayan bir dağılım.** Gerçek veri $\mathcal{N}(0, 1)$, generator'ın dağılımı $\mathcal{N}(\text{kayma}, 1)$ olsun:

| Kayma | $V(D^*, G)$ | JSD | Üst sınır $\log 2$ | Wasserstein-1 |
|---|---|---|---|---|
| 0,5 | −1,326 | 0,030 | 0,693 | 0,5 |
| 2 | −0,713 | 0,337 | 0,693 | 2 |
| 5 | −0,034 | 0,676 | 0,693 | 5 |
| 10 | 0,000 | 0,693 | 0,693 | 10 |

Tablo GAN eğitiminin en bilinen sorununu gösterir: iki dağılım birbirinden uzaklaştıkça JSD $\log 2$'de sabitlenir. Kayma 5 ile 10 arasında JSD neredeyse hiç değişmez; generator'ın "daha yakına gel" diyen bir gradient'i kalmaz (**vanishing gradient**). Wasserstein mesafesi ise kaymayla doğrusal büyür ve her zaman yön gösterir. **WGAN** (Arjovsky ve ark., 2017) bu yüzden JSD yerine Wasserstein mesafesini kullanır.

**Yorum, fayda ve zarar.** GAN'lar keskin ve gerçekçi örnekler üretir; StyleGAN'ın yüzleri buna örnektir. Üretim tek bir ileri geçişle yapıldığı için çok hızlıdır. Zayıf yanları eğitimin kararsız olması, hiperparametrelere duyarlılık ve **mode collapse**'tır: generator discriminator'ı kandıran birkaç örnek türüne takılır ve verinin çeşitliliğini kaybeder. Ayrıca GAN açık bir olasılık vermez, bu yüzden modelleri karşılaştırmak FID gibi dolaylı ölçülere kalır.

**Kısaca:** GAN iki ağı yarıştırarak JSD'yi en küçük yapar; örnekleri keskin ve üretimi hızlıdır ama eğitimi kararsızdır ve mode collapse riski vardır.

## Diffusion model

**Ne?** Diffusion model veriye adım adım gürültü ekleyip sonunda onu saf gürültüye çeviren bir **ileri süreç** tanımlar ve bir sinir ağına bu süreci **geri çevirmeyi**, yani her adımda biraz gürültüyü temizlemeyi öğretir. Üretim, saf gürültüden başlayıp öğrenilen temizleme adımlarını yüzlerce kez uygulamaktır. Bugünkü görüntü üretim modellerinin (Stable Diffusion, DALL·E 3, Imagen) çoğu bu ailedendir.

```mermaid
flowchart LR
  X0["x₀<br/>gerçek veri"] -->|"gürültü ekle"| X1["x₁"] -->|"gürültü ekle"| X2["..."] -->|"gürültü ekle"| XT["x_T<br/>saf gürültü"]
  XT -.->|"ağ: gürültüyü temizle"| Y2["..."] -.->|"ağ: gürültüyü temizle"| Y1["x₁"] -.->|"ağ: gürültüyü temizle"| Y0["x₀<br/>yeni örnek"]
```

**Neden çalışır?** İleri süreç her adımda küçük bir Gaussian gürültü ekler ve kapalı formda yazılabilir:

$$
x_t = \sqrt{\bar\alpha_t}\, x_0 + \sqrt{1 - \bar\alpha_t}\, \epsilon, \qquad \epsilon \sim \mathcal{N}(0, I), \qquad \bar\alpha_t = \prod_{s=1}^{t} (1 - \beta_s)
$$

**Terimler:**
- $x_0$: gerçek veri; $x_t$: $t$ adım gürültülenmiş hâli.
- $\beta_s$: $s$. adımda eklenen gürültünün varyansı (noise schedule); küçük sayılardır ve adım adım büyür.
- $\bar\alpha_t$: sinyalden kalan pay. $t$ büyüdükçe sıfıra gider ve $x_t$ standart normal gürültüye dönüşür.
- $\epsilon$: eklenen gürültü; ağın tahmin etmeyi öğrendiği şey budur.

Ağ $\epsilon_\theta(x_t, t)$, gürültülü örneğe bakıp içine hangi gürültünün eklendiğini tahmin etmeyi öğrenir. Ho ve ark. (2020) ELBO'nun çok basit bir kayba indirgendiğini gösterdi:

$$
L = \mathbb{E}_{x_0, \epsilon, t}\Big[\big\| \epsilon - \epsilon_\theta\big(\sqrt{\bar\alpha_t} x_0 + \sqrt{1 - \bar\alpha_t}\, \epsilon,\; t\big) \big\|^2\Big]
$$

Bu, bir regresyon problemidir: rastgele bir örnek, rastgele bir adım ve rastgele bir gürültü seçilir, ağ gürültüyü tahmin eder. GAN'daki gibi bir oyun yoktur, eğitim kararlıdır. Gürültü tahmini ile **score** arasında doğrudan bir bağ vardır: $\nabla_x \log p_t(x) = -\epsilon_\theta(x, t)/\sqrt{1 - \bar\alpha_t}$. Score, yoğunluğun en hızlı arttığı yönü gösterir; geri süreç her adımda bu yönde küçük bir adım atıp biraz rastgelelik ekler (Song ve ark. bunu score-based generative model olarak formüle eder).

İleri sürecin elle izlenmesi, iki tepeli 1D veri için (sol tepe %70 ağırlıkla −2'de, sağ tepe %30 ağırlıkla +2'de):

| Adım $t$ | $\bar\alpha_t$ | $x_t$ ortalaması | $x_t$ sd | Ne oluyor? |
|---|---|---|---|---|
| 0 | 1,000 | −0,80 | 1,86 | gerçek veri: iki ayrı tepe |
| 50 | 0,594 | −0,62 | 1,57 | tepeler küçülüp merkeze yaklaşıyor |
| 100 | 0,127 | −0,28 | 1,15 | tepeler büyük ölçüde karıştı |
| 199 | 0,000 | −0,01 | 1,00 | saf standart normal gürültü |

**Yorum, fayda ve zarar.** Diffusion modeller hem kaliteli hem çeşitli örnekler üretir; GAN'ın mode collapse sorunu yoktur ve eğitimi kararlıdır. Metin gibi koşullarla yönlendirmek kolaydır (classifier-free guidance). Zayıf yanı üretimin yavaş olmasıdır: yüzlerce ağ geçişi gerekir. DDIM gibi örnekleyiciler ve gizli uzayda çalışmak (latent diffusion, Stable Diffusion'ın yaptığı) bu maliyeti büyük ölçüde azaltır.

**Kısaca:** diffusion veriyi gürültüye çevirmeyi tersine öğrenir; eğitim basit bir gürültü tahmini regresyonudur, örnekler kaliteli ve çeşitlidir ama üretim çok adım gerektirir.

<!-- sim -->

**Grafik nasıl okunur?** Pembe eğri o adımdaki gerçek dağılım, mavi histogram örneklerdir. İleri süreçte $t$'yi artırınca iki tepe önce merkeze kayar, sonra tek bir çana dönüşür. Geri süreçte 200 adımla üretilen örnekler pembe eğriyle örtüşür ve sağ tepedeki oran hedefteki 0,30'a yakın çıkar. Adım sayısını 10'a, sonra 3'e indirince tepeler bulanıklaşır: adımlar büyüdükçe her adımdaki yaklaşım bozulur.

## Üç yöntemi karşılaştırmak

| | VAE | GAN | Diffusion |
|---|---|---|---|
| Fikir | Sıkıştır ve geri kur, gizli uzayı düzenle | İki ağın yarışması | Gürültü eklemeyi tersine çevir |
| Eğitim amacı | ELBO | Min-max oyunu (JSD ya da Wasserstein) | Gürültü tahmini (ELBO'nun sadeleşmiş hâli) |
| Örnek kalitesi | Bulanık olabilir | Keskin | Keskin ve çeşitli |
| Çeşitlilik | İyi | Mode collapse riski | Çok iyi |
| Eğitim kararlılığı | Kararlı | Kararsız | Kararlı |
| Üretim hızı | Hızlı (1 geçiş) | Hızlı (1 geçiş) | Yavaş (onlarca-yüzlerce geçiş) |
| Olasılık verir mi? | Alt sınır (ELBO) | Hayır | Alt sınır |
| Tipik kullanım | Gizli uzay analizi, anomali tespiti, veri sıkıştırma, molekül tasarımı | Yüz ve stil üretimi, süper çözünürlük, görüntü dönüştürme | Metinden görüntü, ses, video, görüntü düzenleme |

Seçim sorulan soruya bağlıdır. Anlamlı bir gizli uzay ve anomali skoru gerekiyorsa VAE; gerçek zamanlı ve tek tür görüntü üretimi gerekiyorsa GAN; en yüksek kalite ve metinle yönlendirme gerekiyorsa diffusion uygundur. Tablo verisinde (örneğin sentetik müşteri verisi üretmek) CTGAN ve TVAE gibi uyarlamalar kullanılır ve üretilen verinin gizlilik ve dağılım uyumu ayrıca kontrol edilmelidir.

**Kısaca:** VAE gizli uzay, GAN hız ve keskinlik, diffusion kalite ve çeşitlilik için öne çıkar.

## Üretilen örnekleri değerlendirmek

Generative modeli değerlendirmek sınıflandırıcıyı değerlendirmekten zordur, çünkü "doğru cevap" yoktur. Yaygın ölçüler şunlardır: **FID** (Fréchet Inception Distance), gerçek ve üretilen resimlerin bir ağdaki özellik dağılımlarını iki Gaussian olarak karşılaştırır, düşük olması iyidir. **Precision ve recall** (Kynkäänniemi ve ark.) kaliteyi (üretilenler gerçek veri bölgesinde mi?) ve çeşitliliği (gerçek verinin tamamı kapsanıyor mu?) ayrı ölçer; mode collapse düşük recall olarak görünür. VAE ve diffusion için **log-likelihood** ya da ELBO da raporlanabilir. Sentetik tablo verisinde ise üretilen veriyle eğitilen bir modelin gerçek veride ne kadar iyi çalıştığı (train on synthetic, test on real) pratik bir ölçüdür.

## Kaynaklar nerede ayrışıyor?

| Konu | Bir görüş | Diğer görüş |
|---|---|---|
| GAN mı diffusion mı? | Dhariwal ve Nichol (2021) diffusion'ın görüntü kalitesinde GAN'ları geçtiğini gösterir. | Kang ve ark. (GigaGAN) ölçeklenmiş GAN'ların benzer kaliteye çok daha hızlı üretimle ulaşabildiğini savunur. |
| VAE'nin bulanıklığı | Bulanıklık Gaussian decoder'ın ve kare hatanın sonucudur; daha güçlü decoder'lar (VQ-VAE, NVAE) bunu çözer. | Bazı yazarlar sorunun KL teriminin gizli uzayı fazla sıkıştırmasından kaynaklandığını ve β-VAE gibi ağırlıklandırmalarla dengelenmesi gerektiğini savunur. |
| Diffusion'ın teorik çerçevesi | Ho ve ark. onu ayrık zamanlı bir latent variable modeli (ELBO) olarak türetir. | Song ve ark. onu sürekli zamanlı bir stochastic differential equation ve score matching olarak görür; iki bakış eşdeğerdir ama farklı örnekleyicilere yol açar. |
| FID'ye güven | FID standart karşılaştırma ölçüsü olarak kullanılır. | Kynkäänniemi ve ark. FID'nin kalite ile çeşitliliği tek sayıda karıştırdığını ve yanıltabildiğini gösterir. |

## Python ile

Kod üç adımdan oluşuyor. İlk adım elle hesapladığımız ELBO'yu reparameterization trick ile Monte Carlo olarak doğrular. İkinci adım iki Gaussian için optimal discriminator'ı ve GAN'ın değer fonksiyonunu sayısal olarak hesaplar ve JSD'nin $\log 2$'de doymasını Wasserstein mesafesiyle karşılaştırır. Üçüncü adım iki tepeli 1D veriyi ileri süreçle gürültüye çevirir, sonra gerçek score'u kullanarak saf gürültüden yeni örnekler üretir. Gerçek bir diffusion modelinde bu score bir sinir ağıyla öğrenilir; burada dağılım bilindiği için kapalı formda hesaplanır, böylece algoritmanın kendisi doğrulanır.

```python
import numpy as np, pandas as pd
from scipy.stats import norm
pd.set_option("display.width", 200, "display.max_columns", None)

# 1) VAE: tek bir gözlem için ELBO, reparameterization ile Monte Carlo ve kapalı form KL
x, mu_q, sd_q, sd_dec = 1.5, 0.8, 0.5, 1.0        # encoder q(z|x) = N(0.8, 0.5²), decoder p(x|z) = N(2z, 1)
kl = np.log(1 / sd_q) + (sd_q ** 2 + mu_q ** 2) / 2 - 0.5     # KL(N(μ,σ²) || N(0,1))
eps = np.random.default_rng(0).normal(size=200_000)
z = mu_q + sd_q * eps                                          # reparameterization trick
rec = norm.logpdf(x, 2 * z, sd_dec).mean()                     # E_q[log p(x|z)]
print(f"KL = {kl:.4f} | yeniden kurma terimi = {rec:.4f} | ELBO = {rec - kl:.4f}")

# 2) GAN: optimal discriminator ve Jensen-Shannon divergence; Wasserstein ile karşılaştırma
g = np.linspace(-15, 25, 400_001); dx = g[1] - g[0]
p = norm.pdf(g, 0, 1)                                          # gerçek veri
rows = []
for shift in [0.5, 2, 5, 10]:
    q = norm.pdf(g, shift, 1)                                  # generator'ın dağılımı
    D = p / (p + q + 1e-300)                                   # D*(x) = p / (p + q)
    V = np.sum(p * np.log(D + 1e-300) + q * np.log(1 - D + 1e-300)) * dx
    jsd = (V + np.log(4)) / 2                                  # V = -log 4 + 2 JSD
    rows.append({"kayma": shift, "V(D*, G)": V, "JSD": jsd, "log 2": np.log(2), "Wasserstein-1": shift})
print(pd.DataFrame(rows).round(4))

# 3) Diffusion: iki tepeli 1D veri, ileri gürültüleme ve gerçek score ile geri örnekleme (DDPM)
w, m, s = np.array([0.7, 0.3]), np.array([-2.0, 2.0]), 0.3     # veri: 0.7 N(-2, 0.3²) + 0.3 N(2, 0.3²)
T = 200; beta_t = np.linspace(1e-4, 0.08, T); ab = np.cumprod(1 - beta_t)
def score(xt, t):                                              # ∇ log p_t(x), p_t kapalı formda bir karışım
    mt, vt = np.sqrt(ab[t]) * m, ab[t] * s ** 2 + 1 - ab[t]
    comp = w * norm.pdf(xt[:, None], mt, np.sqrt(vt))
    r = comp / comp.sum(1, keepdims=True)
    return (r * (mt - xt[:, None]) / vt).sum(1)
rng = np.random.default_rng(1)
x0 = np.where(rng.random(20000) < 0.7, -2, 2) + s * rng.normal(size=20000)
print(pd.DataFrame({"adım t": [0, 50, 100, 199],
                    "ᾱ_t": [1.0, ab[50], ab[100], ab[199]],
                    "x_t ortalama": [x0.mean()] + [(np.sqrt(ab[t]) * x0 + np.sqrt(1 - ab[t]) * rng.normal(size=20000)).mean() for t in [50, 100, 199]],
                    "x_t sd": [x0.std()] + [(np.sqrt(ab[t]) * x0 + np.sqrt(1 - ab[t]) * rng.normal(size=20000)).std() for t in [50, 100, 199]]}).round(3))
xt = rng.normal(size=20000)                                    # saf gürültüden başla
for t in range(T - 1, -1, -1):
    xt = (xt + beta_t[t] * score(xt, t)) / np.sqrt(1 - beta_t[t])    # geri adım (ortalama)
    if t > 0: xt += np.sqrt(beta_t[t]) * rng.normal(size=xt.size)
sag = xt > 0
print(f"üretilen örnekler: sağ tepedeki oran = {sag.mean():.3f} (hedef 0.3) | "
      f"sol tepe ortalama {xt[~sag].mean():.2f}, sd {xt[~sag].std():.2f} (hedef -2, 0.3)")
```

Çıktı:

```
KL = 0.6381 | yeniden kurma terimi = -1.4252 | ELBO = -2.0633
   kayma  V(D*, G)     JSD   log 2  Wasserstein-1
0    0.5   -1.3257  0.0303  0.6931            0.5
1    2.0   -0.7126  0.3368  0.6931            2.0
2    5.0   -0.0344  0.6759  0.6931            5.0
3   10.0   -0.0000  0.6931  0.6931           10.0
   adım t    ᾱ_t  x_t ortalama  x_t sd
0       0  1.000        -0.799   1.860
1      50  0.594        -0.621   1.571
2     100  0.127        -0.278   1.147
3     199  0.000        -0.014   1.005
üretilen örnekler: sağ tepedeki oran = 0.302 (hedef 0.3) | sol tepe ortalama -2.00, sd 0.30 (hedef -2, 0.3)
```

Monte Carlo yeniden kurma terimi (−1,425) elle bulduğumuz −1,424 ile örtüşür. GAN tablosu tam olarak teorinin söylediğini gösterir: dağılımlar uzaklaştıkça JSD 0,693'te ($\log 2$) doyar, Wasserstein ise büyümeye devam eder. Diffusion'da 200 adımlık geri süreç saf gürültüden başlayıp sağ tepeye örneklerin %30,2'sini koyar (hedef %30) ve sol tepeyi tam doğru yere (ortalama −2,00, sd 0,30) yerleştirir.

## Sık görülen sorunlar ve nasıl çözülür?

| Sorun | Belirti | Nasıl çözülür? |
|---|---|---|
| VAE örnekleri bulanık | Ayrıntılar kayboluyor, çıktılar ortalama gibi | Daha güçlü decoder (VQ-VAE, NVAE), algısal kayıp, ya da diffusion ile birleştirmek (latent diffusion). |
| Posterior collapse (VAE) | KL terimi sıfıra iniyor, gizli değişken kullanılmıyor | KL annealing (KL ağırlığını yavaş artırmak), free bits, decoder'ı zayıflatmak. |
| Mode collapse (GAN) | Üretilen örnekler hep birbirine benziyor | WGAN-GP, mini-batch discrimination, spectral normalization; çeşitliliği recall ile ölç. |
| GAN eğitimi kararsız | Kayıplar salınıyor, kalite bir iyileşip bir kötüleşiyor | Öğrenme oranlarını dengele (TTUR), spectral normalization, gradient penalty, en iyi checkpoint'i FID ile seç. |
| Diffusion üretimi yavaş | Bir görüntü saniyeler-dakikalar sürüyor | DDIM ya da DPM-Solver ile az adımlı örnekleme, latent diffusion, distillation (consistency models). |
| Üretilen veri eğitim verisini kopyalıyor | Sentetik örnekler gerçek kayıtlara çok benziyor | Ezberleme testi (en yakın komşu mesafesi), differential privacy, verinin çoğaltılmış örneklerini temizlemek. |
| Değerlendirme yanıltıcı | FID iyi ama örnekler tek tip | Precision ve recall'u ayrı raporla, insan değerlendirmesi ve görev tabanlı ölçüler ekle. |

## Kendini sına

1. Discriminative ve generative model arasındaki fark nedir? Her birine bankacılıktan bir kullanım örneği ver.
2. VAE'de KL terimi olmasaydı gizli uzaydan rastgele çekilen bir nokta neden anlamsız bir çıktı verirdi?
3. Elle örnekte encoder $\sigma$'yı 0,5'ten 0,1'e indirseydi KL ve yeniden kurma terimleri nasıl değişirdi?
4. En iyi discriminator neden $p_{\text{veri}}/(p_{\text{veri}} + p_g)$'dir? Generator mükemmel olduğunda $D^*$ kaç olur?
5. JSD'nin $\log 2$'de doyması GAN eğitimini neden zorlaştırır? WGAN bunu nasıl çözer?
6. Diffusion modelinde ağ neden doğrudan resmi değil, eklenen gürültüyü tahmin eder?
7. Sentetik müşteri verisi üretmek istiyorsun. Hangi modeli seçersin ve gizlilik açısından neyi kontrol edersin?

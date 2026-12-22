## Bu konu neden var?

Etiket yok, sadece veri var. Yine de bir sinir ağı bu veriden faydalı bir şey öğrenebilir mi? **Autoencoder**'ın cevabı: ağa "girdiyi önce küçük bir koda sıkıştır, sonra o koddan girdinin kendisini geri üret" görevi ver.

$$x \xrightarrow{\text{encoder } f} z \xrightarrow{\text{decoder } g} \hat x, \qquad \text{loss} = \lVert x - \hat x \rVert^2$$

- $x$: girdi; $f$: encoder; $z$: sıkıştırılmış kod; $g$: decoder; $\hat x$: geri kurulan girdi.
- $\lVert x - \hat x \rVert^2$: girdi ile geri kurulan hali arasındaki farkların kareler toplamı (yeniden kurma hatası).

Kod $z$ girdiden **küçükse** (darboğaz, bottleneck), ağ her şeyi kopyalayamaz. Girdiyi geri kurabilmek için verinin en önemli yapısını, yani gerçekten kaç "serbestlik derecesi" olduğunu öğrenmek zorundadır. Hedef olarak verinin kendisi kullanıldığı için etiket gerekmez: buna **self-supervised** öğrenme denir.

Bu kod ($z$) bir **embedding**'dir: veriyi kısa, yoğun ve anlamlı bir vektörle özetler. Benzer girdilerin kodları birbirine yakın düşer.

> **Gerçek hayatta:** kart dolandırıcılığı ve ağ saldırısı tespitinde autoencoder'lar sadece normal işlemlerle eğitilir; yeniden kuramadıkları (hatası yüksek) işlemler incelemeye düşer. Fabrikalarda kusursuz ürün görüntüleriyle eğitilen modeller çizik ve çatlakları aynı yolla bulur. Stable Diffusion gibi görüntü üreten modeller, işlemi 512×512 piksel yerine bir autoencoder'ın 64×64'lük gizli uzayında yapar; bu, hesabı yaklaşık 48 kat ucuzlatır.

## Basit bir örnek

2 boyutlu noktalar, hepsi $y = 2x$ doğrusunun üzerinde: $(1, 2)$, $(2, 4)$, $(3, 6)$. Görünüşte 2 sayı, gerçekte tek bir bilgi var: doğru üzerinde **nerede** olduğu.

**Encoder:** noktayı doğrunun yönüne $u = (1, 2)/\sqrt 5 = (0{,}447;\ 0{,}894)$ izdüşür: $z = x \cdot u$.

- $(1, 2)$ → $z = (1 + 4)/\sqrt 5 = $ **2,236**; $(2, 4)$ → **4,472**; $(3, 6)$ → **6,708**. İki sayı → bir sayı.

**Decoder:** $\hat x = z \cdot u$. $(1, 2)$ için $2{,}236 \times (0{,}447;\ 0{,}894) = (1;\ 2)$: hatasız geri kuruldu.

Şimdi doğrunun dışında iki nokta:

- $(2, 3)$: $z = 8/\sqrt 5 = 3{,}578$ → $\hat x = (1{,}6;\ 3{,}2)$, hata $0{,}4^2 + 0{,}2^2 = $ **0,20**. Doğruya yakın, küçük hata.
- $(4, 1)$: $z = 6/\sqrt 5 = 2{,}683$ → $\hat x = (1{,}2;\ 2{,}4)$, hata $2{,}8^2 + 1{,}4^2 = $ **9,80**. Öğrenilen yapıya hiç uymuyor: **anomali**.

Bu örnekte encoder ve decoder doğrusal. **Doğrusal bir autoencoder, MSE ile eğitildiğinde [PCA](#pca) ile aynı alt uzayı bulur.** Autoencoder'ın gücü, encoder ve decoder'a doğrusal olmayan katmanlar (ReLU, tanh) koyunca ortaya çıkar: veri bir doğru değil de bir **eğri** ya da kıvrımlı bir yüzey (**manifold**) üzerindeyse onu da öğrenebilir. Autoencoder bir anlamda "doğrusal olmayan PCA"dır.

<!-- sim -->

## Mimari

```mermaid
flowchart LR
  X["Girdi x<br/>784 piksel"] --> E1[Dense 256] --> E2[Dense 64] --> Z(("Kod z<br/>32"))
  Z --> D1[Dense 64] --> D2[Dense 256] --> XH["Çıktı x̂<br/>784"]
```

- **Undercomplete** (kod girdiden küçük): asıl kullanılan. 28×28 = 784 piksellik bir rakam görüntüsü 32 sayılık bir koda: **24,5 kat** sıkıştırma.
- **Overcomplete** (kod girdiden büyük ya da eşit): ağ girdiyi olduğu gibi kopyalamayı öğrenip hiçbir şey öğrenmeyebilir. Bunu engellemek için denoising ya da sparsity gibi ek kısıtlar gerekir.
- **Veri tipine göre:** görüntüde konvolüsyonlu encoder ve transposed convolution'lu decoder ([CNN](#cnn)); dizilerde LSTM ya da Transformer ([RNN](#rnn)); tablo verisinde dense katmanlar.
- **Çıktı katmanı ve loss:** sürekli veride doğrusal çıktı + MSE; 0-1 arası piksellerde sigmoid + binary cross-entropy ([Activation ve loss](#aktivasyon-loss)).

## Üç tür autoencoder

### Vanilla (düz) autoencoder

Yukarıdaki gibi: darboğaz + yeniden kurma hatası. Kodun boyutu en önemli hiperparametre: çok küçük olursa önemli bilgi kaybolur (bulanık, ortalama yeniden kurmalar), çok büyük olursa kopyalamaya yaklaşır.

### Denoising autoencoder

Girdi bilerek **bozulur**, hedef ise temiz hâlidir:

$$\tilde x = x + \text{gürültü} \quad (\text{ya da bazı değerler sıfırlanır}), \qquad \text{loss} = \lVert x - g(f(\tilde x)) \rVert^2$$

Model gürültüyü ezberleyemez (her seferinde farklıdır), verinin **yapısını** öğrenmek zorundadır: "bu bozuk noktanın temiz hâli öğrendiğim manifold üzerinde nereye düşer?" Daha sağlam özellikler öğrenir; overcomplete kodlarda da işe yarar. Aynı fikir başka yerlerde de karşımıza çıkıyor: BERT cümleden kelimeleri gizleyip geri tahmin eder ([Transformer](#transformer)), diffusion modelleri ise gürültüyü adım adım temizlemeyi öğrenir.

### Sparse autoencoder

Kod büyük olabilir, ama her girdi için kodun **çok az** elemanı aktif olmalıdır. Loss'a bir ceza eklenir:

- **L1 cezası:** $\lambda \sum_j |z_j|$. Örneğin 5 nöronluk kod (0,9; 0; 0; 0,1; 0) seyrek; (0,4; 0,3; 0,5; 0,2; 0,4) yoğun.
- **KL cezası:** her nöronun ortalama aktivasyonu $\hat\rho_j$ küçük bir hedefe ($\rho = 0{,}05$) yakın olsun. $\hat\rho = 0{,}2$ olan bir nöron için ceza $0{,}05 \ln\frac{0{,}05}{0{,}2} + 0{,}95 \ln\frac{0{,}95}{0{,}8} = $ **0,094** ([Bilgi teorisi](#bilgi-teorisi)).

Her nöron belirli, ayırt edici bir özelliğe "uzmanlaşır"; kod daha **yorumlanabilir** olur. Sparse autoencoder'lar bugün büyük dil modellerinin iç temsillerini yorumlamak için de kullanılıyor: bir modelin aktivasyonları binlerce seyrek "özelliğe" ayrıştırılıyor ve her özelliğin hangi kavrama karşılık geldiği inceleniyor.

## Embedding'ler ve gizli uzay

Eğitimden sonra decoder atılabilir; encoder, her girdiyi bir **embedding**'e çeviren bir araç olarak kalır. Bu vektörlerle:

- **Benzerlik araması:** iki ürün görselinin kodları arasındaki **cosine benzerliği**. $(1, 2, 0)$ ile $(2, 4, 1)$: $\frac{2 + 8 + 0}{\sqrt 5 \cdot \sqrt{21}} = $ **0,976**, neredeyse aynı yön. $(1, 2, 0)$ ile $(0, 0, 1)$: **0**, ilgisiz.
- **Kümeleme ve görselleştirme:** ham piksel yerine kodlar üzerinde k-means ya da t-SNE/UMAP ([manifold learning](#manifold)).
- **Başka modellere özellik:** yüksek boyutlu, seyrek veriyi (ör. binlerce ürün kategorisindeki harcama) kısa yoğun vektörlere çevirip [gradient boosting](#boosting)'e vermek.

Embedding'leri öğrenmenin tek yolu autoencoder değil. Kelime embedding'leri (word2vec) bir kelimeyi bağlamından tahmin ederek, modern metin embedding'leri ve **contrastive learning** (SimCLR, CLIP) ise "aynı şeyin iki görünümünü yaklaştır, farklı şeyleri uzaklaştır" görevinden öğrenilir ([Metin ve embedding'ler](#metin)). Ortak fikir hep aynı: etiketsiz veriden bir görev uydur, ağı o görevi yaparken anlamlı bir temsil öğrenmeye zorla.

## Yeniden kurma hatasıyla anomali tespiti

1. Autoencoder'ı **sadece normal** verilerle eğit.
2. Normal bir doğrulama setinde her örneğin yeniden kurma hatasını hesapla; bir **eşik** seç (ör. %99'uncu yüzdelik).
3. Yeni örneğin hatası eşiği aşıyorsa anomali olarak işaretle.

**Örnek:** normal işlemlerin hatası ortalama 0,02, %99'uncu yüzdeliği 0,08. Yeni bir işlemin hatası 0,35: eşiğin 4 katı, incelemeye gönder. Eşik, kaç yanlış alarma katlanılabileceğine göre ayarlanır ([Anomali tespitini değerlendirme](#anomali-degerlendirme)).

**Sınırları:**
- Model, öğrendiği yapıya **uyan** ama yine de nadir olan noktaları yakalayamaz (simülasyonda eğrinin hemen yanına düşen anomaliler).
- Eğitim verisinde anomaliler de varsa model onları da yeniden kurmayı öğrenebilir; veriyi önce temizle.
- Çok güçlü bir autoencoder anomalileri de iyi yeniden kurabilir; darboğazı makul tut.
- Tablo verisinde Isolation Forest gibi daha basit yöntemler çoğu zaman aynı iyi ya da daha iyidir ([Yüksek boyutta anomali](#anomali-yuksek-boyut)). Autoencoder'ın avantajı görüntü, dizi ve çok yüksek boyutlu veride.

## VAE'ye köprü

Düz bir autoencoder'ın gizli uzayı "delikli"dir: eğitim noktalarının kodları dağınık adacıklar oluşturur ve iki kodun arasındaki bir noktayı decode edersen anlamsız bir çıktı alabilirsin. Yani autoencoder **sıkıştırır** ama **üretemez**.

**Variational Autoencoder (VAE)** encoder'a tek bir kod yerine bir **dağılım** ürettirir: ortalama $\mu$ ve standart sapma $\sigma$. Kod bu dağılımdan örneklenir, $z = \mu + \sigma \varepsilon$ ($\varepsilon \sim N(0, 1)$), ve loss'a ikinci bir terim eklenir:

$$\text{loss} = \text{yeniden kurma hatası} + \text{KL}\big(N(\mu, \sigma^2)\ \|\ N(0, 1)\big)$$

- $\mu$, $\sigma$: encoder'ın bir girdi için ürettiği ortalama ve standart sapma; $N(0, 1)$: standart normal dağılım.
- $\text{KL}$: iki dağılım arasındaki fark; kodların dağılımının standart normalden ne kadar uzaklaştığını ölçer.

KL terimi her kodun dağılımını standart normale yakın tutar; tek boyutta $\text{KL} = \tfrac12(\sigma^2 + \mu^2 - 1 - \ln\sigma^2)$. $\mu = 0$, $\sigma = 1$ ise **0**; $\mu = 1$, $\sigma = 1$ ise **0,5**; $\mu = 0$, $\sigma = 2$ ise **0,81**. Sonuç: gizli uzay sürekli ve düzenli olur; $N(0, 1)$'den rastgele bir $z$ çekip decode edince yeni ve makul bir örnek üretilir. Ayrıntı: [Generative modeller: VAE, GAN, diffusion](#generative).

## Python

```python
import numpy as np, torch, torch.nn as nn

# Doğrusal örnek: (1,2), (2,4), (3,6) doğrusu, (2,3) ve (4,1) test noktaları
u = np.array([1, 2]) / np.sqrt(5)
for p in [(2, 3), (4, 1)]:
    p = np.array(p); z = p @ u; rec = z * u
    print(p, round(z, 3), rec.round(2), ((p - rec) ** 2).sum().round(2))   # 0.2 ve 9.8

# Autoencoder (ör. 784 boyutlu girdi → 32 boyutlu kod)
class AE(nn.Module):
    def __init__(self, d=784, k=32):
        super().__init__()
        self.enc = nn.Sequential(nn.Linear(d, 256), nn.ReLU(), nn.Linear(256, 64), nn.ReLU(), nn.Linear(64, k))
        self.dec = nn.Sequential(nn.Linear(k, 64), nn.ReLU(), nn.Linear(64, 256), nn.ReLU(), nn.Linear(256, d))
    def forward(self, x):
        z = self.enc(x); return self.dec(z), z

model = AE()
opt = torch.optim.AdamW(model.parameters(), lr=1e-3)
X_normal = torch.randn(1000, 784)                # yer tutucu: sadece normal veri
for epoch in range(20):
    for xb in X_normal.split(64):
        noisy = xb + 0.1 * torch.randn_like(xb)  # denoising (istemezsen xb kullan)
        xhat, z = model(noisy)
        loss = ((xhat - xb) ** 2).mean() + 1e-4 * z.abs().mean()   # MSE + L1 sparsity
        opt.zero_grad(); loss.backward(); opt.step()

# Anomali eşiği: normal doğrulama verisinin %99'u
model.eval()
with torch.no_grad():
    err_val = ((model(X_normal[:200])[0] - X_normal[:200]) ** 2).mean(1)
    thr = torch.quantile(err_val, 0.99)
    x_new = torch.randn(5, 784) * 3
    err_new = ((model(x_new)[0] - x_new) ** 2).mean(1)
err_new > thr                                     # True: anomali

# Embedding olarak kullanmak
with torch.no_grad():
    emb = model.enc(X_normal)                     # (1000, 32)
```

## Sık yapılan hatalar

- **Anomali modeli eğitirken veriye anomalileri de katmak:** model onları "normal" diye öğrenir.
- **Ölçeklemeden eğitmek:** tablo verisinde büyük ölçekli bir sütun yeniden kurma hatasını domine eder ([Ölçekleme](#olcekleme)).
- **Eşiği test verisine bakarak seçmek:** sonuç iyimser çıkar; ayrı bir normal doğrulama seti kullan.
- **Darboğazı çok geniş tutmak:** model kopyalamayı öğrenir, anomaliler de düşük hata verir.
- **Düz autoencoder'dan yeni örnek üretmeye çalışmak:** gizli uzay düzenli değildir; üretim için VAE ya da diffusion kullan.
- **Sadece toplam hataya bakmak:** hangi özelliklerin hatası yüksek? Bu, anomalinin **neden** anomali olduğunu açıklar.

## Kendini test et

<details><summary><b>1. 100 boyutlu girdiyi 10 boyutlu koda sıkıştıran doğrusal bir autoencoder ile ilk 10 bileşenli PCA arasında ne fark vardır?</b></summary>

MSE ile eğitilen doğrusal autoencoder, PCA'nın ilk 10 bileşeninin **gerdiği alt uzayın aynısını** bulur. Fark: PCA bileşenleri birbirine dik ve varyansa göre sıralıdır; autoencoder'ın 10 kodu aynı alt uzayda ama döndürülmüş, sırasız olabilir. Doğrusal olmayan katmanlar eklenince autoencoder PCA'nın yakalayamadığı eğri yapıları da öğrenir.
</details>

<details><summary><b>2. Veri $y = x$ doğrusu üzerinde. Doğrusal autoencoder $(3, 1)$ noktası için ne yeniden kurar, hata nedir?</b></summary>

Yön $u = (1, 1)/\sqrt 2$. $z = (3 + 1)/\sqrt 2 = 2{,}828$. $\hat x = z \cdot u = (2;\ 2)$. Hata $(3-2)^2 + (1-2)^2 = $ **2**.
</details>

<details><summary><b>3. Denoising autoencoder'da neden hedef olarak bozulmuş girdi değil temiz girdi kullanılır?</b></summary>

Hedef bozuk girdi olsaydı model gürültüyü de kopyalamayı öğrenirdi (kimlik fonksiyonu). Temiz hedef, modeli gürültüyü **ayıklamaya**, yani verinin gerçek yapısını öğrenmeye zorlar.
</details>

<details><summary><b>4. Normal veride yeniden kurma hatalarının %99'uncu yüzdeliği 0,05. Üç yeni örneğin hataları 0,03, 0,06 ve 0,40. Hangileri işaretlenir ve bu eşikle normal verinin ne kadarı yanlış alarm verir?</b></summary>

**0,06 ve 0,40** işaretlenir (0,40 çok net, 0,06 sınırda). Eşik tanımı gereği normal verinin yaklaşık **%1'i** yanlış alarm verir; günde 100.000 normal işlemde yaklaşık 1.000 alarm demektir. Kapasiteye göre eşik yükseltilebilir.
</details>

<details><summary><b>5. VAE'de KL terimi tamamen kaldırılırsa ne olur? Çok büyük ağırlık verilirse?</b></summary>

KL olmadan model $\sigma$'yı sıfıra çekip düz bir autoencoder'a döner: iyi yeniden kurar ama gizli uzay düzensizdir, örnekleyerek üretim çalışmaz. KL'ye çok büyük ağırlık verilirse bütün kodlar $N(0, 1)$'e yapışır, kod girdiye dair bilgi taşımaz ve yeniden kurmalar bulanık, ortalama görüntülere döner (**posterior collapse**). İkisi arasında bir denge gerekir.
</details>

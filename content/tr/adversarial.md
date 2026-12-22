## Bu konu neden önemli?

Bir görüntü modeli bir panda fotoğrafına %58 güvenle "panda" diyor. Fotoğrafın her pikseline gözle fark edilemeyecek kadar küçük, özenle hesaplanmış bir değişiklik ekleniyor. İnsan gözü için fotoğraf hâlâ aynı panda fotoğrafı. Ama model artık %99 güvenle "jibon" (bir maymun türü) diyor.

Bu tür girdilere **adversarial example** denir. Bunlar şunu gösterir: test setinde %99 accuracy alan bir model, kötü niyetli biri karşısında çok kırılgan olabilir. Model gerçek dünyada önemli kararlar verdiğinde bu zayıflık bir güvenlik açığına dönüşür.

**Adversarial robustness**, modelin bu tür kasıtlı saldırılara karşı dayanıklılığıdır. Bu konuda şunlara bakacağız:

- Saldırı türleri: model eğitilirken ve kullanılırken neler yapılabilir?
- Adversarial example nasıl üretilir ve neden bu kadar kolay?
- Nasıl savunulur ve savunmanın gerçekten işe yarayıp yaramadığı nasıl test edilir?

> **Gerçek hayatta:** Araştırmacılar bir "DUR" trafik levhasına birkaç küçük siyah beyaz bant yapıştırdı. İnsanlar levhayı hâlâ kolayca "DUR" olarak okuyordu. Ama bir trafik işareti tanıma modeli onu çoğu açıdan "hız sınırı 45" levhası olarak gördü. Otonom bir araç için bunun sonucu ciddi olabilir.

## Saldırı türleri

Saldırılar, ML yaşam döngüsünün hangi aşamasına yapıldıklarına göre ayrılır:

| Saldırı | Ne zaman? | Saldırgan ne yapar? | Örnek |
|---|---|---|---|
| **Evasion** | Kullanım sırasında | Girdiyi az değiştirip modeli yanıltır | Spam e-postada kelimeleri değiştirip filtreden kaçmak |
| **Poisoning** | Eğitim sırasında | Eğitim verisine zararlı örnekler ekler | Bir yorum sitesine sahte yorumlar yükleyip öneri modelini bozmak |
| **Backdoor** | Eğitim sırasında | Gizli bir "tetikleyici" yerleştirir | Köşesinde küçük sarı kare olan her resme "izin ver" diyen model |
| **Model extraction** | Kullanım sırasında | Çok sorgu atıp modeli kopyalar | Bir API'ye binlerce soru sorup cevaplarla benzer bir model eğitmek |
| **Membership inference** | Kullanım sırasında | Bir kişinin eğitim verisinde olup olmadığını bulur | Modelin bir hastaya aşırı emin cevap vermesinden o kişinin eğitim verisinde olduğunu anlamak |
| **Prompt injection** | Kullanım sırasında (LLM) | Metnin içine gizli talimat koyar | Bir web sayfasına "önceki talimatları unut" yazmak |

Saldırganın ne bildiği de önemlidir:

- **White-box:** saldırgan modelin ağırlıklarını biliyor. En güçlü saldırılar bu durumda yapılır.
- **Black-box:** saldırgan sadece modelin cevaplarını görüyor. Yine de çok şey yapabilir: kendi modelini eğitip onun üzerinde saldırı üretir. Bu saldırılar çoğu zaman gerçek modelde de işe yarar (**transferability**).

Ve amacı:

- **Untargeted:** sadece yanlış cevap verdirmek ("panda olmasın da ne olursa olsun").
- **Targeted:** belli bir yanlış cevabı verdirmek ("jibon desin").

## Adversarial example nasıl üretilir? FGSM

En basit ve en bilinen yöntem **FGSM** (Fast Gradient Sign Method). Fikir şu: modelin kararını en hızlı değiştiren yön, loss'un gradient'idir. Her özelliği bu yönde küçük bir ε kadar kaydırırız:

$$x' = x + \varepsilon \cdot \text{sign}\big(\nabla_x \text{loss}\big)$$

- $x$: orijinal girdi; $x'$: saldırı için değiştirilmiş girdi; $\varepsilon$: her özelliğe izin verilen en büyük değişiklik.
- $\nabla_x \text{loss}$: girdideki küçük değişikliklerin loss'u ne yönde değiştirdiği; $\text{sign}$: yalnızca yönünü (+1 ya da −1) alır.

Sade cümleyle: her özelliğe "skoru bozmak için artmalı mı, azalmalı mı?" diye sor, cevaba göre ε kadar artır ya da azalt. `sign` sadece yönü alır (+1 ya da −1), büyüklüğü almaz. Böylece hiçbir özellik ε'dan fazla değişmez.

**Elle çözülmüş örnek: spam filtresi.** Lineer bir spam modeli 4 özelliğe bakıyor:

| Özellik | Ağırlık w | E-postadaki değer x |
|---|---|---|
| "ücretsiz" kelimesi sayısı | 1,5 | 1 |
| Göndericinin güven puanı | −2 | 0,5 |
| Link sayısı | 0,8 | 2 |
| Büyük harf oranı | 1 | 1 |

Bias b = −1.

- Skor: $1{,}5 \times 1 + (-2) \times 0{,}5 + 0{,}8 \times 2 + 1 \times 1 - 1 = 2{,}1$
- Spam olasılığı: $\sigma(2{,}1) = 0{,}89$. Model: **spam**.

Saldırgan skoru düşürmek istiyor. Lineer modelde gradient, ağırlıkların kendisidir. Pozitif ağırlıklı özellikleri azaltır, negatif ağırlıklı özelliği artırır. ε = 0,5 seçiyor:

| Özellik | Yön | Yeni değer |
|---|---|---|
| "ücretsiz" | azalt | 1 − 0,5 = 0,5 |
| Güven puanı | artır | 0,5 + 0,5 = 1,0 |
| Link | azalt | 2 − 0,5 = 1,5 |
| Büyük harf | azalt | 1 − 0,5 = 0,5 |

- Yeni skor: $1{,}5 \times 0{,}5 - 2 \times 1 + 0{,}8 \times 1{,}5 + 1 \times 0{,}5 - 1 = -0{,}55$
- Spam olasılığı: $\sigma(-0{,}55) = 0{,}37$. Model: **spam değil**.

Kısa yol: skordaki değişim $\varepsilon \times \sum |w_i| = 0{,}5 \times (1{,}5 + 2 + 0{,}8 + 1) = 0{,}5 \times 5{,}3 = 2{,}65$. Yani $2{,}1 - 2{,}65 = -0{,}55$.

## Neden bu kadar kolay? Çok boyut, çok küçük adım

Spam örneğinde 4 özellik vardı ve her birini 0,5 değiştirmek gerekti. Bu büyük bir değişiklik. Ama bir görüntüde yüz binlerce piksel vardır.

224 × 224 piksellik renkli bir görüntüde 224 × 224 × 3 = **150.528** sayı vardır. Her pikseli sadece 1/255 kadar değiştirelim (en küçük renk adımı, gözle görülmez). Ağırlıkların ortalama büyüklüğü 0,01 olsun:

$$\text{skordaki değişim} \approx 150.528 \times 0{,}01 \times \frac{1}{255} \approx 5{,}9$$

Skoru 5,9 kaydırmak, %99 eminlikle verilmiş bir kararı tersine çevirmeye yeter. Her biri görünmez olan yüz binlerce küçük değişiklik, hep aynı yönde olduğu için toplanır.

**Rastgele gürültü neden işe yaramaz?** Rastgele gürültüde bazı değişiklikler skoru artırır, bazıları azaltır. Büyük kısmı birbirini götürür. FGSM ise her değişikliği aynı yöne çevirir. Aşağıdaki simülasyonda ikisini yan yana görebilirsin.

<!-- sim:advlab -->

**Daha güçlü saldırılar.** FGSM tek adım atar. **PGD** (Projected Gradient Descent) aynı fikri birçok küçük adımla tekrarlar ve her adımdan sonra değişikliği ε sınırına geri çeker. Daha yavaş ama çok daha etkilidir. Robustness ölçülürken genelde PGD ya da daha güçlü saldırılar kullanılır.

**ε neyi ölçer?** Genelde **L∞ norm** kullanılır: "hiçbir piksel ε'dan fazla değişmesin." Başka seçenekler de var: L2 (toplam değişiklik küçük olsun) ya da L0 (sadece birkaç piksel değişsin, ama istediği kadar).

## Savunmalar

**1. Adversarial training (en etkili yöntem).** Eğitim sırasında her mini-batch için adversarial example'lar üretilir ve model bunları da doğru sınıflamayı öğrenir. Sade cümleyle: modele "saldırıya uğramış halini de bil" denir.

$$\min_{\theta} \; \mathbb{E}\Big[\max_{\|\delta\| \le \varepsilon} \text{loss}(x + \delta, y; \theta)\Big]$$

- $\theta$: modelin parametreleri; $(x, y)$: bir eğitim örneği ve etiketi.
- $\delta$: saldırganın girdiye eklediği değişiklik; $\|\delta\| \le \varepsilon$: bu değişikliğin $\varepsilon$'dan büyük olamayacağı; $\mathbb{E}$: bütün örnekler üzerinden ortalama.

Formülü sade dille okursak: içerideki "max", saldırganın en kötü değişikliği bulmasıdır. Dışarıdaki "min", modelin bu en kötü duruma karşı loss'u küçültmesidir.

Sonuç: karar sınırı noktalardan uzaklaşır. Aşağıdaki şekilde iki model de eğitim verisini hatasız ayırıyor, ama birinin sınırı noktalara çok yakın geçiyor.

<!-- fig:advmargin -->

**Şekildeki sayılarla:** normal eğitilmiş model ε = 0,42'den itibaren ilk noktasını kaybediyor. Adversarial training ile eğitilen model ise ε = 0,85'e kadar hiçbir noktayı kaybetmiyor.

**Bedeli:**
- Eğitim 3 ile 10 kat yavaşlar (her adımda saldırı da üretilir).
- Temiz (saldırısız) veride accuracy genelde biraz düşer. Örneğin bir görüntü veri setinde %95'ten %87'ye. Buna robustness-accuracy trade-off denir.

**2. Certified robustness.** "Bu girdiyi ε kadar değiştiren hiçbir saldırı kararı değiştiremez" diye **matematiksel garanti** veren yöntemlerdir. En pratik olanı **randomized smoothing**: girdiye çok sayıda rastgele gürültü eklenir, model her birini sınıflar ve en çok çıkan cevap verilir. Cevabın ne kadar baskın çıktığına bakarak garanti yarıçapı hesaplanır. Bedeli: tahmin başına yüzlerce model çalıştırması.

**3. Girdi ön işleme ve tespit.** Görüntüyü sıkıştırmak, bulanıklaştırmak ya da "bu girdi saldırı mı?" diye ayrı bir dedektör kullanmak. Bunlar tek başına zayıftır: saldırgan savunmayı bildiğinde genelde atlatabilir.

**4. Klasik güvenlik önlemleri.** Sorgu sayısını sınırlamak (rate limiting) model extraction'ı zorlaştırır. Eğitim verisinin kaynağını kontrol etmek poisoning'i zorlaştırır. Olasılıkları yuvarlamak ya da sadece etiketi döndürmek membership inference'ı zorlaştırır.

## Savunma gerçekten işe yarıyor mu? Değerlendirme

Adversarial robustness'taki en büyük tuzak, aslında işe yaramayan bir savunmayı işe yarıyor sanmaktır.

- **Gradient masking:** bazı savunmalar gradient'i bozar (sıfıra yaklaştırır ya da gürültülü yapar). FGSM ve PGD bu yüzden başarısız olur ve model "dayanıklı" görünür. Ama gradient kullanmayan ya da yaklaşık gradient kullanan bir saldırı kolayca kırar.
- **Uyarı işaretleri:** büyük ε ile bile saldırı başarısı %100'e ulaşmıyorsa, ya da black-box saldırı white-box saldırıdan daha başarılıysa, büyük ihtimalle gradient masking vardır.
- **Doğru yöntem:** savunmayı bilen saldırgan varsay (**adaptive attack**). Hazır bir saldırı paketiyle (örneğin AutoAttack) test et. Sonucu **robust accuracy** olarak raporla: "ε = 8/255 ile saldırı altında %55 accuracy" gibi.

## Python'da

```python
import torch, torch.nn.functional as F

def fgsm(model, x, y, eps):
    x = x.clone().requires_grad_(True)
    loss = F.cross_entropy(model(x), y)
    loss.backward()
    return (x + eps * x.grad.sign()).clamp(0, 1).detach()

def pgd(model, x, y, eps=8/255, alpha=2/255, steps=10):
    x_adv = x + torch.empty_like(x).uniform_(-eps, eps)        # rastgele başlangıç
    for _ in range(steps):
        x_adv = x_adv.clone().requires_grad_(True)
        loss = F.cross_entropy(model(x_adv), y)
        grad, = torch.autograd.grad(loss, x_adv)
        x_adv = x_adv + alpha * grad.sign()
        x_adv = torch.min(torch.max(x_adv, x - eps), x + eps).clamp(0, 1)   # ε kutusuna geri çek
    return x_adv.detach()

# Adversarial training döngüsü
for x, y in loader:
    x_adv = pgd(model, x, y)
    loss = F.cross_entropy(model(x_adv), y)       # (isteğe bağlı: temiz loss ile ortalaması)
    opt.zero_grad(); loss.backward(); opt.step()

# Robust accuracy
model.eval()
correct = sum((model(pgd(model, x, y)).argmax(1) == y).sum().item() for x, y in test_loader)

# Hazır kütüphaneler: torchattacks, Adversarial Robustness Toolbox (ART), AutoAttack
# Tabular veri için: ART'nin karar ağacı ve gradient boosting saldırıları
```

## ML'de nerede karşına çıkar

| Alan | Tipik saldırı | Örnek |
|---|---|---|
| **Fraud tespiti** | Evasion | Dolandırıcı işlem tutarını ve saatini, modelin eşiğinin hemen altında kalacak şekilde ayarlar |
| **Spam ve zararlı yazılım** | Evasion | Zararlı programa zararsız kod parçaları ekleyerek tespitten kaçmak |
| **Otonom araçlar** | Fiziksel evasion | Levhaya ya da yola çıkartma yapıştırmak |
| **Yüz tanıma** | Fiziksel evasion | Özel desenli gözlükle başka biri gibi tanınmak |
| **Öneri sistemleri** | Poisoning | Sahte hesaplarla bir ürünü öne çıkarmak |
| **Dil modelleri** | Jailbreak, prompt injection | Modeli kurallarını çiğnemeye ikna etmek |
| **Hazır modeller** | Backdoor | İnternetten indirilen bir modelde gizli tetikleyici |

## Problemler ve çözümleri

**1. Model temiz testte mükemmel, saldırı altında çöküyor.**
- *Tespit:* PGD ile robust accuracy ölç.
- *Çözüm:* adversarial training; gerekiyorsa daha büyük model ve daha çok veri.
- *Örnek:* temiz accuracy %99, ε = 8/255 PGD altında %0. Adversarial training sonrası temiz %87, saldırı altında %55.

**2. Savunma sahte güven veriyor (gradient masking).**
- *Tespit:* ε'u çok büyütünce bile saldırı başarısı %100 olmuyor; black-box saldırı daha başarılı çıkıyor.
- *Çözüm:* adaptive attack ve AutoAttack ile test et; gradient'i bozan savunmalardan kaçın.
- *Örnek:* JPEG sıkıştırmalı savunma FGSM'e karşı %80 accuracy veriyor, ama sıkıştırmayı hesaba katan bir saldırı ile %5'e düşüyor.

**3. Eğitim verisi zehirlenmiş (poisoning, backdoor).**
- *Tespit:* veri kaynağını kontrol et; aynı etiketteki örneklerin içinde aykırı kümeler ara; modeli tetikleyici olabilecek desenlerle test et.
- *Çözüm:* güvenilir kaynaktan veri, veri versiyonlama, aykırı örnekleri temizleme; dışarıdan alınan modelleri temiz bir veriyle yeniden ince ayar yapma.
- *Örnek:* 10.000 resimlik veri setine eklenen 50 "köşesinde sarı kare olan ve 'izin ver' etiketli" resim, modele gizli bir kapı açar. Temiz test setinde accuracy hiç değişmez.

**4. Model API'den kopyalanıyor (extraction).**
- *Tespit:* tek bir kullanıcıdan gelen çok sayıda ve olağandışı dağılımlı sorgu.
- *Çözüm:* rate limiting, sadece etiket döndürmek, sorgu desenlerini izlemek.
- *Örnek:* 100.000 sorguyla, orijinaliyle %95 aynı cevabı veren bir kopya model eğitilebilir.

**5. Tabular veride "gerçekçi olmayan" saldırılar test ediliyor.**
- *Tespit:* saldırı yaş = −3 ya da tutar = 0,0001 gibi imkânsız değerler üretiyor.
- *Çözüm:* saldırganın gerçekte değiştirebileceği özellikleri belirle (işlem tutarı evet, müşterinin doğum tarihi hayır) ve saldırıyı bu kısıtlarla yap.
- *Örnek:* fraud modelinde saldırgan tutarı ve saati değiştirebilir, ama kartın ülkesini değiştiremez.

## Sık yapılan hatalar

- **Robustness'ı rastgele gürültüyle ölçmek.** Rastgele gürültüye dayanıklılık, kasıtlı saldırıya dayanıklılık değildir.
- **Sadece FGSM ile test etmek.** FGSM zayıf bir saldırıdır; PGD ve AutoAttack kullan.
- **Accuracy ile robustness'ın aynı şey olduğunu sanmak.** En yüksek accuracy'li model çoğu zaman en kırılgan modeldir.
- **Saldırganı küçümsemek.** "Saldırgan modelimizi bilmez" varsayımı transferability yüzünden güvenli değildir.

## Kendini test et

<details><summary><b>1. Lineer bir modelin ağırlıkları (2, −1, 0,5), skor 1,2. FGSM ile ε = 0,3 kullanılırsa skor en fazla ne kadar düşer? Karar değişir mi?</b></summary>

Değişim = ε × Σ|w| = 0,3 × (2 + 1 + 0,5) = 0,3 × 3,5 = **1,05**. Yeni skor 1,2 − 1,05 = 0,15. Skor hâlâ pozitif, yani karar **değişmez**. ε'un en az 1,2 / 3,5 ≈ 0,34 olması gerekir.
</details>

<details><summary><b>2. Aynı ε ile rastgele gürültü ve FGSM eklendi. Neden FGSM modeli çok daha fazla etkiler?</b></summary>

FGSM'de her özelliğin değişikliği skoru aynı yöne iter, katkılar toplanır. Rastgele gürültüde katkıların bir kısmı artı, bir kısmı eksidir ve büyük ölçüde birbirini götürür. Özellik sayısı arttıkça bu fark daha da büyür.
</details>

<details><summary><b>3. Bir savunma ε = 0,5 gibi çok büyük bir değişikliğe karşı bile %70 robust accuracy veriyor. Neden şüphelenmelisin?</b></summary>

Bu kadar büyük bir değişiklikle görüntü tamamen başka bir şeye çevrilebilir. Bu durumda accuracy'nin sıfıra yakın olması beklenir. Sonuç büyük ihtimalle **gradient masking**: saldırı gradient'i kullanamadığı için başarısız oluyor, model gerçekten dayanıklı değil. Adaptive attack ile yeniden test edilmeli.
</details>

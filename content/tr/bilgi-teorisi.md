## Neden bu konu?

Bir classification modelini eğitirken minimize ettiğin **log loss**, bir decision tree'nin bölünme kararını veren **information gain**, bir LLM'in kalitesini ölçen **perplexity**, iki dağılımın ne kadar farklı olduğunu söyleyen **KL divergence**: bunların hepsi aynı fikirden gelir: **bilgi**, **sürpriz** ile ölçülür.

Bu konu, olasılık bölümünü machine learning'e bağlayan köprüdür. Formüller az, fikirler güçlüdür.

> **Gerçek hayatta:** Sahra çölünde yaşayan biri sana "yarın güneşli" derse pek bir şey öğrenmezsin; zaten öyle olacağını biliyordun. "Yarın kar yağacak" derse çok şaşırırsın ve çok şey öğrenirsin. Bilgi miktarı, haberin ne kadar **beklenmedik** olduğuyla ölçülür. Information theory bu sezgiyi sayıya çevirir.

## Sürpriz: bir olayın bilgi miktarı

Olasılığı $p$ olan bir olay gerçekleştiğinde yaşadığımız **sürpriz** (ya da bilgi miktarı):

$$I(x) = -\log_2 p(x) \quad \text{bit}$$

- $p(x)$: olayın olasılığı; $\log_2$: 2 tabanında logaritma. Olasılık küçüldükçe sürpriz büyür; sonuç "bit" birimindedir.

| Olay | Olasılık | Sürpriz |
|---|---|---|
| Adil paranın tura gelmesi | 1/2 | 1 bit |
| Zarın 6 gelmesi | 1/6 | 2,58 bit |
| 1.000 kişilik çekilişi kazanmak | 1/1000 | 9,97 bit |
| Kesin olan bir şey | 1 | 0 bit |

Neden logaritma? Çünkü bağımsız olayların bilgileri **toplanmalı**: iki adil parada iki tura gelmesi (olasılık 1/4) 2 bit bilgi vermeli. Olasılıklar çarpılır, logaritmaları toplanır. Logaritmanın tabanı birimi belirler: $\log_2$ **bit**, doğal logaritma $\ln$ **nat** verir. ML kütüphaneleri genelde $\ln$ kullanır.

**Bir bit** ne demek? Bir evet/hayır sorusunun cevabı. "20 soru" oyununda her soru (iyi sorulursa) olasılıkları yarıya böler ve 1 bit bilgi kazandırır. 20 soruyla $2^{20} \approx 1$ milyon nesne arasından birini bulabilirsin.

## Entropy: ortalama sürpriz

**Entropy**, bir dağılımın **ortalama** sürprizidir: bir sonuç gözlemlediğimizde ortalama ne kadar bilgi kazanırız? Ya da eşdeğeri: sonucu gözlemlemeden önce ne kadar **belirsizlik** vardır?

$$H(p) = -\sum_x p(x) \log_2 p(x)$$

- $p(x)$: $x$ sonucunun olasılığı; $-\log_2 p(x)$: o sonucun sürprizi. Toplam, sürprizlerin olasılıkla ağırlıklı ortalamasıdır.

- Bütün sonuçlar eşit olasılıklıysa entropy en büyüktür (en belirsiz durum). $k$ sonuç için $\log_2 k$.
- Bir sonuç kesinse entropy 0'dır.

<!-- fig:bitcurve -->

### Worked example: şehirlerin havası

Bir şehirde hava dağılımı: güneşli 1/2, bulutlu 1/4, yağmurlu 1/8, karlı 1/8.

$$H = \tfrac{1}{2} \cdot 1 + \tfrac{1}{4} \cdot 2 + \tfrac{1}{8} \cdot 3 + \tfrac{1}{8} \cdot 3 = 1{,}75 \text{ bit}$$

Dört eşit olasılıklı hava durumu olsaydı entropy $\log_2 4 = 2$ bit olurdu. Bu şehrin havası daha tahmin edilebilir, çünkü güneşli günler baskın.

**Sıkıştırma yorumu:** her gün havayı bir arkadaşına bit dizisiyle göndereceksin. Akıllı bir kod: güneşli = `0`, bulutlu = `10`, yağmurlu = `110`, karlı = `111`. Ortalama uzunluk: $\tfrac{1}{2} \cdot 1 + \tfrac{1}{4} \cdot 2 + \tfrac{1}{8} \cdot 3 + \tfrac{1}{8} \cdot 3 = 1{,}75$ bit. Entropy, mümkün olan **en kısa ortalama kod uzunluğudur**. ZIP, MP3 ve JPEG gibi sıkıştırma yöntemleri bu sınıra yaklaşmaya çalışır.

> **Gerçek hayatta:** Bir e-posta sınıflandırıcısı için "bu e-posta spam mi?" sorusunun entropy'si, gelen kutusundaki spam oranına bağlıdır. Spam oranı %50 ise belirsizlik 1 bit; %1 ise sadece 0,08 bit. Bu yüzden "her şeye spam değil" diyen aptal bir model, %1 spam'li bir kutuda %99 accuracy alır: belirsizlik zaten çok azdır.

## Cross-entropy: yanlış dağılımla yaşamanın bedeli

Gerçek dağılım $p$, ama sen dünyayı $q$ dağılımıyla tahmin ediyorsun (bir modelin çıktısı). Her sonuç $p$'ye göre gelir, ama sen her seferinde $-\log q(x)$ kadar şaşırırsın. Ortalama sürprizine **cross-entropy** denir:

$$H(p, q) = -\sum_x p(x) \log q(x)$$

Hava örneğinde model "her durum eşit olası" ($q = 1/4$ her biri) derse: $H(p, q) = -\sum p(x) \log_2 \tfrac{1}{4} = 2$ bit. Gerçek entropy 1,75 bitti; model 0,25 bit fazla şaşırıyor.

**Kural:** $H(p, q) \ge H(p)$. Eşitlik sadece $q = p$ iken olur. Hiçbir model gerçeğin kendi belirsizliğinin altına inemez.

<!-- sim:entropy -->

Simülasyonda dene:

- **Mükemmel model** seç: cross-entropy entropy'ye eşit, KL = 0.
- **Aşırı emin ve yanlış** seç: model "karlı"ya 0,95 veriyor ama gerçekte güneşli günler baskın. Cross-entropy 5,4 bite fırlıyor.
- Modelin bir çubuğunu sıfıra yakın sürükle: o sonuç gerçekleştiğinde sürpriz ∞'a gidiyor.

### Log loss = cross-entropy

Binary classification'da her örnek için gerçek dağılım kesindir: ya spam (1) ya değil (0). Model $\hat{p}$ = "spam olma olasılığı" verir. Cross-entropy formülü bu durumda:

$$\text{log loss} = -\big[y \log \hat{p} + (1 - y) \log(1 - \hat{p})\big]$$

Bu, **binary cross-entropy**'dir. Bütün örneklerin ortalamasını alınca modelin log loss'u çıkar. Çok sınıflı durumda softmax çıktısıyla **categorical cross-entropy** olur.

### Worked example: log loss neden emin ve yanlış modelleri cezalandırır?

Bir e-posta gerçekten spam ($y = 1$). Farklı tahminler için loss (doğal logaritmayla):

| Model tahmini $\hat{p}$ | Loss $= -\ln \hat{p}$ | Yorum |
|---|---|---|
| 0,90 | 0,105 | Emin ve doğru: küçük ceza |
| 0,60 | 0,511 | Kararsız ama doğru tarafta |
| 0,40 | 0,916 | Kararsız ve yanlış tarafta |
| 0,01 | 4,605 | Emin ve yanlış: çok büyük ceza |

Accuracy, 0,40 ile 0,01 arasında fark görmez (ikisi de "yanlış"). Log loss görür. Bu yüzden log loss, **olasılıkların kalitesini** (calibration) ölçer; sadece doğru/yanlış sınıflandırmayı değil.

Ayrıca: log loss'u minimize etmek, likelihood'u maksimize etmekle **aynı şeydir** (MLE). Bayesian vs frequentist konusundaki MLE fikri burada da karşımıza çıkıyor.

## KL divergence: iki dağılım arasındaki "mesafe"

Cross-entropy ile entropy arasındaki fark, modelin hatasının saf bedelidir. Buna **Kullback-Leibler (KL) divergence** denir:

$$D_{\mathrm{KL}}(p \,\|\, q) = H(p, q) - H(p) = \sum_x p(x) \log \frac{p(x)}{q(x)}$$

Özellikleri:

- Her zaman $\ge 0$; sadece $p = q$ iken 0.
- **Simetrik değildir:** $D_{\mathrm{KL}}(p \,\|\, q) \ne D_{\mathrm{KL}}(q \,\|\, p)$. Bu yüzden gerçek bir "mesafe" değil, bir "divergence"tır.

Asimetrinin anlamı: $D_{\mathrm{KL}}(p \,\|\, q)$, $p$'nin olası bulduğu ama $q$'nun neredeyse imkânsız saydığı sonuçları çok ağır cezalandırır ($q \to 0$ iken $\log(p/q) \to \infty$). Tersi yönde ise $q$'nun olası bulduğu ama $p$'nin imkânsız saydığı sonuçlar cezalandırılır.

> **Gerçek hayatta:** Bir ML modelini production'a aldın. Eğitim verisindeki bir feature'ın dağılımı $p$, bu haftaki canlı verideki dağılımı $q$. $D_{\mathrm{KL}}$ (ya da simetrik versiyonu **Jensen-Shannon divergence**, ya da bankacılıkta yaygın **PSI**: population stability index) büyükse **data drift** var demektir: model artık alışık olmadığı bir dünyada tahmin yapıyor ve yeniden eğitilmesi gerekebilir.

KL divergence'ın ML'deki başka yerleri:

- **Variational autoencoder (VAE):** loss'un bir parçası, öğrenilen latent dağılımın standart normale olan KL'sidir.
- **Knowledge distillation:** küçük "öğrenci" model, büyük "öğretmen" modelin olasılık dağılımına KL ile yaklaştırılır.
- **LLM fine-tuning (RLHF, DPO):** model güncellenirken orijinal modelden çok uzaklaşmasın diye bir KL cezası eklenir.
- **t-SNE:** yüksek boyuttaki komşuluk dağılımı ile 2 boyuttaki dağılım arasındaki KL minimize edilir.

## Information gain ve decision tree'ler

Bir decision tree her adımda şunu sorar: "Hangi feature'a göre bölersem, target hakkındaki belirsizlik en çok azalır?" Belirsizlikteki azalmaya **information gain** denir:

$$\text{IG} = H(\text{önce}) - \sum_{\text{dal}} \frac{n_{\text{dal}}}{n} H(\text{dal})$$

- $H(\text{önce})$: bölmeden önce target'ın entropy'si; $H(\text{dal})$: bir daldaki entropy.
- $n_{\text{dal}}$: daldaki örnek sayısı; $n$: toplam örnek sayısı. Dalların entropy'leri büyüklükleriyle ağırlıklandırılır.

### Worked example: churn

100 müşteri, 50'si churn etmiş. Başlangıç entropy'si $H = 1$ bit (tam belirsizlik).

**Seçenek 1: sözleşme tipine göre böl.**

- Aylık sözleşme (50 kişi): 40 churn, 10 kalan. $H = -(0{,}8 \log_2 0{,}8 + 0{,}2 \log_2 0{,}2) = 0{,}722$
- Yıllık sözleşme (50 kişi): 10 churn, 40 kalan. $H = 0{,}722$
- Ağırlıklı ortalama: $0{,}5 \times 0{,}722 + 0{,}5 \times 0{,}722 = 0{,}722$
- $\text{IG} = 1 - 0{,}722 = 0{,}278$ bit

**Seçenek 2: cinsiyete göre böl.** Her iki grupta da churn oranı %50 çıkıyor. Dallardaki entropy yine 1, $\text{IG} = 0$. Bu feature hiçbir şey anlatmıyor.

Ağaç, sözleşme tipiyle böler. (Scikit-learn'ün varsayılanı olan **Gini impurity** $1 - \sum p_i^2$ aynı fikrin daha hızlı hesaplanan bir benzeridir; pratikte genelde aynı bölünmeleri seçerler.)

## Mutual information: bir değişken diğeri hakkında ne kadar bilgi verir?

**Mutual information**, $X$'i bilmenin $Y$ hakkındaki belirsizliği ne kadar azalttığıdır:

$$I(X; Y) = H(Y) - H(Y \mid X) = D_{\mathrm{KL}}\big(p(x, y) \,\|\, p(x)\,p(y)\big)$$

- $H(Y)$: $Y$ hakkındaki belirsizlik; $H(Y \mid X)$: $X$'i öğrendikten sonra kalan belirsizlik.
- $p(x, y)$: joint dağılım; $p(x)\,p(y)$: iki değişken bağımsız olsaydı joint dağılım ne olurdu.

- $X$ ve $Y$ bağımsızsa $I = 0$.
- Information gain, aslında target ile bir feature arasındaki mutual information'dır.
- Correlation'dan farkı: **doğrusal olmayan** ilişkileri de yakalar. Çok değişkenli dağılımlar konusundaki $Y = X^2$ örneğinde correlation 0 iken mutual information büyüktü.

Kafe örneğimizdeki (kahve ve tatlı) joint tablonun mutual information'ı yaklaşık 0,36 bittir: kahve sayısını bilmek, tatlı sayısı hakkındaki belirsizliği yaklaşık 1,52 bitten 1,16 bite indirir.

ML'de: feature selection (`mutual_info_classif`), clustering sonuçlarını karşılaştırma (normalized mutual information), contrastive learning (CLIP gibi modeller görüntü ve metin arasındaki mutual information'ı artırmaya çalışır).

## Perplexity: LLM'lerin "kafa karışıklığı"

Bir dil modeli her adımda bir sonraki token için bir dağılım verir. Bir metin üzerindeki ortalama cross-entropy'si $H$ ise:

$$\text{perplexity} = 2^{H} \quad (\text{ya da } e^{H} \text{, nat kullanılıyorsa})$$

Sezgisel anlamı: model, her adımda ortalama **kaç eşit olasılıklı seçenek arasında** kararsız kalıyormuş gibi davranıyor. Perplexity 20 ise model, her kelimede sanki 20 kelime arasından rastgele seçiyormuş kadar şaşkın. Daha düşük perplexity, metni daha iyi "bekleyen" bir model demektir.

> **Gerçek hayatta:** "Türkiye'nin başkenti ..." cümlesinden sonra iyi bir model "Ankara"ya çok yüksek olasılık verir ve neredeyse hiç şaşırmaz. Rastgele bir kelime dizisinde ise her model şaşırır. Perplexity, bir dil modelinin dili ne kadar iyi öğrendiğinin klasik ölçüsüdür (ama sohbet kalitesini tek başına ölçmez).

## Machine learning'de nerede?

| Kavram | ML'deki yeri |
|---|---|
| Entropy | Decision tree bölünme kriteri, active learning (en belirsiz örneği etiketle), sınıf dengesizliğinin ölçüsü |
| Cross-entropy | Classification loss (binary / categorical), LLM eğitim loss'u |
| KL divergence | Data drift tespiti, VAE, knowledge distillation, RLHF/DPO'da KL cezası, t-SNE |
| Information gain | ID3/C4.5 decision tree'ler, feature önem sıralaması |
| Mutual information | Feature selection, clustering değerlendirme (NMI), contrastive learning |
| Perplexity | Dil modeli değerlendirme, topic model değerlendirme |
| Temperature | Softmax'ı ısıtınca/soğutunca çıktının entropy'si artar/azalır: LLM'lerde yaratıcılık ayarı |

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. log(0) ve sonsuz loss.**
- *Nasıl fark edilir:* eğitim sırasında loss `inf` ya da `nan` oluyor; model bir olasılığa tam 0 ya da 1 vermiş.
- *Nasıl çözülür:* olasılıkları $[\epsilon, 1 - \epsilon]$ aralığına kırp; daha iyisi, logit'lerden doğrudan sayısal olarak kararlı loss'u hesaplayan fonksiyonları kullan (`BCEWithLogitsLoss`, `log_softmax`). **Label smoothing** de yardımcı olur.

**2. Aşırı emin (overconfident) model.**
- *Nasıl fark edilir:* accuracy iyi ama log loss kötü; reliability diagram'da (calibration curve) model %95 dediğinde gerçek oran %70.
- *Nasıl çözülür:* **temperature scaling**, Platt scaling ya da isotonic regression ile kalibre et; regularization ve label smoothing kullan.

**3. KL'nin asimetrisini görmezden gelmek.**
- *Nasıl fark edilir:* $D_{\mathrm{KL}}(p \,\|\, q)$ ile $D_{\mathrm{KL}}(q \,\|\, p)$ çok farklı çıkıyor; ya da bir yönde sonsuz çıkıyor (bir dağılımda 0 olan yerde diğeri pozitif).
- *Nasıl çözülür:* drift ölçümü için simetrik ve sınırlı olan **Jensen-Shannon divergence** ya da PSI kullan; histogram bin'lerine küçük bir sabit ekle.

**4. Çok değerli feature'ların information gain'i şişirmesi.**
- *Nasıl fark edilir:* müşteri ID'si gibi her satırda farklı olan bir feature, en yüksek information gain'i alıyor (her dal tek kişi, entropy 0).
- *Nasıl çözülür:* **gain ratio** (C4.5) kullan, ID benzeri kolonları çıkar, ağacın derinliğini ve minimum yaprak büyüklüğünü sınırla.

## Python

```python
import numpy as np
from scipy.stats import entropy

p = np.array([0.5, 0.25, 0.125, 0.125])
q = np.array([0.25, 0.25, 0.25, 0.25])

print(entropy(p, base=2))                 # H(p) = 1.75 bit
print(entropy(p, q, base=2))              # KL(p||q) = 0.25 bit
print(-(p * np.log2(q)).sum())            # cross-entropy = 2.0 bit

# Log loss = cross-entropy (doğal log)
from sklearn.metrics import log_loss
y_true = [1, 1, 0, 0]
y_prob = [0.9, 0.6, 0.4, 0.01]            # spam olasılıkları
print(log_loss(y_true, y_prob))

# Information gain (churn örneği)
def H(*sayilar):
    s = np.array(sayilar) / sum(sayilar)
    s = s[s > 0]
    return -(s * np.log2(s)).sum()
ig = H(50, 50) - (0.5 * H(40, 10) + 0.5 * H(10, 40))
print(ig)                                 # 0.278 bit

# Mutual information ile feature selection
from sklearn.feature_selection import mutual_info_classif
# mi = mutual_info_classif(X, y, random_state=0)

# Perplexity
ortalama_ce_nat = 3.0                     # token başına ortalama cross-entropy
print(np.exp(ortalama_ce_nat))            # perplexity ~ 20
```

## Sık yapılan hatalar

- **Bit ile nat'ı karıştırmak.** scipy `entropy()` varsayılan olarak doğal logaritma (nat) kullanır; bit için `base=2` ver. 1 nat ≈ 1,44 bit.
- **KL'yi bir mesafe sanmak.** Simetrik değildir ve üçgen eşitsizliğini sağlamaz. "p ile q arasındaki KL" derken yönü belirt.
- **Düşük log loss'u her zaman iyi sanmak.** Log loss, sınıf dengesizliğinden etkilenir. %1 pozitifli bir veride "hep 0,01 de" diyen model bile düşük log loss alır. Bir baseline ile karşılaştır.
- **Cross-entropy'de p ve q'nun yerini değiştirmek.** $H(p, q)$'da ağırlıklar **gerçek** dağılımdan ($p$), logaritma **model**den ($q$) gelir.
- **Entropy'yi variance gibi yorumlamak.** Entropy sadece olasılıklara bakar, değerlere değil. {1, 2} ve {1, 1000} değerlerini eşit olasılıkla alan iki değişkenin entropy'si aynıdır (1 bit), ama variance'ları çok farklıdır.

## Kendini test et

<details><summary><b>1. Adil bir 8 yüzlü zarın entropy'si kaç bittir? Hileli bir zarda bir yüz %50, diğer 7 yüzün her biri eşit olasılıklıysa?</b></summary>

Adil zar: $\log_2 8 = 3$ bit. (3 evet/hayır sorusuyla sonucu bulursun.)

Hileli zar: bir yüz 1/2, diğer 7 yüzün her biri $1/14$.

$H = \tfrac{1}{2} \cdot 1 + 7 \cdot \tfrac{1}{14} \log_2 14 = 0{,}5 + 0{,}5 \times 3{,}807 \approx 2{,}40$ bit.

Hileli zar daha tahmin edilebilir, entropy daha düşük.
</details>

<details><summary><b>2. Bir model üç e-posta için spam olasılığı olarak 0,8, 0,3 ve 0,95 veriyor. Gerçek etiketler: spam, spam, spam değil. Ortalama log loss nedir (doğal log)? En çok hangi tahmin cezalandırıldı?</b></summary>

- 1. e-posta (spam, $\hat{p} = 0{,}8$): $-\ln 0{,}8 = 0{,}223$
- 2. e-posta (spam, $\hat{p} = 0{,}3$): $-\ln 0{,}3 = 1{,}204$
- 3. e-posta (spam değil, $\hat{p} = 0{,}95$): $-\ln(1 - 0{,}95) = -\ln 0{,}05 = 2{,}996$

Ortalama: $(0{,}223 + 1{,}204 + 2{,}996)/3 \approx 1{,}47$.

En büyük ceza üçüncü e-postada: model %95 eminken yanıldı.
</details>

<details><summary><b>3. Bir decision tree'de "müşteri ID" kolonu en yüksek information gain'i alıyor. Neden? Bu bir sorun mu?</b></summary>

Her müşteri ID'si tek bir satıra karşılık gelir. ID'ye göre bölünce her dalda tek bir müşteri kalır ve her dalın entropy'si 0 olur. Information gain, başlangıç entropy'sinin tamamına eşit olur: maksimum.

Evet, bu ciddi bir sorun: model eğitim verisini ezberler ve yeni bir müşteri için hiçbir şey söyleyemez (aşırı **overfitting**). Çözüm: ID benzeri kolonları feature'lardan çıkar; çok değerli feature'ları cezalandıran **gain ratio** kullan; `min_samples_leaf` ile yaprak büyüklüğünü sınırla.
</details>

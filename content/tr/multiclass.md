## Bu konu neden var?

Gerçek sınıflandırma problemleri çoğu zaman ikiden fazla sınıflıdır: bir destek talebi fatura, teknik arıza ya da iptal olabilir; bir görüntü kedi, köpek ya da kuş; bir işlem 10 harcama kategorisinden birine girer. Bazen de bir gözlem **aynı anda birden fazla** etikete sahiptir: bir film hem komedi hem dram, bir e-posta hem "acil" hem "faturayla ilgili". Bu sayfa üç soruyu yanıtlıyor: ikili sınıflandırıcıları çok sınıfa nasıl genişletiriz, olasılıklar nasıl üretilir ve başarı nasıl ölçülür?

> **Gerçek hayatta:** bir şirket müşteri taleplerini 3 kategoriye otomatik ayırıyor. Model %82 doğrulukla rapor ediliyor. Ama taleplerin yalnızca %7'si "iptal" ve modelin bunları yakalama oranı %50: iptal etmek isteyen her iki müşteriden biri yanlış ekibe gidiyor. Accuracy bunu gizliyor; sınıf bazında recall ve macro F1 gösteriyor.

## Üç strateji

| Strateji | Nasıl | K sınıf için model sayısı | Not |
|---|---|---|---|
| One-vs-rest (OvR) | Her sınıf için "bu sınıf mı, değil mi" | $K$ | Basit; skorlar arasında doğal bir denge yok |
| One-vs-one (OvO) | Her sınıf çifti için ayrı model, oylama | $K(K-1)/2$ | 4 sınıfta 6 model; SVM gibi yavaş modellerde küçük veriyle çalışır |
| Softmax (multinomial) | Tek model, olasılıklar birlikte | 1 (K skor) | Olasılıkların toplamı doğal olarak 1 |

Ağaçlar, k-NN ve Naive Bayes çok sınıfı doğrudan destekler; lojistik regresyon ve sinir ağları softmax'la, SVM genelde OvR ya da OvO ile genişletilir.

## Softmax

Model her sınıf için bir skor (logit) üretir: $z_k = \beta_{k0} + \beta_{k1}x_1 + \dots$. Softmax bu skorları olasılığa çevirir:

$$P(y = k \mid x) = \frac{e^{z_k}}{\sum_{j=1}^{K} e^{z_j}}$$

**Terimler:**
- $k$: olasılığını hesapladığımız sınıf; $j$ bütün sınıflar üzerinde dönen sayaç; $K$ sınıf sayısı.
- $z_k$: $k$. sınıfın **skoru** (logit), herhangi bir reel sayı. Büyük skor, o sınıfa daha çok kanıt demek.
- $e^{z_k}$: skoru pozitif bir sayıya çevirir; skorlar arasındaki farkları büyütür (1 birim fark ≈ 2,7 kat).
- $\sum_j e^{z_j}$: bütün sınıfların toplamı; bölerek olasılıkların toplamını 1 yapar.
- $P(y = k \mid x)$: $x$ gözlemi verildiğinde sınıfın $k$ olma olasılığı, 0 ile 1 arasında.

**Elle örnek:** skorlar $z = (2;\ 1;\ 0{,}1)$ (fatura, teknik, iptal).

| | Fatura | Teknik | İptal | Toplam |
|---|---|---|---|---|
| $z$ | 2 | 1 | 0,1 | |
| $e^z$ | 7,389 | 2,718 | 1,105 | 11,213 |
| Olasılık | **0,659** | 0,242 | 0,099 | 1 |

İki sınıflı durumda softmax lojistik regresyonun sigmoid'ine indirgenir. Skorlara aynı sabiti eklemek olasılıkları değiştirmez; yalnızca **farklar** önemli.

**Kayıp: cross-entropy.** Gerçek sınıfın olasılığının negatif logaritması:

$$J = -\frac{1}{n}\sum_{i=1}^{n} \ln \hat p_{i, y_i}$$

**Terimler:**
- $n$: gözlem sayısı.
- $y_i$: $i$. gözlemin gerçek sınıfı.
- $\hat p_{i, y_i}$: modelin $i$. gözlemin **gerçek** sınıfına verdiği olasılık. Diğer sınıfların olasılıkları kayba doğrudan girmez; toplam 1 olduğu için dolaylı etkilenir.
- Eksi işareti: $\ln$ 1'in altındaki sayılarda negatif, kaybı pozitif yapar.

Örnekte gerçek sınıf fatura ise kayıp $-\ln 0{,}659 = 0{,}42$; teknik ise $-\ln 0{,}242 = 1{,}42$; iptal ise $-\ln 0{,}099 = 2{,}32$.

## Çok sınıflı metrikler

3 sınıflı bir confusion matrix (satır = gerçek, sütun = tahmin), 140 destek talebi:

| | Tahmin fatura | Tahmin teknik | Tahmin iptal | Toplam |
|---|---|---|---|---|
| **Gerçek fatura** | **90** | 8 | 2 | 100 |
| **Gerçek teknik** | 6 | **20** | 4 | 30 |
| **Gerçek iptal** | 3 | 2 | **5** | 10 |

Her sınıf için, o sınıf "pozitif", diğerleri "negatif" sayılarak:

| Sınıf | Precision | Recall | F1 |
|---|---|---|---|
| Fatura | 90 / 99 = 0,909 | 90 / 100 = 0,900 | 0,905 |
| Teknik | 20 / 30 = 0,667 | 20 / 30 = 0,667 | 0,667 |
| İptal | 5 / 11 = 0,455 | 5 / 10 = 0,500 | 0,476 |

**Precision** = doğru tahmin / o sınıfa yapılan bütün tahminler (sütun toplamı). **Recall** = doğru tahmin / o sınıfın gerçek sayısı (satır toplamı). **F1** = ikisinin harmonik ortalaması: $2PR/(P+R)$ ([Confusion matrix](#confusion)).

Tek sayıya indirmenin üç yolu:

| Ortalama | Nasıl | F1 | Ne zaman |
|---|---|---|---|
| **Macro** | Sınıf F1'lerinin düz ortalaması: $(0{,}905 + 0{,}667 + 0{,}476)/3$ | **0,682** | Her sınıf eşit önemli; azınlık sınıfı görmek istiyorsan |
| **Weighted** | Sınıf büyüklüğüyle ağırlıklı | 0,823 | Sınıfların önemi sıklıklarıyla orantılıysa |
| **Micro** | Bütün TP, FP, FN'leri toplayıp tek hesap | **0,821** | Her **gözlem** eşit önemli; tek etiketli problemde accuracy'ye eşit |

Micro ile macro arasındaki 0,14'lük fark, modelin küçük sınıflarda çok daha kötü olduğunu söylüyor. Tek etiketli problemde micro precision = micro recall = micro F1 = accuracy (115/140 = 0,821), çünkü her yanlış tahmin bir sınıfta FP, ötekinde FN sayılır.

<!-- sim -->

## Multi-label: bir gözlem, birden fazla etiket

Multi-class'ta her gözlemin tam bir sınıfı var; **multi-label**'da her etiket ayrı bir evet/hayır sorusu. Softmax değil, her etiket için ayrı bir **sigmoid** kullanılır (olasılıkların toplamı 1 olmak zorunda değil). Basit yaklaşım: her etiket için bağımsız bir ikili sınıflandırıcı (binary relevance). Etiketler ilişkiliyse (aksiyon filmi çoğu zaman gerilim de) classifier chain gibi yöntemler etiketleri sırayla tahmin edip bir öncekini girdi yapar.

Metrikler:
- **Hamming loss:** yanlış atanan etiket oranı. 4 etiketli 2 filmde 8 etiket kararından 1'i yanlışsa 0,125.
- **Subset accuracy:** etiket kümesi **tam olarak** doğru tahmin edilen gözlem oranı; çok katı.
- **Etiket bazında F1** ve onların macro / micro ortalamaları.

## Python

```python
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.multiclass import OneVsRestClassifier, OneVsOneClassifier
from sklearn.metrics import classification_report, f1_score, confusion_matrix

# Softmax: scikit-learn'de çok sınıflı lojistik regresyon varsayılan olarak multinomial
soft = LogisticRegression(max_iter=1000)
ovr = OneVsRestClassifier(LogisticRegression(max_iter=1000))
ovo = OneVsOneClassifier(LogisticRegression(max_iter=1000))

# Softmax elle
z = np.array([2, 1, 0.1]); np.exp(z) / np.exp(z).sum()      # [0.659, 0.242, 0.099]

# Metrikler: confusion matrix'ten etiketleri üret
M = np.array([[90, 8, 2], [6, 20, 4], [3, 2, 5]])
y_true = np.repeat([0, 0, 0, 1, 1, 1, 2, 2, 2], M.ravel())
y_pred = np.repeat([0, 1, 2, 0, 1, 2, 0, 1, 2], M.ravel())
print(classification_report(y_true, y_pred, target_names=['fatura', 'teknik', 'iptal']))
f1_score(y_true, y_pred, average='macro')     # 0.682
f1_score(y_true, y_pred, average='micro')     # 0.821
f1_score(y_true, y_pred, average='weighted')  # 0.823

# Multi-label: Y bir 0/1 matrisi (n × etiket sayısı)
# from sklearn.multioutput import MultiOutputClassifier, ClassifierChain
# from sklearn.metrics import hamming_loss
```

## Sık yapılan hatalar

- **Dengesiz çok sınıflı problemde yalnız accuracy raporlamak:** küçük sınıflardaki başarısızlık görünmez; sınıf bazında rapor ve macro F1 ekle.
- **Multi-label problemde softmax kullanmak:** etiketler birbirini dışlamıyor; her etikete ayrı sigmoid.
- **OvR skorlarını olasılık gibi okumak:** her model ayrı eğitildiği için skorlar kalibre değildir; gerekiyorsa normalize et ve kalibre et.
- **Sınıflar arası maliyeti görmezden gelmek:** iptal talebini faturaya göndermek, faturayı tekniğe göndermekten pahalı olabilir; argmax yerine maliyet matrisiyle karar ver.
- **Stratified bölmeyi unutmak:** küçük sınıf bir test katında hiç olmayabilir ([Cross-validation](#capraz-dogrulama)).

## Kendini dene

<details><summary><b>1. Skorlar (0, 0, ln 2). Softmax olasılıkları kaç?</b></summary>

$e^z = (1;\ 1;\ 2)$, toplam 4: **(0,25; 0,25; 0,5)**.
</details>

<details><summary><b>2. 5 sınıf var. OvR ve OvO kaç model kurar?</b></summary>

OvR **5**, OvO $5 \cdot 4 / 2 = $ **10**.
</details>

<details><summary><b>3. Sınıf F1'leri 0,9; 0,8; 0,1, sınıf büyüklükleri 500, 400, 100. Macro ve weighted F1 kaç?</b></summary>

Macro: $(0{,}9 + 0{,}8 + 0{,}1)/3 = $ **0,60**. Weighted: $(450 + 320 + 10)/1000 = $ **0,78**.
</details>

<details><summary><b>4. Tek etiketli 3 sınıflı bir problemde accuracy %85. Micro F1 kaç?</b></summary>

**0,85**: tek etiketli problemde micro F1 accuracy'ye eşittir.
</details>

<details><summary><b>5. Bir haber hem "ekonomi" hem "politika" olabilir. Softmax mı, sigmoid mi?</b></summary>

**Her etikete ayrı sigmoid** (multi-label). Softmax etiketleri birbiriyle yarıştırır ve olasılıkları 1'e tamamlar; burada iki etiket birlikte yüksek olabilmeli.
</details>

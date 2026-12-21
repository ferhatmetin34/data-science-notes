## Bu konu neden var?

Üç banka ortak bir **fraud modeli** kurmak istiyor. Her bankanın kendi müşterileri ve kendi fraud örnekleri var; birlikte çok daha fazla fraud örüntüsü görürlerdi. Ama verilerini birleştiremezler: müşteri verisini başka bir bankaya ya da ortak bir sunucuya göndermek KVKK, GDPR ve bankacılık sırrı kurallarına takılır. Aynı durum başka yerlerde de var:

- **Hastaneler:** bir tümör tespit modeli için on hastanenin görüntüleri gerekir, ama hasta verisi hastaneden çıkamaz.
- **Telefonlar:** klavye uygulaması "sonraki kelime" tahminini milyonlarca kullanıcının yazdıklarıyla iyileştirmek ister, ama kullanıcıların mesajlarını sunucuya toplamak istemez.

**Federated learning** (FL) bu soruya şöyle cevap verir: **veriyi modele götürme, modeli veriye götür.** Her katılımcı (client) modeli kendi verisinde eğitir, sunucuya sadece **model güncellemesini** (ağırlıkları ya da gradient'leri) gönderir, sunucu bunları birleştirip yeni bir ortak model yapar. Veri hiçbir zaman yerinden çıkmaz.

> **Gerçek hayatta:** Google, Android klavyesi Gboard'un sonraki kelime tahmin modelini 2017'den itibaren federated learning ile eğitti: model telefonlarda, telefon şarjdayken ve Wi-Fi'deyken eğitiliyor, sunucuya sadece güncellemeler gidiyordu. "Federated learning" terimi ve FedAvg algoritması da Google'ın 2017 tarihli makalesinden geliyor (McMahan ve arkadaşları).

## Bir tur nasıl işler: FedAvg

**FedAvg** (Federated Averaging) en temel FL algoritmasıdır. Her **tur** (communication round) şöyle işler:

1. Sunucu global modeli $w$ bütün bankalara gönderir.
2. Her banka $k$, modeli kendi verisinde $E$ epoch eğitir ve yeni ağırlıklarını $w_k$ elde eder.
3. Bankalar $w_k$'yi sunucuya gönderir.
4. Sunucu **veri büyüklüğüyle ağırlıklı ortalama** alır:

$$w \leftarrow \sum_k \frac{n_k}{n}\, w_k$$

Burada $n_k$ bankanın örnek sayısı, $n$ toplam. Büyük bankanın sözü daha çok geçer, çünkü merkezi eğitimde de onun verisi loss'un daha büyük kısmını oluştururdu.

### Çözümlü örnek: üç banka, tek parametre

Sezgiyi görmek için modeli tek bir sayıya indirelim: $w$ (örneğin bir fraud skorundaki "gece işlemi" ağırlığı). Her bankanın kendi verisine göre en iyi $w$ değeri farklı:

| Banka | Örnek sayısı $n_k$ | Payı $n_k/n$ | Kendi en iyi $w$'si |
|---|---|---|---|
| A | 100 | 0,1 | 2,0 |
| B | 300 | 0,3 | 3,0 |
| C | 600 | 0,6 | 2,5 |

Her bankanın loss'u $L_k(w) = (w - w_k^*)^2$ biçiminde olsun. Bütün veri tek yerde olsaydı en iyi model, kendi en iyilerin ağırlıklı ortalaması olurdu: $0{,}1 \times 2{,}0 + 0{,}3 \times 3{,}0 + 0{,}6 \times 2{,}5 = 0{,}2 + 0{,}9 + 1{,}5 = $ **2,6**. Bakalım FedAvg buraya ulaşabiliyor mu.

**Learning rate 0,25, her turda 1 local adım ($E=1$).** Gradient $2(w - w_k^*)$, adım $w - 0{,}25 \cdot 2(w - w_k^*)$: her adım bankayı kendi en iyisine olan mesafenin **yarısı** kadar yaklaştırır. Başlangıç $w = 0$.

| Tur | Global $w$ (başta) | A'nın sonucu | B'nin sonucu | C'nin sonucu | Yeni global $w$ |
|---|---|---|---|---|---|
| 1 | 0 | 1,0 | 1,5 | 1,25 | $0{,}1 \cdot 1{,}0 + 0{,}3 \cdot 1{,}5 + 0{,}6 \cdot 1{,}25 = $ **1,30** |
| 2 | 1,30 | 1,65 | 2,15 | 1,90 | **1,95** |
| 3 | 1,95 | 1,975 | 2,475 | 2,225 | **2,275** |

Hedefe (2,6) olan mesafe her turda yarıya iniyor: 2,6 → 1,3 → 0,65 → 0,325. Global model 2,6'ya yakınsıyor ve hiçbir banka verisini göndermedi; sadece birer sayı gönderdiler.

### Local epoch: iletişimden tasarruf

$E = 1$ ile FedAvg, merkezi gradient descent'in aynısıdır, ama her adım için bir iletişim turu gerekir. Gerçek bir modelde her tur, örneğin 100 MB'lık ağırlıkların 1.000 telefona gidip gelmesi demektir; iletişim, hesaplamadan çok daha pahalıdır.

Çözüm: her turda **birden fazla local adım** atmak. Aynı örnekte $E = 3$: her banka bir turda mesafenin $1 - 0{,}5^3 = 0{,}875$'ini kapatır.

- Tur 1: A → 1,75, B → 2,625, C → 2,1875. Ortalama: $0{,}175 + 0{,}7875 + 1{,}3125 = $ **2,275**.

$E = 1$ ile 3 turda vardığımız yere $E = 3$ ile **tek turda** vardık. Bu örnekte local adımların hiçbir yan etkisi yok, çünkü üç bankanın loss eğrisinin şekli aynı. Gerçek hayatta öyle değil.

## Non-IID data: asıl zorluk

Merkezi eğitimde veri karıştırılır ve her mini-batch bütün veriyi temsil eder (IID: independent and identically distributed). FL'de her client'ın verisi **kendi dünyasından** gelir:

| Non-IID türü | Örnek |
|---|---|
| **Label skew** | Turistik bölgedeki bankada fraud oranı %3, diğerinde %0,3 |
| **Feature skew** | Bir bankanın müşterileri genç ve dijital, diğerininki yaşlı ve şubeye gelen |
| **Quantity skew** | Bir bankada 10 milyon işlem, diğerinde 50 bin |
| **Concept shift** | Aynı örüntü farklı anlam taşıyor: gece 3'te yurt dışı işlem bir bankada fraud, havacılık çalışanlarına hizmet veren diğerinde normal |
| **Telefonlarda** | Her kullanıcı kendi dilinde, kendi konularında yazar; bir telefonda sadece birkaç yüz cümle vardır |

### Çözümlü örnek: client drift

İki hastane, eşit büyüklükte. Tek parametreli bir model ve farklı **şekilde** loss'lar:

- Hastane 1: $L_1(w) = \tfrac12 (w - 0)^2$. Kendi en iyisi 0; loss eğrisi yatık.
- Hastane 2: $L_2(w) = \tfrac92 (w - 4)^2$. Kendi en iyisi 4; loss eğrisi **9 kat dik** (verisi parametreyi çok daha kesin belirliyor).

**Merkezi en iyi model:** ortak loss'un türevi $\tfrac12\big(w + 9(w - 4)\big) = 0$ → $10w = 36$ → $w^* = $ **3,6**. Dik loss'lu hastane modeli kendine çekiyor.

**FedAvg, çok sayıda local adımla:** her hastane kendi verisinde eğitime devam ettikçe kendi en iyisine varır: Hastane 1 → 0, Hastane 2 → 4. Ortalama: $(0 + 4)/2 = $ **2**. Sonraki turda iki hastane yine 0 ve 4'e gider; global model 2'de takılır. Hata: $3{,}6 - 2 = 1{,}6$.

**FedAvg, $E = 1$, learning rate 0,1:** $w = 2$'den başlayalım.
- Hastane 1: $2 - 0{,}1 \cdot 2 = 1{,}8$
- Hastane 2: $2 - 0{,}1 \cdot 9 \cdot (2 - 4) = 3{,}8$
- Ortalama: **2,8**. Bir tur daha: Hastane 1 → 2,52, Hastane 2 → 3,88, ortalama **3,2**. Global model 3,6'ya doğru ilerliyor.

Bu olgunun adı **client drift**: local adımlar arttıkça her client kendi en iyisine "kayar", ve kendi en iyilerin ortalaması global en iyi model değildir. Fark, loss eğrilerinin **şekli** farklı olduğunda doğar; veri ne kadar non-IID ise o kadar büyür. Karşılığında bir trade-off var: $E$ büyüdükçe daha az tur (daha az iletişim), ama daha büyük drift.

### Client drift'e karşı çözümler

- **Daha küçük $E$ ve learning rate:** basit, ama tur sayısı artar.
- **FedProx:** her client'ın loss'una global modelden uzaklaşma cezası eklenir: $L_k(w) + \tfrac{\mu}{2}\lVert w - w_{\text{global}}\rVert^2$. Bir yay gibi: client kendi en iyisine doğru giderken yay onu global modele geri çeker. $\mu = 0$ FedAvg'dir; $\mu$ büyüdükçe drift azalır ama ilerleme yavaşlar.
- **SCAFFOLD:** her client kendi gradient'inin global gradient'ten ne kadar saptığını (control variate) tahmin eder ve local adımlarda bu sapmayı çıkarır. Drift'i neredeyse tamamen yok eder, karşılığında iki kat veri gönderilir.
- **Personalization:** belki tek bir global model zaten doğru hedef değildir. Global modeli başlangıç noktası alıp her client'ta biraz fine-tune etmek (ya da modelin son katmanını client'a özel tutmak, FedPer), hem ortak örüntülerden hem yerel farklardan yararlanır.
- **Clustered FL:** benzer client'ları gruplayıp her gruba ayrı bir model.

## Simülasyon: drift ve iletişim

Üç bankanın loss'ları iki boyutlu bir parametre uzayında. Denemeler:

- **E = 1:** global model yıldıza (merkezi en iyi model) ulaşıyor ama daha çok tur gerekiyor.
- **E'yi 20-50'ye çıkar:** tur sayısı azalıyor, ama mor halka (FedAvg'nin vardığı nokta) yıldızdan uzaklaşıyor: client drift.
- **FedProx μ'yü artır:** mor halka yıldıza geri yaklaşıyor, tur sayısı yeniden artıyor.
- **Non-IID derecesini 0'a çek:** bütün bankalar aynı; drift kayboluyor.

<!-- sim -->

## FL türleri

| | Cross-device | Cross-silo |
|---|---|---|
| Client'lar | Milyonlarca telefon, saat, IoT cihazı | 2-100 kurum: bankalar, hastaneler |
| Her client'ta veri | Az (birkaç yüz örnek) | Çok (milyonlarca kayıt) |
| Erişilebilirlik | Her turda küçük bir kısmı çevrimiçi (şarjda, Wi-Fi'de) | Hep çevrimiçi |
| Her tur | Rastgele örneklenen birkaç bin client | Bütün client'lar |
| Tipik sorun | İletişim, kopan cihazlar (straggler) | Non-IID, güven, hukuki anlaşmalar |

**Horizontal vs vertical FL:**

- **Horizontal FL:** client'lar **aynı feature'lara**, **farklı müşterilere** sahip. Farklı şehirlerdeki iki banka: aynı kolonlar, farklı satırlar. FedAvg bu durum içindir.
- **Vertical FL:** client'lar **aynı müşterilere**, **farklı feature'lara** sahip. Bir banka (gelir, kredi geçmişi) ve bir e-ticaret şirketi (alışveriş davranışı) aynı kişiler için birlikte bir kredi modeli kurmak istiyor: aynı satırlar, farklı kolonlar. Önce ortak müşteriler, kimlikler açığa çıkmadan bulunur (private set intersection); sonra model parçalara bölünür, her taraf kendi kolonları üzerinde bir alt model hesaplar ve sadece ara çıktıları paylaşır (split learning).

## FL kendiliğinden gizli değildir

"Veri yerinden çıkmıyor" doğru, ama gönderilen **güncellemeler** de bilgi taşır.

### Çözümlü örnek: tek bir müşterinin gradient'i, müşterinin kendisidir

Bir client'ın tek bir müşterisi var ve model $\hat y = w_1 x_1 + w_2 x_2 + b$, loss $(\hat y - y)^2$. Müşteri: $x = (3, 5)$, $y = 10$. Model: $w = (1, 1)$, $b = 0$.

- Tahmin: $\hat y = 3 + 5 = 8$, hata $e = \hat y - y = -2$.
- Gradient'ler: $\partial L/\partial w = 2e\,x = (-12, -20)$, $\partial L/\partial b = 2e = -4$.

Sunucu bu üç sayıyı görüyor. $\partial L/\partial w$'yi $\partial L/\partial b$'ye bölerse: $(-12, -20) / (-4) = $ **(3, 5)**. Müşterinin feature'ları tam olarak geri elde edildi. Büyük modellerde ve batch'lerde bu kadar kolay değildir, ama **gradient inversion** saldırıları görüntüleri ve metinleri gradient'lerden şaşırtıcı ölçüde geri kurabilir. **Membership inference** saldırıları da belirli bir kişinin bir client'ın verisinde olup olmadığını tahmin edebilir.

### Secure aggregation: sunucu sadece toplamı görsün

Sunucunun tek tek güncellemelere ihtiyacı yok, sadece toplamlarına ihtiyacı var. **Secure aggregation**, client'ların güncellemelerini birbirini götüren rastgele maskelerle gizler.

**Çözümlü örnek:** A, B, C'nin güncellemeleri 2, 3 ve 5. Her client çifti, gizlice ortak bir rastgele sayı üzerinde anlaşır: $r_{AB} = 7$, $r_{AC} = -4$, $r_{BC} = 10$. Kural: çiftin "küçük" harfli üyesi maskeyi ekler, diğeri çıkarır.

- A gönderir: $2 + r_{AB} + r_{AC} = 2 + 7 - 4 = $ **5**
- B gönderir: $3 - r_{AB} + r_{BC} = 3 - 7 + 10 = $ **6**
- C gönderir: $5 - r_{AC} - r_{BC} = 5 + 4 - 10 = $ **−1**

Sunucu 5, 6, −1 görüyor; hiçbiri gerçek değer değil. Ama toplam $5 + 6 - 1 = 10 = 2 + 3 + 5$: maskeler birbirini götürdü. Gerçek protokoller, bir client turun ortasında koparsa maskelerin nasıl kurtarılacağını da ele alır.

### Differential privacy

Secure aggregation sunucudan saklar, ama **son model** yine de eğitim verisini ezberlemiş olabilir. Çözüm, her client'ın güncellemesini kırpıp (clipping) üzerine kalibre edilmiş gürültü eklemektir (DP-FedAvg). Böylece hiçbir tek kişinin verisi son modeli fark edilir ölçüde değiştiremez. Ayrıntılar: [Differential privacy](#differential-privacy).

### Kötü niyetli client'lar

Bir client sahte güncellemeler göndererek modeli bozabilir (**model poisoning**) ya da belirli bir girdide yanlış çıktı veren gizli bir arka kapı yerleştirebilir (backdoor). Ağırlıklı ortalama buna karşı çok kırılgandır.

**Örnek:** dört client'ın güncellemeleri 2,4, 2,6, 2,5 ve 50. Ortalama: $57{,}5 / 4 = $ **14,4**. Tek bir client modeli altı kat uzağa taşıdı. **Median** ise $(2{,}5 + 2{,}6)/2 = $ **2,55**. Robust aggregation yöntemleri (coordinate-wise median, trimmed mean, Krum) bu yüzden kullanılır, karşılığında non-IID verideki meşru farklılıklar da bastırılabilir.

## Problemler ve çözümleri

| Problem | Belirti | Çözüm |
|---|---|---|
| Client drift (non-IID) | Global model merkezi modelden kötü; daha fazla local epoch işi kötüleştiriyor | Küçük $E$, FedProx, SCAFFOLD, personalization |
| İletişim maliyeti | Turlar çok uzun, cihazlar veri paketinden şikâyetçi | Daha fazla local epoch, güncellemeleri sıkıştırma (quantization, sparsification), her turda client örnekleme |
| Kopan / yavaş client'lar | Tur, en yavaş client'ı bekliyor | Asenkron FL, zaman aşımı, kısmi katılım |
| Gradient'lerden veri sızıntısı | Gradient inversion, membership inference | Secure aggregation, differential privacy, büyük local batch |
| Kötü niyetli client | Model aniden bozuluyor ya da backdoor | Robust aggregation, update norm sınırı, anomali tespiti |
| Değerlendirme | Merkezi bir test seti yok | Her client kendi test setinde ölçer, sunucu metrikleri ağırlıklı toplar; client'lar arası performans farkına da bak (fairness) |
| Feature tanımları farklı | Bir bankada "aktif müşteri" 30 gün, diğerinde 90 gün | Ortak feature sözlüğü, şema ve ön işleme anlaşması turlardan önce |

## ML'de nerede karşına çıkar

- **Mobil klavye ve ses asistanları:** sonraki kelime tahmini, "Hey Google / Siri" tetik kelimesi.
- **Sağlık:** hastaneler arası tıbbi görüntü modelleri (tümör segmentasyonu, akciğer röntgeni).
- **Finans:** bankalar arası fraud ve kara para aklama (AML) modelleri; bir bankanın gördüğü dolandırıcılık örüntüsünü diğerinin modeli de öğrenir.
- **IoT ve endüstri:** fabrikalardaki makinelerden predictive maintenance, araçlardan sürüş verisi.
- **Reklam ve öneri (vertical FL):** farklı şirketlerin aynı kullanıcılar hakkındaki feature'larını birleştirmek.

## Python

```python
import numpy as np

rng = np.random.default_rng(0)

def make_client(n, shift, fraud_rate):
    # feature skew (shift) + label skew (fraud_rate)
    y = (rng.uniform(size=n) < fraud_rate).astype(float)
    X = rng.normal(0, 1, (n, 3)) + shift + 1.5 * y[:, None] * np.array([1.0, -0.5, 0.8])
    return np.column_stack([X, np.ones(n)]), y

clients = [make_client(2000, 0.0, 0.02),    # banka A: az fraud
           make_client(6000, 1.0, 0.10),    # banka B: farklı müşteriler, çok fraud
           make_client(12000, -0.5, 0.05)]  # banka C: en büyük
sig = lambda z: 1 / (1 + np.exp(-z))

def local_train(w, X, y, epochs, lr=0.1, batch=64, mu=0.0):
    w0, w = w.copy(), w.copy()
    for _ in range(epochs):
        idx = rng.permutation(len(y))
        for s in range(0, len(y), batch):
            b = idx[s:s + batch]
            grad = X[b].T @ (sig(X[b] @ w) - y[b]) / len(b) + mu * (w - w0)   # mu > 0: FedProx
            w -= lr * grad
    return w

def fedavg(rounds=30, epochs=1, mu=0.0):
    w = np.zeros(4)
    n = np.array([len(y) for _, y in clients])
    for r in range(rounds):
        local = [local_train(w, X, y, epochs, mu=mu) for X, y in clients]   # her bankada, paralel
        w = sum(nk * wk for nk, wk in zip(n, local)) / n.sum()              # sunucu: ağırlıklı ortalama
    return w

def logloss(w):
    X = np.vstack([c[0] for c in clients]); y = np.concatenate([c[1] for c in clients])
    p = np.clip(sig(X @ w), 1e-9, 1 - 1e-9)
    return -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))

# Referans: bütün veri tek yerde (gerçekte yapılamayan şey)
Xall = np.vstack([c[0] for c in clients]); yall = np.concatenate([c[1] for c in clients])
w_central = local_train(np.zeros(4), Xall, yall, epochs=30)
print("merkezi", round(logloss(w_central), 4))                  # ~0.138
for E in [1, 5, 20]:
    print(f"FedAvg E={E}", round(logloss(fedavg(epochs=E)), 4))  # E büyüdükçe client drift: ~0.144 → ~0.152
print("FedProx E=20", round(logloss(fedavg(epochs=20, mu=0.5)), 4))
```

Gerçek bir sistem için hazır framework'ler: **Flower** (`flwr`, framework'ten bağımsız, en yaygın), **TensorFlow Federated**, **NVIDIA FLARE** (sağlıkta yaygın), **FATE** (vertical FL, finans), **PySyft**. Flower'da bir client, `fit` (kendi verisinde eğit, ağırlıkları döndür) ve `evaluate` metodlarını yazar; sunucu tarafında `FedAvg`, `FedProx` gibi stratejiler hazırdır.

## Sık yapılan hatalar

- **"Veri paylaşılmıyor, o halde gizlilik tamam" sanmak:** güncellemeler de bilgi sızdırır. Secure aggregation ve differential privacy düşün.
- **Basit ortalama almak:** 100 örnekli client ile 1 milyon örnekli client'ın güncellemesini eşit saymak. FedAvg, $n_k$ ile ağırlıklandırır.
- **IID varsayımıyla tasarlamak:** simülasyonda veriyi rastgele bölüp güzel sonuç almak, gerçek non-IID client'larda hayal kırıklığı.
- **Local epoch'u körü körüne artırmak:** iletişim azalır ama drift artar; $E$ bir hiperparametredir.
- **Ön işlemeyi unutmak:** normalizasyon için ortalama ve standart sapma her client'ta ayrı hesaplanırsa feature'lar farklı ölçeklerde olur. Global istatistikler de federated biçimde (toplamlar üzerinden) hesaplanmalıdır.
- **Tek bir global metrikle yetinmek:** ortalama iyi görünürken küçük bir client için model çok kötü olabilir. Client bazında metrik raporla.

## Kendini test et

<details><summary><b>1. İki client: A'da 200 örnek, local eğitim sonrası $w_A = 1{,}0$; B'de 800 örnek, $w_B = 2{,}0$. FedAvg'nin yeni global modeli nedir? Basit ortalama ne olurdu?</b></summary>

FedAvg: $\frac{200}{1000} \cdot 1{,}0 + \frac{800}{1000} \cdot 2{,}0 = 0{,}2 + 1{,}6 = $ **1,8**. Basit ortalama: $(1{,}0 + 2{,}0)/2 = 1{,}5$. Bütün veri tek yerde olsaydı B'nin verisi loss'un %80'ini oluştururdu; FedAvg bunu yansıtır.
</details>

<details><summary><b>2. Bir ekip $E = 1$'den $E = 20$'ye geçince eğitimin 15 kat daha az turda bittiğini ama doğruluğun 4 puan düştüğünü gördü. Ne oluyor, ne önerirsin?</b></summary>

**Client drift.** Veri non-IID; her client 20 epoch boyunca kendi en iyisine doğru kayıyor ve ortalamaları global en iyi modelden uzakta kalıyor. Öneriler: $E$'yi ara bir değere indir (örneğin 3-5) ve tur sayısı ile doğruluğu birlikte çiz; FedProx ile $\mu$ ekle; SCAFFOLD dene; client'lar gerçekten çok farklıysa personalization (global model + local fine-tuning) düşün.
</details>

<details><summary><b>3. Secure aggregation: client'ların güncellemeleri 4, −1 ve 6. Maskeler $r_{AB} = 3$, $r_{AC} = 8$, $r_{BC} = -5$ (A ekler; B, $r_{AB}$'yi çıkarır ve $r_{BC}$'yi ekler; C ikisini de çıkarır). Sunucu ne görür, toplam ne çıkar?</b></summary>

- A: $4 + 3 + 8 = 15$
- B: $-1 - 3 + (-5) = -9$
- C: $6 - 8 - (-5) = 3$

Sunucu 15, −9, 3 görür. Toplam: $15 - 9 + 3 = $ **9** $= 4 - 1 + 6$. Tek tek değerler gizli kaldı, toplam doğru.
</details>

<details><summary><b>4. Bir client'ın tek bir müşterisi var. Model $\hat y = w x + b$, kayıp $(\hat y - y)^2$. Sunucu gradient'leri görüyor: $\partial L / \partial w = 24$, $\partial L / \partial b = 6$. Müşterinin $x$ değeri nedir?</b></summary>

$\partial L/\partial w = 2e\,x$ ve $\partial L/\partial b = 2e$. Oran: $x = 24 / 6 = $ **4**. Tek bir örneğin gradient'i, örneğin kendisini ele verir. Bu yüzden client'lar büyük batch'lerle eğitilir, güncellemeler secure aggregation ile toplanır ve gerekiyorsa differential privacy eklenir.
</details>

<details><summary><b>5. Bir banka ve bir e-ticaret şirketi aynı müşteriler için ortak bir kredi risk modeli kurmak istiyor. Bankada gelir ve kredi geçmişi, e-ticaret şirketinde alışveriş davranışı var. Hangi tür FL uygundur, ilk adım nedir?</b></summary>

**Vertical FL:** aynı müşteriler (satırlar), farklı feature'lar (kolonlar). İlk adım, iki tarafın ortak müşterilerini, kimlikleri birbirine açmadan bulmaktır (private set intersection). Sonra model iki parçaya bölünür; her taraf kendi kolonlarından bir ara temsil hesaplar, sadece bu ara çıktılar (ve geri yayılan gradient'ler) paylaşılır. FedAvg burada doğrudan uygulanamaz, çünkü iki taraf aynı modelin aynı parametrelerini eğitmiyor.
</details>

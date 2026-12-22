# Deployment architectures, Docker ve cloud

**Deployment**, eğitilmiş bir modeli gerçek kullanıcıların ve sistemlerin kullanabileceği hâle getirmektir. Notebook'taki model sadece senin bilgisayarında tahmin üretir; deploy edilmiş model ise bir uygulamanın, bir web sitesinin ya da bir raporun parçası olur.

Bu sayfa üç soruya cevap veriyor: Model **nerede** çalışacak (mimari)? **Nasıl** paketlenecek (format, Docker)? Canlıya **nasıl güvenle** çıkacak (rollout)?

> **Gerçek hayatta:** Bir aşçının yemeği üç farklı şekilde müşteriye ulaşabilir: restoranda sıcak servis (online API), paketlenip dondurulmuş hâlde markete gönderilmesi (batch) ya da tarifin müşteriye verilip evde yapılması (uygulamaya gömülü model). Yemek aynı, ama hız, maliyet ve güncelleme kolaylığı çok farklı.

## 1. Canlı bir modelin dört katmanı

Canlıya sadece model dosyası çıkmaz. Bir tahmin isteği dört katmandan geçer:

<!-- fig:deploylayers -->

En önemli kural: **eğitimde ve canlıda aynı feature kodu çalışmalıdır.** Eğitimde Python'da yazılmış bir feature, canlıda başka bir ekip tarafından Java'da yeniden yazılırsa küçük farklar kaçınılmazdır ve model sessizce yanlış tahmin yapar (training-serving skew, bkz. [ML system architecture](#ml-sistem)).

## 2. Mimari seçenekleri

| mimari | tahmin ne zaman | artı | eksi |
|---|---|---|---|
| **uygulamaya gömülü** | anında, cihazda | çok hızlı, internetsiz çalışır, veri cihazda kalır | model değişince uygulama yeniden dağıtılır |
| **ayrı model API'si** | istek gelince | bağımsız ölçeklenir ve güncellenir | ağ gecikmesi, ayrı bir servis işletmek |
| **stream** (Kafka, Flink) | event akarken | sürekli veriye anında tepki | en karmaşık seçenek |
| **offline batch** | önceden, toplu | basit, ucuz, hataya toleranslı | tahminler güncel değil |

**Elle örnek (mobil uygulamaya gömülü model):** Model telefon uygulamasının içinde. Modelde bir hata bulundu ve düzeltildi. Yeni model ancak yeni bir uygulama sürümüyle gider: mağaza onayı birkaç gün sürer, kullanıcılar da güncellemeyi yavaş yapar. Kullanıcıların ilk hafta %40'ı, ilk ay %70'i güncellesin. 1 milyon kullanıcı varsa düzeltmeden bir ay sonra bile **300.000 kişi** hâlâ hatalı modeli kullanıyor. Ayrı bir model API'sinde aynı düzeltme dakikalar içinde herkese ulaşır. Bu yüzden gömülü model ancak hız, internetsiz çalışma ya da gizlilik gerçekten gerekiyorsa seçilir.

Ara çözüm: uygulama modeli açılışta sunucudan indirir (remote model download). Böylece model, uygulama sürümünden bağımsız güncellenebilir.

<!-- sim:archpick -->

## 3. Modeli paketlemek: formatlar

| format | ne | dikkat |
|---|---|---|
| pickle / joblib | Python nesnesini olduğu gibi kaydeder | sadece Python; aynı kütüphane sürümleri gerekir; **güvenmediğin bir pickle dosyasını asla açma**, açılırken kod çalıştırabilir |
| ONNX | dilden bağımsız, standart model formatı | C++, C#, Java, JavaScript ve mobilde hızlı çalışır |
| PMML, PFA | dilden bağımsız eski standartlar (XML / JSON) | klasik modeller için; bankalarda hâlâ yaygın |
| MLeap | Spark ML pipeline'larını Spark olmadan çalıştırır | Spark'ta eğitip hafif bir serviste sunmak için |
| MLflow model | model + ortam + girdi şeması paketi | registry ile birlikte kullanılır |
| TorchScript, TF SavedModel, GGUF | derin öğrenme ve LLM formatları | GPU / özel sunucularla |

Format seçmenin basit kuralı: canlı sistem Python ise joblib ya da MLflow yeterlidir. Model başka bir dilde ya da cihazda çalışacaksa ONNX, PMML/PFA ya da MLeap gibi dilden bağımsız bir format seçilir.

## 4. Docker ve cloud

Model, kütüphaneleri ve servis koduyla birlikte bir **Docker imajına** konur. Böylece "benim bilgisayarımda çalışıyordu" sorunu ortadan kalkar: aynı imaj test ortamında ve canlıda birebir aynı çalışır. Docker'ın ayrıntıları [Docker](#docker) sayfasında. Bir not: container'lar kalıcı değildir; container silinince içine yazılan dosyalar da gider. Loglar ve tahmin kayıtları **volume**'lara ya da dış bir depoya yazılmalıdır.

İmaj nerede çalışacak?

| seçenek | ne yönetirsin | örnek | ne zaman |
|---|---|---|---|
| IaaS (sanal makine) | işletim sistemi, Docker, ölçekleme | EC2, Compute Engine | tam kontrol gerekiyorsa |
| container platformu | sadece imaj ve ayarlar | [Kubernetes](#kubernetes), ECS, Cloud Run | çoğu model API'si |
| serverless | sadece fonksiyon | Lambda, Cloud Functions | seyrek ve küçük istekler |
| yönetilen ML servisi | sadece model | SageMaker, Vertex AI, Azure ML | hızlı başlamak, az platform ekibi |

Ayrıntılar ve maliyet karşılaştırması: [Cloud](#cloud), [FinOps](#finops).

**Elle örnek (kaç makine gerekir?):** Model API'si yoğun saatte saniyede 2.000 istek alıyor. Yük testinde bir pod, p99 gecikme 50 ms'nin altında kalacak şekilde saniyede 250 istek karşılıyor. 2.000 / 250 = 8 pod. Bir pod çökerse ya da trafik ani artarsa diye %25 pay: 8 × 1,25 = **10 pod**. HPA en az 10, en fazla 20 pod olarak ayarlanır.

## 5. Basit bir model API'si

```python
# app.py
import joblib, time, logging
import pandas as pd
from fastapi import FastAPI
from pydantic import BaseModel, Field

MODEL_VERSION = "churn-model:9"
pipe = joblib.load("model.joblib")          # feature dönüşümleri + model tek dosyada
app = FastAPI()

class Customer(BaseModel):                  # 1. veri katmanı: girdi doğrulama
    age: int = Field(ge=18, le=110)
    tenure_months: int = Field(ge=0)
    monthly_spend: float = Field(ge=0)
    city: str
    plan: str

@app.get("/health")
def health():
    return {"status": "ok", "model": MODEL_VERSION}

@app.post("/predict")
def predict(c: Customer):
    t0 = time.perf_counter()
    X = pd.DataFrame([c.model_dump()])
    score = float(pipe.predict_proba(X)[0, 1])   # 2. ve 3. katman: aynı pipeline
    logging.info({"model": MODEL_VERSION, "input": c.model_dump(), "score": score,
                  "ms": round((time.perf_counter() - t0) * 1000, 1)})   # 4. katman: log
    return {"churn_probability": round(score, 4), "model": MODEL_VERSION}
```

```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt     # sürümler sabit
COPY app.py model.joblib ./
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8080"]
```

## 6. Canlıya güvenle çıkmak

Yeni bir modeli bir anda bütün kullanıcılara açmak risklidir. Kademeli yöntemler:

| yöntem | nasıl | ne zaman |
|---|---|---|
| **shadow** | yeni model canlı trafikte tahmin üretir ama kararlarda kullanılmaz; sadece eskisiyle karşılaştırılır | yüksek riskli kararlar (kredi, fraud) |
| **canary** | yeni model önce trafiğin %1–5'ine açılır, sorun yoksa artırılır | çoğu durum |
| **blue-green** | iki tam ortam; trafik tek seferde yenisine geçer, sorun olursa geri döner | hızlı geri dönüş gerekiyorsa |
| **A/B testi** | iki model rastgele gruplara verilir, iş metriği karşılaştırılır | iş etkisini ölçmek için ([A/B testi](#ab-testi)) |

Canary ve blue-green'in simülasyonu [CI/CD](#ci-cd) sayfasında. Her yöntemde **rollback** tek adım olmalıdır: önceki model versiyonu registry'de hazır bekler.

**Elle örnek (shadow):** Yeni fraud modeli 1 hafta shadow modda çalıştı: 2 milyon işlemde eski model 1.200, yeni model 1.450 işlemi işaretledi. Etiketler geldikçe bakıldı: yeni modelin fazladan işaretlediği 250 işlemin 180'i gerçekten fraud'du. Hiçbir müşteri etkilenmeden yeni modelin daha iyi olduğu görüldü ve canary'ye geçildi.

## 7. Problemler: nasıl fark edilir, nasıl çözülür?

**1. Eğitim ve canlıda farklı feature kodu.**
- *Nasıl fark edilir:* Canlıda loglanan feature'lar, aynı müşteri için offline hesaplananla tutmuyor.
- *Çözüm:* Feature dönüşümlerini modelle aynı pipeline'da paketlemek ya da feature store kullanmak.
- *Örnek:* Canlıdaki Java kodu `tenure`'u gün, eğitim kodu ay olarak hesaplıyordu; bütün müşteriler "çok eski" görünüyordu.

**2. Canlıda olmayan bir değişken.**
- *Nasıl fark edilir:* Model eğitimde mükemmel, ama deploy sırasında "bu alan istekte yok" hatası.
- *Çözüm:* Feature seçerken "bu bilgi tahmin anında var mı?" diye sormak; girdi şemasını modelle birlikte kaydetmek.
- *Örnek:* "müşteri temsilcisinin notu" feature'ı sadece arama bittikten sonra yazılıyordu; anlık tahminde yoktu.

**3. Kütüphane sürümü farkı.**
- *Nasıl fark edilir:* Model yüklenirken uyarı; tahminler eğitimdekinden biraz farklı.
- *Çözüm:* Sabit sürümler ve Docker imajı; canlıya çıkmadan önce aynı 100 örnekte tahminlerin birebir aynı olduğunu test etmek.
- *Örnek:* Test, 100 örnekten 3'ünde farklı tahmin bulunca deploy durduruldu.

**4. Gömülü modeli güncelleyememek.**
- *Nasıl fark edilir:* Düzeltilen hata haftalarca kullanıcıların bir kısmında devam ediyor.
- *Çözüm:* Modeli uygulamadan ayırmak (remote download) ya da sadece gerçekten gerekiyorsa gömmek.
- *Örnek:* Yukarıdaki örnekte bir ay sonra 300.000 kullanıcı hâlâ eski modeldeydi.

**5. Yük altında yavaşlama.**
- *Nasıl fark edilir:* Ortalama gecikme iyi, p99 kötü; yoğun saatlerde zaman aşımı.
- *Çözüm:* Yük testi, otomatik ölçekleme, model sadeleştirme, toplu (batch) tahmin istekleri.
- *Örnek:* Kampanya akşamında trafik 3 katına çıktı; HPA en fazla pod sayısı düşük ayarlandığı için gecikme 400 ms'ye çıktı.

## 8. Sık yapılan hatalar

- **Önce mimariyi seçmek.** Önce "tahmin ne zaman lazım, girdiler ne zaman belli?" sorusu cevaplanmalı.
- **Sadece model dosyasını deploy etmek.** Feature dönüşümleri de birlikte gitmeli.
- **Güvenilmeyen pickle dosyası yüklemek.** Kötü niyetli bir pickle, yüklenirken sunucuda kod çalıştırabilir.
- **Loglamamak.** Girdi, skor ve model versiyonu loglanmazsa sonradan performans ölçülemez.
- **Rollback planı olmadan çıkmak.** Sorun çıktığında eski modelin nerede olduğunu aramak zaman kaybettirir.

## Kendini test et

<details><summary>1. Bir kredi başvuru formunda kullanıcı "gönder"e bastığında 2 saniye içinde ön onay vermek istiyorsun. Hangi mimari?</summary>

Ayrı bir model API'si. Girdiler ancak form gönderilince belli olduğu için batch olmaz; telefon uygulamasına gömmek de gereksizdir ve kredi modelinin sık güncellenmesini zorlaştırır. 2 saniye, bir API için rahat bir süredir.
</details>

<details><summary>2. Saniyede 1.500 istek bekleniyor, bir pod saniyede 200 istek karşılıyor, %25 pay isteniyor. Kaç pod gerekir?</summary>

1.500 / 200 = 7,5 → 8 pod. %25 pay ile 8 × 1,25 = 10 pod.
</details>

<details><summary>3. Shadow deployment ile canary arasındaki fark nedir?</summary>

Shadow'da yeni model gerçek trafikte tahmin üretir ama hiçbir karar onun tahminiyle verilmez; sadece eskisiyle karşılaştırılır, müşteri hiç etkilenmez. Canary'de yeni model trafiğin küçük bir kısmında gerçekten karar verir; risk küçüktür ama sıfır değildir.
</details>

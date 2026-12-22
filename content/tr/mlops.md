# MLOps nedir, ML lifecycle

Bir modeli notebook'ta eğitmek işin kolay kısmıdır. Zor olan, o modeli canlıya almak, aylarca doğru çalıştığından emin olmak, bozulunca fark etmek ve yenisiyle güvenle değiştirmektir. **MLOps** (Machine Learning Operations), ML modellerini güvenilir şekilde canlıya almak, dağıtmak ve sürdürmek için gereken pratiklerin, araçların ve rollerin bütünüdür.

> **Gerçek hayatta:** Bir restoranın yeni bir yemek tarifi geliştirmesi düşün. Şefin mutfakta bir kez harika bir tabak yapması (notebook) yetmez. Tarifin yazılı olması (versiyonlama), her aşçının aynı tadı tutturması (reproducibility), malzeme tedarikçisi değişince tadın kontrol edilmesi (izleme) ve müşteriler şikâyet ederse eski tarife dönebilmek (rollback) gerekir. MLOps, ML'in mutfak düzenidir.

## 1. Neden klasik yazılım pratikleri yetmiyor?

Klasik yazılımda kod değişmezse program da aynı davranır. ML'de durum farklıdır: davranışı **kod + veri + model** birlikte belirler.

| | klasik yazılım (DevOps) | ML (MLOps) |
|---|---|---|
| neyi versiyonlarsın | kod | kod + veri + model + parametreler |
| ne zaman bozulur | kod değişince | kod aynı kalsa bile, dünya değişince |
| nasıl bozulur | hata verir, çöker | **sessizce** yanlış tahmin yapar |
| test | unit, integration | bunlar + veri testleri + model kalite eşiği |
| canlıya çıkan | uygulama | uygulama + bütün feature pipeline'ı |

Son satır önemli: canlıya sadece model dosyası çıkmaz. Canlıda ham veri gelir ve eğitimdeki **bütün dönüşümlerden** (eksik değer doldurma, encoding, ölçekleme) aynı şekilde geçmesi gerekir. Bkz. [ML system architecture](#ml-sistem).

Bir ML sisteminde model kodu küçük bir kutudur; etrafındaki veri toplama, feature üretimi, yapılandırma, izleme ve servis altyapısı çok daha büyüktür. Bu çevre düzensizse sistem **teknik borç** biriktirir: birbirine bantlanmış script'ler, kimsenin dokunmaya cesaret edemediği pipeline'lar, hangi verinin hangi modele girdiğini bilmemek.

## 2. ML yaşam döngüsü

<!-- fig:mlstages -->

Her adımın sorusu ve çıktısı:

| adım | soru | çıktı |
|---|---|---|
| problem | Hangi kararı iyileştiriyoruz, başarıyı nasıl ölçeceğiz? | iş metriği, başarı eşiği |
| veri | Hangi veri, ne kadar, ne kalitede? | versiyonlu veri kümesi |
| deney | Hangi feature ve model işe yarıyor? | kayıtlı deneyler ([Reproducibility](#reproducibility)) |
| doğrulama | Canlıya çıkacak kadar iyi ve adil mi? | kalite kapısı raporu |
| deployment | Nasıl ve kime güvenle açılır? | registry'de versiyon, canary ([Deployment](#deployment)) |
| izleme | Hâlâ doğru çalışıyor mu? | drift ve performans alarmları ([İzleme](#izleme)) |

## 3. Roller

| rol | ne yapar |
|---|---|
| data scientist | problemi çerçeveler, feature ve model geliştirir, deneyleri değerlendirir |
| ML engineer | modeli üretim koduna, pipeline'lara ve servislere dönüştürür |
| data engineer | veriyi toplar, temizler, feature tablolarını besler |
| MLOps / platform engineer | eğitim, registry, deploy ve izleme altyapısını kurar |
| iş sahibi (product owner) | hedefi, metriği ve "yeterince iyi" eşiğini belirler |

Küçük ekiplerde bu rollerin çoğunu aynı kişi üstlenir; önemli olan kişilerin sayısı değil, bu işlerin hepsinin birinin sorumluluğunda olmasıdır.

## 4. Olgunluk seviyeleri

Ekipler MLOps'ta genellikle üç seviyeden geçer:

| seviye | nasıl çalışır | ne zaman yeterli |
|---|---|---|
| **0: elle** | notebook'ta eğit, dosyayı e-postayla ya da elle kopyalayarak canlıya al | ilk model, deneme aşaması |
| **1: otomatik eğitim pipeline'ı** | eğitim bir pipeline; takvimle çalışır, kalite kapısını geçen model registry'ye gider | modeller düzenli yenileniyorsa |
| **2: CI/CD + izleme tetikli** | kod değişince testler ve pipeline otomatik; izleme drift görünce eğitimi tetikler | çok model, hızlı değişen dünya |

**Elle örnek:** Bir churn modeli %90 doğrulukla canlıya çıkıyor ve müşteri davranışı değiştikçe doğruluk haftada 0,3 puan düşüyor. İş için alt sınır %85.

- %90'dan %85'e düşmek: 5 / 0,3 ≈ **17 hafta**.
- Seviye 0'da ekip modeli 20. haftada yeniden eğitiyor, canlıya alması 4 hafta sürüyor: 17. ile 24. hafta arasında yaklaşık **7 hafta** boyunca model sınırın altında çalışıyor. 24. haftada %90'a dönüyor ama bir sonraki eğitim planlanmadığı için yıl sonunda 90 − 0,3 × 28 = **%81,6**'ya iniyor.
- Seviye 1'de model her 4 haftada bir yenilendiği için en fazla 4 × 0,3 = 1,2 puan düşüyor ve %88,8'in altına inmiyor.

Seviye 1 ve 2'nin kurulumu emek ister, ama her yeniden eğitimi 60 saatlik bir el işinden 1–2 saatlik bir kontrole indirir.

<!-- sim:mlloop -->

Simülasyondan çıkan ders: hızlı değişen bir dünyada seviye 0'daki bir model, yılın büyük kısmını kabul edilebilir sınırın altında geçirir ve bunu kimse fark etmez. Ama dünya yavaş değişiyorsa ve tek bir model varsa, seviye 2 altyapısı kurmak gereksiz yatırım olabilir. Doğru seviye, model sayısına ve dünyanın ne kadar hızlı değiştiğine bağlıdır.

## 5. MLOps araçları

| ihtiyaç | örnek araçlar |
|---|---|
| deney takibi, registry | MLflow, Weights & Biases, Neptune |
| veri versiyonlama | DVC, lakeFS, Delta / Iceberg time travel |
| pipeline / orchestration | Airflow, Kubeflow Pipelines, Prefect, Dagster |
| feature store | Feast, Tecton |
| model servisi | FastAPI, BentoML, KServe, Seldon, SageMaker, Vertex AI |
| izleme | Evidently, WhyLabs, Arize, Prometheus + Grafana |
| hepsi bir arada (bulut) | SageMaker, Vertex AI, Azure ML, Databricks |

Araç seçimi ikincil konudur. Önce süreç oturmalıdır: "Her model registry'den çıkar, her deney kayıtlıdır, her canlı model izlenir." Bu kurallar netse araçlar sonradan değiştirilebilir.

## 6. Problemler: nasıl fark edilir, nasıl çözülür?

**1. "Benim bilgisayarımda çalışıyordu."**
- *Nasıl fark edilir:* Aynı kod başka makinede ya da canlıda farklı sonuç veriyor.
- *Çözüm:* Sabitlenmiş kütüphane sürümleri, Docker, seed; bkz. [Reproducibility](#reproducibility).
- *Örnek:* Canlıdaki scikit-learn sürümü farklıydı ve kaydedilen model yüklenirken uyarı verip farklı tahmin üretiyordu. Sürümler requirements dosyasına sabitlendi.

**2. Sessiz bozulma.**
- *Nasıl fark edilir:* Hiçbir hata yok ama iş metriği (ör. kampanya dönüşümü) aylardır düşüyor.
- *Çözüm:* Model performansı ve girdi dağılımı izlenir; bkz. [İzleme](#izleme).
- *Örnek:* Kredi modeli 8 aydır yeniden eğitilmemişti; faiz değişince başvuru profili değişmiş, onay kararlarının kalitesi düşmüştü.

**3. Hangi modelin canlıda olduğunu bilmemek.**
- *Nasıl fark edilir:* "Canlıdaki model hangi veriyle eğitildi?" sorusuna kimse cevap veremiyor.
- *Çözüm:* Model registry; her canlı modelin veri, kod ve parametre bilgisi.
- *Örnek:* Bir denetimde kredi kararının hangi model versiyonuyla verildiği soruldu; registry sayesinde 5 dakikada cevaplandı.

**4. Notebook'tan üretime elle kopyalama.**
- *Nasıl fark edilir:* Üretim kodu ile notebook farklı; feature hesapları birbirini tutmuyor.
- *Çözüm:* Feature ve eğitim kodunu paket/modül hâline getirip hem deneyde hem üretimde aynısını kullanmak.
- *Örnek:* Notebook'ta eksik yaş medyanla, üretimde 0 ile dolduruluyordu; tahminler genç müşterilere kaymıştı.

**5. Geri dönememek.**
- *Nasıl fark edilir:* Yeni model sorun çıkardığında eski modelin dosyası ya da ortamı yok.
- *Çözüm:* Registry'de önceki versiyonları tutmak, tek komutla rollback, canary ile kademeli açılış.
- *Örnek:* Yeni öneri modeli tıklamaları %12 düşürdü; canary'de yakalandı ve 10 dakikada eski versiyona dönüldü.

## 7. Python ile: küçük bir eğitim pipeline'ı ve kalite kapısı

Feature hazırlığı ile modeli tek bir scikit-learn `Pipeline` içinde tutmak, canlıya aynı dönüşümlerin gitmesini garanti eder. Kalite kapısı, yeni modeli ancak eskisinden kötü değilse kabul eder.

```python
import json, joblib
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score

NUM, CAT = ["age", "tenure_months", "monthly_spend"], ["city", "plan"]

def build_pipeline():
    pre = ColumnTransformer([
        ("num", Pipeline([("imp", SimpleImputer(strategy="median")),
                          ("sc", StandardScaler())]), NUM),
        ("cat", OneHotEncoder(handle_unknown="ignore"), CAT),
    ])
    return Pipeline([("pre", pre),
                     ("model", HistGradientBoostingClassifier(random_state=42))])

def train_and_gate(train, valid, current_auc, min_gain=0.0):
    pipe = build_pipeline().fit(train[NUM + CAT], train["churn"])
    auc = roc_auc_score(valid["churn"], pipe.predict_proba(valid[NUM + CAT])[:, 1])
    passed = auc >= current_auc + min_gain
    report = {"new_auc": round(auc, 4), "current_auc": current_auc, "passed": passed}
    if passed:
        joblib.dump(pipe, "model.joblib")        # dönüşümler + model tek dosyada
    print(json.dumps(report))
    return passed
```

## 8. Sık yapılan hatalar

- **MLOps'u araç kurmak sanmak.** Süreç ve sorumluluklar net değilse en iyi araç da işe yaramaz.
- **Sadece model dosyasını canlıya almak.** Ön işleme adımları da canlıya gitmeli; yoksa training-serving skew olur.
- **Canlıya çıkınca projeyi bitmiş saymak.** ML'de asıl iş canlıdan sonra başlar.
- **Her şeyi baştan seviye 2'ye taşımak.** Tek bir deneme modeli için ağır altyapı, değer üretmeden zaman harcatır.
- **İş metriğini unutmak.** AUC yükselirken kampanya geliri düşüyorsa model yanlış şeyi optimize ediyordur.

## Kendini test et

<details><summary>1. Model %92 doğrulukla canlıya çıktı, haftada 0,4 puan kaybediyor. Alt sınır %86. Model kaç hafta sonra sınırın altına iner?</summary>

Kayıp payı 92 − 86 = 6 puan. 6 / 0,4 = **15 hafta**. Bu yüzden yeniden eğitim en geç 15 haftada bir yapılmalı; canlıya alma süresi de hesaba katılırsa daha da sık.
</details>

<details><summary>2. DevOps ile MLOps arasındaki en önemli fark nedir?</summary>

Klasik yazılımda davranışı sadece kod belirler; kod değişmezse davranış aynı kalır. ML'de davranışı kod + veri + model birlikte belirler ve dünya değiştikçe kod aynı kalsa bile model kötüleşir. Bu yüzden MLOps veri ve modeli de versiyonlar, sürekli izler ve yeniden eğitimi bir süreç hâline getirir.
</details>

<details><summary>3. Bir ekipte tek bir model var, ayda bir kez batch skor üretiyor ve dünya yavaş değişiyor. Seviye 2 altyapısı kurmalı mı?</summary>

Büyük ihtimalle hayır. Seviye 1 (otomatik, takvimli bir eğitim pipeline'ı, kalite kapısı ve registry) yeterlidir. Seviye 2'nin kurulum maliyeti, çok sayıda model ya da hızlı değişen bir ortam olduğunda kendini amorti eder. Yine de basit bir performans izlemesi her seviyede olmalıdır.
</details>

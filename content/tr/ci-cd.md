## Bu konu neden önemli?

Bir veri ekibi düşün: bir dbt modelinde küçük bir değişiklik yapılıyor, geliştirici bunu kendi bilgisayarında deniyor ve doğrudan production'a gönderiyor. Ertesi sabah ciro raporu boş. Ya da bir ML mühendisi yeni bir modeli sunucuya elle kopyalıyor; yanlış dosyayı kopyaladığı ancak müşteri şikâyetleri gelince anlaşılıyor.

**CI/CD**, kod değişikliklerinin otomatik olarak test edilip güvenli bir şekilde yayına alınmasını sağlayan süreçtir:

- **CI (Continuous Integration, sürekli entegrasyon):** her değişiklik ana koda birleştirilmeden önce otomatik olarak derlenir ve test edilir.
- **CD (Continuous Delivery / Deployment, sürekli teslim / yayına alma):** testleri geçen kod otomatik olarak ortamlara (staging, production) yayına alınır. *Delivery*'de son adım bir insan onayıyla yapılır; *deployment*'ta o adım da otomatiktir.

**DataOps**, aynı fikirlerin veri pipeline'larına uygulanmasıdır: SQL ve dbt modelleri, veri kalitesi testleri, Airflow DAG'ları ve altyapı kodu da test edilir, gözden geçirilir ve otomatik olarak yayına alınır.

> **Gerçek hayatta:** Bir uçak kalkmadan önce pilot uzun bir kontrol listesinden geçer: yakıt, flaplar, motorlar, kabin basıncı. Bu kontrol her uçuşta, her seferinde aynı şekilde yapılır, çünkü insan hafızasına güvenmek tehlikelidir. CI, kodun "kalkış öncesi kontrol listesi"dir. Canary ise yeni bir uçak modelinin önce yolcusuz test uçuşları, sonra az sayıda yolcuyla seferler yapması, ancak sorun çıkmazsa bütün filoya geçilmesidir.

## 1. CI: her değişiklikte otomatik kontrol

Geliştirici kodunu bir dalda (branch) yazar ve bir **pull request** açar. CI sistemi otomatik olarak çalışır:

| kontrol | neyi yakalar |
|---|---|
| **lint ve format** (ruff, black, sqlfluff) | yazım hataları, tutarsız stil, kullanılmayan değişkenler |
| **unit test** (pytest) | fonksiyonların yanlış sonuç vermesi |
| **dbt build** (küçük örnek veriyle) | SQL hataları, bozulan model bağımlılıkları, başarısız veri testleri |
| **terraform plan** | altyapıda beklenmedik silmeler (bkz. [Terraform](#terraform)) |
| **Docker image üretmek** | bağımlılık ve kurulum hataları (bkz. [Docker](#docker)) |
| **model testleri** | yeni modelin metriğinin eşiğin altında kalması, tahmin süresinin uzaması |

Bütün kontroller geçerse ve bir ekip arkadaşı kodu onaylarsa değişiklik ana dala birleştirilir.

**Elle hesap: hata ne zaman yakalanmalı?** Bir hatayı düzeltmenin maliyeti, yakalandığı aşamaya göre büyür. Kaba bir tahminle: CI'da yakalanan hata 10 dakikada düzeltilir. Staging'de yakalanan 1 saat (ortamı inceleme, tekrar deploy). Production'da yakalanan 1 gün (olayı fark etme, kök neden, düzeltme, bozuk veriyi yeniden işleme, kullanıcılara açıklama). Ayda 20 hata çıkan bir ekipte hepsi CI'da yakalanırsa 20 × 10 dk ≈ **3,3 saat**, hepsi production'da yakalanırsa 20 iş günü harcanır.

## 2. GitHub Actions ile bir CI hattı

**GitHub Actions**, depo içindeki bir YAML dosyasıyla tanımlanan CI/CD sistemidir. Benzerleri: GitLab CI, Jenkins, CircleCI, Azure DevOps.

```yaml
# .github/workflows/ci.yml
name: ci
on:
  pull_request:                  # her pull request'te çalış
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.12" }
      - run: pip install -r requirements.txt
      - run: ruff check .                                   # lint
      - run: pytest -q                                      # unit testler
      - run: dbt build --target ci --select state:modified+ # sadece değişen modeller ve onlara bağlı olanlar
        env:
          DBT_PASSWORD: ${{ secrets.CI_DB_PASSWORD }}       # şifre kodda değil, secret olarak

  deploy-staging:
    needs: test                   # test başarılıysa çalış
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: staging
    steps:
      - uses: actions/checkout@v4
      - run: ./deploy.sh staging
```

- `on`: hangi olayda çalışacağı (pull request, ana dala push, zamanlanmış).
- `jobs`: paralel ya da sıralı (`needs`) çalışan işler.
- `secrets`: şifreler ve anahtarlar depoda değil, şifreli olarak saklanır.
- `environment`: ortama özel kurallar, örneğin production'a deploy için onay şartı.

`dbt build --select state:modified+` önemli bir DataOps tekniğidir: 500 modelin hepsini değil, sadece **değişen modelleri ve onlara bağlı olanları** test eder (bkz. [dbt](#dbt)). Böylece CI 40 dakika yerine birkaç dakikada biter.

## 3. Ortamlar: dev, staging, prod

| ortam | kimin için | veri |
|---|---|---|
| **dev** | geliştiricinin denemeleri | küçük, örnek ya da maskelenmiş veri |
| **staging** | production'a çıkmadan önceki son prova | production'a olabildiğince benzer; çoğu zaman maskelenmiş bir kopya |
| **prod** | gerçek kullanıcılar ve raporlar | gerçek veri |

Kurallar:

- Ortamlar **aynı kodla** ve aynı altyapı tanımıyla kurulur (bkz. [Terraform](#terraform) modülleri); sadece değişkenler farklıdır.
- Production'a **elle** değişiklik yapılmaz; her şey CI/CD hattından geçer.
- Gerçek kişisel veri dev ortamına kopyalanmaz; maskelenir ya da sentetik veri kullanılır (bkz. [Governance](#governance)).
- Veri pipeline'larında production verisinin bir kopyası üzerinde test yapmak için **zero-copy clone** (Snowflake, Databricks) ya da lakehouse branch'leri kullanılabilir: kopya anında oluşur ve ek depolama maliyeti neredeyse yoktur.

<!-- fig:cicdflow -->

## 4. Yayına alma stratejileri

Testler her şeyi yakalayamaz. Bazı sorunlar ancak gerçek trafikle ortaya çıkar. Bu yüzden yeni sürümün **nasıl** yayına alındığı da önemlidir.

| strateji | nasıl | geri dönüş | bedeli |
|---|---|---|---|
| **tek seferde (in-place / recreate)** | eski sürüm durdurulur, yenisi kurulur | eski sürümü yeniden kurmak: dakikalar | kısa kesinti; hata herkesi etkiler |
| **rolling** | makineler sırayla güncellenir | sırayla geri almak | iki sürüm kısa süre birlikte çalışır |
| **blue-green** | yeni (green) ortam eskisinin (blue) yanına kurulur; trafik tek hamlede green'e geçer | trafiği blue'ya geri çevirmek: saniyeler | bir süre iki tam ortamın maliyeti |
| **canary** | yeni sürüm önce trafiğin küçük bir kısmına (örneğin %5) verilir, sorun yoksa pay adım adım artar | canary'yi kapatmak: saniyeler | daha karmaşık trafik yönetimi ve izleme |
| **shadow** | yeni sürüm gerçek trafiğin bir kopyasını alır ama cevabı kullanıcıya gitmez | gerek yok | çift hesaplama maliyeti; ML modelleri için çok uygun |

**Elle çözülmüş örnek:** dakikada 1.000 istek geliyor, eski sürümde hata oranı %0,5. Yeni sürümde bir hata var ve isteklerin %20'si başarısız oluyor. Otomatik kontrol 5 dakikada bir bakıyor. Yeni sürüm yüzünden fazladan hata alan istek sayısı (her istek için fazladan hata olasılığı 0,20 − 0,005 = 0,195):

- **Tek seferde:** sorun 5. dakikada fark ediliyor, eski sürümü geri kurmak 15 dakika daha sürüyor: 20 dakika × 1.000 × 0,195 = **3.900 istek**.
- **Blue-green:** 5. dakikada fark ediliyor ve trafik anında geri dönüyor: 5 × 1.000 × 0,195 = **975 istek**.
- **Canary (%5):** 5 dakika boyunca sadece trafiğin %5'i yeni sürümde: 5 × 50 × 0,195 ≈ **49 istek**.

Aynı hata, stratejiye göre 49 ile 3.900 arasında kullanıcıyı etkiliyor.

<!-- sim:canarylab -->

## 5. ML modelleri için CI/CD

ML sistemlerinde test edilecek tek şey kod değildir; **veri** ve **model** de değişir.

- **Veri testleri:** eğitim verisinin şeması, boş oranları, dağılımı (bkz. [Data quality](#data-quality)).
- **Model doğrulama:** yeni model bir **sabit test setinde** mevcut modelden kötü olmamalı. Örneğin "AUC en fazla 0,005 düşebilir, p95 tahmin süresi 50 ms'nin altında olmalı".
- **Davranış testleri:** "maaşı artan müşterinin kredi skoru düşmemeli" gibi beklenen yönlü ilişkiler; belirli kritik örneklerin doğru tahmin edilmesi.
- **Shadow ve canary:** yeni model önce gerçek trafiğin kopyasıyla gölgede çalışır; tahminleri eskisiyle karşılaştırılır; sonra küçük bir canary ile yayına alınır.
- **Sürekli eğitim (continuous training, CT):** model yeni veriyle otomatik olarak yeniden eğitilir ve aynı CI/CD kapılarından geçer. Ayrıntısı [MLOps](#mlops) sayfasında.

## ML ve data engineering'de nerede karşına çıkar?

| konu | nerede kullanılır |
|---|---|
| CI'da dbt testleri | değişen SQL modellerinin production'dan önce test edilmesi |
| CI'da model doğrulama | yeni modelin metrik eşiklerini geçmeden yayına alınmaması |
| staging ortamı | yeni feature pipeline'ının gerçeğe yakın veriyle denenmesi |
| canary | yeni modelin önce kullanıcıların %5'ine sunulması |
| shadow deployment | yeni modelin tahminlerinin kullanıcıyı etkilemeden eskisiyle karşılaştırılması |
| otomatik rollback | canlıdaki hata oranı ya da gecikme yükselince eski modele dönmek |
| secret yönetimi | veritabanı ve API şifrelerinin kodda değil, CI secret'larında tutulması |

## Problemler: nasıl anlaşılır, nasıl çözülür?

**1. Yavaş CI.**
- *Tespit:* her pull request'in testleri 45 dakika sürüyor; geliştiriciler testleri atlamaya başlıyor.
- *Çözüm:* sadece değişenleri test et (`state:modified+`); bağımlılıkları önbelleğe al (cache); işleri paralel çalıştır; ağır testleri gecelik çalıştır.
- *Örnek:* 600 dbt modelinin hepsi her seferinde çalışıyordu (40 dakika). Sadece değişen modeller ve bağımlıları seçilince ortalama 4 dakikaya indi.

**2. Ara sıra başarısız olan testler (flaky tests).**
- *Tespit:* aynı kod bir kez geçiyor, bir kez kalıyor; ekip "tekrar çalıştır" düğmesine basmaya alışıyor.
- *Çözüm:* rastgeleliği sabitle (seed), zamana ve dış servislere bağlı testleri izole et; flaky testleri işaretleyip düzelt, görmezden gelme.
- *Örnek:* bir test "bugünün tarihi"ne göre çalışıyordu ve ay sonlarında kalıyordu. Test, sabit bir tarih verilerek düzeltildi.

**3. Ortamlar arası farklar.**
- *Tespit:* "staging'de çalışıyordu, prod'da bozuldu".
- *Çözüm:* ortamları aynı Terraform modülleri ve aynı Docker image'larıyla kur; yapılandırma farklarını değişkenlere indir ve listele.
- *Örnek:* staging'de Python 3.11, prod'da 3.9 vardı; bir kütüphane sürümü prod'da kurulamadı. Her iki ortam da aynı Docker image'ını kullanmaya başladı.

**4. Production'a elle müdahale.**
- *Tespit:* production'daki kod ya da tablo, Git'teki haliyle aynı değil.
- *Çözüm:* production yazma yetkisini sadece CI/CD servis hesabına ver; acil düzeltmeler de (hotfix) hızlı bir pull request ile yapılsın.
- *Örnek:* bir analist bir view'u doğrudan production'da değiştirmişti; bir sonraki dbt çalışması bu değişikliği sildi ve rapor bozuldu.

**5. Geri dönüşün çalışmaması.**
- *Tespit:* rollback denendiğinde eski sürüm kurulamıyor ya da veritabanı şeması artık eski koda uymuyor.
- *Çözüm:* rollback'i düzenli olarak dene; veritabanı değişikliklerini geriye uyumlu yap (önce yeni sütunu ekle, kod iki sürümü de desteklesin, eski sütunu en son sil); eski model ve image'ları sakla.
- *Örnek:* yeni sürüm bir sütunu silmişti; geri dönülünce eski kod o sütunu bulamadı. Bundan sonra şema değişiklikleri iki adımda yapıldı.

## Python ile

**CI'da çalışan bir model doğrulama testi (pytest):**

```python
# tests/test_model.py
import joblib, json
from sklearn.metrics import roc_auc_score
import pandas as pd

def test_yeni_model_eskisinden_kotu_degil():
    test = pd.read_parquet("data/sabit_test_seti.parquet")       # her seferinde aynı test seti
    X, y = test.drop(columns="churn"), test["churn"]
    yeni = joblib.load("artifacts/model.pkl")
    eski_auc = json.load(open("artifacts/prod_metrics.json"))["auc"]

    yeni_auc = roc_auc_score(y, yeni.predict_proba(X)[:, 1])
    assert yeni_auc >= eski_auc - 0.005, f"AUC düştü: {eski_auc:.3f} -> {yeni_auc:.3f}"

def test_yonlu_davranis():
    yeni = joblib.load("artifacts/model.pkl")
    musteri = pd.DataFrame([{"tenure_months": 12, "monthly_spend": 300, "support_calls": 1}])
    daha_cok_sikayet = musteri.assign(support_calls=8)
    # destek araması artınca churn olasılığı azalmamalı
    assert yeni.predict_proba(daha_cok_sikayet)[0, 1] >= yeni.predict_proba(musteri)[0, 1]
```

**Canary için basit bir otomatik karar:**

```python
def canary_karari(eski_istek, eski_hata, yeni_istek, yeni_hata, tolerans=0.01, min_hata=5):
    eski_oran = eski_hata / eski_istek
    yeni_oran = yeni_hata / yeni_istek
    if yeni_hata >= min_hata and yeni_oran > eski_oran + tolerans:
        return "rollback"
    return "devam"

print(canary_karari(4750, 24, 250, 49))     # rollback: %19,6 > %0,5 + %1
```

## Sık yapılan hatalar

- **Testleri sadece geliştiricinin bilgisayarında çalıştırmak.** CI'da çalışmayan test, yok sayılır.
- **Şifreleri CI dosyasına ya da koda yazmak.** CI'ın secret yönetimini kullan.
- **Staging'i production'dan çok farklı tutmak.** O zaman staging hiçbir şeyi kanıtlamaz.
- **Rollback planı olmadan yayına almak.**
- **ML'de sadece kodu test etmek.** Veri ve modelin de kapıları olmalı.
- **Canary'yi izlemeden yapmak.** Metrik ve otomatik karar yoksa canary sadece yavaş bir deploy'dur.

## Kendini test et

<details><summary><b>1. Dakikada 2.000 istek geliyor. Yeni sürüm isteklerin %10'unda hata veriyor (eski sürümde %0). Canary %5 ile başlıyor ve sorun 10 dakikada fark ediliyor. Kaç istek etkilenir? Blue-green'de aynı süre ile kaç istek etkilenirdi?</b></summary>

Canary: 10 dk × 2.000 × 0,05 × 0,10 = **100 istek**. Blue-green: 10 × 2.000 × 0,10 = **2.000 istek**. Canary 20 kat daha az kullanıcıyı etkiler.
</details>

<details><summary><b>2. Continuous delivery ile continuous deployment arasındaki fark nedir?</b></summary>

İkisinde de testleri geçen kod otomatik olarak yayına **hazır** hale gelir. **Continuous delivery**'de production'a son adım bir insan onayıyla atılır. **Continuous deployment**'ta bu adım da otomatiktir: testleri geçen her değişiklik doğrudan production'a gider.
</details>

<details><summary><b>3. Bir ML modelinin yeni sürümünü kullanıcıları hiç etkilemeden gerçek trafikle denemek istiyorsun. Hangi stratejiyi seçersin?</b></summary>

**Shadow deployment.** Yeni model gerçek isteklerin bir kopyasını alır ve tahmin üretir, ama kullanıcıya eski modelin cevabı döner. İki modelin tahminleri, gecikmeleri ve hata oranları karşılaştırılır; sorun yoksa canary ile yayına geçilir.
</details>

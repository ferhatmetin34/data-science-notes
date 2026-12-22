# Reproducibility, versioning ve experiment tracking (MLflow)

**Reproducibility (yeniden üretilebilirlik)**, aynı veri, aynı kod ve aynı ayarlarla aynı modeli ve aynı sonucu tekrar elde edebilmektir. Kulağa basit gelir ama pratikte en sık kaybedilen şeydir: "Geçen ay %86 AUC almıştık, şimdi aynı notebook %83 veriyor, ne değişti?" sorusuna çoğu ekip cevap veremez.

> **Gerçek hayatta:** Bir pastanın tarifini düşün. "Biraz un, göz kararı şeker, fırında pişene kadar" diye yazılmış bir tarifle aynı pasta ikinci kez yapılamaz. "250 g un, 120 g şeker, 180 derecede 35 dakika, şu marka fırın" diye yazılırsa herkes aynı pastayı yapar. Reproducibility, modelin tarifini gram gram yazmaktır.

## 1. Neden bu kadar önemli?

En önemli sebep şudur: **eski modeli yeniden üretemiyorsan, yeni modelin daha iyi olup olmadığını bilemezsin.** Yeni model %1 daha iyi görünüyor olabilir; ama bu fark modelden mi, verinin güncellenmesinden mi, farklı bir kütüphane sürümünden mi yoksa şanstan mı geliyor? Eski modeli aynı koşullarda tekrar çalıştıramıyorsan bu soruların hiçbirine cevap veremezsin.

Diğer sebepler:
- **Denetim:** Bir kredi reddedildiğinde "bu karar hangi modelle, hangi veriyle verildi?" sorusuna cevap verebilmek (bkz. [Governance](#governance)).
- **Hata ayıklama:** Canlıda sorun çıkınca aynı modeli yerelde yeniden üretip incelemek.
- **Ekip çalışması:** Bir arkadaşının sonucunu kendi bilgisayarında tekrar alabilmek.

## 2. Neler sonucu değiştirir?

| aşama | sorun | çözüm |
|---|---|---|
| veri toplama | tablolar güncelleniyor; SQL'in satır sırası her seferinde farklı | snapshot ya da zaman damgalı sorgu; `ORDER BY` |
| feature üretimi | rastgele doldurma; veriye bağlı parametreler (ör. medyan) | kodu versiyonla, öğrenilen parametreleri kaydet, seed |
| eğitim | rastgele başlangıç; sütun sırası; GPU'daki deterministik olmayan işlemler | seed, sütun listesi ve hiperparametre kaydı |
| ortam | farklı kütüphane sürümleri, farklı işletim sistemi | sabit sürümler (`requirements.txt` / lock dosyası), Docker |
| deployment | farklı dil ya da sürüm; canlıda olmayan bir değişken | container, aynı dil, feature listesini modelle birlikte kaydetmek |

**Elle örnek (sıra etkisi):** Bir tabloda 10 satır var ve `LIMIT 8` ile train seti alınıyor. `ORDER BY` yoksa veritabanı satırları her seferinde farklı sırada döndürebilir; train setine bazen 1–8, bazen 3–10 numaralı satırlar girer. Küçük bir veri setinde bu, AUC'yi kolayca birkaç puan oynatır. Çözüm tek satırdır: `ORDER BY customer_id`.

**Stack yapısını kaydetmek:** Yalnızca kütüphane sürümleri değil, kullanılan bütün yapı kaydedilmelidir: Python sürümü, işletim sistemi imajı, GPU sürücüsü, veritabanı sürümü, feature listesi ve sırası. Bunların en kolay yolu modeli bir Docker imajıyla birlikte saklamaktır (bkz. [Docker](#docker)).

## 3. Veri versiyonlama: snapshot ve sınırları

Modeli yeniden üretmek için eğitimde kullanılan verinin aynısına ihtiyaç vardır. Seçenekler:

| yöntem | nasıl | artı | eksi |
|---|---|---|---|
| tam kopya (snapshot) | eğitim verisini ayrı bir dosyaya yaz | basit | büyük veride pahalı |
| zaman damgalı sorgu | "veri 2026-12-01 00:00 itibarıyla" sorgula | kopya yok | kaynak tablo geçmişi tutmalı |
| table time travel | Delta / Iceberg versiyon numarası | kopya yok, hızlı | eski versiyonlar belli süre tutulur |
| DVC / lakeFS | dosyaların hash'ini Git'te tut | Git ile entegre | ek araç |

İki önemli sınır var:

- **Büyük veri:** 50 TB'lık bir tabloyu her eğitimde kopyalamak mümkün değildir. Bu durumda kopya yerine versiyon numarası ya da zaman damgası kaydedilir.
- **KVKK / GDPR:** Bir müşteri verisinin silinmesini isterse, o kişinin verisini içeren eski snapshot'lardan da silinmesi gerekir. Yani "her şeyi sonsuza kadar sakla" ile "silme hakkı" çelişir. Pratik çözüm: snapshot'ları sınırlı süre tutmak, kişisel verileri token'lamak ve silme talebinden sonra modelin artık birebir yeniden üretilemeyeceğini kabul etmek (bkz. [Governance](#governance)).

<!-- fig:runcard -->

## 4. Experiment tracking ve MLflow

Bir data scientist bir haftada onlarca deney yapar. Bunları bir Excel'e elle yazmak hem hata yapmaya açıktır hem de yarım kalır. **Experiment tracking** araçları her çalıştırmanın (run) parametrelerini, metriklerini ve çıktılarını otomatik kaydeder.

**MLflow**'un dört parçası vardır:

| parça | ne yapar |
|---|---|
| Tracking | her run için parametre, metrik, artifact ve kod versiyonunu kaydeder; arayüzde karşılaştırırsın |
| Models | modeli standart bir formatta paketler (hangi kütüphane, hangi girdi şeması) |
| Model Registry | modellere versiyon ve aşama verir: `staging`, `production`, `archived` |
| Projects | kodu ve ortamını tekrar çalıştırılabilir bir paket olarak tanımlar |

```python
import mlflow, mlflow.sklearn
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score

mlflow.set_experiment("churn")
params = {"max_depth": 6, "learning_rate": 0.05, "random_state": 42}

with mlflow.start_run(run_name="hgb-depth6"):
    mlflow.log_params(params)
    mlflow.log_param("data_snapshot", "2026-12-01")         # verinin versiyonu
    mlflow.log_param("features", ",".join(FEATURES))          # sütun listesi ve sırası
    model = HistGradientBoostingClassifier(**params).fit(X_tr[FEATURES], y_tr)
    auc = roc_auc_score(y_va, model.predict_proba(X_va[FEATURES])[:, 1])
    mlflow.log_metric("val_auc", auc)
    mlflow.sklearn.log_model(model, "model",
                             registered_model_name="churn-model")   # registry'ye yeni versiyon
```

MLflow, git commit'ini ve kütüphane sürümlerini (`conda.yaml` / `requirements.txt`) de otomatik kaydeder.

## 5. Fark gerçek mi? Run'ları karşılaştırmak

İki modeli karşılaştırırken en sık yapılan hata, tek bir çalıştırmanın sonucuna bakmaktır. Aynı model, yalnızca seed değişince bile farklı AUC verir; çünkü train/validation bölmesi ve modelin başlangıç noktası rastgeledir.

**Elle örnek:** A modeli 5 farklı seed ile çalıştırılıyor: AUC'ler 0,852 / 0,846 / 0,858 / 0,849 / 0,855. Ortalama 0,852, en küçük ile en büyük arasındaki fark 0,012. Şimdi B modeli tek bir çalıştırmada 0,856 alıyor. B, A'dan 0,004 iyi mi? Hayır, söyleyemeyiz: A'nın kendi içindeki oynaması bile 0,012.

Doğru yol:
1. Her iki modeli de **aynı seed'lerle**, yani aynı train/validation bölmeleriyle çalıştır (**eşli karşılaştırma**).
2. Her seed için farkı hesapla: B − A.
3. Farkların ortalamasına ve güven aralığına bak (bkz. [Güven aralığı](#guven-araligi)).

5 seed'deki farklar +0,003, +0,005, +0,002, +0,006, +0,004 olsun. Ortalama +0,004, standart sapma ≈ 0,0016, standart hata 0,0016 / √5 ≈ 0,0007. %95 güven aralığı: 0,004 ± 2,78 × 0,0007 ≈ **[+0,002; +0,006]**. Aralığın tamamı sıfırın üstünde: B gerçekten, ama küçük bir farkla daha iyi. Bu farkın iş için anlamlı olup olmadığı ayrı bir sorudur.

Eşli karşılaştırma neden işe yarar? Zor bir validation bölmesi iki modeli de birlikte aşağı çeker, kolay bir bölme ikisini de yukarı iter. Farka bakınca bu ortak gürültü kaybolur ve modelin gerçek etkisi görünür.

<!-- sim:seedlab -->

Bkz. [Model karşılaştırma](#model-karsilastirma) ve [Çoklu test](#coklu-test): yüz farklı model denersen, bazıları sadece şansla "anlamlı" çıkar.

## 6. Model registry

Registry, "canlıda hangi model var?" sorusunun tek doğru cevabıdır. Her versiyonun yanında hangi run'dan geldiği, metrikleri, verisi ve kodu durur.

| versiyon | aşama | val AUC | veri | not |
|---|---|---|---|---|
| 7 | archived | 0,846 | 2026-09-01 | |
| 8 | production | 0,852 | 2026-11-01 | canlıda |
| 9 | staging | 0,856 | 2026-12-01 | 5 seed'de +0,004 [+0,002; +0,006], canary bekliyor |

Canlıya çıkış registry'den yapılır; yeni versiyon sorun çıkarırsa `production` etiketini 8'e geri almak tek adımdır.

## 7. Problemler: nasıl fark edilir, nasıl çözülür?

**1. Eski sonuç tekrar alınamıyor.**
- *Nasıl fark edilir:* Aynı notebook farklı sonuç veriyor.
- *Çözüm:* Run kimlik kartını (kod, veri, ortam, parametre, seed) kaydetmek.
- *Örnek:* Kaynak tablo yeni satırlarla güncellenmişti; zaman damgalı sorgu ile eski sonuç birebir tekrar alındı.

**2. Şansa dayalı "iyileşme".**
- *Nasıl fark edilir:* Yeni model canlıda eskisinden iyi değil.
- *Çözüm:* Birden çok seed, eşli karşılaştırma, güven aralığı; canary ile canlıda doğrulama.
- *Örnek:* Tek run'da +0,006 görünen model 10 seed'de +0,001 [−0,002; +0,004] çıktı ve canlıya alınmadı.

**3. Ortam farkı.**
- *Nasıl fark edilir:* Model yüklenirken sürüm uyarısı; tahminler küçük farklarla değişik.
- *Çözüm:* Lock dosyası, Docker imajı, modeli eğitildiği ortamla birlikte kaydetmek.
- *Örnek:* pandas sürümü değişince bir kategorinin kodlanma sırası değişmişti; imaj sabitlenince sorun kayboldu.

**4. Feature sırası karışması.**
- *Nasıl fark edilir:* Model hata vermiyor ama tahminler anlamsız.
- *Çözüm:* Feature listesini modelle birlikte kaydetmek ve tahminde ona göre sıralamak; pipeline kullanmak.
- *Örnek:* Canlıda `age` ve `income` sütunlarının yeri değişmişti; model geliri yaş sanıyordu.

## 8. Sık yapılan hatalar

- **Seed'i sabitleyip "artık tekrarlanabilir" demek.** Veri ve ortam değişirse seed tek başına yetmez.
- **Tek run ile model seçmek.** Seed gürültüsünden küçük farklar anlamsızdır.
- **Deneyleri sonradan hatırlayarak yazmak.** Kayıt otomatik ve çalıştırma anında olmalı.
- **Her şeyi sonsuza kadar saklamak.** Kişisel veri içeren snapshot'lar silme hakkıyla çelişir; saklama süresi belirlenmeli.
- **Model dosyasını Git'e koymak.** Büyük ikili dosyalar için registry ya da artifact deposu kullanılır.

## Kendini test et

<details><summary>1. Seed'ler arasında A modelinin AUC'si 0,846 ile 0,858 arasında oynuyor. B modeli tek bir run'da A'nın ortalamasından 0,005 iyi çıktı. B'ye geçmeli misin?</summary>

Henüz değil. Tek run'daki 0,005'lik fark, A'nın kendi seed oynamasından (0,012) küçük. Her iki modeli aynı seed'lerle birkaç kez çalıştırıp farkların güven aralığına bakmak gerekir.
</details>

<details><summary>2. 4 eşli seed'de B − A farkları +0,002, +0,004, +0,003, +0,003. Ortalama ve yaklaşık %95 güven aralığı nedir? (n − 1 = 3 için t ≈ 3,18)</summary>

Ortalama 0,003. Standart sapma ≈ 0,00082, standart hata 0,00082 / 2 ≈ 0,00041. Aralık 0,003 ± 3,18 × 0,00041 ≈ [+0,0017; +0,0043]. Sıfırı içermediği için B tutarlı biçimde daha iyi.
</details>

<details><summary>3. 50 TB'lık bir tabloyla eğitilen bir modeli yeniden üretilebilir yapmak için tabloyu kopyalamak zorunda mısın?</summary>

Hayır. Delta/Iceberg versiyon numarası ya da zaman damgalı sorgu gibi bir "veri adresi" kaydetmek yeterlidir. Kaynak tablo bu versiyonu belli bir süre tutmalıdır. Kişisel veri varsa saklama süresi KVKK/GDPR kurallarına göre sınırlanır.
</details>

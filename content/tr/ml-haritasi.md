## Neden bu konu?

Bu sitede 200'den fazla konu var. Hepsini birbirine bağlayan bir haritan yoksa kaybolursun. Bu konu o haritadır: AI, machine learning, deep learning ve statistics'in birbirine göre nerede durduğunu, ML'in ana ailelerini ve **bir problemle karşılaşınca hangi aileye bakman gerektiğini** gösterir.

<!-- fig:aimap -->

## "Öğrenmek" ne demek?

Klasik programlamada kuralları insan yazar: "e-postada 'bedava' ve 'tıkla' kelimeleri varsa spam'dir." Machine learning'de ise bilgisayara **örnekler** verirsin ve kuralları kendisi bulur.

| | Klasik programlama | Machine learning |
|---|---|---|
| Girdi | Veri + kurallar | Veri + doğru cevaplar (ya da sadece veri) |
| Çıktı | Cevaplar | Kurallar (bir model) |
| Güçlü yanı | Şeffaf, kesin | Kuralları yazmanın zor olduğu yerlerde çalışır |
| Zayıf yanı | Her durumu düşünmek zorundasın | Veri kadar iyidir |

> **Gerçek hayatta:** Bir çocuğa kediyi tarif etmek için kurallar yazmaya çalış: "dört bacaklı, tüylü, bıyıklı…" Köpek de dört bacaklı ve tüylü. Tilki de bıyıklı. Kurallar hiç bitmez. Ama çocuğa 20 kedi ve 20 köpek gösterirsen, ayırmayı kendisi öğrenir. Machine learning bu ikinci yoldur.

## ML'in ana aileleri

### Supervised learning: cevap anahtarıyla öğrenmek

Her örneğin doğru cevabı (**label**) bellidir. Model girdi ile cevap arasındaki ilişkiyi öğrenir, sonra cevabı bilinmeyen yeni örnekler için tahmin yapar.

- **Regression:** cevap bir sayı. Ev fiyatı, teslimat süresi.
- **Classification:** cevap bir kategori. Spam mi değil mi, hangi hastalık.

> **Gerçek hayatta:** Sınava hazırlanan bir öğrenci, cevap anahtarı olan eski soruları çözer. Yanlış yaptıkça düzeltir. Sınavda hiç görmediği sorularla karşılaşır ve öğrendiklerini uygular. Eski soruları ezberlediyse (overfitting) yeni sorularda başarısız olur.

### Unsupervised learning: cevap yok, yapı var

Label yoktur. Model verideki desenleri kendisi bulur.

- **Clustering:** benzer olanları grupla.
- **Dimensionality reduction:** çok sütunu az sütuna sıkıştır.
- **Anomaly detection:** olağandışı olanı bul.
- **Association rules:** birlikte görülenleri bul.

> **Gerçek hayatta:** Büyükannenin düğme kutusunu düşün: yüzlerce karışık düğme. Kimse sana "şu kategoriler var" demedi, ama sen onları renge, boyuta, delik sayısına göre gruplara ayırabilirsin. Bunu yaparken tuhaf bir düğme (bir rozet!) dikkatini çeker: o da anomaly detection'dır.

### Reinforcement learning: deneme yanılma ve ödül

Bir **agent**, bir ortamda eylemler yapar ve her eylemden sonra bir **ödül** (ya da ceza) alır. Amacı, uzun vadede toplam ödülü en büyük yapan davranışı öğrenmektir. Kimse ona "doğru hamle şuydu" demez.

> **Gerçek hayatta:** Bisiklet sürmeyi öğrenmek. Kimse sana her an hangi kasını ne kadar kasacağını söylemez. Düşersin (ceza), dengede kalırsın (ödül) ve vücudun zamanla doğru davranışı öğrenir.

### Self-supervised ve generative: verinin kendisinden cevap üretmek

Label'ı insan vermez, veriden otomatik üretilir. Bir cümlenin bir sonraki kelimesini tahmin etmek buna örnektir: cevap metnin kendisinde zaten var. Büyük dil modelleri (LLM'ler) böyle eğitilir. Öğrendikten sonra yeni metin, görüntü ya da ses **üretebilirler**: buna **generative AI** denir.

### Arada kalanlar

- **Semi-supervised:** biraz label'lı, çok label'sız veri.
- **Active learning:** model, hangi örneğin label'lanması gerektiğini kendisi seçer.
- **Transfer learning:** bir problemde öğrenileni başka bir probleme taşımak.

## Problem → aile: interaktif seçici

Aşağıdaki soruları kendi probleminle cevapla.

<!-- sim:mlmap -->

## Statistics ile ML: aynı araçlar, farklı sorular

Linear regression hem bir statistics hem bir ML yöntemidir. Fark, sorulan sorudadır:

| | Statistics (inference) | Machine learning (prediction) |
|---|---|---|
| Ana soru | Bu ilişki gerçek mi, ne kadar büyük, ne kadar eminiz? | Yeni bir örnek için cevap ne olacak? |
| Önemli çıktı | Katsayılar, confidence interval, p-value | Test verisindeki hata |
| Model | Genelde basit ve yorumlanabilir | Gerekirse çok karmaşık |
| Tipik kullanım | Bir ilacın etkisi, bir politikanın sonucu | Öneri, sınıflandırma, tahmin |

İyi bir data scientist ikisini de bilir: sigara ile kanser arasındaki ilişkiyi kanıtlamak bir inference sorusudur; bir hastanın 5 yıl içindeki riskini tahmin etmek bir prediction sorusudur.

## Diğer önemli ayrımlar

- **Parametric ve nonparametric:** Linear regression sabit sayıda parametreyle (doğrunun eğimi ve kesişimi) dünyayı özetler. k-NN ise bütün veriyi saklar; veri arttıkça "modeli" büyür.
- **Batch ve online learning:** Model bir kez bütün veriyle mi eğitiliyor, yoksa her yeni veri geldikçe güncelleniyor mu? (Bir kredi kartı dolandırıcılık modeli genelde online öğrenmeye daha yakındır.)
- **Discriminative ve generative modeller:** Discriminative bir model "bu e-posta spam mi?" sorusunu doğrudan cevaplar. Generative bir model "spam e-postalar nasıl görünür?" sorusunu öğrenir ve bunu sınıflandırmada da kullanabilir (Naive Bayes gibi).

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. Prediction modeliyle causal bir soruya cevap vermek.**
"Uygulamayı çok kullananlar daha az ayrılıyor, o hâlde herkese bildirim gönderip uygulamayı kullandıralım." Model korelasyonu öğrendi; bildirimin etkisini değil.
- *Fark etme:* sorunun içinde "yaparsak ne olur?" var; karar bir müdahale.
- *Çözüm:* A/B test ya da causal inference yöntemleri (Causal inference bölümü).

**2. Label olmadan supervised çözüm aramak.**
"Dolandırıcılığı tahmin edelim" ama geçmişte kimin dolandırıcı olduğu bilinmiyor.
- *Fark etme:* hedef sütunu yok ya da çok az ve güvenilmez.
- *Çözüm:* anomaly detection ile başla, şüphelileri uzmanlara inceletip label topla (active learning), sonra supervised modele geç.

**3. Her şeye deep learning.**
5.000 satırlık bir tablo verisine büyük bir neural network kurmak.
- *Fark etme:* gradient boosting ya da logistic regression benzer ya da daha iyi skor alıyor; eğitim çok uzun; model açıklanamıyor.
- *Çözüm:* tablo verisinde önce gradient boosting gibi güçlü baseline'lar. Deep learning görüntü, ses, metin gibi yapılandırılmamış veride ve çok büyük veri setlerinde parlar.

**4. Clustering sonucunu "gerçek" gruplar sanmak.**
K-Means her zaman k grup bulur, veride gerçekten grup olmasa bile.
- *Fark etme:* küme sayısını değiştirince sonuçlar tamamen değişiyor; silhouette skoru düşük; gruplar iş açısından anlamlı değil.
- *Çözüm:* cluster validation yöntemleri, farklı algoritmalar ve en önemlisi iş uzmanlarıyla yorumlama (Unsupervised bölümü).

## Sık yapılan hatalar

- **AI, ML ve deep learning'i eş anlamlı kullanmak.** İç içe kümelerdir; haritaya bak.
- **"Unsupervised" ile "label'a hiç gerek yok"u karıştırmak.** Sonuçları değerlendirmek için yine de bir tür doğrulama gerekir.
- **Yöntemi problemden önce seçmek.** "Bir LLM projesi yapalım" yerine "şu problemi çözelim" diye başla.

## Kendini test et

<details><summary><b>1. Bir banka, kredi başvurularının geri ödenip ödenmeyeceğini geçmiş başvurulara bakarak tahmin etmek istiyor. Bu hangi aile, hangi alt tür?</b></summary>

Supervised learning, classification (geri ödedi / ödemedi). Geçmiş başvurularda cevap biliniyor.
</details>

<details><summary><b>2. Bir müzik uygulaması, şarkıları dinlenme verilerine göre benzer gruplara ayırmak istiyor, ama elinde hazır "tür" bilgisi yok. Hangi aile?</b></summary>

Unsupervised learning, clustering. Ek olarak, şarkıları az sayıda boyuta indirip görselleştirmek için dimensionality reduction kullanılabilir.
</details>

<details><summary><b>3. Bir e-ticaret sitesi, ana sayfadaki banner'ın hangi versiyonunun daha çok tıklandığını sürekli öğrenip trafiği en iyisine kaydırmak istiyor. Hangi aile?</b></summary>

Reinforcement learning'in en basit hâli: **multi-armed bandit**. Her banner bir "kol", tıklama ödül. Sistem hem dener (exploration) hem en iyisini kullanır (exploitation).
</details>

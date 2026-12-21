## Neden bu konu?

"Data science" tek bir iş değil, bir takım sporudur. İş ilanlarında data analyst, data scientist, ML engineer, data engineer, analytics engineer, MLOps engineer, research scientist gibi birçok unvan görürsün. Hepsi veriyle çalışır ama farklı sorulara cevap verirler. Hangi rolün ne yaptığını bilmek iki işe yarar: bu sitedeki konuların hangisinin kimin için öncelikli olduğunu anlarsın, ve kariyerini bilinçli seçersin.

> **Gerçek hayatta:** Bir restoran mutfağını düşün. Tedarikçiden malzemenin zamanında ve temiz gelmesini sağlayan biri var (data engineer). Malzemeyi doğrayıp hazır kaplara koyan biri var (analytics engineer). Yeni tarifler deneyen ve tadına bakan şef var (data scientist). Tarifi her gün 500 tabağa aynı kaliteyle çıkaracak mutfak düzenini kuran biri var (ML engineer). Müşteriye menüyü anlatan ve neyin satıldığını takip eden biri var (data analyst). Küçük bir lokantada bunların hepsini tek kişi yapar; büyük bir otelde hepsi ayrı uzmanlardır.

## Roller tek tek

| Rol | Cevapladığı soru | Tipik araçlar | Çıktısı |
|---|---|---|---|
| **Data analyst** | Ne oldu, neden oldu? | SQL, Excel, Power BI / Tableau, biraz Python | Dashboard, rapor, sunum |
| **Analytics engineer** | Herkes aynı rakamı mı görüyor? | SQL, dbt, Git, data warehouse | Temiz, test edilmiş tablolar |
| **Data scientist** | Ne olacak? Bu etki gerçek mi? | Python, statistics, scikit-learn, deney tasarımı | Model, analiz, A/B testi sonucu |
| **ML engineer** | Bu model güvenilir şekilde nasıl çalışır? | Python, Docker, API'ler, cloud, PyTorch | Production'da çalışan model servisi |
| **MLOps engineer** | Modeller nasıl izlenir, güncellenir, geri alınır? | CI/CD, MLflow, Kubernetes, monitoring | Model yaşam döngüsünün altyapısı |
| **Data engineer** | Veri doğru ve zamanında akıyor mu? | SQL, Python/Scala, Spark, Airflow, Kafka | Pipeline'lar, data warehouse/lakehouse |
| **Research scientist** | Bilinmeyen bir yöntem bulunabilir mi? | Matematik, PyTorch/JAX, makaleler | Yeni yöntem, makale, prototip |

Aşağıda rolleri seçip becerilerini karşılaştır, sonra "Bu görevi kim yapar?" quiz'ini dene.

<!-- sim:roles -->

## Bir proje, altı rol: müşteri kaybı (churn) örneği

Bir telekom şirketi müşteri kaybını azaltmak istiyor. Proje rollerin arasından şöyle geçer:

1. **Data analyst** fark eder: son üç ayda ayrılan müşteri oranı %2'den %3'e çıkmış. Hangi tarifelerde, hangi şehirlerde arttığını bir dashboard'da gösterir.
2. **Data engineer** fatura, çağrı merkezi ve uygulama kullanım verilerini her gece tek bir yere taşıyan pipeline'ı kurar.
3. **Analytics engineer** "aktif müşteri", "ayrılmış müşteri" ve "aylık kullanım" tanımlarını herkesin kullandığı test edilmiş tablolara dönüştürür. Artık pazarlama ve finans aynı rakamı görür.
4. **Data scientist** önümüzdeki ay kimin ayrılma riski taşıdığını tahmin eden bir model kurar. Sonra bir A/B testi tasarlar: riskli müşterilerin yarısına indirim teklif edilir, yarısına edilmez. İndirim gerçekten işe yarıyor mu?
5. **ML engineer** modeli her sabah 10 milyon müşteriyi puanlayan ve sonuçları CRM sistemine yazan bir servise dönüştürür.
6. **MLOps engineer** modelin performansını izler. Altı ay sonra yeni bir tarife çıkınca model bozulmaya başlar (data drift). Alarm çalar, model yeniden eğitilir.

Hiçbir rol tek başına sonuca ulaşamaz. İyi bir takımda herkes komşu rolün işini **anlar**, ama kendi alanında derinleşir.

## T-shaped beceri: geniş ama bir yerde derin

En çok aranan profil "T" harfine benzer: yatay çizgi her konuda temel bilgiyi (SQL, temel statistics, Git, iletişim), dikey çizgi tek bir alanda uzmanlığı gösterir.

> **Gerçek hayatta:** Bir hastanede kardiyolog kalbin uzmanıdır, ama bir hastanın böbrek değerlerini okuyabilir ve ne zaman nefroloğa danışması gerektiğini bilir. Bir data scientist de pipeline yazmayı bir data engineer kadar iyi bilmek zorunda değildir; ama verinin nereden ve ne zaman geldiğini anlamazsa yanlış bir model kurar.

## Bu sitede hangi rol neye öncelik vermeli?

| Rol | Önce bunlar | Sonra |
|---|---|---|
| Data analyst | Descriptive statistics, data visualization, SQL, A/B testing temelleri | Regression, time series |
| Data scientist | Probability, inferential statistics, hypothesis testing, ML temelleri, model evaluation | Causal inference, deep learning |
| ML engineer | ML temelleri, deep learning, ML system architecture, MLOps | Optimization, LLM ve RAG |
| Data engineer | Database ve data modeling, data engineering bölümleri, SQL | ML temelleri (ne beslediğini bilmek için) |
| Research scientist | Linear algebra, calculus ve optimization, probability, deep learning | Advanced ML |

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. "Unicorn" iş ilanı: her şeyi isteyen ilan.**
İlan hem dashboard, hem Spark pipeline, hem deep learning, hem Kubernetes istiyor.
- *Fark etme:* ilanda 15'ten fazla araç var ve hepsi "zorunlu"; rolün çıktısı belirsiz.
- *Çözüm:* mülakatta "zamanın yüzde kaçı neye gidiyor, ilk 6 ayda başarı nasıl ölçülecek?" diye sor. Cevap ilanın gerçekte hangi role ait olduğunu gösterir.

**2. Takımda kimse modelin production'daki hâlinin sahibi değil.**
Data scientist modeli teslim eder, ML engineer "bu benim modelim değil" der; model sessizce bozulur.
- *Fark etme:* "bu model en son ne zaman kontrol edildi?" sorusunun cevabı yok; performans izlenmiyor.
- *Çözüm:* her model için açık bir sahip (owner) belirle; teslimden önce monitoring, alarm ve yeniden eğitme planı yaz.

**3. Data scientist'in zamanının çoğu veri temizliğine gidiyor.**
- *Fark etme:* her proje "veriyi bulmak ve anlamak" aşamasında haftalarca takılıyor; aynı temizlik kodu her projede yeniden yazılıyor.
- *Çözüm:* data engineering ve analytics engineering'e yatırım: ortak, test edilmiş tablolar ve bir data catalog.

**4. Unvanlar şirketten şirkete farklı.**
Bir şirketin "data scientist"i başka bir şirketin "data analyst"idir.
- *Fark etme:* aynı unvanlı iki ilanda tamamen farklı görevler.
- *Çözüm:* unvana değil göreve bak: "ne üretiyor, kime teslim ediyor, hangi kararları etkiliyor?"

## Sık yapılan hatalar

- **Data science'ı sadece model kurmak sanmak.** Gerçek projelerde zamanın çoğu problemi tanımlamaya, veriyi anlamaya ve sonucu anlatmaya gider.
- **İletişimi "soft" bir beceri saymak.** Kimsenin anlamadığı ya da kullanmadığı bir analiz, hiç yapılmamış bir analizdir.
- **Bir rolü diğerinden "daha değerli" görmek.** Pipeline çalışmazsa en iyi model de çalışmaz.

## Kendini test et

<details><summary><b>1. "Geçen çeyrekte hangi ürün kategorisinin kâr marjı en çok düştü?" sorusu en çok hangi rolün işidir?</b></summary>

Data analyst. Olmuş bir şeyi tanımlıyor ve açıklıyor (descriptive analysis). Cevap SQL ve bir grafikle verilebilir.
</details>

<details><summary><b>2. Bir model dizüstü bilgisayarda %92 accuracy veriyor ama production'da her istek 3 saniye sürüyor. Bunu kim çözer?</b></summary>

Öncelikle ML engineer: modeli optimize etmek (daha küçük model, batch'leme, caching, daha hızlı donanım). Gerekirse data scientist ile birlikte doğruluk-hız dengesini yeniden konuşurlar.
</details>

<details><summary><b>3. Pazarlama "bu ay 120.000 aktif müşteri" diyor, finans "95.000" diyor. Bu hangi rolün problemidir ve çözüm nedir?</b></summary>

Analytics engineer (ya da data engineer ile birlikte). "Aktif müşteri" için tek bir tanım, test edilmiş ve dokümante edilmiş tek bir tablo kurulmalı ve herkes o tabloyu kullanmalı.
</details>

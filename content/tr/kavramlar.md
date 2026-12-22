# Temel kavramlar sözlüğü

Bu sayfa, sitede sık geçen kavramların kısa ve sade tanımlarını bir arada topluyor. Her kavramın bir günlük hayat örneği ve ayrıntılı anlatıldığı sayfaya bir bağlantısı var. Bir konuyu okurken tanımadığın bir kelimeye takılırsan buraya dönüp arayabilirsin.

> **Gerçek hayatta:** Yabancı bir ülkede yolculuk yaparken cebindeki küçük sözlük gibi. Bütün dili öğretmez, ama bir tabelayı anlamana yetecek kadar bilgi verir ve gerisini nereden öğrenebileceğini gösterir.

<!-- sim:glosslab -->

Aşağıda, birbirine en çok karıştırılan kavram grupları biraz daha ayrıntılı anlatılıyor.

## 1. Sparsity, density ve boyut

**Sparse (seyrek)** veri, değerlerin çoğunun sıfır olduğu veridir. **Dense (yoğun)** veride ise değerlerin çoğu sıfırdan farklıdır.

**Elle örnek:** Bir e-ticaret sitesinde 1.000.000 müşteri ve 100.000 ürün var. Müşteri × ürün tablosunda 1.000.000 × 100.000 = 100 milyar hücre olur. Her müşteri ortalama 50 ürün almışsa dolu hücre sayısı 1.000.000 × 50 = 50 milyondur. Doluluk oranı 50 milyon / 100 milyar = **%0,05**; hücrelerin %99,95'i sıfır.

Bu tabloyu her hücreyi tek tek tutarak saklamak (her sayı 8 byte) yaklaşık 800 GB eder. Sadece dolu hücreleri "satır, sütun, değer" olarak saklamak (sparse format) yaklaşık 50 milyon × 16 byte ≈ 0,8 GB eder. Sparse veri bu yüzden özel formatlarla tutulur (bkz. [Seyrek veri](#seyrek-veri), [Norm ve koşul sayısı](#norm-kosul)).

**Sparse model** ise ağırlıklarının çoğu sıfır olan modeldir. L1 regularization (Lasso) gereksiz feature'ların ağırlığını tam sıfıra çekerek sparse model üretir (bkz. [Regularization](#regularization)).

**Dimensionality (boyut)**, bir veri noktasını tanımlayan feature sayısıdır. Boyut arttıkça veri noktaları birbirinden uzaklaşır:

<!-- fig:cursefig -->

## 2. Bias, variance, overfitting, underfitting, generalization

Bu beş kavram tek bir hikâyenin parçalarıdır. Hedef **generalization**: modelin görmediği veride de iyi çalışması.

| durum | eğitim hatası | test hatası | sebep | benzetme |
|---|---|---|---|---|
| underfitting | yüksek | yüksek | yüksek **bias**: model çok basit | sadece "ortalama" diye cevap veren öğrenci |
| iyi denge | düşük | düşük | | konuyu anlamış öğrenci |
| overfitting | çok düşük | yüksek | yüksek **variance**: model çok esnek | soruları cevaplarıyla ezberleyen öğrenci |

Ayrıntılar ve simülasyon: [Bias-variance](#bias-varyans).

## 3. i.i.d., distribution shift, data leakage, class imbalance

Bu dört kavram "eğitim verisi gerçeği temsil ediyor mu?" sorusuyla ilgilidir.

- **i.i.d.:** Çoğu ML yöntemi, eğitim ve test verisinin birbirinden bağımsız ve aynı dağılımdan geldiğini varsayar. Zaman serilerinde bu varsayım bozulur: bugünün değeri dünküne bağlıdır. Bu yüzden zaman serisinde veri rastgele değil, tarihe göre bölünür.
- **Distribution shift:** Canlıdaki veri eğitimdekinden farklılaşırsa model kötüleşir. Bkz. [İzleme](#izleme).
- **Data leakage:** Tahmin anında bilinmeyecek bir bilgi eğitime sızarsa model sahte biçimde iyi görünür. Bkz. [Data leakage](#leakage).
- **Class imbalance:** Bir sınıf çok nadirse accuracy yanıltır: 10.000 işlemden 5'i fraud ise "hiçbiri fraud değil" diyen model %99,95 doğrudur ama işe yaramaz. Bkz. [Dengesiz veri](#dengesiz-veri).

## 4. Convexity, smoothness, regularization, inductive bias

Bu kavramlar "model nasıl öğreniyor?" sorusuyla ilgilidir.

- **Convex** bir loss fonksiyonunda tek bir çukur vardır; gradient descent nereden başlarsa başlasın aynı en iyi noktaya varır. Lineer ve lojistik regresyon convex'tir, sinir ağları değildir (bkz. [Convex optimization](#convex-opt)).
- **Smooth** bir fonksiyon ani sıçrama yapmaz; gradyanı küçük adımlarla güvenle takip edilebilir.
- **Regularization**, modele "basit kal" diye bir ceza ekler ve overfitting'i azaltır.
- **Inductive bias**, bir algoritmanın veriyi görmeden önce sahip olduğu varsayımlardır. KNN "yakın noktalar benzerdir", lineer regresyon "ilişki düz bir çizgidir", CNN "bir desen resmin her yerinde aynı anlama gelir" diye varsayar. Varsayım veriye uyuyorsa algoritma az veriyle iyi öğrenir.

## 5. Embedding, latent variable, feature space, manifold

- **Feature space:** Her feature'ın bir eksen olduğu uzay. Yaş ve gelirle tanımlanan her müşteri iki boyutlu bir noktadır.
- **Embedding:** Kelime, ürün ya da kullanıcı gibi bir nesneyi, anlamı koruyan bir sayı vektörüne çevirmek. Benzer nesnelerin vektörleri birbirine yakındır. Bkz. [Metin](#metin).
- **Latent variable:** Doğrudan gözlenmeyen ama veriyi açıklayan gizli değişken. Bir öğrencinin "matematik yeteneği" görünmez, sınav notlarından çıkarılır. Autoencoder'ın ortasındaki küçük katman da bir latent temsildir (bkz. [Autoencoder](#autoencoder)).
- **Manifold:** Yüksek boyutlu verinin aslında üzerinde yaşadığı düşük boyutlu yüzey. 10.000 pikselli yüz fotoğrafları, birkaç "yüz ifadesi ve ışık" yönüyle anlatılabilir. Bkz. [Manifold learning](#manifold).

## Kendini test et

<details><summary>1. 500.000 kullanıcı × 20.000 film tablosunda her kullanıcı ortalama 40 film puanlamış. Doluluk oranı kaç?</summary>

Dolu hücre: 500.000 × 40 = 20 milyon. Toplam hücre: 500.000 × 20.000 = 10 milyar. Doluluk 20 milyon / 10 milyar = %0,2. Tablo %99,8 seyrek.
</details>

<details><summary>2. Verinin %10'unu yakalayan küpün kenarı 2 boyutta her eksenin ne kadarı olur?</summary>

0,1^(1/2) = √0,1 ≈ 0,316, yani her eksenin yaklaşık %32'si. (1 boyutta %10, 10 boyutta %79.)
</details>

<details><summary>3. Eğitim hatası %2, test hatası %25. Bu hangi durum, ne yaparsın?</summary>

Overfitting: model eğitim verisini ezberlemiş, yeni veride kötü. Çözümler: regularization, daha basit model, daha fazla veri, cross-validation ile hiperparametre seçimi, erken durdurma.
</details>

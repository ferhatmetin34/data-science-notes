## Bu konu neden var?

Bir modelin dev hatası %10 ve hedef %5. Yapılabilecek onlarca şey var: daha çok veri toplamak, daha büyük model, regularization, yeni özellikler, etiketleri temizlemek, farklı bir algoritma... Her biri günler ya da haftalar sürer. Yanlış olanı seçmek aylar kaybettirebilir.

Bu sayfa **hangi işin gerçekten fark yaratacağını önceden tahmin etmenin** yollarını anlatıyor:

1. Ölçütleri netleştirmek (tek bir sayı ile karar vermek).
2. İnsan seviyesini referans alıp hatayı parçalara ayırmak (**avoidable bias**, variance, veri uyumsuzluğu).
3. Hataları elle inceleyip kategorilere ayırmak (**error analysis tablosu**) ve her kategorinin en fazla ne kazandırabileceğini hesaplamak.

ML geliştirme bir döngüdür: **fikir → kod → deney → analiz → yeni fikir**. Bu döngüyü hızlı çevirmek ve her turda en değerli adımı seçmek, tek seferde mükemmel modeli tasarlamaya çalışmaktan çok daha verimlidir.

> **Gerçek hayatta:** bir müşteri hizmetleri ekibi, gelen e-postaları kategorilere ayıran modelin hatalarını azaltmak için iki ay boyunca daha büyük bir dil modeline geçmeyi planlıyor. Önce 100 hatalı tahmine tek tek bakıyorlar: 38'inin aslında **yanlış etiketlenmiş** eğitim örneklerinden geldiğini, 25'inin ise birden çok konuyu aynı anda içeren e-postalar olduğunu görüyorlar. İki günlük bir etiket temizliği ve "çoklu konu" etiketi eklemek, model değişikliğinin beklenen kazancından fazlasını sağlıyor.

## Önce ölçüt: tek bir sayı

İki model karşılaştırılırken bir modelin precision'ı, diğerinin recall'u yüksekse hangisi daha iyi? Tek bir **değerlendirme ölçütü** seçmek hızlı karar vermeyi sağlar: F1, AUC, ya da iş için anlamlı bir maliyet.

Birden çok kaygı varsa onları ikiye ayır:
- **Optimize edilen (optimizing) ölçüt:** mümkün olduğunca iyi olsun (ör. doğruluk).
- **Karşılanması gereken (satisficing) ölçütler:** bir eşiği geçsin, yeter (ör. tahmin süresi ≤ 100 ms, model boyutu ≤ 50 MB).

| Model | Doğruluk | Tahmin süresi |
|---|---|---|
| A | %90 | 80 ms |
| B | %92 | 95 ms |
| C | %95 | 1.500 ms |

Süre ≤ 100 ms şartıyla: C elenir, B seçilir. Ölçüt ya da dev seti gerçek hedefi yansıtmıyorsa (ör. model önemli müşterilerde kötü), ölçütü değiştirmekten çekinme.

## İnsan seviyesi ve avoidable bias

Bir modelin hatası asla sıfır olmaz: bazı örnekler gerçekten belirsizdir (bulanık bir fotoğraf, iki konuya da uyan bir e-posta). Ulaşılabilecek en düşük hataya **Bayes hatası** denir. Bilinmez, ama insanların iyi olduğu görevlerde (görüntü, ses, metin) **insan seviyesindeki hata** onun iyi bir yaklaşığıdır. "İnsan seviyesi" için en iyisini al: tıbbi görüntüde sıradan bir kişi değil, uzman bir hekim ekibi.

Bu referansla hata parçalara ayrılır:

- **Avoidable bias** = train hatası − insan hatası: model eğitim verisini bile yeterince öğrenemiyor.
- **Variance** = dev hatası − train hatası: model gördüğü veride iyi, görmediğinde kötü.

**Çözümlü örnek:** aynı train ve dev hatası, farklı insan seviyeleri.

| | Senaryo 1 | Senaryo 2 |
|---|---|---|
| İnsan hatası | %1 | %7,5 |
| Train hatası | %8 | %8 |
| Dev hatası | %10 | %10 |
| **Avoidable bias** | **%7** | %0,5 |
| **Variance** | %2 | **%2** |
| Odak | Bias: daha büyük model, daha uzun eğitim | Variance: daha çok veri, regularization |

Aynı sayılar (train %8, dev %10) iki farklı tedavi gerektiriyor. Senaryo 2'de train hatasını daha da düşürmeye çalışmak, insanların bile ayırt edemediği gürültüyü ezberlemek demektir.

## Veri uyumsuzluğu: train-dev seti

Eğitim verisi ile gerçek kullanım verisi farklı dağılımlardan gelebilir ([Cross-validation](#capraz-dogrulama)): internetten toplanmış net fotoğraflarla eğitip kullanıcıların bulanık telefon fotoğraflarında test etmek gibi. Dev hatası yüksekse sebep variance mı, yoksa dağılım farkı mı? Ayırmak için eğitim dağılımından küçük bir **train-dev** seti ayır (modelin hiç görmediği, ama eğitim verisiyle aynı dağılımdan):

| İnsan | Train | Train-dev | Dev | Teşhis |
|---|---|---|---|---|
| %1 | %1,5 | %2 | %9 | Train-dev iyi, dev kötü: **veri uyumsuzluğu** (%7) |
| %1 | %1,5 | %8 | %9 | Train-dev zaten kötü: **variance** (%6,5) |

Veri uyumsuzluğunun çaresi model ayarı değil **veri**dir: dev hatalarını elle inceleyip farkı anla, gerçek kullanıma benzeyen veri topla ya da üret (temiz fotoğraflara bulanıklık eklemek, sentetik araba gürültüsü eklenmiş ses).

Son basamak: **dev − test** farkı büyükse dev setine aşırı uydun (çok fazla deneme). Daha büyük bir dev seti gerekir.

<!-- sim -->

## Error analysis tablosu

Teşhis "nereye bakmalı" sorusunu cevaplar; hata analizi "ne yapmalı" sorusunu. Yöntem basittir ve şaşırtıcı derecede etkilidir:

1. Dev setinden **yaklaşık 100 hatalı tahmin** rastgele seç.
2. Her birine tek tek bak; hataya neyin sebep olduğunu bir tabloya yaz. Bir örnek birden çok kategoriye girebilir.
3. Her kategorinin yüzdesini hesapla.

**Örnek:** e-posta sınıflandırıcısı, dev hatası %10. 100 hatalı tahmin incelendi:

| Hata kategorisi | Örnek sayısı | Hataların payı | Dev hatasına en fazla etkisi |
|---|---|---|---|
| Çok kısa mesaj (5 kelimeden az) | 42 | %42 | 10 × 0,42 = **4,2 puan** |
| Birden çok konu içeriyor | 25 | %25 | 2,5 puan |
| İroni, alay | 12 | %12 | 1,2 puan |
| Yanlış etiketlenmiş (model aslında doğru) | 8 | %8 | 0,8 puan |
| Başka dilde | 4 | %4 | 0,4 puan |

Son sütun bir **tavandır**: o kategorideki bütün hataları düzeltsen bile dev hatası en fazla bu kadar düşer. "Başka dildeki e-postalar için çeviri modülü" bir hafta sürecekse ve en fazla 0,4 puan kazandıracaksa, önce kısa mesajlara odaklanmak çok daha mantıklı. Bu tablo yarım günde hazırlanır ve haftalarca boşa çalışmayı engelleyebilir.

**Yanlış etiketler:**
- Etiket hatalarının dev hatasına katkısı küçükse (burada 0,8 / 10) ve rastgele ise, eğitim setinde onları düzeltmek öncelikli değildir; derin modeller rastgele etiket gürültüsüne oldukça dayanıklıdır.
- **Dev ve test** setinde yanlış etiketleri düzelteceksen ikisine birden aynı işlemi uygula (aynı dağılımda kalsınlar) ve sadece modelin yanlış bildiklerine değil, doğru bildiklerine de bak.
- Etiket hatalarını sistematik bulmak için: [Confident learning](#confident-learning).

## Hızlı başla, sonra yinele

- **İlk sistemi hızlı kur:** basit bir model, temel özellikler, çalışan bir uçtan uca boru hattı. Sonra teşhis ve hata analiziyle neye yatırım yapacağına karar ver. Baştan çok karmaşık bir sistem kurmak, nerede sorun olduğunu görmeyi zorlaştırır.
- **Ortogonal düğmeler:** her düğme tek bir şeyi düzeltsin. Bias için model büyüklüğü, variance için regularization ve veri, uyumsuzluk için veri dağılımı, dev overfit'i için dev seti büyüklüğü. Early stopping gibi aynı anda iki şeyi etkileyen düğmeler sorunun kaynağını bulmayı zorlaştırır.
- **İnsan seviyesini geçtikten sonra:** ilerleme yavaşlar. Hangi yöne gideceğini söyleyen referans kaybolur, insanların doğru cevabı veremediği örneklerden etiket toplamak zorlaşır ve hata analizinde "insan neden doğru bildi?" sorusu sorulamaz.

## Python

```python
import pandas as pd

# 1. Teşhis
levels = {'human': 1.0, 'train': 1.5, 'train_dev': 2.0, 'dev': 9.0, 'test': 9.5}
gaps = pd.Series({
    'avoidable bias': levels['train'] - levels['human'],
    'variance': levels['train_dev'] - levels['train'],
    'data mismatch': levels['dev'] - levels['train_dev'],
    'dev overfit': levels['test'] - levels['dev']})
gaps.sort_values(ascending=False)          # en büyük: data mismatch (7.0)

# 2. Error analysis tablosu: 100 hatalı tahmine bakıp işaretlediğin kategoriler
errors = pd.DataFrame({
    'short':      [1, 1, 0, 1, 0],          # ... 100 satır
    'multi_topic':[0, 1, 0, 0, 1],
    'sarcasm':    [0, 0, 1, 0, 0],
    'bad_label':  [0, 0, 0, 0, 0]})
dev_error = 10.0
summary = pd.DataFrame({'count': errors.sum(), 'share': errors.mean()})
summary['max_gain_pts'] = summary['share'] * dev_error
summary.sort_values('max_gain_pts', ascending=False)

# Dev hatalarından rastgele 100 örnek çek
# sample = dev_df[dev_df.pred != dev_df.label].sample(100, random_state=0)
```

## Sık yapılan hatalar

- **Hatalara hiç bakmadan model değiştirmek:** en pahalı ve en yaygın hata.
- **İnsan seviyesini "ortalama bir kişi" almak:** Bayes hatasının en iyi yaklaşığı uzmanların ulaşabildiği en iyi sonuçtur.
- **Train-dev seti olmadan dağılım farkını variance sanmak:** daha çok aynı tür eğitim verisi uyumsuzluğu düzeltmez.
- **Tek bir ölçütte uzlaşmadan modelleri tartışmak:** her toplantı yeniden başlar.
- **Etiketleri sadece dev setinde düzeltmek:** dev ve test farklı dağılımlara kayar.
- **Kategorilerin tavanını hesaplamadan iş planlamak:** büyük görünen ama küçük kazandıran işlere zaman harcanır.

## Kendini test et

<details><summary><b>1. İnsan hatası %2, train %3, dev %12. Öncelik ne?</b></summary>

Avoidable bias $3 - 2 = 1$, variance $12 - 3 = 9$. Öncelik **variance**: daha çok veri, regularization, augmentation. (Train-dev seti varsa, farkın bir kısmının veri uyumsuzluğu olup olmadığına bak.)
</details>

<details><summary><b>2. İnsan %0,5, train %6, train-dev %6,5, dev %7. Öncelik ne?</b></summary>

Avoidable bias $6 - 0{,}5 = 5{,}5$, variance 0,5, uyumsuzluk 0,5. Öncelik **avoidable bias**: daha büyük model, daha uzun eğitim, daha iyi özellikler.
</details>

<details><summary><b>3. Dev hatası %15. 100 hatalı tahminin 20'si gece çekilmiş fotoğraflar, 6'sı yanlış etiket. Gece fotoğraflarını tamamen çözsen dev hatası en az kaç olur?</b></summary>

Gece fotoğrafları hataların %20'si: $15 \times 0{,}2 = 3$ puan. Dev hatası en iyi ihtimalle **%12**'ye iner.
</details>

<details><summary><b>4. Train %2, train-dev %2,5, dev %2,8, test %8. Ne oldu?</b></summary>

Dev ile test arasında 5,2 puan fark: **dev setine overfit** edilmiş (çok fazla ayar dev setine bakılarak yapılmış) ya da dev ve test farklı dağılımlardan geliyor. Daha büyük bir dev seti ve dev/test setlerinin aynı dağılımdan seçildiğini kontrol et.
</details>

<details><summary><b>5. Model A %94 doğruluk ve 40 MB, model B %96 doğruluk ve 300 MB. Uygulama telefonda çalışacak ve en fazla 50 MB'a izin var. Hangisi?</b></summary>

Model boyutu **satisficing** ölçüt (≤ 50 MB), doğruluk **optimizing** ölçüt. B eşiği geçemiyor; **A** seçilir. B'nin doğruluğunu korumak isteniyorsa distillation ya da quantization ile küçültmek ayrı bir iş olarak düşünülebilir.
</details>

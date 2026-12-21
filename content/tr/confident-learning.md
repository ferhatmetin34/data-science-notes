## Bu konu neden var?

Bir modeli eğitirken etiketlerin doğru olduğunu varsayarız: "bu fotoğraf kedi", "bu müşteri ayrıldı", "bu ses kaydı bülbül". Ama etiketleri insanlar koyar; insanlar yorulur, benzer şeyleri karıştırır, yanlış tuşa basar. Bazen de etiket bir kuraldan otomatik üretilir ve kural bazı durumlarda yanılır. Sonuçta veri kümesindeki etiketlerin bir kısmı yanlıştır. Buna **etiket gürültüsü (label noise)** denir.

Bu küçük bir sorun değildir. Northcutt, Athalye ve Mueller (2021) en çok kullanılan 10 test kümesini inceledi ve ortalama en az %3,3 yanlış etiket buldu; ImageNet'in doğrulama kümesindeki yanlış etiketler kümenin yaklaşık %6'sı kadardı. Daha da önemlisi, düzeltilmiş etiketlerle bakıldığında hangi modelin daha iyi olduğunun bile değişebildiğini gösterdiler: test kümesindeki hatalı etiket oranı biraz daha yüksek olsaydı, küçük bir model (ResNet-18) büyüğünü (ResNet-50) geçecekti. Zhang ve arkadaşları (2017) ise derin ağların tamamen rastgele verilmiş etiketleri bile ezberleyip eğitimde %100 doğruluğa ulaşabildiğini gösterdi. Yani esnek bir model, yanlış etiketleri de "doğru" diye öğrenir.

Bir benzetme: bir öğretmen sınav kağıtlarını cevap anahtarına göre okuyor, ama anahtarda birkaç yanlış cevap var. Öğretmen bu hataları fark etmezse doğru cevap veren öğrencilere puan kırar, yanlış cevap verenleri ödüllendirir. Akıllı bir öğretmen ise şunu fark eder: "Sınıfın en başarılı öğrencilerinin neredeyse hepsi 7. soruya B demiş, anahtar ise C diyor; anahtar yanlış olabilir." **Confident learning (güvenli öğrenme)** tam olarak bu fikri sistemli hale getirir: modelin kendinden emin olduğu tahminlerle verilen etiketleri karşılaştırır ve tutarsızlıkları şüpheli etiket olarak işaretler.

**Kısaca:** gerçek veri kümelerinde etiketlerin bir kısmı yanlıştır; esnek modeller bu yanlışları da öğrenir ve hatalı test etiketleri model karşılaştırmalarını bile değiştirebilir. Confident learning, yanlış etiketleri modelin olasılıklarından yola çıkarak bulmaya çalışır.

## Gürültü türleri: yanlış etiket nereden gelir?

Frénay ve Verleysen (2014) etiket gürültüsünü, yanlışlığın neye bağlı olduğuna göre üçe ayırır:

| Tür | Yanlışlık neye bağlı? | Örnek |
|---|---|---|
| Tamamen rastgele (NCAR) | Hiçbir şeye; her örnek aynı olasılıkla herhangi bir yanlış sınıfa gider | Veri girişinde yanlış tuşa basmak |
| Sınıfa bağlı (NAR) | Sadece gerçek sınıfa; bazı sınıflar belirli sınıflarla daha çok karışır | Gönüllülerin serçe ile bülbülü karıştırması |
| Örneğe bağlı (NNAR) | Örneğin kendisine; zor, bulanık, sınırdaki örnekler daha çok yanlış etiketlenir | Rüzgar sesi karışmış, çok kısa kayıtlar |

Sınıfa bağlı gürültü bir **gürültü geçiş matrisi** ile özetlenir:

$$T_{ij} = P(\tilde{y} = j \mid y^* = i)$$

**Terimler:**
- $y^*$: örneğin gerçek (bilinmeyen) sınıfı.
- $\tilde{y}$: veri kümesinde yazan, gözlenen etiket; gürültülü olabilir.
- $T_{ij}$: gerçek sınıfı $i$ olan bir örneğin $j$ diye etiketlenme olasılığı. Köşegen ($T_{ii}$) doğru etiketlenme oranıdır; her satırın toplamı 1'dir.

Örneğin gerçek serçelerin %80'i serçe, %20'si bülbül diye etiketlendiyse matrisin serçe satırı (0,80; 0,20; 0) olur. Confident learning gürültünün **sınıfa bağlı** olduğunu varsayar: bir örneğin yanlış etiketlenme olasılığı sadece gerçek sınıfına bağlıdır, örneğin ne kadar zor olduğuna bağlı değildir. Bu varsayım gerçekte tam sağlanmaz (zor örnekler daha sık yanlış etiketlenir), ama yöntemi basit ve hesaplanabilir kılar.

**Kısaca:** gürültü rastgele, sınıfa bağlı ya da örneğe bağlı olabilir; sınıfa bağlı gürültü bir geçiş matrisiyle özetlenir ve confident learning bu tür gürültüyü varsayar.

## Confident learning adım adım: kuş sesleri örneği

Bir yurttaş bilimi projesinde gönüllüler kuş seslerini dinleyip **serçe**, **bülbül** ya da **kumru** diye etiketliyor. 12 kaydı ele alalım. Bir model (aşağıda nasıl eğitildiğini anlatacağız) her kayıt için üç türün olasılığını vermiş:

| Kayıt | Gönüllünün etiketi | p(serçe) | p(bülbül) | p(kumru) |
|---|---|---|---|---|
| 1 | serçe | 0,90 | 0,05 | 0,05 |
| 2 | serçe | 0,80 | 0,15 | 0,05 |
| 3 | serçe | 0,20 | 0,75 | 0,05 |
| 4 | serçe | 0,60 | 0,30 | 0,10 |
| 5 | bülbül | 0,10 | 0,85 | 0,05 |
| 6 | bülbül | 0,05 | 0,45 | 0,50 |
| 7 | bülbül | 0,15 | 0,80 | 0,05 |
| 8 | bülbül | 0,70 | 0,20 | 0,10 |
| 9 | kumru | 0,05 | 0,10 | 0,85 |
| 10 | kumru | 0,10 | 0,15 | 0,75 |
| 11 | kumru | 0,05 | 0,65 | 0,30 |
| 12 | kumru | 0,10 | 0,05 | 0,85 |

**1. Adım: olasılıklar "görmeden" hesaplanır.** Model bir kaydın olasılığını hesaplarken o kaydı eğitimde görmüş olmamalıdır. Görmüşse etiketini ezberler ve yanlış etiketi de destekler; hiçbir şey şüpheli görünmez. Bu yüzden veri 5 parçaya bölünür, her parçanın olasılıkları diğer 4 parçayla eğitilen modelden alınır. Buna **katman dışı (out-of-fold)** tahmin denir ([çapraz doğrulama](#capraz-dogrulama)).

**2. Adım: her sınıf için bir güven eşiği.** Model bazı türlerde genel olarak daha emindir, bazılarında daha az. Tek bir sabit eşik (örneğin 0,5) kullanmak yerine, her tür için o türle etiketlenmiş kayıtlarda modelin o türe verdiği ortalama olasılık eşik olarak alınır:

$$t_j = \frac{1}{|X_{\tilde{y}=j}|} \sum_{x \in X_{\tilde{y}=j}} \hat{p}(\tilde{y}=j;\, x)$$

**Terimler:**
- $j$: sınıf (burada tür).
- $X_{\tilde{y}=j}$: $j$ diye etiketlenmiş örneklerin kümesi; $|X_{\tilde{y}=j}|$ bu kümedeki örnek sayısı.
- $\hat{p}(\tilde{y}=j;\, x)$: modelin $x$ örneği için $j$ sınıfına verdiği (katman dışı) olasılık.
- $t_j$: $j$ sınıfının eşiği; modelin "bu sınıfta ne kadar emin olmaya alışık" olduğunu gösterir.

Serçe etiketli dört kayıtta serçe olasılıkları 0,90, 0,80, 0,20 ve 0,60'tır; eşik $t_{\text{serçe}} = (0{,}90 + 0{,}80 + 0{,}20 + 0{,}60)/4 = 0{,}625$. Aynı şekilde $t_{\text{bülbül}} = (0{,}85 + 0{,}45 + 0{,}80 + 0{,}20)/4 = 0{,}575$ ve $t_{\text{kumru}} = (0{,}85 + 0{,}75 + 0{,}30 + 0{,}85)/4 = 0{,}6875$. Model bülbüllerde daha az emin olduğu için bülbülün eşiği daha düşüktür.

**3. Adım: her kaydı güvenle bir sınıfa ata.** Bir kaydın olasılığı eşiğini geçen sınıflara bakılır ve bunlardan en olasısı seçilir. Hiçbir sınıfın eşiğini geçemeyen kayıt kararsız sayılır ve sonraki adıma girmez. Sonra **güven matrisi (confident joint)** sayılır:

$$C_{ij} = \Big|\Big\{x \in X_{\tilde{y}=i} \;:\; \hat{p}(j;\,x) \ge t_j \ \text{ve } j \text{ eşiği geçen sınıflar arasında en olasısı}\Big\}\Big|$$

**Terimler:**
- $C_{ij}$: $i$ diye etiketlenmiş ama güvenle $j$ sınıfına atanmış örnek sayısı.
- Köşegen ($C_{ii}$): etiketi ile güvenli tahmini aynı olan örnekler.
- Köşegen dışı ($C_{ij}$, $i \ne j$): şüpheli etiketler; hangi sınıfın hangisiyle karıştığını da gösterir.

Kayıtları tek tek yürütelim:

- Kayıt 3 (serçe etiketli): bülbül olasılığı 0,75, bülbül eşiği 0,575'i geçiyor; serçe olasılığı 0,20 eşiğin altında. Güvenle bülbüle atanır ve **işaretlenir**.
- Kayıt 4 (serçe etiketli): serçe 0,60 eşik 0,625'in altında, bülbül 0,30 da altında. Hiçbir eşiği geçmiyor: kararsız, işaretlenmez.
- Kayıt 6 (bülbül etiketli): kumru 0,50 kumru eşiğinin (0,6875), bülbül 0,45 bülbül eşiğinin altında. Kararsız, işaretlenmez.
- Kayıt 8 (bülbül etiketli): serçe 0,70, serçe eşiğini geçiyor. Güvenle serçeye atanır, **işaretlenir**.
- Kayıt 11 (kumru etiketli): bülbül 0,65, bülbül eşiğini geçiyor. **İşaretlenir**.
- Diğer yedi kayıt kendi etiketlerine güvenle atanır.

Güven matrisi şöyle çıkar (satır: gönüllünün etiketi, sütun: güvenli atama):

| | serçe | bülbül | kumru |
|---|---|---|---|
| **serçe** | 2 | 1 | 0 |
| **bülbül** | 1 | 2 | 0 |
| **kumru** | 0 | 1 | 3 |

Köşegen dışındaki 3 kayıt (3, 8 ve 11) şüpheli etiketlerdir. Matris ayrıca karışıklığın yapısını da gösterir: serçe ile bülbül iki yönde de karışmış, kumrular ise ara sıra bülbül sanılmış. Satırları normalleştirip kararsız kayıtları da hesaba katarak gürültü geçiş matrisi ve toplam hata sayısı tahmin edilebilir; bu örnekte tahmin edilen yanlış etiket sayısı 3,67'dir (kararsız iki kayıt da orantılı olarak dağıtılır).

**Neden sınıfa özel eşik?** Daha basit iki kuralla karşılaştıralım. "Modelin en olası bulduğu tür etiketten farklıysa işaretle" kuralı kayıt 6'yı da işaretler, çünkü orada kumru (0,50) bülbülden (0,45) biraz önde. "Kendi etiketine güven 0,5'in altındaysa işaretle" kuralı da kayıt 6'yı işaretler. Oysa kayıt 6, arkasında bir kumrunun da öttüğü gerçek bir bülbül kaydı olabilir; model iki tür arasında gerçekten kararsızdır. Confident learning burada sessiz kalır, çünkü hiçbir tür kendi eşiğini geçmiyor. Bedeli şudur: kararsız kayıtlar arasında gerçekten yanlış olanlar varsa onlar da kaçar. Yani confident learning **kesinliği** (işaretlediklerinin ne kadarının gerçekten yanlış olduğu) **duyarlılığa** (gerçek yanlışların ne kadarını yakaladığı) tercih eder.

**Kısaca:** confident learning katman dışı olasılıklarla çalışır, her sınıf için o sınıfa özgü bir güven eşiği belirler, her örneği güvenle bir sınıfa atar ve etiketiyle güvenli ataması farklı olan örnekleri işaretler. Güven matrisi hem şüpheli örnekleri hem de hangi sınıfların karıştığını gösterir.

## Simülasyon: yanlış etiketlenmiş kuş sesleri

<!-- sim -->

**Grafik nasıl okunur?** Her nokta bir kayıttır ve rengi gönüllünün verdiği etikettir. Yeşil halka, gerçekten yanlış olan ve yöntemin yakaladığı bir etikettir. Turuncu halka, aslında doğru olduğu halde işaretlenen bir etikettir (yanlış alarm). Kırmızı çarpı, yanlış olduğu halde yakalanamayan bir etikettir. Göstergeler işaretlemenin kesinliğini ve duyarlılığını, ayrıca işaretlenen kayıtlar atıldıktan sonra yeni kayıtlarda doğruluğun nasıl değiştiğini gösterir. Alttaki tablo güven matrisidir; sarı hücreler karışan tür çiftleridir.

Simülasyonu 30 farklı tohumla çalıştırıp ortalamalarına baktık (varsayılan ayarlarla 180 kaydın ortalama 26,5'i yanlış etiketli):

- **Varsayılan (sınıfa bağlı gürültü %15, k = 11):** confident learning ortalama 26 kaydı işaretledi; kesinlik %86, duyarlılık %85 oldu. "Tahmin ≠ etiket" kuralı 34 kaydı işaretledi; kesinlik %73'e düştü, duyarlılık %94'e çıktı. 0,5 eşikli kural benzer şekilde %71 kesinlik ve %94 duyarlılık verdi. Üç yöntemde de işaretlenen kayıtlar atılınca yeni kayıtlardaki doğruluk %93,9'dan %95,4'e çıktı.
- **Hiç gürültü yokken:** confident learning ortalama 1,7, "tahmin ≠ etiket" kuralı 8,4 doğru etiketi yanlış diye işaretledi. Gürültü az olduğunda basit kuralın yanlış alarmları daha belirgindir.
- **Türler çok örtüşünce (genişlik 1,1):** confident learning'in kesinliği %55'e, basit kuralınki %43'e indi. Türlerin sınırı bulanıklaşınca model de emin olamaz; yöntem, modelin olasılıklarından daha iyi olamaz.
- **Gürültü %30 ve sınıfa bağlıyken:** serçe ve bülbüllerin yaklaşık %45'i yanlış etiketlenmiş oluyor. Bu durumda yanlış etiket neredeyse doğrusu kadar yaygındır ve hiçbir yöntem ikisini ayıramaz: kesinlik ve duyarlılık %55 ile %63 arasında kaldı.
- **k = 3 iken:** model gürültülü komşulara çok duyarlı hale geliyor, kesinlik %60'a düştü. k = 31 ile kesinlik %90'a çıktı.

**Kısaca:** confident learning basit kurallardan daha az yanlış alarm verir ama biraz daha fazla hata kaçırır; başarısı tamamen modelin olasılıklarının kalitesine bağlıdır ve iki sınıf yarı yarıya karışmışsa hiçbir yöntem hatayı bulamaz.

## Bulunan yanlış etiketlerle ne yapılır?

Şüpheli etiketleri bulmak işin yarısıdır. Sonra ne yapılacağı amaca bağlıdır:

- **Atmak (pruning):** işaretlenen örnekler eğitim verisinden çıkarılır. En basit yoldur; confident learning makalesindeki deneylerin çoğu bu yolu izler. Risk: zor ama doğru örnekler ve azınlık sınıfının örnekleri de gidebilir.
- **Düzeltmek (relabeling):** işaretlenen örneğe modelin güvenli tahmini yeni etiket olarak verilir. Atmaktan daha çok veri korur ama model yanılıyorsa hatayı kalıcı hale getirir.
- **İnsana göstermek:** örnekler şüphe derecesine göre sıralanır ve en şüpheliler bir uzmana gönderilir. En güvenilir ama en pahalı yoldur. Uzmanın zamanı kısıtlıysa önemli olan sıralamanın başının isabetli olmasıdır; aşağıdaki Python deneyinde en şüpheli 50 örneğin 33 ile 49'u gerçekten yanlıştı.
- **Ağırlıklandırmak:** şüpheli örneklerin eğitimdeki ağırlığı azaltılır.

Burada kaynaklar iki farklı yaklaşımı savunur. **Veri merkezli** yaklaşım (Northcutt ve arkadaşları, cleanlab kütüphanesi) veriyi temizleyip sonra herhangi bir modeli eğitmeyi önerir; modelden bağımsızdır ve temizlenen veri başka modellerde de kullanılabilir. **Model merkezli** yaklaşım ise gürültüye dayanıklı eğitim yöntemleri geliştirir. Örneğin co-teaching (Han ve arkadaşları, 2018) iki ağı birlikte eğitir; her ağ, diğerinin küçük kayıplı (muhtemelen doğru etiketli) bulduğu örneklerle öğrenir. Bunların yanında gürültüye dayanıklı kayıp fonksiyonları ve etiket yumuşatma da kullanılır. Song ve arkadaşlarının (2022) derlemesi iki yaklaşımın sık sık birlikte kullanıldığını gösterir. İkisi bir konuda birleşir: **test kümesi mutlaka temizlenmelidir**, çünkü hatalı test etiketleri hangi yöntemin iyi olduğuna dair yargının kendisini bozar.

Etiket hatası kaynağında azaltılabilir de: her örneği birden fazla kişiye etiketletmek ve oy çokluğuyla ya da etiketçilerin güvenilirliğini tahmin eden Dawid-Skene modeliyle (1979) birleştirmek, cevabı bilinen "altın" sorularla etiketçileri denetlemek ve etiketleme talimatını netleştirmek.

**Kısaca:** şüpheli etiketler atılabilir, düzeltilebilir, uzmana gösterilebilir ya da düşük ağırlık alabilir; veri merkezli temizleme ile gürültüye dayanıklı eğitim birbirinin alternatifi değil tamamlayıcısıdır ve test kümesi her durumda temizlenmelidir.

## Python ile

Elle yazılmış rakamlar veri kümesine (1.797 rakam, 8×8 piksel) iki tür gürültü ekledik. Birincisinde yorgun etiketçiler birbirine benzeyen rakamları karıştırıyor: 1 ile 7, 3 ile 8, 5 ile 6, 9 ile 4 (bu sınıfların %25'i). İkincisinde örneklerin %10'u rastgele başka bir rakama gidiyor. Gürültüyü sadece eğitim kümesine ekledik; test kümesi temiz kaldı. Olasılıkları iki farklı modelle (lojistik regresyon ve kalibre edilmiş bir SVM) katman dışı tahminle hesaplayıp üç yöntemi karşılaştırdık: basit "tahmin ≠ etiket" kuralı, elle yazdığımız confident learning ve cleanlab kütüphanesinin varsayılan yöntemi (prune_by_noise_rate). Her yöntemin işaretlediği örnekleri atıp modeli yeniden eğittik.

```python
import numpy as np, pandas as pd
from sklearn.datasets import load_digits
from sklearn.model_selection import train_test_split, cross_val_predict
from sklearn.linear_model import LogisticRegression
from sklearn.svm import SVC
from sklearn.calibration import CalibratedClassifierCV
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from cleanlab.filter import find_label_issues

X, y = load_digits(return_X_y=True)          # 1797 elle yazılmış rakam, 8x8 piksel
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.3, stratify=y, random_state=0)
K = 10
models = {"lojistik regresyon": lambda: make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000)),
          "SVM (RBF, kalibre)": lambda: make_pipeline(StandardScaler(), CalibratedClassifierCV(SVC(), ensemble=False))}

def add_noise(kind, rng):
    noisy = ytr.copy()
    if kind == "benzer rakamlar":               # sınıfa bağlı, asimetrik: bu sınıfların %25'i
        for c, d in {1: 7, 7: 1, 3: 8, 8: 3, 5: 6, 9: 4}.items():
            idx = np.where(ytr == c)[0]
            noisy[rng.choice(idx, int(0.25 * len(idx)), replace=False)] = d
    else:                                        # rastgele: örneklerin %10'u başka bir sınıfa
        idx = rng.choice(len(ytr), int(0.10 * len(ytr)), replace=False)
        noisy[idx] = (ytr[idx] + rng.integers(1, K, len(idx))) % K
    return noisy

def confident_learning(P, noisy):
    t = np.array([P[noisy == j, j].mean() for j in range(K)])   # sınıf eşikleri
    flag = np.zeros(len(noisy), bool)
    for n_, (p, lab) in enumerate(zip(P, noisy)):
        ok = np.where(p >= t)[0]
        if len(ok): flag[n_] = ok[np.argmax(p[ok])] != lab      # güvenle atandığı sınıf etiketten farklı mı?
    return flag

rows = []
for mname, model in models.items():
    for kind in ["benzer rakamlar", "rastgele %10"]:
        noisy = add_noise(kind, np.random.default_rng(1)); is_err = noisy != ytr
        P = cross_val_predict(model(), Xtr, noisy, cv=5, method="predict_proba")  # katman dışı olasılıklar
        top50 = find_label_issues(noisy, P, return_indices_ranked_by="self_confidence")[:50]
        flags = {"tahmin ≠ etiket": P.argmax(1) != noisy,
                 "confident learning (elle)": confident_learning(P, noisy),
                 "cleanlab": find_label_issues(noisy, P)}
        acc = lambda m: model().fit(Xtr[~m], noisy[~m]).score(Xte, yte)
        base = acc(np.zeros(len(ytr), bool))
        for name, f in flags.items():
            tp = (f & is_err).sum()
            rows.append([mname, kind, name, f.sum(), tp / f.sum(), tp / is_err.sum(), base, acc(f)])
        print(f"{mname}, {kind}: {is_err.sum()} yanlış etiket; en şüpheli 50 örneğin {is_err[top50].sum()} tanesi gerçekten yanlış")
    print(f"{mname}, gürültüsüz etiketlerle test doğruluğu: {model().fit(Xtr, ytr).score(Xte, yte):.3f}")
df = pd.DataFrame(rows, columns=["model", "gürültü", "yöntem", "işaretlenen", "kesinlik", "duyarlılık", "doğr. önce", "doğr. sonra"])
pd.set_option("display.width", 250)
print(df.round(3).to_string(index=False))
```

Çıktı:

```
lojistik regresyon, benzer rakamlar: 186 yanlış etiket; en şüpheli 50 örneğin 38 tanesi gerçekten yanlış
lojistik regresyon, rastgele %10: 125 yanlış etiket; en şüpheli 50 örneğin 48 tanesi gerçekten yanlış
lojistik regresyon, gürültüsüz etiketlerle test doğruluğu: 0.972
SVM (RBF, kalibre), benzer rakamlar: 186 yanlış etiket; en şüpheli 50 örneğin 33 tanesi gerçekten yanlış
SVM (RBF, kalibre), rastgele %10: 125 yanlış etiket; en şüpheli 50 örneğin 49 tanesi gerçekten yanlış
SVM (RBF, kalibre), gürültüsüz etiketlerle test doğruluğu: 0.981
             model         gürültü                    yöntem  işaretlenen  kesinlik  duyarlılık  doğr. önce  doğr. sonra
lojistik regresyon benzer rakamlar           tahmin ≠ etiket          296     0.554       0.882       0.852        0.946
lojistik regresyon benzer rakamlar confident learning (elle)          192     0.688       0.710       0.852        0.915
lojistik regresyon benzer rakamlar                  cleanlab          233     0.639       0.801       0.852        0.911
lojistik regresyon    rastgele %10           tahmin ≠ etiket          247     0.502       0.992       0.911        0.961
lojistik regresyon    rastgele %10 confident learning (elle)          123     0.715       0.704       0.911        0.911
lojistik regresyon    rastgele %10                  cleanlab          149     0.664       0.792       0.911        0.930
SVM (RBF, kalibre) benzer rakamlar           tahmin ≠ etiket          209     0.866       0.973       0.972        0.969
SVM (RBF, kalibre) benzer rakamlar confident learning (elle)          197     0.878       0.930       0.972        0.967
SVM (RBF, kalibre) benzer rakamlar                  cleanlab          202     0.876       0.952       0.972        0.967
SVM (RBF, kalibre)    rastgele %10           tahmin ≠ etiket          153     0.810       0.992       0.980        0.976
SVM (RBF, kalibre)    rastgele %10 confident learning (elle)          132     0.833       0.880       0.980        0.978
SVM (RBF, kalibre)    rastgele %10                  cleanlab          133     0.865       0.920       0.980        0.974
```

Sonuçlar üç şey söylüyor:

1. **Yöntemin başarısı modelin olasılıklarına bağlıdır.** Lojistik regresyonun olasılıklarıyla confident learning'in kesinliği %69 ile %72 arasında kaldı; SVM'in olasılıklarıyla %83 ile %88'e çıktı. Daha iyi bir model, yanlış etiketi doğrudan daha net ayırır.
2. **Confident learning ve cleanlab, basit kuraldan daha isabetli işaretler ama daha az hata yakalar.** Her satırda kesinlikleri daha yüksek, duyarlılıkları daha düşük. Uzman zamanı kısıtlıysa bu iyi bir takastır.
3. **Temizlemenin doğruluğa katkısı modele bağlıdır.** Gürültüden çok etkilenen lojistik regresyonda doğruluk, benzer rakamlar senaryosunda %85,2'den %91 ile %95 arasına, rastgele gürültüde %91,1'den en fazla %96,1'e çıktı. Burada basit kural en yüksek doğruluğu verdi, çünkü daha çok örnek attı ve 1.257 örneklik kolay bir veri kümesinde fazladan atılan doğru örnekler pek zarar vermedi. Gürültüye zaten dayanıklı olan SVM'de ise temizleme doğruluğu artırmadı, hatta en fazla 0,6 puan düşürdü. Yani "temizle ve yeniden eğit" her zaman kazanç getirmez; kazancı ölçmek için temiz bir test kümesine ihtiyaç vardır.

Benzer rakamların karıştığı senaryoda en şüpheli 50 örneğin sadece 33 ile 38'i gerçekten yanlıştı; rastgele gürültüde 48 ile 49'u. Birbirine gerçekten benzeyen sınıflar arasındaki karışıklığı bulmak daha zordur, çünkü model de o sınıfları karıştırır.

## Sık görülen sorunlar ve nasıl çözülür?

**Neredeyse hiçbir örnek işaretlenmiyor.** Olasılıklar, modelin eğitimde gördüğü örnekler üzerinde hesaplanmıştır; model etiketleri ezberlediği için her etiketi destekler. *Çözüm:* olasılıkları her zaman katman dışı tahminle (`cross_val_predict` ya da ayrı bir doğrulama kümesi) hesaplamak.

**İşaretlenenlerin çoğu aslında doğru.** Modelin olasılıkları zayıf ya da kötü kalibre edilmiştir. *Çözüm:* daha güçlü bir model kullanmak, olasılıkları [kalibre etmek](#kalibrasyon), birkaç modelin olasılıklarının ortalamasını almak, otomatik silmek yerine en şüphelileri bir uzmana göstermek.

**Zor ama doğru örnekler, ya da azınlık sınıfı siliniyor.** Sınırdaki örnekler ve az örnekli sınıflar modele belirsiz göründüğü için fazla işaretlenir. *Çözüm:* sınıfa özel eşikler (confident learning'in yaptığı gibi), sınıf başına silinecek örnek sayısına üst sınır koymak, azınlık sınıfındaki işaretleri mutlaka insana kontrol ettirmek ([dengesiz veri](#dengesiz-veri)).

**İki sınıf yarı yarıya karışmış, hiçbir yöntem işe yaramıyor.** Bir sınıfın örneklerinin yaklaşık yarısı diğer sınıf diye etiketlenmişse model hangisinin doğru olduğunu öğrenemez. *Çözüm:* veri tarafında çözmek: aynı örnekleri birden fazla kişiye etiketletmek, Dawid-Skene gibi etiketçi güvenilirliğini tahmin eden yöntemlerle birleştirmek, cevabı bilinen kontrol soruları kullanmak, etiketleme talimatındaki belirsizliği gidermek.

**Gürültü örneğe bağlı (zor örnekler daha çok yanlış etiketleniyor).** Confident learning'in sınıfa bağlı gürültü varsayımı bozulur ve tahmin edilen gürültü oranları sapar. *Çözüm:* sonuçları kesin gerçek değil sıralama olarak kullanmak, şüpheli örnekleri insana göstermek, gürültüye dayanıklı eğitim yöntemlerini (co-teaching, dayanıklı kayıp fonksiyonları) birlikte denemek.

**Temizlik sonrası doğruluk artmış görünüyor ama gerçek mi?** Test kümesi de gürültülüyse doğruluk ölçümü yanıltıcıdır; hatta test kümesi aynı yöntemle "temizlenirse" sonuç kendini doğrular. *Çözüm:* test kümesini ayrı ve daha titiz bir süreçle (birden fazla uzman) temizlemek ve eğitim verisini temizlemek için kullanılan modelden bağımsız tutmak.

**Yanlış etiket değil, başka bir veri sorunu var.** Kopya örnekler, aykırı değerler ya da hiçbir sınıfa ait olmayan örnekler de modeli bozar. *Çözüm:* cleanlab'in `Datalab` aracı gibi bir denetimle bunları da aramak; aykırı değerler için [anomali tespiti](#anomali-yakinlik) yöntemlerine bakmak.

## Kendini sına

<details><summary>1. Bir sınıfla etiketlenmiş beş örnekte modelin o sınıfa verdiği olasılıklar 0,9, 0,8, 0,7, 0,4 ve 0,7. Bu sınıfın confident learning eşiği nedir?</summary>

Ortalama: $(0{,}9 + 0{,}8 + 0{,}7 + 0{,}4 + 0{,}7)/5 = 0{,}70$.
</details>

<details><summary>2. Sınıf eşikleri kedi 0,6 ve köpek 0,7. Kedi diye etiketlenmiş bir fotoğrafın olasılıkları kedi 0,35, köpek 0,65. Confident learning bunu işaretler mi? "Tahmin ≠ etiket" kuralı işaretler mi?</summary>

Köpek olasılığı 0,65, köpek eşiği 0,7'nin altında; kedi olasılığı 0,35 de kedi eşiğinin altında. Hiçbir eşik geçilmediği için confident learning işaretlemez (kararsız). "Tahmin ≠ etiket" kuralı ise en olası sınıf köpek olduğu için işaretler.
</details>

<details><summary>3. Olasılıkları, modeli tüm veriyle eğitip aynı veri üzerinde tahmin ederek hesapladın ve sadece 2 şüpheli etiket çıktı. Neden az, ne yapmalı?</summary>

Model eğitimde gördüğü etiketleri ezberlediği için yanlış etiketleri de destekleyen yüksek olasılıklar verir. Olasılıklar katman dışı tahminle (örneğin 5 katlı `cross_val_predict`) hesaplanmalıdır.
</details>

<details><summary>4. Bir müşteri yorumları veri kümesinde "olumsuz" sınıfı sadece %3. Confident learning işaretlediği 200 örneğin 120'si olumsuz etiketli. Hepsini silmek doğru mu?</summary>

Riskli. Azınlık sınıfının örnekleri modele belirsiz göründüğü için fazla işaretlenir ve silinirse sınıf daha da küçülür. İşaretlenen olumsuz örnekleri insana kontrol ettirmek, silme sayısına sınır koymak ya da silmek yerine ağırlıklarını azaltmak daha güvenlidir.
</details>

<details><summary>5. Etiketçilerin %45'i "A" sınıfını yanlışlıkla "B" diye işaretliyor. Neden hiçbir yöntem bu hataları güvenilir şekilde bulamaz ve ne yapılmalı?</summary>

Gerçek A'ların neredeyse yarısı B etiketli olduğu için model A ile B'yi ayıran deseni öğrenemez; yanlış etiket neredeyse doğrusu kadar yaygındır. Sorun veri tarafında çözülmelidir: aynı örnekleri birden fazla etiketçiye vermek ve oyları birleştirmek, kontrol soruları eklemek, talimatı netleştirmek.
</details>

<details><summary>6. Temizlenmiş eğitim verisiyle doğruluk %85'ten %94'e çıktı. Bu artışa güvenmeden önce neyi kontrol etmelisin?</summary>

Test kümesinin temiz olduğunu ve eğitim verisini temizleyen yöntemle "temizlenmediğini" kontrol etmek gerekir. Test etiketleri gürültülüyse ya da aynı modelin görüşüyle düzeltildiyse artış yanıltıcı olabilir.
</details>

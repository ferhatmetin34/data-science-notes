## Bu konu neden var?

Bir sigorta şirketinin hasar inceleme ekibini düşünelim. Gelen her hasar dosyası için iki karar mümkün: dosyayı ödemek ya da bir uzmana inceletmek. İnceleme 150 TL'ye mal oluyor. Dolandırıcılık olan bir dosya incelenmeden ödenirse, şirket bütün tutarı (ortalama 1.300 TL civarında) kaybediyor. İki hata aynı değerde değil: gereksiz bir inceleme 150 TL, kaçırılan bir dolandırıcılık 1.300 TL. Hata **sayısını** en aza indiren bir model, bu şirket için doğru model olmayabilir.

Kısa bir tanım bu farkı özetler: klasik öğrenme hata **sayısını**, maliyete duyarlı öğrenme hatanın **maliyetini** en aza indirir. Bu sayfa maliyetin nasıl sayıya döküleceğini, kalibre olasılıklarla en iyi eşiğin nasıl hesaplanacağını ve maliyeti modele vermenin farklı yollarını anlatıyor.

> **Gerçek hayatta:** bir e-ticaret şirketi, iade talebi geldiğinde ürünü depoda kontrol etmeden mi iade edeceğine, yoksa kontrol mü edeceğine karar veren bir model kullanıyor. Kontrol bir iş gücü maliyeti; kontrolsüz iade ise bazen hasarlı ya da farklı ürünün geri alınması demek. Şirket eşiği "sahte iade olasılığı × ürün fiyatı > kontrol maliyeti" kuralıyla her ürün için ayrı hesaplıyor; pahalı ürünler daha düşük bir olasılıkta kontrole gidiyor.

**Kısaca:** hataların maliyeti farklıysa, en az hata yapan model en ucuz model değildir; maliyete duyarlı öğrenme kararları beklenen maliyete göre verir.

## Maliyetin türleri

Aşağıdaki tablo, maliyetin sadece "yanlış tahmin" olmadığını hatırlatır:

| Maliyet türü | Örnek |
|---|---|
| Sabit hata | FP = FN = 1 |
| Koşullu | Fraud, tıbbi tanı |
| Zamana bağlı | Sensör arızası |
| Hesaplama | Saklama, eğitim süresi, CO₂ |
| Veri | Etiketleme, veri satın alma |
| İnsan | Analist, mühendis, alan uzmanı |

Satırları kendi örneklerimle açayım. **Sabit hata** maliyeti, her hatanın aynı sayıldığı klasik durumdur (accuracy bunu ölçer). **Koşullu** maliyet, hatanın türüne ve hatta gözleme göre değişir: kaçırılan bir dolandırıcılığın maliyeti dosyanın tutarına bağlıdır; bu sayfanın ana konusu budur. **Zamana bağlı** maliyette aynı hata ne kadar geç fark edilirse o kadar pahalıdır: bir rüzgâr türbinindeki rulman arızası bir hafta önceden yakalanırsa parça değişir, bir gün önceden yakalanırsa türbin durur. **Hesaplama** maliyeti modelin kendisinin maliyetidir: 40 modelli bir topluluğun her tahmini daha fazla sunucu ve enerji ister. **Veri** maliyeti, etiket ya da özellik edinmenin bedelidir: bir hastaya ek bir test yaptırmak ya da bir kredi bürosundan rapor satın almak. **İnsan** maliyeti, modelin kurulması, izlenmesi ve kararlarının uzmanlarca kontrol edilmesinin bedelidir.

Bu sayfa çoğunlukla **koşullu** maliyetle, yani confusion matrix'in dört hücresinin farklı fiyatlarıyla ilgileniyor.

**Kısaca:** maliyet yanlış tahminlerle sınırlı değildir; zaman, hesaplama, veri ve insan emeği de maliyettir, ama sınıflandırmada en sık karşılaşılan, hata türüne göre değişen koşullu maliyettir.

## Maliyet matrisi ve beklenen maliyet

Confusion matrix'in her hücresine bir fiyat yazınca **maliyet matrisi** elde ederiz:

| | Tahmin: pozitif (işlem yap) | Tahmin: negatif (işlem yapma) |
|---|---|---|
| **Gerçek: pozitif** | $C_{TP}$ | $C_{FN}$ |
| **Gerçek: negatif** | $C_{FP}$ | $C_{TN}$ |

Bir gözlem için modelin verdiği **kalibre** olasılık $p$ ise (gerçekten pozitif olma olasılığı), iki kararın beklenen maliyeti şudur:

$$E[\text{maliyet} \mid \text{işlem yap}] = p\,C_{TP} + (1-p)\,C_{FP}, \qquad E[\text{maliyet} \mid \text{işlem yapma}] = p\,C_{FN} + (1-p)\,C_{TN}$$

**Terimler:**
- $p$: gözlemin pozitif olma olasılığı; [kalibre](#kalibrasyon) olması şarttır, yoksa beklenen maliyet yanlış hesaplanır.
- $C_{TP}, C_{FP}, C_{FN}, C_{TN}$: dört durumun maliyeti; aynı para biriminde. Bir fayda negatif maliyet olarak yazılır.
- Karar kuralı: beklenen maliyeti küçük olan kararı seç.

**Basit durum: doğru kararların maliyeti sıfır.** $C_{TP} = C_{TN} = 0$ ise, "işlem yap" kararı $p\,C_{FN} > (1-p)\,C_{FP}$ olduğunda daha ucuzdur. Bunu $p$ için çözünce temel eşik formülü çıkar:

$$t^{*} = \frac{C_{FP}}{C_{FP} + C_{FN}}$$

**Terimler:**
- $t^{*}$: en iyi eşik; olasılığı bunun üstündeki gözlemlere işlem yapılır.
- Örnek: FN, FP'den 9 kat pahalıysa $t^{*} = 1/(1+9) = 0{,}1$. Bir gözlemin pozitif olma olasılığı sadece %10 bile olsa, işlem yapmak daha ucuzdur.
- Bir dolandırıcılık örneğinde kaçırılan dolandırıcılık 200, manuel inceleme 5 birim: $t^{*} = 5/205 = 0{,}024$.
- İki maliyet eşitse $t^{*} = 0{,}5$; varsayılan eşik ancak bu özel durumda doğrudur.

**Kaynaklar arasında bir tutarsızlık.** Bazı ders kitapları aynı kuralı olasılık oranıyla yazar: $p(y=1 \mid x)/p(y=0 \mid x) > L_{FP}/L_{FN}$ ise pozitif de. Bu eşitsizliği $p$ için çözünce, $L_{FN} = c \cdot L_{FP}$ iken eşik $1/(1+c)$ çıkar: yanlış negatif iki kat pahalıysa ($c = 2$) eşik $1/3$'tür. Kitabın elimdeki baskısında ise aynı örnek için eşik $2/3$ olarak yazılmış. Sezgi de doğru cevabı gösterir: kaçırmak daha pahalıysa daha **düşük** bir olasılıkta işlem yapmalıyız, yani eşik 0,5'in altına inmelidir. Bir formülü bir kaynaktan alırken, onu küçük bir sayısal örnekle kontrol etmenin değeri burada görülür.

**Doğru kararların da maliyeti varsa.** Elkan (2001) dört hücrenin hepsini kullanan genel eşiği verir:

$$t^{*} = \frac{C_{FP} - C_{TN}}{(C_{FP} - C_{TN}) + (C_{FN} - C_{TP})}$$

**Terimler:**
- $C_{FP} - C_{TN}$: bir negatif için "işlem yapmanın" ek maliyeti.
- $C_{FN} - C_{TP}$: bir pozitif için "işlem yapmamanın" ek maliyeti, yani işlem yapmanın kazandırdığı.
- $C_{TP} = C_{TN} = 0$ iken temel eşik formülüne döner.

**El örneği: hasar incelemesi.** İnceleme 150 TL. İncelenen bir dolandırıcılık dosyasında tutarın %70'i geri kazanılıyor; tutar 1.337 TL ise geri kazanılan 936 TL. Maliyetler: $C_{FP} = 150$ (gereksiz inceleme), $C_{TN} = 0$, $C_{FN} = 1.337$ (bütün tutar kaybedilir), $C_{TP} = 150 + (1.337 - 936) = 551$ (inceleme ücreti artı geri kazanılamayan %30). Demek ki bir dolandırıcılığı yakalamak $C_{FN} - C_{TP} = 1.337 - 551 = 786$ TL kazandırır. Basit formül $150/(150 + 1.337) = 0{,}101$ verir; genel formül $150/(150 + 786) = 0{,}160$ verir. Yakalanan dolandırıcılığın da bir maliyeti olduğu için inceleme, basit formülün varsaydığından daha az kazandırır ve eşik yükselir.

**Kontrol edelim:** $p = 0{,}16$ iken beklenen geri kazanım $0{,}16 \times 936 \approx 150$ TL'dir, yani tam inceleme ücreti kadar. Bu olasılığın altında inceleme ortalamada zarar ettirir.

**Dört hücre için aynı başlangıç noktasını kullan.** Sık yapılan bir hata, $C_{FN}$ için bütün kaybı (1.337) yazarken $C_{TP}$'yi kazanç olarak ($150 - 936 = -786$) yazmaktır. O zaman 1.337 TL'lik kayıp bir hücrede sayılır, diğerinde sayılmaz ve eşik yanlışlıkla $150/(150 + 1.337 + 786) = 0{,}066$ çıkar.

**Kısaca:** kalibre olasılıklarla en iyi karar beklenen maliyeti küçük olan karardır; doğru kararların maliyeti sıfırsa eşik $C_{FP}/(C_{FP}+C_{FN})$'dir, değilse dört hücrenin hepsini kullanan genel formül gerekir.

## Simülasyon: maliyete göre eşik

<!-- sim -->

**Grafik nasıl okunur?** Yatay eksen eşiktir (olasılık), dikey eksen 10.000 vakalık bir işin toplam maliyetidir (bin TL). Kırmızı alan yanlış alarmların, sarı alan kaçırılan vakaların maliyetidir; siyah eğri ikisinin toplamıdır. Eşik yükseldikçe yanlış alarmlar azalır ve kırmızı alan küçülür, ama kaçırılan vakalar artar ve sarı alan büyür. Yeşil nokta toplam maliyetin en küçük olduğu eşik, yeşil kesikli çizgi formülün verdiği eşik, gri kesikli çizgi varsayılan 0,5 eşiğidir. Kutucuklar iki eşiği, en iyi eşikteki ve 0,5'teki maliyeti, hiç işlem yapmamanın ve herkese işlem yapmanın maliyetini gösterir.

Varsayılan ayarlarda (yanlış alarm 100 TL, kaçırılan vaka 900 TL, pozitifler %10) en iyi eşik 0,10'dur ve toplam maliyet 331 bin TL; 0,5 eşiğinde maliyet 578 bin TL'ye çıkar. İki maliyeti eşitleyince (100'e 100) en iyi eşik 0,5'e gelir. Maliyet oranını sabit tutup pozitif oranını %30'a ya da ayırma gücünü 3,5'e çıkarınca en iyi eşik 0,10'da kalır; değişen sadece toplam maliyettir. Formül modelin kalitesinden ve taban orandan bağımsızdır; tek şartı olasılıkların kalibre olmasıdır.

## Maliyeti modele vermenin yolları

Notlar iki yaklaşımı ayırır: **doğrudan** (maliyeti kayıp fonksiyonuna koymak) ve **meta-learning** (ön işlemede under ya da over sampling, son işlemede eşik ayarı). Her birinin artısı ve eksisi var.

**1. Eşiği ayarlamak (son işlem).** Model olağan biçimde eğitilir, olasılıklar kalibre edilir ve eşik $t^{*}$'a çekilir. En basit ve en esnek yoldur: maliyetler değişince model yeniden eğitilmez, sadece eşik değişir. Şartı kalibre olasılıklardır.

**2. Sınıf ya da örnek ağırlıkları (doğrudan).** Eğitimde pozitiflerin kaybı $C_{FN}/C_{FP}$ ile çarpılır (scikit-learn'de `class_weight`, boosting kütüphanelerinde `scale_pos_weight` ya da `sample_weight`). Elkan (2001), negatiflere $C_{FP}$, pozitiflere $C_{FN}$ ağırlık verip 0,5 eşiğini kullanmanın, ağırlıksız eğitip $t^{*}$ eşiğini kullanmakla teoride aynı kararı verdiğini gösterir. Ama pratikte ağaç modellerinde bölmeler de değişir ve olasılıklar artık kalibre değildir; olasılık başka bir yerde kullanılacaksa sorun çıkarır.

**3. Yeniden örnekleme (ön işlem).** Pozitifleri çoğaltmak ya da negatifleri azaltmak ağırlıklandırmanın yaklaşık hâlidir. Az veride negatifleri atmak bilgi kaybıdır; pozitifleri kopyalamak aşırı uyumu artırabilir ([dengesiz veri](#dengesiz-veri)).

**4. Gözleme özgü maliyet.** Maliyet her gözlemde farklıysa (dosya tutarı gibi), tek bir eşik yetmez. Kural her gözlem için ayrı yazılır: $p_i \times \text{fayda}_i > \text{işlem maliyeti}$. Bu, maliyete duyarlı öğrenmenin en güçlü ve en çok gözden kaçan biçimidir.

**5. Reddetme seçeneği.** Bazen üçüncü bir karar vardır: "emin değilim, bir insana sor". Bunu sayılarla kuralım: yanlış bir otomatik karar 10 TL, bir insanın dosyaya bakması 3 TL. Pozitif dersek beklenen maliyet $10(1-p)$, negatif dersek $10p$, insana sorarsak 3 TL. Sonuç iki eşiktir: $p < 0{,}3$ ise otomatik "negatif", $p > 0{,}7$ ise otomatik "pozitif", aradaki belirsiz bölgede insana sor. İnsan incelemesi ucuzladıkça belirsiz bölge genişler.

**Kısaca:** maliyet modele eşik ayarıyla, ağırlıklarla, yeniden örneklemeyle, gözleme özgü kurallarla ya da bir reddetme seçeneğiyle verilebilir; en esnek olanı kalibre olasılıklarla eşik ayarıdır, en güçlüsü maliyet gözleme göre değişiyorsa gözleme özgü kuraldır.

## Deney: hasar dosyaları

Python bölümündeki kod 30.000 sentetik sigorta hasar dosyası üretiyor; dosyaların yaklaşık %5'i dolandırıcılık ve her dosyanın kendi tutarı var (medyan 1.337 TL). Bir boosting modeli eğitildi ve test kümesindeki 15.000 dosyada yedi karar kuralının toplam maliyeti hesaplandı. Maliyet modeli: her inceleme 150 TL'dir, incelenen dolandırıcılıkta tutarın %30'u yine kaybedilir (%70'i geri kazanılır), incelenmeyen dolandırıcılıkta tutarın tamamı kaybedilir. İki eşik, eğitim verisindeki dolandırıcılık dosyalarının ortalama tutarıyla (2.218 TL) hesaplandı; birkaç çok büyük dosya ortalamayı yukarı çektiği için bu sayı medyandan yüksektir.

| Kural | İncelenen | Yakalanan dolandırıcılık | Toplam maliyet (TL) |
|---|---|---|---|
| Hiçbir dosyayı inceleme | 0 | 0 | 1.786.731 |
| Her dosyayı incele | 15.000 | 762 | 2.786.019 |
| Eşik 0,5 | 52 | 17 | 1.759.493 |
| Eşik 0,063 (temel eşik formülü) | 3.235 | 484 | 1.432.821 |
| Eşik 0,097 (dört hücreli formül) | 1.979 | 367 | 1.421.470 |
| Sınıf ağırlığı 1:9, eşik 0,5 | 1.671 | 346 | 1.431.001 |
| Dosyaya özgü kural: p × 0,7 × tutar > 150 | 1.687 | 307 | 1.280.061 |

Tablo nasıl okunur: her satır bir karar kuralıdır; son sütun düşükse iyidir. Varsayılan 0,5 eşiği neredeyse hiçbir şey yapmamakla aynı sonucu veriyor (52 inceleme, 1,79 milyon yerine 1,76 milyon TL). En pahalı kural "her dosyayı incele": 15.000 inceleme 2,25 milyon TL tutuyor, geri kazandırdığı ise 1,25 milyon TL. Temel eşik formülü maliyeti 1,43 milyon TL'ye indiriyor. Geri kazanılamayan kısmı da hesaba katan dört hücreli formül, 1.256 daha az incelemeyle biraz daha düşük bir maliyete (1,42 milyon TL) ulaşıyor. Sınıf ağırlığı (1:9) benzer bir sonuç veriyor (1,43 milyon TL), ama bu yolla elde edilen olasılıklar artık kalibre değil. En ucuz kural dosyaya özgü olanı: daha az dolandırıcılık yakalıyor (307), ama **büyük tutarlı** dosyalara odaklandığı için maliyet 1,28 milyon TL'ye iniyor. Bu, hiçbir şey yapmamaktan 507 bin TL daha az. Hiçbir kural maliyeti sıfıra indiremez, çünkü yakalanan dolandırıcılıkta bile tutarın %30'u kaybediliyor. Doğru soru "kaç dolandırıcılık yakaladık?" değil, "kaç lira kurtardık?" sorusudur.

## Python ile

```python
import numpy as np, pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import HistGradientBoostingClassifier

# Sigorta hasarları: 30.000 dosya, yaklaşık %5'i dolandırıcılık; her dosyanın kendi tutarı var
r = np.random.default_rng(8)
n = 30000
amount = np.round(r.lognormal(7.2, 0.8, n))                            # dosya tutarı, TL (medyan yaklaşık 1.340)
X = r.normal(size=(n, 8))
logit = -3.9 + X[:, 0] + 0.8 * X[:, 1] - 0.6 * X[:, 2] + 0.5 * X[:, 3] * X[:, 4] + 0.35 * np.log(amount / 1300)
y = r.binomial(1, 1 / (1 + np.exp(-logit)))
F = np.c_[X, np.log(amount)]
F_tr, F_te, y_tr, y_te, a_tr, a_te = train_test_split(F, y, amount, test_size=0.5, stratify=y, random_state=0)
print("fraud share:", round(y_te.mean(), 4), "| test claims:", len(y_te), "| median amount:", int(np.median(a_te)))

C_INV, RECOVER = 150, 0.7                                               # inceleme maliyeti, geri kazanılan oran
def cost(flag, y, a):
    """İnceleme 150 TL; incelenen dolandırıcılıkta tutarın %30'u yine kaybolur; kaçırılan dolandırıcılıkta hepsi kaybolur."""
    return (flag * C_INV).sum() + (y * a).sum() - (flag * y * RECOVER * a).sum()

p = HistGradientBoostingClassifier(random_state=0).fit(F_tr, y_tr).predict_proba(F_te)[:, 1]
pw = HistGradientBoostingClassifier(random_state=0, class_weight={0: 1, 1: 9}).fit(F_tr, y_tr).predict_proba(F_te)[:, 1]
avg = a_tr[y_tr == 1].mean()                                            # eğitimdeki dolandırıcılık dosyalarının ortalama tutarı: 2.218 TL
t_simple = C_INV / (C_INV + avg)                                        # C_FP / (C_FP + C_FN), FN = ortalama dolandırıcılık tutarı
t_elkan = C_INV / (C_INV + avg - (C_INV + (1 - RECOVER) * avg))            # dört hücreli maliyet matrisi (Elkan)
rules = {
    "investigate nothing": np.zeros_like(y_te),
    "investigate everything": np.ones_like(y_te),
    "threshold 0.5": (p >= 0.5).astype(int),
    f"threshold {t_simple:.3f} (C_FP/(C_FP+C_FN))": (p >= t_simple).astype(int),
    f"threshold {t_elkan:.3f} (full cost matrix)": (p >= t_elkan).astype(int),
    "class_weight 1:9, threshold 0.5": (pw >= 0.5).astype(int),
    "per-claim rule: p*0.7*amount > 150": (p * RECOVER * a_te > C_INV).astype(int),
}
rows = []
for name, f in rules.items():
    rows.append(dict(rule=name, investigated=int(f.sum()), frauds_caught=int((f * y_te).sum()),
                     total_cost_TL=int(cost(f, y_te, a_te))))
print(pd.DataFrame(rows).to_string(index=False))
```

Çıktı:

```
fraud share: 0.0508 | test claims: 15000 | median amount: 1337
                              rule  investigated  frauds_caught  total_cost_TL
               investigate nothing             0              0        1786731
            investigate everything         15000            762        2786019
                     threshold 0.5            52             17        1759493
threshold 0.063 (C_FP/(C_FP+C_FN))          3235            484        1432821
threshold 0.097 (full cost matrix)          1979            367        1421470
   class_weight 1:9, threshold 0.5          1671            346        1431001
per-claim rule: p*0.7*amount > 150          1687            307        1280061
```

Kodun önemli noktaları: `cost` fonksiyonu iş kuralını açıkça yazıyor; maliyete duyarlı öğrenmenin ilk adımı bu fonksiyonu iş birimiyle birlikte yazmaktır. Dosyaya özgü kural, olasılığı her dosyanın kendi tutarıyla çarpıyor. Eşikler eğitim verisindeki ortalama dolandırıcılık tutarından hesaplandı, test verisine bakılmadı. Gerçek bir projede eşik ya da kural ayrı bir doğrulama kümesinde seçilmeli ve olasılıkların kalibrasyonu kontrol edilmelidir.

## Sık görülen sorunlar ve nasıl çözülür?

**Maliyetleri bilmemek.** Çoğu zaman bir yanlış alarmın ya da kaçırılan bir vakanın gerçek maliyeti bilinmez. *Çözüm:* iş birimiyle birlikte kaba bir tahmin yapmak (aralık olarak bile olsa), sonra eşiğin bu aralıkta ne kadar değiştiğine bakmak (duyarlılık analizi); maliyet oranı 5 ile 15 arasındaysa eşik 0,06 ile 0,17 arasında kalır.

**Kalibre olmayan olasılıklarla formül kullanmak.** $t^{*}$ formülü olasılıklar gerçek oranları yansıtıyorsa geçerlidir. *Çözüm:* önce [kalibrasyon](#kalibrasyon); ya da eşiği doğrudan doğrulama verisinde toplam maliyeti en küçük yapan değer olarak seçmek.

**Ağırlıklandırdıktan sonra eşiği de düşürmek.** Sınıf ağırlığı zaten eşiği kaydırır; üstüne bir de düşük eşik koymak maliyeti iki kez saymaktır. *Çözüm:* ya ağırlık ya eşik; ikisi birlikte kullanılacaksa eşik doğrulama verisinde maliyetle yeniden seçilmeli.

**Gözleme göre değişen maliyeti tek bir eşikle yönetmek.** Deneyde dosyaya özgü kural, tablodaki en iyi tek eşikten %10 daha ucuzdu. *Çözüm:* beklenen faydayı gözlem düzeyinde hesaplamak.

**Kapasite kısıtını unutmak.** Formül 1.979 dosyanın incelenmesini isteyebilir, ama ekip ayda 1.000 dosyaya bakabiliyorsa bu bir hayaldir. *Çözüm:* beklenen faydaya göre sıralayıp kapasite kadarını seçmek (top-k); kapasiteyi artırmanın marjinal değerini de bu sıralamadan okumak.

**Davranış değişikliğini hesaba katmamak.** Dolandırıcılar inceleme kuralını öğrenip davranışlarını değiştirebilir; ya da çok sık inceleme dürüst müşterileri kaçırabilir. *Çözüm:* maliyetleri ve eşiği düzenli gözden geçirmek, müşteri deneyimi maliyetini de matrise eklemek.

**Kısaca:** maliyete duyarlı öğrenmenin sık sorunları maliyetlerin bilinmemesi, kalibre olmayan olasılıklar, maliyeti iki kez saymak, gözleme özgü maliyeti tek eşikle yönetmek, kapasite kısıtı ve davranış değişikliğidir.

## Kendini sına

<details><summary>1. Bir yanlış alarm 20 TL, kaçırılan bir vaka 380 TL. En iyi eşik nedir?</summary>

$t^{*} = 20/(20 + 380) = 0{,}05$. Olasılığı %5'in üstündeki her vakaya işlem yapılmalıdır.
</details>

<details><summary>2. İki hatanın maliyeti eşitse en iyi eşik nedir? Bu bize varsayılan 0,5 eşiği hakkında ne söyler?</summary>

$t^{*} = 0{,}5$. Varsayılan eşik ancak hatalar eşit maliyetliyse ve olasılıklar kalibreyse en iyisidir.
</details>

<details><summary>3. Bir kampanya teklifi müşteri başına 10 TL; teklifi kabul eden müşteri 60 TL kâr bırakıyor (teklif maliyeti düşülmeden önce). Kabul olasılığı ne olduğunda teklif göndermek kârlıdır?</summary>

Beklenen kâr $60p - 10 > 0$, yani $p > 1/6 \approx 0{,}167$. Aynı sonuç dört hücreli formülden de çıkar. Kabul etmeyecek birine teklif göndermek $C_{FP} = 10$, kimseye göndermemek $C_{TN} = C_{FN} = 0$, kabul edecek birine göndermek ise $C_{TP} = 10 - 60 = -50$ (kâr, negatif maliyet olarak yazılır): $t^{*} = 10/(10 + 50) = 0{,}167$.
</details>

<details><summary>4. Yanlış otomatik karar 20 TL, insana sormak 4 TL. Reddetme seçeneğinin eşikleri nedir?</summary>

Negatif demenin beklenen maliyeti $20p$, pozitif demenin $20(1-p)$, insana sormanın 4. $20p < 4$ ise $p < 0{,}2$: otomatik negatif. $20(1-p) < 4$ ise $p > 0{,}8$: otomatik pozitif. 0,2 ile 0,8 arasında insana sor.
</details>

<details><summary>5. Bir model sınıf ağırlığıyla eğitildi (pozitiflere 9 kat ağırlık). Olasılıklarını bir kâr hesabında kullanmak doğru mu?</summary>

Hayır. Ağırlıklandırma pozitif sınıfın olasılıklarını yukarı kaydırır; olasılıklar artık kalibre değildir. Ya ağırlıksız eğitip eşiği ayarlamak ya da ağırlıklı modelin olasılıklarını ayrı bir veride kalibre etmek gerekir.
</details>

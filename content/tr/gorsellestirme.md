## Bu konu neden var?

İyi bir grafik bir soruyu iki saniyede cevaplar. Kötü bir grafiği okumak iki dakika sürer, ya da daha kötüsü, soruyu iki saniyede **yanlış** cevaplar. Data scientist'ler bütün gün grafik çizer: veriyi keşfetmek, modelleri debug etmek ve insanları ikna etmek için. Bu sayfa soruya uygun grafiği seçmek ve onu dürüstçe çizmek hakkında.

> **Gerçek hayatta:** Bir ekip "müşteri memnuniyeti %71'den %74'e çıktı" bilgisini, y ekseni 70'ten başlayan bir bar chart ile sunuyor. İkinci çubuk birincinin dört katı boyunda. Yönetim kurulu bu "büyük başarı" için büyük bir bütçe onaylıyor. Sayılarla kimse yalan söylemedi; grafik söyledi.

## Önce soru gelir

Grafik seçmeden önce soruyu tek bir cümleyle yaz. Neredeyse her grafik beş tür sorudan birine cevap verir:

<!-- fig:chartpick -->

| Soru | Tipik grafikler | Kaçın |
|---|---|---|
| **Karşılaştırma:** hangi kategori daha büyük? | Sıralı bar chart, dot plot | Çok dilimli pie chart, 3D bar'lar |
| **Dağılım:** değerler nasıl yayılmış? | Histogram, KDE, boxplot, violin, ECDF | Sadece mean'in bar chart'ı ("dynamite plot") |
| **İlişki:** iki değişken birlikte hareket ediyor mu? | Scatter plot (+ trend çizgisi), heatmap, büyük n için hexbin | Dual axis'li iki line chart |
| **Bileşim:** bütün hangi parçalardan oluşuyor? | %100 stacked bar, stacked area (zaman içinde), treemap | 3'ten fazla dilimli pie chart |
| **Trend:** zamanla nasıl değişiyor? | Line chart, area chart, small multiples | 200 çubuklu bar chart, eşit olmayan zaman adımları |

Tablodaki az bilinen adlar:
- **Treemap:** bütün, alanları paylarla orantılı kutulara bölünür.
- **Hexbin:** noktalar tek tek çizilmez, küçük altıgenlerde sayılır; koyu altıgen daha çok nokta demektir.
- **Dual axis:** solda ve sağda iki ayrı y ekseni olan grafik.
- **Dynamite plot:** yalnızca ortalamayı gösteren çubuk ve üstünde bir hata çizgisi.
- **Small multiples:** aynı eksenlerle yan yana dizilmiş küçük grafikler.

> **Gerçek hayatta:** Bir pazarlama analistine "yeni kampanya insanların ödeme şeklini değiştirdi mi?" diye soruluyor. Bu, zaman içinde bir bileşim sorusu: her hafta için bir %100 stacked bar (kart, havale, cüzdan, nakit) kaymayı gösterir. Analistin ilk çizdiği toplam satışların line chart'ı başka bir soruya cevap veriyor.

## Göz neyi iyi okur?

Bir grafik sayıları görsel **kanallara** kodlar. İnsanlar bazı kanalları diğerlerinden çok daha doğru çözer. En doğrudan en az doğruya:

1. **Ortak bir ölçek üzerinde konum** (scatter, dot plot, aynı başlangıç çizgisindeki bar'ların uçları)
2. **Uzunluk** (bar'lar)
3. **Açı ve eğim** (pie dilimleri, çizgi eğimleri)
4. **Alan** (baloncuklar, treemap'ler)
5. **Renk yoğunluğu / doygunluğu** (heatmap'ler)

Yani: en önemli karşılaştırmayı **konuma** koy. Rengi gruplama ya da ikinci, daha az hassas bir boyut için kullan. Bu yüzden karşılaştırmada bar ve dot chart'lar pie ve bubble chart'ları yener.

Birkaç ilke daha:
- **Başlık = çıkarılacak sonuç.** "Bölgelere göre satış" değil, "Güney diğer bölgelerden %30 az sattı".
- **Doğrudan etiketle.** Gözün gidip geldiği bir legend yerine serinin adını çizginin ucuna yaz.
- **Kalabalığı temizle.** Kalın grid çizgileri, çerçeveler, 3D efektler, gölgeler ve arka plan resimleri mürekkep ekler ama bilgi eklemez.
- **Karşılaştırdığın şeyler için aynı ölçek.** Farklı y eksenli iki panel yanlış karşılaştırmaya davet eder; ortak eksen kullan (`sharey=True`).
- **Small multiples:** tek bir karmakarışık grafikte 8 çizgi yerine, aynı eksenlerle yan yana 8 küçük grafik.

## Yanıltıcı grafikler: hileleri kendin dene

<!-- sim:honestchart -->

En yaygın grafik hileleri, bunları nasıl fark edeceğin ve yerine ne yapacağın:

| Hile | Nasıl fark edilir | Dürüst alternatif |
|---|---|---|
| **Bar chart'ta kesik y ekseni** | Eksen 0'dan başlamıyor; çubuk boyları değerlerle orantılı değil | Bar'ları 0'dan başlat. Küçük farkları göstermek için dot plot kullan ya da farkın kendisini çiz |
| **Grafiği germek ya da ezmek** | Aynı büyüme roket ya da düz bir çizgi gibi görünüyor | Veriye uyan bir aralık ve önemli eğimlerin 45° civarında olduğu bir en-boy oranı seç |
| **İki y ekseni (dual axis)** | Bağımsız ölçekli iki seri; "kesişmeler" anlamsız | Ortak x eksenli iki panel, ya da iki seriyi de indekse çevir (ilk değer = 100) |
| **3D pie ve bar'lar** | Öndeki dilimler daha büyük görünüyor; çubuklar birbirini saklıyor | Düz 2D bar chart |
| **Seçilmiş zaman aralığı (cherry-picking)** | Grafik bir düşüşün hemen sonrasında başlıyor ya da hemen öncesinde bitiyor | Bütün geçmişi göster, ya da aralığın neden seçildiğini söyle |
| **Genişlik ve yükseklikle büyüyen alan** | 2 kat büyük bir ikon 2 kat geniş ve 2 kat uzun çizilmiş = 4 kat alan | Alanı (ya da sadece uzunluğu) değerle orantılı büyüt |
| **Düşen bir miktar için kümülatif grafik** | "Toplam kullanıcı" hep artar, aylık kayıtlar düşse bile | Aylık (kümülatif olmayan) değerleri de göster |
| **Eşit olmayan zaman adımları** | 2010, 2015, 2020, 2021, 2022 çubukları eşit aralıklarla | Gerçek bir zaman ekseni kullan ya da boşlukları işaretle |

**Lie factor** bir grafiğin ne kadar abarttığını ölçer: (grafikte görünen yüzde değişim) ÷ (verideki yüzde değişim). Lie factor 1 dürüsttür; 1,05'in üstü ya da 0,95'in altı bir çarpıtmadır.

> **Gerçek hayatta:** Bir haber kanalı işsizliğin %5,0'tan %5,3'e "keskin şekilde yükseldiğini" 4,9 ile 5,4 arası bir y ekseniyle gösteriyor: çizgi ekranın dibinden tepesine fırlıyor. 0-10 arası bir eksenle aynı değişim küçük bir tümsek. İki grafik de "doğru"; sadece biri dürüst bir izlenim veriyor. (Line chart'ta 0'dan başlamak zorunlu değil, ama aralık bilinçli seçilmeli ve açıkça gösterilmeli.)

## Renk, etiketler ve erişilebilirlik

Üç tür veri için üç tür palet:

- **Sequential** (açıktan koyuya, tek renk tonu): doğal bir orta noktası olmayan sıralı değerler. Sayımlar, fiyatlar, yoğunluklar. Ör. `viridis`, `Blues`.
- **Diverging** (A rengi ← nötr → B rengi): anlamlı bir orta noktası olan değerler, ör. 0, bir hedef ya da ortalama. Correlation'lar (−1'den +1'e), kâr/zarar, geçen yıla göre değişim. Ör. `RdBu`, `coolwarm`, orta noktada ortalanmış.
- **Qualitative / categorical** (birbirinden farklı renkler): sırasız kategoriler. En fazla ~7 renk; daha fazlasında "Diğer"de grupla ya da facet'lere böl.

<!-- fig:colorblind -->

Erişilebilirlik kuralları:
- **Erkeklerin yaklaşık %8'i** ve kadınların %0,5'i bir tür renk görme bozukluğuna sahip, en sık kırmızı-yeşil. Tek ayrım olarak kırmızıya karşı yeşil kullanma. Renk körü dostu paletler kullan (`viridis`, `cividis`, Okabe-Ito paleti, seaborn'un `colorblind` paleti).
- **Sadece renge güvenme:** etiket, çizgi stili (düz/kesikli) ya da işaret şekli ekle.
- **Gökkuşağı colormap'lerinden kaçın** (`jet`): sahte sınırlar yaratan parlak bantları var ve gri baskıda okunmuyor.
- **Kontrast ve boyut:** sunum yansıtıldığında eksen etiketleri okunur olmalı; en az 10-12 pt.
- Raporlar ve web sayfaları için **alt text / açıklama**: grafiğin ne gösterdiğini söyleyen bir cümle.

> **Gerçek hayatta:** Bir bankanın risk dashboard'u müşterileri yeşil (düşük risk), sarı ve kırmızı (yüksek risk) ile boyuyor. Analistlerden biri renk körü ve yeşili kırmızıdan ayıramıyor; aylardır grafiğe değil risk sütununa bakıyormuş. "Düşük / Orta / Yüksek" etiketli maviden turuncuya bir ölçeğe geçmek sorunu herkes için çözdü.

## matplotlib, seaborn ve plotly

| Kütüphane | Gücü | Ne zaman |
|---|---|---|
| **matplotlib** | Her öğe üzerinde tam kontrol; diğerlerinin temeli | Yayın kalitesinde statik grafikler, özel yerleşimler |
| **seaborn** | DataFrame'den tek satırda istatistiksel grafikler (`hue`, `col`, `row`) | EDA, dağılımlar, ilişkiler, grup karşılaştırmaları |
| **plotly** | İnteraktif (hover, zoom, filtre); notebook'larda ve web uygulamalarında çalışır | Dashboard'lar, büyük ya da çok boyutlu veriyi keşfetmek |

matplotlib'in zihinsel modeli: bir **Figure** (bütün tuval) bir ya da daha çok **Axes** (tek tek grafikler) tutar. Birden fazla grafiğin olduğunda her zaman axes nesnesiyle çalış (`fig, ax = plt.subplots()`, sonra `ax.plot(...)`), global `plt.` durumuyla değil.

## ML için çizeceğin grafikler

| Grafik | Ne gösterir |
|---|---|
| Learning curve (epoch'a ya da veri boyutuna göre train ve validation loss) | Overfitting, underfitting, daha çok verinin işe yarayıp yaramayacağı |
| Heatmap olarak confusion matrix | Modelin hangi sınıfları karıştırdığı |
| ROC ve precision-recall eğrileri | Threshold'lar boyunca denge |
| Residual plot (tahmine karşı residual) | Modelin kaçırdığı desenler; heteroscedasticity |
| Tahmin vs gerçek (scatter + köşegen) | Aralığın bazı kısımlarında bias (ör. pahalı evleri düşük tahmin etmek) |
| Feature importance (sıralı yatay bar) | Modelin hangi feature'lara yaslandığı |
| Calibration curve | "%70 olasılık"ın gerçekten %70 anlamına gelip gelmediği |

Bunların her birinin ileride kendi konusu var; bu sayfadaki ilkeler hepsi için geçerli.

## Sorunlar ve çözümleri

**1. Grafik sorulan sorudan farklı bir soruya cevap veriyor.**
- *Nasıl anlarsın:* soruyu bir cümle olarak yaz; "biri bunu grafikten 5 saniyede cevaplayabilir mi?" diye sor.
- *Çözüm:* grafik ailesini sorudan seç (karşılaştırma, dağılım, ilişki, bileşim, trend).
- *Örnek:* Soru: "hangi bölgeler hedefin altında?" Satış paylarının pie chart'ı hedefi göstermez. Dikey bir hedef çizgili yatay bir satış bar chart'ı gösterir.

**2. Abartılmış ya da saklanmış farklar (eksen hileleri).**
- *Nasıl anlarsın:* lie factor'ü hesapla: (grafikteki yüzde fark) ÷ (verideki yüzde fark). y ekseninin nerede başladığına bak.
- *Çözüm:* bar'lar 0'dan başlar; çizgiler için aralığı bilinçli seç ve etiketle.
- *Örnek:* başlangıcı 45 olan %52'ye %48 bar'ları: çubukların oranı (52−45)/(48−45) = 2,33, yani fark %133 görünüyor. Gerçek oran 52/48 = 1,083, yani fark %8,3. Lie factor 133 / 8,3 ≈ 16. Başlangıç 0 olunca: lie factor 1.

**3. Spagetti grafik: çok fazla çizgi ya da kategori.**
- *Nasıl anlarsın:* ~5'ten fazla çizgi ya da ~7'den fazla renk; ayırt etmek için legend'a ihtiyacın var.
- *Çözüm:* 1-2 seriyi vurgula, gerisini griye çek; small multiples; küçükleri "Diğer"de grupla.

**4. Scatter plot'ta overplotting.**
- *Nasıl anlarsın:* noktalardan oluşan düz bir leke; yoğunluğun nerede olduğu görünmüyor.
- *Çözüm:* saydamlık (`alpha`), daha küçük noktalar, hexbin ya da 2D density, ya da rastgele bir örneklem.

**5. Kafa karıştıran renkler.**
- *Nasıl anlarsın:* grafiğe gri tonlamada ya da bir renk körlüğü simülatöründe bak; gökkuşağı ya da kırmızı/yeşil palet kullanılmış mı kontrol et.
- *Çözüm:* veriye uygun palet türü (sequential, diverging, categorical); renk körü dostu palet; yedekli kodlama (etiketler, şekiller).

## Python

```python
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
import plotly.express as px

df = pd.DataFrame({"region": ["North", "South", "East", "West"],
                   "sales": [340, 220, 280, 310]}).sort_values("sales")

# matplotlib: figure + axes, sıralı yatay bar, sonucu söyleyen başlık, doğrudan etiketler
fig, ax = plt.subplots(figsize=(6, 3))
colors = ["#E69F00" if r == "South" else "#999999" for r in df.region]
ax.barh(df.region, df.sales, color=colors)
for y, v in enumerate(df.sales):
    ax.text(v + 5, y, f"{v}", va="center")
ax.set_title("Bu çeyrekte en az Güney sattı", loc="left")
ax.spines[["top", "right"]].set_visible(False)
ax.set_xlabel("Satış (bin TL)")
plt.tight_layout()

# seaborn: DataFrame'den istatistiksel grafikler, col= ile small multiples
tips = sns.load_dataset("tips")
sns.set_theme(style="whitegrid", palette="colorblind")
sns.histplot(data=tips, x="total_bill", hue="time", element="step", stat="density", common_norm=False)
sns.relplot(data=tips, x="total_bill", y="tip", col="day", col_wrap=2, alpha=0.6)
sns.heatmap(tips.select_dtypes("number").corr(), annot=True, cmap="RdBu_r", vmin=-1, vmax=1, center=0)

# Birimleri farklı iki seri: dual axis yerine indekse çevir
s = pd.DataFrame({"temp": [6, 8, 12, 16, 21, 26], "cases": [210, 190, 150, 110, 70, 40]})
(s / s.iloc[0] * 100).plot(title="İndeks (ilk ay = 100)")

# plotly: interaktif
fig = px.scatter(tips, x="total_bill", y="tip", color="time", hover_data=["day", "size"])
# fig.show()
```

## Sık yapılan hatalar

- **Önce çizip sonra düşünmek.** Sorudan başla.
- **0'dan başlamayan bar chart'lar.**
- **Birbirine benzeyen çok dilimli pie chart'larla karşılaştırma yapmak.**
- **Varsayılan gökkuşağı colormap'leri** ve tek ayrım olarak kırmızı/yeşil.
- **Eksenlerde birim ve kaynağın olmaması** ("satış" ne cinsinden? neye göre?).
- **Doğrudan etiket ya da small multiples yerine 12 girişli bir legend.**
- **Çarpık ya da küçük veride hata çubuklu mean bar'ı** ("dynamite plot"): dağılımı saklar. Noktaları ya da bir boxplot göster.

## Kendini test et

<details><summary><b>1. 24 ay boyunca mobil, masaüstü ve tablet trafiğinin payının nasıl değiştiğini göstermek istiyorsun. Hangi grafik? Hangisinden kaçınırsın?</b></summary>

Bu bir **zaman içinde bileşim** sorusu. İyi: %100 stacked area chart, ya da üç payın line chart'ı (her çizgi % olarak pay). Small multiples da işe yarar. Kaçın: 24 pie chart (24 pasta arasında açıları karşılaştırmak imkânsız), ve soru paylarla ilgiliyse ham sayıların stacked area'sı (toplam trafiğin büyümesi kaymayı saklar).
</details>

<details><summary><b>2. Bir bar chart, y ekseni 3,0'dan 3,5'e giden, %3,1 (eski sayfa) ve %3,4 (yeni sayfa) conversion oranlarını gösteriyor. Lie factor nedir, nasıl yeniden çizersin?</b></summary>

Çubukların oranı: (3,4 − 3,0) / (3,1 − 3,0) = 4, yani ikinci çubuk %300 daha uzun. Verideki oran: 3,4 / 3,1 = 1,097, yani gerçek artış %9,7. Lie factor ≈ 300 / 9,7 ≈ 31: grafik farkı yaklaşık 31 kat abartıyor.

Yeniden çiz: 0'dan başlayan bar'lar (fark küçük görünecek, ki bu dürüst), ya da iki oran için confidence interval'lı bir dot plot, ya da confidence interval'ıyla **farkın** grafiği (+0,3 yüzde puan, %9,7 göreli). Interval, farkın gürültüden fazlası olup olmadığını da cevaplar.
</details>

<details><summary><b>3. Bir correlation matrix heatmap'i −1'den 1'e `jet` (gökkuşağı) colormap kullanıyor. Yanlış olan ne, ne kullanırsın?</b></summary>

Correlation'ın anlamlı bir orta noktası (0) ve bir işareti var: 0'da ortalanmış bir **diverging** palet gerekir (ör. `vmin=-1, vmax=1, center=0` ile `RdBu_r`). `jet`'in nötr bir orta noktası yok, parlak sarı/camgöbeği bantları sahte sınırlar yaratır (0,3 ile 0,4 farklı dünyalar gibi görünebilir), renk körü okuyucular için zordur ve gri tonlamada okunmaz. Hücrelere sayıları yazmak (`annot=True`) da yardımcı olur.
</details>

## Bu konu neden var?

Zaman serisinde gözlemler birbirinden bağımsız değildir: bugünkü satış dünkü satışa, bu saatteki sensör ölçümü bir önceki saatinkine benzer. Önceki sayfalardaki yöntemlerin çoğu gözlemlerin bağımsız olduğunu ve sıralarının önemsiz olduğunu varsayar. **Zaman serisinde anomali tespiti**, bir değerin aykırı olup olmadığını o değerin zamanı, geçmiş değerler ve mevsimsel düzen hesaba katılarak belirleme işidir. Aynı değer bir zamanda sıradan, başka bir zamanda çok aykırı olabilir: gece 3'te saatte 600 ziyaret bir site için olağandır, öğlen 12'de ise sitenin çöktüğünü gösterebilir.

Zaman serisinde üç tür anomali ayrılır. **Nokta aykırısı**, tek bir zamanda ortaya çıkıp hemen kaybolan ani sıçramadır. **Bağlamsal aykırı**, değeri tek başına olağan olan ama zamanına göre beklenmeyen gözlemdir. **Toplu aykırı ya da değişim noktası** ise tek tek gözlemlerin değil bir dizi gözlemin birlikte olağandışı olmasıdır; en sık görülen biçimi serinin düzeyinin kalıcı olarak kaymasıdır. Fox (1972) nokta aykırılarını da ikiye ayırır: **eklemeli aykırı (additive outlier)** yalnızca o gözlemi bozar, **yenilik aykırısı (innovational outlier)** ise sürecin gürültüsüne eklenir ve etkisi sonraki değerlere de yayılır.

**Kısaca:** zaman serisinde aykırılık zamana göre tanımlanır; ani sıçramalar, zamanına uymayan değerler ve kalıcı kaymalar farklı yöntemler ister.

## Neden ham z-skoru yetmez?

En basit yaklaşım serinin ortalamasını ve standart sapmasını hesaplayıp her değerin z-skoruna bakmaktır. Otokorelasyon bu yaklaşımı iki yönden bozar. Birincisi, otokorelasyonlu bir seri kendi başına uzun dalgalar yapar ve **varyansı büyür**. $y_t = \phi\,y_{t-1} + \varepsilon_t$ biçimindeki bir AR(1) süreçte ([ARIMA](#arima)):

$$\operatorname{Var}(y_t) = \frac{\sigma^2}{1 - \phi^2}$$

**Terimler:**
- $\phi$: otokorelasyon katsayısı; bugünkü değerin dünkü değere ne kadar bağlı olduğu ($|\phi| < 1$).
- $\varepsilon_t$: her adımdaki yeni gürültü (yenilik); varyansı $\sigma^2$.

$\phi = 0{,}8$ iken serinin standart sapması gürültününkinin $1/\sqrt{0{,}36} = 1{,}67$ katıdır. Sınırlar genişler, gerçek sıçramalar bu geniş sınırların içinde kaybolur. İkincisi, serinin kendi doğal dalgaları ortalamadan uzak bölgelere gidebilir ve ham z-skoru bu dalgaları aykırı sanar. Aşağıdaki deneyde ham z-skoru 3'ü beş kez aşar ama bunların hiçbiri eklenen iki sıçrama değildir; sıçramaların z-skorları yalnızca 1,82 ve 2,76'dır.

**Kısaca:** otokorelasyon serinin varyansını şişirir ve doğal dalgalar yaratır; ham z-skoru hem gerçek sıçramaları kaçırır hem de dalgaları aykırı sanar.

## Tahmin artığına dayalı tespit

Çözüm, her değeri geçmişe göre beklenen değerle karşılaştırmaktır. Bir zaman serisi modeli her adımda bir sonraki değeri tahmin eder ve **tahmin artığı** $e_t = y_t - \hat y_{t \mid t-1}$, değerin geçmişten açıklanamayan kısmıdır. Model doğruysa artıklar bağımsız ve varyansı $\sigma^2$ olan bir gürültüdür; bağımsız veri için geliştirilmiş bütün yöntemler artıklara uygulanabilir. Model ARIMA, [Prophet](#prophet), bir durum uzayı modeli ([Kalman filtresi](#kalman)) ya da bir sinir ağı olabilir; mantık aynıdır.

### Çözümlü örnek

$\phi = 0{,}8$ ve $\sigma = 1$ olan bir AR(1) süreçte bir önceki değer $-2$ olsun. Tahmin $0{,}8 \times (-2) = -1{,}6$'dır. Gözlenen değer $4$ ise artık $4 - (-1{,}6) = 5{,}6$'dır, yani 5,6 standart sapma: açık bir aykırılık. Aynı değerin ham z-skoru ise $4/1{,}67 = 2{,}4$'tür ve 3 eşiğinin altında kalır. Değer kendi başına çok büyük değildir; aykırı olan, bir önceki değerden sonra bu kadar büyük bir sıçrama yapmasıdır.

### Sıçramanın sonraki artığa sızması

Artığa dayalı tespitin bir yan etkisi vardır. $t$ zamanında $a$ büyüklüğünde eklemeli bir aykırı olsun. Bir sonraki tahmin bu kirlenmiş değerden yapıldığı için:

$$e_t = \varepsilon_t + a, \qquad e_{t+1} = \varepsilon_{t+1} - \phi\,a$$

**Terimler:**
- $a$: eklemeli aykırının büyüklüğü; yalnızca $t$ zamanındaki gözlemi bozar.
- $e_{t+1}$: bir sonraki adımın artığı; tahmin $\phi y_t$ kirlenmiş $y_t$'den yapıldığı için $-\phi a$ kadar kayar.

$a = 4$ ve $\phi = 0{,}8$ ise sıçramadan sonraki artık beklenen olarak $-3{,}2$'dir ve ikinci bir (ters yönlü) alarm üretebilir. Aşağıdaki deneyde 250'deki sıçramanın artığı 4,20, bir sonraki adımınki $-3{,}24$'tür. Çözüm, alarm verilen bir değeri bir sonraki tahminde kullanmadan önce tahminle değiştirmektir; bu, sağlam filtreleme fikrinin temelidir.

### Mevsimsellik ve bağlamsal aykırılar

Mevsimsel serilerde artık, mevsimsel düzenden sapma olarak hesaplanır. Seri [trend, mevsimsellik ve kalıntıya](#ts-bilesenler) ayrılır (örneğin STL ile) ya da her saat, gün ya da ay için geçmişteki tipik değerin bir profili çıkarılır; artık, değerin bu profilden sapmasıdır. Twitter'ın geliştirdiği S-H-ESD yöntemi (Hochenbaum ve arkadaşları, 2017) bu kalıntıya ortalama ve standart sapma yerine medyan ve MAD kullanan genelleştirilmiş ESD testini uygular; böylece aykırılar mevsimsel bileşeni ve ölçeği bozmaz. Bağlamsal aykırılar ancak bu şekilde görünür: öğlen saatindeki gece düzeyi bir değer, bütün serinin ortalamasına yakın olduğu için küresel z-skorunda sıradan, mevsimsel profile göre ise çok aykırıdır.

**Kısaca:** her değeri geçmişten ve mevsimsel düzenden beklenen değerle karşılaştır; artıklar bağımsız olduğu için bilinen yöntemler onlara uygulanabilir, ama sıçramalar bir sonraki artığa sızar.

## İstatistiksel süreç kontrolü: Shewhart, CUSUM ve EWMA

**İstatistiksel süreç kontrolü (SPC)**, bir süreç istatistiğini zaman içinde izleyip olağan dalgalanmanın dışına çıktığı anı alarmla bildiren yöntemlerin genel adıdır. Bağımsız gözlemler için geliştirilmiştir; zaman serisinde artıklara uygulanır (Alwan ve Roberts, 1988).

**Shewhart kontrol grafiği** her gözlemi tek başına değerlendirir: $|e_t| > 3\sigma$ ise alarm verir. Bağımsız normal gözlemlerde bir yanlış alarmın olasılığı her adımda 0,0027'dir, yani ortalama 370 adımda bir yanlış alarm olur. Büyük ve ani değişiklikleri hemen yakalar, ama küçük kaymalarda çok yavaştır: 1σ'luk bir kayma her adımda 3σ sınırını yalnızca yaklaşık %2,3 olasılıkla aşar.

**CUSUM** (Page, 1954) küçük sapmaları biriktirir:

$$S_t^{+} = \max\{0,\ S_{t-1}^{+} + z_t - k\}, \qquad S_t^{-} = \max\{0,\ S_{t-1}^{-} - z_t - k\}, \qquad \text{alarm: } S_t^{\pm} > h$$

**Terimler:**
- $z_t$: standartlaştırılmış artık.
- $k$: izin verilen kayma payı; yakalanmak istenen kaymanın yarısı seçilir (1σ'luk kayma için $k = 0{,}5$).
- $h$: alarm eşiği; büyüdükçe yanlış alarm seyrekleşir ama tespit gecikir. $k = 0{,}5$, $h = 5$ yaygın bir seçimdir.
- $S_t^{+}$, $S_t^{-}$: yukarı ve aşağı kaymaları ayrı ayrı biriktiren toplamlar; sıfırın altına inmezler.

CUSUM'un kuramsal temeli olabilirlik oranıdır: "ortalama 0" ile "ortalama $\delta$" hipotezleri arasındaki log-olabilirlik oranının birikimli toplamı, $k = \delta/2$ seçildiğinde CUSUM istatistiğiyle aynıdır. Bu yüzden belirli bir kaymayı en hızlı fark eden yöntemlerden biridir.

**EWMA grafiği** (Roberts, 1959) artıkların üstel ağırlıklı ortalamasını izler: $Z_t = \lambda z_t + (1 - \lambda) Z_{t-1}$. Kontrol sınırı $\pm L\sqrt{\lambda/(2 - \lambda)}$'dır. Küçük $\lambda$ uzun bir geçmişi ortalar ve küçük kaymalara duyarlıdır; $\lambda = 1$ olunca EWMA Shewhart grafiğine dönüşür.

Bu yöntemler **ortalama alarm süresiyle (average run length, ARL)** karşılaştırılır. Süreç değişmemişken ARL₀ yanlış alarma kadar geçen ortalama süredir ve büyük olmalıdır; süreç değiştikten sonra ARL₁ değişikliğin fark edilmesine kadar geçen ortalama süredir ve küçük olmalıdır. Aşağıdaki deneyde üç yöntem yaklaşık aynı ARL₀'a (350–470) ayarlandığında, 1σ'luk bir kaymayı Shewhart ortalama 45, CUSUM ve EWMA ise 10 adımda fark eder.

### Otokorelasyonlu veride kalıcı kaymanın artıkta küçülmesi

Artıklara SPC uygulamanın bir bedeli vardır. $\tau$ zamanından sonra seri kalıcı olarak $\delta$ kadar kayarsa, AR(1) modelin artığı ilk adımda $\delta$ kadar, sonraki adımlarda ise yalnızca

$$e_t = \varepsilon_t + (1 - \phi)\,\delta, \qquad t > \tau$$

kadar kayar, çünkü tahmin de kaymış değerlerden yapılır ve kaymanın çoğunu "öğrenir". $\phi = 0{,}8$ iken 1σ'luk bir kayma artıkta 0,2σ'ya iner ve CUSUM bile onu çok geç fark eder. Bu durumda kayma ya artık yerine serinin kendisi üzerinde, otokorelasyon hesaba katılarak genişletilmiş sınırlarla izlenir ya da kayma, değişim noktası yöntemleriyle ayrıca aranır.

**Kısaca:** Shewhart büyük ani değişiklikleri, CUSUM ve EWMA küçük kalıcı kaymaları hızlı yakalar; ama yüksek otokorelasyonda kalıcı kayma artıkta $(1 - \phi)\delta$'ya küçülür.

## Akış verisinde tespit ve değişim noktaları

Akış (streaming) verisinde model her yeni gözlemle güncellenmelidir. Ortalama ve varyans Welford'un artımlı formülleriyle ya da üstel unutma katsayısıyla güncellenir; AR katsayıları unutma katsayılı **özyinelemeli en küçük kareler (recursive least squares)** ile her adımda yeniden tahmin edilir; Kalman filtresi durum uzayı modellerinde aynı işi yapar. Unutma katsayısı bir denge kurar: büyükse model yavaş uyum sağlar ve gerçek değişiklikleri uzun süre aykırı sayar, küçükse model hızlı uyum sağlar ama yavaş gelişen bir anomaliyi "yeni normal" olarak kabul eder.

Bu, anomali ile **kavram kaymasının (concept drift)** ayrımıdır. Kalıcı bir düzey kayması bir anomali olarak bildirilmeli, ama bildirildikten sonra model yeni düzeye uyum sağlamalıdır; aksi hâlde kaymadan sonraki her değer alarm üretir. Pratikte bir alarmdan sonra model yeni verilerle yeniden başlatılır ya da değişim noktası ayrı bir olay olarak kaydedilir. Geriye dönük **değişim noktası tespiti** (örneğin PELT algoritması) serinin hangi noktalarda istatistiksel özelliklerinin değiştiğini bütün seriye bakarak bulur; CUSUM ise bunun çevrimiçi karşılığıdır.

**Kısaca:** akış verisinde model unutma katsayısıyla güncellenir; unutma hızı, gerçek değişikliğe uyum ile yavaş anomaliyi kaçırma arasında bir dengedir.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Artık mı seri mi? | Alwan ve Roberts artıkların izlenmesini önerir; başka kaynaklar yüksek otokorelasyonda artıkların kaymayı küçülttüğünü vurgular | Ani sıçramalar için artığı, kalıcı kaymalar için otokorelasyona göre düzeltilmiş sınırlarla seriyi ya da değişim noktası yöntemlerini kullan |
| CUSUM parametreleri | $k = 0{,}5$ ile $h = 4$, $4{,}77$ ya da $5$ farklı kaynaklarda görülür; ARL₀ bunlara göre 170 ile 470 arasında değişir | $k$'yı yakalanacak kaymanın yarısı seç, $h$'yi istenen ARL₀'a göre ayarla |
| EWMA | $\lambda$ için 0,05–0,3 ve $L$ için 2,7–3 önerilir; bazı kaynaklar sınırın ilk adımlardaki dar biçimini kullanır | Küçük kaymalar için küçük $\lambda$; sınırları simülasyonla istenen ARL₀'a ayarla |
| Mevsimsellik | Bazı yöntemler STL, bazıları mevsimsel profil ya da modelin içindeki mevsimsel terimleri kullanır | Bileşenleri aykırılara karşı sağlam yöntemlerle çıkar (sağlam STL, medyan) |
| Nokta aykırısı türleri | Fox'un eklemeli ve yenilik aykırısı ayrımını yalnızca bazı kaynaklar yapar | Sıçrama sonraki değerlere yayılıyorsa yenilik aykırısı, yayılmıyorsa eklemeli aykırı düşün |

**Kısaca:** artık ile serinin izlenmesi, CUSUM ve EWMA parametreleri ve mevsimselliğin çıkarılma biçimi kaynaktan kaynağa değişir.

## Simülasyon: sıçrama ve kalıcı kayma

Simülasyonda AR(1) bir seriye $t = 60$'ta ani bir sıçrama, $t = 120$'den sonra kalıcı bir kayma ekleniyor. Dört yöntem aynı seri üzerinde karşılaştırılabiliyor.

<!-- sim -->

Denemeye değer birkaç şey:

- **φ = 0,8, ham z-skoru:** dört denemenin birinde 5σ'luk sıçrama kaçar ve $t < 120$'de 1–5 yanlış alarm olur; serinin doğal dalgaları alarm üretir.
- **φ = 0,8, tahmin artığı:** sıçrama her denemede yakalanır ve yanlış alarm 0–1'dir. Ama 1σ'luk kayma artıkta 0,2σ'ya küçüldüğü için dört denemenin ikisinde 80 adım boyunca hiç fark edilmez.
- **φ = 0,8, CUSUM:** artıktaki küçülme yüzünden kayma dört denemenin üçünde fark edilmez. φ'yi 0,3'e indirip kaymayı 1,5σ yapınca CUSUM kaymayı 4–11 adımda, yanlış alarm vermeden fark eder.
- **EWMA'da λ'yı 1'e çıkar:** EWMA her adımda yalnızca son artığa bakar ve sonuçlar tahmin artığı yöntemininkiyle aynı olur; EWMA'nın Shewhart grafiğinin genelleştirmesi olduğu böylece görülür.

**Kısaca:** otokorelasyonlu seride ham z-skoru güvenilmezdir, artık ani sıçramaları iyi yakalar, CUSUM düşük otokorelasyonda küçük kaymalara duyarlıdır ama yüksek otokorelasyonda artıktaki küçülme onu da yavaşlatır.

## Python ile

Üç deney yaptık: iki sıçrama eklenmiş bir AR(1) seride ham z-skoru ile tahmin artığının karşılaştırılması; bağımsız artıklarda Shewhart, CUSUM ve EWMA'nın farklı kayma büyüklüklerinde ortalama alarm süreleri; saatlik web trafiğinde öğlen saatine düşen gece düzeyindeki bir değerin (bağlamsal aykırı) bulunması.

```python
import numpy as np, pandas as pd

# 1) AR(1) süreç (φ = 0,8): ham z-skoru ile tahmin artığı
r = np.random.default_rng(0); phi, n = 0.8, 400
e = r.normal(size=n); y = np.zeros(n)
for t in range(1, n): y[t] = phi * y[t - 1] + e[t]
olay = [100, 250]; y[100] += 4.0; y[250] += 4.0                     # iki ani sıçrama (eklemeli aykırı)
z_ham = (y - y.mean()) / y.std()
artik = y[1:] - phi * y[:-1]; artik = np.r_[0, artik]                  # bilinen φ ile bir adım ileri tahmin artığı
print("1) AR(1), φ = 0,8: ham seri ve artık")
print(pd.DataFrame([["serinin std'si", f"{y.std():.2f}", f"teori 1/√(1−φ²) = {1 / np.sqrt(1 - phi**2):.2f}"],
                    ["artığın std'si", f"{artik.std():.2f}", "teori 1"]], columns=["", "ölçülen", "beklenen"]).to_string(index=False))
print(pd.DataFrame({"t": [99, 100, 101, 249, 250, 251], "y": y[[99, 100, 101, 249, 250, 251]].round(2),
                    "ham z": z_ham[[99, 100, 101, 249, 250, 251]].round(2), "artık": artik[[99, 100, 101, 249, 250, 251]].round(2)}).to_string(index=False))
print(f"|ham z| > 3 olan zamanlar: {np.flatnonzero(abs(z_ham) > 3).tolist()}")
print(f"|artık| > 3 olan zamanlar: {np.flatnonzero(abs(artik) > 3).tolist()}")

# 2) Küçük kalıcı kayma: Shewhart, CUSUM ve EWMA (bağımsız artıklar üzerinde, 1000 tekrar)
def shewhart(x): return np.abs(x) > 3
def cusum(x, k=0.5, h=5):
    sp = sn = 0; a = np.zeros(len(x), bool)
    for i, v in enumerate(x):
        sp = max(0, sp + v - k); sn = max(0, sn - v - k); a[i] = sp > h or sn > h
        if a[i]: sp = sn = 0
    return a
def ewma(x, lam=0.2, L=2.86):
    zt = 0; a = np.zeros(len(x), bool); lim = L * np.sqrt(lam / (2 - lam))
    for i, v in enumerate(x):
        zt = lam * v + (1 - lam) * zt; a[i] = abs(zt) > lim
        if a[i]: zt = 0
    return a
def ilk_alarm(f, delta, r, uzun=3000):
    x = r.normal(size=uzun) + delta; a = np.flatnonzero(f(x)); return a[0] + 1 if len(a) else uzun
r = np.random.default_rng(1); satir = []
for delta in [0, 0.5, 1, 2, 3]:
    satir.append([delta] + [f"{np.mean([ilk_alarm(f, delta, r) for _ in range(1000)]):.1f}" for f in (shewhart, cusum, ewma)])
print("\n2) Ortalama alarm süresi (ARL): kayma büyüklüğü σ cinsinden; 0 = yanlış alarma kadar geçen süre")
print(pd.DataFrame(satir, columns=["kayma δ", "Shewhart 3σ", "CUSUM k=0,5 h=5", "EWMA λ=0,2 L=2,86"]).to_string(index=False))

# 3) Bağlamsal aykırı: saatlik web trafiği, gece düzeyindeki bir değer öğle saatinde
r = np.random.default_rng(2); saat = np.arange(24 * 28)
trafik = 1000 + 600 * np.sin(2 * np.pi * (saat % 24 - 6) / 24) + 40 * r.normal(size=len(saat))
olay = 24 * 20 + 12; trafik[olay] = 420                                # öğlen 12'de gece düzeyi: ödeme sayfası çöktü
zg = (trafik - trafik.mean()) / trafik.std()
profil = np.array([np.median(trafik[h::24]) for h in range(24)])     # her saatin 28 gündeki medyanı
res = trafik - profil[saat % 24]                                        # mevsimsel profilden sapma
mad = np.median(np.abs(res - np.median(res))) * 1.4826; zs = (res - np.median(res)) / mad
print("\n3) Bağlamsal aykırı (20. gün, saat 12:00, değer 420)")
print(pd.DataFrame([["küresel z-skoru", f"{zg[olay]:.2f}", int((abs(zg) > 3).sum())],
                    ["saatlik medyan profilinden sapma, sağlam z", f"{zs[olay]:.2f}", int((abs(zs) > 3.5).sum())]],
                   columns=["yöntem", "olaydaki skor", "eşiği aşan saat (küresel 3, sağlam 3,5)"]).to_string(index=False))
print(f"aynı gün saat 03:00 değeri: {trafik[24 * 20 + 3]:.0f}, saat 12:00 ortalaması: {trafik[12::24].mean():.0f}")
```

Çıktı:

```
1) AR(1), φ = 0,8: ham seri ve artık
               ölçülen               beklenen
serinin std'si    1.63 teori 1/√(1−φ²) = 1.67
artığın std'si    1.06                teori 1
  t     y  ham z  artık
 99 -2.12  -1.19  -1.40
100  2.81   1.82   4.50
101  0.04   0.13  -2.21
249  0.16   0.20  -1.22
250  4.33   2.76   4.20
251  0.23   0.24  -3.24
|ham z| > 3 olan zamanlar: [48, 49, 50, 238, 239]
|artık| > 3 olan zamanlar: [100, 219, 238, 250, 251, 303]

2) Ortalama alarm süresi (ARL): kayma büyüklüğü σ cinsinden; 0 = yanlış alarma kadar geçen süre
 kayma δ Shewhart 3σ CUSUM k=0,5 h=5 EWMA λ=0,2 L=2,86
     0.0       362.3           467.4             349.4
     0.5       151.9            38.0              35.5
     1.0        45.3            10.1              10.0
     2.0         6.3             4.0               3.6
     3.0         2.0             2.6               2.3

3) Bağlamsal aykırı (20. gün, saat 12:00, değer 420)
                                    yöntem olaydaki skor  eşiği aşan saat (küresel 3, sağlam 3,5)
                           küresel z-skoru         -1.35                                        0
saatlik medyan profilinden sapma, sağlam z        -30.83                                        1
aynı gün saat 03:00 değeri: 617, saat 12:00 ortalaması: 1563
```

Sonuçlardan çıkanlar:

- **Varyans:** serinin standart sapması 1,63'tür (teori 1,67), artığınki 1,06'dır (teori 1). Ham z-skoru 3'ü beş kez aşar (48–50 ve 238–239), ama bunlar serinin doğal dalgalarıdır; 100 ve 250'deki sıçramaların ham z-skorları yalnızca 1,82 ve 2,76'dır. Artıkta ise sıçramalar 4,50 ve 4,20 ile açıkça görünür.
- **Sızma:** 250'deki sıçramadan sonraki artık $-3{,}24$'tür, beklenen $-\phi a = -3{,}2$ ile uyumludur ve ikinci bir alarm üretir. 100'deki sıçramadan sonra bu etki $-2{,}21$'dir ve eşiğin altında kalır.
- **ARL:** kayma yokken üç yöntemin yanlış alarma kadar ortalama süresi 349–467 adımdır. 0,5σ'luk kaymada Shewhart 152, CUSUM 38, EWMA 36 adımda; 1σ'da Shewhart 45, CUSUM ve EWMA 10 adımda alarm verir. 3σ'luk kaymada ise Shewhart en hızlıdır (2,0 adım).
- **Bağlamsal aykırı:** öğlendeki 420'lik değerin küresel z-skoru $-1{,}35$'tir ve hiçbir saat 3 eşiğini aşmaz. Saatlik medyan profilinden sapmanın sağlam z-skoru $-30{,}8$'dir ve 3,5 eşiğini yalnızca bu saat aşar. Aynı günün gece 3'teki değeri 617, öğlen saatlerinin ortalaması 1563'tür.

**Kısaca:** otokorelasyonu modelleyen artıklar sıçramaları ham seriden çok daha iyi gösterir, küçük kaymalar için CUSUM ve EWMA Shewhart'tan birkaç kat hızlıdır ve bağlamsal aykırılar ancak mevsimsel profile göre görünür.

## Sık görülen sorunlar ve nasıl çözülür?

**Ham z-skoru sürekli yanlış alarm veriyor ya da gerçek sıçramaları kaçırıyor.** Seri otokorelasyonludur. Bir zaman serisi modeli kur ve artıkları izle.

**Bir sıçramadan hemen sonra ters yönde ikinci bir alarm geliyor.** Sıçrama bir sonraki tahmine sızmıştır. Alarm verilen değeri bir sonraki tahminde kullanmadan önce tahminle değiştir ya da sıçramadan sonraki bir adımı ayrıca değerlendir.

**Küçük kalıcı kaymalar çok geç fark ediliyor.** Shewhart grafiği küçük kaymalara yavaş tepki verir. CUSUM ya da EWMA kullan; otokorelasyon yüksekse kaymanın artıkta küçüldüğünü unutma ve seriyi değişim noktası yöntemleriyle de izle.

**Her pazartesi sabahı alarm geliyor.** Haftalık mevsimsellik modele girmemiştir. Mevsimsel bileşeni (gün, saat, tatil) modele ekle ya da artığı mevsimsel profile göre hesapla.

**Kalıcı bir değişiklikten sonra alarm hiç susmuyor.** Model yeni düzeye uyum sağlamıyor. Alarmdan sonra modeli yeniden başlat ya da unutma katsayılı güncelleme kullan; değişikliği ayrı bir olay olarak kaydet.

**Mevsimsel bileşen aykırılardan etkileniyor.** Ortalama tabanlı ayrıştırma aykırıları mevsimsel profile katar. Sağlam STL, medyan profili ve MAD gibi sağlam istatistikler kullan.

**Kısaca:** otokorelasyonu ve mevsimselliği modelle, artıkları izle, küçük kaymalar için birikimli yöntemleri kullan, sıçramaların sızmasını ve kalıcı değişikliklere uyumu ayrıca ele al.

## Kendini sına

<details><summary>1. φ = 0,6 olan bir AR(1) süreçte gürültünün standart sapması 1'dir. Serinin standart sapması kaçtır?</summary>

$1/\sqrt{1 - 0{,}36} = 1/0{,}8 = 1{,}25$.
</details>

<details><summary>2. φ = 0,8, bir önceki değer 3 ve gözlenen değer 1 ise tahmin artığı kaçtır? Bu değer aykırı mıdır?</summary>

Tahmin $0{,}8 \times 3 = 2{,}4$, artık $1 - 2{,}4 = -1{,}4$'tür. 3σ eşiğinin altında kaldığı için aykırı değildir.
</details>

<details><summary>3. φ = 0,9 olan bir seride kalıcı 2σ'luk bir kayma olursa artıklar ilk adımdan sonra ne kadar kayar?</summary>

$(1 - 0{,}9) \times 2 = 0{,}2\sigma$. Tahmin de kaymış değerlerden yapıldığı için kaymanın büyük kısmı tahmine geçer; artıkları izleyen bir yöntem bu kaymayı çok geç fark eder.
</details>

<details><summary>4. CUSUM'da 1σ'luk kaymaları yakalamak istiyorsan k'yı neden 0,5 seçersin?</summary>

$k$, hedeflenen kaymanın yarısıdır. "Kayma yok" ile "δ kadar kayma var" hipotezleri arasındaki log-olabilirlik oranı, standartlaştırılmış gözlem için $\delta(z_t - \delta/2)$'ye orantılıdır; $\delta = 1$ için birikimli toplam $z_t - 0{,}5$'lerin toplamı olur.
</details>

<details><summary>5. Bir sitenin öğle saatindeki 420 ziyareti, serinin genel ortalamasına yakın olduğu hâlde neden aykırıdır?</summary>

Değer zamanına göre beklenmeyendir: öğle saatlerinin tipik değeri 1500'ün üstündeyken 420 bir gece düzeyidir. Bu bağlamsal bir aykırıdır ve ancak mevsimsel profile göre hesaplanan artıkta görünür.
</details>

<details><summary>6. EWMA grafiğinde λ = 1 seçilirse ne olur?</summary>

$Z_t = z_t$ olur ve EWMA yalnızca son gözleme bakar; sınır $\pm L$'ye eşitlenir ve grafik Shewhart grafiğine dönüşür.
</details>

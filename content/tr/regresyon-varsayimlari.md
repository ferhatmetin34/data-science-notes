## Bu konu neden var?

OLS her veriye bir doğru uydurur; hiçbir zaman "bu veri bana uygun değil" diye hata vermez. Katsayılar, standart hatalar, p-value'lar ve güven aralıkları ise belirli **varsayımlar** altında doğrudur. Varsayımlar bozulduğunda bazı sayılar yanlı olur, bazıları sadece fazla iyimser olur. Hangisinin hangisi olduğunu bilmek, bir regresyon çıktısına ne kadar güvenebileceğini söyler.

Bu sayfa iki şeyi birleştiriyor: varsayımları ve onları kontrol etmenin yollarını (özellikle **artık grafikleri**), ve bir **OLS çıktısını** satır satır okumayı.

> **Gerçek hayatta:** bir şirket, mağaza büyüklüğüyle aylık ciroyu açıklayan bir regresyon kurup büyük mağazalar için "çok kesin" tahminler raporluyor. Artık grafiğine bakınca huni şekli görülüyor: büyük mağazaların cirosu küçüklerinkinden çok daha oynak. Model büyük mağazalar için belirsizliği ciddi biçimde küçümsüyormuş. Robust standart hatalarla güven aralıkları neredeyse iki katına çıkıyor ve yatırım kararı değişiyor.

## Varsayımlar ve bozulunca ne olur?

| Varsayım | Kontrol | Bozulursa |
|---|---|---|
| Doğrusallık | Artık – tahmin grafiği | Dönüşüm ($\log$, kare) |
| Artıklar bağımsız | Durbin-Watson ≈ 2 | Lag ekle, zaman serisi modeli |
| Sabit varyans | Huni şekli, Breusch-Pagan | $\log y$, ağırlıklı EKK, robust SE |
| Artıklar normal | Q-Q, Jarque-Bera | Büyük $n$'de daha az önemli |
| Çoklu bağlantı yok | VIF | Değişken at/birleştir, Ridge, PCA/PLS |

Normallik varsayımı **artıklar** içindir, değişkenlerin kendisi için değil.

Bozulmaların hepsi aynı derecede ciddi değil:

| Bozulma | Katsayılar | Standart hata, p, güven aralığı | Tahmin aralığı |
|---|---|---|---|
| Doğrusal değil | **Yanlı** | Yanlış | Yanlış |
| Bağımsız değil (autocorrelation) | Yansız | **Fazla iyimser** | Yanlış |
| Sabit varyans değil (heteroscedasticity) | Yansız | **Yanlış** (genelde iyimser) | Yanlış genişlikte |
| Normal değil | Yansız | Büyük $n$'de yaklaşık doğru | Küçük $n$'de yanlış |
| Çoklu bağlantı | Yansız ama **çok oynak** | Şişkin | Genelde sorun yok |

İlk dört varsayım (normallik hariç) sağlandığında **Gauss-Markov teoremi** der ki OLS, bütün doğrusal ve yansız tahmin ediciler arasında en küçük varyanslı olanıdır (**BLUE**: Best Linear Unbiased Estimator).

## Artık grafikleri: önce gözle bak

Testler tek bir sayı verir ve bazı sorunları hiç görmez; grafikler sorunun **şeklini** gösterir. Dört standart grafik:

1. **Artık – tahmin ($e$ vs $\hat y$):** sıfır etrafında desensiz, eşit genişlikte bir bulut olmalı. **Eğri** desen (U, ters U) → doğrusallık bozuk. **Huni** → varyans sabit değil.
2. **Q-Q grafiği:** standartlaştırılmış artıkların sıralı değerleri, normal dağılımın teorik değerlerine karşı. Doğru üzerinde olmalı. Uçlarda kıvrılma → kalın kuyruk ya da çarpıklık.
3. **Scale-location:** $\sqrt{|e_{std}|}$ vs $\hat y$. Yükselen trend → varyans artıyor.
4. **Artık – leverage:** hangi noktaların doğruyu kendine çektiğini gösterir (**Cook's distance**).

<!-- sim -->

## Testler

**Breusch-Pagan (sabit varyans):** artıkların karesini $x$'lerle regresyona sok. $x$'ler artık karelerini açıklıyorsa varyans $x$'e bağlıdır. Test istatistiği $LM = n \cdot R^2_{\text{yardımcı}}$, serbestlik derecesi değişken sayısı kadar ki-kare. $H_0$: sabit varyans.

**Durbin-Watson (bağımsızlık):**

$$DW = \frac{\sum_{t=2}^n (e_t - e_{t-1})^2}{\sum_{t=1}^n e_t^2} \approx 2(1 - \hat\rho)$$

Ardışık artıklar arasındaki korelasyon $\hat\rho$ 0 ise $DW \approx 2$; pozitif otokorelasyonda 0'a, negatif otokorelasyonda 4'e yaklaşır. Sadece veri anlamlı bir **sırada** (zaman) ise anlamlıdır.

**Jarque-Bera (normallik):** artıkların çarpıklığı $S$ ve basıklığı $K$ normaldeki değerlerden (0 ve 3) ne kadar uzak?

$$JB = \frac{n}{6}\left(S^2 + \frac{(K - 3)^2}{4}\right)$$

$H_0$: artıklar normal; 2 serbestlik dereceli ki-kare.

**Cook's distance (etkili noktalar):** bir nokta çıkarılsa bütün tahminler ne kadar değişir? Hem büyük artık hem yüksek **leverage** (x'te diğerlerinden uzak olmak) gerektirir. $D_i > 4/n$ incele; $D_i > 1$ çok etkili.

**Uyarı:** büyük $n$'de testler zararsız sapmaları da "anlamlı" bulur; küçük $n$'de ciddi sorunları kaçırır. Testi grafikle birlikte yorumla.

## OLS çıktısını okumak

| Alan | Ne anlatır |
|---|---|
| R-squared / Adj. | Açıklanan varyans oranı |
| F-statistic, Prob(F) | Model bir bütün olarak anlamlı mı |
| coef | Diğerleri sabitken etki |
| std err | Katsayı tahmininin belirsizliği |
| t, P>\|t\| | $H_0$: katsayı = 0 |
| [0.025, 0.975] | %95 güven aralığı. 0'ı içeriyorsa anlamsız |
| AIC / BIC | Model kıyası, düşük iyi |
| Omnibus, Jarque-Bera | $H_0$: artıklar normal |
| Skew / Kurtosis | Normal dağılımda 0 / 3 |
| Durbin-Watson | 0-4 arası, 2 = otokorelasyon yok |
| Cond. No. | Yüksekse çoklu bağlantı şüphesi |

**Notlardaki çıktı:** $\text{satış} = 7{,}03 + 0{,}0475 \cdot TV$, $R^2 = 0{,}612$. Prob(JB) = 1,44e-33 olduğu için artıkların normal olduğu hipotezi **reddedilir**.

**Çözümlü okuma: reklam-satış örneği** ([Doğrusal regresyon](#dogrusal-regresyon), 7 yıl):

| Alan | Değer | Okuma |
|---|---|---|
| coef (reklam) | 4,814 | 1 birim reklam → ortalama 4,81 birim satış |
| std err | 0,588 | Katsayının belirsizliği |
| t | $4{,}814 / 0{,}588 = $ 8,19 | Katsayı, standart hatasının 8 katı |
| P>\|t\| | 0,00044 | Gerçek eğim 0 olsaydı bu kadar büyük bir t görme olasılığı çok küçük |
| [0.025, 0.975] | [3,30; 6,33] | $4{,}814 \pm t_{0,975;\,5} \times 0{,}588 = 4{,}814 \pm 2{,}571 \times 0{,}588$ |
| R² / Adj. R² | 0,931 / 0,917 | Düzeltilmiş R², 1 değişken ve 7 gözlem için cezalandırılmış hâli |
| F, Prob(F) | 67,0; 0,00044 | Tek değişkenli modelde $F = t^2$ |
| Durbin-Watson | 1,54 | 2'den biraz düşük; 7 gözlemde kesin bir şey söylemez |
| Prob(JB) | 0,72 | Normallik reddedilmez |
| Breusch-Pagan p | 0,053 | Sınırda; 7 gözlemle güç çok düşük |

**Etkili nokta:** ilk yılın (x = 7) leverage'ı 0,48 ve artığı 17,6; Cook's distance **1,60**, eşiğin (4/7 = 0,57) ve 1'in üstünde. Bu tek nokta eğimi belirgin biçimde etkiliyor: onu çıkarıp modeli yeniden kurmak ve iki sonucu birlikte raporlamak dürüst bir yaklaşım olur.

**Güven aralığı ve tahmin aralığı:** $x = 20$ için:
- **Ortalama satışın** %95 güven aralığı: [255,2; 280,8]. "Reklam 20 olan yıllarda ortalama satış nedir?"
- **Tek bir yılın satışının** %95 tahmin aralığı: [231,9; 304,1]. "Gelecek yıl reklam 20 olursa satış ne olur?" Tek bir gözlem, ortalamanın belirsizliğine ek olarak hatanın kendi saçılmasını da içerdiği için tahmin aralığı her zaman daha geniştir.

## Python

```python
import numpy as np, pandas as pd
import statsmodels.formula.api as smf
import statsmodels.stats.api as sms
from statsmodels.stats.stattools import durbin_watson, jarque_bera
import statsmodels.api as sm

df = pd.DataFrame({'reklam': [7, 11, 15, 22, 26, 28, 31],
                   'satis': [223, 215, 233, 264, 305, 316, 320]})
m = smf.ols('satis ~ reklam', data=df).fit()
print(m.summary())

e = m.resid
sms.het_breuschpagan(e, m.model.exog)          # (LM, p, F, p_F): p = 0.053
durbin_watson(e)                              # 1.54
jarque_bera(e)                                # (JB, p = 0.72, skew, kurtosis)

infl = m.get_influence()
infl.hat_matrix_diag.round(3)                 # leverage: ilk nokta 0.481
infl.cooks_distance[0].round(2)               # ilk nokta 1.60

# Robust (heteroscedasticity'ye dayanıklı) standart hatalar
m.get_robustcov_results(cov_type='HC3').summary()
# Zaman serisinde otokorelasyona dayanıklı: cov_type='HAC', cov_kwds={'maxlags': 2}

# Güven ve tahmin aralığı
m.get_prediction(pd.DataFrame({'reklam': [20]})).summary_frame(alpha=0.05)

# Grafikler
# sm.qqplot(e, line='45', fit=True); sm.graphics.influence_plot(m)
```

## Sık yapılan hatalar

- **Değişkenlerin normal olmasını beklemek:** normallik varsayımı artıklar içindir.
- **Sadece testlere bakmak:** doğrusallık bozukluğunu çoğu test göremez; artık grafiğine bak.
- **Heteroscedasticity varken klasik standart hatalarla "anlamlı" demek:** robust SE kullan.
- **Zaman serisinde Durbin-Watson'a bakmamak:** otokorelasyon p-value'ları ciddi biçimde şişirir.
- **Etkili bir noktayı sessizce silmek:** önce verinin doğruluğunu kontrol et; silersen ikisini de raporla.
- **Güven aralığını tek bir gözlemin aralığı sanmak:** tek bir tahmin için tahmin aralığı gerekir.

## Kendini test et

<details><summary><b>1. Artık – tahmin grafiğinde artıklar küçük tahminlerde dar, büyük tahminlerde geniş bir huni oluşturuyor. Hangi varsayım bozuk, katsayılar yanlı mı?</b></summary>

**Sabit varyans** (heteroscedasticity). Katsayılar **yansız**, ama standart hatalar ve p-value'lar güvenilmez. Robust (HC3) standart hata, $\log y$ ya da ağırlıklı en küçük kareler kullan.
</details>

<details><summary><b>2. Bir zaman serisi regresyonunda Durbin-Watson = 0,6. Ne anlama gelir, yaklaşık otokorelasyon nedir?</b></summary>

Güçlü **pozitif otokorelasyon**: ardışık artıklar benzer. $DW \approx 2(1 - \hat\rho)$ → $\hat\rho \approx 1 - 0{,}6/2 = $ **0,7**. Standart hatalar fazla küçük; lag değişkenleri, zaman serisi modeli ya da HAC standart hata gerekir.
</details>

<details><summary><b>3. Bir katsayı 2,5, standart hatası 1,0, 30 gözlem ve 2 değişken var. t değeri ve yaklaşık %95 güven aralığı nedir?</b></summary>

$t = 2{,}5 / 1{,}0 = $ **2,5**. Serbestlik derecesi $30 - 3 = 27$, $t_{0,975} \approx 2{,}05$. Güven aralığı $2{,}5 \pm 2{,}05 = $ **[0,45; 4,55]**: 0'ı içermiyor, %5 düzeyinde anlamlı.
</details>

<details><summary><b>4. Artıklar 50.000 gözlemde Jarque-Bera ile p < 0,001 veriyor ama Q-Q grafiği neredeyse düz. Endişelenmeli misin?</b></summary>

Büyük ihtimalle **hayır**. Çok büyük $n$'de test, pratikte önemsiz sapmaları da yakalar; central limit theorem sayesinde katsayıların güven aralıkları yine doğrudur. Tahmin aralıkları için kuyrukların şekline bakmak yeterli.
</details>

<details><summary><b>5. Neden tahmin aralığı her zaman güven aralığından geniştir?</b></summary>

Güven aralığı sadece **ortalamanın** (regresyon doğrusunun) belirsizliğini içerir ve $n$ büyüdükçe sıfıra yaklaşır. Tahmin aralığı buna ek olarak **tek bir gözlemin** kendi gürültüsünü ($\sigma^2$) de içerir; bu kısım veri ne kadar büyürse büyüsün kaybolmaz.
</details>

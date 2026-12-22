## Bu konu neden var?

Bazı verilerde **sıra** anlamın kendisidir:

- "Film hiç **iyi değildi**" ile "film **iyi**, hiç **değildi** sıkıcı": aynı kelimeler, zıt anlam.
- Bir müşterinin son 12 aydaki işlem dizisi: önce artan sonra kesilen harcama, tersinden farklı bir hikâye anlatır.
- Konuşma, sensör sinyali, DNA dizisi, bir web sitesindeki tıklama yolu.

[MLP](#mlp) sabit boyutlu bir girdi bekler ve girdinin hangi parçasının nerede durduğunu "bilmez". Sabit bir pencere (son 10 kelime) verilebilir ama hem uzunluk değişkendir hem de aynı desen dizinin farklı yerlerinde aynı şekilde tanınmalıdır.

**Recurrent Neural Network (RNN)** diziyi adım adım okur ve okuduklarının bir özetini, **gizli durum (hidden state)** $h_t$'yi, bir sonraki adıma taşır. Her adımda **aynı ağırlıklar** kullanılır; CNN'de filtrenin görüntünün her yerinde paylaşılması gibi, burada da ağırlıklar zamanın her anında paylaşılır.

> **Gerçek hayatta:** 2016'da Google Translate, cümle tabanlı eski sistemden 8 katmanlı LSTM'lerden oluşan bir encoder-decoder modeline geçti ve çeviri hataları belirgin biçimde azaldı. Telefon klavyelerindeki sonraki kelime önerisi ve Siri, Alexa gibi asistanların ilk konuşma tanıma modelleri de uzun süre LSTM'lerle çalıştı. Bugün metinde yerlerini büyük ölçüde [Transformer](#transformer)'lar aldı.

## RNN hücresi

$$h_t = \tanh(W_x x_t + W_h h_{t-1} + b), \qquad \hat y_t = W_y h_t$$

- $h_t$: $t$ adımındaki gizli durum (hafıza); $\hat y_t$: o adımın çıktısı; $b$: bias.
- $W_x$: girdiye, $W_h$: önceki hafızaya, $W_y$: çıktıya verilen ağırlıklar. Aynı ağırlıklar her adımda tekrar kullanılır.

$x_t$ o adımın girdisi, $h_{t-1}$ önceki adımdan gelen hafıza. $\tanh$ değerleri −1 ile 1 arasında tutar.

### Açılmış (unrolled) hâli

Döngüyü zamana yayınca RNN, her katmanı aynı ağırlıkları paylaşan **derin bir ağ** gibi görünür:

```mermaid
flowchart LR
  X1[x1] --> H1[h1]
  X2[x2] --> H2[h2]
  X3[x3] --> H3[h3]
  X4[x4] --> H4[h4]
  H0[h0 = 0] --> H1 --> H2 --> H3 --> H4 --> Y[ŷ]
```

### Çözümlü örnek

Tek sayılık bir RNN: $w_x = 0{,}5$, $w_h = 0{,}8$, $b = 0$, $h_0 = 0$. Girdi dizisi $x = (1,\ 0,\ 0,\ 2)$.

| $t$ | $x_t$ | Hesap | $h_t$ |
|---|---|---|---|
| 1 | 1 | $\tanh(0{,}5 \cdot 1 + 0{,}8 \cdot 0)$ | **0,462** |
| 2 | 0 | $\tanh(0 + 0{,}8 \cdot 0{,}462) = \tanh(0{,}370)$ | **0,354** |
| 3 | 0 | $\tanh(0{,}8 \cdot 0{,}354) = \tanh(0{,}283)$ | **0,276** |
| 4 | 2 | $\tanh(0{,}5 \cdot 2 + 0{,}8 \cdot 0{,}276) = \tanh(1{,}221)$ | **0,840** |

1. adımdaki "1" sinyali, girdi gelmeyen adımlarda her seferinde yaklaşık 0,8 ile çarpılıp **soluyor** (0,462 → 0,354 → 0,276). 4. adımdaki yeni girdi önceki hafızanın üstüne ekleniyor. RNN'in hafızası budur: geçmişin üstel olarak sönümlenen bir özeti.

## Backpropagation through time (BPTT)

Eğitim, açılmış ağda normal [backpropagation](#backprop)'tır; adı BPTT. Son adımdaki hatanın ilk adıma ulaşması için gradient her adımda bir kez daha çarpılır:

$$\frac{\partial h_T}{\partial h_1} = \prod_{t=2}^{T} w_h \cdot \tanh'(\cdot) = \prod_{t=2}^{T} w_h (1 - h_t^2)$$

- $T$: dizinin uzunluğu; $w_h$: hafızanın kendine bağlanan ağırlığı; $\tanh'$: tanh'ın türevi, $1 - h_t^2$.
- Her çarpan 1'den küçükse çarpım hızla sıfıra iner (vanishing gradient), büyükse patlar.

Yukarıdaki örnekte $\partial h_4 / \partial h_1 = 0{,}8 (1 - 0{,}354^2) \cdot 0{,}8 (1 - 0{,}276^2) \cdot 0{,}8 (1 - 0{,}840^2) = $ **0,122**. Sadece 3 adımda gradient 8'e bölündü.

Bu, [Normalizasyon](#normalizasyon) sayfasındaki derin ağ sorununun ta kendisi, ama burada "katman sayısı" dizinin uzunluğu:

- $w_h \cdot \tanh' < 1$ ise **vanishing**: $0{,}8^{50} \approx 0{,}000014$. 50 adım önceki bir kelimeden öğrenme sinyali gelmez.
- $w_h > 1$ ve doyma yoksa **exploding**: $1{,}2^{50} \approx 9.100$. Çözüm: gradient clipping.

Pratik sonuç: basit bir RNN yaklaşık 10-20 adımdan uzun bağımlılıkları öğrenemez. "Fransa'da doğdum, ... (40 kelime) ... akıcı **Fransızca** konuşurum" cümlesinde son kelimeyi tahmin etmek için gereken bilgi çok geride kalır.

**Truncated BPTT:** çok uzun dizilerde gradient sadece son $k$ adım (ör. 100) boyunca geri yayılır; ileri geçişte gizli durum yine taşınır.

<!-- sim -->

## LSTM: kapılı hafıza

**Long Short-Term Memory** (1997) ikinci bir durum ekler: **hücre durumu (cell state)** $c_t$. Bu bir "konveyör bant" gibi adımdan adıma akar ve üç **kapı** (gate) neyin silineceğine, neyin ekleneceğine ve neyin dışarı verileceğine karar verir. Her kapı 0 ile 1 arasında bir sigmoid çıktısıdır: 0 "kapalı", 1 "tamamen açık".

$$\begin{aligned}
f_t &= \sigma(W_f [h_{t-1}, x_t] + b_f) && \text{forget gate: eski hafızanın ne kadarı kalsın?}\\
i_t &= \sigma(W_i [h_{t-1}, x_t] + b_i) && \text{input gate: yeni bilginin ne kadarı girsin?}\\
g_t &= \tanh(W_g [h_{t-1}, x_t] + b_g) && \text{aday yeni bilgi}\\
o_t &= \sigma(W_o [h_{t-1}, x_t] + b_o) && \text{output gate: hafızanın ne kadarı dışarı verilsin?}\\
c_t &= f_t \odot c_{t-1} + i_t \odot g_t\\
h_t &= o_t \odot \tanh(c_t)
\end{aligned}$$

- $\sigma$: sigmoid, 0 ile 1 arasında bir "ne kadar açık" değeri verir; $W$ ve $b$: her kapının kendi ağırlıkları ve bias'ı.
- $[h_{t-1}, x_t]$: önceki gizli durum ile yeni girdinin yan yana konmuş hali; $\odot$: eleman eleman çarpım.
- $c_t$: hücre durumu (uzun hafıza); $h_t$: gizli durum (o adımın çıktısı).

**Çözümlü örnek:** $c_{t-1} = 2$, $f_t = 0{,}9$, $i_t = 0{,}1$, $g_t = 0{,}5$, $o_t = 0{,}6$.

- $c_t = 0{,}9 \times 2 + 0{,}1 \times 0{,}5 = $ **1,85**: eski hafızanın %90'ı korundu, yeni bilgiden azıcık eklendi.
- $h_t = 0{,}6 \times \tanh(1{,}85) = 0{,}6 \times 0{,}952 = $ **0,571**.

**Neden vanishing'i çözüyor?** Hücre durumu **toplama** ile güncellenir. Gradient bu yoldan geri giderken her adımda sadece $f_t$ ile çarpılır (tanh türevi ya da ağırlık matrisi yok):

$$\frac{\partial c_T}{\partial c_t} \approx \prod f_k$$

Forget gate 0,98 civarındaysa 50 adımda $0{,}98^{50} = $ **0,36**: sade RNN'deki 0,000014'e karşı. Model bir bilgiyi tutmak isterse forget gate'i 1'e yakın, input gate'i 0'a yakın tutmayı öğrenir. Bu yüzden forget gate'in bias'ı genelde 1 ile başlatılır (başta "hatırla" varsayılanı). Bu, [residual bağlantılar](#normalizasyon)la aynı fikir: gradient için toplama üzerinden bir otoyol.

### GRU

**Gated Recurrent Unit** (2014) LSTM'i sadeleştirir: hücre durumu ile gizli durumu birleştirir, iki kapı kullanır:

$$z_t = \sigma(\cdot), \quad r_t = \sigma(\cdot), \quad \tilde h_t = \tanh(W [r_t \odot h_{t-1}, x_t]), \quad h_t = (1 - z_t) \odot h_{t-1} + z_t \odot \tilde h_t$$

- $z_t$: update gate, eski hafızanın ne kadar yenisiyle değişeceği; $r_t$: reset gate, aday hesaplanırken eski hafızanın ne kadarının kullanılacağı.
- $\tilde h_t$: aday yeni hafıza; $h_t$: eskisi ile adayın $z_t$ oranında karışımı.

Update gate $z_t$ hem "unut" hem "ekle" rolünü üstlenir. Daha az parametre, çoğu görevde LSTM'e yakın sonuç.

**Parametre sayıları** (girdi 64, gizli 128, tek bias ile): RNN $128 \times (64 + 128) + 128 = 24.704$; GRU 3 katı **74.112**; LSTM 4 katı **98.816**. (PyTorch her kapı için iki bias tuttuğundan sayıları biraz daha fazla gösterir.)

## Dizi görevlerinin şekilleri

| Şekil | Ne yapar? | Örnek |
|---|---|---|
| **Many-to-one** | Bütün diziyi okur, sonda tek çıktı | Yorumun duygu analizi; işlem dizisinden churn tahmini |
| **One-to-many** | Tek girdiden bir dizi üretir | Bir görüntüden açıklama cümlesi yazmak |
| **Many-to-many (hizalı)** | Her adıma bir çıktı | Her kelimeye tür etiketi (isim, fiil); her saniyeye konuşmacı etiketi |
| **Seq2seq (encoder-decoder)** | Bir diziyi okuyup farklı uzunlukta başka bir dizi üretir | Çeviri, özetleme |

**Seq2seq ve darboğaz:** klasik encoder-decoder'da encoder bütün cümleyi tek bir vektöre ($h_T$) sıkıştırır, decoder sadece onu görür. 50 kelimelik bir cümleyi tek bir 512 sayılık vektöre sığdırmak zordur; uzun cümlelerde çeviri kalitesi düşer. 2014'te önerilen **attention**, decoder'ın her adımda encoder'ın **tüm** gizli durumlarına bakıp en ilgili olanlara ağırlık vermesini sağladı. 2017'de bu fikir tek başına yeterli görüldü ve tekrarlama tamamen atıldı: [Transformer](#transformer).

**Teacher forcing:** decoder'ı eğitirken her adımda, modelin kendi önceki tahmini yerine **gerçek** önceki kelimeyi girdi olarak vermek. Eğitimi hızlandırır; tahminde ise model kendi çıktılarıyla devam etmek zorundadır.

## Pratik varyantlar

- **Bidirectional:** diziyi bir RNN soldan sağa, bir başkası sağdan sola okur; çıktılar birleştirilir. Bir kelimenin anlamı sonraki kelimelere de bağlıysa (etiketleme) faydalı. Gerçek zamanlı tahminde kullanılamaz (gelecek henüz yok).
- **Stacked (çok katmanlı):** bir RNN'in çıktı dizisi bir sonrakinin girdisi olur; 2-4 katman yaygın.
- **Değişken uzunluk:** batch'teki diziler en uzununa kadar sıfırla **doldurulur (padding)**; `pack_padded_sequence` ile doldurulmuş adımlar hesaplamaya katılmaz.
- **Zaman serisi tahmini:** LSTM kullanılabilir ama birçok tablo/zaman serisi probleminde lag özellikleriyle gradient boosting ya da klasik modeller ([ARIMA](#arima), [ML ile zaman serisi](#ts-ml)) daha basit ve çoğu zaman daha iyidir. Önce basit referans modeli kur.

**Bugün RNN'ler nerede?** Metinde Transformer'lar baskın: paralel eğitilebilirler (RNN adım adım ilerlemek zorunda) ve uzun bağımlılıkları doğrudan görürler. RNN'ler küçük, hafif, akış hâlinde (streaming) çalışan modellerde ve cihaz üzerinde hâlâ kullanılır. Mamba gibi yeni **state-space** modeller, RNN'in "sabit boyutlu durum taşıma" fikrini Transformer düzeyinde ölçeklenebilir hâle getirmeye çalışıyor.

## Python

```python
import torch, torch.nn as nn

# Elle: tek sayılık RNN
h, hs = torch.tensor(0.), []
for x in [1., 0., 0., 2.]:
    h = torch.tanh(0.5 * x + 0.8 * h); hs.append(round(h.item(), 3))
hs                                              # [0.462, 0.354, 0.276, 0.84]

# Many-to-one LSTM sınıflandırıcı (ör. işlem dizisinden churn)
class SeqClassifier(nn.Module):
    def __init__(self, n_feat, hidden=64, n_layers=2):
        super().__init__()
        self.lstm = nn.LSTM(n_feat, hidden, num_layers=n_layers, batch_first=True, dropout=0.2)
        self.head = nn.Linear(hidden, 1)
    def forward(self, x, lengths):
        packed = nn.utils.rnn.pack_padded_sequence(x, lengths, batch_first=True, enforce_sorted=False)
        _, (h_n, c_n) = self.lstm(packed)        # h_n: (katman, batch, hidden)
        return self.head(h_n[-1]).squeeze(-1)     # son katmanın son gizli durumu → logit

model = SeqClassifier(n_feat=5)
x = torch.randn(8, 12, 5)                         # 8 müşteri, en fazla 12 ay, 5 özellik
lengths = torch.tensor([12, 12, 9, 7, 12, 4, 10, 12])
logits = model(x, lengths)
loss = nn.BCEWithLogitsLoss()(logits, torch.randint(0, 2, (8,)).float())
loss.backward()
nn.utils.clip_grad_norm_(model.parameters(), 1.0)  # RNN'lerde standart

sum(p.numel() for p in nn.LSTM(64, 128).parameters())   # 99.328 (iki bias ile)
sum(p.numel() for p in nn.GRU(64, 128).parameters())    # 74.496
```

## Sık yapılan hatalar

- **Gradient clipping'siz eğitim:** RNN'lerde exploding gradient sık görülür; loss bir anda NaN olur.
- **Padding'i hesaba katmamak:** doldurulmuş sıfırlar son gizli durumu bozar; `pack_padded_sequence` ya da maske kullan.
- **Zaman serisinde rastgele train/test bölmek:** gelecek geçmişe sızar ([Zaman serisi backtest](#ts-backtest)).
- **Gerçek zamanlı tahminde bidirectional model:** geleceği gören model canlıda çalışmaz.
- **`batch_first` karışıklığı:** PyTorch RNN'leri varsayılan olarak (zaman, batch, özellik) bekler.
- **Basit referans model kurmadan LSTM'e atlamak:** tablo ve kısa zaman serilerinde gradient boosting çoğu zaman daha iyidir.

## Kendini test et

<details><summary><b>1. $w_x = 1$, $w_h = 0{,}5$, $h_0 = 0$, girdi $(2, 0, 0)$. $h_1$, $h_2$, $h_3$ nedir?</b></summary>

$h_1 = \tanh(2) = 0{,}964$; $h_2 = \tanh(0{,}5 \times 0{,}964) = \tanh(0{,}482) = 0{,}448$; $h_3 = \tanh(0{,}224) = 0{,}220$. Sinyal her adımda yaklaşık yarıya iniyor.
</details>

<details><summary><b>2. Bir RNN'de her adımın yerel gradient çarpanı yaklaşık 0,7. 20 adım önceki girdiye ulaşan gradient ne kadardır? Forget gate'i 0,95 olan bir LSTM'in hücre yolunda?</b></summary>

RNN: $0{,}7^{20} \approx$ **0,0008**. LSTM: $0{,}95^{20} \approx$ **0,36**: yaklaşık 450 kat daha güçlü.
</details>

<details><summary><b>3. LSTM: $c_{t-1} = 1$, $f = 0{,}2$, $i = 0{,}9$, $g = -0{,}8$, $o = 1$. $c_t$ ve $h_t$?</b></summary>

$c_t = 0{,}2 \times 1 + 0{,}9 \times (-0{,}8) = 0{,}2 - 0{,}72 = $ **−0,52**. $h_t = \tanh(-0{,}52) = $ **−0,478**. Forget gate düşük olduğu için eski hafıza büyük ölçüde silindi ve yeni bilgi baskın oldu.
</details>

<details><summary><b>4. Aşağıdaki görevlerin şekli nedir: (a) bir e-postanın spam olup olmadığı, (b) Türkçeden İngilizceye çeviri, (c) bir ses kaydında her 10 ms için "konuşma var mı?"</b></summary>

(a) **Many-to-one**. (b) **Seq2seq** (girdi ve çıktı uzunlukları farklı). (c) **Many-to-many hizalı** (her adıma bir çıktı).
</details>

<details><summary><b>5. Klasik encoder-decoder çevirisinde uzun cümlelerin kalitesi neden düşer ve attention bunu nasıl çözer?</b></summary>

Encoder bütün cümleyi tek bir sabit boyutlu vektöre sıkıştırır; uzun cümlede bilginin bir kısmı kaybolur (darboğaz). Attention, decoder'ın her adımda encoder'ın tüm adımlardaki gizli durumlarına bakıp o an çevirdiği kelimeyle en ilgili olanlara daha çok ağırlık vermesini sağlar. Böylece bilgi tek vektöre sıkışmaz.
</details>

## Bu konu neden var?

[RNN](#rnn)'ler diziyi adım adım okur. Bu üç sorun doğurur:

1. **Yavaş:** 100. kelimeyi işlemek için önce 99'unu bitirmek gerekir; GPU'nun paralel gücü boşa gider.
2. **Uzak bağlantılar zor:** 50 kelime önceki bir bilgi 50 adım boyunca taşınmak zorundadır ve yolda solar.
3. **Darboğaz:** encoder-decoder'da bütün cümle tek bir vektöre sıkışır.

2017'deki "Attention Is All You Need" makalesi tekrarlamayı tamamen attı: her kelime, cümledeki **bütün** kelimelere **tek adımda** doğrudan bakar ve hangilerinin kendisi için önemli olduğuna karar verir. Buna **self-attention** denir. Bütün kelimeler aynı anda işlenir, bu yüzden eğitim dev ölçüde paralelleşir. Bugünkü büyük dil modellerinin hepsi bu mimarinin üstüne kurulu.

> **Gerçek hayatta:** ChatGPT, Claude ve Gemini decoder-only Transformer'lardır. Google 2019'da arama sorgularını anlamak için BERT'i kullanmaya başladı ve bunu son beş yılın en büyük arama iyileştirmesi olarak duyurdu. DeepL ve Google Translate çeviride, GitHub Copilot kod tamamlamada, AlphaFold 2 protein yapısı tahmininde attention tabanlı modeller kullanır.

## Self-attention: sezgi

İki cümle:

- "Hayvan sokağı geçmedi çünkü **o** çok yorgundu." → "o" = hayvan.
- "Hayvan sokağı geçmedi çünkü **o** çok genişti." → "o" = sokak.

"o" kelimesinin anlamı, cümledeki **diğer** kelimelere bağlı. Self-attention her kelimeye şunu sorma imkânı verir: "Benim anlamımı netleştirmek için bu cümlede kime bakmalıyım?" Bunun için her kelimeden üç vektör üretilir:

| Vektör | Sezgi | Kütüphane benzetmesi |
|---|---|---|
| **Query** ($q$) | Ne arıyorum? | Arama kutusuna yazdığın soru |
| **Key** ($k$) | Ben neyim, kim beni bulmalı? | Her kitabın sırtındaki etiket |
| **Value** ($v$) | Bulunursam ne veririm? | Kitabın içeriği |

Bir kelimenin query'si her kelimenin key'iyle karşılaştırılır (nokta çarpım); benzerlik büyükse o kelimenin value'sundan daha çok alınır. Sonuç: kelimenin bağlamla zenginleşmiş yeni temsili.

$$\text{Attention}(Q, K, V) = \text{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right) V$$

- $Q$ (query): "ne arıyorum?"; $K$ (key): "bende ne var?"; $V$ (value): "seçilirsem ne veririm?". Her kelime için bir satır.
- $QK^\top$: her kelime çiftinin benzerlik puanı; $d_k$: key vektörlerinin boyutu. $\sqrt{d_k}$'ya bölmek puanların aşırı büyümesini önler.

$Q = XW_Q$, $K = XW_K$, $V = XW_V$: $X$ kelimelerin embedding'leri, üç $W$ matrisi öğrenilen ağırlıklar.

## Elle self-attention: "kedi süt içti"

Üç kelime, $d_k = 2$. Öğrenilmiş matrislerden çıkan query, key ve value vektörleri şöyle olsun (value'ların 3 boyutunu "özne bilgisi", "nesne bilgisi", "eylem bilgisi" diye okuyabilirsin):

| Kelime | Query $q$ | Key $k$ | Value $v$ |
|---|---|---|---|
| kedi | (0, 2) | (1, 0) | (1, 0, 0) |
| süt | (0, 2) | (1, 0) | (0, 1, 0) |
| içti | (2, 0) | (0, 1) | (0, 0, 1) |

Sezgi: isimlerin query'si "bir eylem arıyorum" yönünde (ikinci boyut), fiilin query'si "isim arıyorum" yönünde (birinci boyut).

**1. Skorlar** $QK^\top$ (satır: soran, sütun: bakılan):

| | kedi | süt | içti |
|---|---|---|---|
| **kedi** | $0 \cdot 1 + 2 \cdot 0 = 0$ | 0 | $0 \cdot 0 + 2 \cdot 1 = 2$ |
| **süt** | 0 | 0 | 2 |
| **içti** | $2 \cdot 1 + 0 = 2$ | 2 | 0 |

**2. Ölçekle:** $\sqrt{d_k} = \sqrt 2 = 1{,}414$'e böl: 2 → **1,414**, 0 → 0.

**3. Softmax** (her satır ayrı): kedi satırı $(0;\ 0;\ 1{,}414)$ → $e^0 = 1$, $1$, $e^{1{,}414} = 4{,}11$; toplam 6,11 → **(0,164; 0,164; 0,673)**. İçti satırı $(1{,}414;\ 1{,}414;\ 0)$ → $(4{,}11;\ 4{,}11;\ 1)$, toplam 9,23 → **(0,446; 0,446; 0,108)**.

**4. Çıktı** = ağırlıklarla value'ların ortalaması:

- **içti:** $0{,}446 \cdot (1,0,0) + 0{,}446 \cdot (0,1,0) + 0{,}108 \cdot (0,0,1) = $ **(0,446; 0,446; 0,108)**. Fiilin yeni temsili artık "kim" ve "ne" bilgisini taşıyor: kediyi ve sütü.
- **kedi:** **(0,164; 0,164; 0,673)**: ağırlıklı olarak eylem bilgisi. Kedi artık "içen" bir kedi.

Gerçek modelde $d_k = 64$ ya da 128'dir ve bu hesap her katmanda, her kelime için, binlerce boyutta yapılır, ama işlem tam olarak bu.

### Neden $\sqrt{d_k}$'ya bölüyoruz?

Query ve key'in her elemanı ortalama 0, varyans 1 ise nokta çarpımlarının varyansı $d_k$'dır. $d_k = 64$'te skorların standart sapması 8 olur. Skorlar (8; 0) ise softmax $(0{,}9997;\ 0{,}0003)$ verir: neredeyse sert bir seçim, gradient'i de neredeyse sıfır ([Activation ve loss](#aktivasyon-loss)). $\sqrt{64} = 8$'e bölünce skorlar (1; 0), softmax **(0,731; 0,269)**: öğrenilebilir, yumuşak bir dağılım.

<!-- sim -->

## Pozisyon bilgisi

Yukarıdaki hesapta kelimelerin sırası hiç kullanılmadı. "Süt kedi içti" yazsaydık her kelimenin çıktısı **aynı** kalırdı, sadece sıraları değişirdi. Self-attention tek başına bir **kelime torbası** gibi davranır. Sırayı modele anlatmak için her kelimenin embedding'ine konumunu kodlayan bir vektör eklenir.

**Sinüs-kosinüs kodlaması** (orijinal Transformer):

$$PE_{(pos,\ 2i)} = \sin\!\left(\frac{pos}{10000^{2i/d}}\right), \qquad PE_{(pos,\ 2i+1)} = \cos\!\left(\frac{pos}{10000^{2i/d}}\right)$$

- $pos$: kelimenin cümledeki sırası (0, 1, 2, ...); $d$: embedding boyutu; $i$: embedding içindeki boyut çiftinin numarası.
- Çift boyutlar sinüs, tek boyutlar kosinüs alır; $10000^{2i/d}$, her boyut çiftine farklı bir dalga boyu verir.

**Örnek:** $d = 4$, 1. konum: $(\sin 1;\ \cos 1;\ \sin 0{,}01;\ \cos 0{,}01) = $ **(0,841; 0,540; 0,010; 1,000)**. İlk boyutlar hızlı salınır (yakın konumları ayırır), son boyutlar yavaş salınır (uzak konumları ayırır); saatin saniye ve akrep kolları gibi.

Alternatifler: **öğrenilen pozisyon embedding'leri** (BERT, GPT-2: her konum için ayrı bir öğrenilen vektör; en fazla 512 ya da 1.024 konum) ve modern LLM'lerde **RoPE** (query ve key'i konuma göre döndürerek göreli konumu doğrudan skora katar).

## Multi-head attention

Tek bir attention bir tür ilişkiye odaklanır. Ama bir kelimenin aynı anda birçok ilişkisi vardır: zamirin gösterdiği isim, fiilin öznesi, yan yana duran kelime, aynı cümlede geçen sayı... **Multi-head attention** aynı işlemi $h$ kez, her biri kendi $W_Q, W_K, W_V$ matrisleriyle paralel yapar, sonuçları yan yana koyup bir $W_O$ ile karıştırır:

$$\text{MultiHead}(X) = \text{Concat}(\text{head}_1, \ldots, \text{head}_h)\, W_O$$

- $\text{head}_1, \ldots, \text{head}_h$: kendi $W_Q$, $W_K$, $W_V$ ağırlıklarıyla ayrı ayrı çalışan $h$ tane attention.
- $\text{Concat}$: head çıktılarını yan yana eklemek; $W_O$: birleşik sonucu tekrar $d_{\text{model}}$ boyutuna indiren ağırlık matrisi.

BERT-base'de $d_{\text{model}} = 768$, $h = 12$ head, her head $768 / 12 = 64$ boyutlu. Eğitilmiş modellerde bazı head'lerin zamirleri isimlere bağladığı, bazılarının bir sonraki kelimeye baktığı, bazılarının sözdizimini izlediği görülür.

## Transformer bloğu

Bir blok iki alt katmandan oluşur; her biri [LayerNorm ve residual](#normalizasyon) ile sarılıdır:

$$x \leftarrow x + \text{MultiHead}(\text{LN}(x)), \qquad x \leftarrow x + \text{FFN}(\text{LN}(x))$$

**FFN** her kelimeye ayrı ayrı uygulanan küçük bir MLP'dir: $d \to 4d \to d$, arada GELU. Attention kelimeler arasında bilgi taşır, FFN her kelimenin üstünde "düşünür".

**Parametre sayısı (blok başına):** attention'da 4 tane $d \times d$ matris ($W_Q, W_K, W_V, W_O$): $4d^2$. FFN'de $d \times 4d$ ve $4d \times d$: $8d^2$. Toplam yaklaşık **$12d^2$**. BERT-base için $d = 768$: blok başına 7,08 milyon, 12 blok **84,9 milyon**; buna 30.522 kelimelik sözlüğün embedding'leri ($30.522 \times 768 = 23{,}4$ milyon) ve 512 pozisyon embedding'i (0,4 milyon) eklenince ≈ **109 milyon**. BERT-base'in bilinen boyutu 110 milyon: hesap tutuyor.

## Encoder-decoder mimarisi

Orijinal Transformer çeviri için tasarlandı ve iki parçası vardı:

```mermaid
flowchart LR
  subgraph Encoder["Encoder × N"]
    E1[Self-attention<br/>her yöne bakar] --> E2[FFN]
  end
  subgraph Decoder["Decoder × N"]
    D1[Masked self-attention<br/>sadece geçmişe bakar] --> D2[Cross-attention<br/>Q: decoder, K,V: encoder] --> D3[FFN]
  end
  S[Kaynak cümle] --> Encoder
  Encoder -- K, V --> D2
  T[Şimdiye kadar üretilen kelimeler] --> Decoder
  Decoder --> O[Sonraki kelimenin olasılıkları]
```

- **Encoder:** kaynak cümleyi okur; her kelime hem soluna hem sağına bakar (çift yönlü).
- **Decoder:** hedef cümleyi kelime kelime üretir. Üç alt katmanı var:
  - **Masked self-attention:** üretilen kelimeler sadece kendilerinden önceki kelimelere bakar. Gelecekteki kelimelerin skoru $-\infty$ yapılır, softmax sonrası ağırlıkları 0 olur. "kedi süt içti" örneğinde maske ile **kedi** satırı $(1;\ 0;\ 0)$ olur (sadece kendine bakabilir), **süt** satırı $(0{,}5;\ 0{,}5;\ 0)$, **içti** satırı değişmez.
  - **Cross-attention:** query decoder'dan, key ve value encoder'ın çıktısından gelir. "Şu an çevirdiğim kelime için kaynak cümlede nereye bakmalıyım?" RNN'deki darboğazın çözümü budur.
  - **FFN.**

**Üretim (inference)** otoregresiftir: model bir kelime üretir, onu girdiye ekler, bir sonrakini üretir. Önceki kelimelerin key ve value'ları her adımda yeniden hesaplanmasın diye saklanır (**KV cache**).

## Üç aile: BERT, GPT, T5

| | Encoder-only | Decoder-only | Encoder-decoder |
|---|---|---|---|
| **Örnek** | BERT (2018), RoBERTa | GPT ailesi, LLaMA, Claude | T5 (2019), BART |
| **Attention** | Çift yönlü | Causal (sadece geçmiş) | Encoder çift yönlü, decoder causal + cross |
| **Ön eğitim görevi** | Maskelenmiş kelimeyi tahmin (MLM) | Sonraki kelimeyi tahmin | Bozulan aralıkları yeniden üretme |
| **Örnek girdi → hedef** | "kedi [MASK] içti" → süt | "kedi süt" → içti | "kedi ⟨X⟩ içti" → "⟨X⟩ süt" |
| **İyi olduğu işler** | Sınıflandırma, varlık tanıma, embedding, arama | Metin üretme, sohbet, kod | Çeviri, özetleme, girdi → çıktı dönüşümleri |
| **Boyutlar** | BERT-base 110M, large 340M | GPT-2 1,5B, GPT-3 175B | T5-base 220M, T5-11B |

- **BERT:** cümledeki kelimelerin %15'i gizlenir, model iki yöne de bakarak onları tahmin eder. Çıktıları cümleyi derinlemesine "anlayan" temsillerdir; üstüne küçük bir sınıflandırıcı eklenip ince ayar yapılır. Metin üretmek için uygun değildir.
- **GPT:** sadece bir sonraki kelimeyi tahmin etmeyi öğrenir. Bu basit görev yeterince büyük ölçekte çeviri, özetleme, soru cevaplama gibi yetenekleri kendiliğinden ortaya çıkarır. Bugünkü sohbet modellerinin hepsi bu aileden ([LLM'ler](#llm)).
- **T5:** her görevi "metin girer, metin çıkar" biçimine sokar: "translate English to German: ...", "summarize: ...", "sst2 sentence: ...". Tek bir model, tek bir eğitim düzeni.

Pratikte: arama, sınıflandırma ve benzerlik için encoder modelleri (ve onlardan türeyen embedding modelleri) hâlâ ucuz ve güçlüdür; üretim ve genel amaçlı kullanım için decoder-only LLM'ler baskındır.

## Maliyet: $n^2$

Her kelime her kelimeye baktığı için skor matrisi $n \times n$'dir. 1.000 token'lık bir metinde head ve katman başına **1 milyon** skor, 8.000 token'da **64 milyon**. Uzun bağlam pahalıdır. FlashAttention (belleği akıllıca kullanan aynı hesap), kayan pencere attention ve seyrek attention bu maliyeti düşürmek için geliştirildi.

Transformer sadece metin için değil: **Vision Transformer** görüntüyü 16×16 yamalara bölüp her yamayı bir "kelime" gibi işler ([CNN](#cnn)). Ses, protein dizileri ve zaman serileri için de kullanılır.

## Python

```python
import numpy as np

# "kedi süt içti": elle self-attention
Q = np.array([[0, 2], [0, 2], [2, 0.]]); K = np.array([[1, 0], [1, 0], [0, 1.]]); V = np.eye(3)
S = Q @ K.T / np.sqrt(2)
A = np.exp(S) / np.exp(S).sum(1, keepdims=True)
A.round(3)          # [[.164 .164 .673] [.164 .164 .673] [.446 .446 .108]]
(A @ V).round(3)    # çıktılar

# Causal mask
S_mask = S.copy(); S_mask[np.triu_indices(3, 1)] = -np.inf
np.exp(S_mask) / np.exp(S_mask).sum(1, keepdims=True)   # kedi: [1, 0, 0], süt: [.5, .5, 0]

# PyTorch multi-head attention
import torch, torch.nn as nn
mha = nn.MultiheadAttention(embed_dim=768, num_heads=12, batch_first=True)
x = torch.randn(2, 10, 768)                                  # 2 cümle, 10 token
causal = torch.triu(torch.ones(10, 10, dtype=torch.bool), 1)
out, weights = mha(x, x, x, attn_mask=causal)                 # weights: (2, 10, 10)

# Hugging Face: üç aile
from transformers import pipeline
pipeline('fill-mask', model='bert-base-uncased')('The cat drank the [MASK].')
pipeline('text-generation', model='gpt2')('The cat drank', max_new_tokens=10)
pipeline('text2text-generation', model='t5-small')('translate English to German: The cat drank milk.')
```

## Sık yapılan hatalar

- **Padding için attention mask'i vermemek:** model doldurulmuş token'lara da bakar; sonuçlar batch'teki diğer cümlelerin uzunluğuna göre değişir.
- **Metin üretmek için BERT kullanmak:** encoder-only modeller üretim için eğitilmedi.
- **Maksimum uzunluğu unutmak:** BERT 512 token'dan uzununu sessizce keser; uzun dokümanı parçalara böl.
- **Kelime sayısını token sayısı sanmak:** modeller alt-kelime (subword) token'larla çalışır; Türkçe gibi eklemeli dillerde bir kelime birkaç token olabilir.
- **Modelin kendi tokenizer'ı yerine başka bir tokenizer kullanmak:** token kimlikleri uyuşmaz, model anlamsız sonuç verir.
- **Attention ağırlıklarını kesin "açıklama" olarak okumak:** hangi kelimeye bakıldığı ipucu verir ama modelin kararını tek başına açıklamaz.

## Kendini test et

<details><summary><b>1. Query (1, 1); üç key: (2, 0), (0, 2), (−1, −1); $d_k = 2$. Attention ağırlıkları nedir?</b></summary>

Skorlar: $2$, $2$, $-2$; $\sqrt 2$'ye bölünce $1{,}414$; $1{,}414$; $-1{,}414$. Softmax: $e^{1{,}414} = 4{,}11$ (iki kez), $e^{-1{,}414} = 0{,}243$; toplam 8,47. Ağırlıklar **(0,486; 0,486; 0,029)**. Query ters yöndeki key'i neredeyse hiç görmüyor.
</details>

<details><summary><b>2. $d_{\text{model}} = 512$, 8 head. Her head'in boyutu ve bir bloğun yaklaşık parametre sayısı?</b></summary>

Head boyutu $512 / 8 = $ **64**. Blok başına $12 \times 512^2 \approx$ **3,1 milyon** (orijinal Transformer-base).
</details>

<details><summary><b>3. Pozisyon bilgisi olmayan bir Transformer "kedi süt içti" ile "süt kedi içti" cümlelerini ayırt edebilir mi?</b></summary>

**Hayır.** Self-attention sıradan bağımsızdır: iki cümlede her kelimenin attention ağırlıkları ve çıktısı birebir aynıdır, sadece çıktıların sırası değişir. Cümlenin tamamından tek bir özet (örneğin ortalama) alınırsa iki cümle aynı vektörü verir. Bu yüzden embedding'lere pozisyon kodlaması eklenir.
</details>

<details><summary><b>4. Bir e-ticaret sitesindeki ürün yorumlarını "olumlu / olumsuz" diye sınıflandıracaksın. Hangi aileyi seçerdin?</b></summary>

**Encoder-only** (BERT ya da Türkçe için BERTurk gibi bir model) üstüne sınıflandırma katmanı: ucuz, hızlı ve bu iş için güçlü. Az etiketli veri varsa bir LLM'e örneklerle sormak da çalışır ama her tahmin çok daha pahalıdır.
</details>

<details><summary><b>5. 4.000 token'lık bir dokümanda, 32 katman ve katman başına 32 head'li bir modelde kaç attention skoru hesaplanır?</b></summary>

$4.000^2 = 16$ milyon skor, head ve katman başına. $16 \times 10^6 \times 32 \times 32 \approx$ **16,4 milyar** skor. Uzun bağlamın neden pahalı olduğunun sebebi bu.
</details>

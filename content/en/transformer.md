## Why this topic exists

[RNNs](#rnn) read a sequence step by step. That causes three problems:

1. **Slow:** to process word 100 you must first finish the other 99; the GPU's parallel power goes to waste.
2. **Long-range links are hard:** information from 50 words back must be carried through 50 steps and fades on the way.
3. **Bottleneck:** in an encoder-decoder the whole sentence is squeezed into one vector.

The 2017 paper "Attention Is All You Need" dropped recurrence entirely: every word looks directly at **all** the words in the sentence **in a single step** and decides which ones matter to it. This is called **self-attention**. All words are processed at once, so training parallelizes enormously. Every large language model today is built on this architecture.

> **In real life:** ChatGPT, Claude and Gemini are decoder-only Transformers. In 2019 Google started using BERT to understand search queries and announced it as its biggest search improvement in five years. DeepL and Google Translate for translation, GitHub Copilot for code completion and AlphaFold 2 for protein structure prediction all use attention-based models.

## Self-attention: the intuition

Two sentences:

- "The animal didn't cross the street because **it** was too tired." → "it" = the animal.
- "The animal didn't cross the street because **it** was too wide." → "it" = the street.

The meaning of "it" depends on the **other** words in the sentence. Self-attention lets every word ask: "Whom in this sentence should I look at to pin down my meaning?" For this, three vectors are produced from each word:

| Vector | Intuition | Library analogy |
|---|---|---|
| **Query** ($q$) | What am I looking for? | The question you type in the search box |
| **Key** ($k$) | What am I, who should find me? | The label on the spine of each book |
| **Value** ($v$) | What do I hand over if found? | The book's content |

A word's query is compared with every word's key (dot product); the more similar, the more of that word's value is taken. The result: the word's new, context-enriched representation.

$$\text{Attention}(Q, K, V) = \text{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right) V$$

- $Q$ (query): "what am I looking for?"; $K$ (key): "what do I have?"; $V$ (value): "what do I give if chosen?". One row per word.
- $QK^\top$: the similarity score of every word pair; $d_k$: the size of the key vectors. Dividing by $\sqrt{d_k}$ keeps the scores from growing too large.

$Q = XW_Q$, $K = XW_K$, $V = XW_V$: $X$ holds the word embeddings, and the three $W$ matrices are learned weights.

## Self-attention by hand: "cat drank milk"

Three words, $d_k = 2$. Let the query, key and value vectors that come out of the learned matrices be as follows (read the 3 dimensions of the values as "subject info", "verb info", "object info"):

| Word | Query $q$ | Key $k$ | Value $v$ |
|---|---|---|---|
| cat | (0, 2) | (1, 0) | (1, 0, 0) |
| drank | (2, 0) | (0, 1) | (0, 1, 0) |
| milk | (0, 2) | (1, 0) | (0, 0, 1) |

Intuition: the nouns' queries point in the "I'm looking for an action" direction (second dimension), the verb's query in the "I'm looking for nouns" direction (first dimension).

**1. Scores** $QK^\top$ (row: the one asking, column: the one looked at):

| | cat | drank | milk |
|---|---|---|---|
| **cat** | $0 \cdot 1 + 2 \cdot 0 = 0$ | $0 \cdot 0 + 2 \cdot 1 = 2$ | 0 |
| **drank** | $2 \cdot 1 + 0 = 2$ | 0 | 2 |
| **milk** | 0 | 2 | 0 |

**2. Scale:** divide by $\sqrt{d_k} = \sqrt 2 = 1.414$: 2 → **1.414**, 0 → 0.

**3. Softmax** (each row separately): the cat row $(0,\ 1.414,\ 0)$ → $e^0 = 1$, $e^{1.414} = 4.11$, $1$; sum 6.11 → **(0.164, 0.673, 0.164)**. The drank row $(1.414,\ 0,\ 1.414)$ → $(4.11,\ 1,\ 4.11)$, sum 9.23 → **(0.446, 0.108, 0.446)**.

**4. Output** = the average of the values with these weights:

- **drank:** $0.446 \cdot (1,0,0) + 0.108 \cdot (0,1,0) + 0.446 \cdot (0,0,1) = $ **(0.446, 0.108, 0.446)**. The verb's new representation now carries "who" and "what": the cat and the milk.
- **cat:** **(0.164, 0.673, 0.164)**: mostly action information. The cat is now a cat that "drank".

In a real model $d_k$ is 64 or 128 and this computation is done in every layer, for every word, in thousands of dimensions, but the operation is exactly this.

### Why divide by $\sqrt{d_k}$?

If each element of the query and key has mean 0 and variance 1, their dot product has variance $d_k$. With $d_k = 64$ the scores have a standard deviation of 8. Scores of (8, 0) give a softmax of $(0.9997,\ 0.0003)$: nearly a hard choice, with a near-zero gradient too ([Activation and loss](#aktivasyon-loss)). Dividing by $\sqrt{64} = 8$ gives scores of (1, 0) and a softmax of **(0.731, 0.269)**: a soft, learnable distribution.

<!-- sim -->

## Position information

The computation above never used the order of the words. Had we written "milk drank cat", each word's output would stay **the same**; only their order would change. On its own, self-attention behaves like a **bag of words**. To tell the model the order, a vector encoding each word's position is added to its embedding.

**Sine-cosine encoding** (the original Transformer):

$$PE_{(pos,\ 2i)} = \sin\!\left(\frac{pos}{10000^{2i/d}}\right), \qquad PE_{(pos,\ 2i+1)} = \cos\!\left(\frac{pos}{10000^{2i/d}}\right)$$

- $pos$: the word's position in the sentence (0, 1, 2, ...); $d$: the embedding size; $i$: the index of the dimension pair inside the embedding.
- Even dimensions get a sine, odd ones a cosine; $10000^{2i/d}$ gives each dimension pair a different wavelength.

**Example:** $d = 4$, position 1: $(\sin 1,\ \cos 1,\ \sin 0.01,\ \cos 0.01) = $ **(0.841, 0.540, 0.010, 1.000)**. The first dimensions oscillate fast (telling nearby positions apart), the last ones slowly (telling distant positions apart); like the second hand and the hour hand of a clock.

Alternatives: **learned position embeddings** (BERT, GPT-2: a separate learned vector for each position; at most 512 or 1,024 positions) and, in modern LLMs, **RoPE** (rotates queries and keys by position so that relative position enters the score directly).

## Multi-head attention

A single attention focuses on one kind of relationship. But a word has many relationships at once: the noun a pronoun refers to, the subject of a verb, the word right next to it, a number in the same sentence... **Multi-head attention** does the same operation $h$ times in parallel, each with its own $W_Q, W_K, W_V$ matrices, places the results side by side and mixes them with a $W_O$:

$$\text{MultiHead}(X) = \text{Concat}(\text{head}_1, \ldots, \text{head}_h)\, W_O$$

- $\text{head}_1, \ldots, \text{head}_h$: $h$ separate attentions, each with its own $W_Q$, $W_K$, $W_V$ weights.
- $\text{Concat}$: placing the head outputs side by side; $W_O$: the weight matrix that brings the combined result back to size $d_{\text{model}}$.

In BERT-base $d_{\text{model}} = 768$ with $h = 12$ heads, each $768 / 12 = 64$-dimensional. In trained models some heads are seen linking pronouns to nouns, some looking at the next word, some tracking syntax.

## The Transformer block

A block consists of two sublayers, each wrapped in [LayerNorm and a residual](#normalizasyon):

$$x \leftarrow x + \text{MultiHead}(\text{LN}(x)), \qquad x \leftarrow x + \text{FFN}(\text{LN}(x))$$

The **FFN** is a small MLP applied to each word separately: $d \to 4d \to d$, with GELU in between. Attention moves information between words; the FFN "thinks" on top of each word.

**Parameter count (per block):** attention has 4 matrices of $d \times d$ ($W_Q, W_K, W_V, W_O$): $4d^2$. The FFN has $d \times 4d$ and $4d \times d$: $8d^2$. In total about **$12d^2$**. For BERT-base, $d = 768$: 7.08 million per block, **84.9 million** for 12 blocks; add the embeddings of the 30,522-token vocabulary ($30{,}522 \times 768 = 23.4$ million) and 512 position embeddings (0.4 million) and you get ≈ **109 million**. BERT-base's known size is 110 million: the arithmetic checks out.

## The encoder-decoder architecture

The original Transformer was designed for translation and had two parts:

```mermaid
flowchart LR
  subgraph Encoder["Encoder × N"]
    E1[Self-attention<br/>looks both ways] --> E2[FFN]
  end
  subgraph Decoder["Decoder × N"]
    D1[Masked self-attention<br/>looks only at the past] --> D2[Cross-attention<br/>Q: decoder, K,V: encoder] --> D3[FFN]
  end
  S[Source sentence] --> Encoder
  Encoder -- K, V --> D2
  T[Words generated so far] --> Decoder
  Decoder --> O[Probabilities of the next word]
```

- **Encoder:** reads the source sentence; each word looks both left and right (bidirectional).
- **Decoder:** generates the target sentence word by word. It has three sublayers:
  - **Masked self-attention:** generated words look only at the words before them. Future words get a score of $-\infty$ and a weight of 0 after softmax. In the "cat drank milk" example, with the mask the **cat** row becomes $(1,\ 0,\ 0)$ (it can only look at itself), the **drank** row becomes $(0.804,\ 0.196,\ 0)$, and the **milk** row is unchanged.
  - **Cross-attention:** the query comes from the decoder, the keys and values from the encoder's output. "For the word I'm translating now, where should I look in the source sentence?" This is the fix for the RNN bottleneck.
  - **FFN.**

**Generation (inference)** is autoregressive: the model produces a word, appends it to the input and produces the next one. The keys and values of earlier words are stored so they aren't recomputed at every step (the **KV cache**).

## Three families: BERT, GPT, T5

| | Encoder-only | Decoder-only | Encoder-decoder |
|---|---|---|---|
| **Examples** | BERT (2018), RoBERTa | The GPT family, LLaMA, Claude | T5 (2019), BART |
| **Attention** | Bidirectional | Causal (past only) | Encoder bidirectional, decoder causal + cross |
| **Pretraining task** | Predict the masked word (MLM) | Predict the next word | Regenerate corrupted spans |
| **Example input → target** | "cat [MASK] milk" → drank | "cat drank" → milk | "cat ⟨X⟩ milk" → "⟨X⟩ drank" |
| **Good at** | Classification, entity recognition, embeddings, search | Text generation, chat, code | Translation, summarization, input → output transformations |
| **Sizes** | BERT-base 110M, large 340M | GPT-2 1.5B, GPT-3 175B | T5-base 220M, T5-11B |

- **BERT:** 15% of the words in a sentence are hidden and the model predicts them by looking both ways. Its outputs are representations that "understand" the sentence deeply; a small classifier is added on top and fine-tuned. It isn't suited to generating text.
- **GPT:** learns only to predict the next word. At large enough scale, this simple task gives rise to abilities such as translation, summarization and question answering by themselves. Today's chat models all come from this family ([LLMs](#llm)).
- **T5:** casts every task as "text in, text out": "translate English to German: ...", "summarize: ...", "sst2 sentence: ...". One model, one training setup.

In practice: for search, classification and similarity, encoder models (and the embedding models derived from them) are still cheap and strong; for generation and general-purpose use, decoder-only LLMs dominate.

## The cost: $n^2$

Because every word looks at every word, the score matrix is $n \times n$. A 1,000-token text needs **1 million** scores per head per layer, 8,000 tokens **64 million**. Long context is expensive. FlashAttention (the same computation with smarter memory use), sliding-window attention and sparse attention were developed to cut this cost.

The Transformer isn't only for text: the **Vision Transformer** splits an image into 16×16 patches and treats each patch like a "word" ([CNN](#cnn)). It is also used for audio, protein sequences and time series.

## Python

```python
import numpy as np

# "cat drank milk": self-attention by hand
Q = np.array([[0, 2], [2, 0], [0, 2.]]); K = np.array([[1, 0], [0, 1], [1, 0.]]); V = np.eye(3)
S = Q @ K.T / np.sqrt(2)
A = np.exp(S) / np.exp(S).sum(1, keepdims=True)
A.round(3)          # [[.164 .673 .164] [.446 .108 .446] [.164 .673 .164]]
(A @ V).round(3)    # outputs

# Causal mask
S_mask = S.copy(); S_mask[np.triu_indices(3, 1)] = -np.inf
np.exp(S_mask) / np.exp(S_mask).sum(1, keepdims=True)   # cat: [1, 0, 0], drank: [.804, .196, 0]

# PyTorch multi-head attention
import torch, torch.nn as nn
mha = nn.MultiheadAttention(embed_dim=768, num_heads=12, batch_first=True)
x = torch.randn(2, 10, 768)                                  # 2 sentences, 10 tokens
causal = torch.triu(torch.ones(10, 10, dtype=torch.bool), 1)
out, weights = mha(x, x, x, attn_mask=causal)                 # weights: (2, 10, 10)

# Hugging Face: the three families
from transformers import pipeline
pipeline('fill-mask', model='bert-base-uncased')('The cat drank the [MASK].')
pipeline('text-generation', model='gpt2')('The cat drank', max_new_tokens=10)
pipeline('text2text-generation', model='t5-small')('translate English to German: The cat drank milk.')
```

## Common mistakes

- **Not passing an attention mask for padding:** the model also looks at padded tokens; results change with the length of other sentences in the batch.
- **Using BERT to generate text:** encoder-only models weren't trained for generation.
- **Forgetting the maximum length:** BERT silently truncates anything over 512 tokens; split long documents into chunks.
- **Taking word counts for token counts:** models work with subword tokens; in agglutinative languages such as Turkish one word can be several tokens.
- **Using a tokenizer other than the model's own:** token ids don't match and the model returns nonsense.
- **Reading attention weights as a definitive "explanation":** which word is looked at gives a hint, but doesn't explain the model's decision on its own.

## Test yourself

<details><summary><b>1. Query (1, 1); three keys: (2, 0), (0, 2), (−1, −1); $d_k = 2$. What are the attention weights?</b></summary>

Scores: $2$, $2$, $-2$; divided by $\sqrt 2$: $1.414$, $1.414$, $-1.414$. Softmax: $e^{1.414} = 4.11$ (twice), $e^{-1.414} = 0.243$; sum 8.47. Weights **(0.486, 0.486, 0.029)**. The query barely sees the key pointing the opposite way.
</details>

<details><summary><b>2. $d_{\text{model}} = 512$, 8 heads. What is each head's size and the approximate parameter count of a block?</b></summary>

Head size $512 / 8 = $ **64**. Per block $12 \times 512^2 \approx$ **3.1 million** (the original Transformer-base).
</details>

<details><summary><b>3. Can a Transformer without position information tell "cat drank milk" from "milk drank cat"?</b></summary>

**No.** Self-attention is order-independent: in both sentences each word's attention weights and output are identical; only the order of the outputs changes. If a single summary of the whole sentence is taken (an average, say), both sentences give the same vector. That is why position encodings are added to the embeddings.
</details>

<details><summary><b>4. You need to classify product reviews on an e-commerce site as positive / negative. Which family would you pick?</b></summary>

**Encoder-only** (BERT, or a language-specific model such as BERTurk for Turkish) with a classification layer on top: cheap, fast and strong for this job. With very little labeled data, prompting an LLM with examples also works, but each prediction costs far more.
</details>

<details><summary><b>5. How many attention scores are computed for a 4,000-token document in a model with 32 layers and 32 heads per layer?</b></summary>

$4{,}000^2 = 16$ million scores per head per layer. $16 \times 10^6 \times 32 \times 32 \approx$ **16.4 billion** scores. That is why long context is expensive.
</details>

## Why this topic exists

In some data, **order** is the meaning itself:

- "The film was **not good** at all" versus "The film was good, **not** boring at all": similar words, opposite meaning.
- A customer's transaction sequence over the last 12 months: spending that rises and then stops tells a different story from the reverse.
- Speech, sensor signals, DNA sequences, the click path through a website.

An [MLP](#mlp) expects a fixed-size input and doesn't "know" where each piece of the input sits. You can give it a fixed window (the last 10 words), but lengths vary, and the same pattern should be recognized the same way wherever it appears in the sequence.

A **Recurrent Neural Network (RNN)** reads the sequence step by step and carries a summary of what it has read, the **hidden state** $h_t$, to the next step. **The same weights** are used at every step; just as a CNN shares a filter across every location in an image, here the weights are shared across every moment in time.

> **In real life:** in 2016 Google Translate moved from its older phrase-based system to an encoder-decoder model built from 8-layer LSTMs, and translation errors dropped markedly. Next-word suggestions on phone keyboards and the early speech recognition models of assistants such as Siri and Alexa also ran on LSTMs for a long time. Today, for text, [Transformers](#transformer) have largely replaced them.

## The RNN cell

$$h_t = \tanh(W_x x_t + W_h h_{t-1} + b), \qquad \hat y_t = W_y h_t$$

- $h_t$: the hidden state (memory) at step $t$; $\hat y_t$: that step's output; $b$: the bias.
- $W_x$: the weights on the input, $W_h$: on the previous memory, $W_y$: on the output. The same weights are reused at every step.

$x_t$ is that step's input, $h_{t-1}$ the memory coming from the previous step. $\tanh$ keeps values between −1 and 1.

### The unrolled view

Spreading the loop out over time, an RNN looks like a **deep network** whose layers all share the same weights:

```mermaid
flowchart LR
  X1[x1] --> H1[h1]
  X2[x2] --> H2[h2]
  X3[x3] --> H3[h3]
  X4[x4] --> H4[h4]
  H0[h0 = 0] --> H1 --> H2 --> H3 --> H4 --> Y[ŷ]
```

### Worked example

A single-number RNN: $w_x = 0.5$, $w_h = 0.8$, $b = 0$, $h_0 = 0$. Input sequence $x = (1,\ 0,\ 0,\ 2)$.

| $t$ | $x_t$ | Computation | $h_t$ |
|---|---|---|---|
| 1 | 1 | $\tanh(0.5 \cdot 1 + 0.8 \cdot 0)$ | **0.462** |
| 2 | 0 | $\tanh(0 + 0.8 \cdot 0.462) = \tanh(0.370)$ | **0.354** |
| 3 | 0 | $\tanh(0.8 \cdot 0.354) = \tanh(0.283)$ | **0.276** |
| 4 | 2 | $\tanh(0.5 \cdot 2 + 0.8 \cdot 0.276) = \tanh(1.221)$ | **0.840** |

The "1" signal from step 1 is multiplied by about 0.8 at each step with no input and **fades** (0.462 → 0.354 → 0.276). The new input at step 4 is added on top of the old memory. That is an RNN's memory: an exponentially fading summary of the past.

## Backpropagation through time (BPTT)

Training is ordinary [backpropagation](#backprop) on the unrolled network; it's called BPTT. For the error at the last step to reach the first step, the gradient is multiplied once more at every step:

$$\frac{\partial h_T}{\partial h_1} = \prod_{t=2}^{T} w_h \cdot \tanh'(\cdot) = \prod_{t=2}^{T} w_h (1 - h_t^2)$$

- $T$: the length of the sequence; $w_h$: the weight connecting the memory to itself; $\tanh'$: the derivative of tanh, $1 - h_t^2$.
- If every factor is below 1 the product quickly shrinks to zero (vanishing gradient); if above 1 it explodes.

In the example above, $\partial h_4 / \partial h_1 = 0.8 (1 - 0.354^2) \cdot 0.8 (1 - 0.276^2) \cdot 0.8 (1 - 0.840^2) = $ **0.122**. In just 3 steps the gradient was divided by 8.

This is exactly the deep-network problem from the [Normalization](#normalizasyon) page, except that here the "number of layers" is the length of the sequence:

- If $w_h \cdot \tanh' < 1$: **vanishing**: $0.8^{50} \approx 0.000014$. No learning signal arrives from a word 50 steps back.
- If $w_h > 1$ and there is no saturation: **exploding**: $1.2^{50} \approx 9{,}100$. The fix: gradient clipping.

The practical consequence: a plain RNN can't learn dependencies longer than about 10-20 steps. In "I was born in France, ... (40 words) ... I speak fluent **French**", the information needed to predict the last word is too far back.

**Truncated BPTT:** for very long sequences the gradient is propagated back only over the last $k$ steps (e.g. 100); the hidden state is still carried forward in the forward pass.

<!-- sim -->

## LSTM: gated memory

**Long Short-Term Memory** (1997) adds a second state: the **cell state** $c_t$. It flows from step to step like a "conveyor belt", and three **gates** decide what to erase, what to add and what to output. Each gate is a sigmoid output between 0 and 1: 0 "closed", 1 "fully open".

$$\begin{aligned}
f_t &= \sigma(W_f [h_{t-1}, x_t] + b_f) && \text{forget gate: how much old memory to keep?}\\
i_t &= \sigma(W_i [h_{t-1}, x_t] + b_i) && \text{input gate: how much new information to let in?}\\
g_t &= \tanh(W_g [h_{t-1}, x_t] + b_g) && \text{candidate new information}\\
o_t &= \sigma(W_o [h_{t-1}, x_t] + b_o) && \text{output gate: how much memory to output?}\\
c_t &= f_t \odot c_{t-1} + i_t \odot g_t\\
h_t &= o_t \odot \tanh(c_t)
\end{aligned}$$

- $\sigma$: the sigmoid, which gives a "how open" value between 0 and 1; $W$ and $b$: each gate's own weights and bias.
- $[h_{t-1}, x_t]$: the previous hidden state and the new input placed side by side; $\odot$: element-wise product.
- $c_t$: the cell state (long memory); $h_t$: the hidden state (that step's output).

**Worked example:** $c_{t-1} = 2$, $f_t = 0.9$, $i_t = 0.1$, $g_t = 0.5$, $o_t = 0.6$.

- $c_t = 0.9 \times 2 + 0.1 \times 0.5 = $ **1.85**: 90% of the old memory was kept and a little new information was added.
- $h_t = 0.6 \times \tanh(1.85) = 0.6 \times 0.952 = $ **0.571**.

**Why does it fix vanishing?** The cell state is updated by **addition**. Going back along this path, the gradient is multiplied at each step only by $f_t$ (no tanh derivative, no weight matrix):

$$\frac{\partial c_T}{\partial c_t} \approx \prod f_k$$

With a forget gate around 0.98, after 50 steps $0.98^{50} = $ **0.36**, versus 0.000014 in a plain RNN. If the model wants to keep a piece of information, it learns to hold the forget gate near 1 and the input gate near 0. That is why the forget gate's bias is usually initialized to 1 (a "remember" default at the start). It is the same idea as [residual connections](#normalizasyon): a highway for the gradient through addition.

### GRU

The **Gated Recurrent Unit** (2014) simplifies the LSTM: it merges the cell state and the hidden state and uses two gates:

$$z_t = \sigma(\cdot), \quad r_t = \sigma(\cdot), \quad \tilde h_t = \tanh(W [r_t \odot h_{t-1}, x_t]), \quad h_t = (1 - z_t) \odot h_{t-1} + z_t \odot \tilde h_t$$

- $z_t$: the update gate, how much of the old memory is replaced by the new one; $r_t$: the reset gate, how much of the old memory is used when computing the candidate.
- $\tilde h_t$: the candidate new memory; $h_t$: a mix of the old one and the candidate, in proportion $z_t$.

The update gate $z_t$ plays both the "forget" and the "add" role. Fewer parameters, results close to LSTM on most tasks.

**Parameter counts** (input 64, hidden 128, one bias): RNN $128 \times (64 + 128) + 128 = 24{,}704$; GRU 3 times that, **74,112**; LSTM 4 times, **98,816**. (PyTorch keeps two biases per gate, so it reports slightly higher numbers.)

## The shapes of sequence tasks

| Shape | What it does | Example |
|---|---|---|
| **Many-to-one** | Reads the whole sequence, one output at the end | Sentiment of a review; churn prediction from a transaction sequence |
| **One-to-many** | Produces a sequence from a single input | Writing a caption for an image |
| **Many-to-many (aligned)** | One output per step | A part-of-speech tag for every word; a speaker label for every second |
| **Seq2seq (encoder-decoder)** | Reads one sequence and produces another of a different length | Translation, summarization |

**Seq2seq and the bottleneck:** in a classic encoder-decoder, the encoder squeezes the whole sentence into a single vector ($h_T$) and the decoder sees only that. Fitting a 50-word sentence into one 512-number vector is hard; translation quality drops on long sentences. **Attention**, proposed in 2014, lets the decoder look at **all** of the encoder's hidden states at every step and weight the most relevant ones. In 2017 this idea was found to be enough on its own and recurrence was dropped entirely: the [Transformer](#transformer).

**Teacher forcing:** when training the decoder, feeding the **true** previous word at each step instead of the model's own previous prediction. It speeds up training; at prediction time the model has to continue with its own outputs.

## Practical variants

- **Bidirectional:** one RNN reads the sequence left to right, another right to left; their outputs are combined. Useful when a word's meaning depends on what follows too (tagging). Can't be used for real-time prediction (the future isn't there yet).
- **Stacked (multi-layer):** one RNN's output sequence is the next one's input; 2-4 layers are common.
- **Variable lengths:** sequences in a batch are **padded** with zeros up to the longest; with `pack_padded_sequence` the padded steps are left out of the computation.
- **Time series forecasting:** an LSTM can be used, but for many tabular/time series problems gradient boosting with lag features or classical models ([ARIMA](#arima), [ML for time series](#ts-ml)) are simpler and often better. Build a simple baseline first.

**Where are RNNs today?** Transformers dominate text: they can be trained in parallel (an RNN must go step by step) and see long dependencies directly. RNNs are still used in small, lightweight, streaming models and on devices. Newer **state-space** models such as Mamba try to make the RNN idea of "carrying a fixed-size state" scale like a Transformer.

## Python

```python
import torch, torch.nn as nn

# By hand: a single-number RNN
h, hs = torch.tensor(0.), []
for x in [1., 0., 0., 2.]:
    h = torch.tanh(0.5 * x + 0.8 * h); hs.append(round(h.item(), 3))
hs                                              # [0.462, 0.354, 0.276, 0.84]

# A many-to-one LSTM classifier (e.g. churn from a transaction sequence)
class SeqClassifier(nn.Module):
    def __init__(self, n_feat, hidden=64, n_layers=2):
        super().__init__()
        self.lstm = nn.LSTM(n_feat, hidden, num_layers=n_layers, batch_first=True, dropout=0.2)
        self.head = nn.Linear(hidden, 1)
    def forward(self, x, lengths):
        packed = nn.utils.rnn.pack_padded_sequence(x, lengths, batch_first=True, enforce_sorted=False)
        _, (h_n, c_n) = self.lstm(packed)        # h_n: (layers, batch, hidden)
        return self.head(h_n[-1]).squeeze(-1)     # last hidden state of the top layer → logit

model = SeqClassifier(n_feat=5)
x = torch.randn(8, 12, 5)                         # 8 customers, up to 12 months, 5 features
lengths = torch.tensor([12, 12, 9, 7, 12, 4, 10, 12])
logits = model(x, lengths)
loss = nn.BCEWithLogitsLoss()(logits, torch.randint(0, 2, (8,)).float())
loss.backward()
nn.utils.clip_grad_norm_(model.parameters(), 1.0)  # standard for RNNs

sum(p.numel() for p in nn.LSTM(64, 128).parameters())   # 99,328 (with two biases)
sum(p.numel() for p in nn.GRU(64, 128).parameters())    # 74,496
```

## Common mistakes

- **Training without gradient clipping:** exploding gradients are common in RNNs; the loss suddenly turns NaN.
- **Ignoring padding:** padded zeros corrupt the last hidden state; use `pack_padded_sequence` or a mask.
- **A random train/test split on a time series:** the future leaks into the past ([Time series backtesting](#ts-backtest)).
- **A bidirectional model for real-time prediction:** a model that sees the future doesn't work live.
- **`batch_first` confusion:** PyTorch RNNs expect (time, batch, features) by default.
- **Jumping to an LSTM without a simple baseline:** for tabular data and short time series, gradient boosting is often better.

## Test yourself

<details><summary><b>1. $w_x = 1$, $w_h = 0.5$, $h_0 = 0$, input $(2, 0, 0)$. What are $h_1$, $h_2$, $h_3$?</b></summary>

$h_1 = \tanh(2) = 0.964$; $h_2 = \tanh(0.5 \times 0.964) = \tanh(0.482) = 0.448$; $h_3 = \tanh(0.224) = 0.220$. The signal roughly halves at each step.
</details>

<details><summary><b>2. In an RNN each step's local gradient factor is about 0.7. How large is the gradient that reaches the input 20 steps back? And along the cell path of an LSTM with a forget gate of 0.95?</b></summary>

RNN: $0.7^{20} \approx$ **0.0008**. LSTM: $0.95^{20} \approx$ **0.36**: about 450 times stronger.
</details>

<details><summary><b>3. LSTM: $c_{t-1} = 1$, $f = 0.2$, $i = 0.9$, $g = -0.8$, $o = 1$. What are $c_t$ and $h_t$?</b></summary>

$c_t = 0.2 \times 1 + 0.9 \times (-0.8) = 0.2 - 0.72 = $ **−0.52**. $h_t = \tanh(-0.52) = $ **−0.478**. With a low forget gate the old memory was mostly erased and the new information dominated.
</details>

<details><summary><b>4. What shape are these tasks: (a) whether an email is spam, (b) Turkish to English translation, (c) "is anyone speaking?" for every 10 ms of an audio recording?</b></summary>

(a) **Many-to-one**. (b) **Seq2seq** (input and output lengths differ). (c) **Many-to-many aligned** (one output per step).
</details>

<details><summary><b>5. Why does quality drop on long sentences in classic encoder-decoder translation, and how does attention fix it?</b></summary>

The encoder squeezes the whole sentence into a single fixed-size vector; in a long sentence some of the information is lost (the bottleneck). Attention lets the decoder, at every step, look at the encoder's hidden states for all steps and give more weight to those most relevant to the word it is translating. The information no longer has to fit into one vector.
</details>

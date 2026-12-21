## Why does this topic exist?

A **large language model (LLM)** is a [Transformer](#transformer) network with billions of parameters, trained on very large text corpora to predict which piece of text comes next. Everything that looks like question answering, summarising, translating, writing code or chatting is in fact the same single operation repeated hundreds of times: "compute the probability distribution of the next piece and pick a piece from that distribution".

This page treats an LLM not as a black box but as a probability machine that works step by step. We first look at what the model learns (splitting the probability of a text into pieces), then how text is turned into numbers (tokenization and embeddings), then how the probabilities are computed (attention and softmax), and finally we derive exactly what the API parameters we set, namely temperature, top-k, top-p, max tokens, stop and the penalties, do to those probabilities. Understanding these parameters matters in practice: the same model can give a consistent, correct answer to a question with one setting and a scattered, wrong one with another. We will also see that cost, latency and the context limit are all measured in the same unit, the token.

```mermaid
flowchart LR
    A[Text] --> B[Tokenization]
    B --> C[Embedding]
    C --> D[Attention + FFN layers]
    D --> E[Logits for the next token]
    E --> F[Temperature, top-k, top-p]
    F --> G[Pick a token]
    G -->|append to text| D
```

**In short:** an LLM splits text into pieces called tokens, computes at every step the probability distribution of the next token and produces text piece by piece by sampling from that distribution; API parameters change only this sampling step.

## Language model: splitting the probability of a text into pieces

A **language model** is a probability model that assigns a probability to a sequence of tokens. Estimating the probability of a whole sentence directly is impossible, because the number of possible sentences is unbounded and almost no sentence appears twice in the training data. The **chain rule** of probability solves this: the joint probability of a sequence equals the product of the conditional probabilities of each piece given the pieces before it.

$$P(x_1, x_2, \dots, x_n) = \prod_{t=1}^{n} P(x_t \mid x_1, \dots, x_{t-1})$$

**Terms:**
- $x_t$: the $t$-th token of the sequence; it can be a word, part of a word or a punctuation mark.
- $x_1, \dots, x_{t-1}$: all tokens before the $t$-th; this is called the **context**.
- $P(x_t \mid x_{<t})$: the probability that the next token is $x_t$ given the context. This is the only thing an LLM computes at each step.
- $n$: the number of tokens in the sequence.

This equation is not an approximation; it is an exact identity that follows from the definition of probability. The approximation lies in the function that computes the conditional probability. Old n-gram models limited the context to the last one or two words and estimated this function with count tables. An LLM instead feeds the whole context into a neural network, and the network's last layer produces a score for every token in the vocabulary. This approach is called **next-token prediction** or **autoregressive modelling**: the model appends the token it produced to the context and uses it as input at the next step.

### Training: maximum likelihood and cross-entropy

The model is trained to give high probability to the training texts. Writing the parameters as $\theta$, the maximum likelihood principle asks us to maximise the log-probability of the training texts. Thanks to the chain rule the log-probability becomes a sum, and flipping its sign and dividing by the number of tokens gives the loss function every language model uses:

$$\mathcal{L}(\theta) = -\frac{1}{n}\sum_{t=1}^{n} \log P_\theta(x_t \mid x_{<t})$$

**Terms:**
- $\mathcal{L}(\theta)$: the mean **cross-entropy** loss per token; its unit is the "nat" with the natural logarithm and the "bit" with base 2.
- $P_\theta(x_t \mid x_{<t})$: the probability the model gives to the token that actually comes next in the training text. As this probability approaches 1 the loss of that step goes to 0.
- $\theta$: all the weights of the network.

This loss is the sample estimate of the cross-entropy between the true language distribution $p$ and the model distribution $q_\theta$. Since $H(p, q) = H(p) + D_{KL}(p \,\|\, q)$ and $H(p)$ does not depend on the model, minimising the loss means bringing the model's distribution closer to the true one in the sense of [KL divergence](#bilgi-teorisi). During training the model sees the true previous tokens at every position; this is called **teacher forcing**, and the losses of all $n$ positions of a text can be computed in parallel in one forward pass. What makes this possible is the **causal mask**, which lets each token look only at the tokens before it.

### Perplexity

The exponential of the loss is called **perplexity**:

$$\text{PPL} = \exp\big(\mathcal{L}\big) = \Big(\prod_{t=1}^{n} P(x_t \mid x_{<t})\Big)^{-1/n}$$

**Terms:**
- $\text{PPL}$: the inverse of the geometric mean of the probabilities given to the correct tokens. If the model gave the correct token probability $1/k$ at every step, perplexity would be exactly $k$; so it is read as the answer to "between how many equally likely options is the model hesitating at each step, on average?".

**Worked example.** In the three-token sequence "Coffee / before-it-cools / drink" the model gives the correct tokens probabilities 0.2, 0.5 and 0.4 in turn. The probability of the sequence is $0.2 \times 0.5 \times 0.4 = 0.04$. The loss per token is $-(\ln 0.2 + \ln 0.5 + \ln 0.4)/3 = (1.609 + 0.693 + 0.916)/3 = 1.073$ nats. Perplexity is $e^{1.073} = 2.92$: in this sentence the model behaved as if it were choosing between about three equally likely options. The same loss in bits is $1.55$.

Two models can be compared directly by perplexity only if they use the same tokenizer. A tokenizer that splits text into more pieces creates an easier prediction task at each step and lowers per-token perplexity artificially. To compare models with different tokenizers, tokenizer-independent measures such as bits per byte or per-word perplexity are used.

### From pre-training to a chat assistant

A model trained only on next-token prediction is called a **base model**. A base model may produce more questions instead of answering one, because on the internet a question is often followed by other questions. Chat assistants go through two more stages. **Instruction tuning (SFT)** is further training on human-written instruction and answer pairs with the same loss. **Reinforcement learning from human feedback (RLHF)**, or its simpler variant **DPO**, adjusts the model so that, of two answers to the same question, the one people prefer gets higher probability. These stages shape the model's behaviour, its style, its answer format and what it refuses, rather than its knowledge. The facts a model knows come mostly from pre-training; that is why [RAG](#rag) is used when new or company-specific knowledge is needed.

**In short:** the chain rule splits the probability of a text into a product of next-token probabilities; an LLM computes these conditional probabilities with a neural network and is trained to maximise the log-probability it gives to the real tokens, that is, to minimise cross-entropy; perplexity is the exponential of this loss and is read as "how many equally likely options at each step".

## Tokenization: turning text into numbers

A **token** is the smallest unit a language model works with; it can be a whole word, a piece of a word, a suffix, a single letter or a byte. **Tokenization** is the process of splitting raw text into tokens from a fixed vocabulary and mapping each token to an integer id. The vocabulary is built before training and does not change during the model's lifetime.

A word-level vocabulary creates two problems: every word not in the vocabulary (a new name, a typo, the countless suffix combinations of Turkish) becomes an unknown token, and the vocabulary swells to millions of words. A character-level vocabulary has no unknown words, but sequences become very long, and because attention cost grows with the square of the length, computation gets expensive. **Subword tokenization** sits between the two: frequent words become one token, rare words become a few pieces.

### The BPE algorithm

**Byte Pair Encoding (BPE)** is a greedy algorithm that builds a subword vocabulary by repeatedly merging the two symbols that appear next to each other most often. Sennrich and colleagues (2016) adapted it from a compression algorithm; the GPT family and most current models use a variant of BPE.

1. Split every word into its characters; the initial vocabulary is the single characters (256 byte values in byte-level BPE).
2. Count every word in the corpus with its frequency and compute the total frequency of all adjacent symbol pairs.
3. Merge the most frequent pair into a single new symbol and add this merge rule to the list.
4. Repeat steps 2 and 3 until the desired vocabulary size is reached.

To split a new text, the learned merge rules are applied in the order they were learned.

**Worked example.** The corpus has four Turkish words: "evler" (houses) 7 times, "evde" (at home) 6 times, "işler" (jobs) 3 times and "işle" (process) 2 times.

- At the start the pair frequencies are: e-v 13 (7 + 6), l-e 12 (7 + 3 + 2), e-r 10 (7 + 3), v-l 7, v-d 6, d-e 6, i-ş 5, ş-l 5. The most frequent pair is e-v, so merge 1 is "ev".
- After "ev" is formed, the most frequent pair is l-e with 12, and merge 2 is "le".
- Now "evler" is ev + le + r and "işler" is i + ş + le + r. The pair le-r occurs 7 + 3 = 10 times and merge 3 is "ler".
- Finally the pair ev-ler occurs 7 times and merge 4 is "evler".

After four merges "evler" is one token, "evde" three tokens (ev, d, e) and "işler" three tokens (i, ş, ler). Using no grammar at all, only frequency, the algorithm has found the Turkish plural suffix "-ler" as a separate piece. This shows both the strength and the limit of BPE: it captures frequent building blocks, but which pieces are learned depends entirely on the training corpus.

### Why does Turkish cost more tokens?

Two causes add up. The first is that Turkish is **agglutinative**: a single word such as "yürüyeceğiz" carries the information English says in three words, "we will walk", and the number of possible suffix combinations is so large that most of them cannot enter the vocabulary as single tokens. The second is that the tokenizer's training corpus is mostly English: merge rules are spent on frequent English pieces and Turkish words are split into smaller pieces. Byte-level BPE adds a third effect: letters such as "ş", "ğ" and "ü" take two bytes in UTF-8, so the 11-letter "yürüyeceğiz" is 14 bytes, and a Turkish piece with no entry in the vocabulary may be split into two byte tokens.

The practical consequences are direct. APIs charge per token, the context limit is measured in tokens and generation time is proportional to the number of tokens produced. A Turkish text costs more than its English equivalent, less Turkish text fits in the context window and the answer takes longer to finish. Petrov and colleagues (2023) showed that this gap reaches several times for some languages; for Turkish the ratio depends on the tokenizer, so when planning a budget you have to measure with your own texts. In the Python section below we will see that a BPE trained on a small English-heavy corpus splits Turkish sentences with the same meaning into clearly more pieces.

**In short:** tokenization splits text into pieces from a fixed vocabulary; BPE builds this vocabulary by merging the symbols that most often appear side by side; Turkish needs more tokens for the same content, both because it is agglutinative and because tokenizers are trained mostly on English, and this directly affects cost, latency and how much text fits in the context.

## Embeddings: from tokens to meaning vectors

An **embedding** is a representation that maps every token to a fixed-length vector of real numbers and learns these vectors during training. Technically it is a lookup table: for a vocabulary of $V$ tokens and $d$-dimensional vectors there is a $V \times d$ matrix $E$, and the token with id $i$ is represented by the $i$-th row of this matrix. To predict the next token well, the model learns to give similar vectors to tokens that appear in similar contexts. This is the numerical counterpart of the **distributional hypothesis** in linguistics ("you shall know a word by the company it keeps").

The closeness in meaning of two vectors is usually measured with **cosine similarity**:

$$\cos(a, b) = \frac{a \cdot b}{\lVert a \rVert\, \lVert b \rVert}$$

**Terms:**
- $a \cdot b$: the dot product of the two vectors, the sum of the products of matching components.
- $\lVert a \rVert$: the length (norm) of the vector.
- The result lies between $-1$ and $1$; $1$ means the same direction, $0$ an orthogonal (unrelated) direction. Cosine compares the direction of vectors, not their length.

**Worked example.** Take three-dimensional toy vectors: cat = (0.8, 0.6, 0.1), dog = (0.7, 0.7, 0.2), invoice = (0.1, 0.2, 0.9). The dot product of cat and dog is $0.56 + 0.42 + 0.02 = 1.00$ and their lengths are $1.005$ and $1.010$; the cosine similarity is $0.985$. The dot product of cat and invoice is $0.08 + 0.12 + 0.09 = 0.29$ and the length of invoice is $0.927$; the similarity is only $0.311$. In real models $d$ is a few thousand and individual dimensions have no meaning in human language; meaning lies in where the vectors sit relative to each other.

The input embedding does not depend on context: the Turkish token "yüz" starts with the same vector whether it means the number hundred, a face or swimming. Telling these meanings apart by context is the job of the attention layers above. The output of the last layer does depend on context, and the sentence embeddings used on the [RAG](#rag) page are built from such contextual representations.

**In short:** an embedding turns each token into a learned vector; tokens that appear in similar contexts get nearby vectors and closeness is measured with cosine similarity.

## Attention: gathering information from the context

**Self-attention** is a layer that updates the representation of each token with a weighted average of the representations of the other tokens, where the weights come from compatibility scores between tokens. Each token is turned into three vectors: **Query** (what am I looking for?), **Key** (what do I have?) and **Value** (the information I pass on). The full derivation and a hand-worked example are on the [Transformer](#transformer) page; here we summarise three consequences that matter for LLMs.

$$\text{Attention}(Q, K, V) = \text{softmax}\!\left(\frac{QK^{\top}}{\sqrt{d_k}} + M\right)V$$

**Terms:**
- $Q, K, V$: matrices made of the query, key and value vectors of all tokens ($n \times d_k$).
- $QK^{\top}$: the compatibility scores of every token pair; it is $n \times n$.
- $\sqrt{d_k}$: a scale that keeps the size of the scores independent of the dimension; without it softmax saturates and gradients vanish.
- $M$: the causal mask; it sets to $-\infty$ the scores a token gives to the tokens after it, so it cannot see the future.

The first consequence is cost: since $QK^{\top}$ is $n \times n$, the compute and memory cost of standard attention grows with the square of the context length. The second is the **KV cache**: during generation the key and value vectors of earlier tokens do not change, so they are kept in memory instead of being recomputed at every step. Each new token then only compares its own query with the cache, and a generation step costs linear rather than quadratic time. The price is memory. The cache size per token is:

$$\text{KV memory} = 2 \times L \times d_{\text{model}} \times b \quad \text{(per token)}$$

**Terms:**
- $2$: because both keys and values are stored.
- $L$: the number of layers.
- $d_{\text{model}}$: the hidden size of the model (the total size of all attention heads).
- $b$: the size of one number in bytes; 2 for 16-bit (fp16) numbers.

**Worked example.** A model with 32 layers and $d_{\text{model}} = 4096$ in fp16 needs $2 \times 32 \times 4096 \times 2 = 524\,288$ bytes, exactly 0.5 MiB, of cache per token. A conversation of 8000 tokens alone holds 3.91 GiB of cache. This is why many current models use **grouped-query attention (GQA)**: if, for example, 32 query heads share 8 key-value heads, the cache shrinks to a quarter, about 0.98 GiB. This calculation explains why long contexts are expensive and why providers price long contexts separately.

The third consequence concerns position. Attention on its own carries no order information; position is added with positional encodings (RoPE in most current models). A model may not generalise well to lengths it did not see in training, and in long contexts where the information sits starts to matter; we will see this under "lost in the middle" below.

**In short:** attention lets each token gather weighted information from the other tokens in the context; its cost grows with the square of the context length, and during generation the KV cache brings the computation down to linear but uses a fixed amount of memory per token.

## From logits to probabilities: softmax and temperature

The output of the last Transformer layer is one real number for every token in the vocabulary. These numbers are called **logits**; a logit is a raw score, not yet turned into a probability, that shows how suitable a token is as the next token. Logits are turned into probabilities with the **softmax** function, and the **temperature** is a positive number that all logits are divided by before this conversion:

$$p_i(T) = \frac{\exp(z_i / T)}{\sum_{j=1}^{V} \exp(z_j / T)}$$

**Terms:**
- $z_i$: the logit of the $i$-th token.
- $T$: temperature; $T = 1$ gives exactly the distribution the model was trained on.
- $V$: the number of tokens in the vocabulary (between 30 thousand and 250 thousand in current models).
- $p_i(T)$: the probability that the $i$-th token is picked; it sums to 1 over all tokens.

The cleanest way to see the effect of temperature is to look at the probability ratio of two tokens. The denominators cancel and what remains is:

$$\log \frac{p_i(T)}{p_j(T)} = \frac{z_i - z_j}{T}$$

With the logit difference fixed, the log-ratio grows as $T$ shrinks, so a strong candidate becomes even stronger relative to a weak one. In the limit $T \to 0$ the probability of the highest-logit token goes to 1 and sampling becomes **greedy** selection. In the limit $T \to \infty$ all ratios go to 1 and the distribution approaches the uniform distribution over the whole vocabulary. Temperature never changes the ranking; it only stretches or shrinks the gaps.

Where the formula comes from is also instructive. In statistical physics, among systems with a fixed mean energy the distribution with the largest entropy is the Boltzmann (Gibbs) distribution, with probabilities proportional to $\exp(-E_i / kT)$. If we read a logit as minus an energy, softmax is exactly this distribution, and $T$ is the inverse of the Lagrange multiplier of the expected-logit constraint. So raising the temperature means "giving up some expected score in exchange for more uncertainty (entropy)". The same idea appeared on the [Simulated annealing](#simulated-annealing) page.

**Worked example.** In the context "At the weekend we went for a long … on the beach" five candidate tokens have logits walk 3.0, stroll 2.2, run 1.5, chat 0.8 and sleep −1.0.

| Token | Logit | $T = 1$ | $T = 0.5$ | $T = 2$ |
|---|---|---|---|---|
| walk | 3.0 | 0.555 | 0.791 | 0.383 |
| stroll | 2.2 | 0.249 | 0.160 | 0.257 |
| run | 1.5 | 0.124 | 0.039 | 0.181 |
| chat | 0.8 | 0.062 | 0.010 | 0.127 |
| sleep | −1.0 | 0.010 | 0.000 | 0.052 |
| entropy (bits) | | 1.66 | 0.94 | 2.08 |

For $T = 1$ the values $e^{3.0}, e^{2.2}, \dots$ are added up and each is divided by the total. The ratio of walk to stroll is $e^{0.8} = 2.23$ at $T = 1$ and $e^{1.6} = 4.95$ at $T = 0.5$; as the formula says, halving the temperature doubled the log-ratio. At $T = 2$ the probability of a token that hardly fits the context, sleep, rises from 1% to 5.2%.

**Entropy**, $H = -\sum_i p_i \log_2 p_i$, measures in bits how spread out the distribution is. The value $2^H$ is read as the "effective number of choices" and is the same idea as perplexity: the 1.66 bits of entropy at $T = 1$ correspond to about 3.2 equally likely options.

**In short:** softmax turns logits into probabilities; temperature divides all logits, scales the log-ratio between two tokens by $1/T$ and never changes the ranking; low temperature sharpens the distribution and raises consistency, high temperature flattens it and raises variety.

## Cutting the tail: top-k, top-p and other methods

The probabilities that come after the few high-probability tokens, each tiny but tens of thousands in number, are called the **tail** of the distribution. Each tail token is very unlikely, but their sum is not small, and over a long text the chance of drawing a tail token at some step adds up. A single nonsense token drawn from the tail can spoil the rest of the text, because the model uses that token as context at the next step. Sampling methods therefore cut the tail and renormalise the remaining probabilities to sum to 1.

- **Top-k sampling** keeps the $k$ most probable tokens, sets the others to zero and renormalises (Fan and colleagues, 2018). Its problem is that $k$ is fixed regardless of the context: $k = 40$ is far too many for a question with one right answer, and $k = 3$ far too few for a fairy-tale sentence with many sensible continuations.
- **Top-p (nucleus) sampling** sorts tokens by probability and keeps the smallest set whose cumulative probability is at least $p$ (Holtzman and colleagues, 2020). The number of candidates adapts to the distribution: one or two tokens remain when it is sharp, many when it is flat.
- **Min-p sampling** is a newer method that cuts tokens whose probability is below a fixed fraction (for example 5%) of the most probable token's probability; the threshold adjusts itself to how confident the model is at that step.

Formally, the top-p rule is:

$$V^{(p)} = \text{smallest } S \subseteq V \;\text{ such that }\; \sum_{i \in S} p_i \ge p, \qquad p'_i = \begin{cases} p_i \,/\, \sum_{j \in V^{(p)}} p_j & i \in V^{(p)} \\ 0 & \text{otherwise} \end{cases}$$

**Terms:**
- $V^{(p)}$: the nucleus; the set of tokens, taken in order of probability, whose total probability first reaches $p$.
- $p$: the top-p parameter; 1 cuts nothing, small values cut more aggressively.
- $p'_i$: the renormalised probability after the cut.

**Worked example.** In the beach example the cumulative probabilities at $T = 1$, from largest to smallest, are 0.555, 0.804, 0.928, 0.990, 1.000.

- **Top-k = 2**: walk and stroll remain. Their sum is 0.804; the renormalised probabilities are $0.555/0.804 = 0.69$ and $0.31$.
- **Top-p = 0.9**: the cumulative probability first passes 0.9 at the third token (0.928), so walk, stroll and run remain. The new probabilities are 0.598, 0.269 and 0.133. Drawing 10 000 samples from this distribution gives frequencies 5997, 2704 and 1299, very close to the expected values.
- **Top-p = 0.8**: the cumulative probability passes 0.8 at the second token (0.804), and in this example the result is the same as top-k = 2. In another context, say with ten candidates of similar probability, the same top-p would keep eight or nine.

The order of operations changes the result. Hugging Face's `generate` applies temperature first and then cuts with top-k and top-p; in this order the temperature also affects which tokens enter the nucleus. Some systems cut on the raw probabilities and apply temperature afterwards. Most providers' documentation recommends changing only one of temperature and top-p, because both serve the same goal by different routes and their effects are hard to tell apart when tuned together.

### Why greedy decoding and beam search are not enough

**Greedy decoding** is the deterministic method that picks the most probable token at every step. **Beam search** tracks the $b$ sequences with the highest joint probability at every step and looks for the sequence with the largest total probability. Both work well for tasks close to having one right answer, such as translation and summarisation. For open-ended generation, however, Holtzman and colleagues showed that the most probable sequences do not resemble human text; they are dull and repetitive. One reason is that once a phrase is repeated, the model gives the same phrase higher probability at the next step, and greedy decoding falls into this loop. In human text not every token is the most probable one; people often choose the second or third word. Sampling imitates this variety, and cutting the tail stops sampling from producing nonsense.

### Repetition penalties

**Frequency penalty** and **presence penalty** are parameters that reduce repetition by lowering the logits of tokens that have already been produced. In OpenAI-style APIs each token's logit is updated as:

$$z'_i = z_i - \alpha_{\text{freq}} \cdot c_i - \alpha_{\text{pres}} \cdot \mathbb{1}[c_i > 0]$$

**Terms:**
- $c_i$: how many times the $i$-th token has appeared in the text generated so far.
- $\alpha_{\text{freq}}$: frequency penalty; an extra penalty for each repetition, so the penalty grows with repetition.
- $\alpha_{\text{pres}}$: presence penalty; a one-off fixed penalty if the token appeared at least once. It encourages moving to new topics.
- $\mathbb{1}[\cdot]$: the indicator function, 1 if the condition holds and 0 otherwise.

**Worked example.** In a product description the word "amazing" has already appeared twice and its current logit is 2.5. With frequency penalty 0.5 and presence penalty 0.3 the new logit is $2.5 - 0.5 \times 2 - 0.3 = 1.2$. Hugging Face's `repetition_penalty` works differently: it divides positive logits by a number and multiplies negative logits by it. Because the two methods use different scales, the same numerical value does not give the same effect.

**In short:** top-k keeps a fixed number of candidates and top-p a fixed probability mass, and top-p is usually preferred because it adapts to how sharp the distribution is; in open-ended generation sampling gives more natural text than greedy decoding, and repetition penalties lower the logits of tokens that have already appeared.

## Parameters that limit generation: max tokens, stop and the context window

The **context window** is the largest number of tokens a model can process in a single request, and it applies to the sum of the input tokens and the output tokens to be generated:

$$n_{\text{input}} + n_{\text{output}} \le N_{\text{context}}$$

**Terms:**
- $n_{\text{input}}$: all input tokens, including the system instruction, the conversation history, attached documents and the question.
- $n_{\text{output}}$: the number of tokens the model will generate; its upper bound is set by the **max tokens** parameter.
- $N_{\text{context}}$: the model's context window.

**Max tokens** is the largest number of output tokens a response may contain. When the model reaches this limit it stops, even in the middle of a sentence, and the API returns `length` (or `max_tokens`) as the stop reason. **Stop sequences** are pieces of text that end generation as soon as they are produced and are not included in the response; for example, in a classification task, making the newline character a stop sequence keeps the model from writing an explanation after a one-line label. When the model finishes on its own, the stop reason is `stop` (or `end_turn`). Checking the stop reason on every response prevents half-finished JSON and cut-off answers from being used silently.

**Worked example.** We send a 6500-token contract and a 200-token instruction to a model with a context window of 8192 tokens. At most $8192 - 6700 = 1492$ tokens are left for the output. If max tokens is set to 2000, some APIs reject the request with an error and others silently limit it to the space left. If the contract is in Turkish, remember that it takes more tokens than the same content in English, and that this calculation has to be done with your own tokenizer.

### Lost in the middle

A large context window does not mean that information is used equally well everywhere in it. Liu and colleagues (2023) tested models by moving the document containing the answer to different positions in the context and found that accuracy follows a U-shaped curve: models do well when the relevant information is at the start or the end of the context and clearly worse when it is in the middle. This effect is called **lost in the middle**. It resembles the primacy and recency effects of cognitive psychology, but its cause lies in the structure of the training data: in texts the important information usually sits at the start (title, abstract) or near the end (conclusion, question), and attention learns to weight these positions more.

**In short:** input and output together must fit in the context window; max tokens cuts the output, stop sequences stop at a given text, and the stop reason should be checked on every response; in long contexts the position of information matters and critical information should go at the start or the end.

## API parameters: what to use for which task

| Task | temperature | top-p | Other |
|---|---|---|---|
| Classification, extraction, JSON | 0 or 0.0–0.2 | 1 | stop sequence, structured output, small max tokens |
| Factual Q&A, RAG | 0–0.3 | 1 or 0.9 | instruction to answer from the source |
| Code generation | 0–0.4 | 0.95 | verify with tests |
| Summary, email draft | 0.3–0.7 | 0.9–1 | length limit via max tokens |
| Creative writing, brainstorming | 0.8–1.2 | 0.9–0.95 | presence penalty for topic variety |
| Many answers to one question plus voting (self-consistency) | 0.7–1 | 1 | $n$ answers, majority vote |

These values are starting points, not rules; the right setting is found by measuring on your own test set ([LLMOps](#llmops)). `temperature = 0` does not always guarantee exactly the same output. On parallel hardware the order of floating-point additions can change, which other requests a request is batched with can affect the result, and when two tokens have nearly equal logits these small differences can change the choice. Some APIs therefore offer a `seed` parameter, but it too promises only "mostly" reproducible output. The `logprobs` option returns the log-probabilities of the chosen token and the most likely alternatives; in a classification task it can be used to measure the model's confidence or to send low-confidence answers to a person.

**In short:** use low temperature for tasks with one right answer and moderate temperature with top-p for open-ended tasks; even zero temperature does not guarantee full reproducibility, and settings should be validated on your own test set.

## Where do sources disagree?

| Topic | Difference | What to do |
|---|---|---|
| Order of operations | Hugging Face applies temperature first, then top-k and top-p; some inference engines cut on the raw probabilities | Check the documentation of the library you use; change only one of temperature and top-p |
| The "token ≈ 4 characters" rule | This rule in OpenAI's documentation is for English; Turkish has clearly more tokens per word | Budget by counting your own texts with the relevant tokenizer |
| Tokenization algorithm | The GPT family uses byte-level BPE, BERT WordPiece, T5 and many multilingual models SentencePiece Unigram; BPE merges, Unigram prunes probabilistically | Use the same tokenizer when comparing results; for multilingual work choose a tokenizer trained on many languages |
| Base of perplexity | Some sources use $e$, others base-2 logarithms; both give the same perplexity but the loss is in nats or bits | State the unit when reporting a loss; use bits per byte across different tokenizers |
| Repetition penalty | OpenAI's frequency/presence penalties subtract from the logit, Hugging Face's `repetition_penalty` divides or multiplies it | Do not carry parameter values across providers; tune them again |
| `temperature = 0` | Some documentation calls it deterministic; in practice hardware and batching cause small differences | If you need reproducibility, log outputs, use `seed` and evaluate over several runs |
| Context length | The window a provider advertises does not mean the model works well at that length | Test on your own task by placing the information at different positions |

**In short:** sources say different things about the order of operations, the token-to-character ratio, the type of tokenizer, the unit of the loss and the penalty formula; values do not carry across providers and should be measured on your own data.

## Simulation: how is the next token chosen?

The simulation has three contexts: a beach sentence with a few sensible continuations, a capital-city question with a single right answer and a fairy-tale sentence with many sensible continuations. In each context the logits of 12 candidate tokens are fixed. Play with temperature, top-k and top-p to see how the actual probabilities of being picked change, what their entropy is and which words appear in 20 independent samples.

<!-- sim -->

A few things worth trying:

- In the beach context at $T = 1$ the entropy is 2.18 bits and the effective number of choices 4.5. At $T = 0.5$ the entropy drops to 1.02 bits and the share of the most likely token rises from 49.8% to 78.4%. At $T = 2$ the entropy rises to 3.05 bits and the total share of tokens whose raw probability is below 2% grows from 2.65% to 12.24%.
- Adding top-p = 0.9 to the same $T = 2$ setting keeps 8 of the 12 candidates and lowers the share of tail tokens to 4.49%; most of the variety stays, while the chance of nonsense falls.
- In the capital question the chance of picking a wrong city is 5.25% at $T = 1$. At $T = 2$ it rises to 22.66%. With top-p = 0.9 and $T = 1$ only "Ankara" remains in the nucleus, because its probability (91.3%) alone exceeds 0.9.
- In the fairy-tale context the same top-p = 0.9 keeps 8 of the 12 candidates, whereas top-k = 3 cuts six of the nine sensible candidates. Here you can see clearly that top-p adapts to the shape of the distribution.
- Even at $T = 0.1$ in the fairy-tale context a choice between fox and wolf remains (the most likely token has 64%), because their logits differ by only 0.1 and the probability ratio is $e^{0.1/0.1} = e \approx 2.7$.

**In short:** the same top-p value keeps one candidate in a sharp distribution and many in a flat one; high temperature clearly raises the chance of a wrong answer to a factual question, and cutting the tail takes back part of that increase.

## With Python

The code below needs no internet connection and no API key. It writes BPE from scratch and checks the hand-worked example, measures how many pieces a BPE trained on an English-heavy corpus splits Turkish sentences into, applies temperature, top-k and top-p, and repeats the perplexity and KV cache calculations.

```python
import re
from collections import Counter
import numpy as np

# 1) BPE: repeatedly merge the most frequent adjacent pair of symbols
def bpe_train(word_counts, n_merges):
    vocab = {tuple(k): n for k, n in word_counts.items()}
    merges = []
    for _ in range(n_merges):
        pairs = Counter()
        for symbols, n in vocab.items():
            for a, b in zip(symbols, symbols[1:]):
                pairs[(a, b)] += n
        if not pairs:
            break
        (a, b), n = pairs.most_common(1)[0]
        merges.append((a + b, n))
        new = {}
        for symbols, m in vocab.items():
            s, i = [], 0
            while i < len(symbols):
                if i < len(symbols) - 1 and symbols[i] == a and symbols[i + 1] == b:
                    s.append(a + b); i += 2
                else:
                    s.append(symbols[i]); i += 1
            new[tuple(s)] = m
        vocab = new
    return merges, vocab

merges, vocab = bpe_train({"evler": 7, "evde": 6, "işler": 3, "işle": 2}, 4)
print("Merges:", merges)
print("Final split:", {"".join(k): list(k) for k in vocab})

# 2) A BPE trained on English-heavy data splits Turkish into more pieces
en_text = ("the weather is nice today and we will walk to the park after lunch "
       "she reads a book every evening before going to sleep "
       "the train to the city leaves at nine in the morning "
       "we bought fresh bread and cheese from the market near our house "
       "he could not find his keys so he was late for work again "
       "the children are playing in the garden with their friends ")
tr_text = ("bugün hava güzel ve öğle yemeğinden sonra parka yürüyeceğiz "
      "her akşam uyumadan önce bir kitap okur ")
words = Counter()
for w in en_text.split(): words[w + "_"] += 9   # English 9 times more
for w in tr_text.split():  words[w + "_"] += 1
merges, _ = bpe_train(words, 150)
rules = [b for b, _ in merges]

def count_tokens(text):
    total = 0
    for w in text.split():
        s = list(w + "_")
        for rule in rules:                # apply merges in the order they were learned
            i, t = 0, []
            while i < len(s):
                if i < len(s) - 1 and s[i] + s[i + 1] == rule:
                    t.append(rule); i += 2
                else:
                    t.append(s[i]); i += 1
            s = t
        total += len(s)
    return total

test_pairs = [("we will read the book in the evening", "akşam kitabı okuyacağız"),
           ("the children are walking to the market", "çocuklar markete yürüyorlar"),
           ("he bought bread after work", "işten sonra ekmek aldı")]
for e, t in test_pairs:
    print(f"EN {count_tokens(e):2d} tokens / {len(e.split())} words   TR {count_tokens(t):2d} tokens / {len(t.split())} words")

# 3) Logits -> probabilities: temperature, top-k, top-p
word = np.array(["walk", "stroll", "run", "chat", "sleep"])
z = np.array([3.0, 2.2, 1.5, 0.8, -1.0])

def distribution(z, T=1.0, k=0, p=1.0):
    q = np.exp((z - z.max()) / T); q /= q.sum()
    order = np.argsort(-q)
    keep = np.ones(len(q), bool)
    if k: keep[order[k:]] = False
    if p < 1:
        cum = np.cumsum(q[order])
        keep[order[np.searchsorted(cum, p) + 1:]] = False
    q = np.where(keep, q, 0); return q / q.sum()

def entropy(q): q = q[q > 0]; return -(q * np.log2(q)).sum()
for setting in [dict(T=1), dict(T=0.5), dict(T=2), dict(k=2), dict(p=0.9)]:
    q = distribution(z, **setting)
    print(setting, np.round(q, 3), "entropy", round(entropy(q), 2), "bits")

rng = np.random.default_rng(0)
sample = rng.choice(word, size=10_000, p=distribution(z, p=0.9))
print("frequencies in 10 000 samples:", dict(Counter(map(str, sample))))

# 4) Perplexity: how many choices the model hesitates between at each step
p_correct = np.array([0.2, 0.5, 0.4])
ce = -np.log(p_correct).mean()
print(f"mean loss {ce:.3f} nats, perplexity {np.exp(ce):.2f}")

# 5) KV cache: 32 layers, d_model 4096, fp16, 8000 tokens
layers, d, nbytes, n = 32, 4096, 2, 8000
per_token = 2 * layers * d * nbytes
print(f"per token {per_token/2**20:.2f} MiB, 8000 tokens {per_token*n/2**30:.2f} GiB")
```

Output:

```
Merges: [('ev', 13), ('le', 12), ('ler', 10), ('evler', 7)]
Final split: {'evler': ['evler'], 'evde': ['ev', 'd', 'e'], 'işler': ['i', 'ş', 'ler'], 'işle': ['i', 'ş', 'le']}
EN  9 tokens / 8 words   TR 22 tokens / 3 words
EN  9 tokens / 7 words   TR 18 tokens / 3 words
EN  5 tokens / 5 words   TR 18 tokens / 4 words
{'T': 1} [0.555 0.249 0.124 0.062 0.01 ] entropy 1.66 bits
{'T': 0.5} [0.791 0.16  0.039 0.01  0.   ] entropy 0.94 bits
{'T': 2} [0.383 0.257 0.181 0.127 0.052] entropy 2.08 bits
{'k': 2} [0.69 0.31 0.   0.   0.  ] entropy 0.89 bits
{'p': 0.9} [0.598 0.269 0.133 0.    0.   ] entropy 1.34 bits
frequencies in 10 000 samples: {'stroll': 2704, 'walk': 5997, 'run': 1299}
mean loss 1.073 nats, perplexity 2.92
per token 0.50 MiB, 8000 tokens 3.91 GiB
```

Two points are worth noticing in the output. First, BPE produced the four merges we found by hand, in the same order and with the same frequencies. Second, in the toy corpus the English sentences take about one token per word while the Turkish sentences take between 4.5 and 7 tokens per word. With real tokenizers this ratio is much smaller, because they are trained on billions of words that include Turkish; but the direction is the same: an agglutinative language that is under-represented in the corpus is split into more pieces. To measure with a real model's tokenizer you can use `tiktoken` or Hugging Face `AutoTokenizer`; both download the vocabulary file on first use.

**In short:** the code numerically confirms the order of the BPE merges, that Turkish text takes more tokens, the effect of the sampling settings on the probabilities, and the perplexity and KV cache calculations.

## Common problems and how to fix them

- **The model repeats the same sentence or paragraph.** The cause is a self-reinforcing repetition loop under greedy decoding or very low temperature. Fix it by raising the temperature a little, sampling with top-p and adding a frequency or presence penalty; for long texts, generating section by section also breaks the loop.
- **The answer stops mid-sentence or the JSON is half-finished.** The max tokens limit was reached. Check the stop reason (`length`), raise max tokens or ask for a shorter answer; for JSON use the provider's structured output (JSON schema) feature and pass the response through a schema validator.
- **You get a context-limit error.** Input plus requested output exceed the window. Count tokens before sending, summarise or drop old conversation turns, and send only the relevant parts of long documents ([RAG](#rag)).
- **Factual questions get inconsistent or made-up answers.** High temperature dilutes the probability of the right answer. Lower the temperature to 0–0.3; but low temperature cannot make the model right about something it does not know. If knowledge is needed, provide a source document and add the instruction "if it is not in the document, say you don't know".
- **The same settings give different results.** Sampling is random, and even zero temperature can give small differences because of hardware effects. Evaluate over several runs and average, use `seed` if supported, and log the answer given in production.
- **Important information is missed in a long context.** This is the lost-in-the-middle effect. Put critical instructions and the question at the end of the context and the most relevant documents at the start or the end; remove unnecessary text to shorten the context; sort documents by relevance.
- **Cost and latency for Turkish text are higher than expected.** Turkish takes more tokens. Budget by counting real texts, remove repeated instructions, use the provider's prompt caching and compare models whose tokenizers handle many languages efficiently.

**In short:** sampling and penalties fix repetition loops, checking the stop reason and using a schema fixes cut-off output, counting and summarising fix context overflow, low temperature and a source document fix made-up answers, repeated runs and logging fix inconsistency, and placing information at the start or the end fixes lost in the middle.

## Test yourself

<details><summary>1. A model gives the correct tokens of a three-token sentence probabilities 0.5, 0.25 and 0.5. What is the perplexity and how is it read?</summary>

The geometric mean is $(0.5 \times 0.25 \times 0.5)^{1/3} = 0.0625^{1/3} \approx 0.397$ and perplexity is its inverse, about 2.52. At each step the model behaved as if it were choosing between two and a half equally likely options.
</details>

<details><summary>2. Two tokens have logits 4 and 2. How many times more likely is the first than the second at $T = 1$ and at $T = 0.5$?</summary>

The ratio is $e^{(z_1 - z_2)/T}$. At $T = 1$ it is $e^2 \approx 7.39$, at $T = 0.5$ it is $e^4 \approx 54.6$. Halving the temperature doubles the log-ratio.
</details>

<details><summary>3. Four tokens have probabilities 0.50, 0.30, 0.15 and 0.05. Which tokens remain with top-p = 0.7 and what are the new probabilities?</summary>

The cumulative probabilities are 0.50, 0.80, ..., so 0.7 is passed at the second token; the first two remain. The new probabilities are $0.5/0.8 = 0.625$ and $0.3/0.8 = 0.375$.
</details>

<details><summary>4. Why is top-p usually considered a better cut-off than top-k?</summary>

Top-k keeps the same number of candidates at every step; in a sharp distribution with one right answer that means needless wrong candidates, and in a flat distribution it means cutting sensible ones. Top-p keeps a fixed probability mass, so it keeps few candidates in a sharp distribution and many in a flat one, adapting to the model's uncertainty at that step.
</details>

<details><summary>5. You send 15 200 input tokens to a model with a 16 000-token context window and ask for max tokens = 1500. What happens and what should you do?</summary>

The total of 16 700 tokens exceeds the window; the API either returns an error or limits the output to 800 tokens, and the answer may be cut off. Shorten the input (summarise old turns, send only the relevant document parts) or set the output limit to the length you really need and check the stop reason.
</details>

<details><summary>6. Why does a Turkish text cost more than an English text with the same content? Give two reasons.</summary>

The first is that Turkish is agglutinative: a word carries many suffixes and most suffix combinations are not single tokens in the vocabulary. The second is that tokenizers are trained mostly on English text: merge rules are spent on English pieces and Turkish words are split into smaller pieces. In byte-level BPE, letters such as ş, ğ and ü taking two bytes can add to the effect.
</details>

<details><summary>7. With frequency penalty 0.4 and presence penalty 0.6, what is the new logit of a token that has appeared 3 times and has logit 1.8?</summary>

$1.8 - 0.4 \times 3 - 0.6 = 0.0$. The token can still be chosen, but its probability relative to the other candidates has dropped clearly.
</details>

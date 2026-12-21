## Why this topic exists

Machine learning models work with numbers; they cannot directly understand a customer review, a news article or a support ticket. **Natural language processing (NLP)** is the field that aims to turn text into a form a computer can process and extract meaning from it. The first step is turning text into a vector of numbers, and how this is done decides what the model can see in the text. This page covers the two main families of turning text into vectors: sparse representations that count words (bag of words and TF-IDF) and representations that compress meaning into dense vectors (embeddings). Along the way it discusses how text is cleaned before it reaches these vectors, and why Turkish needs special care in these steps. The examples use Turkish text, with English glosses.

The diagram below sums up the path text takes to the model:

```mermaid
flowchart LR
    A["Raw text"] --> B["Cleaning: HTML, URLs, emoji"]
    B --> C["Tokenization: splitting text into pieces"]
    C --> D["Normalisation: lowercase, stop words, stemming"]
    D --> E1["Sparse vector: bag of words, TF-IDF"]
    C --> E2["Dense vector: embedding"]
    E1 --> F["Model: classification, search, clustering"]
    E2 --> F
```

The difference between the two paths matters. Count-based methods such as TF-IDF are very sensitive to preprocessing, because they only match identical terms. Embedding models usually take raw text with their own tokenizer and need no heavy preprocessing; preprocessing can even hurt them.

**In short:** the first step of NLP is turning text into a vector of numbers; sparse representations based on word counts are very sensitive to preprocessing, while embeddings that compress meaning into dense vectors need less of it.

## Tokenization: splitting text into pieces

**Tokenization** is splitting text into the model's basic units (tokens). There are three levels. **Word-level** tokenization splits text at spaces and punctuation; it is simple but the vocabulary becomes very large and words unseen in training (out-of-vocabulary, OOV) cannot be represented. **Character-level** tokenization makes every letter a token; there is no OOV problem, but sequences become very long and a single character carries no meaning. **Subword** tokenization sits in between: frequent words become one token, rare words are split into meaningful pieces. The BPE algorithm is explained on the [How an LLM works](#llm) page.

Turkish is an **agglutinative** language: a root turns into many different word forms by stacking suffixes. From the root "ev" (house) come hundreds of forms such as "evler" (houses), "evlerimiz" (our houses), "evlerimizden" (from our houses) and "evlerimizdendir" (it is from our houses). A word-level method counts each of these as a separate, unrelated term. This is why the vocabulary grows much faster in Turkish than in English and forms carrying the same meaning drift apart.

The speed at which a vocabulary grows is described by two empirical laws. **Zipf's law** says that word frequency in a corpus is inversely proportional to rank: the second most frequent word appears about half as often as the most frequent, the third about a third as often. **Heaps' law** gives how the number of distinct words grows as the corpus grows:

$$
f(r) \approx \frac{C}{r^{s}}, \qquad V(N) \approx K\, N^{\beta}
$$

Terms:
- $r$: a word's position in the frequency ranking (1 is the most frequent word).
- $f(r)$: how often the word at rank $r$ appears; $C$ is a constant and $s$ an exponent close to 1 in most languages.
- $N$: the total number of words (tokens) in the corpus.
- $V(N)$: the number of distinct words in a corpus of $N$ words.
- $K$, $\beta$: constants depending on the language and corpus; $\beta$ is usually between 0.4 and 0.7 and larger in agglutinative languages.

The practical consequence of these two laws is that most of the vocabulary consists of very rare words, and however large the corpus grows, new words keep appearing. In a representation that counts words, this means very many columns that are almost always zero.

**In short:** tokenization splits text into word, character or subword pieces. In agglutinative languages such as Turkish a word-level vocabulary grows very fast; Zipf's and Heaps' laws describe a vocabulary full of rare words whose growth never stops.

## Normalisation: lowercase, stop words, stemming

**Normalisation** means reducing different spellings that carry the same meaning to the same term. These are the most important steps for count-based methods.

**Lowercasing.** "Otel", "otel" and "OTEL" (hotel) should be the same term. Turkish has a trap here: the default lowercase function of many programming languages turns "I" into "i" and "İ" into "i" plus a combining dot. The Turkish rule is "I" → "ı" and "İ" → "i"; otherwise "IĞDIR" and "İSTANBUL" do not match correctly. This problem is also discussed on the [Elasticsearch](#arama-motorlari) page.

**Stop word removal.** **Stop words** are very frequent words such as "ve" (and), "bir" (a), "bu" (this) and "çok" (very) that carry little information about the topic on their own. Removing them shrinks the vocabulary and lets TF-IDF vectors focus on meaningful words. But care is needed: in sentiment analysis, words such as "değil" (not), "hiç" (not at all) and "ama" (but) reverse meaning, and if they are removed "temiz değildi" (was not clean) looks the same as "temizdi" (was clean). The stop word list should be chosen for the task.

**Stemming and lemmatization.** **Stemming** cuts suffixes off the end of words with rules to reach a root; it is fast but sometimes reaches roots that are not real words or reduces different words to the same root. **Lemmatization** finds a word's dictionary form (lemma) through morphological analysis; it is more accurate but slower and needs language-specific tools. For Turkish, morphological analysers such as Zemberek and Snowball's Turkish stemmer are used. The table below shows where an ideal lemmatization would reduce some words and why that matters:

| Word | Suffixes | Ideal lemma | Why it matters |
|---|---|---|---|
| odası (its room) | oda + sı | oda (room) | a search for "oda" should find a review containing "odası" |
| temizdi (was clean) | temiz + di | temiz (clean) | the query "temiz" should match a past-tense sentence |
| kitaplarımızdan (from our books) | kitap + lar + ımız + dan | kitap (book) | four suffixes reduce to one term |
| yüzlüydü (was -faced) | yüz + lü + ydü | yüzlü | part of "güler yüzlü" (friendly), must not be confused with "yüz" (face) |
| koşucu (runner) | koş + ucu | koşucu or koş | a stemmer reducing it to "koş" (run) merges it with "koşmak" (to run); is that the goal? |

The last row shows that stemming is a trade-off: merging roots increases matches (recall) but can mix different meanings (precision).

**In short:** normalisation reduces spellings with the same meaning to the same term; in Turkish the lowercase rule, a stop word list chosen for the task and removing suffixes matter especially. Stemming increases matches but can mix different meanings.

## Bag of words: turning text into word counts

**Bag of words** represents a document by counting how often each word appears, ignoring word order. For all documents these counts form a **document-term matrix**: rows are documents, columns are vocabulary terms and cells are counts. The "bag" in the name comes from words being thrown into a bag and losing their order: "the dog bit the man" and "the man bit the dog" end up very close.

To keep part of the word order, **n-grams** are used: two adjacent words (bigrams) or three (trigrams) also become terms. The bigram "temiz değil" (not clean) carries a meaning that "temiz" and "değil" do not carry one by one. The price is a vocabulary that grows much faster.

**Worked example.** Take five short reviews of a hotel:

1. Otelin odası temizdi ve personel çok ilgiliydi (The hotel's room was clean and the staff were very attentive)
2. Oda kirliydi, personel ilgisizdi ve kahvaltı soğuktu (The room was dirty, the staff were inattentive and breakfast was cold)
3. Kahvaltı zengindi, kahve çok güzeldi (Breakfast was rich, the coffee was very good)
4. Otel denize yakın ama oda küçüktü (The hotel is close to the sea but the room was small)
5. Personel güler yüzlüydü, otel temizdi (The staff were friendly, the hotel was clean)

Without any preprocessing the five reviews contain 26 distinct words. After lowercasing by the Turkish rule, removing "ve", "çok" and "ama" and cutting suffixes, the vocabulary drops to 17 terms. The document-term matrix has $5 \times 17 = 85$ cells, and only 25 are non-zero; 70.6% of the matrix is zero. In real corpora the vocabulary reaches tens of thousands of terms and a document contains only a few dozen of them; sparsity rises above 99%. This is why these matrices are stored in sparse form, keeping only the non-zero cells.

**In short:** bag of words represents a document by word counts and ignores word order; n-grams bring back part of the order. The document-term matrix is very sparse and is stored in sparse form.

## TF-IDF: giving weight to distinctive words

Raw counts have a problem: a word found in almost every document does not help tell one document from the others. In hotel reviews the word "otel" appears in many reviews; "kirli" (dirty) appears in only one and says a lot about it. **TF-IDF (term frequency–inverse document frequency)** sets a term's weight in a document by how often it appears in that document (TF) together with how rare it is across the whole corpus (IDF). The default form in scikit-learn is:

$$
\text{tfidf}(t, d) = \text{tf}(t, d) \cdot \text{idf}(t), \qquad \text{idf}(t) = \ln\frac{1 + n}{1 + \text{df}(t)} + 1
$$

Terms:
- $t$: a term; $d$: a document.
- $\text{tf}(t, d)$: how many times $t$ appears in $d$.
- $n$: the number of documents in the corpus.
- $\text{df}(t)$: the number of documents containing $t$ (document frequency).
- $\text{idf}(t)$: inverse document frequency; the fewer documents a term appears in, the larger it is. The 1s in numerator and denominator prevent division by zero, and the final +1 keeps terms found in every document from getting zero weight.

After the weights are computed, each document vector is divided so that its length is 1 (L2 normalisation). This keeps long documents from scoring higher just because they are long. The similarity of two documents, or of a query and a document, is measured with **cosine similarity**; since the vectors already have unit length, this is the sum of products of the weights on shared terms.

IDF has an information-theory reading. The probability that $t$ appears in a randomly chosen document is about $\text{df}(t)/n$. The **self-information** of an event is $-\log P$: we learn more when an unlikely event happens. The core of IDF, $\log(n/\text{df})$, is exactly this self-information: "otel", found in three of five reviews, carries $-\log_2(3/5) = 0.74$ bits, while "kirli", found in only one, carries $-\log_2(1/5) = 2.32$ bits. This reading is intuitive; TF-IDF was not derived from a probabilistic model and implicitly assumes terms are independent.

**Worked example.** Let us compute step by step the TF-IDF vector of review 1 in the five reviews above and its similarity to the query "temiz oda" (clean room). Each term appears once in the review, so $\text{tf} = 1$.

| Term | df | idf $= \ln(6/(1+\text{df})) + 1$ | Raw weight | Normalised ($\div 3.633$) |
|---|---|---|---|---|
| otel (hotel) | 3 | 1.4055 | 1.4055 | 0.3869 |
| oda (room) | 3 | 1.4055 | 1.4055 | 0.3869 |
| temiz (clean) | 2 | 1.6931 | 1.6931 | 0.4661 |
| personel (staff) | 3 | 1.4055 | 1.4055 | 0.3869 |
| ilgili (attentive) | 1 | 2.0986 | 2.0986 | 0.5777 |

The vector's length is $\sqrt{3 \cdot 1.4055^2 + 1.6931^2 + 2.0986^2} = 3.633$. "ilgili", found in only one review, gets the largest weight. The query "temiz oda" is turned the same way into the vector $(\text{temiz}: 0.769;\ \text{oda}: 0.639)$. The similarity is the sum of the weight products on shared terms:

$$
\cos = 0.769 \cdot 0.466 + 0.639 \cdot 0.387 = 0.606
$$

The five reviews' similarities to this query are 0.606, 0.201, 0, 0.217 and 0.330 in order. Review 1 comes first because it contains both "temiz" and "oda". Review 2 also contains "oda" but says it was "kirli" (dirty); TF-IDF cannot know this and gives it a positive similarity.

**In short:** TF-IDF sets a term's weight by its frequency in the document and its rarity in the corpus; IDF can be read as the self-information the term carries. Cosine similarity between normalised vectors is computed from the weights of shared terms.

## Limits of sparse representations

TF-IDF is fast, interpretable and surprisingly strong on small data, but it has three basic limits. First, **it does not recognise synonyms**: "araba" and "otomobil" (both mean car) are two separate columns, and the similarity of two documents, one with "araba" and the other with "otomobil", is zero. Second, it largely loses **word order and negation**: without n-grams, "temiz değildi" (was not clean) and "temizdi" (was clean) are almost the same. Third, **the dimension is very high**: tens of thousands of columns raise the risk of overfitting in a model trained on few examples.

Each of these limits has a remedy: embeddings that move meaning into dense vectors for synonyms, n-grams or models that read context for order and negation, and regularisation in sparse models or dimensionality reduction (for example SVD applied to the TF-IDF matrix, known as latent semantic analysis) for high dimension.

**In short:** sparse representations miss synonyms, word order and negation and are very high-dimensional; embeddings, n-grams and dimensionality reduction loosen these limits.

## Embeddings: compressing meaning into dense vectors

An **embedding** represents a word, sentence or document with a vector of usually a few hundred dimensions, most of whose entries are non-zero (dense). The goal is for texts close in meaning to have close vectors. Embeddings rest on the **distributional hypothesis**: words that appear in similar contexts have similar meanings. "araba" and "otomobil" almost never appear in the same sentence, but both appear in the same contexts, such as "lastiği patladı" (its tyre burst), "servise gitti" (went to the garage) and "yakıt yaktı" (burned fuel); these shared contexts bring them together.

**Word2vec** (Mikolov et al., 2013) turns this idea into a prediction problem. In the skip-gram model, each word $w$ gets a vector $\mathbf{v}_w$ and a separate vector $\mathbf{u}_c$ for its role as context; the model predicts which words appear around a word. In the negative sampling form, the score of real word-context pairs is raised and the score of $k$ randomly chosen fake contexts is lowered:

$$
\mathcal{L} = -\log \sigma(\mathbf{v}_w^{\top} \mathbf{u}_c) - \sum_{j=1}^{k} \log \sigma(-\mathbf{v}_w^{\top} \mathbf{u}_{c_j})
$$

Terms:
- $w$: the centre word; $c$: a word in its real context.
- $\mathbf{v}_w$, $\mathbf{u}_c$: the learned vectors of the word and the context word.
- $c_j$: $k$ fake context words chosen at random according to word frequency.
- $\sigma$: the logistic function; $\sigma(\mathbf{v}_w^{\top}\mathbf{u}_c)$ is read as the probability that the pair is real.

Levy and Goldberg (2014) showed that this training implicitly factorises a count matrix: at the optimum $\mathbf{v}_w^{\top}\mathbf{u}_c = \text{PMI}(w, c) - \log k$. Here **PMI (pointwise mutual information)** is the log of the ratio of the probability that two words appear together to the probability expected if they were independent: $\text{PMI}(w, c) = \log \frac{P(w, c)}{P(w) P(c)}$. This result links prediction-based embeddings to count-based methods: computing PMI from a word co-occurrence matrix, setting negative values to zero (PPMI) and reducing its dimension with singular value decomposition (SVD) also gives meaningful dense vectors.

**Worked example.** With code we built a corpus of 19 short sentences: "araba" and "otomobil" never appear in the same sentence but share contexts such as "lastiği patladı", "yakıt yaktı" and "çok hızlı" (very fast); "elma" (apple) and "armut" (pear) also never appear together but share "ağaçtan düştü" (fell from the tree), "kabuğu ince" (thin-skinned) and "çok tatlı" (very sweet). From sentence-level co-occurrence we computed the PPMI matrix and obtained 2-dimensional vectors with SVD:

| Word pair | Co-occurrence in the same sentence | Similarity with TF-IDF | PPMI + SVD embedding cosine |
|---|---|---|---|
| araba, otomobil | 0 | 0 | 0.944 |
| elma, armut | 0 | 0 | 0.987 |
| araba, elma | 0 | 0 | 0.122 |

Synonyms that never appear together got high similarity only because they share contexts; words from different meaning clusters stayed low (not zero, because they share the context "kırmızı renkli", red-coloured).

**FastText** (Bojanowski et al., 2017) represents each word as the sum of the vectors of its character n-grams. Even if "evlerimizden" was never seen in training, it gets a vector from pieces such as "evl", "ler" and "imi"; this largely solves the OOV problem in agglutinative languages such as Turkish.

**In short:** embeddings rest on the distributional hypothesis: words appearing in the same contexts get close vectors. Word2vec implicitly factorises a shifted PMI matrix; FastText also gives vectors to unseen words in agglutinative languages through subword pieces.

### Contextual and sentence embeddings

Word2vec and FastText are **static** embeddings: a word always has a single vector. In Turkish, "yüz" means face in "yüzünü yıkadı" (washed his or her face), a number in "yüz lira" (a hundred lira) and an action in "denizde yüzdü" (swam in the sea); a static vector is squeezed into the average of these meanings. **Contextual embeddings** are vectors that transformer models such as BERT produce for each token by looking at the whole sentence; the same word gets different vectors in different sentences. The attention mechanism is explained on the [How an LLM works](#llm) page.

Tasks such as search, clustering and [RAG](#rag) need a vector for a whole text rather than a word. A **sentence embedding** represents a sentence or paragraph with a single vector. The simplest way is to average the token vectors (mean pooling), but the raw average of a pre-trained model does not work well. Models such as Sentence-BERT are trained separately with a **contrastive** objective that pulls vectors of semantically similar sentence pairs together and pushes different ones apart. For Turkish, multilingual models (for example multilingual E5 or BGE-M3) and models trained on Turkish text are used.

**In short:** contextual embeddings give the same word different vectors depending on its sentence and separate words with several meanings; sentence embeddings compress a whole text into one vector and are the basis of search and RAG.

## Which representation when? Benefits, drawbacks and use cases

| Representation | Strength | Weakness | Where it is used |
|---|---|---|---|
| Bag of words, TF-IDF | Fast, cheap, interpretable (you can see how much each word counts); a strong baseline on small data | Misses synonyms, order and negation; very sensitive to preprocessing; very high dimension | Baseline for short-text classification, keyword search, spam filters, work that needs explainability |
| Static embedding (word2vec, FastText) | Brings synonyms together; small and fast; FastText also gives vectors to unseen words | Does not separate multiple meanings; averaging for sentence meaning is crude | Word similarity, synonym expansion, features in lightweight models |
| Contextual and sentence embeddings | Captures meaning and context; matches different phrasings; can be multilingual | More expensive; hard to interpret; can miss rare terms and product codes | Semantic search, RAG, clustering, finding duplicate content, classification with few labels |

In practice the two approaches are often used together. In search, BM25 or TF-IDF is combined with embedding search (hybrid search), because one captures exact terms and codes and the other captures meaning. In classification, a simple baseline such as logistic regression on TF-IDF is built first; an embedding-based model is worth its cost only if it beats this baseline meaningfully.

**In short:** TF-IDF is a fast, interpretable and strong baseline; static embeddings capture synonyms and contextual embeddings capture context. Combining them and always comparing against a simple baseline is the safest route.

## Where do sources disagree?

| Topic | Difference | What to do |
|---|---|---|
| Stop word removal | Classic information retrieval textbooks recommend removing stop words; sentiment analysis and modern search work show that removing words such as "not" breaks meaning and that methods like BM25 already give frequent words little weight. | Use a task-specific list; keep negation words; measure the effect. |
| Stemming in Turkish | Some studies find stemming brings large gains in Turkish search; others show that simple methods such as taking the first few letters (for example the first 5 characters) can be as good as morphological analysers. | Start with a simple method and add morphological analysis while measuring. |
| The TF-IDF formula | Textbooks give idf as $\log(n/\text{df})$; scikit-learn uses the smoothed $\ln((1+n)/(1+\text{df})) + 1$, and Lucene yet another form. | Know which formula your library uses; do not compare scores from different tools directly. |
| Count or predict? | Baroni et al. (2014) reported prediction-based embeddings (word2vec) clearly beating count-based methods; Levy, Goldberg and Dagan (2015) showed most of the gap came from hyperparameters and that well-tuned PPMI-SVD gives similar results. | Settings matter as much as the method; compare under the same conditions. |
| Are embeddings always better? | Many application articles treat embeddings as the default; in the BEIR benchmark (Thakur et al., 2021) BM25 came close to or beat dense retrieval models in many domains. | Compare against a TF-IDF or BM25 baseline on your own data; try the hybrid approach. |

**In short:** sources disagree on the benefit of stop word removal and of stemming in Turkish, on the TF-IDF formula, on the gap between count- and prediction-based methods and on whether embeddings are always better.

Sources: Jurafsky and Martin, *Speech and Language Processing*, 3rd edition draft (chapter 6: vector semantics); Manning, Raghavan and Schütze, *Introduction to Information Retrieval* (2008); Mikolov et al., "Distributed Representations of Words and Phrases" (NeurIPS 2013); Levy and Goldberg, "Neural Word Embedding as Implicit Matrix Factorization" (NeurIPS 2014); Levy, Goldberg and Dagan, "Improving Distributional Similarity with Lessons Learned from Word Embeddings" (TACL 2015); Baroni, Dinu and Kruszewski, "Don't count, predict!" (ACL 2014); Bojanowski et al., "Enriching Word Vectors with Subword Information" (TACL 2017); Reimers and Gurevych, "Sentence-BERT" (EMNLP 2019); Thakur et al., "BEIR" (NeurIPS 2021); Can et al., stemming in Turkish information retrieval (JASIST, 2008); scikit-learn documentation.

## Simulation: search with TF-IDF

In the simulation you can pick a query over the same five hotel reviews and switch stemming, stop word removal and idf weighting on and off, to see how each review's similarity to the query and the term weights change.

<!-- sim -->

A few things worth trying:

- With the default settings the similarities for the query "temiz oda" are 0.606, 0.201, 0, 0.217 and 0.330; the same as our hand calculation. The vocabulary has 17 terms and 70.6% of the matrix is zero.
- Turning stemming off, "temiz" cannot be found in the vocabulary, because no review contains it in that form; the reviews contain "temizdi". The most similar review switches from review 1 to review 4 (0.389), because review 4 contains the bare word "oda". The best review is lost because of suffixes.
- In the same setting, changing the query to "otel çok temizdi" (the hotel was very clean) makes review 5 first with 0.589, because it contains "temizdi" exactly; review 1 gets only 0.282 because it contains "otelin" rather than "otel".
- With stemming on, turning stop word removal off raises the vocabulary to 20 terms and the highest similarity for "temiz oda" drops from 0.606 to 0.506: "ve" and "çok" take up space in review 1's vector, lowering the weight of the meaningful terms.
- Turning idf off (counts only) makes the highest similarity 0.632; since every term gets equal weight, rare and distinctive words lose their advantage.

**In short:** in Turkish, the absence of stemming can make the right document disappear entirely; stop words fill vectors with meaningless terms and idf brings distinctive words forward.

## With Python

The code below only verifies the numbers on the page. With the five reviews it computes the document-term matrix and sparsity, compares scikit-learn's TF-IDF result with the vector computed by hand, finds the similarities for three queries, and shows that embeddings from PPMI and SVD on a small corpus bring together synonyms that never appear together.

```python
import math, re
import numpy as np, pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer, CountVectorizer

# Five short hotel reviews (in Turkish)
reviews = ["Otelin odası temizdi ve personel çok ilgiliydi",
            "Oda kirliydi, personel ilgisizdi ve kahvaltı soğuktu",
            "Kahvaltı zengindi, kahve çok güzeldi",
            "Otel denize yakın ama oda küçüktü",
            "Personel güler yüzlüydü, otel temizdi"]
def lower_tr(s):                                      # lowercase by the Turkish rule
    return s.replace("I", "ı").replace("İ", "i").lower()
stems = {"otelin": "otel", "odası": "oda", "temizdi": "temiz", "ilgiliydi": "ilgili", "kirliydi": "kirli",
         "ilgisizdi": "ilgisiz", "soğuktu": "soğuk", "zengindi": "zengin", "güzeldi": "güzel",
         "küçüktü": "küçük", "yüzlüydü": "yüzlü", "denize": "deniz"}
stop = {"ve", "çok", "ama"}
def tokens(s, stem=True, drop_stop=True):
    t = re.findall(r"\w+", lower_tr(s))
    if drop_stop: t = [w for w in t if w not in stop]
    if stem: t = [stems.get(w, w) for w in t]
    return t

# 1) Bag of words: document-term matrix and sparsity
cv = CountVectorizer(tokenizer=tokens, lowercase=False, token_pattern=None)
X = cv.fit_transform(reviews)
print("vocabulary:", len(cv.vocabulary_), "terms | non-zero cells:", X.nnz, "/", X.shape[0] * X.shape[1],
      "| sparsity:", round(1 - X.nnz / (X.shape[0] * X.shape[1]), 3))
raw = CountVectorizer(lowercase=False, token_pattern=r"\w+").fit(reviews)
print("vocabulary without preprocessing:", len(raw.vocabulary_), "terms")

# 2) TF-IDF (scikit-learn default: idf = ln((1+n)/(1+df)) + 1, then L2 normalisation)
tv = TfidfVectorizer(tokenizer=tokens, lowercase=False, token_pattern=None)
T = tv.fit_transform(reviews)
terms_ = tv.get_feature_names_out()
df = (X > 0).sum(0).A1
print(pd.DataFrame({"term": terms_, "df": df, "idf": tv.idf_.round(4)}).sort_values("idf").to_string(index=False))
# by hand: the vector of review 1
n = len(reviews)
idf_hand = {t: math.log((1 + n) / (1 + d)) + 1 for t, d in zip(terms_, df)}
v = {t: idf_hand[t] for t in tokens(reviews[0])}     # every term appears once: tf = 1
norm = math.sqrt(sum(x * x for x in v.values()))
print("review 1, by hand:", {t: round(x / norm, 4) for t, x in v.items()})
print("review 1, sklearn:", {terms_[j]: round(float(T[0, j]), 4) for j in T[0].indices})

# 3) Cosine similarity with a query
for query in ["temiz oda", "kahvaltı", "ilgili personel"]:
    q = tv.transform([query])
    print(query, "->", (T @ q.T).toarray().ravel().round(3))

# 4) Synonyms: TF-IDF cannot relate them, a distributional embedding can
corpus = ["araba servise gitti", "araba lastiği patladı", "araba yakıt yaktı", "araba kırmızı renkli",
        "araba çok hızlı", "otomobil lastiği patladı", "otomobil yakıt yaktı", "yeni otomobil aldım",
        "otomobil kırmızı renkli", "otomobil çok hızlı",
        "elma çok tatlı", "elma ağaçtan düştü", "elma kabuğu ince", "elma kırmızı renkli",
        "armut ağaçtan düştü", "armut kabuğu ince", "taze armut aldım", "armut suyu sıktım", "armut çok tatlı"]
cv2 = CountVectorizer(token_pattern=r"\w+").fit(corpus)
D = (cv2.transform(corpus) > 0).astype(float).toarray()
voc = cv2.vocabulary_
def cos(a, b): return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b)))
print("co-occurrence in the same document (araba, otomobil):", int(D[:, voc["araba"]] @ D[:, voc["otomobil"]]))
# co-occurrence (window = sentence), PPMI and SVD give 2-dimensional dense vectors
C = D.T @ D; np.fill_diagonal(C, 0)
total = C.sum(); pw = C.sum(1) / total
with np.errstate(divide="ignore"):
    pmi = np.log((C / total) / np.outer(pw, pw))
ppmi = np.maximum(pmi, 0); ppmi[~np.isfinite(ppmi)] = 0
U, s, _ = np.linalg.svd(ppmi)
E = U[:, :2] * s[:2]
for a, b in [("araba", "otomobil"), ("elma", "armut"), ("araba", "elma")]:
    print(f"{a}-{b}: embedding cosine {cos(E[voc[a]], E[voc[b]]):.3f} | co-occurrence count {int(D[:, voc[a]] @ D[:, voc[b]])}")
```

Output:

```
vocabulary: 17 terms | non-zero cells: 25 / 85 | sparsity: 0.706
vocabulary without preprocessing: 26 terms
    term  df    idf
    otel   3 1.4055
personel   3 1.4055
     oda   3 1.4055
kahvaltı   2 1.6931
   temiz   2 1.6931
   deniz   1 2.0986
   güzel   1 2.0986
   güler   1 2.0986
   kirli   1 2.0986
   kahve   1 2.0986
 ilgisiz   1 2.0986
  ilgili   1 2.0986
   küçük   1 2.0986
   soğuk   1 2.0986
   yakın   1 2.0986
   yüzlü   1 2.0986
  zengin   1 2.0986
review 1, by hand: {'otel': 0.3869, 'oda': 0.3869, 'temiz': 0.4661, 'personel': 0.3869, 'ilgili': 0.5777}
review 1, sklearn: {'otel': 0.3869, 'oda': 0.3869, 'temiz': 0.4661, 'personel': 0.3869, 'ilgili': 0.5777}
temiz oda -> [0.606 0.201 0.    0.217 0.33 ]
kahvaltı -> [0.    0.378 0.422 0.    0.   ]
ilgili personel -> [0.695 0.175 0.    0.    0.198]
co-occurrence in the same document (araba, otomobil): 0
araba-otomobil: embedding cosine 0.944 | co-occurrence count 0
elma-armut: embedding cosine 0.987 | co-occurrence count 0
araba-elma: embedding cosine 0.122 | co-occurrence count 0
```

The output confirms the hand calculations: the idf values are 1.4055, 1.6931 and 2.0986, review 1's hand-computed vector equals scikit-learn's, and the similarities for "temiz oda" are 0.606, 0.201, 0, 0.217 and 0.330. The last three lines show the page's main idea: "araba" and "otomobil", and "elma" and "armut", never appear in the same sentence, so they are unrelated for TF-IDF, but because they appear in the same contexts their embedding similarities are 0.944 and 0.987.

**In short:** the code verifies the TF-IDF formula and cosine similarity by hand and with the library, and shows with numbers how distributional embeddings find synonyms through shared contexts.

## Common problems and how to fix them

- **In Turkish text the same word is counted as different terms.** Suffixes are splitting words apart, or lowercasing is wrong. Lowercase by the Turkish rule, use a stemmer or morphological analyser, or switch to subword tokenization.
- **In sentiment analysis negative reviews are classified as positive.** Words such as "değil", "hiç" and "ama" were removed as stop words, or word order was lost. Keep negation words, add bigrams or use a contextual model.
- **A TF-IDF model is great in training but poor on test data.** The vocabulary is large and examples are few, so the model memorises rare words. Drop very rare terms (`min_df`), increase regularisation, cap the vocabulary or move to embeddings.
- **Search does not find documents that say the same thing in different words.** TF-IDF does not recognise synonyms. Add embedding search and use hybrid search combined with BM25.
- **Embedding search misses product codes, names or rare terms.** Dense vectors are weak on rare terms that must match exactly. Use hybrid search; keep a separate keyword field for codes.
- **Turkish results are weak with an embedding model.** The model was trained mostly on English data. Choose a multilingual model or one trained on Turkish data and compare on a small test set from your own examples.
- **Heavy preprocessing was applied before computing embeddings and results got worse.** Stemming and stop word removal delete information contextual models need. Give these models raw or only lightly cleaned text.

**In short:** normalisation that follows Turkish rules, keeping negation words, limiting rare terms, hybrid search, an embedding model that knows Turkish and raw text for contextual models fix the common problems.

## Test yourself

<details><summary>1. In a corpus of 1,000 documents one term appears in 10 documents and another in 500. What are their idf values under the scikit-learn formula? Which one distinguishes a document better?</summary>

$\ln(1001/11) + 1 \approx 5.51$ and $\ln(1001/501) + 1 \approx 1.69$. The term in 10 documents gets a much higher weight and distinguishes the documents it appears in much better.
</details>

<details><summary>2. Why are TF-IDF vectors L2-normalised?</summary>

In long documents term counts, and therefore vector length, grow. Normalisation sets every vector's length to 1, so similarity depends on the relative weights of terms rather than on document length, and cosine similarity becomes a simple dot product.
</details>

<details><summary>3. How do the sentences "Ürün hiç güzel değil" (the product is not nice at all) and "Ürün çok güzel" (the product is very nice) look in bag of words after the stop words ("hiç", "değil", "çok") are removed? What should be done?</summary>

Both consist only of the terms "ürün" and "güzel" and have identical vectors; the negation is completely lost. Negation words should be taken out of the stop word list, bigrams such as "güzel değil" added, or a contextual model used.
</details>

<details><summary>4. "Araba" and "otomobil" never appear together in any document. How do TF-IDF and word2vec see these two words?</summary>

In TF-IDF they are two separate columns, and two documents containing one and the other have zero similarity. Word2vec learns words from their contexts; since both appear in the same contexts such as "lastiği patladı" and "servise gitti", their vectors are close. This is the core of the distributional hypothesis.
</details>

<details><summary>5. What is the difference between the vectors word2vec and BERT give the word "yüz"?</summary>

Word2vec is static and gives "yüz" a single vector, a mix of the meanings face, hundred and swim. BERT gives the word a separate vector in every sentence according to its context; "yüz" in "yüzünü yıkadı" and in "yüz lira" gets different vectors.
</details>

<details><summary>6. You are starting a support ticket classification project with 2,000 labelled examples. Which representation do you start with?</summary>

First build a simple baseline such as logistic regression on TF-IDF: it is fast, interpretable and often strong at this data size. Then compare a model trained on sentence embeddings on the same test set; it is worth the extra cost only if the difference is meaningful.
</details>

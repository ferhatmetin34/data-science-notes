## Why this topic exists

A bank receives thousands of complaint texts every month; a company's customer survey collects hundreds of open-ended answers; a news site publishes hundreds of articles a day. Reading them one by one is impossible, but the question "what do people talk about most?" matters. **Topic modeling** is the general name for unsupervised learning methods that find recurring themes in a large text collection (corpus) without labels and work out which of these themes each document contains, and in what proportion. Each **topic** found is a list of words that tend to occur together; for example "card, annual fee, charge, refund" could be one topic and "app, password, login, error" another.

Topic modeling has two main uses. **Exploration**: seeing which themes a collection holds and how they change over time (for example, "app error" complaints rising after an update). **Feature extraction**: using each document's topic proportions as input to another model (for example, adding the topic proportions of a complaint text to a churn or repeat-complaint model).

**In short:** topic modeling finds groups of words that occur together (topics) in unlabelled text collections, and each document's mixture of topics.

## The basic idea: a document is a mixture of topics

Topic modeling treats text as a **bag-of-words**: word order is dropped and only how many times each word occurs is kept. The collection then becomes a **document-term matrix**: rows are documents, columns are words and cells are word counts. This matrix is very large and very sparse.

Topic modeling tries to explain this matrix as the product of two small matrices. Each **topic** is a probability distribution over the words of the vocabulary ($\phi_k$). Each **document** is a probability distribution over topics ($\theta_d$). The probability of seeing a word in a document is the weighted sum of the document's topic proportions and the topics' word probabilities:

$$P(w \mid d) = \sum_{k=1}^{K} \theta_{d,k}\,\phi_{k,w}$$

**Terms:**
- $K$: the number of topics; chosen by the user.
- $\theta_{d,k}$: how much of document $d$ comes from topic $k$; a document's topic proportions sum to 1.
- $\phi_{k,w}$: the probability of word $w$ in topic $k$; a topic's word probabilities sum to 1.

This is a **matrix factorization** of the document-term matrix: (document × word) ≈ (document × topic) × (topic × word). The same idea has three well-known forms. **LSA (latent semantic analysis)** does this factorisation with SVD ([matrix factorization](#matris-ayristirma)); since negative values can appear, the topics are hard to interpret. **NMF (non-negative matrix factorization)** forces all values to be non-negative and is usually applied to the TF-IDF matrix; topics can be read as additive parts. **LDA** builds the same structure as a probabilistic generative model and adds prior distributions.

**In short:** each topic is a word distribution and each document a topic distribution; topic modeling splits the document-term matrix into the product of the two.

## LDA: the generative story

**LDA (latent Dirichlet allocation)**, proposed by Blei, Ng and Jordan (2003), is a probabilistic model that assumes each document is generated from a mixture of topics and each word from the word distribution of the chosen topic. The easiest way to understand LDA is to follow, step by step, the story of how it assumes the data was generated:

```mermaid
flowchart LR
  A["For each topic k<br/>word distribution φk ~ Dirichlet(β)"] --> C
  B["For each document d<br/>topic proportions θd ~ Dirichlet(α)"] --> C
  C["For each word in the document:<br/>1. pick a topic: z ~ θd<br/>2. pick a word: w ~ φz"] --> D["Observed words"]
```

For example, let a complaint document's topic proportions be 70% "card fee" and 30% "mobile app". For each word, a topic is first picked with these proportions, then a word is drawn from that topic's word distribution. We see only the result of the last step, the words. LDA's job is the reverse: from the observed words, estimate the topic distributions ($\phi$), the document proportions ($\theta$) and the topic each word came from ($z$).

### The Dirichlet prior and the meaning of α

The **Dirichlet distribution** is a distribution over probability vectors that sum to 1; that is, a "distribution of probability distributions". Its parameter α sets how sparse the generated vectors are:

| Value of α | Topic proportions generated | Interpretation |
|---|---|---|
| Small (e.g. 0.05) | like (0.96, 0.02, 0.01, 0.01) | Each document comes almost entirely from one topic |
| 1 | Uniform over the simplex | Every mixture equally likely |
| Large (e.g. 5) | like (0.26, 0.24, 0.25, 0.25) | Each document contains all topics about equally |

β (η in some sources) plays the same role for the topics' word distributions: a small β produces sharp topics in which each topic concentrates on a few words. For short texts (tweets, short complaints) a small α suits, because a short text usually talks about a single topic.

**In short:** LDA assumes each document is generated from a mixture of topics and each word from one topic; α sets how many topics documents spread over, β how many words topics spread over.

## Learning LDA: collapsed Gibbs sampling

Given the observed words, the posterior of the hidden variables cannot be computed directly, so approximate methods are used. The most intuitive is the **collapsed Gibbs sampling** of Griffiths and Steyvers (2004). It starts by assigning every word a random topic. Then each word is taken in turn: its current assignment is removed from the counts and its new topic is drawn with this probability:

$$P(z_i = k \mid \text{other assignments}) \;\propto\; \underbrace{(n_{d,k} + \alpha)}_{\text{how much the document uses this topic}} \times \underbrace{\frac{n_{k,w} + \beta}{n_k + V\beta}}_{\text{how much this topic uses this word}}$$

**Terms:**
- $n_{d,k}$: the number of words in document $d$ (excluding this word) assigned to topic $k$.
- $n_{k,w}$: the number of times word $w$ is assigned to topic $k$ across the whole collection.
- $n_k$: the total number of words assigned to topic $k$; $V$ is the vocabulary size.
- "Collapsed": $\theta$ and $\phi$ are integrated out of the model; only the assignments ($z$) are sampled.

This formula shows why LDA works: a word is pulled towards topics that are already used a lot in its document **and** already contain that word often. Words that occur together thus gradually gather in the same topic.

### Worked example: a single Gibbs step

Let the topic of the word "aidat" (annual fee) in a complaint document be resampled. There are two topics, α = 0.5, β = 0.1 and the vocabulary has 6 words. The counts (excluding this word) are:

| | Topic 1 | Topic 2 |
|---|---|---|
| Words in the document assigned to this topic $n_{d,k}$ | 3 | 1 |
| Times "aidat" is assigned to this topic $n_{k,w}$ | 5 | 1 |
| Total words assigned to the topic $n_k$ | 20 | 18 |
| Document term $n_{d,k} + \alpha$ | 3.5 | 1.5 |
| Word term $(n_{k,w} + \beta)/(n_k + V\beta)$ | 5.1 / 20.6 = 0.2476 | 1.1 / 18.6 = 0.0591 |
| Product | 0.8665 | 0.0887 |
| **Normalised probability** | **0.907** | **0.093** |

"aidat" is most likely assigned to Topic 1, because the document uses this topic more and this topic already contains "aidat" often. But with probability 9.3% it can also be assigned to Topic 2; this randomness stops the chain from getting stuck in a local solution.

In practice libraries (scikit-learn, gensim) mostly use **variational Bayes**: the posterior is approximated by a simpler distribution made of independent parts, and this approximation is optimised. It is faster than Gibbs sampling, and its online version (Hoffman and colleagues, 2010) scales to very large collections.

**In short:** collapsed Gibbs sampling redraws each word's topic in proportion to how much the document uses the topic times how much the topic uses the word; words that occur together gradually gather in the same topic.

## Number of topics and evaluation

The number of topics K is chosen by the user and is the decision that affects the results most. Two kinds of measure are used. **Perplexity** measures how well the model predicts the words of documents it has not seen; lower perplexity means a better probability model. **Topic coherence** measures how strongly a topic's most likely words tend to occur together in real texts. UMass coherence sums $\log\frac{D(w_i, w_j) + 1}{D(w_j)}$ over pairs of a topic's most likely words, where $D(w_i, w_j)$ is the number of documents in which the two words occur together and $D(w_j)$ the number of documents containing $w_j$. The closer the value to zero, the more coherent the topic. NPMI-based coherence can use an external corpus.

Chang and colleagues (2009), in experiments where people were shown topics and asked to find an intruder word mixed in, show that models with better perplexity can produce topics that are **less** interpretable for people. So when choosing K one looks at coherence, at whether people can read and name the topics, and at the purpose of use together.

**In short:** perplexity measures predictive power, coherence interpretability, and the two do not always agree; the choice of K must be checked by human eyes in the end.

## Embedding-based methods: BERTopic

Since LDA uses bag-of-words, it does not know the meaning of words: "password" and "passcode" are two separate words for it, and short texts carry little co-occurrence information. **Embedding-based topic modeling** first turns documents into dense vectors that carry meaning (embeddings) with a language model, then clusters these vectors and reads each cluster as a topic. The most common example is **BERTopic** by Grootendorst (2022):

```mermaid
flowchart LR
  A["Documents"] --> B["Embedding<br/>(sentence-transformer)"]
  B --> C["Dimension reduction<br/>(UMAP)"]
  C --> D["Clustering<br/>(HDBSCAN)"]
  D --> E["Words of each cluster<br/>(c-TF-IDF)"]
  E --> F["Topic: most distinctive words"]
```

**c-TF-IDF** in the last step merges all documents of a cluster into one large document and measures how distinctive each word is for that cluster: $W_{t,c} = \text{tf}_{t,c} \cdot \log\left(1 + \frac{A}{f_t}\right)$. Here $\text{tf}_{t,c}$ is the word's frequency in the cluster, $f_t$ its total frequency across all clusters and $A$ the average number of words per cluster. Dimension reduction is covered on the [manifold learning](#manifold) page and clustering on the [HDBSCAN](#hiyerarsik) page.

Embedding-based methods differ from LDA in two important ways. First, they use meaning; they are much better on short texts and synonyms. Second, they usually assign each document to **a single** topic; a document being a mixture of several topics, as in LDA, is not modelled naturally. HDBSCAN also leaves documents that fit no cluster as "outliers" (topic −1), and this share can be high.

**In short:** BERTopic turns documents into embeddings, clusters them and names each cluster by its most distinctive words with c-TF-IDF; it uses meaning but assigns documents to a single topic instead of a mixture.

## Benefits, drawbacks and use cases

| Method | Benefit | Drawback | When? |
|---|---|---|---|
| LDA | Document = topic mixture; probabilistic and interpretable; light, needs no GPU | Does not know word meaning; weak on short texts; sensitive to preprocessing (stop words, lemmatization) and K | Long documents, texts with several themes, using topic proportions as input to another model |
| NMF | Fast, deterministic, sharp topics with TF-IDF | No probabilistic interpretation; does not know word meaning | Quick exploration, medium-length texts |
| BERTopic | Uses meaning; strong on short texts and synonyms; can find K itself | One topic per document; cost of the embedding model and computation; many "outlier" documents possible | Short texts (complaints, reviews, tweets), multilingual or meaning-heavy collections |

Typical use cases are splitting customer complaints and call-centre notes into themes, summarising open-ended survey answers, finding the complaints and praise that stand out in product reviews, organising news and article archives, and tracking how topics change over time.

**In short:** LDA stands out on long, multi-theme texts and BERTopic on short, meaning-heavy texts; in every case the topics need to be named by human eyes.

## Where do sources differ?

| Topic | Difference | What to do |
|---|---|---|
| Prior parameter names | Some sources call the topic-word prior β, others η; scikit-learn uses `doc_topic_prior` and `topic_word_prior` | Check which parameter belongs to which distribution |
| Choosing K | Some sources recommend perplexity; Chang and colleagues and later work recommend coherence and human evaluation | Narrow candidate K values with coherence, then read the topics |
| Preprocessing | For LDA, stop-word removal and lemmatization are considered essential; BERTopic recommends passing documents as they are | Preprocess according to the method; in BERTopic apply cleaning only in the c-TF-IDF step |
| Coherence measure | UMass, UCI, NPMI and C_v give different value ranges | Compare with the same measure; interpret the ranking, not the absolute value |

**In short:** parameter names, the criterion for choosing K, preprocessing and the coherence measure vary across sources.

## Simulation: LDA recovering the topics

The simulation re-enacts the classic "bars" experiment of Griffiths and Steyvers: a vocabulary of 25 words is drawn as a 5 × 5 grid and the true topics are the rows and columns of this grid. Collapsed Gibbs sampling runs from scratch in the browser.

<!-- sim -->

A few things worth trying:

- **Default settings (K = 10, 150 iterations):** in three trials 8–10 of the 10 true topics are recovered with cosine similarity above 0.9.
- **Lower the iterations to 5:** the chain has not reached equilibrium and no topic is recovered; the grids look blurred.
- **K = 6:** with fewer topics than the true number, bars merge and only 1–3 topics are found cleanly.
- **K = 14:** with too many topics, 8–9 true topics are still found, but some topics look scattered or split.
- **β = 0.9:** topics flatten and the number recovered drops to 6–7.
- **α = 0.05:** although the data was generated with many topics per document, the model is forced to squeeze documents into few topics; the mean number of topics per document falls from 3.3–3.6 to 2.5 and only 1–4 topics are found. A prior that does not fit the data spoils the result.

**In short:** LDA can recover topics from co-occurrence information, but it needs enough iterations, a suitable K and α and β that fit the data.

## In Python

We generated a synthetic collection imitating bank customer complaints (the words are Turkish): 4 true topics ("card fee", "loan application", "mobile app", "branch service") and common words in every topic. We ran four experiments: checking the hand-worked Gibbs step; how well LDA and NMF recover the true topics; test perplexity and UMass coherence for different K; and the effect of α on the number of topics per document.

```python
import numpy as np, pandas as pd, warnings
from sklearn.decomposition import LatentDirichletAllocation, NMF
from sklearn.feature_extraction.text import CountVectorizer, TfidfVectorizer
warnings.filterwarnings("ignore")

# Bank customer complaints: 4 true topics, each weights its own words (Turkish words kept as data)
topics = {"card fee": "kart aidat ücret iade yıllık kesinti limit",
           "loan application": "kredi başvuru faiz onay ret taksit belge",
           "mobile app": "uygulama giriş şifre hata güncelleme ekran donma",
           "branch service": "şube bekleme sıra personel randevu kuyruk ilgisiz"}
common = "banka müşteri hizmet sorun talep işlem".split()
vocab = sorted({w for v in topics.values() for w in v.split()} | set(common)); V = len(vocab); ix = {w: i for i, w in enumerate(vocab)}
phi = np.full((4, V), 0.02)
for k, v in enumerate(topics.values()):
    for w in v.split(): phi[k, ix[w]] += 1.0
    for w in common: phi[k, ix[w]] += 0.4
phi /= phi.sum(1, keepdims=True)
r = np.random.default_rng(0)
def make_docs(n, alpha):
    docs, thetas = [], []
    for _ in range(n):
        th = r.dirichlet([alpha] * 4); L = r.integers(15, 40)
        z = r.choice(4, L, p=th); docs.append(" ".join(vocab[r.choice(V, p=phi[k])] for k in z)); thetas.append(th)
    return docs, np.array(thetas)
docs, theta = make_docs(1500, 0.3)

# 1) Hand example: one step of collapsed Gibbs sampling (K = 2, α = 0.5, β = 0.1, V = 6)
n_dk = np.array([3, 1]); n_kw = np.array([5, 1]); n_k = np.array([20, 18]); a, b, Vs = 0.5, 0.1, 6
p = (n_dk + a) * (n_kw + b) / (n_k + Vs * b)
print("1) Gibbs step: topic probabilities for the word 'aidat' (annual fee)")
print(pd.DataFrame({"topic": [1, 2], "n_dk + α": n_dk + a, "(n_kw + β)/(n_k + Vβ)": ((n_kw + b) / (n_k + Vs * b)).round(4),
                    "product": p.round(4), "probability": (p / p.sum()).round(3)}).to_string(index=False))

# 2) LDA and NMF: how well do they recover the true topics?
cv = CountVectorizer(token_pattern=r"\S+"); X = cv.fit_transform(docs); voc = np.array(cv.get_feature_names_out())
lda = LatentDirichletAllocation(4, learning_method="batch", max_iter=50, random_state=0).fit(X)
tf = TfidfVectorizer(token_pattern=r"\S+").fit(docs); nmf = NMF(4, random_state=0, max_iter=500).fit(tf.transform(docs))
def match(comp, voc_):
    P = np.zeros((4, V)); order = [ix[w] for w in voc_]
    P[:, order] = comp / comp.sum(1, keepdims=True)
    cos = (phi @ P.T) / np.outer(np.linalg.norm(phi, axis=1), np.linalg.norm(P, axis=1))
    return cos.max(1)
rows = []
for name, m, vv in [("LDA", lda, voc), ("NMF (TF-IDF)", nmf, np.array(tf.get_feature_names_out()))]:
    tops = [" ".join(vv[np.argsort(-c)[:4]]) for c in m.components_]
    rows.append([name, f"{match(m.components_, vv).mean():.3f}", " | ".join(tops)])
print("\n2) Similarity to the true topics (mean cosine of the best match) and the 4 most likely words")
print(pd.DataFrame(rows, columns=["method", "similarity", "most likely words of the topics"]).to_string(index=False))

# 3) Number of topics K: perplexity and coherence (UMass)
Xb = (X > 0).astype(int); D = Xb.T @ Xb; df = np.asarray(Xb.sum(0)).ravel(); D = D.toarray()
def umass(comp, top=6):
    sk = []
    for c in comp:
        t = np.argsort(-c)[:top]; s = 0
        for i in range(1, top):
            for j in range(i): s += np.log((D[t[i], t[j]] + 1) / df[t[j]])
        sk.append(s)
    return np.mean(sk)
Xtr, Xte = X[:1200], X[1200:]; rows = []
for K in [2, 3, 4, 6, 8, 12]:
    m = LatentDirichletAllocation(K, learning_method="batch", max_iter=50, random_state=0).fit(Xtr)
    rows.append([K, f"{m.perplexity(Xte):.1f}", f"{umass(m.components_):.2f}"])
print("\n3) Choosing K (lower test perplexity is better, UMass coherence closer to 0 is better)")
print(pd.DataFrame(rows, columns=["K", "test perplexity", "UMass coherence"]).to_string(index=False))

# 4) Effect of α: how many topics per document?
rows = []
for alpha in [0.01, 0.3, 1.0]:
    m = LatentDirichletAllocation(4, doc_topic_prior=alpha, learning_method="batch", max_iter=50, random_state=0).fit(X)
    th = m.transform(X)
    rows.append([alpha, f"{(th.max(1) > 0.8).mean():.2f}", f"{(th > 0.1).sum(1).mean():.2f}"])
print("\n4) Document-topic prior α (data generated with α = 0.3)")
print(pd.DataFrame(rows, columns=["α", "share of documents with 80%+ on one topic", "mean topics per document (> 0.1)"]).to_string(index=False))
```

Output:

```
1) Gibbs step: topic probabilities for the word 'aidat' (annual fee)
 topic  n_dk + α  (n_kw + β)/(n_k + Vβ)  product  probability
     1       3.5                 0.2476   0.8665        0.907
     2       1.5                 0.0591   0.0887        0.093

2) Similarity to the true topics (mean cosine of the best match) and the 4 most likely words
      method similarity                                                                                       most likely words of the topics
         LDA      0.999 donma uygulama ekran güncelleme | kesinti kart aidat iade | taksit başvuru ret faiz | personel randevu kuyruk bekleme
NMF (TF-IDF)      0.994    donma güncelleme hata uygulama | faiz taksit başvuru kredi | ücret aidat kart iade | bekleme randevu personel şube

3) Choosing K (lower test perplexity is better, UMass coherence closer to 0 is better)
 K test perplexity UMass coherence
 2            30.6           -9.76
 3            28.9           -8.89
 4            26.4           -6.63
 6            28.3           -7.35
 8            29.6           -8.63
12            31.9           -8.05

4) Document-topic prior α (data generated with α = 0.3)
   α share of documents with 80%+ on one topic mean topics per document (> 0.1)
0.01                                      0.40                             1.98
0.30                                      0.23                             2.19
1.00                                      0.11                             2.43
```

What the results show:

- **Gibbs step:** the code gives exactly the probabilities in the table (0.907 and 0.093).
- **LDA and NMF:** both recover the 4 true topics almost perfectly (mean cosine 0.999 for LDA, 0.994 for NMF). The most likely words are enough to name the topics clearly: "donma, uygulama, ekran, güncelleme" (freeze, app, screen, update) is the mobile app topic, and "taksit, başvuru, ret, faiz" (instalment, application, rejection, interest) the loan application topic. The common words ("banka", "müşteri": bank, customer) do not enter any topic's most likely words.
- **Choosing K:** test perplexity (26.4) and UMass coherence (−6.63) are best at K = 4, the true number of topics. As K grows, perplexity gets worse again and coherence drops; the extra topics are split, less coherent pieces of the true topics. On real data the two measures may not agree this clearly.
- **α:** as α shrinks, the share of documents with more than 80% weight on one topic rises from 0.11 to 0.40, and the mean number of topics per document falls from 2.43 to 1.98. α directly sets how "single-topic" the model sees documents.

**In short:** on simple, well-separated topics LDA and NMF find the topics almost perfectly; K should be narrowed with coherence and perplexity, and α chosen according to text length.

## Common problems and how to solve them

**The most likely words of the topics are words that occur everywhere, like "and, a, for, customer".** Stop words and very frequent words were not removed. Use a stop-word list and drop words that occur in a very large share of documents (`max_df`) and very rare words (`min_df`).

**The same topic appears several times with small differences.** K is too large. Reduce K by looking at coherence, or merge similar topics.

**Topics are meaningless on short texts.** Short texts carry little co-occurrence information. Lower α, merge short texts (e.g. the same customer's complaints), or switch to an embedding-based method such as BERTopic.

**Different topics appear on every run.** LDA's objective has many local optima. Run with several seeds and check topic stability, increase the iterations, and use the most stable topics in reports.

**"password" and "passcode" end up in different topics.** Bag-of-words does not know synonyms. Use lemmatization and a synonym dictionary, or switch to an embedding-based method.

**In BERTopic most documents are in the "outlier" topic (−1).** HDBSCAN's minimum cluster size is large or the embeddings do not separate. Lower `min_cluster_size`, use the outlier reduction step that assigns outlier documents to the nearest topic, or change the clustering method.

**In short:** remove stop words and overly frequent or rare words, choose K with coherence, lower α on short texts or switch to an embedding-based method, and check the stability of results with several seeds.

## Test yourself

<details><summary>1. A document's topic proportions are θ = (0.6, 0.4), and the probability of the word "interest" in the two topics is 0.05 and 0.20. What is the probability of seeing "interest" in this document?</summary>

$0.6 \times 0.05 + 0.4 \times 0.20 = 0.03 + 0.08 = 0.11$.
</details>

<details><summary>2. For short customer reviews (10 words on average), would you choose a small or large α? Why?</summary>

Small. A short review usually talks about a single topic; a small α is the prior that makes documents concentrate on few topics.
</details>

<details><summary>3. In a Gibbs step, what two things determine the probability of assigning a word to a topic?</summary>

How much the document uses that topic ($n_{d,k} + \alpha$) and how much the topic uses that word ($(n_{k,w} + \beta)/(n_k + V\beta)$). The word is pulled to the topic that dominates its document and already contains the word often.
</details>

<details><summary>4. One LDA model has better perplexity, but its topics are harder for people to interpret. Is this possible? Which would you decide by?</summary>

It is possible; Chang and colleagues (2009) show it experimentally. Perplexity measures predictive power, while coherence and human evaluation measure interpretability. If the goal is exploration and reporting, decide by coherence and human evaluation; if the goal is producing input for another model, decide by the success of the downstream model.
</details>

<details><summary>5. What are two key differences between LDA and BERTopic?</summary>

LDA uses bag-of-words and does not know word meaning; BERTopic uses meaning through embeddings. LDA models each document as a mixture of topics; BERTopic usually assigns each document to a single cluster (topic).
</details>

<details><summary>6. You want to track the monthly change in complaint topics at a bank. Do you retrain the topic model every month? Why?</summary>

Retraining from scratch every month changes the topics' numbers and contents and makes comparison across months hard. A better route is to score new months with a fixed model, retrain periodically and match the new topics to the old ones; BERTopic's dynamic topic modeling and time series extensions of LDA (dynamic topic models) were developed for this purpose.
</details>

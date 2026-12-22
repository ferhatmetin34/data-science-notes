## Why does this topic exist?

Everything an LLM knows comes from its training data and is spread across its weights. This knowledge has three limits: it contains nothing after the date training ended, it has never seen company-specific documents (internal regulations, product manuals, contracts), and when the model does not know something it may produce a fluent but wrong answer instead of saying so. Retraining the model with new knowledge is expensive and does not show where the knowledge came from.

**RAG (Retrieval-Augmented Generation)** is an architecture that, before answering a question, finds the relevant document chunks with a search system, adds them to the model's context and asks the model to base its answer on these chunks. In the words of Lewis and colleagues (2020), the model uses, in addition to the **parametric memory** in its weights, a **non-parametric memory** that can be updated on demand and whose sources can be shown. When the knowledge changes, it is enough to update the index, not the model.

```mermaid
flowchart LR
    subgraph Preparation
    A[Documents] --> B[Chunk] --> C[Embedding] --> D[(Vector index)]
    A --> E[(Word index, BM25)]
    end
    S[Question] --> F[Query embedding]
    F --> D --> G[Candidate chunks]
    S --> E --> G
    G --> H[Reranking] --> I[Top k chunks]
    I --> J[Instruction + chunks + question] --> K[LLM] --> L[Answer with sources]
```

The main idea of this page is this: the quality of RAG is largely capped by the quality of the retrieval step. If the right chunk does not reach the context, even the best model cannot give the right answer; if wrong chunks arrive, the model confidently answers wrongly on the basis of them. So we will measure retrieval and generation separately, retrieval first.

**In short:** RAG is an architecture that searches for the document chunks relevant to a question and lets the LLM ground its answer in them; knowledge can be kept current, sources can be shown, and quality depends above all on the quality of retrieval.

## The probabilistic frame of RAG

Writing RAG as a probability model makes clear what matters and why. Let the question be $x$, the answer $y$ and a retrieved document chunk $z$. The original RAG model sums the probability of the answer over possible documents:

$$P(y \mid x) = \sum_{z \in \text{top-}k(x)} P_\eta(z \mid x)\; P_\theta(y \mid x, z)$$

**Terms:**
- $P_\eta(z \mid x)$: the probability, according to the **retriever**, that chunk $z$ is relevant to this question; usually obtained by applying softmax to the similarity scores of the query and document embeddings. $\eta$ are the retriever's parameters.
- $P_\theta(y \mid x, z)$: the probability that the **generator** LLM produces the answer given the question and the chunk.
- $\text{top-}k(x)$: the best $k$ chunks found by the retriever; the sum is approximated over these instead of the whole corpus.

This formula is a mixture model: the answer is the average of the answers generated from each document, weighted by the documents' relevance probabilities. Today's practical RAG systems put the chunks into the context together rather than one at a time, and the model reads them all at once; but the intuition is the same.

**Worked example.** Three chunks are retrieved for a question. The retriever gives them relevance probabilities 0.6, 0.3 and 0.1. With the first chunk in context the generator produces the right answer with probability 0.9, with the second 0.5 and with the third 0.1. The total probability of the right answer is $0.6 \times 0.9 + 0.3 \times 0.5 + 0.1 \times 0.1 = 0.54 + 0.15 + 0.01 = 0.70$. Had the retriever given the right chunk 0.95 instead of 0.6, the result would rise clearly; improving the generator, by contrast, helps little when wrong chunks arrive. The formula is the mathematical form of the principle "fix retrieval first".

**In short:** RAG writes the probability of the answer as a mixture weighted by the relevance probabilities of the retrieved documents; if the retriever puts weight on wrong chunks, a good generator cannot save the result.

## Preparation: chunking the documents

**Chunking** is the process of splitting long documents into shorter text pieces that will be the units of retrieval and of what is added to the context. There are two reasons for chunking: a single embedding vector cannot represent every topic of a long document, and putting the whole document into the context is expensive and lowers quality because of the [lost-in-the-middle](#llm) effect.

Chunk size is like a bias-variance trade-off. Small chunks are pure in topic, so their embeddings are sharp and hit the right place in search; but the context an answer needs (say the title of a table or the subject of the previous sentence) may fall outside the chunk. Large chunks keep the context, but because they mix several topics their embeddings blur and they carry unnecessary text into the context. Common methods are:

- **Fixed-size chunking** splits the text into pieces of a given number of tokens, leaving some **overlap** between them. Overlap ensures that a sentence falling on the boundary between two chunks stays whole in at least one of them.
- **Recursive chunking** respects natural boundaries by splitting first at sections and paragraphs, then at sentences if needed, and only last at words.
- **Semantic chunking** splits where the embedding similarity of consecutive sentences drops, that is, where the topic changes.
- **Structure-based chunking** keeps headings, tables and code blocks unbroken and attaches the heading each chunk belongs to as extra information (metadata).

With fixed-size chunking the number of chunks follows a simple formula:

$$m = \left\lceil \frac{N - o}{c - o} \right\rceil$$

**Terms:**
- $N$: the number of tokens in the document.
- $c$: the chunk size (tokens).
- $o$: the overlap between consecutive chunks (tokens); $c - o$ is the step from one chunk to the next.
- $m$: the number of chunks; $\lceil \cdot \rceil$ means rounding up.

**Worked example.** Split a 10 000-token user manual into 500-token chunks with 100 tokens of overlap. Each chunk starts 400 tokens after the previous one, giving $\lceil 9900 / 400 \rceil = \lceil 24.75 \rceil = 25$ chunks. The text stored in the index totals $25 \times 500 = 12\,500$ tokens, so overlap increased storage and embedding cost by 25%. Raising the overlap to 250 tokens would give 39 chunks and almost double the cost. In practice, 200–800-token chunks with 10–20% overlap are a good start; the right value is found by testing on your own data with the retrieval metrics described below.

**In short:** chunking splits documents into retrieval units; small chunks are precise but lack context, large chunks keep context but blur; overlap reduces losses at boundaries and adds cost.

## Searching by words: BM25

**Lexical search** is a search approach based on exact matches between the words of the query and the document. The standard method of this family is **BM25** (Robertson and Zaragoza, 2009). BM25 improves the [TF-IDF](#metin) idea with two corrections: the benefit of a word repeating in a document saturates, and long documents are not rewarded just for being long.

$$\text{BM25}(q, D) = \sum_{t \in q} \text{IDF}(t)\; \frac{f(t, D)\,(k_1 + 1)}{f(t, D) + k_1\left(1 - b + b\,\dfrac{|D|}{\text{avgdl}}\right)}, \qquad \text{IDF}(t) = \ln\!\left(\frac{N - n_t + 0.5}{n_t + 0.5} + 1\right)$$

**Terms:**
- $t \in q$: each word of the query.
- $f(t, D)$: how many times word $t$ occurs in document $D$.
- $|D|$ and $\text{avgdl}$: the length of the document and the mean document length in the corpus.
- $k_1$: how fast repetition saturates; usually 1.2–2. As $f \to \infty$ the fraction approaches $k_1 + 1$, so repeating a word a hundred times does not push a document up without limit.
- $b$: the strength of length normalisation; 0 means none, 1 full normalisation, usually 0.75.
- $N$ and $n_t$: the number of documents and the number containing $t$. Rare words have a large IDF because they discriminate between documents more.

The formula comes from the probabilistic relevance model: the logarithm of the ratio of the probability that a document is relevant to the probability that it is not is derived by modelling word frequencies with a mixture of two Poisson distributions; BM25 is a practical approximation of that derivation.

**Worked example.** In a three-document corpus (texts in Turkish) the query is "kiralama ücreti" (rental fee). Document 1 is "bisiklet kiralama ücreti dakika başına alınır" (the bike rental fee is charged per minute, 6 words), Document 2 "aylık abonelikte ilk otuz dakika ücretsizdir ve kiralama sınırsızdır" (with a monthly subscription the first thirty minutes are free and rentals are unlimited, 9 words), Document 3 "kayıp kart için müşteri hizmetlerini arayın" (for a lost card call customer service, 6 words). The mean length is 7. "kiralama" occurs in two documents, so its IDF is $\ln(1.5/2.5 + 1) = 0.470$; "ücreti" occurs in only one, so its IDF is $\ln(2.5/1.5 + 1) = 0.981$. With $k_1 = 1.5$ and $b = 0.75$ Document 1 scores $0.502 + 1.048 = 1.551$, and Document 2 only $0.416$, all from "kiralama". The word "ücretsizdir" (is free of charge) in Document 2 does not match "ücreti" (its fee), because for BM25 they are two different character strings. Without stemming or character n-grams, word search is therefore weak for agglutinative languages such as Turkish.

BM25 is strong where exact matches matter: error codes ("E07"), product numbers, names of people and places, article numbers of laws. It is weak with synonyms and different phrasings: a user asking about the "price" cannot find a document that says "fee".

**In short:** BM25 is a word-search score that rewards matches of rare words, saturates the benefit of repetition and normalises for length; it is very good for codes and proper names and weak for synonyms and Turkish suffixes.

## Searching by meaning: dense embeddings

**Dense retrieval** is a search approach that embeds the query and the document chunks in the same vector space and ranks documents by their vector similarity to the query. These embeddings differ from the token embeddings on the [LLM](#llm) page: they represent a whole sentence or paragraph with one vector and are trained specifically for the question "do this query and this paragraph go together?".

The model used for retrieval is usually a **bi-encoder**: query and document are encoded independently by the same (or two separate) Transformers, and similarity is measured by the dot product of the vectors. The big advantage of independent encoding is that document vectors can be computed once in advance and stored; at query time only the query's vector is computed.

These models are trained with **contrastive learning**. A query is given together with a positive document that truly matches it and negative documents that do not, and the model is adjusted so that the similarity of the positive document is clearly higher than those of the negatives. The most common loss is **InfoNCE**:

$$\mathcal{L} = -\log \frac{\exp\big(s(q, d^+)/\tau\big)}{\exp\big(s(q, d^+)/\tau\big) + \sum_{j} \exp\big(s(q, d^-_j)/\tau\big)}$$

**Terms:**
- $s(q, d)$: the cosine similarity of the query and document vectors.
- $d^+$: the positive document; $d^-_j$: the negative documents. Often the positives of other queries in the same batch serve as negatives (in-batch negatives).
- $\tau$: temperature; a small $\tau$ magnifies similarity differences and forces the model to tell small differences apart.

This loss is the cross-entropy of a softmax classification in which the positive document is the correct class; the model therefore learns to solve "which of these candidate documents answers this question?". In theory, minimising InfoNCE maximises a lower bound on the mutual information between query and document (van den Oord and colleagues, 2018).

**Worked example.** A query has similarity 0.62 with its positive document, 0.58 with a **hard negative** (a paragraph on the same topic that does not contain the answer) and 0.20 with an easy negative. At $\tau = 1$ the softmax probabilities are 0.382, 0.367 and 0.251 and the loss is $-\ln 0.382 = 0.96$: the model can barely tell the positive from the hard negative. At $\tau = 0.05$ the probabilities become 0.690, 0.310 and 0.0002 and the loss drops to 0.37. The small temperature has magnified the 0.04 difference in similarity and turned training's attention to the hard negative. That is why good retrieval models deliberately use hard negatives in training.

When choosing an embedding model, language coverage (multilingual models are a must for Turkish), maximum input length, vector size (memory and speed) and retrieval performance measured on your own data all matter. General leaderboards (such as MTEB) are a good start but do not replace measuring with queries from your own domain.

**In short:** dense retrieval embeds the query and documents in one vector space and ranks by similarity; the models are trained with a contrastive loss that teaches them to separate the positive document from negatives, and they catch synonyms but can be weaker than word search on codes and rare proper names.

## Hybrid search and Reciprocal Rank Fusion

**Hybrid search** is an approach that combines the result lists of word search and dense search to bring together the strengths of both. The two methods' scores are on different scales (BM25 an unbounded positive number, cosine between −1 and 1), so adding the scores directly is meaningless. **Reciprocal Rank Fusion (RRF)** looks at ranks instead of scores (Cormack and colleagues, 2009):

$$\text{RRF}(d) = \sum_{r \in R} \frac{1}{k + \text{rank}_r(d)}$$

**Terms:**
- $R$: the result lists being merged (here BM25 and dense search).
- $\text{rank}_r(d)$: the rank of document $d$ in list $r$ (starting from 1); if the document is not in a list, that list contributes nothing.
- $k$: a smoothing constant, usually 60. A large $k$ shrinks the differences between top ranks and reduces the weight of being first in a single list.

**Worked example.** The BM25 list is D1, D3, D2 and the dense list D2, D1, D4. With $k = 60$, D1 scores $1/61 + 1/62 = 0.03252$, D2 $1/63 + 1/61 = 0.03227$, D3 $1/62 = 0.01613$ and D4 $1/63 = 0.01587$. The merged order is D1, D2, D3, D4. Documents near the top of both lists come forward; documents in only one list fall back. This is RRF's strength, but sometimes also its weakness: in the Python section we will see a document that only dense search found correctly fall behind a wrong document that sat in the middle of both lists.

**In short:** hybrid search combines word and meaning search; RRF ignores score scales, looks only at ranks and rewards documents that are high in both lists.

## Approximate nearest neighbours: vector indexes

With an index of a million chunks, computing a million cosines per query, that is, doing an **exact (brute-force) search**, means $O(n\,d)$ work and keeping every vector in memory. **Approximate nearest neighbour (ANN) search** methods find the great majority of the true nearest neighbours, without a guarantee, but with far fewer distance computations. The trade-off is measured with **recall@k**: how many of the $k$ neighbours a method finds are among the true $k$ nearest neighbours.

Why is this problem hard in high dimensions? Because of the [curse of dimensionality](#knn), distances between random points become similar, and classic tree structures (such as k-d trees) have to visit almost every node beyond a few dozen dimensions. ANN indexes therefore give up exactness.

### IVF: cluster first, then search inside clusters

**IVF (Inverted File Index)** is an index that splits the vectors in advance into $n_{\text{list}}$ clusters with [k-means](#kmeans) and, when a query arrives, looks only at the vectors inside the $n_{\text{probe}}$ clusters whose centres are closest to the query. The search costs roughly

$$\text{work} \approx n_{\text{list}} + n_{\text{probe}} \cdot \frac{n}{n_{\text{list}}}$$

distance computations.

**Terms:**
- $n$: the number of vectors in the index.
- $n_{\text{list}}$: the number of clusters; the first term is the comparison of the query with all cluster centres.
- $n_{\text{probe}}$: the number of clusters searched; the second term is the number of vectors in those clusters (assuming equal-sized clusters).

The number of clusters that balances the two terms is found by taking the derivative: the work is smallest around $n_{\text{list}} = \sqrt{n_{\text{probe}}\, n}$. That is why a few times $\sqrt{n}$ is recommended for $n_{\text{list}}$ in practice.

**Worked example.** With $n = 1\,000\,000$ vectors, $n_{\text{list}} = 1000$ and $n_{\text{probe}} = 10$, a query looks at 1000 centres and on average $10 \times 1000 = 10\,000$ vectors; 11 000 distance computations in total, 1.1% of exact search. The price: if the query lies near the edge of a cluster, some of its true neighbours are in a neighbouring cluster and are missed if it is not searched. Raising $n_{\text{probe}}$ increases recall and grows the work linearly.

Memory is a separate problem. A million 768-dimensional 32-bit vectors take $10^6 \times 768 \times 4 = 3.07$ GB. **Product quantization (PQ)** splits each vector into, say, 96 sub-vectors and replaces each sub-vector with the nearest code (1 byte) in a 256-word codebook; at 96 bytes per vector the total is 96 MB, a 32-fold compression. Distances are computed approximately from the compressed codes and accuracy drops somewhat; that is why candidates found with PQ are often re-ranked with the full vectors.

### HNSW: walking a small-world graph

**HNSW (Hierarchical Navigable Small World)** is an index that builds a multi-layer graph linking each vector to a few close neighbours and searches by walking along this graph towards the query in greedy steps (Malkov and Yashunin, 2018). The idea comes from the observation in social networks that "anyone can be reached in six steps": if a graph has short links to close neighbours and a few long links that jump to distant regions, any point can be reached from any other in few steps.

The layers of the graph work like a skip list. Each vector's top layer is chosen at random, and the probability that a vector is in layer $\ell$ or higher is $e^{-\ell / m_L}$, with $m_L = 1/\ln M$. Upper layers have few nodes and long links; the search starts at the top, finds the node closest to the query in each layer and goes down one layer. The bottom layer contains every vector, and there a wider search is done with a candidate list of length **efSearch**.

**Terms:**
- $M$: the number of neighbours each node links to during construction; a larger $M$ means better recall, more memory and a longer build.
- **efConstruction**: the length of the candidate list used to find neighbour candidates during construction.
- **efSearch**: the length of the candidate list kept during search; it must be at least $k$, and as it grows recall and work rise together.

**Worked example.** For a million vectors and $M = 16$, $m_L = 1/\ln 16$, and the probability that a vector is in at least layer 1 is $e^{-\ln 16} = 1/16$. The expected numbers of nodes are 1 000 000 in layer 0, 62 500 in layer 1, 3906 in layer 2, 244 in layer 3 and 15 in layer 4. Because each layer has a sixteenth of the nodes of the one below, there are about $\log_{16} n$ layers, and descending through the upper layers brings the search to the right region with a few dozen distance computations.

A less known detail behind HNSW's success is its **neighbour selection heuristic**: a candidate is not added to the link list if it is closer to an already chosen neighbour than to the base node. This way links do not pile up in one direction and the bridges between clusters are kept. In the simulation you will see recall drop clearly on clustered data when this heuristic is switched off. HNSW usually gives higher recall and lower latency than IVF, but it keeps all vectors and the graph in memory and handles deletions poorly; IVF combined with PQ is memory-friendly for very large indexes.

**In short:** ANN indexes give up a little exactness and speed up search by hundreds of times; IVF splits into clusters and looks only at nearby ones, HNSW walks towards the query on a neighbourhood graph; in both, the trade-off between recall and work is tuned with one parameter ($n_{\text{probe}}$, efSearch).

## Two-stage retrieval: reranking and HyDE

**Reranking** is the process of re-scoring and re-ordering a few dozen candidates found by a fast first-stage method with a slower but more accurate model. The second stage usually uses a **cross-encoder**: query and document are fed together into a single Transformer, and the model produces a relevance score by looking at the relations between every word of the two texts. In a bi-encoder the query and the document are turned into vectors without ever seeing each other; in a cross-encoder attention works across the two texts. A cross-encoder is therefore much more accurate, but document vectors cannot be precomputed and every query-document pair needs its own forward pass. The two-stage setup is therefore natural: the first stage quickly filters a hundred candidates out of millions of documents (high recall), and the second stage carefully ranks these hundred (high precision).

**HyDE (Hypothetical Document Embeddings)** is a technique that, instead of the query itself, has an LLM write a hypothetical paragraph that could answer the query and searches with the embedding of that paragraph (Gao and colleagues, 2022). The reasoning is that a short question and a long answer paragraph have different forms and may fall far apart in vector space, while a text that looks like an answer is closer to real answer paragraphs. The facts in the hypothetical answer may be wrong, but it is used only for search and never shown to the user. The price is an extra LLM call per query, that is, extra latency and cost. Other techniques serve a similar purpose: rewriting the query in several forms and merging the results (multi-query), or turning an incomplete follow-up such as "and what about students?" that depends on the conversation into a stand-alone question (query rewriting).

**In short:** a fast first stage finds a broad candidate set and a slow but accurate cross-encoder re-ranks these candidates; HyDE and query rewriting bring the query closer to the language of the documents and raise first-stage recall.

## Measuring retrieval

To evaluate a RAG system, the retrieval step must first be measured independently of generation. This needs a labelled test set that shows, for each query, which chunks are truly relevant. These labels can be written by domain experts, derived from real user questions and clicks, or produced by having an LLM generate questions from documents and then checking them by hand. Retrieval metrics are the same as the [ranking metrics](#ranking-metrics):

- **Recall@k** is the share of relevant chunks found among the first $k$ results. It is the most important metric for RAG, because if the $k$ chunks that enter the context do not contain the relevant information, the model cannot use it.
- **Precision@k** is the share of the first $k$ results that are relevant. Low precision fills the context with unnecessary text, raises cost and can push the model to rely on the wrong chunk.
- **MRR (Mean Reciprocal Rank)** is the average over queries of the inverse rank of the first relevant result; for questions with a single correct chunk it measures how high that chunk sits.
- **nDCG@k** adds up relevant results with weights that fall logarithmically with rank and divides the sum by the value of the best possible ranking; it can also use graded relevance labels (very relevant, somewhat relevant).

$$\text{DCG@}k = \sum_{i=1}^{k} \frac{\text{rel}_i}{\log_2(i + 1)}, \qquad \text{nDCG@}k = \frac{\text{DCG@}k}{\text{IDCG@}k}$$

**Terms:**
- $\text{rel}_i$: the relevance grade of the result at rank $i$ (1 or 0 in the binary case).
- $\log_2(i + 1)$: the rank penalty; 1 at rank one, 1.585 at rank two, 2.322 at rank four.
- $\text{IDCG@}k$: the DCG when relevant results are placed in the best order (at the top); it brings nDCG between 0 and 1.

**Worked example.** For a query the relevant chunks are {D2, D5} and the system returns D1, D2, D7, D5, D9 in that order. Only D2 is in the first three results, so recall@3 $= 1/2$, recall@5 $= 2/2 = 1$, precision@5 $= 2/5$, and since the first relevant result is at rank two the reciprocal rank is $1/2$. DCG@5 $= 1/\log_2 3 + 1/\log_2 5 = 0.631 + 0.431 = 1.062$, the ideal IDCG@5 $= 1 + 0.631 = 1.631$, and nDCG@5 $= 0.651$.

Once retrieval is good, generation is evaluated with separate measures: whether the answer is faithful to the retrieved chunks (**faithfulness**, no invention), whether it actually answers the question (**answer relevance**), and whether the cited sources really support the answer (**citation accuracy**). Computing these measures and monitoring them in a live system is covered on the [LLMOps](#llmops) page.

**In short:** retrieval is measured separately from generation on a labelled test set with recall@k, precision@k, MRR and nDCG; for RAG the most critical metric is recall@k, because information that does not reach the context cannot be used in the answer.

## Citing sources and keeping the index fresh

One of RAG's biggest promises is that it can show the source of an answer. For this, every chunk is stored with **metadata** such as the document name, section heading, page or article number, date and access rights. The instruction asks the model to write the chunk id next to each claim, and before the answer is shown to the user the system checks that these ids really are among the retrieved chunks. If the model cannot find the relevant information in the context, it should be steered to say "this information is not in the given documents" instead of inventing; this is written explicitly in the instruction and tested in the test set with questions whose answers are not in the documents.

Metadata is also used for **filtering**: searching only documents the user is allowed to see, only the current version, or only documents after a given date. The access filter must be applied at the retrieval stage; retrieving an unauthorised document first and then telling the model "do not use this" is not safe.

**Keeping the index fresh** means regenerating chunks and embeddings as documents change and removing old versions from the index. If each chunk carries the document id and a hash of its content, only changed documents need reprocessing. The chunks of a deleted document must also be removed from the index; otherwise the system keeps confidently repeating a rule that no longer applies. Changing the embedding model requires recomputing the whole index, because the vectors of two different models do not live in the same space.

**In short:** each chunk is stored with metadata carrying its source and access rights; citations are verified, the access filter is applied during retrieval, and changed and deleted documents are reflected in the index at once.

## Where do sources disagree?

| Topic | Difference | What to do |
|---|---|---|
| IDF in BM25 | Robertson's classic IDF can be negative for frequent words; Lucene and Elasticsearch add +1 to the formula; the `rank_bm25` library replaces negative values with a small constant | Do not compare scores across libraries; pick one implementation for consistency |
| Chunk size | Some guides recommend 256 tokens, others 1000 | Compare a few sizes on your own test set with recall@k |
| Hybrid fusion | Some sources recommend RRF, others a weighted sum of normalised scores | Start with RRF, which needs no tuning; if you have labelled data, tune the weight of a weighted sum |
| Similarity measure | Cosine, dot product and Euclidean distance can give different results; for vectors normalised to unit length all three give the same ranking | Use the measure the embedding model was trained with and normalise the vectors |
| Benefit of HyDE | The original paper reports a clear gain; with strong current embedding models the gain can be small or zero | Try it on your own data, counting the latency cost too |
| RAG versus long context | Some sources argue very long context windows make RAG unnecessary; others stress cost, latency and the lost-in-the-middle effect | Prefer long context for small, fixed document sets and RAG for large or frequently changing ones |

**In short:** sources give different advice on the IDF formula, chunk size, fusion method, similarity measure and the benefit of HyDE; all of them should be chosen by measuring on your own labelled data.

## Simulation: the trade-off between recall and work in vector search

The simulation shows the embeddings of document chunks as two-dimensional points. Switch between IVF, HNSW and exact search and play with the parameters to compare the accuracy of the neighbours found (recall@10) with the work spent (the number of distance computations).

<!-- sim -->

A few things worth trying:

- With 2000 clustered vectors and IVF at $n_{\text{list}} = 40$, $n_{\text{probe}} = 1$, the mean recall@10 is 0.848 and the work 97 distance computations per query (4.8% of exact search). With $n_{\text{probe}} = 2$ recall rises to 0.978 and with $n_{\text{probe}} = 4$ to 0.999, while the work rises to 146 and 237.
- With $n_{\text{list}} = 100$ and $n_{\text{probe}} = 1$ the clusters are smaller and recall falls to 0.763; with the same $n_{\text{list}}$, $n_{\text{probe}} = 4$ brings recall to 0.999 at 192 computations.
- In HNSW with $M = 6$ and efSearch $= 16$, recall is 1.000 at 92 computations (a 21.7-fold speed-up). Switching neighbour selection to "only the M nearest neighbours" drops recall to 0.894; with $M = 12$ it falls to 0.827, and even raising efSearch to 60 does not save it, because the bridges between clusters have been pruned.
- With $M = 2$ even the heuristic cannot keep the graph connected and recall falls to 0.733; $M = 3$ is enough.
- Two dimensions are an easy case. In the 64-dimensional experiment in the Python section the same IVF setting ($n_{\text{probe}} = 1$) leaves recall at only 0.353; in high dimensions the parameters must be chosen more generously.

**In short:** $n_{\text{probe}}$ in IVF and efSearch in HNSW are the knobs that trade recall for work; HNSW's neighbour selection heuristic keeps the graph connected on clustered data.

## With Python

The code below needs no internet connection, no API key and no downloaded model; it uses only `numpy` and `faiss-cpu`. It first compares BM25, dense search and hybrid search on the ten-document help centre of a city bike-share service (in Turkish, with English glosses in the comments). For dense search it uses a small hand-written concept dictionary that imitates the behaviour of a learned embedding model; a real system would use a multilingual trained model instead. It then checks the hand-worked metric example and compares IVF and HNSW with exact search on 50 000 vectors in 64 dimensions.

```python
import math, re
import numpy as np
import faiss

# 1) A small help centre for a city bike-share service (texts in Turkish, glosses in comments)
docs = {
 "B1": "Bisiklet kiralama ücreti dakika başına alınır, ilk kilit açma 5 TL'dir.",
 "B2": "Aylık abonelikte her sürüşün ilk 30 dakikası ücretsizdir.",
 "B3": "Kartınızı kaybettiyseniz uygulamadan kartı bloke edip yenisini isteyin.",
 "B4": "E07 hata kodu kilidin açılmadığını gösterir; bisikleti yuvaya geri itip tekrar deneyin.",
 "B5": "Öğrenciler belgeleriyle başvurursa abonelik %40 indirimlidir.",
 "B6": "Bisikleti istasyon dışında bırakırsanız 150 TL ceza uygulanır.",
 "B7": "Sürüş sırasında lastik patlarsa en yakın istasyona yürüyerek götürün, süre ücretlendirilmez.",
 "B8": "Kask kullanımı zorunlu değildir ama önerilir.",
 "B9": "Hesabınızdaki para iadesi 3 iş günü içinde kartınıza yansır.",
 "B10": "E12 hata kodu ödeme alınamadığını gösterir; kart bilgilerinizi güncelleyin.",
}
# Query -> truly relevant documents (human labels). Queries mean: "how much does renting cost",
# "I got a payment-failed warning", "what does E07 mean", "is there a student discount",
# "the tyre burst, what should I do", "when does the refund arrive"
queries = {
 "kiralamanın fiyatı ne kadar": {"B1"},
 "parasını ödeyemedim uyarısı çıktı": {"B10"},
 "E07 ne demek": {"B4"},
 "talebe indirimi var mı": {"B5"},
 "teker patladı ne yapayım": {"B7"},
 "geri ödeme ne zaman gelir": {"B9"},
}

def words(m):
    return re.findall(r"[a-zçğıöşü0-9]+", m.replace("İ", "i").replace("I", "ı").lower())

# 2) BM25 (Lucene form): word matches + rarity + length normalisation
def bm25_scores(query, doc_list, k1=1.5, b=0.75):
    D = [words(d) for d in doc_list]
    N, avg = len(D), sum(map(len, D)) / len(D)
    score = np.zeros(N)
    for t in set(words(query)):
        n = sum(t in d for d in D)
        idf = math.log((N - n + 0.5) / (n + 0.5) + 1)
        for i, d in enumerate(D):
            f = d.count(t)
            score[i] += idf * f * (k1 + 1) / (f + k1 * (1 - b + b * len(d) / avg))
    return score

# 3) Toy "dense" embedding: a hand-written concept dictionary that imitates what a learned model does
#    (it maps Turkish word forms and synonyms to shared concepts).
#    A real system uses a trained model instead (e.g. a multilingual sentence-transformer).
concept = {"fiyat": "ücret", "fiyatı": "ücret", "ücreti": "ücret", "ücretsizdir": "ücret", "ücretlendirilmez": "ücret", "tl": "ücret",
          "para": "ödeme", "parasını": "ödeme", "ödeme": "ödeme", "ödeyemedim": "ödeme", "iadesi": "iade", "geri": "iade",
          "indirim": "indirim", "indirimi": "indirim", "indirimlidir": "indirim", "öğrenciler": "öğrenci", "talebe": "öğrenci",
          "lastik": "lastik", "teker": "lastik", "patlarsa": "arıza", "patladı": "arıza", "hata": "arıza", "uyarısı": "arıza",
          "kart": "kart", "kartınızı": "kart", "kartı": "kart", "kartınıza": "kart", "kiralama": "kiralama", "kiralamanın": "kiralama",
          "sürüş": "kiralama", "sürüşün": "kiralama", "abonelik": "abonelik", "abonelikte": "abonelik", "zaman": "süre",
          "gün": "süre", "günü": "süre", "dakika": "süre", "dakikası": "süre", "ceza": "ceza", "istasyon": "istasyon",
          "istasyona": "istasyon", "kask": "kask", "kilit": "kilit", "kilidin": "kilit"}
axes = sorted(set(concept.values()))
def embed(m):
    v = np.zeros(len(axes))
    for w in words(m):
        if w in concept: v[axes.index(concept[w])] += 1
    return v / (np.linalg.norm(v) or 1)

ids, texts = list(docs), list(docs.values())
E = np.array([embed(m) for m in texts])

def rank(score):  # a document scoring 0 is not a candidate (BM25 engines also return only matches)
    return [ids[i] for i in np.argsort(-score, kind="stable") if score[i] > 0]
def rrf(*lists, k=60):
    s = {}
    for L in lists:
        for r, d in enumerate(L): s[d] = s.get(d, 0) + 1 / (k + r + 1)
    return sorted(s, key=lambda d: -s[d])

def recall_at(result, relevant, k): return len(set(result[:k]) & relevant) / len(relevant)
def rr(result, relevant): return next((1 / (i + 1) for i, d in enumerate(result) if d in relevant), 0)

summary = {"BM25": [], "dense": [], "hybrid (RRF)": []}
for s, relevant in queries.items():
    a = rank(bm25_scores(s, texts)); b = rank(E @ embed(s)); h = rrf(a, b)
    for name, L in zip(summary, [a, b, h]): summary[name].append((recall_at(L, relevant, 1), rr(L, relevant)))
    print(f"{s:36s} BM25 {a[:2]}  dense {b[:2]}  hybrid {h[:2]}")
for name, v in summary.items():
    v = np.array(v); print(f"{name:13s} recall@1 {v[:,0].mean():.2f}   MRR {v[:,1].mean():.2f}")

# 4) The hand-worked metric example: relevant {D2, D5}, returned [D1, D2, D7, D5, D9]
returned, relevant = ["D1", "D2", "D7", "D5", "D9"], {"D2", "D5"}
dcg = sum(1 / math.log2(i + 2) for i, d in enumerate(returned) if d in relevant)
print("recall@3", recall_at(returned, relevant, 3), "recall@5", recall_at(returned, relevant, 5),
      "RR", rr(returned, relevant), "nDCG@5", round(dcg / (1 + 1 / math.log2(3)), 3))

# 5) Approximate nearest neighbours: 50 000 vectors, 64 dimensions, 40 clusters
faiss.omp_set_num_threads(1)
rng = np.random.default_rng(1)
centre = rng.normal(size=(40, 64)).astype("float32") * 3
X = (centre[rng.integers(0, 40, 50_000)] + rng.normal(size=(50_000, 64))).astype("float32")
Q = (centre[rng.integers(0, 40, 300)] + rng.normal(size=(300, 64))).astype("float32")
exact = faiss.IndexFlatL2(64); exact.add(X); _, G = exact.search(Q, 10)
def recall10(I): return np.mean([len(set(I[i]) & set(G[i])) / 10 for i in range(len(Q))])

quantiser = faiss.IndexFlatL2(64)
ivf = faiss.IndexIVFFlat(quantiser, 64, 224); ivf.train(X); ivf.add(X)
for nprobe in [1, 4, 16]:
    ivf.nprobe = nprobe; faiss.cvar.indexIVF_stats.reset(); _, I = ivf.search(Q, 10)
    print(f"IVF  nprobe={nprobe:2d}  recall@10 {recall10(I):.3f}  distances per query {faiss.cvar.indexIVF_stats.ndis/len(Q):7.0f}")
hnsw = faiss.IndexHNSWFlat(64, 16); hnsw.hnsw.efConstruction = 80; hnsw.add(X)
for ef in [10, 32, 128]:
    hnsw.hnsw.efSearch = ef; faiss.cvar.hnsw_stats.reset(); _, I = hnsw.search(Q, 10)
    print(f"HNSW ef={ef:3d}      recall@10 {recall10(I):.3f}  distances per query {faiss.cvar.hnsw_stats.ndis/len(Q):7.0f}")
print("exact search: distances per query", len(X))
```

Output:

```
kiralamanın fiyatı ne kadar          BM25 []  dense ['B1', 'B2']  hybrid ['B1', 'B2']
parasını ödeyemedim uyarısı çıktı    BM25 []  dense ['B10', 'B9']  hybrid ['B10', 'B9']
E07 ne demek                         BM25 ['B4']  dense []  hybrid ['B4']
talebe indirimi var mı               BM25 []  dense ['B5']  hybrid ['B5']
teker patladı ne yapayım             BM25 []  dense ['B7', 'B4']  hybrid ['B7', 'B4']
geri ödeme ne zaman gelir            BM25 ['B10', 'B4']  dense ['B9', 'B4']  hybrid ['B10', 'B4']
BM25          recall@1 0.17   MRR 0.17
dense         recall@1 0.83   MRR 0.83
hybrid (RRF)  recall@1 0.83   MRR 0.89
recall@3 0.5 recall@5 1.0 RR 0.5 nDCG@5 0.651
IVF  nprobe= 1  recall@10 0.353  distances per query     286
IVF  nprobe= 4  recall@10 0.863  distances per query    1008
IVF  nprobe=16  recall@10 1.000  distances per query    3799
HNSW ef= 10      recall@10 0.706  distances per query     324
HNSW ef= 32      recall@10 0.943  distances per query     595
HNSW ef=128      recall@10 0.998  distances per query    1077
exact search: distances per query 50000
```

The results confirm the hand analysis and teach a few lessons. BM25 answers only one of the six questions correctly, "E07 ne demek" (what does E07 mean), because the other questions use synonyms or other suffixed forms of the words in the documents ("talebe" vs "öğrenciler" for students, "teker" vs "lastik" for tyre, "kiralamanın" vs "kiralama" for rental). Dense search, conversely, misses only the error code, because "E07" is not in the concept dictionary; in real embedding models codes and rare proper names are similarly poorly represented. Hybrid search combines the successes of both and raises MRR to 0.89. But the question "geri ödeme ne zaman gelir" (when does the refund arrive) shows RRF's weakness: dense search finds the right document (B9) first, but B10, which BM25 pushes up because of the word "ödeme" (payment), and B4, which sits second in both lists, move ahead in the merged order. Why B4 is in the dense list at all is instructive: "geri" in "bisikleti yuvaya geri itip" (push the bike back into the dock) is confused with "geri" in "geri ödeme" (refund). Errors like this are fixed by a cross-encoder in the reranking stage.

In the ANN experiment IVF reaches recall@10 = 1.000 with $n_{\text{probe}} = 16$ at 7.6% of the distance computations of exact search (3799 per query). HNSW gives recall 0.943 with efSearch = 32 at 595 computations per query, and 0.998 with efSearch = 128 at 1077. The numbers come from faiss's in-cluster and in-graph distance counters; the 224 comparisons IVF makes with cluster centres are not included.

**In short:** word search wins on codes and meaning search on synonyms; hybrid search combines them, but RRF sometimes pushes down a correct document that is first in only one list; ANN indexes give near-perfect recall with a few per cent of the work of exact search.

## Common problems and how to fix them

- **The right document is in the index but is not found.** First measure retrieval on its own: if recall@k is low, the problem is in search, not generation. Move to hybrid search, try query rewriting or HyDE, choose a multilingual embedding model for Turkish, use stemming or n-grams on the BM25 side, and enlarge $k$ while adding a reranker.
- **The information an answer needs is split across two chunks.** Increase chunk size or overlap, chunk by structure and attach headings to every chunk, or search with small chunks and put the larger surrounding section into the context ("search small, retrieve big").
- **The model invents information not in the retrieved chunks.** Instruct it to rely only on the given chunks and to say so when the information is missing, lower the temperature, require a chunk id for every claim and verify the ids, and test with questions whose answers are not in the documents.
- **Search is slow or memory runs out.** Move from exact search to IVF or HNSW, tune $n_{\text{probe}}$ or efSearch to a target recall, use product quantization for large indexes and consider a model with a smaller vector size.
- **The index is stale and deleted rules still appear in answers.** Track documents by id and hash and reprocess changed ones, remove deleted ones from the index, and add a validity date to each chunk and filter on it.
- **Users get information from documents they are not allowed to see.** Write access rights into each chunk's metadata and apply them as a filter in the retrieval query; never leave access control to the model's instruction.
- **The embedding model was changed and results broke.** The old and new models' vectors do not share a space, so recompute the whole index with the new model and compare the two models on the same test set before switching.

**In short:** measure and fix retrieval first; chunking, hybrid search, reranking, clear instructions, verified citations and a fresh, access-filtered index solve most RAG problems.

## Test yourself

<details><summary>1. If you split a 6000-token document into 300-token chunks with 60 tokens of overlap, how many chunks are there and how much larger is the stored text than the document?</summary>

The step is $300 - 60 = 240$ tokens; the number of chunks is $\lceil (6000 - 60)/240 \rceil = \lceil 24.75 \rceil = 25$. The stored text is $25 \times 300 = 7500$ tokens, 25% more than the document.
</details>

<details><summary>2. Why might BM25 fail to find the section titled "reasons your monthly fee went up" for a customer asking "why is my bill amount so high"? What would you recommend?</summary>

The words of the query (bill, amount, high) do not appear in the document; BM25 looks only at exact word matches and does not recognise synonyms. Dense (embedding) search, or hybrid search combining both, is recommended; for Turkish suffixes stemming also helps.
</details>

<details><summary>3. If the BM25 list is A, B, C and the dense list C, D, A, what is the RRF order with $k = 60$?</summary>

A: $1/61 + 1/63 = 0.03227$; C: $1/63 + 1/61 = 0.03227$ (equal to A); B: $1/62 = 0.01613$; D: $1/62 = 0.01613$. A and C are on top with equal scores, followed by B and D. Ties are broken by the implementation (for example by order in the first list).
</details>

<details><summary>4. The relevant chunks are {P3} and the system returns P1, P4, P3, P2. What are recall@2, recall@3, the reciprocal rank and nDCG@4?</summary>

Recall@2 = 0, recall@3 = 1, reciprocal rank $= 1/3$. The single relevant chunk is at rank three, so DCG $= 1/\log_2 4 = 0.5$, IDCG $= 1$ and nDCG@4 $= 0.5$.
</details>

<details><summary>5. In IVF with $n = 4\,000\,000$ vectors and $n_{\text{probe}} = 16$, at roughly what number of clusters is the work smallest? How many distances per query are computed then?</summary>

The work is $n_{\text{list}} + n_{\text{probe}} \cdot n / n_{\text{list}}$, smallest at $n_{\text{list}} = \sqrt{16 \times 4\,000\,000} = 8000$. The query looks at 8000 centres and $16 \times 500 = 8000$ vectors; 16 000 computations in total, 0.4% of exact search.
</details>

<details><summary>6. If a cross-encoder is more accurate, why is it not used directly over all documents?</summary>

A cross-encoder processes query and document together, so document representations cannot be precomputed; every query-document pair needs its own Transformer pass. With a million documents that means a million forward passes per query. So a fast first stage picks about a hundred candidates and the cross-encoder ranks only those.
</details>

<details><summary>7. In HNSW with $M = 32$, what is the probability that a vector is in at least layer 2? How many nodes are expected in layer 2 for a million vectors?</summary>

The probability is $e^{-2 \ln 32} = 1/32^2 = 1/1024$. For a million vectors about 977 nodes are expected.
</details>

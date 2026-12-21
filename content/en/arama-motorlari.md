## Why does this topic exist?

When you type "red running shoes" on an e-commerce site, the most suitable products out of millions arrive in milliseconds; finding all "timeout" errors of the last hour in a company's log system takes seconds. Relational databases were not designed for these jobs: the query `WHERE description LIKE '%red%'` scans the text of every row from start to end, does not recognise word endings and does not sort results by relevance. A **search engine** is a data system that splits texts into their words in advance and builds an index, answers queries from that index and sorts results by a relevance score. **Elasticsearch** is the most widely used open-source search engine: built on the Apache Lucene library, distributed, storing JSON documents and queried through a REST API; OpenSearch is a fork derived from the same code.

Elasticsearch is used for three kinds of work: full-text search (searching products, documents, help articles), log and event analysis (observability) and, in recent versions, vector search and hybrid search in [RAG](#rag) systems. This page first builds the logic of search on a single machine (inverted index, text analysis, BM25 score), then derives how it is spread over many machines (shards, replicas, routing), and finally discusses data modelling decisions.

**In short:** a search engine is a data system that indexes texts by their words in advance and sorts query results by relevance; Elasticsearch, built on Lucene, distributed and JSON-based, is the most common example.

## The inverted index

An **inverted index** is a data structure that maps each term to the list of documents containing that term. It works like the index at the back of a book: to find the pages where "Ankara" appears you look at the index instead of reading the whole book. The word "inverted" comes from flipping the natural relation from a document to its words (which words are in this document?) into the reverse (which documents contain this word?).

An inverted index has two parts. The **term dictionary** is the sorted list of all distinct terms in the index; Lucene keeps it in memory as a compressed finite-state transducer (FST), and looking up a term takes time proportional to the term's length. The **postings list** of each term holds the ids of the documents containing it in increasing order; usually how many times and at which positions the term occurs in each document are stored too. Position information makes phrase searches such as "data science" possible.

**Worked example.** A job site has four ads (in Turkish): (1) "Python ve SQL bilen veri analisti" (data analyst who knows Python and SQL), (2) "Kıdemli veri bilimci, Python ve makine öğrenmesi" (senior data scientist, Python and machine learning), (3) "SQL raporlama uzmanı" (SQL reporting specialist), (4) "Veri mühendisi: Spark, SQL, Python" (data engineer). After lowercasing and removing punctuation the postings lists are: python → [1, 2, 4], sql → [1, 3, 4], veri (data) → [1, 2, 4], spark → [4]. The query "python AND sql" is the intersection of two sorted lists. Two pointers advance the smaller one at each step: (1, 1) equal, 1 enters the result; (2, 3) different, 2 is skipped; (4, 3) different, 3 is skipped; (4, 4) equal, 4 enters the result. The result [1, 4] is found in four steps.

Intersecting two sorted lists takes $O(m + n)$ steps, where $m$ and $n$ are the list lengths. When the lengths are very different, each element of the short list is found in the long list with skip lists or binary search, and the cost falls to $O(m \log n)$. That is why search engines start from the list of the rarest term. All this depends not on the total size of the corpus but only on the lengths of the lists of the query's terms; even with a billion documents, searching for a rare word is fast.

**In short:** an inverted index goes from each term to the sorted list of documents that contain it; queries are answered by intersecting and merging these lists, and the cost depends on the list lengths, not the size of the corpus.

## Text analysis: analyzers and Turkish

For an inverted index to work, words in documents and in queries must be brought to the same form: "Python", "python," and "PYTHON" must be the same term. An **analyzer** is the processing pipeline that turns raw text into the terms to be indexed, in three stages:

1. **Character filters** edit the text as a whole: they remove HTML tags or replace certain characters.
2. The **tokenizer** splits the text into pieces (tokens); the standard tokenizer uses Unicode word boundaries.
3. **Token filters** transform each piece: lowercasing, dropping stop words (and, with, a), stemming, adding synonyms, producing n-grams.

The same analyzer must be applied both at indexing and at query time; if they differ, a query term never matches the term in the index.

Turkish raises two special problems at these stages. The first is **case conversion.** In most languages the lowercase of "I" is "i", but in Turkish the lowercase of "I" is "ı" and the lowercase of "İ" is "i". A standard lowercase filter that ignores language turns "İSTANBUL" into a nine-character sequence of "i" plus a combining dot, which does not match the term "istanbul"; and "IĞDIR" wrongly becomes "iğdir". That is why Elasticsearch has a `turkish_lowercase` filter. The second is **suffixes.** "evlerimizden" (from our houses) and "ev" (house) share a root, but they do not match unless the suffix is removed. A stemmer (for example Snowball's Turkish rules) removes suffixes by rule and sometimes errs; alternatives are producing n-grams from the beginning of words or using a plugin with a morphological analyser.

**In short:** an analyzer turns text into terms through character filters, a tokenizer and token filters; it must be the same at indexing and query time, and Turkish also needs language-specific lowercasing and suffix removal.

## Field types: text and keyword

In Elasticsearch every field of an index has a type, and the list of these types is called the **mapping**. There are two basic types for fields holding text:

- **`text`** is a field passed through the analyzer and used for full-text search. The text "Kıdemli veri bilimci" (senior data scientist) is split into the terms [kıdemli, veri, bilimci]; a search for "veri" finds this document. But you cannot sort or group by this field, because the original value has been split.
- **`keyword`** is a field stored as a single term without passing through the analyzer. "İstanbul/Kadıköy" is kept whole; it is found only by exact match, but it suits filtering, sorting and **aggregations** (counting, grouping).

A common practice is to index the same field both ways: `city` as `text` and a `city.keyword` subfield as `keyword`. Product codes, email addresses, status labels (active, inactive) and ids should always be `keyword`; indexing them as `text` splits a code such as "A-1042" into the terms "a" and "1042" and produces false matches. Numeric and date fields are indexed with separate tree structures (BKD trees) for range queries.

For sorting and aggregations Elasticsearch uses, unlike the inverted index, a **columnar structure (doc values)** going from document to value. The inverted index answers "which documents contain this term?" quickly and doc values answer "what is this field's value in this document?" quickly; the two are separate indexes of the same data.

**In short:** text fields pass through the analyzer and are split into terms for full-text search, keyword fields are stored unsplit for filtering, sorting and grouping; sorting and aggregations use the columnar doc values structure.

## The relevance score: BM25

When thousands of documents match a query, the **relevance score** decides which comes first. Since version 5.0 Elasticsearch uses **BM25** by default (classic TF-IDF before that). The formula and its derivation are covered in detail on the [RAG](#rag) page; here we compute its Elasticsearch form on the job ad example:

$$\text{score}(q, d) = \sum_{t \in q} \ln\!\left(1 + \frac{N - n_t + 0.5}{n_t + 0.5}\right) \cdot \frac{f_{t,d}\,(k_1 + 1)}{f_{t,d} + k_1\left(1 - b + b\,\frac{|d|}{\text{avgdl}}\right)}$$

**Terms:**
- $N$: the number of documents in the index (in Elasticsearch, by default, in the shard).
- $n_t$: the number of documents containing term $t$; rare terms get large weights.
- $f_{t,d}$: how many times the term occurs in the document.
- $|d|$, $\text{avgdl}$: the number of terms in the document and in the average document.
- $k_1 = 1.2$ and $b = 0.75$: Elasticsearch's defaults; they can be changed per field.

**Worked example.** For the query "python sql", both terms appear in three of the four ads, so their IDFs are $\ln(1 + 1.5/3.5) = 0.357$. The ads have 6, 7, 3 and 5 terms, a mean of 5.25. Ad 1 (6 terms), containing both terms, scores $0.337 + 0.337 = 0.674$; ad 4, also containing both but shorter (5 terms), scores $0.364 + 0.364 = 0.728$. Ad 3, which contains only "sql" but is very short (3 terms), scores 0.433, and ad 2, with only "python", 0.314. The order is 4, 1, 3, 2: ads with both terms come first, and among those with the same terms the shorter one wins.

The score has an interesting consequence in a distributed index. By default Elasticsearch computes IDF from each shard's own statistics, because gathering statistics from all shards needs an extra network round trip. Since documents are spread randomly and shards are large, this usually does not matter, but it distorts results in small or unbalanced shards.

**Worked example.** A 100-document index is split into two shards. The term "spark" appears in only 1 of the 50 documents on shard A and in 20 of the 50 on shard B. The shard-local IDF is $\ln(1 + 49.5/1.5) = 3.526$ on A and $\ln(1 + 30.5/20.5) = 0.911$ on B; the correct value for the whole index would be $\ln(1 + 79.5/21.5) = 1.547$. Two documents with exactly the same content score almost 4 times differently just because of which shard they landed on. The fix is the `dfs_query_then_fetch` search type, which gathers term statistics from all shards before the query; the price is an extra network round trip.

**In short:** Elasticsearch scores with BM25, combining a term's rarity, its frequency in the document and document length; because IDF is computed per shard by default, scores can be distorted in small or unbalanced shards, and `dfs_query_then_fetch` fixes this.

## Distributed architecture: shards, replicas and routing

A single machine's disk, memory and processor are not enough for a large index; and if that machine fails, search stops. Elasticsearch solves these two problems with two concepts:

- A **shard** is a piece of an index; each shard is a complete Lucene index in its own right. The number of primary shards is set when an index is created, and documents are distributed over these shards. Placing shards on different nodes (servers) scales both storage and query processing horizontally.
- A **replica** is a full copy of a primary shard. A replica is never placed on the same node as its primary. If the node holding the primary fails, the replica becomes primary; and because read queries can also go to replicas, query capacity grows.

Which shard a document goes to is decided by this rule:

$$\text{shard} = \text{hash}(\text{\_routing}) \bmod p$$

**Terms:**
- $\text{\_routing}$: by default the document's id (`_id`); another field can be given to put all documents of a customer on the same shard.
- $\text{hash}$: the Murmur3 hash function in Elasticsearch; its output is a uniformly distributed integer.
- $p$: the number of primary shards.
- $\bmod$: the remainder of division.

This rule spreads documents almost evenly over shards, but when $p$ changes it moves the great majority of documents. When the hash $h$ is uniformly distributed, the pair $h \bmod p$ and $h \bmod (p+1)$ falls with equal probability on all $p(p+1)$ possible pairs, by the Chinese remainder theorem, because $p$ and $p+1$ are coprime. A document stays put only if the two remainders are equal, which happens for $p$ of the pairs:

$$P(\text{stays}) = \frac{p}{p(p+1)} = \frac{1}{p+1}, \qquad P(\text{moves}) = \frac{p}{p+1}$$

**Worked example.** If a sixth shard were added to a 5-shard index, $5/6 \approx 83.3\%$ of documents would have to move to another shard; going from 10 to 11 shards the share is 90.9%. In the Python section we measure these as 0.832 and 0.909 with 100 000 documents. That is why Elasticsearch does not allow the number of primary shards to change after an index is created; to change it, the index is reindexed (`_reindex`), or shards are split into exact multiples (`_split`) or merged (`_shrink`). **Consistent hashing** in distributed systems solves this problem by moving only $1/(p+1)$ of the keys when a node is added; Elasticsearch chose instead a fixed number of shards and moving whole shards between nodes.

### Cluster health

The state of an Elasticsearch cluster is summarised in three colours. **Green** means every primary and replica copy is assigned to a node. **Yellow** means all primary shards are working but some replicas could not be assigned; data is complete, but losing one more node could lose data. In a single-node cluster replicas can never be assigned, so it is always yellow. **Red** means at least one shard has no copy left; the documents in that shard cannot be searched or written.

In a simplified model in which copies are lost independently, with probability $f$ of losing each copy, $r$ replicas and $p$ shards:

$$P(\text{at least one shard is lost}) = 1 - \left(1 - f^{\,r+1}\right)^{p}$$

**Terms:**
- $f^{\,r+1}$: the probability that all $r + 1$ copies of a shard, the primary and $r$ replicas, are lost at the same time.
- $\left(1 - f^{\,r+1}\right)^{p}$: the probability that none of the $p$ shards is lost.
- The model assumes nodes fail independently; nodes in the same data centre can fail together, so the real risk is higher, which is why nodes are spread across zones.

**Worked example.** Assume each copy is lost with probability 1% in a 10-shard index. With no replicas the probability that at least one shard is lost is $1 - 0.99^{10} = 0.096$; with one replica it falls to $1 - (1 - 0.0001)^{10} \approx 0.001$, and with two replicas to one in a hundred thousand. Each replica cuts the risk about 100-fold and adds one more copy's worth of storage cost.

**In short:** an index is split into primary shards and each document is placed by the remainder of its id hash divided by the shard count; because changing the count would move $p/(p+1)$ of documents, the count is fixed; replicas are kept on other nodes and each cuts the risk of shard loss by roughly a factor of $f$.

## A document's journey: writing and searching

When a document is written, it first goes to the primary shard found by the routing rule, is indexed there and is then copied to the replicas. A Lucene index is made of immutable **segments**: new documents are collected in memory and, by default every second, made searchable as a new segment (**refresh**). That is why Elasticsearch is **near real-time**: a written document appears in search after at most about one second. Updating or deleting a document means marking the old version as deleted and writing the new version to a new segment; small segments are merged in the background (**merge**), and deleted documents are physically removed during that. To prevent data loss every operation is also written to a transaction log (translog).

A search runs in two phases (**query then fetch**). The node receiving the query sends it to every shard of the index (a primary or replica copy); each shard returns only the ids and scores of its own top $k$ documents (the **query** phase). The coordinating node merges these lists, picks the overall top $k$ and asks the relevant shards for the full content of only those (the **fetch** phase). Because every search asks all shards, more shards than needed raise query latency; in pagination, very deep pages (say the 10 000th result) are expensive because they require collecting that many results from every shard.

**In short:** a write goes to the primary shard and is copied to replicas, and the document becomes searchable after a roughly one-second refresh; a search first gathers ids and scores from every shard and then fetches the content of only the winners.

## Data modelling: from relational thinking to document thinking

Elasticsearch is a document store and does not join tables as relational databases do; a join in a distributed system requires matching data from different shards and is expensive. So the basic principle of data modelling is **denormalization**: information needed together in search is kept in a single document. A job ad document also contains the name and city of the company posting it; if the company's name changes, all of its ads are reindexed. This means accepting write cost and duplicated data in exchange for read speed.

For sub-objects that are needed together but come in multiples, Elasticsearch has two options. The default **object array** flattens the fields of the sub-objects: if an ad's required skills are {Python, 3 years} and {SQL, 1 year}, the index sees the terms "Python" and "1 year" in the same document, and a query for "1 year of Python" wrongly matches. The **`nested`** type indexes each sub-object as a separate hidden document and prevents this mixing, but its queries are more expensive. For relations that really need separate updates there is **parent-child (the join field)**, but it requires parents and children to sit on the same shard and is the most expensive option.

For data that grows over time (logs, events), **time-based indices** are used instead of one giant index: a separate index is opened for each day or week, and an **alias** shows them all under one name. Old indices are deleted whole or moved to cheaper hardware, which is far cheaper than deleting millions of documents one by one. The Elasticsearch feature that automates this is **Index Lifecycle Management (ILM)**.

Elasticsearch is usually used **not as the primary data store** but as a searchable copy of data held in a relational database or a data lake. Transaction support is limited, schema changes require reindexing, and its near-real-time nature does not guarantee that you will read what you just wrote. The main data is kept in the relational database, and changes are reflected into Elasticsearch through a pipeline (for example change data capture, CDC).

| | Relational database | Elasticsearch |
|---|---|---|
| Basic unit | Table row | JSON document |
| Full-text search and relevance ranking | Limited | Core function |
| Join | Strong | None, or expensive (nested, parent-child) |
| Transactions and consistency | ACID transactions | Per document; near real-time |
| Schema change | `ALTER TABLE` | New fields can be added; changing a type requires reindexing |
| Scaling | Usually vertical, distributed versions exist | Horizontal through shards and replicas |

**In short:** in Elasticsearch data is modelled by giving up normalization so that what is needed together in search sits in one document, nested is used to prevent mixing in arrays of sub-objects, data growing over time is split into time-based indices, and Elasticsearch usually works as a searchable copy of the main database.

## Vector search and hybrid search

Current Elasticsearch versions can store embedding vectors with the `dense_vector` field type and run approximate nearest neighbour search; Lucene uses the **HNSW** graph described on the [RAG](#rag) page for this and can quantise vectors to save memory (for example to 8-bit integers). This lets the same system do both word search with BM25 and meaning search with vectors, and merge the results with **Reciprocal Rank Fusion**. Word search catches product codes, error codes and proper names; vector search catches synonyms and different phrasings. Because Elasticsearch's filtering power (only products in stock, only documents the user may access) can be combined with vector search, both search and access filtering can be applied in one place in RAG systems.

**In short:** Elasticsearch can do vector search with HNSW and combine it with BM25 and filters in the same query, offering a hybrid search infrastructure for RAG.

## Where do sources disagree?

| Topic | Difference | What to do |
|---|---|---|
| Shard size | Elastic's documentation recommends 10–50 GB per shard and a number of shards per node proportional to memory; older guides recommended many more small shards | Start with a few large shards; control shard size with rollover for time-based data |
| Default shard count | Before Elasticsearch 7 the default was 5 primary shards; from 7 it is 1 | Choose the shard count deliberately from the expected data size |
| Scoring | Older sources describe TF-IDF; since Elasticsearch 5 the default is BM25 | Think in BM25 for current versions; know that scores can change between versions |
| Turkish analysis | Some sources find the Snowball stemmer enough; others say suffix stripping is error-prone and recommend a morphological analyser or n-grams | Compare analyzers with your own queries; at the very least use `turkish_lowercase` |
| Use as the primary data store | Some teams use Elasticsearch as their only store; the official advice and most sources recommend keeping the main data elsewhere | Keep the main data in a transactional database and treat Elasticsearch as a rebuildable index |

**In short:** sources disagree on shard size and count, scoring method, Turkish analysis and using Elasticsearch as the primary store; the safe approach is few large shards, a language-specific analyzer and use as a rebuildable index.

## Simulation: shards, replicas and node loss

In the simulation you can change an index's number of primary shards and replicas, the number of nodes in the cluster and the number of failed nodes, and see how copies are spread over the nodes, how cluster health changes and how many documents remain searchable.

<!-- sim -->

A few things worth trying:

- With 5 primary shards, 1 replica and 3 nodes the cluster is green and each shard holds about 20 thousand documents. When one node fails the cluster turns yellow but 100% of documents remain searchable, because replicas are promoted in place of the primaries on the failed node.
- When a second node also fails the cluster turns red and only 60.2% of documents remain searchable. With 2 replicas, losing the same two nodes leaves the cluster yellow and every document searchable.
- Lowering the number of nodes to 1 means replicas cannot be assigned, and the cluster is yellow without any node failing.
- The last tile is the share of documents that would move if one shard were added: 75.3% with 3 shards, 83.4% with 5 and 90.9% with 10; these agree with the theoretical $p/(p+1)$.

**In short:** replicas keep data searchable through node losses and each one adds tolerance for one more node loss; the number of replicas cannot usefully exceed the number of nodes, and changing the shard count moves most documents.

## With Python

The code below needs no running Elasticsearch server; it rebuilds the basic operations inside Elasticsearch in plain Python. It builds an inverted index with a simple analyzer that applies the Turkish case rule, intersects sorted postings lists, computes the BM25 score with Elasticsearch's default parameters, shows the Turkish lowercase problem and edge n-grams, measures the share of documents that move when the shard count changes, computes shard-local IDF and checks the probability of loss with replicas by simulation. Real Elasticsearch uses the Murmur3 hash; MD5 is used here because it has the same uniform-distribution property.

```python
import hashlib, math
from collections import defaultdict
import numpy as np

# 1) Inverted index: for each term, the sorted list of documents that contain it
#    (job ads in Turkish: data analyst who knows Python and SQL, senior data scientist,
#    SQL reporting specialist, data engineer)
ads = {1: "Python ve SQL bilen veri analisti",
           2: "Kıdemli veri bilimci, Python ve makine öğrenmesi",
           3: "SQL raporlama uzmanı",
           4: "Veri mühendisi: Spark, SQL, Python"}

def tr_lower(text):                            # Turkish case rule: I -> ı, İ -> i
    return text.replace("I", "ı").replace("İ", "i").lower()

def analyze(text):                             # char filter + tokenizer + lowercase filter
    for mark in ",:.":
        text = text.replace(mark, " ")
    return tr_lower(text).split()

index = defaultdict(list)
for no, text in ads.items():
    for term in sorted(set(analyze(text))):
        index[term].append(no)
print("python ->", index["python"], "| sql ->", index["sql"], "| veri ->", index["veri"])

def intersect(a, b):                           # intersect two sorted lists in one pass
    i = j = steps = 0; result = []
    while i < len(a) and j < len(b):
        steps += 1
        if a[i] == b[j]: result.append(a[i]); i += 1; j += 1
        elif a[i] < b[j]: i += 1
        else: j += 1
    return result, steps
print("python AND sql ->", intersect(index["python"], index["sql"]))

# 2) BM25 (Elasticsearch defaults: k1 = 1.2, b = 0.75)
length = {no: len(analyze(m)) for no, m in ads.items()}
N, avg = len(ads), sum(length.values()) / len(ads)
def idf(n, N): return math.log((N - n + 0.5) / (n + 0.5) + 1)
def bm25(query, no, k1=1.2, b=0.75):
    terms = analyze(ads[no]); score = 0
    for t in analyze(query):
        f = terms.count(t)
        score += idf(len(index[t]), N) * f * (k1 + 1) / (f + k1 * (1 - b + b * length[no] / avg))
    return score
print("mean length", avg, "|", {no: round(bm25("python sql", no), 3) for no in ads})

# 3) The Turkish lowercase problem
print(repr("İSTANBUL".lower()), "==", repr("istanbul"), ":", "İSTANBUL".lower() == "istanbul",
      "| Turkish rule:", tr_lower("İSTANBUL"), tr_lower("IĞDIR"))

# 4) Edge n-grams for autocomplete (min 2, max 5 characters)
print("edge n-gram:", [ "python"[:k] for k in range(2, 6)])

# 5) Routing: shard = hash(id) mod p; if the shard count changes, documents move
def h(doc_id): return int(hashlib.md5(str(doc_id).encode()).hexdigest()[:8], 16)
for p in [3, 5, 10]:
    moved = np.mean([h(i) % p != h(i) % (p + 1) for i in range(100_000)])
    print(f"{p} -> {p + 1} shards: share of documents moved {moved:.3f} (theory {p / (p + 1):.3f})")

# 6) Shard-local IDF: the same document scores differently on different shards
print(f"IDF shard A {idf(1, 50):.3f}, shard B {idf(20, 50):.3f}, whole index {idf(21, 100):.3f}")

# 7) Availability with replicas: if each copy is lost independently with probability f
rng = np.random.default_rng(0)
for r in [0, 1, 2]:
    theory = 1 - (1 - 0.01 ** (r + 1)) ** 10
    sim = np.mean((rng.random((200_000, 10, r + 1)) < 0.01).all(axis=2).any(axis=1))
    print(f"replicas {r}: probability at least one of 10 shards is lost {theory:.5f} (simulation {sim:.5f})")
```

Output:

```
python -> [1, 2, 4] | sql -> [1, 3, 4] | veri -> [1, 2, 4]
python AND sql -> ([1, 4], 4)
mean length 5.25 | {1: 0.674, 2: 0.314, 3: 0.433, 4: 0.728}
'i̇stanbul' == 'istanbul' : False | Turkish rule: istanbul ığdır
edge n-gram: ['py', 'pyt', 'pyth', 'pytho']
3 -> 4 shards: share of documents moved 0.749 (theory 0.750)
5 -> 6 shards: share of documents moved 0.832 (theory 0.833)
10 -> 11 shards: share of documents moved 0.909 (theory 0.909)
IDF shard A 3.526, shard B 0.911, whole index 1.547
replicas 0: probability at least one of 10 shards is lost 0.09562 (simulation 0.09527)
replicas 1: probability at least one of 10 shards is lost 0.00100 (simulation 0.00092)
replicas 2: probability at least one of 10 shards is lost 0.00001 (simulation 0.00003)
```

The output confirms our hand calculations: the intersection finds [1, 4] in four steps, the BM25 order is 4, 1, 3, 2, and the shard-local IDF values are 3.526, 0.911 and 1.547. Two results are especially instructive. Python's standard `lower()` turns "İSTANBUL" into a sequence that does not match "istanbul", while the function applying the Turkish rule gives the right result and "ığdır". As the shard count grows, the shares of moved documents agree with the theoretical $p/(p+1)$ to three decimal places.

**In short:** the code checks the calculations behind the inverted index, BM25, the Turkish lowercase rule, routing and replica reliability without a running server.

## Common problems and how to fix them

- **Turkish searches cannot find "İstanbul" or "ılık".** A language-agnostic lowercase filter converts İ and I wrongly. Add the `turkish_lowercase` filter to the analyzer and rebuild the index; try a Turkish stemmer or n-grams for suffixes.
- **Searching for a product code or an email gives wrong results.** The field was indexed as `text` and split. Define these fields as `keyword`, or query for an exact match on the `.keyword` subfield.
- **The cluster is yellow.** Some replicas could not be assigned; usually there are fewer nodes than replicas, or a disk is full. Add nodes, lower the replica count to fit the nodes, or free disk space; `_cluster/allocation/explain` tells you why.
- **The cluster is red.** At least one shard has no copy. Bring the failed nodes back; if that is impossible, restore from a snapshot. For the future, add replicas and spread nodes across zones.
- **The number of primary shards was chosen wrongly.** It cannot be changed afterwards. Open a new index with new settings and move the data with `_reindex`, or use `_split` to split into exact multiples and `_shrink` to reduce; because the application reaches the index through an alias, the switch can be done without downtime.
- **Scores are inconsistent in an index with few documents or a new one.** IDF is computed per shard. Use a single shard for small data, or gather global statistics with `search_type=dfs_query_then_fetch`.
- **Deep pagination is very slow.** Going beyond tens of thousands of results with `from` and `size` requires collecting that many results from every shard. Use `search_after` for sequential browsing and point-in-time with scrolling for bulk export.
- **The log index keeps growing and deletes are slow.** Use time-based indices and ILM instead of one index; delete old data as whole indices, not document by document.

**In short:** a language-specific analyzer, the right field types, a balance of nodes and replicas, snapshots, reindexing behind an alias, a single shard or DFS for small data, search_after and time-based indices solve the common Elasticsearch problems.

## Test yourself

<details><summary>1. For two terms with postings lists [2, 5, 9, 14] and [1, 5, 7, 14, 20], what is the result of the AND query? How many steps does the two-pointer intersection take?</summary>

The result is [5, 14]. The steps: (2, 1) advance the second; (2, 5) advance the first; (5, 5) equal; (9, 7) advance the second; (9, 14) advance the first; (14, 14) equal. Six steps in total.
</details>

<details><summary>2. You want to use a field both for full-text search and for grouping (aggregation). How do you set up the mapping?</summary>

Define the field as `text` and add a `keyword` subfield (for example `city` and `city.keyword`). Full-text queries use `city`, grouping and sorting use `city.keyword`; the keyword field is stored column-wise with doc values.
</details>

<details><summary>3. If a ninth shard were added to an 8-shard index, roughly what share of documents would move? Why?</summary>

About $8/9 \approx 88.9\%$. When the hash is uniformly distributed, the pair $h \bmod 8$ and $h \bmod 9$ falls with equal probability on all 72 possible pairs, and the remainders are equal for 8 of them; the probability a document stays put is $8/72 = 1/9$.
</details>

<details><summary>4. In a 3-node cluster an index is created with 4 primary shards and 2 replicas. What colour is the cluster? What happens if one node fails?</summary>

Each shard has 3 copies, and one can go on each of the 3 nodes; the cluster is green. If a node fails, each shard keeps 2 copies, and replicas are promoted where primaries were lost; all data is searchable, but the missing copies cannot be placed on another node (two copies of a shard cannot share a node), so the cluster turns yellow.
</details>

<details><summary>5. If each copy is lost with probability 2%, what is the probability that at least one shard is lost in an index with 20 shards and 1 replica?</summary>

$1 - (1 - 0.02^2)^{20} = 1 - 0.9996^{20} \approx 0.008$, about 8 in a thousand. Without replicas it would be $1 - 0.98^{20} \approx 0.332$.
</details>

<details><summary>6. An ad's skills are indexed as the object array [{name: Python, years: 3}, {name: SQL, years: 1}]. Why does the query "Python and years = 1" find this ad, and how is it fixed?</summary>

The default object array flattens the fields; the index sees Python and SQL in the `name` field and 3 and 1 in the `years` field independently, and the two conditions are met by different objects. Defining the field as `nested` and using a `nested` query keeps each sub-object separate and requires the conditions to hold within the same object.
</details>

<details><summary>7. Why is Elasticsearch usually used not as the main database but as a searchable copy of it?</summary>

It has no multi-document transactions and no joins, it is near real-time, changing field types requires reindexing, and when the cluster turns red there is a risk of data loss. Keeping the main data in a transactional database and feeding changes into Elasticsearch makes it possible to rebuild the index from scratch when needed.
</details>

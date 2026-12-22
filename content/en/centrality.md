## Why does this topic matter?

The first question people ask about a network is "which node is **most important**?". But "important" is not one thing:

- The person with the most **friends** in a social network?
- The person who could spread a rumour to everyone **fastest**?
- The person who is the only **bridge** between two groups?
- The person with few friends whose friends are **important**?

Each question matches a different **centrality** measure: **degree, closeness, betweenness, eigenvector** and **PageRank**. Each gives every node a number, but on the same graph they can crown different nodes. Choosing the right measure means deciding **what you mean** by "important".

> **In real life:** In a company's e-mail network, the CEO receives the most e-mail (degree). But if the assistant who carries information between two departments and knows both sides (betweenness) leaves, the departments lose touch. In fraud networks, money also tends to flow through such "bridge" accounts.

## The example graph

We'll compute every measure on the same small graph: A, B, C form a triangle; C–D and D–E form a tail.

```mermaid
flowchart LR
    A((A)) --- B((B))
    A --- C((C))
    B --- C
    C --- D((D))
    D --- E((E))
```

## Degree centrality

The simplest measure: how many neighbours?

$$C_D(v) = \frac{\deg(v)}{n - 1}$$

- $\deg(v)$: the number of neighbors of $v$; $n$: the number of nodes in the graph. $n - 1$ is the most neighbors a node can have.

Dividing by $n - 1$ makes graphs of different sizes comparable (between 0 and 1).

Example: C has 3 neighbours: $3/4 = 0.75$. A, B, D: $0.5$. E: $0.25$.

**Directed graphs** have two degrees: **in-degree** (arrows coming in: followers, the number of people sending money to an account) and **out-degree** (arrows going out: accounts I follow, accounts I send money to). In a fraud network, an account with a very high in-degree that immediately spreads the money to a few accounts (high out-degree) is a typical "collector" account.

**Weakness:** it only uses local information. A node may have 100 neighbours, all of them unimportant nodes at the edge of the graph.

## Closeness centrality

How **close** is the node to everyone, on average?

$$C_C(v) = \frac{n - 1}{\sum_{u \ne v} d(v, u)}$$

- $n$: the number of nodes; $\sum_{u \ne v} d(v, u)$: the sum of the distances from $v$ to every other node.

$d(v, u)$ is the shortest path length (previous topic). A small total distance means a large closeness.

Example: C's distances are A:1, B:1, D:1, E:2, total 5: $4/5 = 0.80$. E's distances are D:1, C:2, A:3, B:3, total 9: $4/9 = 0.44$.

| Node | Sum of distances | Closeness |
|---|---|---|
| A | 1+1+2+3 = 7 | 0.571 |
| B | 7 | 0.571 |
| **C** | 1+1+1+2 = 5 | **0.800** |
| D | 2+2+1+1 = 6 | 0.667 |
| E | 1+2+3+3 = 9 | 0.444 |

**Disconnected graphs** cause trouble: the distance to unreachable nodes is infinite. Fixes: compute per component, use the Wasserman-Faust correction (networkx does), or use **harmonic centrality**: $\sum_{u \ne v} 1 / d(v, u)$ (infinite distances contribute 0).

## Betweenness centrality

How many of the shortest paths between **other** pairs run through the node?

$$C_B(v) = \sum_{s \ne v \ne t} \frac{\sigma_{st}(v)}{\sigma_{st}}$$

$\sigma_{st}$ is the number of shortest paths from s to t; $\sigma_{st}(v)$ is how many of those pass through v. In an undirected graph it is divided by $\binom{n-1}{2} = (n-1)(n-2)/2$ to land between 0 and 1.

Example: C lies on the A–D, A–E, B–D and B–E paths (4 pairs). D lies on the A–E, B–E and C–E paths (3 pairs). A, B and E are in the middle of no path. To normalize, divide by $4 \times 3 / 2 = 6$:

| Node | Pairs it lies between | Betweenness |
|---|---|---|
| A, B | none (B–C are directly linked) | 0 |
| **C** | A–D, A–E, B–D, B–E | 4/6 = **0.667** |
| D | A–E, B–E, C–E | 3/6 = 0.500 |
| E | none | 0 |

Betweenness finds **bridges** and **bottlenecks**: remove such a node and communication between many pairs gets longer or breaks completely. It is expensive: the **Brandes algorithm** runs in $O(nm)$ on unweighted graphs. On millions of nodes it is approximated with randomly sampled sources.

The edge version of the same idea is **edge betweenness**: the number of shortest paths that cross an edge. The Girvan-Newman algorithm on the community detection page uses it.

## Eigenvector centrality

"A node is important if its neighbours are important." The definition calls itself: v's score is proportional to the sum of its neighbours' scores:

$$x_v = \frac{1}{\lambda} \sum_{u \in N(v)} x_u \quad \Longleftrightarrow \quad A\,x = \lambda\,x$$

- $x_v$: the score of $v$; $N(v)$: the neighbors of $v$; $\lambda$: a constant that scales the scores (the eigenvalue).
- $A$: the adjacency matrix; $x$: the vector holding all scores.

So the score vector is the **eigenvector of the largest eigenvalue** of the adjacency matrix $A$ (the eigenvector topic in the linear algebra part). The Perron-Frobenius theorem guarantees that on a connected graph all its entries are positive. **Power iteration** is enough to compute it: give everyone 1, then repeatedly "sum your neighbours and normalize".

On the example graph the largest eigenvalue is $\lambda \approx 2.21$, and the eigenvector scaled so its largest entry is 1 is:

| Node | A | B | C | D | E |
|---|---|---|---|---|---|
| Eigenvector (largest = 1) | 0.824 | 0.824 | **1** | 0.567 | 0.256 |

The interesting part: D has the same degree as A (2) and a much higher betweenness, yet a **lower** eigenvector score. A's neighbours (B and C) belong to a tight triangle, while one of D's neighbours is E, the weakest node. Eigenvector centrality rewards being in **dense regions**.

**Weakness:** in directed graphs, nodes with no incoming links score 0, and those zeros propagate down the chain. PageRank fixes this.

## PageRank

Google's original ranking algorithm. Picture a **random surfer**. At each step they

- with probability $d$, follow one of the current page's links at random,
- with probability $1 - d$, **teleport** to a random page in the graph.

PageRank is the long-run share of time spent on a page:

$$PR(v) = \frac{1 - d}{n} + d \sum_{u \to v} \frac{PR(u)}{\deg^{\text{out}}(u)}$$

- $PR(v)$: the PageRank of page $v$; $n$: the number of pages; $u \to v$: the pages that link to $v$.
- $\deg^{\text{out}}(u)$: the number of links $u$ gives out; $\frac{1 - d}{n}$: the share from the surfer teleporting to a random page.

- **$d$ (the damping factor)** is usually **0.85**. Teleporting keeps the surfer from getting stuck even if the graph is disconnected or a page is a dead end.
- A page's vote is **divided by the number of links it gives**: a link from a directory page with 1,000 links counts for less than one from a page with only 3.
- **Dangling nodes** (no outgoing links) spread their probability evenly over everyone.
- Mathematically, PageRank is the stationary distribution of a **Markov chain** (the Markov chain topic in the probability part) and the eigenvector with eigenvalue 1 of the Google matrix.

On the example graph ($d = 0.85$): A and B 0.192, **C 0.283**, D 0.213, E 0.120. The total is 1. D's PageRank beats A's because all of E's "vote" goes to D. With eigenvectors, D was behind A: two measures born from the same idea can still disagree.

**Personalized PageRank:** the surfer teleports not to a random node but to **specific** nodes (say, the products a user liked, or known fraudulent accounts). The result measures "how close are you to these starting points": it is used heavily in recommendation and fraud.

**HITS** (hubs and authorities): two scores on directed graphs. A good **authority** is linked to by good hubs; a good **hub** links to good authorities. Example: the best source pages on a subject (authorities) and the round-up pages that list them (hubs).

**Katz centrality:** counts not just neighbours but all walks, discounting long ones by $\alpha^k$: $x = \sum_{k \ge 1} \alpha^k A^k \mathbf{1}$.

<!-- sim -->

<!-- fig:pagerank -->

## The same measures on three different networks

The 5-node example showed **how** each measure is computed. Now let's see **what they tell us** on three realistic networks. A different node comes first in each one, and that's no accident.

### 1. A social network: friendships in an office (the Krackhardt kite)

The network scientist David Krackhardt's famous example: 10 employees and who is friends with whom. Defne is the most sociable person in the office; Hakan is the only person linking the main group to the small team of İpek and Jale.

```mermaid
flowchart LR
    Ayla((Ayla)) --- Berk((Berk))
    Ayla --- Ceren((Ceren))
    Ayla --- Defne((Defne))
    Ayla --- Ferit((Ferit))
    Berk --- Defne
    Berk --- Emir((Emir))
    Berk --- Gul((Gül))
    Ceren --- Defne
    Ceren --- Ferit
    Defne --- Emir
    Defne --- Ferit
    Defne --- Gul
    Emir --- Gul
    Ferit --- Gul
    Ferit --- Hakan((Hakan))
    Gul --- Hakan
    Hakan --- Ipek((İpek))
    Ipek --- Jale((Jale))
```

| Person | Degree | Closeness | Betweenness | Eigenvector |
|---|---|---|---|---|
| **Defne** | **6** | 0.600 | 0.102 | **0.481** |
| **Ferit**, **Gül** | 5 | **0.643** | 0.231 | 0.398 |
| **Hakan** | 3 | 0.600 | **0.389** | 0.196 |
| Ayla, Berk | 4 | 0.529 | 0.023 | 0.352 |
| İpek | 2 | 0.429 | 0.222 | 0.048 |
| Jale | 1 | 0.310 | 0 | 0.011 |

Four measures, three different "most important people":

- **Defne (top on degree and eigenvector):** the person with the most friends, whose friends are sociable too. The first person to talk to when spreading an announcement **through the main group**.
- **Ferit and Gül (top on closeness):** fewer friends than Defne, but close to both the main group and Hakan; they reach **everyone** in the office in the fewest steps on average. A rumour spreads fastest from them.
- **Hakan (top on betweenness):** only 3 friends, but every link between İpek and Jale and the rest of the office runs through Hakan. If Hakan leaves, the small team is cut off. A manager looking at degree would never notice Hakan.
- **Jale:** last on every measure. At the very edge of the network, hanging on a single friend.

### 2. A transfer network: where does the money flow? (directed)

6 accounts, arrows show the direction of each money transfer: A → C, B → C, D → C, C → E, C → F, E → F, F → A.

| Account | In-degree (how many accounts sent money) | Out-degree (how many it sent to) | PageRank |
|---|---|---|---|
| **C** | **3** | 2 | **0.283** |
| F | 2 | 1 | 0.269 |
| **A** | 1 | 1 | **0.253** |
| E | 1 | 1 | 0.145 |
| B, D | 0 | 1 | 0.025 |

- **C** is a **collector**: it receives money from 3 different accounts and passes it on. First on both in-degree and PageRank.
- **A** has just 1 incoming transfer, yet ranks third on PageRank (0.253), almost twice E's. That's because F, which sends money to A, is an **important** account (it receives from C and E), and all of F's "vote" goes to A. PageRank looks at the **quality** of incoming links, not their **count**.
- Nobody sends money to **B and D**; their PageRank is just the floor from teleporting ($0.15 / 6 = 0.025$).
- Note: A → C → F → A is a **cycle**. The money goes round and comes back to where it started; the smallest example of round-tripping from the fraud patterns page.

### 3. A transport network: a city's metro map

Three lines, 10 stations:
- **Red line:** Port – Bazaar – Centre – Park – Stadium
- **Blue line:** University – Hospital – Centre – Museum
- **Green line:** Stadium – Fair – Airport

Centre (red + blue) and Stadium (red + green) are **interchange** stations.

| Station | Degree | Closeness | Betweenness |
|---|---|---|---|
| **Centre** | **4** | **0.529** | **0.778** |
| **Park** | 2 | 0.474 | 0.500 |
| Stadium | 2 | 0.391 | 0.389 |
| Bazaar, Hospital, Fair | 2 | 0.31-0.39 | 0.222 |
| Port, University, Museum, Airport | 1 | 0.24-0.36 | 0 |

- **Centre** is first on every measure: of the 36 pairs of other stations ($9 \cdot 8 / 2 = 36$), the shortest route of 28 runs through Centre. A breakdown there stops most of the system. Closeness: the distances to the other 9 stations add up to 17, so $9 / 17 = 0.529$.
- **Park** is **not** an interchange, yet its betweenness beats the interchange at Stadium (0.50 vs 0.39). Everyone travelling from the airport and the fair into the city has to pass Park to reach Centre. Betweenness answers "how many journeys pass through here", not "how many lines cross here". That's the right measure for predicting passenger load.
- **Airport** is last on closeness (0.243): at the end of the green line, 4 stops from Centre. In city-planning terms, a direct express link between Airport and Centre would be the investment that shortens the average trip most (the "shortcut" idea from the network structure page).

## Which question, which centrality?

| Question | Measure | Example |
|---|---|---|
| Who has the most direct links? | **Degree** | The account receiving money from the most distinct accounts |
| Who reaches everyone fastest? | **Closeness** (or harmonic) | The employee who would spread an announcement fastest; the best location for a warehouse |
| Who is a bridge or bottleneck? | **Betweenness** | The "mule" account moving money between two fraud groups; the router whose failure splits the network |
| Who is linked to important nodes? | **Eigenvector** | The person connected to influential people |
| Who is an "authority" in a directed network? | **PageRank**, HITS | Ranking web pages; the most-cited paper |
| How close am I to these nodes? | **Personalized PageRank** | Proximity score to known fraudsters; "people who liked this also liked" |

| Measure | Local / global | Computational cost |
|---|---|---|
| Degree | Local | $O(m)$ |
| Closeness | Global | $O(nm)$ (a BFS from every node) |
| Betweenness | Global | $O(nm)$ Brandes, $O(nm + n^2 \log n)$ weighted |
| Eigenvector / PageRank | Global | $O(m)$ per power iteration, tens of iterations |

In practice the measures are usually **positively correlated** (big hubs lead on most of them). The interesting nodes are those where they **disagree**: low degree but high betweenness means a bridge.

## Careful with weighted graphs

- Closeness and betweenness need **distances**: the weight must mean "how far".
- In graphs where the weight is "strength of the relationship" (number of calls, amount transferred), a big weight means **closeness**. Turn weights into distances before shortest paths: $1/w$ or $-\log(w / w_{\max})$.
- Eigenvector and PageRank use weights directly as strength.

## In Python

```python
import networkx as nx
import pandas as pd

G = nx.Graph([("A", "B"), ("A", "C"), ("B", "C"), ("C", "D"), ("D", "E")])

df = pd.DataFrame({
    "degree": nx.degree_centrality(G),
    "closeness": nx.closeness_centrality(G),
    "betweenness": nx.betweenness_centrality(G),          # normalized=True by default
    "eigenvector": nx.eigenvector_centrality(G, max_iter=1000),
    "pagerank": nx.pagerank(G, alpha=0.85),               # alpha = damping d
    "harmonic": nx.harmonic_centrality(G),
}).round(3)
df.sort_values("betweenness", ascending=False)

# Approximate betweenness on a big graph: 500 random source nodes
# nx.betweenness_centrality(G_big, k=500, seed=0)

# Personalized PageRank: risk spreading from known fraudulent accounts
# risk = nx.pagerank(G_tx, alpha=0.85, personalization={"acct_17": 1, "acct_42": 1})

# Directed and weighted: a money transfer graph
# D = nx.DiGraph(); D.add_weighted_edges_from(transfers)   # (sender, receiver, amount)
# pd.Series(nx.pagerank(D, weight="weight")).nlargest(10)
# For measures that need distances: nx.set_edge_attributes(D, {e: 1/w for e, w in ...}, "dist")
```

For very large graphs: `igraph` and `graph-tool` (written in C, much faster), **GraphFrames** on Spark, and the **Graph Data Science** library in Neo4j.

## Where it shows up in ML

- **Graph features:** each node's degree, PageRank, betweenness and clustering coefficient are added to the customer or account table, and a tabular model (gradient boosting) predicts better with them. Common in fraud and churn models.
- **Fraud and AML:** high-betweenness "bridge" accounts (money mules), and proximity to known fraudsters via Personalized PageRank.
- **Influencer selection:** finding users who would spread a campaign to the most people (influence maximization; degree and PageRank are the starting point).
- **Search and recommendation:** PageRank and Personalized-PageRank-based recommendations (random-walk systems such as Pinterest's Pixie).
- **NLP:** TextRank, summarization and keyword extraction via PageRank on a graph of sentences or words.
- **GNNs:** a GNN layer gathers information from neighbours; you can think of it as a learnable generalization of eigenvector centrality (the Graph ML topic).

## Problems and fixes

| Problem | How to spot it | Fix |
|---|---|---|
| The graph is disconnected | Infinite distances in closeness, small components at 0 in eigenvector | Harmonic centrality, per-component computation, PageRank |
| The graph is huge | Betweenness takes hours | Approximate betweenness with sampled sources, igraph / GraphFrames |
| The meaning of the weights is mixed up | The "closest" nodes are actually the most weakly linked | Turn strength weights into distances ($1/w$) |
| Every measure points at the same hub | Correlations above 0.9 | Normalize by degree, look at nodes where the measures **disagree** |
| Eigenvector is 0 in a directed graph | Nodes with no incoming links, and everything downstream, are 0 | PageRank or Katz |
| The network changes over time | Last month's central account is inactive today | Compute over time windows, temporal network analysis |

## Common mistakes

- Picking a centrality **without defining "important"** (usually just degree).
- Using **strength weights** as if they were distances.
- Comparing **unnormalized** scores across graphs of different sizes.
- Analysing a directed network **as undirected**: you lose where the money goes from and to.
- Reading centrality **causally**: shutting down the account with the highest PageRank may not stop the fraud; the network can rebuild itself.

## Test yourself

<details><summary><b>1. In a bank's transfer network, an account has a low degree (3) but the highest betweenness of all accounts. What does that tell you?</b></summary>

The account has few links, but most of the money paths between other groups run through it: it is a **bridge**. A legitimate example would be a company's payment account; a suspicious one is a money mule passing money between two separate clusters of accounts. The first step is to look at the two sides the bridge connects and at the timing of the transfers: if money arrives and leaves almost at once (short holding time), the risk is high.
</details>

<details><summary><b>2. If we lower PageRank's damping factor $d$ from 0.85 to 0.5, how does the ranking change?</b></summary>

The surfer teleports more often and follows the link structure less. Scores move closer together (at d = 0 everyone gets $1/n$), and the ranking looks more like the **local** structure, the direct incoming links (degree). As $d$ approaches 1, distant links matter more and the result approaches eigenvector centrality, but convergence slows and dead ends become a problem.
</details>

<details><summary><b>3. In a phone network weighted by number of calls, why might the person who calls their closest friends most have a low closeness?</b></summary>

Closeness reads the weight as **distance**: 200 calls becomes "200 units away". The most frequent, that is the closest, relationships look the farthest. Convert the weights into distances first (for example $1/\text{number of calls}$), then compute closeness and betweenness.
</details>

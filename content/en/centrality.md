## Why this topic?

"Who is the most important node in this network?" sounds like one question, but it's really several:

- Who has the **most connections**? (the most popular person)
- Who can **reach everyone fastest**? (the best person to start a rumour)
- Who **sits between** groups, so that information has to pass through them? (the gatekeeper)
- Who is connected to **other important** nodes? (the person with influential friends)

Each question has its own **centrality measure**, and they often pick **different winners**. Choosing the right one is most of the work.

> **In real life:** A bank's fraud team, a marketing team and an IT security team can look at the same customer network and need three different "most important" lists. Marketing wants people who reach many others quickly (closeness, PageRank) to seed a campaign. Fraud wants accounts that bridge otherwise separate groups (betweenness), because money laundering often moves money through such "mule" accounts. IT wants the nodes whose failure would split the network (betweenness, articulation points).

## Degree centrality: how many links?

$$C_D(v) = \frac{d(v)}{n - 1}$$

The number of neighbours, divided by the maximum possible ($n - 1$) so that graphs of different sizes can be compared. In a directed graph you get two versions: **in-degree** (popularity: how many follow you) and **out-degree** (activity: how many you follow).

- **Good for:** local popularity, exposure. *Example:* the more people you're in contact with, the more likely you are to catch (and pass on) a flu.
- **Blind to:** everything beyond the immediate neighbours. 500 friends who all know only each other count the same as 500 friends spread across the whole country.

## Closeness centrality: how close to everyone?

$$C_C(v) = \frac{n - 1}{\sum_{u \neq v} d(v, u)}$$

One over the **average distance** from $v$ to everyone else. A node with small distances to all others gets a high score.

- **Good for:** speed of reaching everyone. *Example:* where to put a fire station or warehouse in a road network so that the average trip is short; who to tell a piece of news so it spreads fastest.
- **Watch out:** in a disconnected graph some distances are infinite. Libraries then compute it within each node's component and scale by the share of nodes it can reach (networkx does this).

## Betweenness centrality: who sits in between?

$$C_B(v) = \sum_{s \neq v \neq t} \frac{\sigma_{st}(v)}{\sigma_{st}}$$

For every pair of other nodes $s, t$: $\sigma_{st}$ is the number of shortest paths between them, and $\sigma_{st}(v)$ is how many of those pass through $v$. Add up these shares over all pairs. Normalised versions divide by the number of pairs, $(n-1)(n-2)/2$.

- **Good for:** finding **brokers, bridges and bottlenecks**. *Example:* the one employee who connects the sales team with the engineering team; the airport that most connecting flights pass through; the router that most traffic crosses.
- **A node with few links can have huge betweenness** if it's the only bridge between two groups. That's the most important lesson of this topic.
- Computed with **Brandes' algorithm**: one BFS (or Dijkstra) per node, so $O(nm)$. For big graphs, it's estimated from a sample of start nodes.

There's also **edge betweenness**: the same count for edges. Edges with high edge betweenness are the bridges between communities, and the Girvan-Newman community detection method works by removing them one by one.

## Eigenvector centrality: important friends

Idea: **your importance is the sum of your neighbours' importance.**

$$x_v = \frac{1}{\lambda} \sum_{u \in N(v)} x_u \qquad \Longleftrightarrow \qquad A\,x = \lambda\,x$$

That's an eigenvector equation (see the linear algebra part): the scores are the entries of the eigenvector of the adjacency matrix $A$ for the **largest** eigenvalue $\lambda$. By the Perron-Frobenius theorem, for a connected graph this eigenvector has all positive entries, so it works as a ranking.

**How it's computed: power iteration.** Start with all scores = 1. Repeat: each node's new score = sum of its neighbours' scores; then rescale. After a few dozen rounds the scores stop changing.

- **Good for:** influence, prestige. *Example:* in a scientific collaboration network, a researcher who has worked with a few very central researchers can matter more than one with many peripheral co-authors.
- **Watch out:** in directed graphs, nodes with no incoming links get 0, and so does everyone who's only pointed to by them. PageRank fixes this.

## PageRank: the random surfer

PageRank is eigenvector centrality made robust, and it's how early web search ranked pages. Imagine a **random surfer**:

- with probability $\alpha$ (typically 0.85), they click a random link on the current page;
- with probability $1 - \alpha$, they get bored and jump to a completely random page ("teleport").

A page's PageRank is the **share of time the surfer spends on it** in the long run:

$$PR(v) = \frac{1 - \alpha}{n} + \alpha \sum_{u \to v} \frac{PR(u)}{d_{out}(u)}$$

Two things are different from plain in-degree:

1. **Links from important pages are worth more.** A link from a page with high PageRank passes on more.
2. **A page's vote is split** among all its outgoing links. A link from a page with 2 links is worth more than one from a page with 200.

The teleport term guarantees a unique answer, even with dead ends and closed loops. In probability language, PageRank is the **stationary distribution of a Markov chain** (see the probability part).

<!-- fig:pagerank -->

> **In real life:** Spammers once created thousands of fake pages that all linked to one target page, to inflate its rank. Because PageRank weights links by the rank of the page giving them, a farm of pages nobody links to passes on very little: in the figure, the Spam page's link barely helps Shop. Variants of PageRank are now used far beyond the web: ranking researchers by citations, finding key proteins in interaction networks, and "personalized PageRank" for recommendations, where the surfer always teleports back to *your* node.

## Worked example: five nodes by hand

A triangle A, B, C, plus a tail: C–D, D–E.

| Node | Degree | Distances to others | Closeness | Shortest paths passing through | Betweenness (raw / normalized) |
|---|---|---|---|---|---|
| A | 2 | B 1, C 1, D 2, E 3 → sum 7 | 4/7 = 0.571 | none | 0 / 0 |
| B | 2 | sum 7 | 0.571 | none | 0 / 0 |
| **C** | **3** | 1, 1, 1, 2 → sum 5 | **4/5 = 0.800** | A–D, A–E, B–D, B–E | **4 / 0.667** |
| D | 2 | C 1, E 1, A 2, B 2 → sum 6 | 4/6 = 0.667 | A–E, B–E, C–E | 3 / 0.500 |
| E | 1 | D 1, C 2, A 3, B 3 → sum 9 | 4/9 = 0.444 | none | 0 / 0 |

Normalized betweenness divides by the number of pairs not involving the node: $(5-1)(5-2)/2 = 6$.

- **C wins everything** here: most links, closest to all, on the most shortest paths.
- **D is the interesting one.** It has the same degree as A (2), but betweenness 3 versus 0: every path to E goes through D. If D disappears, E is cut off. Degree alone would never show that.
- Eigenvector centrality (computed by networkx): A and B 0.497, C 0.604, D 0.342, E 0.155. A and B score higher than D although all three have 2 links, because A and B are attached to the well-connected triangle.

## Which measure answers which question?

Each with an example question it's the right tool for:

| Measure | Question | Example |
|---|---|---|
| **Degree** | Who has the most direct contacts? | Which customers to call first for a quick survey |
| **In-degree** | Who receives the most? | Accounts receiving money from unusually many senders (collection accounts in a scam) |
| **Closeness** | Who reaches everyone fastest? | Where to put a distribution centre; whom to brief so news spreads quickly |
| **Betweenness** | Who controls the flow between groups? | Brokers in an organisation; mule accounts linking fraud rings to the banking system; critical routers |
| **Eigenvector** | Who is connected to the well-connected? | Influence in a social network or a board of directors network |
| **PageRank** | Where does a random walk spend its time (directed)? | Ranking web pages, papers by citations, users in a follower graph |
| **Katz** | Like eigenvector, but every node gets a base score | Directed networks where many nodes have no incoming links |

<!-- sim:centrality -->

## Graphs in Python

```python
import networkx as nx

G = nx.Graph([('A','B'), ('A','C'), ('B','C'), ('C','D'), ('D','E')])

print(nx.degree_centrality(G))         # C: 0.75
print(nx.closeness_centrality(G))      # C: 0.8, D: 0.667
print(nx.betweenness_centrality(G))    # C: 0.667, D: 0.5 (normalized)
print(nx.betweenness_centrality(G, normalized=False))   # C: 4, D: 3
print(nx.eigenvector_centrality_numpy(G))
print(nx.pagerank(G, alpha=0.85))

# Directed web graph
W = nx.DiGraph([('Home','Blog'), ('Home','Shop'), ('Home','About'), ('Blog','Home'),
                ('Blog','Shop'), ('Shop','Home'), ('About','Home'), ('Spam','Shop')])
print(nx.pagerank(W))                  # Home 0.427, Shop 0.241, Blog/About 0.151, Spam 0.03

# Big graphs: approximate betweenness from 500 sampled start nodes
big = nx.barabasi_albert_graph(20000, 3, seed=0)
bc = nx.betweenness_centrality(big, k=500, seed=0)

# Personalized PageRank: "pages like the ones user u visited"
ppr = nx.pagerank(W, personalization={'Blog': 1})

# Centralities as features for a tabular model
import pandas as pd
feats = pd.DataFrame({'degree': nx.degree_centrality(G), 'pagerank': nx.pagerank(G),
                      'betweenness': nx.betweenness_centrality(G)})
```

## Where it shows up in ML

| Place | Idea used |
|---|---|
| **Fraud and AML** | Centralities of an account in the transaction graph as model features; high betweenness = possible mule |
| **Churn prediction** | Customers central in their calling network influence others; when they leave, friends follow |
| **Recommendations** | Personalized PageRank on the user–item graph ("pins like this", "who to follow") |
| **Text** | TextRank: PageRank on a graph of sentences or words for keyword and summary extraction |
| **Graph neural networks** | Degree normalisation in GCNs; PageRank-style propagation (APPNP) |
| **Epidemiology** | Vaccinating high-betweenness or high-degree people first slows spread most |

## Problems and how to fix them

**1. Using degree when the question is about bridges.**
- *Detect:* the "top" nodes are all inside one dense group; removing them barely changes connectivity.
- *Fix:* use betweenness (or check articulation points).
- *Example:* in the simulation, Bora has only 2 friends but removing Bora splits the network.

**2. Betweenness is too slow.**
- *Detect:* it hasn't finished after hours on a graph with millions of nodes ($O(nm)$).
- *Fix:* approximate with sampled sources (`k=` in networkx), or use a graph library written in C++ (igraph, graph-tool, NetworKit).

**3. Eigenvector centrality fails on directed or disconnected graphs.**
- *Detect:* errors like "power iteration failed to converge", or many nodes with score 0.
- *Fix:* use PageRank (teleporting fixes both issues) or Katz centrality; or compute per connected component.

**4. Comparing scores across different graphs.**
- *Detect:* centralities from a 100-node graph and a 10,000-node graph side by side.
- *Fix:* use normalised versions, or convert to ranks or percentiles within each graph.

**5. Ignoring weights or using them the wrong way.**
- *Detect:* edge weights mean "strength" (more calls = stronger), but closeness and betweenness treat weights as **distances**.
- *Fix:* convert strength to distance first (e.g. $1/w$) before passing `distance=` or `weight=`.
- *Example:* two people who call each other daily should be "close", not far apart.

**6. Data leakage when centrality is a model feature.**
- *Detect:* the graph was built using data from after the prediction date.
- *Fix:* build the graph only from data available at prediction time.

## Common mistakes

- **Saying "the most central node"** without saying which centrality.
- **Treating PageRank as in-degree:** it weighs links by the importance of their source and splits each page's vote.
- **Forgetting that closeness is about the average**: one very far node can drag it down.
- **Reading high betweenness as "popular":** a broker can have very few links.

## Test yourself

<details><summary><b>1. A star network: one centre connected to 9 leaves. What is the centre's normalized betweenness, and why?</b></summary>

1, the maximum. Every pair of leaves (36 pairs) is connected only through the centre, and there are exactly $(10-1)(10-2)/2 = 36$ pairs not involving it, so 36 / 36 = 1. Every leaf has betweenness 0.
</details>

<details><summary><b>2. Two web pages both have 10 incoming links. Why can their PageRanks be very different?</b></summary>

PageRank weighs each link by the PageRank of the page that gives it and divides that page's vote among all its outgoing links. Ten links from important pages with few links each are worth far more than ten links from obscure pages, or from pages that link to hundreds of others.
</details>

<details><summary><b>3. You want to stop a rumour from moving between two departments with the fewest conversations. Which measure helps you find the people to talk to?</b></summary>

Betweenness (or edge betweenness, to find the specific connections). The people with high betweenness are the bridges between the departments; reaching them blocks most of the shortest routes the rumour could take.
</details>

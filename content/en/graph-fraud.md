## Why does this topic matter?

The previous topics gave the tools for measuring a graph: centrality, clustering, communities. This page applies those tools to **real problems**:

- **Fraud and money laundering:** fraudsters don't work alone; they work as a **network**. A rule system that looks at one transaction at a time misses transfers that look innocent; the **shape** of the transfers (where money comes from and where it goes) gives them away.
- **Recommender systems:** "people who bought this also bought that" is a graph sentence.
- **Social networks:** who will meet whom, how far a campaign spreads through the network, whom to start it from?

The same idea runs through all of them: learning something unknown about a node from its **neighbours**. On this page every technique is shown on a small example with numbers.

> **In real life:** A fraudster collects "second-hand phone" money from 30 different people and spreads it to 3 accounts the same day. Seen one by one, each transfer is an ordinary payment of 5,000 TL. In the graph, though, 30 arrows go into one account and quickly fan out to 3: a **fan** pattern. And if one of the 3 receiving accounts showed up in another fraud case two months ago, all the better.

## Step 1: from a table to a graph

Data almost never arrives as a graph; it arrives as a **transaction table**. Building a graph takes three decisions: what is a **node**, what is an **edge**, and what are the edge's **weight and direction**.

Example: 6 transfers.

| Sender | Receiver | Amount | Time |
|---|---|---|---|
| H1 | H2 | 5,000 | 10:02 |
| H3 | H2 | 4,800 | 10:15 |
| H4 | H2 | 5,200 | 10:40 |
| H2 | H5 | 7,500 | 11:05 |
| H2 | H6 | 7,400 | 11:07 |
| H1 | H2 | 3,000 | 15:30 |

- **Node:** an account (H1...H6). **Edge:** sender → receiver, **directed**.
- **Weight:** transfers between the same pair are merged: H1 → H2 is two transfers, 8,000 TL in total. The edge stores the **amount** (8,000), the **count** (2) and the **first and last time**.
- **Result:** H2 has in-degree 3 (H1, H3, H4) and out-degree 2 (H5, H6). Of the 15,000 TL that came in between 10:00 and 10:40, 14,900 left for two accounts within an hour.

In SQL this is a `GROUP BY sender, receiver` query; the result goes to the graph library as an edge list.

**Bipartite graphs and projection:** sometimes there are two kinds of node. For example customers and **devices** (phones, IP addresses, addresses). From customer–device links you build edges between **customers who share a device** (a **one-mode projection**):

| Customer | Devices used |
|---|---|
| M1 | Device-A |
| M2 | Device-A, Device-B |
| M3 | Device-B |
| M4 | Device-C |

Projection: M1–M2 (share Device-A), M2–M3 (share Device-B). M4 is alone. Five people applying under different names from the same phone is a link that never shows up in the transfer graph.

## Fraud patterns

Shapes common in money laundering and fraud, each with an example:

| Pattern | Shape | Example | Graph measure |
|---|---|---|---|
| **Fan-in** | Many accounts into one | A fake listing collecting "deposits" from 30 people | High in-degree in a short time |
| **Fan-out** | One account out to many | Spreading the collected money across 3 mule accounts | High out-degree |
| **Cycle** | Money goes round and comes back: A → B → C → A | Faking turnover (round-tripping) | Short directed cycles |
| **Chain** (layering) | A → B → C → D, with a small cut at each step | Passing money through layers to lose the trail | Long directed paths, short holding times |
| **Clique / tight community** | Accounts trading heavily among themselves | A ring made of newly opened accounts | High density, community detection |
| **Bridge** | A single account linking two separate groups | The mule between a fraud ring and the cash-out accounts | High betweenness |

```mermaid
flowchart LR
    subgraph FanIn[Fan-in and fan-out]
      a1[H1] --> M((H2))
      a2[H3] --> M
      a3[H4] --> M
      M --> b1[H5]
      M --> b2[H6]
    end
    subgraph Cycle[Cycle]
      c1[A] --> c2[B] --> c3[C] --> c1
    end
```

**Mind the time:** a path A → B → C in the graph doesn't mean money flowed from A to C. If the A → B transfer happened at 11:00 and B → C at 09:00, the money reaching C can't be A's. That's why **time-respecting paths** matter: each step must happen after the previous one (and usually within a window, say 48 hours).

## Graph features: adding network information to a tabular model

The most common and most practical use: compute graph **features** for each account and add them to the existing fraud or risk model (such as gradient boosting). An example from the transfer table above:

| Feature | H2 | H5 | What it says |
|---|---|---|---|
| In-degree | 3 | 1 | How many distinct accounts sent money |
| Out-degree | 2 | 0 | How many distinct accounts received money |
| Amount in / out | 18,000 / 14,900 | 7,500 / 0 | Does money stay in the account? |
| Average holding time | ~50 min | - | How fast incoming money leaves |
| Local clustering | 0 | 0 | Do the counterparties know each other? |
| Distance to a known fraudster | ? | ? | 1 = direct neighbour |
| Fraud share among neighbours | ? | ? | "Guilt by association" |
| PageRank, betweenness | | | Position in the network |
| Community size and fraud rate | | | The group the account sits in |

These features come from the 1- or 2-hop neighbourhood and carry information the model couldn't see on its own. Watch out for **leakage** in features built on known fraudsters (below).

## Guilt by association: spreading risk from neighbours

**Intuition:** an account that trades a lot with fraudsters is probably risky too. The simplest version: **what share of the neighbours are known fraudsters?**

Example: H7 has 4 counterparties; 2 were shut down for fraud last month. The 1-hop fraud share is $2/4 = 0.5$. If the typical customer's share is around 0.001, H7 stands out a lot.

A more advanced version is **Personalized PageRank** (the centrality topic): a random walk starts at the **known fraudsters**, moves to a neighbour with probability $d$ at each step and jumps back to the start (a fraudster) with probability $1 - d$. An account's score is the time the walk spends there. So not only direct neighbours but also accounts **2-3 steps away** that connect to fraudsters through many paths get high scores.

- Small $d$: risk only reaches direct neighbours.
- Large $d$: risk spreads everywhere and ordinary but well-connected accounts (big companies, supermarkets) score high too. In practice the score is usually normalized by degree.

<!-- sim -->

## Link prediction: who will connect to whom?

**Question:** two nodes are not linked now; will they be in the future? Examples: friend suggestions in a social network, a future transfer between two accounts, two products bought together, a customer taking up a new product (a customer–product edge).

**Idea:** two nodes with many common neighbours are likely to link ("a friend of my friend"). An example social network:

```mermaid
flowchart LR
    A((Ayşe)) --- B((Bora))
    A --- C((Cem))
    A --- D((Dila))
    B --- C
    C --- D
    D --- E((Emre))
    E --- F((Fulya))
```

Degrees: Ayşe 3, Bora 2, Cem 3, Dila 3, Emre 2, Fulya 1.

| Score | Formula | Idea |
|---|---|---|
| **Common neighbors** | $\lvert N(u) \cap N(v) \rvert$ | Number of mutual friends |
| **Jaccard** | $\dfrac{\lvert N(u) \cap N(v) \rvert}{\lvert N(u) \cup N(v) \rvert}$ | Mutual friends as a share of all friends (penalizes popular people) |
| **Adamic-Adar** | $\sum_{z \in N(u) \cap N(v)} \dfrac{1}{\log \deg(z)}$ | A mutual friend with few friends counts more: someone with 1,000 friends is everyone's mutual friend |
| **Preferential attachment** | $\deg(u) \cdot \deg(v)$ | Popular nodes link to each other |

**Let's compute:**

| Candidate pair | Common neighbours | Common neighbors | Jaccard | Adamic-Adar | Pref. attachment |
|---|---|---|---|---|---|
| **Bora – Dila** | Ayşe, Cem | 2 | 2/3 = 0.67 | $\frac{1}{\ln 3} + \frac{1}{\ln 3} = 1.82$ | 2 × 3 = 6 |
| Cem – Emre | Dila | 1 | 1/4 = 0.25 | $\frac{1}{\ln 3} = 0.91$ | 3 × 2 = 6 |
| Bora – Emre | none | 0 | 0 | 0 | 2 × 2 = 4 |
| Ayşe – Fulya | none | 0 | 0 | 0 | 3 × 1 = 3 |

All scores except preferential attachment agree: the first person to suggest to Bora is Dila.

**Link prediction as an ML problem:** build the graph up to a past date; edges formed after that date are positives, pairs that didn't link are negatives. Use the scores above (and node features) as features for each pair and train a classifier. Evaluate **in time order**: predict the future from the past. The node embeddings and GNNs on the Graph ML page are learned versions of these scores.

## Recommender systems: walking on a bipartite graph

Users and products are two kinds of node, purchases are edges. "People who bought this also bought" is a **projection**: the weight of the edge between two products is the number of users who bought both.

Example: 4 customers, 4 products.

| Customer | Bought |
|---|---|
| Ece | tea, simit, cheese |
| Kaan | tea, simit |
| Lale | tea, coffee |
| Mert | coffee, croissant |

The product projection: tea–simit **2** (Ece, Kaan), tea–cheese 1, simit–cheese 1, tea–coffee 1, coffee–croissant 1.

What should we suggest to Kaan? Look at the neighbours of what Kaan bought: tea → cheese (1), coffee (1); simit → cheese (1). **Cheese** leads with 2. That's where a **random walk** starting at Kaan and stepping "product → another customer who bought it → something they bought" lands most often. Large recommenders such as Pinterest's Pixie do exactly this over billions of edges (a bipartite version of Personalized PageRank).

## Spreading in social networks

**Question:** how far does a campaign, a piece of news or a product tip spread through the network? Whom should it start from?

**The independent cascade model:** a few **seed** nodes start "active". Each newly active node tries **once** to activate each inactive neighbour, succeeding with probability $p$.

**Let's compute:** in the group of friends (Ali, Banu, Can | Deniz, Ece, Fırat; Can–Deniz cousins), seed Ali, $p = 0.5$ on every edge.

- **Does Can become active?** Either directly Ali → Can (0.5), or Ali → Banu → Can (0.5 × 0.5 = 0.25). The chance both fail is $0.5 \times 0.75 = 0.375$. $P(\text{Can}) =$ **0.625**.
- **Deniz?** Only through Can: $0.625 \times 0.5 =$ **0.31**.
- **Ece?** Once Deniz is active, directly (0.5) or via Fırat (0.25): $1 - 0.5 \times 0.75 = 0.625$. $P(\text{Ece}) = 0.31 \times 0.625 =$ **0.20**.

A campaign starting at Ali has a low chance of reaching the work group, because there is a single bridge (Can–Deniz). Choosing **Can or Deniz** as the seed reaches both groups. **Influence maximization** is the problem of picking $k$ seeds to maximize the spread; the greedy algorithm (at each step add the node that brings the most extra spread) gives a good approximate solution.

## Evaluation and leakage traps

- **Leakage through neighbour labels:** if the "fraud share among neighbours" feature uses the fraud labels of accounts in the test set, the model sees the future. Compute features only with labels **known at prediction time**.
- **Time:** build the graph from transfers **before** the prediction date. A future transfer is a link nobody knows about today.
- **Train / test split:** if half a fraud ring is in train and half in test, the model "memorizes" the ring and the result looks too good. Consider splitting by community or by time.
- **Imbalanced classes:** fraud is usually below one in a thousand. Report precision@k, recall and PR-AUC instead of accuracy (the model evaluation part).
- **An adversarial setting:** fraudsters change once they learn the patterns. Re-evaluate features and rules regularly.

## In Python

```python
import pandas as pd
import networkx as nx

tx = pd.DataFrame({
    "sender":   ["H1", "H3", "H4", "H2", "H2", "H1"],
    "receiver": ["H2", "H2", "H2", "H5", "H6", "H2"],
    "amount":   [5000, 4800, 5200, 7500, 7400, 3000],
    "time": pd.to_datetime(["2026-12-01 10:02", "2026-12-01 10:15", "2026-12-01 10:40",
                            "2026-12-01 11:05", "2026-12-01 11:07", "2026-12-01 15:30"])})

# 1) A directed, weighted graph from the table
edges = tx.groupby(["sender", "receiver"]).agg(amount=("amount", "sum"), count=("amount", "size")).reset_index()
G = nx.from_pandas_edgelist(edges, "sender", "receiver", ["amount", "count"], create_using=nx.DiGraph)

# 2) Graph features per account
feat = pd.DataFrame({
    "in_degree": dict(G.in_degree()),
    "out_degree": dict(G.out_degree()),
    "amount_in": dict(G.in_degree(weight="amount")),
    "amount_out": dict(G.out_degree(weight="amount")),
    "pagerank": nx.pagerank(G, weight="amount"),
    "clustering": nx.clustering(G.to_undirected()),
})
feat

# 3) Personalized PageRank from known fraudsters (undirected, risk spreading)
known = {"H5"}
U = G.to_undirected()
risk = nx.pagerank(U, alpha=0.7, personalization={n: (1 if n in known else 0) for n in U})
pd.Series(risk).drop(list(known)).sort_values(ascending=False)

# 4) Link prediction scores
S = nx.Graph([("Ayşe", "Bora"), ("Ayşe", "Cem"), ("Ayşe", "Dila"), ("Bora", "Cem"),
              ("Cem", "Dila"), ("Dila", "Emre"), ("Emre", "Fulya")])
cands = [("Bora", "Dila"), ("Cem", "Emre"), ("Bora", "Emre"), ("Ayşe", "Fulya")]
pd.DataFrame({
    "jaccard": {(u, v): p for u, v, p in nx.jaccard_coefficient(S, cands)},
    "adamic_adar": {(u, v): p for u, v, p in nx.adamic_adar_index(S, cands)},
    "pref_attach": {(u, v): p for u, v, p in nx.preferential_attachment(S, cands)},
}).round(2)

# 5) Bipartite projection: customers sharing a device
from networkx.algorithms import bipartite
B = nx.Graph([("M1", "Device-A"), ("M2", "Device-A"), ("M2", "Device-B"), ("M3", "Device-B"), ("M4", "Device-C")])
customers = {"M1", "M2", "M3", "M4"}
list(bipartite.weighted_projected_graph(B, customers).edges(data=True))
```

At scale: transfers already live in SQL tables, so 1-hop features such as degree, amounts and holding time can be computed directly in SQL (Trino, Spark); global measures such as PageRank and communities use Spark GraphFrames or Neo4j GDS.

## Problems and fixes

| Problem | How to spot it | Fix |
|---|---|---|
| Super hubs (supermarkets, payroll companies) connect everything | Everyone is 2 steps from everyone | Keep business accounts separate or remove them, weight edges by degree |
| The graph is huge | Global measures take hours | 1-2 hop ego networks, sampling, distributed tools |
| A graph without time shows impossible flows | Money flows "backwards" | Time-respecting paths, time-windowed graphs |
| Features leak test labels | Great offline, poor in production | Compute features with information available at prediction time, split by time |
| Patterns shift | Model performance drops month by month | Regular retraining, analyst feedback for new patterns |

## Common mistakes

- Building the graph **undirected** and losing the direction of the money.
- Ignoring time and mistaking impossible money flows for patterns.
- Applying "guilt by association" without cleaning out giant hubs like supermarkets and companies: everyone looks risky.
- Leakage through neighbour labels.
- Using a graph score alone as a decision: it is usually a **ranking** tool for analysts to review.

## Test yourself

<details><summary><b>1. Within 2 days an account received 3,000-6,000 TL from 25 different people and sent 90% of the total to 2 accounts the same day. Which pattern is this, and which features catch it?</b></summary>

Fan-in followed by fan-out: a classic collector or mule account. Features that catch it: a high in-degree over a short window, an in/out amount ratio near 1 (money doesn't stay), a very short average holding time, counterparties who don't know each other (low clustering), and the risk of the 2 receiving accounts (Personalized PageRank or distance to a known fraudster).
</details>

<details><summary><b>2. The top of the Personalized PageRank fraud-risk list is always big supermarket chains. Why, and what do you do?</b></summary>

Supermarkets are huge hubs: they receive money from fraudsters and from everyone else, so the random walk passes through them very often. Fixes: remove business accounts and known large merchants from the graph or treat them separately; divide the score by degree; lower $d$ so risk stays more local; weight edges by the counterparty's degree (a path through a hub that trades with everyone means less).
</details>

<details><summary><b>3. While training a link prediction model you held out randomly chosen edges as the test set and got an AUC of 0.98. Do you trust it?</b></summary>

Probably too optimistic. With a random split, the test edges' "future" is tangled with the training graph, and edges in dense regions are very easy to predict. In real use you'll predict the future from the past: build the graph up to a date and predict the edges formed after it. The negatives also have to be realistic: not only random pairs far apart, but also "hard" pairs 2-3 steps away.
</details>

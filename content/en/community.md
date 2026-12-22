## Why does this topic matter?

Real networks aren't random; they **clump**. In a social network, family, school and work friends form separate clusters. In a bank's transfer network, a company's employees, the residents of a building or the accounts of a fraud ring trade money heavily among themselves. On a shopping site, products bought together fall into groups.

A **community** is a group of nodes with many links inside and few to the outside. **Community detection** is finding those groups **by looking only at the edges**: nobody tells you who belongs where. Think of it as **clustering** for graphs (the clustering topics in the unsupervised learning part); the difference is that similarity comes from connections, not features.

This page first answers "what makes a good split?" with **modularity**, then runs four approaches step by step on the same small example: **label propagation, Girvan-Newman, Louvain** and **spectral clustering**.

> **In real life:** In the 1970s, Wayne Zachary recorded which of the 34 members of a university karate club met outside the club. During the study, the instructor and the club administrator fell out and the club split in two. Community detection algorithms, looking only at the friendship network, predict almost perfectly which side each member joined. "Zachary's karate club" now ships as sample data with every graph library.

## The working example

The group of friends from the network structure page: Ali, Banu, Can from university; Deniz, Ece, Fırat from work; Can and Deniz are cousins. By eye there are two communities. How will the algorithms see that?

```mermaid
flowchart LR
    A((Ali)) --- B((Banu))
    A --- C((Can))
    B --- C
    C --- D((Deniz))
    D --- E((Ece))
    D --- F((Fırat))
    E --- F
```

## Modularity: how good is a split?

**Intuition:** in a good split, communities have **more** edges inside than you'd expect in a random network. What does "expected at random" mean? If we kept every node's degree but scattered the edges at random, how many would land inside each group?

$$Q = \sum_{c} \left[ \frac{L_c}{m} - \left( \frac{d_c}{2m} \right)^2 \right]$$

- $m$: total number of edges.
- $L_c$: edges **inside** community $c$. $L_c / m$: the share of edges inside it.
- $d_c$: sum of the degrees of the community's nodes. $(d_c / 2m)^2$: the share expected inside if the edges were scattered at random.

$Q$ is the gap between "actually inside" and "expected at random". Near 0: no better than random. 0.3-0.7: clear community structure.

**Let's compute it** ($m = 7$; degrees Ali 2, Banu 2, Can 3, Deniz 3, Ece 2, Fırat 2):

**Split 1: {Ali, Banu, Can} and {Deniz, Ece, Fırat}**

| Community | Inside edges $L_c$ | $L_c/m$ | Degree sum $d_c$ | $(d_c/2m)^2$ | Contribution |
|---|---|---|---|---|---|
| {Ali, Banu, Can} | 3 | 0.429 | 2+2+3 = 7 | $(7/14)^2 = 0.25$ | 0.179 |
| {Deniz, Ece, Fırat} | 3 | 0.429 | 7 | 0.25 | 0.179 |
| | | | | **Q** | **0.357** |

**Split 2: {Ali, Banu} and {Can, Deniz, Ece, Fırat}** (a bad split)

| Community | $L_c$ | $L_c/m$ | $d_c$ | $(d_c/2m)^2$ | Contribution |
|---|---|---|---|---|---|
| {Ali, Banu} | 1 | 0.143 | 4 | 0.082 | 0.061 |
| {Can, Deniz, Ece, Fırat} | 4 | 0.571 | 10 | 0.510 | 0.061 |
| | | | | **Q** | **0.122** |

**Split 3: everyone in one community.** $L = 7$, $d = 14$: $Q = 7/7 - 1^2 =$ **0**.

The split our eye picks gives the highest modularity. Most community detection algorithms **search for the split with the largest modularity**. Finding the exact best is NP-hard, so clever approximate methods are used.

<!-- fig:modularity -->

## Method 1: Label propagation

**Intuition:** every node wears a "team shirt". Each round, everyone switches to the shirt most of their neighbours wear. Inside a tight group one shirt spreads fast; with few links between groups, it stops at the border.

**Algorithm:**
1. Give every node a different label.
2. Visit the nodes in random order; each takes the label most common among its neighbours (break ties at random).
3. Repeat until no label changes. Nodes sharing a label form a community.

**Step by step** (labels in lower case: Ali = a, Banu = b, ...; order Ali, Banu, Can, Fırat, Ece, Deniz; on a tie, keep your own label if it is among the tied ones, otherwise take the first alphabetically):

| Step | Node | Neighbours' labels | New label |
|---|---|---|---|
| 1 | Ali | b, c (tie) | b |
| 2 | Banu | b (Ali), c (Can): tie, own label b among them | b |
| 3 | Can | b, b, d | **b** (2 votes) |
| 4 | Fırat | d, e (tie) | d |
| 5 | Ece | d, d | **d** |
| 6 | Deniz | b, d, d | **d** (2 votes) |

In the second round no label changes: {Ali, Banu, Can} = b, {Deniz, Ece, Fırat} = d.

**Pros:** very fast, almost $O(m)$; scales to billions of edges. **Cons:** random: different runs can give different results; sometimes one giant community swallows the whole graph.

## Method 2: Girvan-Newman

**Intuition:** edges between communities are **bridges**: every shortest path from one group to another has to cross those few edges. Find the bridges and cut them; the communities are what's left.

Whether an edge is a bridge is measured by **edge betweenness**: the number of shortest paths that run over it (the edge version of betweenness from the centrality page).

**Edge betweenness in the example:**

| Edge | Pairs whose path crosses it | Edge betweenness |
|---|---|---|
| **Can–Deniz** | **Every** pair from the left group to the right: 3 × 3 | **9** |
| Ali–Can, Banu–Can | For example Ali–Can, Ali–Deniz, Ali–Ece, Ali–Fırat | 4 |
| Deniz–Ece, Deniz–Fırat | Symmetric | 4 |
| Ali–Banu, Ece–Fırat | Only their own pair | 1 |

**Algorithm:**
1. Compute the betweenness of every edge.
2. Delete the highest one (here Can–Deniz).
3. **Recompute** the betweenness (the paths have changed) and repeat.

Once Can–Deniz is deleted the graph falls into {Ali, Banu, Can} and {Deniz, Ece, Fırat}. Carry on and the pieces split further; the result is a **dendrogram** (as in hierarchical clustering). The level with the highest modularity decides where to cut.

**Pros:** easy to understand, gives a hierarchy. **Cons:** very slow: every step recomputes all betweenness values ($O(m^2 n)$). Not practical beyond a few thousand nodes.

## Method 3: Louvain (and Leiden)

**Intuition:** raise modularity greedily, then squeeze each community into a single "super node" and do the same at a bigger scale.

**Two phases, repeated:**
1. **Local moving:** every node starts in its own community. For each node, compute how much moving it into a neighbour's community would raise modularity; make the move that raises it most (stay put if nothing helps). Continue until no move raises Q.
2. **Aggregation:** each community becomes a single node. Edges inside turn into self-loops, edges between communities into weighted edges. Repeat phase 1 on this smaller graph.

**In the example:** in phase 1, Ali and Banu merge and Can joins them (moving Can to Ali's group gains more Q than moving it to Deniz's); the same happens on the right. In phase 2 the graph shrinks to two super nodes: each with a self-loop of weight 3, joined by a single edge of weight 1. Merging them would drop Q from 0.357 to 0, so the algorithm stops.

The **Leiden** algorithm fixes Louvain's occasional habit of producing communities that are internally disconnected, and usually gives better results. In practice it's the first choice for large graphs.

**Pros:** fast (around $O(m \log n)$), high modularity, scales to millions of nodes. **Cons:** inherits modularity's own limits (below); the result depends slightly on node order.

## Method 4: Spectral clustering

**Intuition:** picture the graph as a system of springs: edges are springs pulling nodes together. Make the system vibrate and the slowest mode of vibration splits the graph into two "halves": one side moves up, the other down. That mode comes from an eigenvector of the **Laplacian** matrix.

**Graph Laplacian:** $\mathbf{L} = D - A$ ($D$: the matrix with the degrees on its diagonal, $A$: the adjacency matrix). Its smallest eigenvalue is always 0. The eigenvector of the **second smallest** eigenvalue is the **Fiedler vector**; its signs split the graph in two.

**In the example:** the eigenvalues are 0; **0.44**; 3; 3; 3; 4.56. The Fiedler vector:

| Node | Ali | Banu | Can | Deniz | Ece | Fırat |
|---|---|---|---|---|---|---|
| Fiedler value | −0.47 | −0.47 | −0.26 | +0.26 | +0.47 | +0.47 |

The negatives form one community, the positives the other. Can and Deniz have the values closest to zero: they're on the border. A small second eigenvalue (0.44) shows the graph can be cut in two easily.

For $k$ communities: take the first $k$ eigenvectors, treat each node as a point in $k$ dimensions and run **k-means** on those points. Spectral clustering in the unsupervised learning part is exactly this, with the graph built from similarities between points.

**Pros:** solid maths, sees global structure. **Cons:** $k$ must be given in advance; the eigenvectors are expensive on big graphs.

<!-- sim -->

## Which method when?

| Method | Speed | Needs $k$? | When | Example |
|---|---|---|---|---|
| **Label propagation** | Very fast | No | Huge graphs, a quick first look | Rough grouping of a social network with billions of edges |
| **Girvan-Newman** | Very slow | No (dendrogram) | Small graphs, to see the hierarchy | The messaging network of a 200-person company |
| **Louvain / Leiden** | Fast | No | The default choice | A bank's transfer network with 10 million customers |
| **Spectral** | Medium | Yes | A few balanced groups, mathematical analysis | Image segmentation, when the number of clusters is known |
| **Infomap** | Fast | No | Directed, flow-oriented networks | Money flows, web traffic, citation networks |

## The limits of modularity

**Resolution limit:** modularity can't see communities below a certain size. In a large network, two small but very tight groups (say two separate 5-person fraud rings) can be merged into one community even if they're linked by a single edge. **Fix:** the resolution parameter $\gamma$:

$$Q_\gamma = \sum_c \left[ \frac{L_c}{m} - \gamma \left( \frac{d_c}{2m} \right)^2 \right]$$

$\gamma > 1$ gives more, smaller communities; $\gamma < 1$ fewer, larger ones. Try several values of $\gamma$ and check how stable the results are.

**Random graphs can score high Q too:** even a fully random graph can reach a modularity of 0.2-0.3. Compare your Q with what random graphs with the same degree distribution get.

**Overlapping communities:** in reality a person belongs to a family, a workplace and a sports club at once. Classic methods put each node in one community. For overlapping communities: **clique percolation**, splitting and merging ego networks one by one (ego-splitting), or **link communities**, which group edges instead of nodes.

## Evaluating the result

- **With no ground-truth labels** (most cases): modularity, **conductance** (the share of a community's edge ends that point outside it; should be small), the distribution of community sizes, and **meaning**: profile the communities with their features (same city? same employer?).
- **With ground-truth labels:** **NMI** (normalized mutual information) and **ARI** (adjusted Rand index), as in clustering evaluation. In the karate club, the communities found are compared with the club's real split.
- **Stability:** rerun with different seeds and slightly perturbed graphs (delete a few edges). Don't trust a community that changes every time.

## In Python

```python
import networkx as nx
import pandas as pd
from networkx.algorithms import community as nxc

G = nx.Graph([("Ali", "Banu"), ("Ali", "Can"), ("Banu", "Can"), ("Can", "Deniz"),
              ("Deniz", "Ece"), ("Deniz", "Fırat"), ("Ece", "Fırat")])

# Modularity: compare three splits
splits = {"natural": [{"Ali", "Banu", "Can"}, {"Deniz", "Ece", "Fırat"}],
          "bad": [{"Ali", "Banu"}, {"Can", "Deniz", "Ece", "Fırat"}],
          "one group": [set(G)]}
pd.Series({name: nxc.modularity(G, s) for name, s in splits.items()}).round(3)

# Edge betweenness (the first step of Girvan-Newman)
pd.Series(nx.edge_betweenness_centrality(G, normalized=False)).sort_values(ascending=False)

# Four methods on Zachary's karate club
K = nx.karate_club_graph()
truth = [{n for n in K if K.nodes[n]["club"] == c} for c in ("Mr. Hi", "Officer")]
found = {
    "label propagation": list(nxc.label_propagation_communities(K)),
    "Girvan-Newman (2 groups)": list(next(nxc.girvan_newman(K))),
    "Louvain": nxc.louvain_communities(K, seed=0),
    "greedy modularity": list(nxc.greedy_modularity_communities(K)),
}
pd.DataFrame({name: {"communities": len(c), "modularity": nxc.modularity(K, c)}
              for name, c in found.items()}).T.round(3)

# The resolution parameter: smaller communities
[len(nxc.louvain_communities(K, resolution=g, seed=0)) for g in (0.5, 1, 2)]

# Agreement with the real split (NMI)
from sklearn.metrics import normalized_mutual_info_score
def labels(c): return [next(i for i, s in enumerate(c) if n in s) for n in K]
normalized_mutual_info_score(labels(truth), labels(found["Louvain"]))
```

For large graphs: `igraph` (`community_leiden`, `community_infomap`), `leidenalg`, `cdlib` (dozens of algorithms and evaluation metrics in one package), GraphFrames `labelPropagation` on Spark, Neo4j GDS.

## Where it shows up in ML

- **Detecting fraud rings:** in graphs of transfers or shared devices and phone numbers, communities that are tighter than real customers would be and made of new accounts. Once one fraudster in a community is caught, the other members are reviewed.
- **Customer segmentation:** segments from relationships instead of features: family accounts, a company's employees, a neighbourhood that shops at the same local stores.
- **Feature engineering:** community ID, community size, the fraud rate within the community, and the share of a node's edges that leave its community are added to tabular models.
- **Recommender systems:** communities in the co-purchase graph reveal product categories and bundles.
- **Graph partitioning:** splitting a big graph across machines (distributed GNN training) while keeping the number of cross-machine edges low.
- **Scientific networks:** functional modules in protein interaction networks, research fields in citation networks.

## Problems and fixes

| Problem | How to spot it | Fix |
|---|---|---|
| One giant community | 80% of nodes in the same community | Raise the resolution, use Leiden, handle hub nodes separately |
| Thousands of single-node communities | Many nodes with degree 1 | Remove low-degree nodes first or work on a k-core |
| Different result every run | Communities drift when the seed changes | Run with many seeds and do **consensus clustering** |
| Directed / weighted network | The direction of money flow is lost | Weighted Louvain / Leiden, Infomap for directed graphs |
| The network changes over time | Last month's communities have dissolved | Run on time windows and match communities across windows |
| Meaningless communities | High Q but the communities share no traits | Compare with random graphs, profile communities with features |

## Common mistakes

- **Treating modularity as an accuracy metric:** a high Q doesn't always mean meaningful communities.
- Letting small but important groups disappear because you don't know about the resolution limit.
- Taking the result of a single run as final.
- Flattening a **directed** and **weighted** network such as money transfers into a plain undirected graph and losing information.
- Never profiling the communities: what a community "is" (family? company? fraud ring?) can't be understood without looking at features.

## Test yourself

<details><summary><b>1. In a transfer network, Louvain found a community of 8 accounts: all opened in the last 2 months, sending each other many small transfers, and their only link outside the community goes to the same account. What does that look like?</b></summary>

A typical **fraud ring** or mule network pattern: new accounts, dense internal transfers with no clear economic meaning (to "warm up" the accounts or blur the trail), and a single exit point that moves the money out (a high-betweenness bridge). Look at the community's features (opening channel, device, IP, address) and at what the outside link is. If fraud is confirmed for one member, the others should be reviewed too.
</details>

<details><summary><b>2. On the same graph, Louvain with resolution 1 gives 12 communities and with resolution 2 gives 45. Which is "right"?</b></summary>

Either can be: community structure is usually **hierarchical** (family → neighbourhood → city). The goal decides which scale is useful: looking for fraud rings, you want small, tight groups (high resolution); looking for marketing segments, larger groups. Profile the communities at both levels and check their stability. Because of the resolution limit, seeing small tight groups may require a high resolution.
</details>

<details><summary><b>3. Why does Girvan-Newman recompute betweenness after every deleted edge? Wouldn't computing it once and deleting from the highest down be enough?</b></summary>

When a bridge is deleted, shortest paths shift to other edges. If two groups are joined by two bridges, at first each carries half the paths; delete one and all paths move to the other, doubling its betweenness. Values computed once can't see that shift; the wrong edges get deleted and the communities are split wrongly. Recomputing is the step that makes Girvan-Newman correct, and also what makes it slow.
</details>

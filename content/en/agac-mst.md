## Why this topic?

A **tree** is the simplest connected graph: just enough edges to hold everything together, and not one more. Trees are everywhere in computing and ML: folder systems, org charts, family trees, the HTML of a web page, a **decision tree** model, the merge history of **hierarchical clustering**.

The **minimum spanning tree (MST)** answers a very practical question: **what's the cheapest way to connect everything?** Lay cable to every house, pipes to every building, roads between villages, with the smallest total cost. And with one small twist, the same algorithm becomes a clustering method.

> **In real life:** A telecom company must bring fibre to 40 villages. It doesn't need a direct cable between every pair of villages; it only needs every village to be **reachable** through the network. The cheapest such network is an MST of the "possible cable routes" graph.

## What is a tree?

A **tree** is a graph that is **connected** and has **no cycles**. For a graph with $n$ nodes, these statements all say the same thing (any one of them makes it a tree):

| Property | Why it matters | Example |
|---|---|---|
| Connected, no cycles | The definition | A family tree (without cousin marriages) |
| Connected with exactly $n - 1$ edges | Quick test: count the edges | 10 towns linked by 9 roads, all reachable: it must be a tree |
| No cycles with exactly $n - 1$ edges | The other quick test | |
| **Exactly one path** between any two nodes | No alternatives, no redundancy | In a folder system there's exactly one path to each file: `/home/ali/notes.txt` |
| Removing **any** edge disconnects it | Every edge is a **bridge**: a tree has no backup | A cut in a tree-shaped water network leaves some houses dry |
| Adding **any** edge creates exactly one cycle | Useful in MST proofs | Adding a ring road to a tree of streets creates one loop |

**Why $n - 1$ edges:** start with $n$ separate nodes (n pieces). Each edge that doesn't create a cycle joins two pieces into one, reducing the count by 1. To get down to 1 piece you need exactly $n - 1$ such edges.

More vocabulary, each with an example:

- **Leaf:** a node of degree 1. Every tree with at least 2 nodes has **at least two leaves** (walk as far as you can along a path: since there's no cycle, you must stop at a dead end, on both sides). *Example:* the files (not folders) in a file system.
- **Forest:** a graph without cycles, i.e. several trees side by side. With $n$ nodes and $c$ components it has $n - c$ edges. *Example:* several separate family trees.
- **Rooted tree:** pick one node as the **root**; then every node has a **parent** (except the root), **children**, and a **depth**. *Example:* an org chart, with the CEO as root. A decision tree model is a rooted tree: each internal node asks a question, each leaf gives a prediction.
- **Binary tree:** each node has at most two children. *Example:* a decision tree split "age < 30? yes / no".

## Spanning trees

A **spanning tree** of a connected graph is a subgraph that is a tree and contains **all** the nodes. It keeps the graph connected using the fewest possible edges ($n - 1$).

- Every connected graph has at least one spanning tree: keep removing edges that lie on a cycle until no cycle remains. The BFS and DFS trees from the walks topic are spanning trees.
- A graph usually has **many** spanning trees. A complete graph $K_n$ has $n^{n-2}$ of them (**Cayley's formula**): $K_4$ has $4^2 = 16$, and $K_{10}$ has 100 million. For any graph the number can be computed from the Laplacian matrix (**Kirchhoff's matrix-tree theorem**).

> **In real life:** Ethernet switches run a "spanning tree protocol". A network with redundant cables has cycles, and broadcast messages would circle forever. The switches agree on a spanning tree, use only its links, and keep the other cables as backups for when a link fails.

## The minimum spanning tree

In a **weighted** connected graph, the **minimum spanning tree** is the spanning tree with the smallest total edge weight.

Two simple facts make the greedy algorithms below correct (assume all weights are different):

- **Cut property:** split the nodes into any two groups. The cheapest edge crossing between the groups is in the MST. *Intuition:* the two groups must be connected somehow, and nothing is cheaper than that edge.
- **Cycle property:** on any cycle, the most expensive edge is **not** in the MST. *Intuition:* drop it, and the rest of the cycle still connects its ends more cheaply.

## Kruskal's algorithm

**Idea:** go through the edges from **cheapest to most expensive**. Take an edge unless it would close a cycle.

1. Sort all edges by weight.
2. Start with every node as its own piece (a forest of $n$ single nodes).
3. For each edge in order: if its two ends are in **different** pieces, take it (the pieces merge). If they're in the **same** piece, skip it: it would create a cycle.
4. Stop after $n - 1$ edges.

Checking "same piece?" quickly uses a **union-find** (disjoint set) structure. Total cost: $O(m \log m)$, dominated by sorting.

## Prim's algorithm

**Idea:** grow **one** tree from a starting node, like Dijkstra, always adding the **cheapest edge that connects the tree to a new node**.

1. Start with any node as the tree.
2. Among all edges with one end inside the tree and one end outside, take the cheapest.
3. Repeat until all nodes are inside.

With a heap it costs $O(m \log n)$. Prim is often preferred for dense graphs, Kruskal for sparse ones. Both give an MST, and with distinct weights it's the same one.

## Worked example: cable for 6 towns

Possible cable routes (km): A–B 4, A–C 2, B–C 5, B–D 10, C–E 3, E–D 4, C–D 8, E–F 7, D–F 11.

**Kruskal**, edges sorted: A–C 2, C–E 3, A–B 4, E–D 4, B–C 5, E–F 7, C–D 8, B–D 10, D–F 11.

| Edge | Weight | Decision | Pieces after |
|---|---|---|---|
| A–C | 2 | take | {A,C} {B} {D} {E} {F} |
| C–E | 3 | take | {A,C,E} {B} {D} {F} |
| A–B | 4 | take | {A,B,C,E} {D} {F} |
| E–D | 4 | take | {A,B,C,D,E} {F} |
| B–C | 5 | **skip**: B and C are already in the same piece (A–B–C would be a cycle) | same |
| E–F | 7 | take: 5th edge, done | {A,B,C,D,E,F} |

**MST = A–C, C–E, A–B, E–D, E–F, total 2 + 3 + 4 + 4 + 7 = 20 km.** The direct option without planning (e.g. using B–D 10 and D–F 11) would cost far more.

**Prim from A:** A–C (2) → C–E (3) → A–B (4), tied with E–D (4), so either order works → E–D (4) → E–F (7). Same tree, same 20 km.

<!-- fig:kruskal -->

## MST for clustering

Here is the twist. **Run Kruskal, but stop when there are $k$ pieces instead of 1.** Equivalently: build the full MST and **delete its $k - 1$ most expensive edges**. The remaining pieces are $k$ clusters.

Why it makes sense: the MST connects each point to its nearby points first. The long MST edges are the "bridges" between groups. Cutting the longest bridges separates the groups.

This is exactly **single-linkage hierarchical clustering**: merge the two closest clusters, where the distance between clusters is the distance of their closest pair of points. Kruskal's merge order is the single-linkage dendrogram.

In the worked example, cutting the most expensive MST edge (E–F, 7) gives 2 clusters: {A, B, C, D, E} and {F}.

<!-- sim:mstlab -->

Strengths and weaknesses, each with an example:

- **Finds clusters of any shape.** *Example:* two long curved bands of points (like two crescent moons) are separated correctly, where k-means would cut them in half with a straight line.
- **Chaining.** A thin line of points between two groups links them into one cluster. *Example:* two neighbourhoods of customers connected by a few people living along the road between them end up as one cluster.
- **Sensitive to outliers.** A single far-away point gets its own cluster, using up one of your $k$. *Example:* with $k = 3$, you might get two real clusters plus a cluster of one strange data point.

## Other uses of spanning trees

| Use | Idea | Example |
|---|---|---|
| **Maximum spanning tree** | Negate the weights (or sort in decreasing order) | Keep the strongest relationships in a network, as a readable "backbone" |
| **Chow-Liu tree** | Maximum spanning tree with weight = mutual information between features | The best tree-shaped Bayesian network approximating a joint distribution |
| **Financial correlation networks** | MST of stocks with distance $\sqrt{2(1 - \rho)}$ | Shows which stocks move together; sectors appear as branches |
| **Image segmentation** | MST of pixels with weight = colour difference, cut long edges | Separating objects from the background |
| **Approximate TSP** | Walk around an MST and skip repeated nodes | A tour at most twice as long as the optimum (with triangle inequality) |

> **In real life:** Analysts building a "market map" take the correlation matrix of 500 stocks, turn correlations into distances, and draw the MST. Out of 124,750 possible links, only 499 remain: banks cluster on one branch, energy companies on another, tech on a third.

## Graphs in Python

```python
import networkx as nx

G = nx.Graph()
G.add_weighted_edges_from([('A','B',4), ('A','C',2), ('B','C',5), ('B','D',10), ('C','E',3),
                           ('E','D',4), ('C','D',8), ('E','F',7), ('D','F',11)])

T = nx.minimum_spanning_tree(G, algorithm='kruskal')   # or 'prim'
print(sorted(T.edges(data='weight')))                  # 5 edges
print(T.size(weight='weight'))                         # 20.0
print(nx.is_tree(T), T.number_of_edges() == G.number_of_nodes() - 1)

# MST clustering: delete the k-1 heaviest edges
k = 2
heavy = sorted(T.edges(data='weight'), key=lambda e: -e[2])[:k - 1]
T.remove_edges_from([(u, v) for u, v, _ in heavy])
print(list(nx.connected_components(T)))                # [{'A','B','C','D','E'}, {'F'}]

# Same thing for points: single-linkage clustering
import numpy as np
from sklearn.cluster import AgglomerativeClustering
X = np.random.default_rng(0).normal(size=(30, 2))
labels = AgglomerativeClustering(n_clusters=3, linkage='single').fit_predict(X)

# Spanning tree count of K4 (Cayley: 4^2 = 16)
print(round(nx.number_of_spanning_trees(nx.complete_graph(4))))
```

## Problems and how to fix them

**1. The graph isn't connected.**
- *Detect:* `nx.is_connected(G)` is False; the "MST" has fewer than $n - 1$ edges.
- *Fix:* you get a **minimum spanning forest** (one tree per component). Decide whether that's fine, or whether missing connections need to be added (e.g. a long-distance link at a higher price).

**2. Weights that mean "similarity".**
- *Detect:* bigger weight means closer (correlation, mutual information), but you asked for a *minimum* spanning tree.
- *Fix:* use `nx.maximum_spanning_tree`, or turn similarity into distance first ($1 - \text{sim}$, $\sqrt{2(1 - \rho)}$).

**3. Chaining in MST clustering.**
- *Detect:* one giant cluster plus several tiny ones; a scatter plot shows "bridges" of points between groups.
- *Fix:* use average or Ward linkage, HDBSCAN, or remove low-density points before building the MST.

**4. Outliers eat clusters.**
- *Detect:* some clusters have 1 or 2 points.
- *Fix:* remove or flag outliers first, or ask for more clusters and merge the tiny ones into "noise".

**5. Building a complete graph on many points.**
- *Detect:* 100,000 points means about $5 \times 10^9$ pairs: memory runs out.
- *Fix:* build a kNN graph (e.g. 15 neighbours) and compute the MST on it; or use libraries with specialised MST algorithms (HDBSCAN does this).

## Common mistakes

- **Confusing MST with shortest paths.** The MST minimises the **total** cable; the path between two particular towns inside the MST can be much longer than their shortest path.
- **Forgetting that Kruskal skips edges** that would close a cycle.
- **Using MST clustering on data with noise** and expecting k-means-like groups.
- **Assuming the MST is unique** when weights are tied: the total weight is unique, the edges may not be.

## Test yourself

<details><summary><b>1. A connected graph with 12 nodes has 11 edges. Can it have a cycle?</b></summary>

No. A connected graph with $n - 1$ edges is a tree, and a tree has no cycles.
</details>

<details><summary><b>2. In the worked example, why isn't the shortest path from A to D the same as the A–D path inside the MST?</b></summary>

It actually is here: A–C–E–D (2 + 3 + 4 = 9) is the shortest path too. But in general it doesn't have to be. The MST minimises the total length of the network, not each individual trip. In a ring of 4 towns with all edges 1, the MST drops one edge, and the two towns at its ends become 3 apart instead of 1.
</details>

<details><summary><b>3. You must connect $n$ cities, but a sponsor pays for $k$ links of your choice. Which links do you let the sponsor pay for?</b></summary>

Build the MST and let the sponsor pay for its $k$ most expensive edges. You pay the MST total minus those $k$ edges. Equivalently, run Kruskal and stop with $k + 1$ pieces; the sponsor's $k$ links join the pieces.
</details>

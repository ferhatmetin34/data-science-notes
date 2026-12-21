## Why this topic?

Real networks are lumpy. People form friend circles, employees form teams, web pages form topics, accounts form groups that trade among themselves. A **community** is a group of nodes with **many links inside and few links to the outside**. **Community detection** finds those groups from the links alone, without being told who belongs where.

It's clustering for graphs. Where k-means groups points that are close in feature space, community detection groups nodes that are densely connected.

> **In real life:** A telecom company has no "friend group" column in its customer table, but its call records form a graph. Communities in that graph reveal families, workplaces and friend groups. That matters for churn: when one member of a tightly knit community leaves for a competitor, the others often follow, so the company can target retention offers at the rest of the group.

Each use with its own example:

| Use | Example |
|---|---|
| **Customer segmentation** | Groups of customers who buy the same things (communities in the co-purchase graph) |
| **Fraud rings** | A small community of accounts that transfer money mostly among themselves |
| **Recommendations** | "Popular in your community" lists |
| **Biology** | Groups of proteins that work together on one function |
| **Organisations** | The real teams behind an org chart, from who emails whom |
| **Text and knowledge graphs** | Topics as communities in a word co-occurrence graph |

## Modularity: how good is a split?

To judge a split you need a score. **Modularity** compares the number of edges **inside** communities with the number you'd **expect by chance** if edges were placed at random but every node kept its degree:

$$Q = \sum_{c} \left[ \frac{L_c}{m} - \left( \frac{d_c}{2m} \right)^2 \right]$$

- $m$: number of edges in the graph,
- $L_c$: number of edges inside community $c$,
- $d_c$: sum of the degrees of the nodes in $c$.

The first term is the **actual** share of edges inside $c$. The second is the share **expected by chance** for a group with that much total degree. $Q$ ranges from about −0.5 to 1. Above about 0.3 usually means real community structure.

**Worked example.** Two triangles {1, 2, 3} and {4, 5, 6} joined by one edge 3–4: $m = 7$, $2m = 14$.

- **Split into the two triangles.** Each has $L_c = 3$ internal edges and total degree $d_c = 2 + 2 + 3 = 7$. $Q = 2 \times \left(\tfrac{3}{7} - \left(\tfrac{7}{14}\right)^2\right) = 2 \times (0.429 - 0.25) = \mathbf{0.357}$.
- **Everyone in one group:** $L = 7$, $d = 14$: $Q = 1 - 1 = \mathbf{0}$. Always 0, by construction.
- **Pairs {1,2}, {3,4}, {5,6}:** three internal edges, degree sums 4, 6, 4: $Q = \tfrac{3}{7} - \tfrac{16 + 36 + 16}{196} = 0.429 - 0.347 = \mathbf{0.082}$.
- **Everyone alone:** no internal edges: $Q = -\tfrac{4 \cdot 4 + 2 \cdot 9}{196} = \mathbf{-0.173}$.

The natural split wins. Community detection algorithms search for the split with the highest $Q$ (or a similar score).

<!-- fig:modularity -->

**The resolution limit.** Modularity has a blind spot: in a very large network it can prefer to merge small, clearly separate communities, because the "expected by chance" term gets tiny. *Example:* in a network of millions of users, two separate 10-person groups connected by a single link might be reported as one community. Fixes: a **resolution parameter** $\gamma$ (higher $\gamma$ → smaller communities), or other quality scores.

## Girvan–Newman: cut the bridges

**Idea:** edges between communities are bridges, and bridges carry many shortest paths, so they have high **edge betweenness** (see the centrality topic).

1. Compute the edge betweenness of every edge.
2. Remove the edge with the highest value.
3. Recompute, and repeat. The graph falls apart into pieces: a hierarchy of communities.
4. Keep the split with the best modularity.

*Example:* in the two-triangle graph, edge 3–4 carries all 9 shortest paths between the triangles, so it goes first, leaving the two triangles.

It's intuitive but slow ($O(m^2 n)$), so it's used for small graphs and for teaching.

## Louvain: greedy modularity, fast

The **Louvain** method is the most widely used algorithm in practice. It repeats two phases:

1. **Local moving.** Start with every node in its own community. Visit the nodes one by one; move each into the neighbouring community that increases $Q$ the most (or leave it where it is if nothing helps). Repeat until no move improves $Q$.
2. **Aggregation.** Squeeze each community into a single **super node**. Edges between communities become weighted edges between super nodes; edges inside become self-loops.

Then run phase 1 again on the smaller graph, and so on, until nothing changes. Each level gives coarser communities: a natural hierarchy (people → friend groups → neighbourhoods).

It runs in roughly $O(m \log n)$ and handles graphs with hundreds of millions of edges. A known flaw: it can produce communities that are internally **disconnected**. The **Leiden** algorithm adds a refinement step that fixes this and is now often preferred.

## Label propagation: spreading labels

Even simpler, and very fast:

1. Give every node its own label.
2. Visit the nodes in random order. Each node adopts the label that's **most common among its neighbours** (ties broken at random).
3. Repeat until every node already has a most-common label.

Dense groups quickly agree on one label, and the label can't easily cross the few links between groups.

- **Pros:** almost linear time, no parameters, no need to know the number of communities.
- **Cons:** results change from run to run, and sometimes one label swallows everything. *Example:* in the simulation, run it several times with a high mixing value and compare the results.

<!-- sim:community -->

## Spectral clustering: communities from eigenvectors

The **graph Laplacian** is $L = D - A$, where $D$ is the diagonal matrix of degrees and $A$ the adjacency matrix. Its eigenvalues and eigenvectors hold the community structure:

- The number of eigenvalues equal to 0 is the **number of connected components**.
- If the graph is connected but has two loosely linked parts, the **second smallest** eigenvalue is small, and the signs of its eigenvector (the **Fiedler vector**) split the graph into the two parts.

**Worked example** (the two triangles again, nodes 1–6): the eigenvalues of $L$ are 0, **0.438**, 3, 3, 3, 4.562. The Fiedler vector is about $(-0.47, -0.47, -0.26, +0.26, +0.47, +0.47)$. Negative entries: {1, 2, 3}; positive: {4, 5, 6}. Exactly the two triangles. Nodes 3 and 4, which hold the bridge, have the values closest to 0: they're the least sure members.

For $k$ communities: take the $k$ smallest eigenvectors as new coordinates for each node and run k-means on them. The **eigengap** (a big jump between consecutive eigenvalues) hints at how many communities there are. The same method clusters ordinary data: build a similarity graph of the points first (e.g. k nearest neighbours), then apply spectral clustering. This is how it separates shapes like two interlocking rings that k-means can't.

## Which method when?

| Method | Speed | Strengths | Weaknesses | Example use |
|---|---|---|---|---|
| **Girvan–Newman** | slow | Intuitive, gives a hierarchy | Only small graphs | Teaching, a 200-person organisation |
| **Louvain / Leiden** | fast | Good modularity, hierarchy, huge graphs | Resolution limit; random variation | Customer graphs with millions of nodes |
| **Label propagation** | fastest | No parameters | Unstable results | Quick first look at a huge graph |
| **Spectral** | medium (eigenvectors) | Solid theory, works for point data too | Needs $k$; costly for big graphs | Image segmentation, clustering curved shapes |
| **Stochastic block model** | slow | A probabilistic model; finds non-assortative structure too | Complex to fit | Finding "roles" like hubs vs leaves |
| **Overlapping methods** (clique percolation, BigCLAM) | varies | A node can belong to several communities | More parameters | A person who belongs to both a family and a work group |

## How to evaluate communities

- **Without ground truth:** modularity, **conductance** (share of a community's edge ends that leave it; lower is better), community size distribution, and a manual look at a few communities.
- **With ground truth** (known groups): compare partitions with **NMI** (normalised mutual information) or **ARI** (adjusted Rand index), which the clustering-quality topic explains.
- **Stability:** run the algorithm several times with different seeds; communities that keep reappearing are trustworthy.

## Graphs in Python

```python
import networkx as nx
from networkx.algorithms import community as nxc

G = nx.Graph([(1,2), (1,3), (2,3), (4,5), (4,6), (5,6), (3,4)])
print(nxc.modularity(G, [{1,2,3}, {4,5,6}]))           # 0.357

# Louvain (and resolution: higher -> smaller communities)
parts = nxc.louvain_communities(G, resolution=1.0, seed=0)
print(parts, nxc.modularity(G, parts))

# Girvan-Newman: the first split
first = next(nxc.girvan_newman(G))
print(first)                                            # ({1,2,3}, {4,5,6})

# Label propagation
print(list(nxc.label_propagation_communities(G)))

# Spectral: the Fiedler vector
import numpy as np
L = nx.laplacian_matrix(G, nodelist=[1,2,3,4,5,6]).toarray()
vals, vecs = np.linalg.eigh(L)
print(np.round(vals, 3), np.sign(vecs[:, 1]))           # 0, 0.438, ...; signs split the triangles

# Spectral clustering on point data
from sklearn.cluster import SpectralClustering
from sklearn.datasets import make_moons
X, _ = make_moons(300, noise=0.06, random_state=0)
labels = SpectralClustering(2, affinity='nearest_neighbors', random_state=0).fit_predict(X)

# Compare with known groups
from sklearn.metrics import adjusted_rand_score, normalized_mutual_info_score
```

## Problems and how to fix them

**1. Results change every run.**
- *Detect:* Louvain or label propagation give different partitions with different seeds.
- *Fix:* fix the seed for reproducibility; run many times and keep communities that appear consistently (consensus clustering); prefer Leiden.

**2. Communities are too big or too small.**
- *Detect:* one community holds half the graph, or there are thousands of tiny ones.
- *Fix:* tune the resolution parameter; check the community size distribution; remove hub nodes (e.g. a bank's own account that everyone pays) before detection.

**3. Communities that are internally disconnected.**
- *Detect:* `nx.is_connected(G.subgraph(c))` is False for some community.
- *Fix:* use Leiden, or split such communities into their connected components.

**4. Finding "communities" in random noise.**
- *Detect:* modularity is positive but small; random graphs of the same size give similar values.
- *Fix:* compare with modularity on degree-preserving shuffled graphs; only trust structure clearly above that baseline.

**5. Ignoring weights and direction.**
- *Detect:* edges carry amounts or call counts, but detection used an unweighted graph.
- *Fix:* pass `weight=`; for directed graphs use methods that support direction, or symmetrise carefully.

## Common mistakes

- **Treating modularity as a probability or accuracy.** It's a relative score for comparing splits of the **same** graph.
- **Expecting one "true" answer.** Networks often have communities at several scales.
- **Forgetting that a node can belong to several groups** (family and work); most fast methods force one.
- **Running k-means on the adjacency matrix rows** instead of using a graph method.

## Test yourself

<details><summary><b>1. Why is the modularity of "everyone in one community" always 0?</b></summary>

Then $L_c = m$ and $d_c = 2m$, so $Q = m/m - (2m/2m)^2 = 1 - 1 = 0$. All edges are inside the community, but that's exactly what chance would give too: there's nothing to compare against.
</details>

<details><summary><b>2. In Louvain's first phase, a node has 3 links into community A and 1 link into community B. Is it always moved to A?</b></summary>

Not necessarily. The gain also subtracts the expected number of links, which grows with the community's total degree. If A is huge and B is small, joining B can raise modularity more. In practice, a node usually goes where it has the most links.
</details>

<details><summary><b>3. A graph's Laplacian has eigenvalues 0, 0, 0, 1.2, 3.5, … What does this tell you?</b></summary>

Three zero eigenvalues: the graph has 3 connected components. Those are the most obvious "communities"; within each component, further structure would show up in the next smallest eigenvalues.
</details>

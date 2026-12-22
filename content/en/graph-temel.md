## Why this topic?

Most data you've seen so far is a **table**: one row per customer, one column per feature. But a lot of what matters lives **between** the rows: who is friends with whom, which account sent money to which, which page links to which, which product is bought together with which. A table stores *things*. A **graph** stores *things and their relationships*.

Graph theory began with a puzzle. In the 18th-century city of Königsberg, seven bridges connected two islands and the two river banks. People asked: can you walk through the city crossing every bridge **exactly once**? Euler noticed that the shape of the streets and the length of the bridges didn't matter. Only **which land areas are connected by how many bridges** mattered. He drew each land area as a dot and each bridge as a line, and showed the walk is impossible (the next topic explains why). That abstraction, dots and lines and nothing else, is a graph.

> **In real life:** A metro map is a graph. It's geographically wrong on purpose: distances and curves are distorted, but which stations connect to which is exactly right. For finding your route, that's all you need. Graphs keep the **structure** and throw away everything else.

## Nodes and edges

A **graph** $G = (V, E)$ is:

- a set of **nodes** (also called vertices) $V$: the things, and
- a set of **edges** (also called links) $E$: the pairs of things that are connected.

Some basic words, each with an example from a small friendship graph:

| Term | Meaning | Example |
|---|---|---|
| **Order** $n = \|V\|$ | Number of nodes | 5 people |
| **Size** $m = \|E\|$ | Number of edges | 6 friendships |
| **Adjacent / neighbours** | Two nodes joined by an edge | Ali and Ece are friends |
| **Neighbourhood** $N(v)$ | All neighbours of $v$ | $N(\text{Ece})$ = {Ali, Can, Su, Ada} |
| **Incident** | An edge and the nodes at its ends | The edge Ali–Ece is incident to Ali and to Ece |
| **Isolated node** | A node with no edges | A new user with no friends yet |
| **Self-loop** | An edge from a node to itself | A bank account transferring money to itself |

## Kinds of graphs

Each kind with a real example:

| Kind | What's special | Real example |
|---|---|---|
| **Undirected** | Edges have no direction: $uv = vu$ | Facebook friendship, two cities joined by a road |
| **Directed** (digraph) | Edges are arrows $u \to v$; relations can be one-sided | Following on X or Instagram, web links, citations, money transfers |
| **Weighted** | Each edge has a number: distance, cost, strength | Road map with km, transfer amounts, similarity between products |
| **Bipartite** | Two groups of nodes; edges only **between** groups | Users and the products they bought; footballers and the clubs they played for |
| **Multigraph** | Several edges allowed between the same two nodes | Three separate transfers between the same two accounts; several flights between two cities |
| **Simple graph** | Undirected, no self-loops, no multiple edges | The default in most theorems |
| **Complete graph** $K_n$ | Every pair connected: $n(n-1)/2$ edges | A league where every team plays every other once: 18 teams → 153 matches |

<!-- fig:graphtypes -->

> **In real life:** The same data can be several graphs depending on your question. Bank transactions as a **directed weighted multigraph** (who sent how much to whom, each transfer separately) are useful for tracing money. Collapsed into an **undirected weighted** graph (total amount between each pair of accounts), they are useful for finding groups of accounts that move money together.

**Bipartite test.** A graph is bipartite exactly when you can colour its nodes with two colours so that no edge joins two nodes of the same colour. A triangle (three friends who all know each other) can't be two-coloured, so a graph with a triangle is not bipartite. More generally, a graph is bipartite if and only if it has **no odd cycle**.

## Degree

The **degree** $d(v)$ of a node is the number of edges touching it (a self-loop counts twice). In a friendship graph it's the number of friends. The **minimum degree** is $\delta(G)$ and the **maximum degree** is $\Delta(G)$. A graph where every node has the same degree $k$ is **k-regular**.

In a **directed** graph, each node has two degrees:

- **in-degree:** arrows coming in (followers, links pointing to your page, money received from how many accounts), and
- **out-degree:** arrows going out (accounts you follow, links on your page, accounts you sent money to).

> **In real life:** On a social media platform, a celebrity has a huge in-degree (millions of followers) and a small out-degree. A spam bot is the opposite: it follows thousands of accounts and almost nobody follows it back. A simple ratio of in- to out-degree is already a useful fraud feature.

### The handshake lemma

$$\sum_{v \in V} d(v) = 2\,|E|$$

- $V$: the set of nodes; $d(v)$: the degree of node $v$ (how many edges touch it); $|E|$: the number of edges.

**Why:** every edge has two ends, so it adds exactly 1 to the degree of two nodes. Count all the "edge ends" in the graph: you get $2m$.

**Consequence:** the number of nodes with **odd** degree is always **even**. The sum of all degrees is even. The even degrees add up to an even number, so the odd degrees must also add up to an even number, and that takes an even count of odd numbers.

**Worked example (a party).** At a party of 7 people, can everyone shake hands with exactly 3 others?

- Model: people are nodes, handshakes are edges. Each node would have degree 3.
- Sum of degrees: $7 \times 3 = 21$. But the sum must be $2|E|$, an even number.
- **Conclusion:** impossible. With 8 people it works (sum 24, so 12 handshakes): put them in a circle and have each person shake hands with both neighbours and the person directly opposite.

**In directed graphs:** $\sum_v d_{in}(v) = \sum_v d_{out}(v) = |E|$, because each arrow has one tail and one head.

### Degree distribution

The **degree distribution** $P(k)$ is the share of nodes with degree $k$: a histogram of the degrees. It's the first thing to look at in any network:

- In a **random** network, most nodes have a degree close to the average: a bell-like shape.
- In many **real** networks (the web, social networks, airline routes) it is extremely **skewed**: most nodes have a few links, and a few **hubs** have enormous numbers. Airports are an example: most have a handful of routes, a few hubs have hundreds. The network structure topic covers these **scale-free** networks.

The **average degree** is $\bar d = 2m/n$, and the **density** (the share of possible edges that exist) is $\dfrac{m}{n(n-1)/2}$. Real networks are very **sparse**: Facebook users have a few hundred friends out of billions of possible ones.

## Storing a graph

The same graph can be stored in different ways. Each has its own use:

| Representation | What it is | Memory | Good for | Example |
|---|---|---|---|---|
| **Edge list** | A list of pairs (u, v) (with weight) | $O(m)$ | Storing in a file or database table, loading data | A CSV of transactions: `sender, receiver, amount` |
| **Adjacency list** | For each node, the list of its neighbours | $O(n + m)$ | Walking through neighbours (BFS, DFS); large sparse graphs | "Friends of user 42" in a social app |
| **Adjacency matrix** $A$ | $n \times n$ table, $A_{ij} = 1$ if $i$–$j$ is an edge (or the weight) | $O(n^2)$ | Small or dense graphs; linear algebra (spectral methods, GNNs) | A 50-station metro network |
| **Incidence matrix** $B$ | $n \times m$ table, $B_{ik} = 1$ if node $i$ is an end of edge $k$ | $O(nm)$ | Theory, flows, and the graph Laplacian $L = BB^T$ (with signs) | Electrical circuits, network flow problems |

**Adjacency matrix facts**, each one useful later:

- Undirected graph → $A$ is **symmetric**. Directed → generally not: $A_{ij} = 1$ means $i \to j$.
- **Row sums** give the degree (out-degree in a directed graph). **Column sums** give the in-degree.
- For a weighted graph, $A_{ij}$ holds the weight.
- For a bipartite graph with groups $U$ and $W$, you can store only the $|U| \times |W|$ **biadjacency** matrix: for users and products, that's exactly the user–item matrix used in recommender systems.
- $(A^2)_{ij}$ counts the **walks of length 2** from $i$ to $j$: the number of **common neighbours**. More generally, $(A^k)_{ij}$ counts walks of length $k$. The diagonal of $A^2$ holds the degrees.

## Worked example: five friends

Ali, Ece, Can, Su and Ada. Friendships: Ali–Ece, Ali–Su, Ece–Can, Ece–Su, Ece–Ada, Su–Ada.

$$A = \begin{array}{c|ccccc} & \text{Ali} & \text{Ece} & \text{Can} & \text{Su} & \text{Ada} \\ \hline \text{Ali} & 0 & 1 & 0 & 1 & 0 \\ \text{Ece} & 1 & 0 & 1 & 1 & 1 \\ \text{Can} & 0 & 1 & 0 & 0 & 0 \\ \text{Su} & 1 & 1 & 0 & 0 & 1 \\ \text{Ada} & 0 & 1 & 0 & 1 & 0 \end{array}$$

- **Degrees** (row sums): Ali 2, Ece 4, Can 1, Su 3, Ada 2. Ece is the most connected.
- **Handshake check:** 2 + 4 + 1 + 3 + 2 = 12 = 2 × 6 edges ✓. Odd-degree nodes: Can and Su, which is 2, an even number ✓.
- **Average degree** 12 / 5 = 2.4. **Density** 6 / 10 = 0.6: 60% of all possible friendships exist (small groups are dense, big networks aren't).
- **Common friends** from $A^2$: $(A^2)_{\text{Ali,Ada}}$ = (row Ali) · (column Ada) = 0·0 + 1·1 + 0·0 + 1·1 + 0·0 = **2** (Ece and Su). Ali and Ada aren't friends yet but share 2 friends, so a "People you may know" feature would suggest them to each other first.

<!-- sim:graphbuild -->

## Subgraphs

Each kind with an example:

| Kind | Definition | Example |
|---|---|---|
| **Subgraph** | Some of the nodes and some of the edges between them | Your friends and some of their friendships |
| **Induced subgraph** | Pick a set of nodes $U$ and keep **all** edges among them | "The network among the 40 employees of one department" |
| **Spanning subgraph** | All nodes, some of the edges | The road network with only the motorways kept; a spanning tree (later topic) |
| **$G - v$** | Remove one node and all its edges | "What happens to the network if this airport closes?" |
| **Ego network** | One node, its neighbours, and the edges among them | A user's friend circle: are their friends friends with each other? |

> **In real life:** Fraud teams look for suspicious **subgraphs**: a small group of accounts that only transact with each other, in a ring, with no outside activity. The pattern is invisible in a table of single transactions and obvious as a subgraph.

## Graph isomorphism: same structure, different drawing

Two graphs are **isomorphic** if you can rename the nodes of one to get exactly the other: same connections, possibly drawn completely differently. A graph is its structure, not its picture.

To show two graphs are **not** isomorphic, find a **graph invariant** that differs. Invariants are properties that don't depend on names or drawing:

- the number of nodes and edges,
- the **degree sequence** (all degrees sorted),
- the number of triangles,
- being bipartite, being connected.

**Example:** a 6-node cycle (a ring of 6) and two separate triangles both have 6 nodes, 6 edges, and every node has degree 2. Same degree sequence. But the triangles contain 2 triangles and the ring contains none, and the ring is connected while the triangles aren't. So they are **not** isomorphic. Equal invariants can't prove two graphs **are** isomorphic. For that you must find the renaming.

> **In real life:** Chemists use graph isomorphism to tell whether two drawings show the same molecule (atoms as nodes, bonds as edges). Code-plagiarism tools compare the graphs of two programs' structure, so renaming variables doesn't hide copying.

## Graphs in Python

```python
import networkx as nx
import numpy as np

# Undirected friendship graph
G = nx.Graph()
G.add_edges_from([('Ali', 'Ece'), ('Ali', 'Su'), ('Ece', 'Can'),
                  ('Ece', 'Su'), ('Ece', 'Ada'), ('Su', 'Ada')])
print(G.number_of_nodes(), G.number_of_edges())     # 5 6
print(dict(G.degree()))                             # {'Ali': 2, 'Ece': 4, ...}
print(nx.density(G))                                # 0.6
print(list(nx.common_neighbors(G, 'Ali', 'Ada')))   # ['Ece', 'Su']

# Adjacency matrix and A^2
nodes = ['Ali', 'Ece', 'Can', 'Su', 'Ada']
A = nx.to_numpy_array(G, nodelist=nodes)
print(A @ A)                                        # common neighbours; diagonal = degrees

# Directed, weighted: money transfers
D = nx.DiGraph()
D.add_weighted_edges_from([('acc1', 'acc2', 500), ('acc2', 'acc3', 480), ('acc3', 'acc1', 470)])
print(D.in_degree('acc1'), D.out_degree('acc1'))    # 1 1
print(D['acc1']['acc2']['weight'])                  # 500

# From a table (edge list) to a graph
import pandas as pd
df = pd.DataFrame({'sender': ['a', 'a', 'b'], 'receiver': ['b', 'c', 'c'], 'amount': [10, 5, 7]})
T = nx.from_pandas_edgelist(df, 'sender', 'receiver', edge_attr='amount', create_using=nx.DiGraph)

# Bipartite check and large sparse graphs
print(nx.is_bipartite(G))                           # False: Ali-Ece-Su is a triangle
S = nx.to_scipy_sparse_array(G)                     # sparse matrix for big graphs
```

## Where it shows up in ML

| Place | Graph idea |
|---|---|
| **Fraud detection** | Transaction graphs; features such as degree, in/out ratio, number of shared devices |
| **Recommender systems** | The user–item bipartite graph; "people who bought this also bought" = 2-step walks |
| **Social networks** | Friend suggestions from common neighbours ($A^2$) |
| **Knowledge graphs** | Facts as directed labelled edges (Istanbul –located in→ Turkey), used by search engines and LLM retrieval |
| **Graph neural networks** | The adjacency matrix tells each node whose features to aggregate |
| **Clustering** | Similarity graphs: connect each point to its nearest neighbours, then cut the graph (spectral clustering) |

## Problems and how to fix them

**1. Treating a directed relation as undirected.**
- *Detect:* the relation can be one-sided (follows, payments, links), but the graph was built with `nx.Graph()`.
- *Fix:* use `nx.DiGraph()` and look at in- and out-degree separately.
- *Example:* a spam bot that follows 5,000 accounts would look like a "popular" user with 5,000 friends.

**2. Duplicate edges silently merged (or double counted).**
- *Detect:* the edge list has repeated pairs (several transactions between the same accounts), and `G.number_of_edges()` is smaller than the number of rows.
- *Fix:* decide what you want: a `MultiDiGraph` (keep every transaction), or aggregate to a weighted graph (sum of amounts, count of transfers).
- *Example:* 50 small transfers between two accounts look identical to 1 transfer in a plain `Graph`, but they're a strong fraud signal.

**3. A dense adjacency matrix for a big sparse graph.**
- *Detect:* memory errors. A million users is a $10^6 \times 10^6$ matrix: $10^{12}$ cells, about 1 TB even at one byte each.
- *Fix:* adjacency lists or sparse matrices (`scipy.sparse`): with an average of 200 friends that's about $2 \times 10^8$ entries, a few GB.

**4. Losing isolated nodes.**
- *Detect:* the graph was built from an edge list, so users without any connection don't exist in it. Averages are then biased upward.
- *Fix:* add all nodes first (`G.add_nodes_from(all_users)`), then the edges.

**5. Self-loops and wrong degree counts.**
- *Detect:* `nx.number_of_selfloops(G) > 0`; degree sums look off.
- *Fix:* decide whether self-loops mean something (an account paying itself might!). Otherwise remove them with `G.remove_edges_from(nx.selfloop_edges(G))`.

## Common mistakes

- **Building an undirected graph for one-sided relations.**
- **Forgetting that a self-loop adds 2 to the degree.**
- **Using a dense matrix** for networks with more than a few tens of thousands of nodes.
- **Concluding two graphs are isomorphic** because their degree sequences match.
- **Ignoring weights**: one &#36;10 transfer and one &#36;1,000,000 transfer are not the same edge.

## Test yourself

<details><summary><b>1. In a group of 9 people, could each person have exactly 5 friends within the group?</b></summary>

No. The degree sum would be 9 × 5 = 45, an odd number, but it must equal 2 × (number of friendships), which is even. Equivalently, there would be 9 nodes of odd degree, but the number of odd-degree nodes must be even.
</details>

<details><summary><b>2. You store "user u bought product p" for 2 million users and 100,000 products. What kind of graph is this, and how do you store it?</b></summary>

A bipartite graph (users on one side, products on the other). Store it as an edge list or a sparse biadjacency matrix (2,000,000 × 100,000, mostly zeros). That sparse matrix is the user–item matrix that matrix-factorization recommenders start from.
</details>

<details><summary><b>3. For an undirected graph, what does the entry $(A^2)_{ij}$ mean, and how could a social app use it?</b></summary>

It's the number of walks of length 2 from i to j, which is the number of common neighbours of i and j. A social app can rank people you aren't connected to yet by their number of mutual friends ("People you may know").
</details>

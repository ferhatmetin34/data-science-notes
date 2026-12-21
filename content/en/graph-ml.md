## Why does this topic matter?

On the previous pages we carried graph information into ML **by hand**: we computed features such as degree, PageRank, clustering and communities and gave them to a tabular model. That often works very well, but it has two limits:

1. **We** decide which features matter. Maybe the important one is something we'd never think of, like "the average spend of my neighbours' neighbours".
2. Node features (age, income, transaction amounts) and graph structure are used **separately**; the model has to build interactions such as "has risky neighbours **and** this income profile" by itself.

**Graph ML** **learns** the representation. There are two main families:

- **Node embeddings** (DeepWalk, node2vec): learn a vector for each node that summarizes its position in the graph, then use those vectors as features in any model.
- **Graph Neural Networks (GNNs):** neural networks that update each node's representation layer by layer with **messages** from its neighbours, trained directly for the task (is this fraud or not?).

> **In real life:** To get to know someone we look not only at their traits but at **their circle**: who their friends are, where they work, whom they spend time with. A GNN does exactly that: each node gathers its neighbours' information and combines it with its own. Google Maps' arrival-time estimates, Pinterest's recommendations, molecule property prediction in drug discovery and many banks' fraud models run on GNNs.

## What tasks are there on a graph?

| Level | Question | Example |
|---|---|---|
| **Node** | Which class is this node? | Is this account fraudulent? Will this user churn? What is this paper about? |
| **Edge** | Will these two nodes link / what kind of link is it? | Recommend this product to this customer; is this transfer suspicious? |
| **Graph** | Which class is the whole graph? | Is this molecule toxic? Is this chain of transactions money laundering? |

## Approach 1: node embeddings from random walks

**Intuition:** in NLP, **word2vec** gives similar vectors to words that appear close together in sentences ("coffee" and "tea" show up in similar contexts). **DeepWalk** brings the same idea to graphs: take **random walks** on the graph, treat each walk as a "sentence" and each node as a "word", and train word2vec (skip-gram) on those sentences.

**Example:** a few random walks in the group of friends (Ali, Banu, Can | Deniz, Ece, Fırat; Can–Deniz cousins):

- Ali → Can → Banu → Ali → Can
- Ece → Deniz → Fırat → Ece → Fırat
- Banu → Can → Deniz → Ece → Deniz

Ali, Banu and Can keep showing up together in the same walks; so do Deniz, Ece and Fırat. From this co-occurrence, word2vec learns **close vectors** for nodes in the same community. Can and Deniz appear in both groups' walks; their vectors land somewhere between the two groups.

**node2vec** tunes how the walk moves with two parameters:
- $p$ (return): the tendency to step back to the node you just came from.
- $q$ (in-out): a small $q$ encourages moving away (like **DFS**): it explores the community, so nodes in the same community become similar (homophily).
- A large $q$ encourages staying close (like **BFS**): it captures a node's **local role**, so two hubs or two bridges in different places become similar (structural equivalence).

**Pros:** simple, needs no labels (unsupervised), the result works as features in any model. **Cons:** ignores node features; adding a new node means retraining everything (**transductive**).

## Approach 2: message passing and GNNs

**Intuition:** each node starts with a vector (its own features). At each **layer** each node:

1. Collects **messages** from its neighbours (their current vectors),
2. **Combines** the messages (sum, mean, max),
3. **Updates** itself by merging them with its own vector (with learned weights and a non-linearity).

After $k$ layers a node's vector carries information from its whole neighbourhood **up to $k$ hops away**.

### One layer, step by step

Give each person in the group of friends a single feature: monthly spend (thousand TL). Ali 1, Banu 3, Can 2, Deniz 8, Ece 6, Fırat 10. The simplest "layer": each node takes **the average of itself and its neighbours** (no weights, no non-linearity).

**Layer 1:**

| Node | Itself + neighbours | Average |
|---|---|---|
| Ali | 1, 3 (Banu), 2 (Can) | (1+3+2)/3 = **2** |
| Banu | 3, 1, 2 | **2** |
| Can | 2, 1, 3, 8 (Deniz) | (2+1+3+8)/4 = **3.5** |
| Deniz | 8, 2 (Can), 6, 10 | (8+2+6+10)/4 = **6.5** |
| Ece | 6, 8, 10 | **8** |
| Fırat | 10, 8, 6 | **8** |

**Layer 2** (on the outputs of layer 1):

| Node | Computation | Value |
|---|---|---|
| Ali, Banu | (2 + 2 + 3.5) / 3 | **2.5** |
| Can | (3.5 + 2 + 2 + 6.5) / 4 | **3.5** |
| Deniz | (6.5 + 3.5 + 8 + 8) / 4 | **6.5** |
| Ece, Fırat | (8 + 6.5 + 8) / 3 | **7.5** |

Two things happened:
- **Noise went down:** values within each group moved closer (the left group was 1-3, now 2.5-3.5; the right group was 6-10, now 6.5-7.5). If a node has an odd value on its own, its neighbours correct it.
- **The groups survived:** the gap between the two groups is still clear, because only one edge joins them.

Add many more layers and every node averages over almost the whole graph, so everyone converges to the same value: this is **oversmoothing**. You'll see it in the simulation.

### GCN: the same idea with learned weights

The **Graph Convolutional Network** (Kipf and Welling, 2017) writes this averaging as a matrix product:

$$H^{(l+1)} = \sigma\!\left( \tilde D^{-1/2} \tilde A \, \tilde D^{-1/2} \, H^{(l)} \, W^{(l)} \right)$$

- $\tilde A = A + I$: the adjacency matrix with self-loops (so a node keeps its own value).
- $\tilde D^{-1/2} \tilde A \tilde D^{-1/2}$: the matrix that normalizes incoming values by degree (a symmetric version of our average).
- $H^{(l)}$: the node vectors at layer $l$ (one row per node).
- $W^{(l)}$: a **learned** weight matrix; it decides how much, and in which direction, each feature matters.
- $\sigma$: a non-linearity such as ReLU.

Our hand-made average is a GCN layer with $W = 1$ and $\sigma$ = the identity.

### Other GNN architectures

| Model | Combination | Difference | When |
|---|---|---|---|
| **GCN** | Normalized sum | The simplest, a strong start | Medium-sized graphs with homophily |
| **GraphSAGE** | Keeps its own vector and the neighbours' mean **separate**, then combines them; **samples** neighbours | Works on new nodes (**inductive**), scales to big graphs | Systems where new customers / accounts keep arriving |
| **GAT** (graph attention) | **Learned** weights for neighbours (attention) | Some neighbours can matter more than others | Neighbour importance varies (2 of an account's 100 counterparties are critical) |
| **GIN** | Sum + MLP | Theoretically the most discriminative (as powerful as the WL test) | Graph classification, molecules |
| **R-GCN, HGT** | Separate weights per edge type | **Heterogeneous** graphs | Different node types such as customers, accounts, devices, merchants |

**For graph-level tasks** a **readout** (pooling) follows the last layer: the sum, mean or max of all node vectors gives a graph vector. Example: in a molecule graph, atoms are nodes and bonds are edges; after the readout, "is it toxic?" is predicted from that vector.

<!-- sim -->

## How is it trained?

**Semi-supervised node classification:** usually only a small fraction of a graph's nodes are labelled (say, 2,000 of 1 million accounts confirmed as fraudulent or normal). The GNN runs over the whole graph but the loss is computed only on labelled nodes. Unlabelled nodes still help by carrying messages: label information spreads across the graph.

**Large graphs: neighbour sampling.** In a 2-layer GNN, a node's prediction depends on all its neighbours up to 2 hops. If each account has 50 counterparties on average, that's $50 \times 50 = 2{,}500$ nodes, and if a supermarket has 100,000 counterparties, millions. GraphSAGE **samples** a fixed number of neighbours at each layer (say 10 and 5): a prediction looks at no more than $10 \times 5 = 50$ nodes. That makes mini-batch training possible.

**For link prediction:** a score is computed from the GNN vectors of two nodes (a dot product or a small MLP); existing edges are positives and random pairs negatives. Recommenders (PinSage) use it this way.

## Known problems of GNNs

| Problem | What it means | Example | Fix |
|---|---|---|---|
| **Oversmoothing** | After many layers all node vectors look alike | In a 10-layer GCN fraudulent and normal accounts can't be told apart | 2-3 layers, residual / skip connections, JK-Net |
| **Heterophily** | Neighbours are from a different class; averaging destroys information | Fraudsters **camouflage** by transacting with normal customers | Keep the own vector separate (as GraphSAGE does), heterophily-aware models (H2GCN, GPR-GNN) |
| **Over-squashing** | Information from distant nodes gets squeezed through a narrow bridge | A single edge joining two big groups | Graph rewiring, global attention (graph transformers) |
| **Scale** | The neighbourhood grows exponentially with the number of layers | Millions of nodes because of hubs | Neighbour sampling, cluster-GCN, precomputed features |
| **Time** | The graph keeps changing | New transfers arrive every second | Temporal GNNs (TGN), time-windowed snapshots |
| **Explainability** | "Why is this risky?" is hard to answer | Regulation requires decisions to be explained | GNNExplainer, showing the important subgraph and features |

## Practical advice: when do you need a GNN?

1. **Baseline first:** node features + hand-made graph features (degree, PageRank, fraud share among neighbours, community statistics) + gradient boosting. This combination is often very strong on tabular fraud problems and easy to explain.
2. **Then embeddings:** feed vectors from node2vec or a GNN into the same model as **extra features**. If they help, the graph holds information the hand-made features missed.
3. **End-to-end GNN:** when there are rich node features, a large, well-built graph and enough labels. Think about scale, latency and explainability requirements up front.

## In Python

```python
import numpy as np
import pandas as pd
import networkx as nx

# 1) Message passing by hand: the group of friends, 2 averaging layers
G = nx.Graph([("Ali", "Banu"), ("Ali", "Can"), ("Banu", "Can"), ("Can", "Deniz"),
              ("Deniz", "Ece"), ("Deniz", "Fırat"), ("Ece", "Fırat")])
nodes = list(G)
A = nx.to_numpy_array(G, nodelist=nodes) + np.eye(len(nodes))   # self-loops
P = A / A.sum(axis=1, keepdims=True)                              # row-normalized: the average
x = np.array([1, 3, 2, 8, 6, 10], dtype=float)                   # spend, thousand TL
pd.DataFrame({"layer 0": x, "layer 1": P @ x, "layer 2": P @ P @ x}, index=nodes)

# 2) GCN normalization (Kipf & Welling)
d = A.sum(axis=1)
A_hat = A / np.sqrt(np.outer(d, d))                               # D^-1/2 (A+I) D^-1/2

# 3) A 2-layer GCN in PyTorch Geometric (Cora: a citation network, 7 topics)
import torch, torch.nn.functional as F
from torch_geometric.datasets import Planetoid
from torch_geometric.nn import GCNConv

data = Planetoid(root="data", name="Cora")[0]

class GCN(torch.nn.Module):
    def __init__(self, d_in, d_hid, n_cls):
        super().__init__()
        self.c1, self.c2 = GCNConv(d_in, d_hid), GCNConv(d_hid, n_cls)
    def forward(self, x, edge_index):
        x = F.dropout(F.relu(self.c1(x, edge_index)), p=0.5, training=self.training)
        return self.c2(x, edge_index)

model = GCN(data.num_features, 16, 7)
opt = torch.optim.Adam(model.parameters(), lr=0.01, weight_decay=5e-4)
for epoch in range(200):
    model.train(); opt.zero_grad()
    out = model(data.x, data.edge_index)
    F.cross_entropy(out[data.train_mask], data.y[data.train_mask]).backward()   # only 140 labelled nodes
    opt.step()
model.eval()
pred = model(data.x, data.edge_index).argmax(1)
(pred[data.test_mask] == data.y[data.test_mask]).float().mean()   # ~0.81

# 4) node2vec embeddings (PyG)
from torch_geometric.nn import Node2Vec
n2v = Node2Vec(data.edge_index, embedding_dim=64, walk_length=20, context_size=10,
               walks_per_node=10, p=1.0, q=0.5)                   # q < 1: DFS-like, community
```

Other tools: **DGL**, PyG's `NeighborLoader` for scale, PyG `HeteroData` for heterogeneous graphs, and Neo4j GDS's node embedding algorithms (FastRP, node2vec, GraphSAGE).

## Where it shows up in ML

- **Fraud and AML:** node classification (fraudulent accounts) and edge classification (suspicious transactions) on heterogeneous graphs of accounts, cards, devices and merchants.
- **Recommender systems:** link prediction on the user–item bipartite graph (PinSage, LightGCN).
- **Traffic and logistics:** arrival-time prediction on road networks (Google Maps), forecasting passenger flow on a metro.
- **Chemistry and biology:** predicting molecule properties, protein structure, drug interactions (graph classification).
- **Knowledge graphs:** filling in missing relations between entities (knowledge graph completion), GraphRAG for LLMs.
- **Social networks:** bot detection, interest prediction, friend suggestions.

## Common mistakes

- **A GNN with no baseline:** building a complex GNN without comparing against graph features + gradient boosting.
- **Too many layers:** assuming deeper is better; because of oversmoothing it's usually the reverse.
- **Not checking heterophily:** look at what share of labelled nodes' neighbours share their class (the edge homophily ratio). If it's low, a classic GCN can hurt.
- **Leakage:** using test nodes' labels as features or messages; breaking time order (training with future edges).
- **Mixing up transductive and inductive:** node2vec and a classic GCN don't work directly on new nodes unseen in training; live systems get new customers all the time.

## Test yourself

<details><summary><b>1. An 8-layer GCN does worse than a 2-layer one. Why might that be?</b></summary>

Most likely **oversmoothing**: since each layer averages with neighbours, after 8 layers each node carries the average of almost the whole graph within 8 hops, and nodes of different classes end up with similar vectors. In small-world networks, 8 hops cover most of the graph. Deep networks are also harder to train, and over-squashing may contribute. Fix: 2-3 layers, residual connections, or architectures that combine the outputs of every layer (jumping knowledge).
</details>

<details><summary><b>2. In fraud data, only 15% of the neighbours of labelled fraudsters are fraudsters. The GCN works worse than expected. What do you do?</b></summary>

The graph is **heterophilic**: fraudsters mostly link to normal customers (victims, or transactions made for camouflage). GCN's "average with your neighbours" assumption dilutes the node's own signal here. Options: models that keep the node's own vector separate from its neighbours' (GraphSAGE's concat version), heterophily-aware models, splitting edges by type (transfers vs shared devices as separate edge types; device sharing is usually more homophilic), or giving neighbourhood statistics (fraud share among neighbours, neighbours' average account age) as hand-made features to gradient boosting and comparing.
</details>

<details><summary><b>3. You trained two node2vec embeddings, with q = 0.5 and q = 2. Which suits "accounts in the same community should be similar" and which suits "collector accounts in different places should be similar"?</b></summary>

$q < 1$ (0.5) pushes the walk outward (DFS-like), so nodes that roam the same region appear together: **community / homophily** similarity. $q > 1$ (2) keeps the walk near the node (BFS-like), so the **shape** of each node's local neighbourhood stands out: two fan-in accounts in different communities get similar vectors (**structural role**). To find collector accounts by their role, q = 2 fits better.
</details>

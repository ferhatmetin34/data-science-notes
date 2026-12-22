## Why does this topic matter?

Centrality looks at single nodes: "how important is this node?". This topic looks at **the shape of the whole network**:

- How **densely knit** is it? (density)
- Are your friends' friends also friends with each other? (clustering)
- How many steps separate any two people? (path length, diameter)
- Do all nodes have a similar number of links, or are there a few giant **hubs**? (degree distribution)

The answers decide **how the network behaves**: how fast a rumour spreads, what happens when an airport closes, how fraudsters cluster. On this page each term is shown first on a small, concrete graph with numbers, and then we move on to three famous network models (random, small world, scale-free).

> **In real life:** The idea that "everyone on Earth is at most six handshakes from everyone else" (six degrees of separation) is a small-world claim. Facebook's 2016 measurement put the average distance between two users at about **3.5**. And in that network, most of your friends also know each other. Short paths together with tight clusters is the main subject of this page.

## Three example networks

We'll use three small networks throughout the page.

**1. A group of friends** (a social network). Ali, Banu and Can are friends from university; Deniz, Ece and Fırat are colleagues. Can and Deniz are cousins.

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

**2. A metro line** (a transport network): 6 stations on a single line, S1–S2–S3–S4–S5–S6.

**3. An airline network** (hub-and-spoke): flights from Istanbul to Ankara, İzmir, Antalya, Trabzon, Van and Diyarbakır, with no direct flights between those cities.

## Density: how full is the network?

**Intuition:** what share of all possible links actually exist? If everyone in a group of 6 knew everyone, there would be $6 \cdot 5 / 2 = 15$ friendships.

$$\text{density} = \frac{m}{n(n-1)/2}$$

($m$: number of edges, $n$: number of nodes. In a directed graph the denominator is $n(n-1)$.)

| Network | n | m | Possible edges | Density |
|---|---|---|---|---|
| Group of friends | 6 | 7 | 15 | 7/15 = **0.47** |
| Metro line | 6 | 5 | 15 | 5/15 = **0.33** |
| Airline (1 hub + 6 cities) | 7 | 6 | 21 | 6/21 = **0.29** |

Real large networks are **very sparse**. If each of a bank's 10 million customers sent money to 20 people on average, the transfer network's density would be $20 / 10^7 = 0.000002$. That's why large graphs are stored as **adjacency lists** or sparse matrices, not dense matrices.

## Clustering coefficient: do my friends know each other?

**Intuition:** think of one person's friends. Are those friends also friends with each other? If they all know each other, there is a tight **circle**; if none do, the person links groups that don't otherwise touch.

The **local clustering coefficient** is the share of possible edges among a node's neighbours that actually exist:

$$C_v = \frac{\text{edges among the neighbours}}{k_v (k_v - 1) / 2}$$

($k_v$: the degree of v.) Each edge among the neighbours closes a **triangle** with v.

**Step by step, in the group of friends:**

- **Ali:** neighbours Banu and Can. At most 1 edge could exist between them; Banu–Can does. $C = 1/1 =$ **1**.
- **Can:** neighbours Ali, Banu, Deniz. At most $3 \cdot 2 / 2 = 3$ edges among them: Ali–Banu (yes), Ali–Deniz (no), Banu–Deniz (no). $C = 1/3 =$ **0.33**.
- **Deniz:** neighbours Can, Ece, Fırat. Ece–Fırat exists, the other two don't. $C =$ **0.33**.
- Banu, Ece and Fırat are like Ali: **1**.

| Person | Degree | Possible neighbour pairs | Existing | $C_v$ |
|---|---|---|---|---|
| Ali, Banu, Ece, Fırat | 2 | 1 | 1 | 1 |
| Can, Deniz | 3 | 3 | 1 | 0.33 |

**Average clustering:** $(4 \times 1 + 2 \times 0.33) / 6 =$ **0.78**.

Can and Deniz have low clustering because both **connect two groups**. Compare with betweenness from the centrality page: bridge nodes usually have low clustering and high betweenness.

**Global clustering (transitivity):** one number for the whole network, the probability that "the ends of two edges leaving a node are also linked":

$$T = \frac{3 \times \text{number of triangles}}{\text{number of connected triples}}$$

The group of friends has 2 triangles (Ali-Banu-Can and Deniz-Ece-Fırat). Connected triples (two edges with a node in the middle) number $k(k-1)/2$ per node: $1 + 1 + 3 + 3 + 1 + 1 = 10$. $T = 3 \times 2 / 10 =$ **0.6**. That differs from the average local clustering (0.78): average clustering weights every node equally, transitivity weights high-degree nodes more.

The metro line and the airline network have no triangles: clustering is **0**. No station's two neighbours are linked; no two cities connected to Istanbul have a direct flight.

## Path length and diameter: how far apart is everyone?

**Intuition:** pick two people at random; how many steps separate them? The average over all pairs is the **average path length**; the distance of the farthest pair is the **diameter**.

$$\bar\ell = \frac{1}{\binom{n}{2}} \sum_{u < v} d(u, v), \qquad \text{diameter} = \max_{u, v} d(u, v)$$

- $d(u, v)$: the shortest path length (number of steps) between $u$ and $v$; $\binom{n}{2}$: the number of pairs among $n$ nodes.
- $\bar\ell$: the average distance over all pairs; diameter: the distance of the farthest pair.

**Group of friends:** distances from Ali are Banu 1, Can 1, Deniz 2, Ece 3, Fırat 3. Summing the distances of all 15 pairs gives 27: $\bar\ell = 27/15 =$ **1.8**. The farthest pairs, like Ali–Ece, sit at the two ends of the cousin bridge: diameter **3**.

**Metro line:** 5 stops from S1 to S6. The 15 pair distances sum to 35: $\bar\ell =$ **2.33**, diameter **5**.

**Adding a loop to the metro:** link S6 back to S1 and the line becomes a circle: $\bar\ell$ drops to **1.8** and the diameter to **3**. A single edge cut the average trip by 23%.

**Airline:** each city is 1 flight from Istanbul and 2 from every other city. $\bar\ell =$ **1.71**, diameter **2**. Hub-and-spoke networks give very short paths, but depend heavily on the hub (see below).

## Shortcuts and the small world

Let's watch path length collapse on a longer line: a metro line with 10 stations.

| Network | Average path length |
|---|---|
| Straight line, S1–S10 | 3.67 |
| + an express link between S1 and S6 | 2.96 |
| + a second express link between S6 and S10 | 2.40 |

Two **shortcuts** cut the average trip by a third. That is exactly what Watts and Strogatz noticed in 1998: adding **a few** random long links to a regular, tightly clustered network slashes the path length while hardly changing the clustering. A network with both properties is a **small-world network**:

- **High** clustering (like a regular network): most of your friends know each other.
- **Short** paths (like a random network): $\bar\ell$ grows like $\log n$. A few steps, even in a network of 8 billion people.

Examples: social networks, the wiring of neurons in the brain, power grids, the network of film actors who appeared together.

<!-- fig:smallworld -->

## Degree distribution: is everyone equal?

**Intuition:** count each node's degree and draw a histogram. There are two very different shapes:

| Shape | What it looks like | Example | Meaning |
|---|---|---|---|
| **Bunched around the mean** (Poisson-like) | Everyone's degree is near the average; nobody is very popular | Road networks: a junction usually joins 3-5 roads | There is a "typical" node |
| **Long-tailed** (power law) | Most nodes have 1-2 links, a few have hundreds | Airline networks, web pages, Instagram followers, money transfers | There are hubs; no "typical" node |

In our airline network the degrees are: Istanbul 6, the other 6 cities 1. The mean is $12 / 7 = 1.7$, but that mean describes **nobody**. For long-tailed distributions, report the median and the largest values instead of the mean.

**Power law:** $P(k) \propto k^{-\gamma}$, usually with $2 < \gamma < 3$. On a log-log plot it is roughly a straight line. Such networks are called **scale-free**: at whatever scale you look, the pattern "many lightly linked nodes, few heavily linked ones" is the same.

## Three models

To understand real networks, we look at simple rules that generate them.

**1. Random graph (Erdős-Rényi, $G(n, p)$):** every pair of nodes is linked independently with probability $p$.
- Example: at a party of 100 people, each pair has a 5% chance of knowing each other. Average degree $99 \times 0.05 \approx 5$.
- The degree distribution is binomial (Poisson for large $n$): no hubs.
- Clustering $\approx p$: very low. Nothing like real social networks.
- Paths are short: $\approx \ln n / \ln \bar k$.
- **Giant component:** while the average degree is below 1, the graph consists of small pieces; the moment it passes 1, a giant component holding most of the nodes suddenly appears (a **phase transition**). This is the maths behind epidemics exploding past a threshold.

**2. Small world (Watts-Strogatz):** place the nodes on a circle and link each to its $k$ nearest neighbours (high clustering, long paths). Then move each edge to a random node with probability $\beta$. A small $\beta$ (0.01-0.1) is enough to shorten paths while clustering stays high.

**3. Scale-free (Barabási-Albert):** the network forms by **growing**. Each new node arrives with $m$ edges and links to existing nodes with probability **proportional to their degree** (**preferential attachment**: "the rich get richer").
- Example: a new website links to Wikipedia, which already gets lots of links, not to an obscure blog. A new airline first opens routes to the big hubs.
- Result: a power law with $\gamma = 3$ and a few giant hubs. The oldest nodes usually become the hubs.

| Property | Random (ER) | Small world (WS) | Scale-free (BA) | Real social networks |
|---|---|---|---|---|
| Clustering | Low | **High** | Low-medium | High |
| Path length | Short | **Short** | Very short | Short |
| Degree distribution | Poisson | Narrow | **Power law** | Long-tailed |
| Hubs | None | None | **Yes** | Yes |

No model captures every real network on its own; each exists to **explain** one property.

<!-- sim -->

## Hubs and robustness

**Intuition:** if a random city's airport in our airline network closes (say Van), the rest keeps working. But if Istanbul closes, **no city** can reach any other: the network falls into 6 pieces.

Scale-free networks show this split on a large scale:
- **Robust to random failures:** a randomly chosen node is most likely an ordinary, lightly linked one.
- **Fragile under targeted attack:** removing the few biggest hubs shatters the network.

Examples: the internet's dependence on a few large data centres, "super-spreaders" in an epidemic, the effect of shutting down a few central accounts in a fraud network. In epidemic models the spreading threshold on scale-free networks is almost zero: hubs carry the disease everywhere. That's why targeting **hubs** in vaccination (or "vaccinating a random person's friend", since your friends are on average more popular than you: the **friendship paradox**) works much better than vaccinating at random.

## Assortativity: do like nodes link to like?

**Intuition:** do highly linked nodes connect to other highly linked nodes, or to lightly linked ones?

**Degree assortativity** is the correlation between the degrees at the two ends of an edge (between −1 and +1).

- **Airline network:** every edge joins Istanbul (degree 6) to a city of degree 1. Big always meets small: assortativity **−1** (fully **disassortative**).
- **Social networks** are usually positive (**assortative**): popular people befriend popular people. Technological and biological networks are usually negative: hubs serve many small nodes.

The same idea applies to traits other than degree (**homophily**): people of the same age group, in the same city, using the same bank link to each other more. Recommender systems and graph-based fraud models exploit this similarity.

## Cliques, k-cores and independent sets

**Clique:** a group of nodes where everyone is linked to everyone (a complete subgraph).
- Example: in the group of friends, Ali-Banu-Can is a 3-clique, and so is Deniz-Ece-Fırat.
- Example: 4 accounts that keep sending money to each other (all $4 \cdot 3 / 2 = 6$ edges exist). Rare among real customers; a typical trace of a **fraud ring**.
- Finding the largest clique is NP-hard; on large graphs the **k-core** is used instead: the largest subgraph in which every node has at least $k$ neighbours. It's easy to compute: repeatedly delete nodes with degree below $k$. It finds the network's **dense core**.

**Independent set:** a group of nodes with no edges among them.
- Example: an exam timetable. Each course is a node, with an edge between two courses taken by the same student. Exams that can run at the same time form an independent set. Finding the fewest time slots is the **graph colouring** problem.
- In the group of friends, {Ali, Deniz} is an independent set: they don't know each other. So are {Ali, Ece} and {Banu, Deniz}.

## In Python

```python
import networkx as nx
import pandas as pd

friends = nx.Graph([("Ali", "Banu"), ("Ali", "Can"), ("Banu", "Can"), ("Can", "Deniz"),
                    ("Deniz", "Ece"), ("Deniz", "Fırat"), ("Ece", "Fırat")])
metro = nx.path_graph(6)
airline = nx.star_graph(6)                          # node 0 = Istanbul

def summary(G):
    return {"nodes": G.number_of_nodes(), "edges": G.number_of_edges(),
            "density": nx.density(G),
            "avg clustering": nx.average_clustering(G),
            "transitivity": nx.transitivity(G),
            "avg path": nx.average_shortest_path_length(G),
            "diameter": nx.diameter(G),
            "assortativity": nx.degree_assortativity_coefficient(G) if G.number_of_edges() > 1 else None}

pd.DataFrame({"friends": summary(friends), "metro": summary(metro), "airline": summary(airline)}).round(3)

# Local clustering, person by person
pd.Series(nx.clustering(friends)).round(2)

# Three models, 1000 nodes
models = {"random (ER)": nx.erdos_renyi_graph(1000, 0.006, seed=0),
          "small world (WS)": nx.watts_strogatz_graph(1000, 6, 0.05, seed=0),
          "scale-free (BA)": nx.barabasi_albert_graph(1000, 3, seed=0)}
pd.DataFrame({name: {"avg clustering": nx.average_clustering(G),
                     "avg path": nx.average_shortest_path_length(G.subgraph(max(nx.connected_components(G), key=len))),
                     "max degree": max(d for _, d in G.degree())}
              for name, G in models.items()}).round(3)

# Cliques and k-cores
list(nx.find_cliques(friends))                       # maximal cliques
nx.k_core(models["scale-free (BA)"], k=5).number_of_nodes()
```

## Where it shows up in ML

- **Graph features:** each customer's local clustering coefficient, k-core number and the average degree of their neighbours are added to fraud and churn models. Low clustering + high degree is an account dealing with many people who don't know each other.
- **Generating synthetic graphs:** to test a new graph algorithm or GNN, controlled graphs are generated with the ER, WS and BA models.
- **Anomaly detection:** if the density and clustering of an account's ego network (itself + its neighbours) differ sharply from similar accounts', it's suspicious (for example the OddBall method).
- **Sampling and scale:** random node sampling on scale-free networks misses the hubs; the sampling method (random walk, snowball) is chosen to suit the network's structure.
- **Epidemic and diffusion models:** how far a campaign, a piece of news or a failure spreads depends on the degree distribution and the clustering.

## Problems and fixes

| Problem | How to spot it | Fix |
|---|---|---|
| The graph is disconnected | Average path length is infinite or errors | Compute on the largest component; report the number of components separately |
| The average degree misleads | The histogram has a long right tail | Report the median, percentiles and the log-log degree distribution |
| Path length is very slow on a big graph | All pairs cost $O(n \cdot m)$ | Estimate by sampling random source nodes |
| A "power law" claim | A straight-ish line on a log-log plot isn't enough | Fit by maximum likelihood and compare with alternatives such as log-normal (the `powerlaw` package) |
| Weights and directions are ignored | A transfer network analysed as undirected | Compute directed clustering, weighted clustering and in/out degree distributions separately |

## Common mistakes

- Comparing the density of networks of different sizes directly: big networks are naturally sparser. Average degree is more meaningful.
- Treating average clustering and transitivity as the same thing.
- Reporting only the mean of a long-tailed distribution.
- Calling every long-tailed distribution "scale-free".
- Assuming that taking down a hub has the same effect as taking down a random node.

## Test yourself

<details><summary><b>1. An account has transfers with 40 different accounts and a local clustering coefficient of 0. What does that tell you?</b></summary>

None of the 40 counterparties has sent money to another: the account deals with many people who don't know each other. A legitimate example is a shop or a landlord collecting rent. A suspicious one is a mule account collecting money from many separate sources and passing it on. Look at the counterparties' profiles, the timing of the transfers and the account type (personal / business). For a personal account this pattern is unusual.
</details>

<details><summary><b>2. In the internal messaging network of a 1,000-person company, the average clustering is 0.45 and the average path length 3.1. A random graph with the same numbers of nodes and edges has clustering 0.01 and path length 2.9. What would you say about this network?</b></summary>

The path length is very close to the random graph's (short), while the clustering is 45 times higher: a classic **small-world** network. Teams are tightly knit internally, but there are enough "shortcuts" (people who work with other teams) between them. The people carrying those shortcuts have high betweenness; if they leave, communication slows down.
</details>

<details><summary><b>3. Removing a network's 10 biggest hubs shrinks the largest component from 95% to 20%; removing 10 random nodes leaves it at 94%. What does that tell you, and how is it used in practice?</b></summary>

The network very likely has a long-tailed (near scale-free) degree distribution: robust to random failures, fragile under attacks on hubs. In practice this is both a risk and an opportunity: in infrastructure, hubs need backups; in a fraud or epidemic network, aiming the intervention (freezing accounts, vaccines) at the hubs is the most effective approach.
</details>

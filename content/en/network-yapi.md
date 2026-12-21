## Why this topic?

The previous topics looked at single nodes and paths. This one zooms out: **what does the whole network look like?** Is it dense or sparse? Do friends of friends know each other? Is everyone a few steps from everyone? Are there a few giant hubs?

These questions matter because the answers predict behaviour. A rumour spreads differently in a network of tight cliques than in one with a few hubs. A power grid fails differently from the internet. And for ML, structural statistics are features, sanity checks for graph data, and the reason some graph methods work and others don't.

> **In real life:** Before analysing a new transaction network, a fraud analyst first checks a handful of numbers: how many accounts and transfers, the degree distribution, the clustering, the size of the largest component. If 40% of accounts sit in one tightly knit component with an unusually high clustering coefficient, that's worth a look before any model is trained.

## Density

$$\text{density} = \frac{m}{n(n-1)/2} \quad \text{(undirected)}, \qquad \frac{m}{n(n-1)} \quad \text{(directed)}$$

The share of possible edges that actually exist: 1 for a complete graph, near 0 for most real networks.

- *Example (small):* the five friends from the basics topic have 6 of 10 possible friendships: density 0.6.
- *Example (large):* a social network with 1 billion users and an average of 200 friends has density about $200 / 10^9 = 2 \times 10^{-7}$. Real networks are **sparse**, which is why we store them as adjacency lists, not matrices.

Density alone can mislead: it falls automatically as networks grow, because nobody can have a billion friends. The **average degree** $2m/n$ is usually a better number to compare networks of different sizes.

## Clustering coefficient: do my friends know each other?

The **local clustering coefficient** of node $v$:

$$C(v) = \frac{\text{number of edges among } v\text{'s neighbours}}{k(k-1)/2}$$

where $k$ is $v$'s degree. It's the share of pairs of $v$'s friends who are also friends with each other: the density of $v$'s ego network without $v$.

**Worked example** (the five friends: Ali–Ece, Ali–Su, Ece–Can, Ece–Su, Ece–Ada, Su–Ada):

| Node | Neighbours | Pairs among them | Pairs that are friends | $C(v)$ |
|---|---|---|---|---|
| Ali | Ece, Su | 1 | Ece–Su ✓ | 1/1 = 1 |
| Ece | Ali, Can, Su, Ada | 6 | Ali–Su, Su–Ada | 2/6 = 0.33 |
| Can | Ece | 0 | (degree 1) | 0 |
| Su | Ali, Ece, Ada | 3 | Ali–Ece, Ece–Ada | 2/3 = 0.67 |
| Ada | Ece, Su | 1 | Ece–Su ✓ | 1 |

- **Average clustering** = (1 + 0.33 + 0 + 0.67 + 1) / 5 = **0.60**.
- **Global clustering (transitivity)** = 3 × (number of triangles) / (number of connected triples) = 3 × 2 / 11 = **0.55**. There are 2 triangles (Ali–Ece–Su and Ece–Su–Ada), and the connected triples are $\sum_v k(k-1)/2 = 1 + 6 + 0 + 3 + 1 = 11$.

Ece has the most friends but the lowest clustering among nodes with 2+ friends: Ece's friends come from different circles. That's typical of **brokers**, and it's why low clustering often goes with high betweenness.

> **In real life:** Social networks have high clustering because of **triadic closure**: if two people share a friend, they're likely to meet and become friends. That's the logic behind "People you may know". In a transaction network, unusually high clustering in a small group of accounts can mean they were created to trade among themselves.

## The friendship paradox

**On average, your friends have more friends than you do.** It sounds like an insult but it's maths: popular people appear in many friend lists, so when you average over "friends of people", popular people are counted many times.

*Worked example:* in the five-friends graph the average degree is 12 / 5 = 2.4. Now list every friend of every person and average their degrees: $\sum k^2 / \sum k = (4 + 16 + 1 + 9 + 4) / 12 = 34 / 12 \approx 2.83$. Higher, as promised.

*Practical use:* to detect an outbreak early, monitor **friends of randomly chosen people** rather than the random people themselves. The friends are more central and get infected earlier.

## Random graphs: the baseline

To know whether a network is "unusual", compare it with a **random graph** of the same size. In the **Erdős–Rényi** model $G(n, p)$, every possible edge exists independently with probability $p$.

| Property | Random graph | Example |
|---|---|---|
| Degree distribution | Binomial (≈ Poisson): most nodes near the average $\bar k = (n-1)p$, no hubs | In a random graph with $\bar k = 10$, a node with degree 50 essentially never appears |
| Clustering | About $p$: tiny in big sparse graphs | $n = 10^6$, $\bar k = 100$: $C \approx 0.0001$, while real social networks have $C \approx 0.1$–0.5 |
| Average path length | Short: about $\ln n / \ln \bar k$ | $n = 10^6$, $\bar k = 100$: about 3 steps |
| Giant component | Appears suddenly when $\bar k > 1$; the graph is fully connected once $\bar k > \ln n$ | Like water freezing: a phase transition |

The lesson: random graphs get **short paths** right but **clustering** and **hubs** wrong. Real networks differ from random ones in exactly those two ways, and the next two models explain each.

## Small-world networks

In a famous 1960s experiment, people were asked to get a letter to a stranger far away by passing it only to people they knew personally. Letters that arrived took about **six steps**: "six degrees of separation". Yet most of our friends live near us and know each other. How can a network be **locally clustered** and **globally short** at the same time?

The **Watts–Strogatz** model shows how: start with a ring where each node is linked to its nearest neighbours (high clustering, long paths). Then **rewire** each edge to a random node with a small probability $\beta$.

- A few random **shortcuts** are enough to make the average path drop dramatically: one shortcut helps not just its two ends but everyone near them.
- Clustering barely changes, because only a few local triangles are broken.

<!-- fig:smallworld -->

> **In real life:** Small worlds explain why diseases jump continents quickly (a few long-distance flights are the shortcuts), why a few cross-team members make a company communicate much faster, and why brain networks combine specialised local regions with a few long-range connections.

## Scale-free networks and hubs

In many real networks the degree distribution isn't bell-shaped. It has a **heavy tail**: most nodes have very few links, and a few **hubs** have enormous numbers. Often it roughly follows a **power law**:

$$P(k) \propto k^{-\gamma}, \qquad \text{usually } 2 < \gamma < 3$$

On a **log–log plot** a power law is a straight line. It's called **scale-free** because there's no "typical" degree: the average says little when the variance is huge.

*Examples:* web pages (most have a few incoming links, a few have millions), airports (hubs like Istanbul or Frankfurt vs regional airports), citations (most papers are rarely cited, a few thousands of times), followers on social media.

**Where do hubs come from? Preferential attachment** (the **Barabási–Albert** model): the network grows, and each new node links to existing nodes with probability proportional to their degree. "The rich get richer": a popular website gets found more often, so it gets linked more often, so it gets found even more.

**Robustness and fragility.** Scale-free networks are:

- **robust to random failures:** a randomly chosen node is almost always a small one, and removing it barely matters;
- **fragile to targeted attacks:** remove the few biggest hubs and the network falls apart.

*Examples:* the internet keeps working when random routers fail, but attacks on a few major exchange points would be serious. In epidemics, hubs (very active people) drive spread, so targeting them (for vaccination or contact tracing) is far more effective than random vaccination.

<!-- sim:netmodels -->

## Cliques, cores and independent sets

Each with an example:

| Concept | Definition | Example |
|---|---|---|
| **Clique** | A set of nodes where **everyone is linked to everyone** | A project team where everyone has worked with everyone; a fraud ring where every account transacted with every other |
| **Maximal clique** | A clique you can't extend by adding another node | The five friends have maximal cliques {Ali, Ece, Su}, {Ece, Su, Ada}, {Ece, Can} |
| **Maximum clique / clique number $\omega$** | The largest clique in the graph | Here $\omega = 3$. Finding it is NP-hard in general |
| **k-core** | The largest subgraph where every node has degree ≥ k (repeatedly peel off nodes with fewer than k links) | The "core" of a social network: the heavily engaged users who keep the platform alive |
| **Independent set** | A set of nodes with **no** edges among them | Exams with no common students can be held at the same time; cell towers that don't interfere can share a frequency |
| **Graph colouring** | Colour nodes so neighbours differ; each colour class is an independent set | Exam timetabling: nodes = exams, edges = shared students, colours = time slots; the minimum number of slots is the **chromatic number** |

## Assortativity: do hubs link to hubs?

The **degree assortativity** is the correlation between the degrees at the two ends of each edge.

- **Positive (assortative):** popular people tend to be friends with popular people. Typical for social networks.
- **Negative (disassortative):** hubs link mostly to small nodes. Typical for technological and biological networks (a big server with many small clients). *Example:* the five friends have assortativity −0.71: Ece (degree 4) is linked to Can (degree 1), the classic hub-and-spoke pattern.

## Graphs in Python

```python
import networkx as nx

G = nx.Graph([('Ali','Ece'), ('Ali','Su'), ('Ece','Can'), ('Ece','Su'), ('Ece','Ada'), ('Su','Ada')])
print(nx.density(G))                      # 0.6
print(nx.clustering(G))                   # Ali 1.0, Ece 0.33, Su 0.67, Can 0, Ada 1.0
print(nx.average_clustering(G))           # 0.6
print(nx.transitivity(G))                 # 0.545
print(list(nx.find_cliques(G)))           # maximal cliques
print(nx.core_number(G))                  # k-core of each node
print(nx.degree_assortativity_coefficient(G))   # -0.71

# The three models
n = 1000
er = nx.gnp_random_graph(n, 10 / (n - 1), seed=0)          # random, average degree 10
ws = nx.watts_strogatz_graph(n, 10, 0.05, seed=0)          # small world
ba = nx.barabasi_albert_graph(n, 5, seed=0)                # scale-free
for name, g in [('ER', er), ('WS', ws), ('BA', ba)]:
    giant = g.subgraph(max(nx.connected_components(g), key=len))
    print(name, round(nx.average_clustering(g), 3),
          round(nx.average_shortest_path_length(giant), 2), max(d for _, d in g.degree()))

# Degree distribution on log-log axes
import numpy as np, matplotlib.pyplot as plt
deg = np.array([d for _, d in ba.degree()])
k, cnt = np.unique(deg, return_counts=True)
plt.loglog(k, cnt / cnt.sum(), 'o'); plt.xlabel('k'); plt.ylabel('P(k)')

# Exam timetabling = graph colouring
exams = nx.Graph([('Math','Physics'), ('Math','Stats'), ('Stats','ML'), ('Physics','ML')])
print(nx.greedy_color(exams))             # exam -> time slot
```

## Where it shows up in ML

| Place | Structural idea |
|---|---|
| **Graph features** | Local clustering, core number, triangle count per node as features for fraud or churn models |
| **Graph data quality** | Compare density, degree distribution and clustering with what you expect; a sudden change signals a pipeline bug |
| **GNN behaviour** | Hubs dominate message passing; degree normalisation and neighbour sampling exist because of heavy-tailed degrees |
| **Synthetic data** | Random graph models generate test networks with realistic structure for benchmarking |
| **Epidemic and diffusion models** | Hubs and shortcuts determine how fast something spreads |
| **Recommenders** | Popularity bias is the scale-free tail: a few items get most interactions |

## Problems and how to fix them

**1. Calling a network "scale-free" from a few points on a plot.**
- *Detect:* a log–log histogram looks roughly straight, but the data spans only one or two orders of magnitude.
- *Fix:* fit properly (maximum likelihood with the `powerlaw` package) and compare with alternatives like log-normal; often "heavy-tailed" is the honest word.

**2. Comparing clustering or path lengths across networks of different size.**
- *Detect:* a 1,000-node and a 1,000,000-node network compared directly.
- *Fix:* compare with random graphs of the same $n$ and average degree (or degree-preserving shuffles), and report the ratio.

**3. Average path length on a disconnected graph.**
- *Detect:* errors or infinite values.
- *Fix:* compute it on the largest component and report its size.

**4. Hubs distort averages.**
- *Detect:* the mean degree is far above the median.
- *Fix:* report the median and percentiles, look at the distribution, consider log-scaling degree features.

**5. Sampling destroys structure.**
- *Detect:* you analysed a random 1% of nodes and found almost no triangles.
- *Fix:* sample by snowball or random walk (keep neighbourhoods together), or compute statistics on the full graph with scalable tools.

## Common mistakes

- **Reading density as "how connected" a big network is:** it shrinks with size by itself.
- **Confusing average clustering with transitivity:** they weight nodes differently and can differ a lot.
- **Thinking short average paths mean a "small world":** random graphs have short paths too; a small world also needs high clustering.
- **Removing random nodes to test robustness** when the real threat is targeted.

## Test yourself

<details><summary><b>1. A node has 5 friends, and among them there are 4 friendships. What is its local clustering coefficient?</b></summary>

$5 \times 4 / 2 = 10$ possible pairs; 4 exist, so $C = 4/10 = 0.4$.
</details>

<details><summary><b>2. Your network has short average paths and a clustering coefficient 100 times higher than a random graph of the same size. Which model does it resemble?</b></summary>

A small-world network: short paths (like random graphs) plus much higher clustering (unlike random graphs). It might also have hubs; check the degree distribution to see whether it's scale-free as well.
</details>

<details><summary><b>3. Why is a scale-free network robust to random failures but fragile to targeted attacks?</b></summary>

Most nodes have very few links, so a random failure almost always hits an unimportant node. But a few hubs hold the network together; removing them deliberately cuts most of the shortcuts and splits the network into pieces.
</details>

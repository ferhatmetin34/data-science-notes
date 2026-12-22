## Why this topic?

BFS finds the route with the **fewest edges**. But real edges have different costs: one road is 2 km, another 40 km; one flight costs €30, another €300; one network link has 5 ms delay, another 80 ms. Then "fewest steps" and "cheapest" are different questions.

The **shortest path problem**: in a weighted graph, find the path between two nodes whose **total weight** is as small as possible. It runs every navigation app, every internet router and every delivery-planning tool, and it shows up in ML in places you wouldn't expect (Isomap, Viterbi decoding, DTW).

> **In real life:** When a map app says "23 min via the ring road", it has solved a shortest path problem on a road graph with millions of nodes, where each edge weight is the current travel time of that road segment, updated with live traffic.

## Weighted distance

In a weighted graph each edge $e$ has a weight $w(e)$. The weight of a path is the sum of its edge weights, and the **distance** $d(u, v)$ is the smallest such sum over all paths from u to v.

Each weight type has its own example:

| Weight means | Example | Shortest path = |
|---|---|---|
| Distance | km between crossings | Shortest route |
| Time | minutes on a road segment, with traffic | Fastest route |
| Money | ticket prices between cities | Cheapest trip |
| Delay | ms on a network link | Fastest data route (internet routing protocols such as OSPF use Dijkstra) |
| Risk | $-\log(\text{probability the link works})$ | Most reliable route: the product of probabilities becomes a sum |

The last row is a useful trick: shortest paths **add** weights, so when your quantity **multiplies** (probabilities, exchange rates), take $-\log$ to turn the product into a sum.

## Relaxation: the one move every algorithm makes

Each algorithm keeps a **best-known distance** $l(v)$ for every node: 0 for the start, $\infty$ for everyone else. The only operation is **relaxing** an edge $u \to v$ with weight $w$:

$$\text{if } l(u) + w < l(v): \quad l(v) \leftarrow l(u) + w, \quad \text{pred}(v) \leftarrow u$$

In words: "going to v through u is cheaper than anything I knew, so remember that." The **pred** (predecessor) pointers let you rebuild the path at the end by walking back from the target. The algorithms differ only in **which edges they relax, in what order**.

## Dijkstra's algorithm

**Idea:** grow a set of nodes whose distance is **final**, closest first, like BFS but ordered by total weight instead of number of steps.

1. $l(\text{start}) = 0$, all other $l = \infty$. Nothing is final.
2. Pick the non-final node $u$ with the **smallest** $l(u)$, and mark it **final**.
3. Relax every edge leaving $u$.
4. Repeat until every reachable node is final (or until the target is final, if that's all you need).

**Why it works:** when $u$ has the smallest tentative distance, any other route to $u$ would have to go through some non-final node that's already at least as far away, and adding more (non-negative) edges can only make it longer. So $l(u)$ can never improve again. **That argument needs every weight to be ≥ 0.**

With a priority queue (heap) Dijkstra runs in $O((n + m) \log n)$.

### Worked example: delivery routes

A depot A and six drop-off points. One-way roads, weights in minutes: A→B 4, A→C 2, C→B 1, B→D 5, C→D 8, C→F 10, D→E 2, D→F 6, E→G 3, F→G 2.

| Step | Finalize (l) | Relaxations that improve something |
|---|---|---|
| 1 | A (0) | B: ∞ → 4, C: ∞ → 2 |
| 2 | C (2) | B: 4 → **3** (via C), D: ∞ → 10, F: ∞ → 12 |
| 3 | B (3) | D: 10 → 8 |
| 4 | D (8) | E: ∞ → 10 (F stays 12, since 8 + 6 = 14 is worse) |
| 5 | E (10) | G: ∞ → 13 |
| 6 | F (12) | none (12 + 2 = 14 > 13) |
| 7 | G (13) | done |

- **Shortest route to G:** follow pred back: G ← E ← D ← B ← C ← A, so **A → C → B → D → E → G = 13 minutes**.
- **Lesson from step 2:** the direct road A→B (4 min) is not the best way to B. Going through C (2 + 1 = 3) is faster. "Direct" doesn't mean "shortest".

<!-- sim:dijkstra -->

## Negative weights: where Dijkstra breaks

Can a weight be negative? In money problems, yes: a road with a toll refund, a flight segment with a voucher, a transfer that earns cashback.

In the simulation, choose "one negative edge" (F → E = −5, a discount). Dijkstra finalizes E at 10 in step 5. Later it finalizes F at 12 and sees that E could be reached for 12 − 5 = 7, but E is already final and Dijkstra never goes back. It reports 13 for G; the truth is **A → C → F → E → G = 2 + 10 − 5 + 3 = 10**.

## Bellman-Ford

**Idea:** don't try to be clever about the order. Relax **every edge**, then do it again, and again.

1. $l(\text{start}) = 0$, others $\infty$.
2. Repeat $n - 1$ times: relax every edge, in any order.
3. Do one more round. If anything still improves, there is a **negative cycle**.

**Why $n - 1$ rounds:** a shortest path (without cycles) has at most $n - 1$ edges. After round $k$, every shortest path that uses at most $k$ edges is already correct. You can stop early when a full round changes nothing.

Cost: $O(n \cdot m)$, slower than Dijkstra, but it handles negative weights and detects negative cycles.

**Worked example (with F → E = −5), edges relaxed in the order listed above:**

- **Round 1:** B 4, then C 2, B 3 (via C), D 8, F 12, E 10, G 13, and then F → E gives E 7.
- **Round 2:** G: 13 → 10 (via the improved E).
- **Round 3:** nothing changes, so stop. G = 10 ✓, after 3 rounds instead of the maximum 6.

### Negative cycles and currency arbitrage

If a cycle has negative total weight, you can go round it forever and the "cost" keeps falling: the shortest path is $-\infty$, which means undefined. Bellman-Ford's extra round finds this.

> **In real life:** Currency traders look for exactly this. Suppose 1 USD buys 0.90 EUR, 1 EUR buys 0.90 GBP, and 1 GBP buys 1.25 USD. Going round: $0.90 \times 0.90 \times 1.25 = 1.0125$, so you end with 1.25% more than you started. Use weight $w = -\log(\text{rate})$. Then the cycle's weight is $-\log(1.0125) \approx -0.0124 < 0$: a negative cycle is an **arbitrage opportunity**. (In real markets such gaps close in milliseconds, and fees usually eat them.)

## Floyd-Warshall: all pairs at once

Sometimes you need the distance between **every** pair of nodes: a distance table between all cities, or the input to an algorithm that needs all pairwise distances.

**Idea:** start with the direct edges only. Then allow node 1 as a stopover, then nodes 1 and 2, and so on. At step $k$:

$$d(i, j) \leftarrow \min\big(d(i, j),\; d(i, k) + d(k, j)\big)$$

- $d(i, j)$: the shortest known distance from $i$ to $j$ so far; $k$: the node allowed as a transfer point in this step.

Three nested loops over $k$, $i$, $j$: $O(n^3)$ time and an $n \times n$ table. It works with negative edges (no negative cycles; a negative number on the diagonal at the end reveals one).

<!-- fig:floyd -->

**Worked example** (the figure): one-way flight prices 1→2 3, 1→4 7, 2→1 8, 2→3 2, 3→1 5, 3→4 1, 4→1 2.

- **k = 1** (stopover in 1): 2→4 becomes 8 + 7 = 15, 3→2 becomes 5 + 3 = 8, 4→2 becomes 2 + 3 = 5.
- **k = 2:** 1→3 becomes 3 + 2 = 5, 4→3 becomes 5 + 2 = 7.
- **k = 3:** 1→4 drops from 7 to 5 + 1 = 6, 2→1 from 8 to 2 + 5 = 7, 2→4 from 15 to 2 + 1 = 3.
- **k = 4:** 2→1 drops to 3 + 2 = 5, 3→1 to 1 + 2 = 3, 3→2 to 3 + 5 = 6.

## Which algorithm when?

| Situation | Use | Cost | Example |
|---|---|---|---|
| No weights (or all equal) | **BFS** | $O(n + m)$ | Degrees of separation in a social network |
| Non-negative weights, one source | **Dijkstra** | $O((n + m)\log n)$ | Navigation, network routing |
| Same, plus a good guess of remaining distance | **A\*** | often much faster than Dijkstra | Game characters and robots finding their way on a map; the straight-line distance is the guess |
| Negative weights possible, one source | **Bellman-Ford** | $O(nm)$ | Costs with refunds, arbitrage detection |
| A DAG (no cycles) | **Topological order + relax** | $O(n + m)$, negatives OK | Project planning: longest/shortest chains of tasks; Viterbi decoding |
| All pairs, small or dense graph | **Floyd-Warshall** | $O(n^3)$ | A 300-city distance table |
| All pairs, big sparse graph | **Dijkstra from every node** (Johnson's algorithm if there are negative weights) | $O(n(n + m)\log n)$ | Isomap on 10,000 points |

## Graphs in Python

```python
import networkx as nx

G = nx.DiGraph()
G.add_weighted_edges_from([('A','B',4), ('A','C',2), ('C','B',1), ('B','D',5), ('C','D',8),
                           ('C','F',10), ('D','E',2), ('D','F',6), ('E','G',3), ('F','G',2)])

print(nx.dijkstra_path(G, 'A', 'G'))           # ['A', 'C', 'B', 'D', 'E', 'G']
print(nx.dijkstra_path_length(G, 'A', 'G'))    # 13
dist, path = nx.single_source_dijkstra(G, 'A') # all distances from A

# A negative edge: use Bellman-Ford
G.add_edge('F', 'E', weight=-5)
print(nx.bellman_ford_path_length(G, 'A', 'G'))       # 10
print(nx.negative_edge_cycle(G))                      # False

# All pairs
D = nx.floyd_warshall_numpy(G, nodelist=list('ABCDEFG'))

# A* on a grid with a straight-line guess
grid = nx.grid_2d_graph(20, 20)
h = lambda a, b: abs(a[0] - b[0]) + abs(a[1] - b[1])
print(nx.astar_path(grid, (0, 0), (19, 19), heuristic=h)[:5])

# Arbitrage: weights = -log(rate)
import math
FX = nx.DiGraph()
for a, b, r in [('USD','EUR',0.90), ('EUR','GBP',0.90), ('GBP','USD',1.25)]:
    FX.add_edge(a, b, weight=-math.log(r))
print(nx.negative_edge_cycle(FX))                     # True: arbitrage
```

## Where it shows up in ML

| Place | Shortest-path idea |
|---|---|
| **Isomap** (manifold learning) | Build a kNN graph, then use shortest-path distances along it as "geodesic" distances: they follow the curved surface (e.g. a Swiss roll) instead of cutting through it |
| **HMM / Viterbi decoding** | The most likely hidden-state sequence is a shortest path in a layered DAG with weights $-\log p$ |
| **DTW** (time series) | The best alignment of two series is a shortest path through a grid of pairwise distances |
| **Graph features** | Distance to the nearest known fraudster, closeness centrality (next topics) |
| **Knowledge graphs** | Multi-hop reasoning: the shortest chain of relations linking two entities |
| **Reinforcement learning** | With deterministic moves and costs, value iteration is Bellman-Ford in disguise (the same "Bellman" equation) |

## Problems and how to fix them

**1. Dijkstra with negative weights.**
- *Detect:* any edge weight below 0 (`min(w for *_, w in G.edges(data='weight')) < 0`).
- *Fix:* Bellman-Ford; or, if the graph is a DAG, relax in topological order.
- *Example:* the F → E = −5 discount above: Dijkstra answers 13 instead of 10.

**2. Negative cycles.**
- *Detect:* `nx.negative_edge_cycle(G)` is True; Bellman-Ford still improves in round $n$.
- *Fix:* the question has no answer as asked. Find and report the cycle (it may be the interesting part: arbitrage, a pricing bug, a data error), or forbid repeated nodes.

**3. Weights that mean "closeness" instead of "distance".**
- *Detect:* bigger weights mean **stronger** ties (similarity, number of messages), but shortest path treats them as costs.
- *Fix:* convert: $1/w$, $\max(w) - w$, or $-\log(p)$ for probabilities.
- *Example:* two colleagues who exchanged 500 emails should be "close", not 500 units apart.

**4. Floyd-Warshall on a big graph.**
- *Detect:* memory or time explodes; 100,000 nodes means $10^{10}$ table cells.
- *Fix:* Dijkstra from only the sources you need, or approximate methods (landmarks).

**5. Forgetting that ties and missing edges exist.**
- *Detect:* `NetworkXNoPath` errors, or results that change between runs because two routes have equal cost.
- *Fix:* check `nx.has_path` first; if you need a stable answer, break ties with a second criterion (e.g. fewest edges).

## Common mistakes

- **Using BFS** on a weighted graph.
- **Thinking the direct edge is always the shortest path** (A→B 4 vs A→C→B 3).
- **Applying Dijkstra** when even one weight is negative.
- **Multiplying weights along a path** when the algorithm adds them: take logs first.
- **Calling a negative cycle a "very short path":** it means the problem is unbounded.

## Test yourself

<details><summary><b>1. In Dijkstra, why can't a node's distance change after it's finalized, as long as all weights are ≥ 0?</b></summary>

It was the non-final node with the smallest tentative distance. Any other route to it has to leave the final set through some node that's at least as far away, and adding more non-negative edges can't make that route shorter.
</details>

<details><summary><b>2. A graph has 50 nodes and possibly negative weights. After 49 Bellman-Ford rounds you run one more, and a distance still drops. What does it mean?</b></summary>

There's a negative cycle reachable from the start. Shortest paths aren't defined for nodes reachable from that cycle, because going round it again always lowers the cost.
</details>

<details><summary><b>3. You need road distances between all 81 provincial capitals of a country. Which algorithm, and how much work is it?</b></summary>

Floyd-Warshall is a good fit: $81^3 \approx 531{,}000$ updates, which is instant. Alternatively, run Dijkstra from each of the 81 cities. Both give the full 81 × 81 table.
</details>

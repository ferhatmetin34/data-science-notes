## Why this topic?

Once data is a graph, the first questions are about **moving through it**:

- Can money get from account X to account Y through a chain of transfers?
- How many handshakes separate you from a famous person?
- If this router fails, can the rest of the network still talk?
- Can a snowplough clear every street without driving any street twice?

All of these are questions about **walks, paths and connectivity**. Two simple procedures, **BFS** and **DFS**, answer most of them. They're also the skeleton inside many famous algorithms: Dijkstra, PageRank crawlers, garbage collectors, web crawlers, maze solvers and GNN neighbourhood sampling.

> **In real life:** LinkedIn shows "1st, 2nd, 3rd" next to people's names. That number is the length of the shortest path from you to them in the connection graph, and it's computed by a breadth-first search.

## Walks, trails, paths and cycles

Imagine walking around the graph from node to node along edges. Each kind of route has a name, depending on what may repeat:

| Name | Repeated edges? | Repeated nodes? | Real example |
|---|---|---|---|
| **Walk** | allowed | allowed | A delivery driver's actual GPS trace, with U-turns and the same street twice |
| **Trail** | no | allowed | A snowplough route that never clears the same street twice, but passes the same crossing several times |
| **Path** | no | no | A clean route from home to work that never passes the same crossing twice |
| **Closed walk / circuit** | (circuit: no) | ends where it starts | A bus route that returns to the depot |
| **Cycle** | no | no, except start = end | A ring of accounts: A pays B, B pays C, C pays A |

The **length** of a walk is its number of edges. A cycle with $k$ edges is a **k-cycle**: a triangle is a 3-cycle.

<!-- fig:walktypes -->

A useful fact: **every walk from u to v contains a path from u to v.** If the walk visits some node twice, cut out the loop between the two visits; repeat until nothing repeats. So "can I get from u to v at all?" only needs paths.

## Distance and connectivity

The **distance** $d(u, v)$ is the length of the **shortest** path between u and v. If there's no path at all, $d(u, v) = \infty$.

| Term | Meaning | Example |
|---|---|---|
| **Connected** | There is a path between every pair of nodes | A country's road network (ignoring islands) |
| **Connected component** | A maximal piece in which everyone can reach everyone | Separate friend groups that never mix |
| **Giant component** | One component that contains most of the nodes | In most social networks, 90%+ of users sit in one giant component |
| **Eccentricity** of $v$ | The largest distance from $v$ to any other node | How many stops to the farthest station from your home station |
| **Diameter** | The largest distance in the graph | The famous "six degrees of separation": the typical distance between people is small |
| **Bridge (cut edge)** | An edge whose removal disconnects the graph | The only road to a village |
| **Articulation point (cut vertex)** | A node whose removal disconnects the graph | An airport that is the only connection to several small airports |

> **In real life:** Network engineers search for bridges and articulation points on purpose. A single router whose failure splits the company network is a **single point of failure**, and they add a backup link to remove it.

**In directed graphs** "connected" splits in two:

- **Strongly connected:** you can go from every node to every other node **following the arrows**. Example: a city's one-way streets should be strongly connected, or some places could be entered but never left.
- **Weakly connected:** connected if you ignore the arrows' directions.

## BFS: breadth-first search

**Idea:** spread out like a ripple in water. First visit everyone at distance 1, then everyone at distance 2, and so on.

**Tool:** a **queue** (first in, first out), like the line at a bakery.

1. Put the start node in the queue and mark it as discovered, with distance 0.
2. Take the node at the front of the queue.
3. Every neighbour not yet discovered: mark it discovered, give it distance (current + 1), and add it to the back of the queue.
4. Repeat until the queue is empty.

Because BFS finishes each "ring" before starting the next, the first time it reaches a node is along a shortest path. So **in an unweighted graph, BFS finds shortest paths.** (With weights you need Dijkstra: the next topic.)

## DFS: depth-first search

**Idea:** explore a maze by always taking an unexplored corridor; when you hit a dead end, walk back to the last junction with an unexplored corridor (**backtracking**).

**Tool:** a **stack** (last in, first out), like a pile of plates, or simply recursion.

1. Put the start node on the stack.
2. Take the node on the top. If it's already visited, skip it. Otherwise visit it and push its unvisited neighbours.
3. Repeat until the stack is empty.

DFS goes deep before it goes wide. It does **not** give shortest paths, but it's the right tool for:

- **Cycle detection:** if DFS reaches a node that is still "open" on the current branch, there's a cycle. Example: detecting a circular dependency between software packages.
- **Topological sort:** ordering tasks so each comes after the tasks it depends on. Example: a data pipeline that must load raw tables before building features, and features before training.
- **Maze solving and puzzles:** try a route to the end, back up when stuck.
- **Finding bridges and articulation points** (with a small extra bookkeeping step).

Both BFS and DFS look at each node and each edge a constant number of times, so both run in $O(n + m)$: linear in the size of the graph.

## Worked example: BFS and DFS on a 10-person network

Ten people A–J. Friendships: A–B, A–C, B–D, B–E, C–F, C–G, D–H, E–H, E–F, F–I, G–I, H–J, I–J. Neighbours are taken in alphabetical order.

**BFS from A:**

| Step | Take from queue | New neighbours (distance) | Queue after |
|---|---|---|---|
| 1 | A (0) | B (1), C (1) | B C |
| 2 | B | D (2), E (2) | C D E |
| 3 | C | F (2), G (2) | D E F G |
| 4 | D | H (3) | E F G H |
| 5 | E | none: F and H already discovered | F G H |
| 6 | F | I (3) | G H I |
| 7 | G | none | H I |
| 8 | H | J (4) | I J |
| 9–10 | I, J | none | empty |

- **Visit order:** A B C D E F G H I J.
- **Distances:** B, C at 1; D, E, F, G at 2; H, I at 3; J at 4. So J is 4 handshakes from A.
- **Shortest path A → J:** follow the parents back from J: J ← H ← D ← B ← A, so A–B–D–H–J.

**DFS from A:** A → B → D → H → E (H's first unvisited neighbour) → F → C → G → I → J. The route goes deep along one chain and only backs up at the end. The DFS tree is one long line; the BFS tree is short and bushy.

<!-- sim:bfsdfs -->

## Counting components

To find all connected components, loop over the nodes. Whenever you meet a node that isn't visited yet, start a new BFS or DFS from it: everything that search reaches is one component. The number of searches you had to start is the number of components.

> **In real life:** In a payment network, a component of 15 accounts that only ever pay each other and never touch the rest of the network is a classic **fraud ring** signal. In customer data, components of the "shares a phone number, address or device" graph are used for **entity resolution**: all records in one component probably belong to the same person or household.

## Euler: every edge exactly once

Back to Königsberg. A walk that uses **every edge exactly once** is an **Euler trail** (also called an Euler path). If it also ends where it started, it's an **Euler circuit**. Euler's rule only looks at degrees. For a connected graph:

- **Euler circuit** exists ⇔ **every** node has even degree.
- **Euler path** (not closed) exists ⇔ **exactly two** nodes have odd degree. The path must start at one of them and end at the other.
- More than two odd-degree nodes ⇒ impossible.

**Why:** every time the walk passes through a node, it uses one edge to come in and one to go out: 2 edges. So in the middle of the walk every node uses its edges in pairs. Only the start and end can have an unpaired edge.

**Königsberg:** the four land areas have degrees 3, 3, 5, 3. Four odd nodes ⇒ no such walk. Removing any one bridge leaves exactly two odd nodes, and the walk becomes possible.

<!-- fig:konigsberg -->

> **In real life:** A postal worker or a snowplough wants to cover **every street** with as little repeated driving as possible: this is the **Chinese postman problem**. If all crossings have even degree, an Euler circuit means zero repeats. Otherwise you repeat the cheapest set of streets that pairs up the odd crossings. Genome assembly uses the same idea: DNA reads are glued together by finding an Euler path in a **de Bruijn graph**.

For directed graphs the rule becomes: an Euler circuit exists when every node has **in-degree = out-degree** (and the graph is connected).

## Hamilton: every node exactly once

A **Hamiltonian path** visits **every node exactly once**. A **Hamiltonian cycle** also returns to the start. It sounds like the Euler question with "edge" replaced by "node", but it's far harder:

- There is **no simple degree rule**. Deciding whether a Hamiltonian cycle exists is **NP-complete**: no known algorithm is fast on all graphs.
- There are **sufficient** conditions. **Dirac's theorem:** if a simple graph has $n \ge 3$ nodes and every node has degree at least $n/2$, it has a Hamiltonian cycle. **Ore's theorem:** the same holds if $d(u) + d(v) \ge n$ for every pair of non-adjacent nodes.
- A sufficient condition failing doesn't mean there's no cycle. A simple ring of 10 nodes has degrees 2 < 5, and it is itself a Hamiltonian cycle.

**Example:** a sales rep must visit 8 client offices, each once, and return home. Every possible visiting order is a Hamiltonian cycle in the complete graph of offices. The best one (shortest total distance) is the **travelling salesman problem (TSP)**. 8 offices already give 7!/2 = 2,520 different tours; 20 offices give about $6 \times 10^{16}$. That's why the heuristics and metaheuristics part (simulated annealing, genetic algorithms, ant colony) exists.

| | Euler | Hamilton |
|---|---|---|
| Visits every… | **edge** once | **node** once |
| Test | count odd-degree nodes: easy, $O(n + m)$ | NP-complete: no fast general test |
| Real problem | street sweeping, mail delivery, drawing in one stroke | delivery tours, TSP, circuit-board drilling |

## Graphs in Python

```python
import networkx as nx

G = nx.Graph([('A','B'),('A','C'),('B','D'),('B','E'),('C','F'),('C','G'),('D','H'),
              ('E','H'),('E','F'),('F','I'),('G','I'),('H','J'),('I','J')])

# BFS: distances and shortest path (unweighted)
print(nx.single_source_shortest_path_length(G, 'A'))   # {'A': 0, 'B': 1, ..., 'J': 4}
print(nx.shortest_path(G, 'A', 'J'))                    # ['A', 'B', 'D', 'H', 'J']
print(list(nx.bfs_tree(G, 'A').edges()))

# DFS order
print(list(nx.dfs_preorder_nodes(G, 'A')))              # A B D H E F C G I J

# Connectivity
print(nx.is_connected(G), nx.number_connected_components(G))
print(nx.diameter(G), nx.eccentricity(G, 'A'))          # 4 4
print(list(nx.bridges(G)), list(nx.articulation_points(G)))

# Euler
K = nx.MultiGraph([('A','C'),('A','C'),('B','C'),('B','C'),('A','D'),('B','D'),('C','D')])
print(nx.is_eulerian(K), nx.has_eulerian_path(K))       # False False (Königsberg)

# Directed: strong vs weak, and topological order of a pipeline
D = nx.DiGraph([('raw', 'clean'), ('clean', 'features'), ('features', 'train'), ('raw', 'eda')])
print(nx.is_strongly_connected(D), nx.is_weakly_connected(D))  # False True
print(list(nx.topological_sort(D)))                     # raw before clean before features ...
```

## Where it shows up in ML

| Place | Idea used |
|---|---|
| **Fraud and AML** | Components and short paths between a flagged account and others ("2 hops from a known fraudster") |
| **Entity resolution** | Connected components of the "shares an identifier" graph |
| **Data pipelines (Airflow, dbt)** | DAGs, cycle detection and topological sort decide the order tasks run in |
| **Neural networks** | Backpropagation runs over the computation graph in reverse topological order |
| **GNNs** | "k-hop neighbourhoods" are BFS layers; GraphSAGE samples neighbours layer by layer |
| **Clustering** | DBSCAN's clusters are connected components of the "dense neighbour" graph |

## Problems and how to fix them

**1. DFS crashes on a big graph.**
- *Detect:* `RecursionError: maximum recursion depth exceeded` with a recursive DFS on a long chain.
- *Fix:* use an explicit stack (iterative DFS), as in the simulation, or library functions that are already iterative.
- *Example:* a chain of 50,000 transactions breaks Python's default limit of 1,000 nested calls.

**2. The search never ends.**
- *Detect:* the loop keeps running and memory grows on a graph with cycles.
- *Fix:* keep a `visited` set and never process a node twice.
- *Example:* A → B → C → A is a cycle; without `visited` the search goes round forever.

**3. Using BFS distances on a weighted graph.**
- *Detect:* edges have different costs (km, minutes, fees), but you used `shortest_path` without `weight=`.
- *Fix:* use Dijkstra (`nx.shortest_path(G, s, t, weight='w')`).
- *Example:* a route with 2 edges of 100 km each loses to a route with 3 edges of 10 km each, but BFS prefers the 2-edge one.

**4. Statistics on a disconnected graph.**
- *Detect:* `nx.diameter` raises "Found infinite path length", or average distances come out infinite.
- *Fix:* compute them on the largest component (`G.subgraph(max(nx.connected_components(G), key=len))`), and report how many nodes that covers.

**5. Weak vs strong connectivity confused.**
- *Detect:* `nx.is_connected` raises an error on a `DiGraph`, or a "connected" one-way system still has unreachable places.
- *Fix:* decide which question you're asking: `is_strongly_connected` (can you reach everything following arrows?) or `is_weakly_connected`.

**6. Trying to solve Hamilton or TSP exactly on a big graph.**
- *Detect:* the run time explodes as you add nodes.
- *Fix:* heuristics (nearest neighbour + 2-opt) or metaheuristics; exact solvers only for small instances.

## Common mistakes

- **Mixing up Euler and Hamilton:** Euler is about **edges**, Hamilton about **nodes**.
- **Saying "path" for any walk:** a path never repeats a node.
- **Forgetting the connectivity condition** in Euler's rule: two separate even-degree cycles have no Euler circuit.
- **Assuming DFS finds shortest paths:** only BFS does, and only without weights.
- **Thinking a failed Dirac condition means "no Hamiltonian cycle":** it's sufficient, not necessary.

## Test yourself

<details><summary><b>1. A park has 5 junctions with degrees 2, 4, 4, 2, 2 and all paths are connected. Can a jogger run every path exactly once and end where they started?</b></summary>

Yes. The park is connected and every junction has even degree, so an Euler circuit exists. The jogger can start anywhere.
</details>

<details><summary><b>2. You want "degrees of separation" between users of a social app. BFS or DFS?</b></summary>

BFS. It visits nodes in order of distance, so the first time it reaches a user is along a shortest path. DFS could reach the same user through a long detour first.
</details>

<details><summary><b>3. A graph has 10 nodes, 3 connected components and no cycles. How many edges does it have?</b></summary>

7. Each component without cycles is a tree, and a tree with $k$ nodes has $k - 1$ edges. Adding up over the 3 components: $10 - 3 = 7$. The next topics come back to trees.
</details>

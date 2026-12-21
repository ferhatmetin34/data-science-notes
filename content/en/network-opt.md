## Why does this topic exist?

Logistics, energy, communication and traffic share a common language: something (goods, electricity, data, people) flows from one place to another over links that have capacities and costs. We model this structure as a **network**: nodes represent places (warehouses, junctions, servers) and directed edges (arcs) represent links. **Network optimization** studies problems that plan such flows to be as cheap, as fast or as large as possible: shipping goods from warehouses to stores (transportation), distributing tasks among people (assignment), finding the shortest path between two points, computing the largest flow a pipeline or road network can carry, and making a vehicle visit all customers on the shortest tour (traveling salesman and vehicle routing).

Most of these problems are a special structure of the [linear program](#linear-programming), and this structure brings two big gifts. First, the matrix of the flow conservation constraints is totally unimodular, so the linear programming solution of a problem built with integer data is automatically integer, and there is no need to enter the hardness of [integer programming](#integer-programming). Second, the structure is so special that combinatorial algorithms much faster than general simplex (the Hungarian method, augmenting path algorithms, network simplex) have been developed. The traveling salesman problem sits on the edge of this nice world: it is defined in the same network language but is NP-hard. This page builds the minimum cost flow model, shows where integrality and node potentials come from, solves the transportation, assignment and maximum flow problems by hand, and verifies them with the network and routing solvers of OR-Tools. The details of shortest-path algorithms are on the [shortest path page](#shortest-path).

**In short:** network optimization plans flows over links with capacities and costs; most network problems are special linear programs that give integer solutions and are solved by fast dedicated algorithms, while traveling salesman and routing problems are NP-hard.

## The minimum cost flow model

The general model that covers most network problems is **minimum cost flow**. In a directed network $G = (V, E)$ every arc $(i, j)$ has a unit cost $c_{ij}$ and a capacity $u_{ij}$, and every node $i$ has a supply $b_i$: if $b_i > 0$ the node is a source (warehouse), if $b_i < 0$ it is a demand point (store), and if $b_i = 0$ it is a transshipment point. Total supply equals total demand. The model is:

$$
\begin{aligned}
\min\;\; & \sum_{(i,j) \in E} c_{ij}\, x_{ij} \\
\text{subject to}\;\; & \sum_{j:\,(i,j) \in E} x_{ij} - \sum_{j:\,(j,i) \in E} x_{ji} = b_i \quad \text{for every } i \in V \\
& 0 \le x_{ij} \le u_{ij}
\end{aligned}
$$

**Terms:**
- $x_{ij}$: the amount of flow sent from $i$ to $j$ (decision variable).
- $c_{ij}$: the cost of one unit of flow on this arc (TL, minutes, km).
- $u_{ij}$: the capacity of the arc.
- The first constraint is **flow conservation**: flow out of a node minus flow into it equals the node's supply. At transshipment nodes inflow equals outflow.

All the well-known network problems are special cases of this model:

| Problem | How it arises |
|---|---|
| Transportation | Sources are supply nodes, destinations are demand nodes; an arc from every source to every destination, unlimited capacity |
| Assignment | Transportation with every supply and every demand equal to 1: $n$ people, $n$ jobs |
| Shortest path | The start node has supply 1, the target demand 1; costs are lengths |
| Maximum flow | Add an unlimited return arc from sink to source with cost $-1$, all other costs 0; the minimum cost is the maximum flow |
| Transshipment | Transportation with intermediate hubs between warehouses and stores |

**In short:** minimum cost flow minimizes total shipping cost subject to flow conservation at every node and a capacity on every arc; transportation, assignment, shortest path and maximum flow are special cases.

## Why are network solutions integer?

The coefficient matrix of the flow conservation constraints is called the **node-arc incidence matrix**: each column corresponds to an arc and has exactly two non-zero entries, $+1$ at the node where the arc starts and $-1$ at the node where it ends. This matrix is **totally unimodular**: every square submatrix has determinant 0, $+1$ or $-1$.

The idea of the proof is induction. Take a $k \times k$ submatrix. If one of its columns is all zero, the determinant is 0. If a column has a single non-zero entry, expand the determinant along that column: it is $\pm 1$ times the determinant of a smaller submatrix, which is 0 or $\pm 1$ by the induction hypothesis. If every column has two non-zero entries ($+1$ and $-1$), the sum of all rows is the zero vector; the rows are linearly dependent and the determinant is 0.

The basic solutions of a linear program are $x_B = B^{-1} b$, and by Cramer's rule the entries of $B^{-1}$ are integers divided by $\det B = \pm 1$. So if supplies, demands and capacities are integers, every basic solution, that is every corner of the linear program, is integer. This is the **integrality theorem**: in network flow problems there is no need to write integrality into the model. When distributing 7 trucks among 3 depots, simplex will not suggest 2.5 trucks.

**In short:** every column of the incidence matrix has one $+1$ and one $-1$, so the matrix is totally unimodular; with integer data every corner is integer and network problems are solved as integer problems by linear programming.

## Duality: node potentials and prices

The dual of minimum cost flow assigns every node a **potential** (price) $\pi_i$. Ignoring the capacity constraints for a moment, the dual problem is $\max \sum_i b_i \pi_i$ with one constraint $\pi_i - \pi_j \le c_{ij}$ per arc. The **reduced cost** of an arc is $\bar{c}_{ij} = c_{ij} - \pi_i + \pi_j$.

**Terms:**
- $\pi_i$: the value or cost of one unit of goods at node $i$.
- $\pi_i - \pi_j \le c_{ij}$: moving goods from $i$ to $j$ cannot earn more from the price difference than the shipping cost (no arbitrage).
- $\bar{c}_{ij} \ge 0$: dual feasibility; arcs with $\bar{c}_{ij} = 0$ can be used "at zero profit".

Complementary slackness ties the two solutions together: flow passes only through arcs with zero reduced cost. The economic reading is clear: in the optimal plan goods move only along routes where the price difference between two places exactly covers the shipping cost. In the shortest path problem the potentials are distances from the start: the inequality $d_j \le d_i + c_{ij}$ is both the dual constraint and the condition checked in the "relaxation" step of the [Bellman-Ford and Dijkstra algorithms](#shortest-path). These algorithms in fact build dual feasible potentials step by step.

**In short:** the dual variables are node potentials; on no arc can a price difference exceed the shipping cost, flow passes only through arcs with zero reduced cost, and in shortest path problems the potentials equal the distances.

## The transportation problem

The **transportation problem** ships a homogeneous good from $m$ sources to $n$ destinations at minimum total cost while meeting every source's supply and every destination's demand. Two depots (D1: 50 tons, D2: 70 tons) send flour to three stores (M1: 30, M2: 40, M3: 50 tons); the shipping costs per ton (hundred TL) are:

| | M1 | M2 | M3 | Supply |
|---|---|---|---|---|
| D1 | 4 | 6 | 9 | 50 |
| D2 | 5 | 3 | 7 | 70 |
| Demand | 30 | 40 | 50 | 120 |

**Starting solution: the north-west corner rule.** Start at the top-left cell, write the largest amount the supply and demand allow, and skip the row or column that is exhausted. D1→M1 gets 30 (M1 done), D1→M2 gets 20 (D1 done), D2→M2 gets 20 (M2 done), D2→M3 gets 50. The cost is $4 \cdot 30 + 6 \cdot 20 + 3 \cdot 20 + 7 \cdot 50 = 650$. This rule ignores costs entirely; rules such as Vogel's approximation give better starts, but simplex reaches the optimum from any start.

**Improvement with potentials (the MODI method).** Choose row and column potentials such that $u_i + v_j = c_{ij}$ for every used cell; these are the node potentials of the previous section. With $u_1 = 0$, D1M1 gives $v_1 = 4$, D1M2 gives $v_2 = 6$, D2M2 gives $u_2 = -3$ and D2M3 gives $v_3 = 10$. The reduced cost of an unused cell is $c_{ij} - u_i - v_j$: for D1M3 it is $9 - 0 - 10 = -1$, for D2M1 $5 + 3 - 4 = 4$. A negative value says that sending one unit to that cell lowers the cost by 1: D1M3 enters the basis. To keep the balance a loop is formed: $+\theta$ at D1M3, $-\theta$ at D2M3, $+\theta$ at D2M2, $-\theta$ at D1M2. The smallest of the decreasing cells is D1M2 (20), so $\theta = 20$. The new plan is D1M1 = 30, D1M3 = 20, D2M2 = 40, D2M3 = 30 with cost $650 - 20 \cdot 1 = 630$.

The new potentials (taking $u_2 = 0$) are $v_3 = 7$, $v_2 = 3$, $u_1 = 2$, $v_1 = 2$. The reduced costs of the unused cells are $6 - 2 - 3 = 1$ for D1M2 and $5 - 0 - 2 = 3$ for D2M1; neither is negative, so the plan is optimal. Potentials are only determined up to a constant (adding the same number to all $u$ and subtracting it from all $v$ keeps the conditions); solvers may choose a different normalization, but the differences are the same.

If supply exceeds demand, the problem is unbalanced. A **dummy demand point** with zero shipping cost is then added and the surplus supply is "sent" there, meaning it stays in the depot. If demand exceeds supply, a dummy source is added with a penalty cost per unit of unmet demand.

**In short:** the transportation problem is started with the north-west corner or Vogel's rule, the cell with negative reduced cost computed from the potentials enters the basis and is shifted around a loop, and the plan is optimal when no reduced cost is negative.

## The assignment problem and the Hungarian method

The **assignment problem** matches $n$ people to $n$ jobs, each person to exactly one job and each job to exactly one person, at minimum total cost. There are $n!$ possible assignments; with 20 people that is $2.4 \times 10^{18}$, far too many to try. The **Hungarian method**, developed by Harold Kuhn in 1955 on the work of Kőnig and Egerváry, solves it in $O(n^3)$ time.

The idea is this: subtracting the same number from every entry of a row (or column) changes the cost of every assignment by the same amount and does not change the optimal assignment. Zeros are created by subtracting the smallest entries from rows and columns; if $n$ zeros can be chosen in different rows and columns, this zero-cost assignment is optimal. If not, all zeros are covered with the fewest lines, the smallest uncovered entry is subtracted from the uncovered entries and added to the doubly covered ones, and the step is repeated.

Let the times (minutes) for three technicians to fix three faults be $T = \begin{pmatrix} 9 & 4 & 7 \\ 6 & 8 & 5 \\ 7 & 6 & 9 \end{pmatrix}$. The row minima are 4, 5 and 6; subtracting them gives $\begin{pmatrix} 5 & 0 & 3 \\ 1 & 3 & 0 \\ 1 & 0 & 3 \end{pmatrix}$. The column minima are 1, 0 and 0; subtracting 1 from the first column gives $\begin{pmatrix} 4 & 0 & 3 \\ 0 & 3 & 0 \\ 0 & 0 & 3 \end{pmatrix}$. Three zeros can be chosen in different rows and columns: technician 1 to job 2, technician 2 to job 3, technician 3 to job 1. The total time is $4 + 5 + 7 = 16$ minutes.

Duality explains why this number is optimal. The numbers we subtracted ($u = (4, 5, 6)$ for rows, $v = (1, 0, 0)$ for columns) are dual potentials satisfying $u_i + v_j \le c_{ij}$; their sum, $4 + 5 + 6 + 1 = 16$, is a lower bound on every assignment. The assignment found costs exactly this bound, so it is optimal: the Hungarian method is a primal-dual algorithm. The six possible assignments cost 16, 19, 19, 20, 22 and 26; the best really is 16.

**In short:** the assignment problem is solved in $O(n^3)$ by the Hungarian method, which creates zeros by subtracting constants from rows and columns; the subtracted constants are dual potentials, their sum is a lower bound on the optimal cost, and the assignment found meets this bound.

## Maximum flow and minimum cut

The **maximum flow problem** asks for the largest amount of flow that can be sent from a source node $s$ to a sink node $t$ without exceeding arc capacities and while conserving flow at intermediate nodes. Think of the footpaths from a festival site ($S$) to a metro station ($T$); the number of people (hundreds) each path can carry per minute is limited:

| Path | S→A | S→B | A→C | A→D | B→D | D→C | C→T | D→T | B→A |
|---|---|---|---|---|---|---|---|---|---|
| Capacity | 12 | 10 | 6 | 4 | 9 | 3 | 10 | 9 | 2 |

An **s-t cut** splits the nodes into a set $S$ containing $s$ and its complement containing $t$; its **capacity** is the total capacity of arcs leaving $S$. Every unit of flow from $s$ to $t$ must cross the cut at least once, so every flow is at most the capacity of every cut. This is weak duality. The **max-flow min-cut theorem** (Ford and Fulkerson, 1956) says that equality always holds: the largest flow equals the capacity of the smallest cut.

**Residual network and augmenting paths.** Given a flow, the **residual network** keeps two pieces of information for every arc: the spare capacity left on it ($u_{ij} - x_{ij}$, forwards) and the flow that can be taken back ($x_{ij}$, backwards). If the residual network has a path from $s$ to $t$, an **augmenting path**, flow equal to the smallest residual capacity on the path (the bottleneck) can be added. The **Ford-Fulkerson method** repeats this until no augmenting path remains. The version that picks the path with the fewest arcs (via BFS) is the **Edmonds-Karp** algorithm, which finishes in $O(|V| \cdot |E|^2)$ time.

On the festival network Edmonds-Karp makes four augmentations:

| Step | Augmenting path | Bottleneck | Total flow |
|---|---|---|---|
| 1 | S→A→C→T | 6 (A→C) | 6 |
| 2 | S→A→D→T | 4 (A→D) | 10 |
| 3 | S→B→D→T | 5 (left on D→T) | 15 |
| 4 | S→B→D→C→T | 3 (D→C) | 18 |

After the fourth step only A, B and D can be reached from $S$ in the residual network; C and T cannot. The arcs leaving $\{S, A, B, D\}$ are A→C (6), D→C (3) and D→T (9), with total capacity $6 + 3 + 9 = 18$, exactly the flow. This is also the proof of the theorem: when no augmenting path remains, the reachable nodes define a cut, every arc leaving the cut is full and every arc entering it is empty (otherwise there would be residual capacity backwards), so the flow equals the capacity of the cut. The practical consequence: only widening these three paths can speed up the evacuation; widening S→A, for example, gains nothing.

**Why are backward arcs needed?** In a small network let the arcs S→A, S→B, A→B, A→T and B→T all have capacity 1. If S→A→B→T is chosen as the first path, no forward path remains although A→T and S→B are empty: the flow gets stuck at 1. In the residual network, however, the reverse of A→B (that is, B→A) can be used: the path S→B→A→T takes back the flow on A→B, reroutes it to A→T, and the flow rises to 2. Backward arcs let early greedy decisions be undone.

Maximum flow hides inside many problems: bipartite matching (the source connects to every candidate and every job to the sink), image segmentation (a minimum cut between pixels separates the object from the background), project selection and network reliability (how few links must be cut to disconnect two points).

**In short:** maximum flow is found by adding bottleneck amounts along augmenting paths until none remains in the residual network; the nodes then reachable from the source give the minimum cut, whose capacity equals the maximum flow.

## Traveling salesman and vehicle routing

The **traveling salesman problem (TSP)** looks for the shortest tour that visits each of the given points exactly once and returns to the start. It looks very similar to the assignment problem: exactly one arc must leave and exactly one arc must enter every node. The difference is that an assignment solution can consist of separate small cycles (**subtours**), such as 1→2→1 and 3→4→5→3. To get a single tour, **subtour elimination** constraints are needed. The formulation of Dantzig, Fulkerson and Johnson (1954) writes $\sum_{i, j \in S} x_{ij} \le |S| - 1$ for every non-empty set of nodes $S$; there are exponentially many of these constraints but they are very strong, and only violated ones are added as cutting planes. The Miller-Tucker-Zemlin (MTZ) formulation instead gives every node an order variable $u_i$ and writes $u_i - u_j + n\, x_{ij} \le n - 1$; the number of constraints is polynomial but the relaxation is very weak.

**Terms:**
- $x_{ij} \in \{0, 1\}$: whether the tour goes from $i$ directly to $j$.
- $S$: a subset of nodes; the constraint prevents a closed cycle inside $S$.
- $u_i$: in MTZ, the position of node $i$ in the tour; if $x_{ij} = 1$ it forces $u_j \ge u_i + 1$.

TSP is NP-hard, but exact solutions are possible for small instances. The [dynamic programming](#dynamic-programming) algorithm of Held and Karp (1962) tabulates "the shortest path that leaves the start, visits set $S$ and ends at point $k$" and runs in $O(n^2 2^n)$ time; far less than $n!$, but impractical beyond about 30 points. Branch-and-cut solvers such as Concorde have solved instances with tens of thousands of points to optimality. Real applications mostly use heuristics: constructive methods such as **nearest neighbour** give a quick tour, **2-opt** shortens the tour by removing two arcs and uncrossing them, and metaheuristics such as [tabu search](#tabu-search), [simulated annealing](#simulated-annealing) and **guided local search** escape local optima.

The **vehicle routing problem (VRP)** extends TSP to several vehicles: vehicles leaving a depot serve customers, each vehicle has a limited capacity (capacitated VRP), and customers may have time windows (VRPTW). The OR-Tools routing solver models all of these in one framework: cost is given by a callback function, accumulating quantities such as load and time are added as **dimensions**, and a first-solution strategy and a metaheuristic are chosen.

**In short:** the traveling salesman problem is modelled by adding subtour elimination constraints to assignment constraints and is NP-hard; small instances are solved exactly with Held-Karp or branch and cut, large ones with constructive methods, 2-opt and metaheuristics, and vehicle routing is handled in the same framework with capacity and time dimensions.

## Where do sources disagree?

| Topic | Difference | What to do |
|---|---|---|
| Sign of supply | Ahuja, Magnanti and Orlin write $b_i > 0$ at sources (out − in = $b_i$); some books and libraries use the opposite sign (in − out) | Check the sign convention for supply and demand before using a library; in OR-Tools supply is positive and demand negative |
| Sign of the reduced cost | Some sources write $c_{ij} - \pi_i + \pi_j$, others $c_{ij} + \pi_i - \pi_j$; the sign depends on whether the potential is a "price" or a "distance" | Whatever definition is used, check that at the optimum flow passes only through arcs with zero reduced cost |
| Solving the transportation problem | OR textbooks teach north-west corner, Vogel and MODI in detail; modern sources recommend network simplex or a general LP solver | Use MODI to understand by hand and a min-cost-flow solver in practice |
| Complexity of maximum flow | Introductory books give Edmonds-Karp; algorithms books emphasize push-relabel and recent almost-linear-time algorithms | The difference is negligible for small and medium networks; for very large ones make sure the solver uses push-relabel (OR-Tools does) |
| TSP formulation | Some lecture notes teach MTZ as "the standard"; the applied literature recommends DFJ cuts or routing solvers because the MTZ relaxation is very weak | MTZ is fine for small teaching examples; use a dedicated routing solver or a cut-based method for real problems |

**In short:** sources differ on the sign conventions for supply and reduced cost, the method for the transportation problem, the maximum flow algorithm and the TSP formulation; check signs and prefer dedicated solvers for large problems.

## Simulation: maximum flow and minimum cut

The simulation runs the festival evacuation network. You can change the capacity of five paths, choose whether augmenting paths are found by BFS (Edmonds-Karp) or DFS, and raise the number of augmentations step by step. When all augmentations are done, the source side is shown in blue and the minimum cut with red dashed lines.

<!-- sim -->

Things worth trying:

- **Raise the number of augmentations from 0 to 4 step by step:** the flow goes 0 → 6 → 10 → 15 → 18, and each step shows the orange path and its bottleneck. This is the table we made by hand. At the last step the minimum cut consists of A→C, D→C and D→T with capacity 18.
- **Switch the method to DFS:** the same 18 is reached in three augmentations (9 via S→B→D→T, 6 via S→A→C→T, 3 via S→A→D→C→T). The path choice changes the number of augmentations, not the result.
- **Set C→T and D→T to 16:** entering the metro is no longer the bottleneck; the flow rises to 19 and the minimum cut moves to the middle arcs A→C, A→D, B→D ($6 + 4 + 9 = 19$).
- **Go back to the defaults and lower S→A to 6:** the flow drops to 16 and the minimum cut is the exit of the festival site (S→A and S→B, $6 + 10$). At this setting the third augmenting path is S→B→A→D→C→T and uses the B→A path.
- **Raise S→A to 12 and A→C to 12:** the flow becomes 19 and the cut moves to the metro entrances (C→T and D→T, $10 + 9$). Which path should be widened depends on where the minimum cut lies.

**In short:** the maximum flow always equals the capacity of the minimum cut; as capacities change, the bottleneck moves to different parts of the network, and only widening arcs in the cut increases the flow.

## In Python

The code has five steps. The first solves the transportation problem with GLOP, shows that the solution is automatically integer and that the dual values are potentials, and repeats the problem with OR-Tools' minimum cost flow solver. The second solves the assignment problem and compares it with all permutations. The third finds the maximum flow and minimum cut of the festival network. The fourth solves a 12-point traveling salesman problem with OR-Tools and verifies it against the exact result of Held-Karp dynamic programming, and compares nearest neighbour, local improvement and guided local search on 60 points. The fifth solves a capacitated vehicle routing problem with three vehicles.

```python
import numpy as np, pandas as pd, itertools
from scipy.optimize import linear_sum_assignment
from ortools.linear_solver import pywraplp
from ortools.graph.python import max_flow, min_cost_flow
from ortools.constraint_solver import pywrapcp, routing_enums_pb2

# 1) Transportation problem: 2 depots, 3 markets. The GLOP solution is integer, the dual values are node potentials
cost = np.array([[4, 6, 9], [5, 3, 7]]); supply = [50, 70]; demand = [30, 40, 50]
s = pywraplp.Solver.CreateSolver("GLOP")
x = [[s.NumVar(0, s.infinity(), "") for j in range(3)] for i in range(2)]
ks = [s.Add(sum(x[i][j] for j in range(3)) == supply[i]) for i in range(2)]
kd = [s.Add(sum(x[i][j] for i in range(2)) == demand[j]) for j in range(3)]
s.Minimize(sum(cost[i][j]*x[i][j] for i in range(2) for j in range(3))); s.Solve()
print(pd.DataFrame([[x[i][j].solution_value() for j in range(3)] for i in range(2)], index=["Depot1", "Depot2"], columns=["M1", "M2", "M3"]))
print("cost:", s.Objective().Value(), "| potentials u:", [k.dual_value() for k in ks], "v:", [k.dual_value() for k in kd])

# The same problem as a minimum cost flow (OR-Tools network solver)
mcf = min_cost_flow.SimpleMinCostFlow()
for i in range(2):
    for j in range(3): mcf.add_arc_with_capacity_and_unit_cost(i, 2 + j, 1000, int(cost[i][j]))
for i in range(2): mcf.set_node_supply(i, supply[i])
for j in range(3): mcf.set_node_supply(2 + j, -demand[j])
mcf.solve(); print("min cost flow cost:", mcf.optimal_cost())

# 2) Assignment problem: 3 technicians, 3 faults (minutes)
T = np.array([[9, 4, 7], [6, 8, 5], [7, 6, 9]])
r, c = linear_sum_assignment(T)
print("assignment:", [f"T{i+1}->Job{j+1}" for i, j in zip(r, c)], "total:", T[r, c].sum(),
      "| all permutations:", sorted(sum(T[i, p[i]] for i in range(3)) for p in itertools.permutations(range(3))))

# 3) Maximum flow and minimum cut: evacuating a festival site to the metro (hundred people/minute)
names = "SABCDT"; edges = [("S", "A", 12), ("S", "B", 10), ("A", "C", 6), ("A", "D", 4), ("B", "D", 9),
                           ("D", "C", 3), ("C", "T", 10), ("D", "T", 9), ("B", "A", 2)]
mf = max_flow.SimpleMaxFlow()
for u, v, k in edges: mf.add_arc_with_capacity(names.index(u), names.index(v), k)
mf.solve(0, 5)
source_side = {names[i] for i in mf.get_source_side_min_cut()}
cut = [(u, v, k) for u, v, k in edges if u in source_side and v not in source_side]
print("maximum flow:", mf.optimal_flow(), "| source side:", sorted(source_side), "| cut edges:", cut, "total:", sum(k for *_, k in cut))

# 4) Traveling salesman: 12 points. OR-Tools routing solver and Held-Karp dynamic programming
rng = np.random.default_rng(11); P = rng.random((12, 2)) * 100
D = np.round(np.linalg.norm(P[:, None] - P[None], axis=2)).astype(int)
def route(D, vehicles=1, demand=None, capacity=None, metaheuristic=True):
    mgr = pywrapcp.RoutingIndexManager(len(D), vehicles, 0); model = pywrapcp.RoutingModel(mgr)
    cb = model.RegisterTransitCallback(lambda a, b: int(D[mgr.IndexToNode(a)][mgr.IndexToNode(b)]))
    model.SetArcCostEvaluatorOfAllVehicles(cb)
    if demand is not None:
        tc = model.RegisterUnaryTransitCallback(lambda a: int(demand[mgr.IndexToNode(a)]))
        model.AddDimensionWithVehicleCapacity(tc, 0, [capacity]*vehicles, True, "load")
    p = pywrapcp.DefaultRoutingSearchParameters()
    p.first_solution_strategy = routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
    if metaheuristic:
        p.local_search_metaheuristic = routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
        p.time_limit.seconds = 2
    sol = model.SolveWithParameters(p); tours = []
    for v in range(vehicles):
        i, tour = model.Start(v), []
        while not model.IsEnd(i): tour.append(mgr.IndexToNode(i)); i = sol.Value(model.NextVar(i))
        tours.append(tour)
    return sol.ObjectiveValue(), tours
def held_karp(D):
    n = len(D); C = {(1 << k, k): D[0][k] for k in range(1, n)}
    for size in range(2, n):
        for sub in itertools.combinations(range(1, n), size):
            m = sum(1 << k for k in sub)
            for k in sub: C[(m, k)] = min(C[(m ^ (1 << k), j)] + D[j][k] for j in sub if j != k)
    full = (1 << n) - 2
    return min(C[(full, k)] + D[k][0] for k in range(1, n))
print("12 points: OR-Tools (guided local search):", route(D)[0], "| Held-Karp exact optimum:", held_karp(D))
P60 = np.random.default_rng(5).random((60, 2)) * 100
D60 = np.round(np.linalg.norm(P60[:, None] - P60[None], axis=2)).astype(int)
def nearest_neighbour(D):
    tour, seen = [0], {0}
    while len(tour) < len(D):
        last = tour[-1]; j = min((k for k in range(len(D)) if k not in seen), key=lambda k: D[last][k])
        tour.append(j); seen.add(j)
    return sum(D[tour[i]][tour[(i + 1) % len(D)]] for i in range(len(D)))
first, local, best = nearest_neighbour(D60), route(D60, metaheuristic=False)[0], route(D60)[0]
print(f"60 points: nearest neighbour {first}, + local improvement {local}, + guided local search (2 s) {best}")

# 5) Capacitated vehicle routing: depot 0, 11 customers, 3 vehicles x 15 parcels
demand_v = [0, 4, 3, 5, 2, 6, 3, 4, 2, 5, 3, 4]
value, tours = route(D, vehicles=3, demand=demand_v, capacity=15)
for t in tours: print("vehicle tour:", t + [0], "load:", sum(demand_v[i] for i in t))
print("total distance:", value)
```

Output:

```
          M1    M2    M3
Depot1  30.0   0.0  20.0
Depot2   0.0  40.0  30.0
cost: 630.0 | potentials u: [0.0, -2.0] v: [4.0, 5.0, 9.0]
min cost flow cost: 630
assignment: ['T1->Job2', 'T2->Job3', 'T3->Job1'] total: 16 | all permutations: [np.int64(16), np.int64(19), np.int64(19), np.int64(20), np.int64(22), np.int64(26)]
maximum flow: 18 | source side: ['A', 'B', 'D', 'S'] | cut edges: [('A', 'C', 6), ('D', 'C', 3), ('D', 'T', 9)] total: 18
12 points: OR-Tools (guided local search): 342 | Held-Karp exact optimum: 342
60 points: nearest neighbour 787, + local improvement 651, + guided local search (2 s) 649
vehicle tour: [0, 3, 1, 10, 6, 0] load: 15
vehicle tour: [0, 5, 2, 7, 0] load: 13
vehicle tour: [0, 11, 8, 9, 4, 0] load: 13
total distance: 506
```

Reading the results: GLOP's transportation solution is the plan we found by hand, and the values are integers even though we wrote no integrality constraint: total unimodularity at work. The cost is 630. The potentials returned by the solver ($u = (0, -2)$, $v = (4, 5, 9)$) look different from ours ($u = (2, 0)$, $v = (2, 3, 7)$), but each set is obtained from the other by adding a constant, and both satisfy $u_i + v_j = c_{ij}$ in every used cell. The minimum cost flow solver also gives 630.

In the assignment problem technician 1 goes to job 2, technician 2 to job 3 and technician 3 to job 1, for a total of 16 minutes. The list of all six permutations confirms that 16 really is the smallest value; the dual bound from the Hungarian method by hand is also 16.

The maximum flow is 18. The source side is $\{S, A, B, D\}$ and the cut edges are A→C, D→C and D→T, again with total capacity 18. The cut found by the solver is the same as the reachable set at the end of our hand-made augmentations.

For the 12-point traveling salesman instance, the 342-long tour found by OR-Tools equals the optimum computed exactly by Held-Karp dynamic programming; this proves the heuristic found the optimum at this size. On 60 points the nearest-neighbour tour is 787; OR-Tools' default local improvement (2-opt-like moves) cuts it to 651, about 17% shorter, and 2 seconds of guided local search bring it to 649. The biggest gain comes from moving from a constructive method to local search; the metaheuristic collects the last percentages.

In the vehicle routing example three vehicles serve 11 customers; their loads of 15, 13 and 13 parcels are within the capacity of 15, and the total distance is 506. The distance above the single-vehicle tour (342) is the price of the capacity constraint: every vehicle must return to the depot.

**In short:** the code shows that network problems give integer solutions through linear programming by themselves, that potentials are determined up to a constant, that the maximum flow equals the minimum cut, that the routing solver reaches the exact optimum on a small TSP, and how capacity raises routing cost.

## Common problems and how to fix them

**The transportation model is infeasible.** Total supply is not equal to total demand and the constraints were written as equalities. If supply is larger, add a dummy demand point with zero cost; if demand is larger, add a dummy source with a penalty per unit of unmet demand, or write the supply constraints as $\le$.

**The flow solution is fractional.** The model is not a pure network model: a side constraint (two products sharing a truck, or a budget, for example) has broken total unimodularity. If the side constraint is really needed, use integer variables ([integer programming](#integer-programming)) or move it into the objective with Lagrangian relaxation and keep the network structure.

**OR-Tools' network solvers reject fractional costs or capacities.** `SimpleMinCostFlow` and `SimpleMaxFlow` work with integers. Scale the values by a common factor (say 100) to make them integers, and watch for rounding errors when dividing the result back.

**The maximum flow is lower than expected and it is unclear why.** Print the minimum cut: the full arcs leaving the source side show the bottleneck. Consider capacity increases only for these arcs; widening any other path does not increase the flow.

**The traveling salesman model produces subtours.** Only the "one arc in, one arc out per node" constraints were written. Add DFJ subtour constraints as they are violated, use MTZ order variables, or better, use tools that model the tour directly, such as the OR-Tools routing solver or CP-SAT's `AddCircuit` constraint.

**The routing solver gives poor or different results on each run.** Time-limited metaheuristics may not be deterministic and the time may not be enough. Increase the time limit, change the first-solution strategy (`SAVINGS` instead of `PATH_CHEAPEST_ARC`, for example), keep precision when scaling distances to integers (rounding to kilometres instead of metres makes short trips equal), and compare results across a few seeds.

**In short:** add a dummy node for unbalanced transportation, handle side constraints separately when flows become fractional, scale values to integers for network solvers, look at the minimum cut when flow is low, prevent subtours with proper constraints or a routing solver, and check metaheuristic results with more time and several seeds.

## Test yourself

<details><summary>1. In a transportation problem the potentials of the used cells are $u = (0, 4)$ and $v = (3, 2, 6)$. The unused cell D1M2 costs 1. Is this plan optimal?</summary>

The reduced cost is $c_{12} - u_1 - v_2 = 1 - 0 - 2 = -1 < 0$. Sending one unit to D1M2 lowers the cost by 1; the plan is not optimal and D1M2 should enter the basis.
</details>

<details><summary>2. In the Hungarian method the numbers subtracted from the rows add up to 31 and those subtracted from the columns to 6. What is the true cost of the zero-cost assignment found?</summary>

The constants subtracted from rows and columns reduce the cost of every assignment by the same amount; the total reduction is $31 + 6 = 37$. The true cost of the zero-cost assignment is 37, which is also the dual lower bound, so it is optimal.
</details>

<details><summary>3. An s-t cut in a network has capacity 25. A flow of value 25 has been found. What can you say?</summary>

Every flow is at most the capacity of every cut, so the flow of value 25 is a maximum flow and the cut of capacity 25 is a minimum cut. Each proves the optimality of the other.
</details>

<details><summary>4. Why does the linear relaxation of the assignment problem never give a fractional solution, while the relaxation of the traveling salesman problem built from assignment constraints is not enough?</summary>

The assignment constraint matrix is totally unimodular and every corner is an integer assignment. In TSP these constraints also give integer solutions, but an integer assignment can consist of several separate cycles; requiring a single tour needs subtour constraints, and these destroy total unimodularity.
</details>

<details><summary>5. A company wants to assign 50 candidates to 50 positions, each candidate to at most one position and each position to exactly one candidate, using only suitable pairings. How do you find how many pairings can be made?</summary>

Build arcs of capacity 1 from the source to every candidate, from every candidate to the positions they suit, and from every position to the sink. The maximum flow is the largest number of pairings; thanks to total unimodularity the flow is integer and gives the pairings directly.
</details>

<details><summary>6. About how many subproblems does Held-Karp solve for a 20-point TSP? Compare with brute force.</summary>

The subproblems are (set, last point) pairs: about $2^{19} \times 19 \approx 10^7$ states, each trying 19 predecessors, about $1.9 \times 10^8$ operations in total. Brute force tries $19!/2 \approx 6 \times 10^{16}$ tours. Dynamic programming is hundreds of millions of times faster, but still exponential.
</details>

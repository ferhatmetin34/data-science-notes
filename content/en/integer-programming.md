## Why does this topic exist?

In [linear programming](#linear-programming) the variables could take fractional values. Most real decisions are indivisible: a warehouse is either opened or not, an aircraft is either assigned to a route or not, you cannot buy 2.4 buses. **Integer programming (IP)** covers linear optimization problems in which all or some of the variables must be integers. If all variables are integers it is pure integer programming; if some are continuous and some integer it is **mixed-integer programming (MIP or MILP)**. Variables that can only be 0 or 1 are called **binary variables**, and they are the language for modelling yes/no decisions.

The integrality requirement looks like a small addition but it changes the nature of the problem. The feasible set is no longer a polyhedron but scattered points inside one, and it is not convex; the "local is global" guarantee of [convex optimization](#convex-opt) disappears. General integer programming is NP-hard: no known algorithm solves every instance in time polynomial in its size. Even so, modern solvers (Gurobi, CPLEX, SCIP, HiGHS and the CP-SAT solver in OR-Tools) solve real problems with thousands, sometimes millions, of variables in minutes. The secret is three ideas: **bounds** from the linear relaxation, the **branch-and-bound** tree that splits the search space, and **cutting planes** that push the relaxation towards the integer points. This page builds these three ideas on an example solved by hand, shows why formulation matters so much, and solves knapsack, facility location and shift scheduling examples with OR-Tools.

**In short:** integer programming models indivisible and yes/no decisions; the problem is NP-hard, but bounds from the linear relaxation, the branch-and-bound tree and cutting planes make large instances solvable in practice.

## Modelling yes/no decisions

Binary variables let us write with linear constraints many structures that linear programming cannot express. The most common patterns are:

- **Fixed charge:** a machine pays a 500 TL set-up cost if it runs, plus 3 TL per unit. Let the production be $x$ and the on/off state of the machine $y \in \{0, 1\}$. The cost is $500y + 3x$ and the constraint $x \le M y$ says "if the machine is off, production is zero". $M$ is the largest possible production (the capacity).
- **Either-or:** if at least one of two constraints must hold, write $a^\top x \le b_1 + M(1 - z)$ and $d^\top x \le b_2 + M z$. $z = 1$ enforces the first, $z = 0$ the second; the other is switched off by the large $M$.
- **Logical conditions:** "if project A is chosen, B must be too" is $y_A \le y_B$; "at most two of three projects" is $y_1 + y_2 + y_3 \le 2$; "A or B but not both" is $y_A + y_B = 1$.
- **Assignment and selection:** every task goes to exactly one person: $\sum_i x_{ij} = 1$. Every person takes at most one task: $\sum_j x_{ij} \le 1$.

**Terms:**
- $y, z$: binary decision variables; 1 means "yes", 0 means "no".
- $M$: the "big M" constant; a number large enough to switch the constraint off but no larger than necessary. As we will see, an unnecessarily large $M$ weakens the relaxation.

**In short:** binary variables let us write fixed costs, "either this or that" constraints, logical relations and assignments as linear constraints; big-M constants should be chosen as small as the model allows.

## Why is rounding not enough?

The first idea that comes to mind is to solve the linear relaxation (the problem with integrality dropped) and round the result. An example shows why this is not enough. A municipality is buying standard ($x_1$) and articulated ($x_2$) buses. A standard bus carries 500 passengers a day and an articulated one 800 (5 and 8 in units of a hundred). The budget constraint is $3x_1 + 5x_2 \le 19$ (million TL) and the weekly hours of the maintenance team give $4x_1 + 3x_2 \le 17$:

$$\max\; 5x_1 + 8x_2 \quad \text{subject to} \quad 3x_1 + 5x_2 \le 19,\;\; 4x_1 + 3x_2 \le 17,\;\; x_1, x_2 \in \{0, 1, 2, \dots\}$$

The linear relaxation is solved at the intersection of the two constraints: $x = (28/11,\, 25/11) \approx (2.55,\, 2.27)$ with value $340/11 \approx 30.91$. The nearest integer point is $(3,\, 2)$, but its maintenance hours are $12 + 6 = 18 > 17$, so it is infeasible. Rounding down gives $(2,\, 2)$: feasible, but worth only 26. The true optimum is $(1,\, 3)$ with value 29; it is not adjacent to any rounded point. The relative difference, $(30.91 - 29)/30.91 \approx 6.2\%$, is the **integrality gap** of this instance.

If rounding misleads even with two variables, things are much worse with hundreds of binary variables: whether a fractional "open the warehouse" variable at 0.5 is rounded to 0 or to 1 changes feasibility and cost completely. The real value of the linear relaxation is not as a starting point for rounding but as a **bound**: the integer optimum cannot be better than the relaxation value ($z_{IP} \le z_{LP}$ when maximizing), because the relaxation contains every integer point.

**In short:** rounding the linear relaxation can give an infeasible or poor solution; the real job of the relaxation is to give an upper bound (a lower bound when minimizing) on the integer optimum.

## Branch and bound

**Branch and bound** is an exact algorithm that splits the feasible set into smaller pieces (branching) and uses the bound from the relaxation of each piece to decide whether the piece is still promising (bounding). The idea, proposed by Land and Doig in 1960, is the backbone of every MIP solver today.

The algorithm works as follows. At the root the linear relaxation is solved. If its solution is integer, we are done. Otherwise a fractional variable, say $x_j = 2.55$, is chosen and the problem is split in two: one branch adds $x_j \le 2$, the other $x_j \ge 3$. No integer solution is lost, since there is no integer between 2 and 3; but the fractional solution is excluded from both branches. At each new node the relaxation is solved again, and a node is **pruned** in one of three cases:

- **Infeasibility:** the relaxation of the node is infeasible, so its branch contains no solution.
- **Bound:** the relaxation value of the node is no better than the best integer solution found so far (the **incumbent**), so no better solution can come from its branch.
- **Integrality:** the solution of the relaxation is already integer, so the best of this branch has been found; if it beats the incumbent it replaces it.

Let us solve the bus example with depth-first search (always the "≤" branch first):

```mermaid
flowchart TD
    N1["1: x=(2.55, 2.27), z=30.91"] -- "x1 ≤ 2" --> N2["2: x=(2, 2.6), z=30.80"]
    N1 -- "x1 ≥ 3" --> N9["9: z=28.33, pruned (bound)"]
    N2 -- "x2 ≤ 2" --> N3["3: x=(2, 2), z=26, integer"]
    N2 -- "x2 ≥ 3" --> N4["4: x=(1.33, 3), z=30.67"]
    N4 -- "x1 ≤ 1" --> N5["5: x=(1, 3.2), z=30.60"]
    N4 -- "x1 ≥ 2" --> N8["8: infeasible"]
    N5 -- "x2 ≤ 3" --> N6["6: x=(1, 3), z=29, integer, optimal"]
    N5 -- "x2 ≥ 4" --> N7["7: infeasible"]
```

Let us follow the steps. The root solution is $(2.55,\, 2.27)$; $x_1$ is the most fractional variable and we branch into $x_1 \le 2$ and $x_1 \ge 3$. At node 2, with $x_1$ fixed at 2, the budget allows $x_2 = 13/5 = 2.6$; we branch on $x_2$. Node 3 gives the first integer solution: $(2,\, 2)$ with value 26. This is now the incumbent, and since 26 is below 30.91 the search goes on. At node 4, with $x_2 \ge 3$, the budget constraint gives $3x_1 + 15 \le 19$, that is $x_1 \le 4/3 \approx 1.33$; this is tighter than the 2 the maintenance constraint allows, and we branch again. Node 6 finds the solution $(1,\, 3)$ with value 29 and the incumbent is updated. Nodes 7 and 8 are infeasible. Finally, node 9 ($x_1 \ge 3$) has relaxation value 28.33; it cannot beat 29, so it is pruned without looking inside it. In total 9 linear programs were solved and $(1,\, 3)$ was **proved** optimal. The proof is that every leaf of the tree closed as infeasible, integer, or with a bound below 29.

Two choices drive the speed of solvers. **Node selection:** depth-first search reaches integer solutions quickly and uses little memory; **best-bound-first** search always processes the open node with the highest bound and tries to minimize the total number of nodes. Practical solvers mix the two. **Branching variable selection:** choosing the most fractional variable is simple but works poorly; **strong branching** tentatively solves both branches of the candidates and picks the one that improves the bound most, while **pseudocost** branching uses the average improvement learned from past branchings.

While solving, a solver reports two numbers: the value of the incumbent and the best bound over the open nodes. Their relative difference is the **MIP gap**. When the gap reaches zero, the solution is proved optimal; in practice large problems are often stopped at a 1% or 0.1% gap. This is something heuristics cannot give: a guarantee of how far the solution found can be from the optimum at most.

**In short:** branch and bound splits the feasible set by branching a fractional variable in two, takes a bound from the relaxation at each node and prunes nodes that are infeasible, integer or unable to beat the incumbent; in the end it gives both the optimal solution and a proof of its optimality.

## Cutting planes and the convex hull

The **convex hull** of the integer points is the smallest convex set containing all of them. The convex hull is a polyhedron, and a linear program over it gives the integer optimum directly, because its corners are integer points. The trouble is that we do not know the inequalities that define it, and there are usually exponentially many of them. The **cutting plane** method approaches the hull step by step: it finds a new linear inequality (a **valid inequality**) that cuts off the fractional solution of the relaxation but no integer point, adds it to the problem and solves the relaxation again.

Ralph Gomory showed in 1958 how to generate such inequalities systematically from the simplex tableau. A row of the tableau has the form $x_B + \sum_j \bar{a}_j x_j = \bar{b}$ with fractional $\bar{b}$. Split each number into its integer and fractional parts: $\bar{a}_j = \lfloor \bar{a}_j \rfloor + f_j$, $\bar{b} = \lfloor \bar{b} \rfloor + f_0$. In an integer solution the integer parts on the left give an integer; therefore $\sum_j f_j x_j$ must equal one of $f_0$, $f_0 + 1$, ..., and is at least $f_0$. This gives the **Gomory cut**:

$$\sum_j f_j\, x_j \ge f_0$$

**Terms:**
- $f_j$: the fractional part of the coefficient of the $j$-th nonbasic variable in the tableau row ($0 \le f_j < 1$).
- $f_0$: the fractional part of the right-hand side.
- In the current relaxation solution all nonbasic variables are zero, the left side is 0 and $0 \ge f_0 > 0$ fails: the cut excludes this solution.

In the root tableau of the bus example the $x_1$ row is $x_1 - \frac{3}{11}s_1 + \frac{5}{11}s_2 = \frac{28}{11}$ ($s_1, s_2$ are the budget and maintenance slacks). The fractional parts are $f_{s_1} = 8/11$ (since $-3/11 = -1 + 8/11$), $f_{s_2} = 5/11$ and $f_0 = 6/11$. The cut is $\frac{8}{11}s_1 + \frac{5}{11}s_2 \ge \frac{6}{11}$, that is $8s_1 + 5s_2 \ge 6$. Substituting the slacks ($s_1 = 19 - 3x_1 - 5x_2$, $s_2 = 17 - 4x_1 - 3x_2$) turns it into $44x_1 + 55x_2 \le 231$, which simplifies to $4x_1 + 5x_2 \le 21$. At the root solution $4 \cdot 2.55 + 5 \cdot 2.27 = 21.5 > 21$, so it is cut off; all feasible integer points satisfy the constraint (for example $(1,\, 3)$: 19; $(2,\, 2)$: 18; $(4,\, 0)$: 16). With the cut added the relaxation value drops from 30.91 to 30.80. A single cut does not finish the job but it tightens the bound; modern solvers add cuts at every node of the branch-and-bound tree (**branch and cut**) and use families such as cover, flow cover and mixed-integer rounding cuts besides Gomory cuts.

**In short:** a linear program over the convex hull of the integer points gives the integer optimum; cutting planes approach the hull with valid inequalities that exclude the fractional solution, and Gomory cuts come from the fractional parts of the simplex tableau.

## Why does the formulation matter so much?

The same integer problem can be written with many different sets of linear constraints, all of which accept exactly the same integer points. Their linear relaxations differ, though: the formulation whose relaxation is closer to the convex hull is **stronger**, gives a tighter bound and shrinks the branch-and-bound tree. This is the essence of good modelling in integer programming.

The **facility location** problem shows it clearly. Let opening a depot at candidate $i$ cost $f_i$, and serving customer $j$ from depot $i$ cost $c_{ij}$. $y_i \in \{0, 1\}$ is the decision to open the depot, and $x_{ij} \in [0, 1]$ is the share of customer $j$'s demand served from depot $i$. Every customer's demand must be met: $\sum_i x_{ij} = 1$. A closed depot cannot serve anyone, and this can be written in two ways:

$$\text{weak: } \sum_{j=1}^{n} x_{ij} \le n\, y_i \qquad\qquad \text{strong: } x_{ij} \le y_i \;\; \text{for every } j$$

**Terms:**
- $n$: the number of customers.
- Weak formulation: one constraint per depot; when $y_i = 0$ it forces all $x_{ij}$ to zero.
- Strong formulation: one constraint per depot-customer pair; at integer points it says the same as the weak one.

For binary $y_i$ the two formulations are equivalent. In the relaxation, however, $y_i$ can be fractional, and in the weak formulation a tiny value such as $y_i = 1/n$ is enough to serve the whole demand of one customer: the relaxation pays only $1/n$ of the fixed cost. In the strong formulation $x_{ij} \le y_i$, so serving a customer fully requires $y_i = 1$. In an instance with 8 candidate depots and 30 customers (code below) the integer optimum is 557; the relaxation of the weak formulation gives a poor bound of 340, while the relaxation of the strong formulation gives 557 directly, the integer optimum. The strong formulation has more constraints, but it leaves far less work for branch and bound.

In the extreme case a formulation is so strong that every corner of its relaxation is already integer. If every square submatrix of the constraint matrix has determinant 0, +1 or −1, the matrix is **totally unimodular**, and with an integer right-hand side every basic solution of the linear program is integer (this follows from Cramer's rule: $x_B = B^{-1}b$ with $\det B = \pm 1$). The matrices of [network problems](#network-opt) such as assignment, transportation and shortest path have this property; that is why they are solved with linear programming even though they are integer problems.

The Lagrangian relaxation from the [convex optimization page](#convex-opt) is another source of bounds. Hard constraints are moved into the objective with prices, the remaining easy problem (often small separable subproblems) is solved, and the dual problem looks for the best bound. This bound is never worse than the linear relaxation and sometimes better; it is used as the bounding engine of branch and bound in large scheduling and routing problems.

**In short:** formulations of the same integer problem differ in the tightness of their relaxations; a strong formulation lies close to the convex hull, improves the bound and shortens the search, and for totally unimodular matrices the relaxation already yields integer solutions.

## Constraint programming and CP-SAT

MIP solvers rest on the linear relaxation. **Constraint programming (CP)** takes another route: it keeps the set of possible values of each variable (its **domain**) and narrows these domains by reasoning with the constraints (**constraint propagation**). For example, if $x + y \le 5$ and $x \ge 3$ are known, $y \le 2$ follows at once. When propagation stops, a variable is given a value and the search continues; if a contradiction is found it backtracks. **Global constraints** such as all-different, circuit and no-overlap of intervals have dedicated propagation algorithms and are much stronger than linear models in scheduling problems.

The **CP-SAT** solver in OR-Tools combines constraint programming with the techniques of modern **SAT** (propositional satisfiability) solvers: when it hits a contradiction it records the reason as a new constraint (a **learned clause**) and never falls into the same trap again. On top of this it adds linear relaxation bounds, heuristics such as large neighbourhood search, and several strategies searching in parallel on multiple cores. The result is a very strong solver, especially for scheduling, assignment and sequencing problems rich in binary variables and logical constraints. CP-SAT works only with integers; fractional coefficients must be scaled to integers.

Which tool to choose depends on the structure of the problem. When continuous variables and a linear cost structure dominate (production plans, flows, blending), MIP solvers (SCIP, HiGHS, Gurobi) are usually better. When logical and combinatorial constraints dominate (shift rules, sequencing, "these two cannot be on the same day"), CP-SAT is often faster. Trying the same problem with both, especially at scale, is common practice.

**In short:** constraint programming searches by narrowing domains through propagation; CP-SAT combines it with the conflict learning of SAT solvers, linear bounds and parallel search, and is especially strong on scheduling problems full of logical constraints.

## Where do sources disagree?

| Topic | Difference | What to do |
|---|---|---|
| "Integrality gap" and "MIP gap" | Some sources define the integrality gap as the ratio of relaxation to integer optimum ($z_{LP}/z_{IP}$), others as the relative difference; solvers' MIP gap is the difference between the current best bound and the incumbent, with different denominators per solver | Check which value is used as the denominator of a reported percentage; when comparing solvers, report the absolute difference too |
| Choosing big M | Introductory books treat M as "a sufficiently large number"; Wolsey and solver guides stress that M weakens the relaxation and causes numerical trouble | Compute M from the true bound of the constraint; use indicator constraints or stronger formulations where possible |
| Node selection in branch and bound | Textbooks mostly teach depth-first or best-bound; solvers use mixtures of best estimate, diving and backtracking | Pick a simple rule by hand; before changing solver defaults, check whether the trouble is in the bound or in the incumbent |
| Value of Gomory cuts | Older sources consider Gomory cuts useless in practice (slow convergence, numerical trouble); work from the 1990s (Balas and colleagues) showed they are very effective inside branch and cut | Judge cuts together with branch and bound, not on their own |
| CP or MIP? | The CP community emphasises CP's advantage in scheduling, the MIP community MIP's advantage when linear structure dominates | Both can be right; try both solvers on a small instance |

**In short:** sources differ on gap definitions, the treatment of big M, node selection, the value of cuts and the relative strength of CP and MIP; define measures explicitly and compare with small experiments.

## Simulation: the branch-and-bound tree

The simulation runs the bus problem. You can change the value of the two bus types, the budget and the maintenance hours, and choose the node selection order and the branching variable rule. The upper chart shows each node's relaxation solution with its number; the lower chart draws the branch-and-bound tree.

<!-- sim -->

Things worth trying:

- **Default setting:** the relaxation bound is 30.91 and the integer optimum is $(1,\, 3)$ with value 29. Rounding down gives $(2,\, 2)$, worth only 26. The tree has 9 nodes and the same structure as the tree we drew by hand; the numbers in the simulation give the order in which nodes were created.
- **Set the budget to 18 and the maintenance hours to 18:** depth-first search solves 11 linear programs, best-bound-first 7. Best-bound search handles branches with good bounds first and prunes the poor ones without entering them.
- **Set the budget to 12 and the maintenance hours to 14:** the best plan is $(2,\, 1)$ worth 18; rounding the relaxation down gives $(3,\, 0)$ worth 15. The integrality gap is 9.2% and depth-first search opens 13 nodes.
- **Set the budget to 30 and the maintenance hours to 30:** the relaxation is already very close to an integer, the gap is 0.2% and the tree has only 3 nodes. The smaller the integrality gap, the easier the search; this is where the value of a strong formulation comes from.
- **Set the values to $c_1 = 9$, $c_2 = 4$:** the standard bus becomes much more valuable, the best plan becomes $(4,\, 0)$, and this time rounding down happens to give the optimum.

**In short:** the size of the branch-and-bound tree depends on the integrality gap and the node selection order; best-bound-first usually opens fewer nodes, and the tree shrinks as the relaxation approaches the integer optimum.

## In Python

The code has five steps. The first solves the bus problem in a hand-written branch-and-bound loop with SciPy's linear programming solver and prints every node. The second measures how much the Gomory cut tightens the root bound. The third chooses the parcels a drone carries (a knapsack problem) with CP-SAT and compares the result with a greedy method and the linear relaxation. The fourth solves facility location with SCIP and compares the relaxation bounds of the weak and the strong formulation. The fifth builds a one-week shift roster for five nurses with CP-SAT.

```python
import numpy as np, pandas as pd, math
from scipy.optimize import linprog
from ortools.linear_solver import pywraplp
from ortools.sat.python import cp_model

# 1) Branch and bound by hand: a municipality buying buses. max 5x1 + 8x2, 3x1 + 5x2 <= 19, 4x1 + 3x2 <= 17
c = np.array([5, 8.]); A = np.array([[3, 5], [4, 3.]]); b = np.array([19, 17.])
def lp(lo, hi, A=A, b=b):
    r = linprog(-c, A_ub=A, b_ub=b, bounds=list(zip(lo, hi)), method="highs")
    return (r.x, -r.fun) if r.status == 0 else (None, None)
best, stack, nodes = (None, -np.inf), [([0, 0], [None, None], "root")], 0
while stack:
    lo, hi, name = stack.pop(); x, z = lp(lo, hi); nodes += 1
    if x is None: print(f"{name:32s} infeasible"); continue
    if z <= best[1] + 1e-9: print(f"{name:32s} z={z:.3f}  pruned: bound not better than {best[1]:.0f}"); continue
    frac = np.abs(x - np.round(x))
    if frac.max() < 1e-6: best = (x.round(), z); print(f"{name:32s} x={x.round(3)} z={z:.3f}  integer, new best"); continue
    j = int(np.argmax(frac)); v = x[j]
    print(f"{name:32s} x={x.round(3)} z={z:.3f}  branch on x{j+1}")
    u = list(hi); u[j] = math.floor(v); a = list(lo); a[j] = math.ceil(v)
    stack.append((a, hi, name + f" x{j+1}>={math.ceil(v)}")); stack.append((lo, u, name + f" x{j+1}<={math.floor(v)}"))
print("best:", best, "LPs solved:", nodes)

# 2) The Gomory cut 4x1 + 5x2 <= 21 tightens the root relaxation
x, z = lp([0, 0], [None, None], A=np.vstack([A, [4, 5]]), b=np.append(b, 21))
print(f"LP after the cut: x={x.round(3)} z={z:.3f} (30.909 before the cut)")

# 3) Knapsack with CP-SAT: a drone carrying 5 kg, parcels (weight in units of 100 g, value)
weight = [12, 7, 11, 8, 9, 15, 6, 10]; value = [24, 13, 23, 15, 16, 28, 9, 17]
m = cp_model.CpModel(); s = [m.NewBoolVar(f"p{i}") for i in range(8)]
m.Add(sum(weight[i]*s[i] for i in range(8)) <= 50); m.Maximize(sum(value[i]*s[i] for i in range(8)))
sv = cp_model.CpSolver(); sv.Solve(m)
chosen = [i for i in range(8) if sv.Value(s[i])]
ratio = sorted(range(8), key=lambda i: -value[i]/weight[i]); left, greedy = 50, 0
for i in ratio:
    if weight[i] <= left: left -= weight[i]; greedy += value[i]
print("CP-SAT choice:", chosen, "value:", sv.ObjectiveValue(), "| ratio greedy:", greedy,
      "| LP relaxation:", round(linprog(-np.array(value), A_ub=[weight], b_ub=[50], bounds=[(0, 1)]*8).fun * -1, 2))

# 4) Facility location: LP bound of the weak and the strong formulation
rng = np.random.default_rng(3); nF, nC = 8, 30
fixed = rng.integers(80, 160, nF); fx, cx = rng.random((nF, 2))*10, rng.random((nC, 2))*10
cost = np.round(np.linalg.norm(fx[:, None] - cx[None], axis=2)*4).astype(int)
def facility(strong, integer):
    s = pywraplp.Solver.CreateSolver("SCIP")
    y = [s.IntVar(0, 1, "") if integer else s.NumVar(0, 1, "") for _ in range(nF)]
    x = [[s.NumVar(0, 1, "") for _ in range(nC)] for _ in range(nF)]
    for j in range(nC): s.Add(sum(x[i][j] for i in range(nF)) == 1)
    for i in range(nF):
        if strong: [s.Add(x[i][j] <= y[i]) for j in range(nC)]
        else: s.Add(sum(x[i][j] for j in range(nC)) <= nC*y[i])
    s.Minimize(sum(fixed[i]*y[i] for i in range(nF)) + sum(cost[i][j]*x[i][j] for i in range(nF) for j in range(nC)))
    s.Solve()
    return s.Objective().Value(), [i for i in range(nF) if y[i].solution_value() > 0.5]
value_ip, opened = facility(True, True)
print(f"integer optimum: {value_ip:.0f}, facilities opened: {opened}")
print(f"LP bound, weak formulation: {facility(False, False)[0]:.1f}   strong formulation: {facility(True, False)[0]:.1f}")

# 5) Shift scheduling with CP-SAT: 5 nurses, 7 days, 3 shifts
n, days, shifts = 5, 7, 3
m = cp_model.CpModel()
v = {(h, d, k): m.NewBoolVar("") for h in range(n) for d in range(days) for k in range(shifts)}
for d in range(days):
    for k in range(shifts): m.AddExactlyOne(v[h, d, k] for h in range(n))           # one nurse per shift
    for h in range(n): m.AddAtMostOne(v[h, d, k] for k in range(shifts))             # at most one shift a day
for h in range(n):
    for d in range(days - 1): m.AddImplication(v[h, d, 2], v[h, d + 1, 0].Not())    # no morning after a night
    tot = sum(v[h, d, k] for d in range(days) for k in range(shifts)); m.Add(tot >= 4); m.Add(tot <= 5)
wish = {(0, 5, 0): 1, (0, 6, 0): 1, (1, 2, 2): 1, (3, 0, 1): 1, (4, 4, 0): 1}              # preferred shifts
m.Maximize(sum(w*v[key] for key, w in wish.items()))
sv = cp_model.CpSolver(); sv.parameters.random_seed = 0; status = sv.Solve(m)
roster = pd.DataFrame("-", index=[f"N{h+1}" for h in range(n)], columns=["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])
for (h, d, k), b_ in v.items():
    if sv.Value(b_): roster.iloc[h, d] = "MAN"[k]
print(roster); print("wishes met:", sv.ObjectiveValue(), "/", len(wish), "| status:", sv.status_name(status))
```

Output:

```
root                             x=[2.545 2.273] z=30.909  branch on x1
root x1<=2                       x=[2.  2.6] z=30.800  branch on x2
root x1<=2 x2<=2                 x=[2. 2.] z=26.000  integer, new best
root x1<=2 x2>=3                 x=[1.333 3.   ] z=30.667  branch on x1
root x1<=2 x2>=3 x1<=1           x=[1.  3.2] z=30.600  branch on x2
root x1<=2 x2>=3 x1<=1 x2<=3     x=[1. 3.] z=29.000  integer, new best
root x1<=2 x2>=3 x1<=1 x2>=4     infeasible
root x1<=2 x2>=3 x1>=2           infeasible
root x1>=3                       z=28.333  pruned: bound not better than 29
best: (array([1., 3.]), 29.0) LPs solved: 9
LP after the cut: x=[2.  2.6] z=30.800 (30.909 before the cut)
CP-SAT choice: [0, 2, 3, 4, 7] value: 95.0 | ratio greedy: 90 | LP relaxation: 97.43
integer optimum: 557, facilities opened: [2, 4]
LP bound, weak formulation: 340.0   strong formulation: 557.0
   Mon Tue Wed Thu Fri Sat Sun
N1   -   -   -   N   A   M   M
N2   -   -   N   -   N   A   N
N3   M   M   -   A   -   N   A
N4   A   N   A   M   -   -   -
N5   N   A   M   -   M   -   -
wishes met: 5.0 / 5 | status: OPTIMAL
```

Reading the results: the hand-written branch-and-bound loop reproduces the tree above exactly: 9 linear programs are solved, the optimum is $(1,\, 3)$ with value 29, and the last node is pruned with its bound of 28.33. The Gomory cut lowers the root bound from 30.91 to 30.80; the relaxation solution after the cut is $(2,\, 2.6)$, the same as node 2 of branch and bound. In this example a single cut did as much work as one branching step.

In the knapsack example the drone can carry 5 kg (50 units). CP-SAT picks parcels 0, 2, 3, 4 and 7, with total weight exactly 50 and value 95. The greedy method, which sorts by value per weight and takes whatever fits, stops at 90: while grabbing the most efficient parcels it leaves an unusable gap of 4 units in the bag. The linear relaxation gives 97.43 because it may take part of the last parcel. These three numbers show the typical relation in a knapsack: greedy ≤ integer optimum ≤ relaxation.

In facility location 2 of the 8 candidate depots are opened, at a total cost of 557. The relaxation of the weak formulation stops at 340, about 39% below the true value, a bound almost useless for branch and bound. The relaxation of the strong formulation gives 557 directly: in this instance the relaxation finds the integer solution by itself and no branching is needed.

In the roster, each day's morning (M), afternoon (A) and night (N) shift is assigned to exactly one nurse, nobody takes two shifts on one day, nobody works the morning after a night, and everyone works 4 or 5 shifts a week. All five wishes are met, and CP-SAT has proved the solution optimal (OPTIMAL). Such rules can also be written as linear constraints, but structures like "implies", "exactly one" and "at most one" work directly and with fast propagation in CP-SAT.

**In short:** the code shows that hand-made branch and bound proves the optimum, that one cut tightens the bound, that greedy knapsack misses the optimum, that a strong formulation makes the relaxation equal the integer optimum, and that CP-SAT solves a roster full of logical rules to optimality.

## Common problems and how to fix them

**The solver runs for hours and the MIP gap does not close.** Usually the bound is weak, meaning the formulation is loose. Shrink big Ms to the true bounds of the constraints, disaggregate aggregated constraints ($x_{ij} \le y_i$ as in the facility example), break symmetry, and rewrite the problem with known strong formulations. As a practical fallback set a gap target (say 1%) and a time limit and use the solution found; the gap tells you how far this solution can be from the optimum at worst.

**Symmetry: countless copies of the same solution are searched.** If there are identical trucks, machines or nurses, swapping their names gives what looks like a new solution, and branch and bound visits them all. Add ordering constraints such as "truck 1 is used before truck 2" ($y_1 \ge y_2 \ge \dots$) or aggregate variables (count the number of trucks used with a single integer variable).

**The solution is numerically odd: a binary variable is 0.9999 or constraints are slightly violated.** Solvers work with small tolerances, and very large big-M constants make these tolerances meaningless. Shrink the big Ms, scale the coefficients, and when reading the result round the binary variables and re-check the constraints yourself.

**CP-SAT returns "MODEL_INVALID" or rejects fractional coefficients.** CP-SAT works only with integer coefficients. Scale fractional coefficients by a common factor (say 100) to make them integers, and define variable domains as tightly as possible; wide domains weaken propagation.

**The model is infeasible and it is unclear which rule conflicts.** Rules can clash, especially in scheduling. Make the rules "soft" one by one (add a slack variable penalized per violation) and minimize the total penalty; the violated rules reveal the conflict. CP-SAT can also return a subset of constraints responsible for infeasibility through its assumptions mechanism.

**A good solution is needed fast, but a proof is not.** The first solutions a solver finds are often already good. Set a time limit, pass a solution found with a heuristic (greedy or [local search](#heuristik-temel), for example) as a hint, and report the solver's bound as a quality guarantee.

**In short:** if the gap will not close, strengthen the formulation and break symmetry; for numerical oddities shrink the big Ms; scale coefficients to integers for CP-SAT; turn rules into penalized slacks to diagnose infeasibility; and use a time limit and a starting hint when speed matters.

## Test yourself

<details><summary>1. A company may choose at most two of three projects; if A is chosen, C must be chosen too. Write this with binary variables.</summary>

$y_A + y_B + y_C \le 2$ and $y_A \le y_C$. The second constraint forces $y_C = 1$ when $y_A = 1$ and leaves $y_C$ free when $y_A = 0$.
</details>

<details><summary>2. The linear relaxation is worth 120, and the best integer solution found is 111 (maximization). A node's relaxation value comes out as 110. What happens? What is the MIP gap?</summary>

The node's bound of 110 cannot beat the incumbent 111, so the node is pruned. If the root bound is 120 and no tighter global bound exists yet, the gap is $(120 - 111)/111 \approx 8.1\%$ (using the incumbent as the denominator). As the bounds of the open nodes fall, the global bound drops below 120 and the gap closes.
</details>

<details><summary>3. What happens if $M$ in the fixed-charge constraint $x \le M y$ is chosen very large?</summary>

The integer solution does not change, but in the relaxation a tiny fractional value such as $y = x / M$ satisfies the constraint and only a tiny part of the fixed cost is paid. The bound weakens, the branch-and-bound tree grows, and numerical tolerances can even produce wrong results. $M$ should be the largest value $x$ can really take.
</details>

<details><summary>4. Derive the Gomory cut from the simplex tableau row $x_2 + 0.25 s_1 - 1.5 s_2 = 3.75$.</summary>

The fractional parts are $f_{s_1} = 0.25$, $f_{s_2} = 0.5$ (since $-1.5 = -2 + 0.5$) and $f_0 = 0.75$. The cut is $0.25 s_1 + 0.5 s_2 \ge 0.75$, that is $s_1 + 2s_2 \ge 3$. In the current solution $s_1 = s_2 = 0$, so the cut excludes it.
</details>

<details><summary>5. Why can the assignment problem be solved with linear programming although it is an integer problem?</summary>

The constraint matrix of the assignment problem is totally unimodular: every square submatrix has determinant 0, +1 or −1. With an integer right-hand side, Cramer's rule makes every component of every basic solution an integer; simplex always stops at a corner, so the solution it finds is integer.
</details>

<details><summary>6. What are the pros and cons of depth-first and best-bound-first node selection?</summary>

Depth-first search dives quickly to leaves, finds an early integer solution (incumbent), uses little memory and makes it easy to warm-start simplex from a node to its child; but it can get stuck in a poor branch. Best-bound-first tends to minimize the total number of nodes and improves the global bound quickly; but it keeps many open nodes in memory and may find the first integer solution late. Solvers mix the two.
</details>

<details><summary>7. Why might CP-SAT suit shift scheduling, and a MIP or LP solver suit a blending problem?</summary>

The shift problem consists almost entirely of binary variables and logical rules such as "exactly one", "implies" and "at most k"; CP-SAT handles these directly through propagation and conflict learning. A blending problem is defined by continuous variables and linear costs; its linear relaxation is already very tight (often exact), and CP-SAT's requirement to scale fractional values to integers adds overhead.
</details>

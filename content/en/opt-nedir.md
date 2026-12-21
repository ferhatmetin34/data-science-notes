Most decisions look for a "best": the cheapest route, the most profitable production plan, the model parameters with the lowest error. **Optimization** is the systematic search, among the allowed choices, for the one that makes a measure as large or as small as possible. Operations research (OR) is the discipline that applies this to real decision problems such as production, logistics, scheduling and inventory. This page opens the section: it first builds the shared language of every optimization problem, then sorts problems into types and shows where each page of the section sits on that map.

**In short:** optimization finds, among the allowed choices, the one that scores best; this section first sets out that shared language, then covers linear and nonlinear methods.

## The parts of an optimization problem

Every optimization problem has three parts. **Decision variables** are the quantities we choose: how many loaves to bake, which truck takes which route, the weights of a model. The **objective function** scores a choice with a single number: profit, cost, time or error. **Constraints** say which choices are allowed: flour stock is limited, a worker cannot be in two places at once, a weight cannot be negative. The set of choices that satisfy every constraint is the **feasible set**, and each point in it is a **feasible solution**. The general form is:

$$
\min_{x \in \mathbb{R}^n} \; f(x) \quad \text{subject to} \quad g_i(x) \le 0,\; i = 1,\dots,m, \qquad h_j(x) = 0,\; j = 1,\dots,p
$$

**Terms:**
- $x = (x_1, \dots, x_n)$: the vector of decision variables, the $n$ numbers we choose.
- $f(x)$: the objective function, the measure we want to minimize (cost, error).
- $g_i(x) \le 0$: inequality constraints; "flour used cannot exceed 40 kg" is written $g(x) = \text{flour}(x) - 40 \le 0$.
- $h_j(x) = 0$: equality constraints, such as "flow in equals flow out".
- $m, p$: the numbers of inequality and equality constraints.

Maximization fits the same template, because $\max f(x) = -\min\,(-f(x))$: maximizing profit gives the same solution as minimizing minus the profit. The feasible point with the best objective value is the **optimal solution**, and its value is the **optimal value**. A constraint that holds exactly at its limit at the optimum (all the flour is used, say) is an **active constraint**; a constraint that is not at its limit does not affect the optimum, and removing it would not change the solution.

**In short:** decision variables are what we choose, the objective is the score, constraints are the rules; the choices that obey the rules form the feasible set, and optimization looks for the best score inside it.

## A worked example: a bakery's production plan

A small bakery bakes bread and cake. A tray of bread uses 1 kg of flour and 2 oven hours and earns 3 units of profit; a tray of cake uses 2 kg of flour and 1 oven hour and earns 4. Each week there are 40 kg of flour and 50 oven hours. Setting up the problem means naming each part:

| Step | Question | In this example |
|---|---|---|
| 1 | What do we choose? (decision variables) | $x_1$ = trays of bread, $x_2$ = trays of cake |
| 2 | What do we make best? (objective) | maximize profit $3x_1 + 4x_2$ |
| 3 | What limits are there? (constraints) | flour: $x_1 + 2x_2 \le 40$, oven: $2x_1 + x_2 \le 50$ |
| 4 | Natural bounds | $x_1 \ge 0$, $x_2 \ge 0$ |

The objective and every constraint are linear in the variables, so this is a [linear program](#linear-programming). The feasible set is a four-cornered polygon, and by the fundamental theorem of linear programming the best solution is at a corner. Let us try each corner:

| Corner | $x_1$ (bread) | $x_2$ (cake) | Flour ($\le 40$) | Oven ($\le 50$) | Profit $3x_1 + 4x_2$ |
|---|---|---|---|---|---|
| A | 0 | 0 | 0 | 0 | 0 |
| B | 25 | 0 | 25 | **50** | 75 |
| C | 0 | 20 | **40** | 20 | 80 |
| D | 20 | 10 | **40** | **50** | **100** |

Corner D is where the two constraint lines meet: solving $x_1 + 2x_2 = 40$ and $2x_1 + x_2 = 50$ together gives $x_1 = 20$, $x_2 = 10$. The highest profit, 100, is at D, and both constraints are active there (bold values are at their limit): all the flour and all the oven time are used. The figure shows the same table:

```mermaid
flowchart LR
  A["A (0,0)<br/>profit 0"] --> B["B (25,0)<br/>profit 75<br/>oven full"]
  A --> C["C (0,20)<br/>profit 80<br/>flour used up"]
  B --> D["D (20,10)<br/>profit 100<br/>flour + oven full"]
  C --> D
  style D fill:#2e7d32,color:#fff
```

The arrows show how the simplex method walks from a corner to a neighbouring corner: at each step it moves to a neighbour with higher profit, and it stops when no neighbour is better.

**In short:** setting up a problem means answering four questions; for a linear problem, comparing corners gives the best plan, and the bakery's best plan is 20 trays of bread and 10 of cake, for a profit of 100.

## Local and global optima

A point that is better than every feasible point close to it is a **local optimum**; a point that is best over the whole feasible set is a **global optimum**. Formally, $x^*$ is a local minimum if

$$
f(x^*) \le f(x) \quad \text{for every feasible } x \text{ with } \|x - x^*\| < \varepsilon
$$

and a global minimum if the same inequality holds for every feasible $x$, without the $\varepsilon$ condition.

**Terms:**
- $x^*$: the candidate solution.
- $\varepsilon > 0$: the radius of the "neighbourhood"; a local optimum is only compared with points inside it.
- $\|x - x^*\|$: the distance between two points.

The distinction matters because most algorithms move by looking only at the neighbourhood: they take a step against the slope and keep going while things improve. Such an algorithm stops at the bottom of a valley and cannot tell whether it is the deepest valley. As an example, let us minimize $f(x) = 0.05(x-2)^2(x-8)^2 + 0.3x + 2$ from different starting points:

| Start $x_0$ | $x$ reached | $f(x)$ | Result |
|---|---|---|---|
| 0 | 1.92 | 2.588 | global minimum |
| 4.5 | 1.92 | 2.588 | global minimum |
| 5.5 | 7.91 | 4.387 | only a local minimum |
| 9 | 7.91 | 4.387 | only a local minimum |

The hill between the two valleys is around $x = 5$; an algorithm that starts to its right falls into the shallower valley on the right. **Convex** problems such as the bakery do not have this problem: as the [convex optimization](#convex-opt) page shows, every local optimum of a convex problem is also global. So knowing the type of problem tells us how far we can trust an algorithm.

**In short:** a local optimum beats only its neighbours, a global optimum beats everyone; in convex problems they are the same, in nonconvex problems the result can depend on the starting point.

<!-- sim -->

**How to read the chart:** the thick curve is the objective function. The grey region holds the $x$ values the constraint forbids; the unshaded region is the feasible set. Pink dots are the steps of local search; the green star is the global minimum inside the feasible set. When you move the lower bound to the right the global minimum moves, and past a point the solution sticks to the boundary of the constraint: the constraint has become active.

## Types of problems

Sorting problems into types is the first step in choosing a method. Each distinction answers one question:

| Distinction | Question | Why it matters |
|---|---|---|
| Linear / nonlinear | Are the objective and constraints linear in the variables? | Linear problems are solved exactly at very large scale with simplex and interior point methods. |
| Continuous / integer | Can the variables be fractional? | Integrality makes the problem NP-hard; branch and bound is needed. |
| Convex / nonconvex | Is every local optimum global? | In convex problems the solution found is provably best. |
| Constrained / unconstrained | Are there constraints? | Without constraints we look for a zero gradient; with them we need the KKT conditions. |
| Deterministic / stochastic | Are the data known or uncertain? | Under uncertainty we optimize an expected value or a risk measure. |
| Single stage / multistage | Are decisions spread over time? | Multistage decisions call for dynamic programming. |

**Linear methods** solve problems whose objective and constraints are linear. This structure is very powerful: the feasible set is a polyhedron, the best solution is at a corner, and duality gives the value of each resource (its shadow price). When the variables must be integers the linear structure stays but the problem becomes harder. Network problems (transportation, assignment, shortest path) are linear programs too, and special algorithms solve them very fast.

**Nonlinear methods** come in when at least one of the objective or the constraints is not linear: a model's log-loss, a portfolio's variance, demand that bends with price. The first question here is whether the problem is convex. If it is, gradient-based methods and the KKT conditions give the global optimum; if not, the result depends on the start, and heuristic or global search methods are needed. Dynamic programming, stochastic optimization and Bayesian optimization are covered in this group too: they do not need a linear formula for the objective, and they optimize it stage by stage, with probabilities, or only by evaluating it (black-box).

**In short:** the type of problem decides the method; linear structure gives corner and duality results, and for nonlinear problems the key question is convexity.

## Map of this section

```mermaid
flowchart TD
  O["What is optimization?"] --> L["Linear methods"]
  O --> N["Nonlinear methods"]
  L --> LP["Linear programming and simplex"]
  LP --> IP["Integer and mixed-integer programming"]
  LP --> NW["Network optimization"]
  N --> CV["Convex optimization and duality"]
  N --> DP["Dynamic programming"]
  N --> ST["Stochastic optimization"]
  N --> BO["Bayesian optimization"]
  N --> HE["Heuristic and metaheuristic algorithms"]
```

A good reading order starts with [linear programming](#linear-programming): corners, duality and shadow prices come back throughout the section. Then come [integer programming](#integer-programming) and [network optimization](#network-opt). On the nonlinear side, [convex optimization](#convex-opt) sets up the KKT conditions and Lagrange duality, and [dynamic programming](#dynamic-programming) solves decisions spread over time. For problems where an exact solution costs too much there is the [heuristic and metaheuristic algorithms](#heuristik-temel) section.

**In short:** the section has two branches; the linear branch starts from linear programming, the nonlinear branch from convex optimization.

## Where do sources differ?

| Topic | One view | Another view |
|---|---|---|
| Scope of "nonlinear programming" | Boyd and Vandenberghe treat convex versus nonconvex as the real divide; linear programming is a special case of convex optimization. | Classic OR textbooks (Hillier and Lieberman, Taha) present linear and nonlinear programming as separate main topics. |
| Where integer programming belongs | Wolsey and Hillier-Lieberman present it as an extension of linear programming. | Some sources put it under nonconvex (combinatorial) optimization, since its feasible set is not convex. |
| Dynamic programming | Bertsekas sees it as an optimization paradigm of its own. | Algorithms textbooks (Cormen et al.) present it as an algorithm design technique. |

This site follows the classic OR layout (linear / nonlinear) but points out the role of convexity on every page.

## In Python

The code checks two things: it solves the bakery problem with OR-Tools' GLOP solver and compares it with the corner table worked out by hand; then it minimizes the nonconvex function with SciPy from four starting points and compares the results with the global minimum found by a fine grid.

```python
from ortools.linear_solver import pywraplp
from scipy.optimize import minimize
import numpy as np, pandas as pd

# 1) Bakery: linear program (GLOP)
s = pywraplp.Solver.CreateSolver("GLOP")
bread = s.NumVar(0, s.infinity(), "bread")
cake = s.NumVar(0, s.infinity(), "cake")
s.Add(bread + 2 * cake <= 40)      # flour (kg)
s.Add(2 * bread + cake <= 50)      # oven hours
s.Maximize(3 * bread + 4 * cake)
s.Solve()
print("bread =", round(bread.solution_value(), 2), "cake =", round(cake.solution_value(), 2),
      "profit =", round(s.Objective().Value(), 2))

# corner points by hand
corners = pd.DataFrame({"bread": [0, 25, 0, 20], "cake": [0, 0, 20, 10]})
corners["flour"] = corners.bread + 2 * corners.cake
corners["oven"] = 2 * corners.bread + corners.cake
corners["profit"] = 3 * corners.bread + 4 * corners.cake
print(corners)

# 2) A non-convex function: different local optima from different starts
f = lambda x: 0.05 * (x[0] - 2) ** 2 * (x[0] - 8) ** 2 + 0.3 * x[0] + 2
rows = []
for x0 in [0.0, 4.5, 5.5, 9.0]:
    r = minimize(f, [x0], method="BFGS")
    rows.append({"start": x0, "found x": round(r.x[0], 3), "f(x)": round(r.fun, 3)})
print(pd.DataFrame(rows))
grid = np.linspace(0, 10, 100001)
print("global (grid): x =", round(grid[np.argmin(f([grid]))], 3), "f =", round(f([grid]).min(), 3))
```

Output:

```
bread = 20.0 cake = 10.0 profit = 100.0
   bread  cake  flour  oven  profit
0      0     0      0     0       0
1     25     0     25    50      75
2      0    20     40    20      80
3     20    10     40    50     100
   start  found x   f(x)
0    0.0    1.920  2.588
1    4.5    1.920  2.588
2    5.5    7.913  4.387
3    9.0    7.913  4.387
global (grid): x = 1.92 f = 2.588
```

GLOP returns corner D, found by hand (20 bread, 10 cake, profit 100). On the nonconvex function, the runs that start at 0 and 4.5 reach the global minimum (x = 1.92); those that start at 5.5 and 9 stop at the local minimum at 7.91. The grid search confirms that the global value is 2.588.

## Common problems and how to fix them

| Problem | Symptom | How to fix it |
|---|---|---|
| Wrong objective | The solution is mathematically right but useless | Check that the objective measures what is really wanted; weight several measures, or turn one into a constraint. |
| Missing constraint | The solution proposes a plan that cannot be carried out | Check with whoever will carry out the plan; add the missing rule as a constraint. |
| Infeasible problem | The solver says "no solution" | Relax constraints one at a time to find the conflict; turn some constraints into penalty terms. |
| Unbounded problem | The objective goes to infinity | A resource constraint or a variable bound is missing; add it. |
| Stuck in a local optimum | Different starts give different results | Try to make the problem convex, use multi-start, or use a metaheuristic. |
| Wrong method | The solution is very slow or comes with no guarantee | Look at the problem-type table; use an LP solver for linear problems and a MIP solver for integer ones. |

## Test yourself

1. What do the decision variables, the objective function and the constraints of a problem express? Write an example from your own work.
2. Why can a maximization problem be turned into a minimization problem?
3. If the bakery had 60 kg of flour instead of 40, which constraints would be active? (Hint: recompute the corners.)
4. What is the difference between a local and a global optimum, and why does it stop mattering for convex problems?
5. Why does requiring integers make a problem harder?
6. Is minimizing a model's log-loss a linear or a nonlinear problem? Is it convex?
7. What is the first thing you do when the solver says "infeasible"?

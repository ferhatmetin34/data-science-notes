## Why does this topic exist?

A lift company's technician will service the lifts in 40 buildings today. In which order should they go to drive the least? This is the famous **travelling salesman problem (TSP)**. With $n$ stops the number of different tours is $(n-1)!/2$: with 10 stops there are 181,440 tours and a computer tries them all instantly. With 20 stops there are $6 \times 10^{16}$, and with 40 stops $10^{46}$. A computer trying a billion tours per second would need more than $10^{19}$ times the age of the universe to finish 40 stops.

The TSP, job scheduling, timetabling and the knapsack problem belong to the family of **NP-hard** problems: no algorithm known today finds their best solution in reasonable time in every case. There are three ways to approach them:

- **Exact methods** (branch and bound, integer programming, dynamic programming): they guarantee the best but can take very long on large instances ([integer programming](#integer-programming)).
- **Approximation algorithms:** they prove that the result is at most a certain multiple of the best. For example, the Christofides algorithm guarantees "at most 1.5 times longer" for some kinds of TSP.
- **Heuristic methods:** no guarantee, but fast and good solutions in practice. These are the subject of this page and this section.

The word "heuristic" comes from the Greek *heuriskein*, "to find", the same root as Archimedes' "Eureka!" (I found it). A heuristic is a **rule of thumb** that comes from experience: "always go to the nearest building", for example.

> **In real life:** the daily route planning software of parcel companies has to produce routes for tens of thousands of delivery points within minutes every morning. Waiting for an exact solution is not an option; such software builds a greedy starting route and improves it with local search and metaheuristics. UPS has said its ORION system saves about 100 million miles of driving a year through this kind of improvement.

**In short:** in many important problems the number of possibilities is astronomical and methods that guarantee the best are too slow; heuristics find fast, good solutions without a guarantee.

## Constructive heuristics: the greedy approach

A **greedy algorithm** builds a solution piece by piece and at each step makes the choice that looks best right now; it never goes back to change a decision. We use it all the time in daily life:

**Giving change.** A cashier giving 68 kuruş in change hands over the largest coin first: 50 + 10 + 5 + 1 + 1 + 1. For the Turkish lira's coins (1, 5, 10, 25, 50 kuruş), the greedy rule always gives the fewest coins. But if the coins were 1, 3 and 4 units, the greedy rule would give 6 units as 4 + 1 + 1 (three coins), while 3 + 3 (two coins) is better. Whether greedy finds the best in a problem depends on the problem having a special structure.

**The nearest neighbour tour.** The technician always goes to the nearest building not yet visited. In the 40-building example in the Python section this rule gave a 627.8 km tour. On randomly scattered points it is known to produce tours about 25% longer than the best; in this example it is 10% longer than the best tour we found. Why does it get worse? The buildings left towards the end are scattered, and reaching them needs long detours.

**The knapsack.** On the relief plane of the [genetic algorithm](#genetic-algorithm) page, the greedy rule that starts from the item with the highest priority per kg stopped at 76 points; the best plan scored 81.

Greedy methods are fast and often give a reasonable starting solution. That's why they are usually used as the starting point for the next step: local search.

**In short:** a greedy method makes the best choice of the moment at each step; it is fast but misses the best in some problems, and it often serves as the starting point for local search.

## Local search and hill climbing

**Local search** starts from a solution we have and improves it with small changes. Two concepts are decisive:

- **Neighbourhood:** the set of solutions reachable from a solution by a small change. In the knapsack, "add or remove one item"; in the TSP, "remove two edges and reconnect" (2-opt); on a map, "step to the next cell".
- **Move rule:** which neighbour to move to.

**Hill climbing** is the simplest rule: if a better neighbour exists, move to it; otherwise stop. It is like a hiker on a foggy mountain trying to go up by looking only at the slope under their feet. There are two variants:

- **Steepest ascent:** look at all neighbours and move to the best.
- **First improvement:** look at neighbours in random order and move to the first better one. With a large neighbourhood it does fewer evaluations per step.

(In minimization problems the same method is called "steepest descent"; the logic is the same.)

**A 2-opt move.** Take four points: A(0, 0), B(4, 3), C(4, 0), D(0, 3). In the tour A → B → C → D → A the edges AB and CD cross: the lengths are AB = 5, BC = 3, CD = 5, DA = 3, total 16 km. A 2-opt move removes two edges (AB and CD) and reconnects the ends crosswise by reversing the path between them: A → C → B → D → A. The new edges are AC = 4 and BD = 4, and the tour is 4 + 3 + 4 + 3 = 14 km. The change:

$$\Delta = d(A, C) + d(B, D) - d(A, B) - d(C, D) = 4 + 4 - 5 - 5 = -2$$

**Terms:**
- $d(\cdot, \cdot)$: the distance between two points.
- $\Delta$: how much the move changes the tour length; if negative, the tour gets shorter and the move is an improvement.

Every 2-opt move that undoes crossing edges shortens the tour, so after 2-opt no tour crosses itself. In the Python section, the nearest neighbour tour (627.8 km) dropped to 577.4 km with 6 two-opt moves.

**Where does hill climbing get stuck?**

- **Local optimum:** no neighbour is better, but a better solution exists elsewhere. In the 40-building example, 2-opt climbs from 30 random tours stopped at 30 different local optima (between 569.4 and 639.8 km).
- **Plateau:** all neighbours have the same value; the algorithm can't tell which way to go.
- **Ridge:** the uphill path doesn't line up with the directions the neighbourhood allows; every single move goes down, but a combination of two moves goes up.

**In short:** hill climbing keeps moving to a better neighbour within a neighbourhood and stops when no improvement is left; it is fast but gets stuck on local optima, plateaus and ridges.

## Simulation: the windiest hill

<!-- sim -->

**How to read the chart:** the map shows the wind potential of a 40×40-cell region; yellow is the highest value, purple the lowest. White rings are starting points and thin lines are climbing paths. A solid red dot is a climb that reached the highest point on the map, a solid orange dot one that stopped on a local hill. The tiles show: the best value found, the number of climbs that reached the highest point, the highest hill's **basin of attraction** (the share of cells from which a climb would reach the highest point), the chance that at least one of your chosen number of starts gets there, the number of local peaks, and the number of measurements made.

The map has 6 big hills and small bumps on their slopes. With neighbourhood radius 1 (looking only at the 8 adjacent cells), the map has 23 local peaks and the highest hill's basin of attraction is 20.6%. With radius 2, the small bumps stop being local peaks, only the 6 real hills remain, and the basin grows to 23.4%. The price: with radius 1 each step takes 8 measurements, with radius 2 it takes 24. A bigger neighbourhood means fewer local optima but more work per step.

**In short:** local search always stays in the basin of attraction of its starting point; as the neighbourhood grows, local optima become fewer but each step gets more expensive.

## Escaping local optima

All the methods developed against hill climbing's weakness are different answers to one question: "what do we do when we get stuck on a local hill?"

**1. Random restarts.** Repeat the climb many times from different random points and keep the best. If the probability that one climb reaches the best hill is $b$, the probability that at least one of $k$ independent starts gets there is:

$$P(\text{at least one gets there}) = 1 - (1 - b)^k$$

**Terms:**
- $b$: the share of the best hill's basin of attraction, that is, the probability of getting there from a random start.
- $k$: the number of independent starts.
- $(1-b)^k$: the probability that all $k$ starts miss.

In the simulation, with $b = 0.206$ (radius 1), 8 starts give $1 - 0.794^8 = 0.84$. For 95% confidence you need $k \ge \ln(0.05)/\ln(0.794) \approx 13$ starts. It is simple but powerful and can run in parallel; its weakness is that each start learns nothing from the earlier climbs.

**2. A bigger or variable neighbourhood.** As we saw in the simulation. Variable neighbourhood search (VNS) switches to a bigger neighbourhood when it gets stuck ([tabu search](#tabu-search)).

**3. Sometimes accepting worse moves.** [Simulated annealing](#simulated-annealing) accepts a downhill move with some probability, and that probability shrinks over time.

**4. Using memory.** Tabu search forbids recently visited solutions, which stops it going back and pushes the search into new regions.

**5. Shake and climb again.** Iterated local search (ILS) disturbs the local optimum a little and climbs again from there; this is smarter than starting from a completely random place, because it stays near a good region.

**6. Using a population.** The [genetic algorithm](#genetic-algorithm), [PSO](#pso) and [ant colony](#ant-colony) carry many points at once and share information.

All of these strike the same balance in different ways: **exploration**, going into unknown regions, and **exploitation**, searching thoroughly around a known good region. Hill climbing is pure exploitation, random search pure exploration. **Metaheuristics** are general strategies that balance the two and sit on top of problem-specific heuristics.

**In short:** the six basic ways out of a local optimum are restarts, big neighbourhoods, accepting worse moves, memory, shaking and populations; metaheuristics combine them in a balance of exploration and exploitation.

## No free lunch

Wolpert and Macready's (1997) **no free lunch** theorem says that, averaged over all possible problems, no search algorithm (random search included) is better than any other. That doesn't mean heuristics are useless; real problems aren't random and have structure (nearby cities are usually next to each other in a good tour, and a good plan with a small change is usually still good). The practical message of the theorem is: a method's success depends on how much it uses the structure of the problem. There is no metaheuristic that is "best on every problem"; you have to choose the method to fit the problem and test it with a [fair comparison](#metaheuristik-uygulama).

Sources also differ in tone. Russell and Norvig's *Artificial Intelligence: A Modern Approach* describes hill climbing as "climbing Everest in thick fog while suffering from amnesia" and puts its weaknesses in front. Operations research sources, on the other hand, stress that local search methods like 2-opt give results very close to the best in practice. Both are right: the quality of hill climbing depends almost entirely on how the neighbourhood is defined.

**In short:** there is no search method that is best for every problem; a method's success depends on how much it uses the structure of the problem, especially on how well the neighbourhood is defined.

## In Python

```python
import numpy as np, pandas as pd, math, time

# 1) how many possible tours? symmetric travelling salesman with n cities: (n-1)!/2
for n in (5, 10, 20, 40):
    print(f'{n} sites: {math.factorial(n - 1) // 2:.3e} different tours')

# 2) greedy change: always give the largest coin
def greedy_change(amount, coins):
    out = []
    for c in sorted(coins, reverse=True):
        while amount >= c: amount -= c; out.append(c)
    return out
print('coins 1,5,10,25,50 for 68:', greedy_change(68, [1, 5, 10, 25, 50]))
print('coins 1,3,4 for 6:', greedy_change(6, [1, 3, 4]), '| best is [3, 3]')

# 3) 40 lift maintenance sites: nearest neighbour + 2-opt hill climbing + random restarts
rng = np.random.default_rng(7)
P = rng.uniform(0, 100, (40, 2))                                   # coordinates in km
D = np.linalg.norm(P[:, None] - P[None], axis=2)
length = lambda t: D[t, np.roll(t, -1)].sum()

def nearest_neighbour(start=0):
    left, t = set(range(len(P))) - {start}, [start]
    while left:
        nxt = min(left, key=lambda j: D[t[-1], j]); t.append(nxt); left.remove(nxt)
    return np.array(t)

def two_opt(t):                                                    # steepest descent: make the best 2-opt move, stop when nothing improves
    t, n, moves = t.copy(), len(t), 0
    while True:
        best, bi, bj = 0, None, None
        for i in range(n - 1):
            for j in range(i + 2, n if i else n - 1):
                a, b, c, d = t[i], t[i + 1], t[j], t[(j + 1) % n]
                delta = D[a, c] + D[b, d] - D[a, b] - D[c, d]       # remove two edges, add the crossed pair
                if delta < best - 1e-12: best, bi, bj = delta, i, j
        if bi is None: return t, moves
        t[bi + 1:bj + 1] = t[bi + 1:bj + 1][::-1]; moves += 1

nn = nearest_neighbour()
opt_nn, m = two_opt(nn)
print(f'nearest neighbour: {length(nn):.1f} km | after 2-opt: {length(opt_nn):.1f} km ({m} moves)')
res = []
for s in range(30):
    t0 = np.random.default_rng(s).permutation(40)
    t, m = two_opt(t0); res.append((length(t0), length(t), m))
res = pd.DataFrame(res, columns=['random start', 'after 2-opt', 'moves'])
print(res.describe().loc[['mean', 'min', 'max']].round(1))
best = res['after 2-opt'].min()
print('distinct local optima among 30 climbs:', res['after 2-opt'].round(3).nunique(),
      '| climbs within 1% of the best one:', (res['after 2-opt'] <= best * 1.01).sum())
```

Output:

```
5 sites: 1.200e+01 different tours
10 sites: 1.814e+05 different tours
20 sites: 6.082e+16 different tours
40 sites: 1.020e+46 different tours
coins 1,5,10,25,50 for 68: [50, 10, 5, 1, 1, 1]
coins 1,3,4 for 6: [4, 1, 1] | best is [3, 3]
nearest neighbour: 627.8 km | after 2-opt: 577.4 km (6 moves)
      random start  after 2-opt  moves
mean        2112.0        593.3   34.5
min         1860.3        569.4   29.0
max         2447.1        639.8   41.0
distinct local optima among 30 climbs: 30 | climbs within 1% of the best one: 5
```

The key points of the code: the `two_opt` function computes $\Delta$ for every $(i, j)$ pair from the two changing edges only; it doesn't re-sum the whole tour. This is the basic trick that makes local search fast: with 40 stops, evaluating a move means adding 4 numbers. Random tours average 2,112 km, and 2-opt brings them down to about 593 km in about 35 moves on average. The 30 climbs stopped at 30 different local optima, and only 5 were within 1% of the best tour found. That is why restarts or a stronger metaheuristic are needed. Notice also that a single 2-opt climb from the nearest neighbour tour (577.4 km) beats the average of random starts (593.3 km): a good starting point helps local search.

## Common problems and how to fix them

**The algorithm gets stuck on the first local optimum.** *Fix:* random restarts, a bigger neighbourhood, or a metaheuristic that accepts worse moves (simulated annealing, tabu search).

**Each step is very slow.** Evaluating each neighbour recomputes the whole solution. *Fix:* compute the change incrementally (only 4 edges in 2-opt), use the first improvement rule, limit the neighbourhood with candidate lists (in the TSP, only each city's 10 nearest neighbours).

**It can't move on a plateau.** Many neighbours have the same value. *Fix:* allow a limited number of equal-value moves, or add a small secondary criterion to the objective (for example, among tours of equal length prefer the one with the shortest longest edge).

**The greedy solution is poor.** The last choices are forced and expensive. *Fix:* use the greedy solution only as the starting point of local search, or choose a smarter constructor (cheapest insertion or Christofides for the TSP).

**The result depends heavily on the starting point.** *Fix:* use several starts and report the spread of results (best, median, worst).

**The problem is actually easy.** In some problems greedy guarantees the best (Dijkstra for shortest paths, Kruskal for minimum spanning trees), or an exact solver runs in seconds. *Fix:* before switching to a heuristic, check whether the problem has a known exact method.

**In short:** local search problems are getting stuck, slow evaluation, plateaus, poor starts and dependence on the start; most are fixed by restarts, incremental computation and a good neighbourhood definition.

## Test yourself

<details><summary>1. How many different tours are there with 8 stops (not counting direction or starting point)?</summary>

$(8-1)!/2 = 5040/2 = 2520$.
</details>

<details><summary>2. The coins are 1, 6 and 10 units. How does the greedy rule give 12 units? What is the best?</summary>

Greedy: 10 + 1 + 1 (three coins). Best: 6 + 6 (two coins).
</details>

<details><summary>3. A 2-opt move removes two edges of lengths 7 and 9 and puts in two edges of lengths 6 and 8. What is Δ? Should the move be made?</summary>

$\Delta = 6 + 8 - 7 - 9 = -2$. Since it is negative, the tour gets 2 units shorter; hill climbing makes this move.
</details>

<details><summary>4. The probability that a climb reaches the best hill is 0.1. What is the probability that at least one of 20 random starts gets there?</summary>

$1 - 0.9^{20} \approx 1 - 0.122 = 0.878$.
</details>

<details><summary>5. Is a bigger neighbourhood always better?</summary>

No. A big neighbourhood reduces the number of local optima but needs more solutions evaluated at each step. If the neighbourhood covers the whole solution space, local search becomes the same as trying everything. A good neighbourhood is small but fits the structure of the problem.
</details>

<details><summary>6. What is the difference between hill climbing and random search in terms of exploration and exploitation?</summary>

Hill climbing is pure exploitation: it only looks around where it is and never makes a worse move. Random search is pure exploration: it makes no use of earlier good solutions. Metaheuristics strike a balance between the two.
</details>

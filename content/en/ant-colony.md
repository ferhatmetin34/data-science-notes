## Why does this topic exist?

Suppose there are two paths from an ant nest to food: a short one and a long one. No single ant knows which is shorter; yet after a few minutes almost all the ants use the short path. What makes this happen is **pheromone**: ants leave a scent on the ground as they walk and, when choosing a path, prefer the one that smells stronger. Ants on the short path reach the food and come back sooner; more ants pass along it per unit of time, more pheromone builds up, and the path becomes more and more attractive. Since the scent evaporates over time, the trail of an unused path fades. Deneubourg and colleagues (1990) showed this in their "double bridge" experiment with Argentine ants.

In his 1992 PhD thesis Marco Dorigo turned this mechanism into an optimization method: **ant colony optimization (ACO)**. Virtual ants build paths on a graph, leave more virtual pheromone on short paths, and over the iterations the colony "agrees" on good paths. ACO is especially natural for path, route and ordering problems: the travelling salesman, vehicle routing, job sequencing, network routing.

> **In real life:** in telecommunication networks, algorithms like AntNet decide which path data packets take by updating pheromone according to network load, shifting traffic onto uncongested paths. Some of the vehicle routing software used by logistics companies also combines ACO with local search.

**In short:** ant colony optimization imitates how ants find the shortest path with pheromone; good paths collect more pheromone and the trails of bad paths evaporate.

## The double bridge: how does pheromone learn?

Let's first look at the simplest case with numbers. There is a short path (1 unit) and a long path (2 units) from the nest to the food; at the start both have 1 unit of pheromone. In each iteration 10 ants set off and each picks a path with probability proportional to its pheromone. When the iteration ends, 30% of the pheromone evaporates and each ant leaves $1/\text{length}$ of pheromone on the path it used (1 for the short path, 0.5 for the long one).

- **Iteration 1:** pheromone is equal on both paths, $P(\text{short}) = 0.5$; on average 5 ants go the short way and 5 the long way. Afterwards the short path has $0.7 \times 1 + 5 \times 1 = 5.7$ and the long path $0.7 \times 1 + 5 \times 0.5 = 3.2$.
- **Iteration 2:** $P(\text{short}) = 5.7 / (5.7 + 3.2) = 0.64$; on average 6.4 ants choose the short path. Afterwards the short path has $0.7 \times 5.7 + 6.4 = 10.39$ and the long path $0.7 \times 3.2 + 3.6 \times 0.5 = 4.04$.
- **Iteration 3:** $P(\text{short}) = 10.39/14.43 = 0.72$.

None of the ants compared the two paths; the preference emerged because pheromone sets up a **positive feedback** loop. In the Python section, when the same experiment runs at random with 20 ants, the probability of choosing the short path rises from 0.50 to 0.95 in 10 iterations. Evaporation matters at least as much: without it, chance choices in the first iterations would leave a trail forever and the colony could lock onto the wrong path.

**In short:** short paths collect more pheromone in each iteration, which makes them more likely, and the loop feeds itself; evaporation erases old, bad trails.

## Ant System: ACO for the travelling salesman

Let's generalise the double bridge to a city tour. Each ant starts at the depot and builds its tour by choosing a container it hasn't visited yet. The probability that an ant at point $i$ chooses point $j$:

$$p_{ij} = \frac{\tau_{ij}^{\,\alpha}\ \eta_{ij}^{\,\beta}}{\sum_{k \in \text{remaining}} \tau_{ik}^{\,\alpha}\ \eta_{ik}^{\,\beta}}$$

**Terms:**
- $\tau_{ij}$: the amount of pheromone on the road between $i$ and $j$; the colony's past experience.
- $\eta_{ij} = 1/d_{ij}$: the **heuristic information**; nearby points are more attractive. This is a soft version of the greedy "go to the nearest" rule.
- $\alpha$: the weight given to pheromone; $\beta$: the weight given to closeness.
- Denominator: the sum over all points the ant hasn't visited yet, so that the probabilities add up to 1.

When all the ants have finished their tours, the pheromone is updated:

$$\tau_{ij} \leftarrow (1 - \rho)\,\tau_{ij} + \sum_{k} \Delta\tau_{ij}^{k}, \qquad \Delta\tau_{ij}^{k} = \begin{cases} 1/L_k & \text{if ant } k \text{ used road } (i, j) \\ 0 & \text{otherwise} \end{cases}$$

**Terms:**
- $\rho$: the evaporation rate (between 0 and 1); this fraction of the pheromone disappears every iteration.
- $L_k$: the tour length of ant $k$; a short tour leaves more pheromone on its roads.

**One choice, with numbers.** An ant is at point A and three candidates are left. Let $\alpha = 1$, $\beta = 2$:

| Candidate | Distance $d$ | Pheromone $\tau$ | $\tau^1 \cdot (1/d)^2$ | Probability |
|---|---|---|---|---|
| B | 2 km | 0.5 | $0.5 \times 0.25 = 0.125$ | 0.49 |
| C | 4 km | 1.6 | $1.6 \times 0.0625 = 0.100$ | 0.40 |
| D | 5 km | 0.7 | $0.7 \times 0.04 = 0.028$ | 0.11 |

The total weight is 0.253. C is twice as far as B, but because it carries three times the pheromone it nearly keeps up with it: earlier ants have "taught" that tours through C were good. D is both far and low in pheromone, so its probability is low but not zero, which keeps exploration alive.

**In short:** each ant builds its tour with probabilities combining pheromone and closeness; when the tours end, pheromone evaporates and short tours leave more pheromone on their roads.

## Simulation: the recycling truck

<!-- sim -->

**How to read the chart:** the orange square is the depot and the white dots are 15 containers. The thickness and darkness of the purple lines is the amount of pheromone on each road (roads weaker than 6% of the strongest one aren't shown). The dashed green line is the best route so far. When "One choice" builds a single ant's route, the orange line is the ant's path, light orange dots are the containers it has visited, and the numbers give the probabilities of the three most likely candidates. In the chart, the green line is the best route, the orange line each iteration's best, the blue line the average of that iteration's ants, and the dashed grey line the shortest possible route (73.0 km, computed exactly with dynamic programming).

We ran each setting with 30 seeds for 100 iterations each:

- **Default (10 ants, $\alpha = 1$, $\beta = 3$, $\rho = 0.3$):** 25 of 30 runs found the shortest route, at iteration 7 (median).
- **$\beta = 0$ (ignore distance):** none found it; the median best route was 112 km. Pheromone on its own learns very slowly, because it knows nothing at the start.
- **$\alpha = 0$ (ignore pheromone):** 7 of 30; each iteration becomes an independent random greedy search based on closeness and the colony never learns.
- **$\alpha = 2$ (pheromone too strong):** 9 of 30; the colony locks onto a route at iteration 2 (median) and can't get out. This is **stagnation** in ACO, that is, premature convergence.
- **Evaporation $\rho = 0.02$:** 29 of 30 found it, but even at iteration 100 the ants averaged 83 km: old trails fade slowly, so the colony stays spread out. **$\rho = 0.9$:** 18 of 30; the colony remembers almost only the last iteration and locks onto a single route fast.
- **Number of ants:** with 3 ants 6 of 30 found it, with 25 ants all 30 did.

The number of possible routes is $15!/2 \approx 654$ billion; the default colony typically found the shortest route after building about 70 routes.

**In short:** in ACO the balances between pheromone (α) and closeness (β) and between remembering and forgetting (ρ) are decisive; if pheromone dominates the colony locks in early, and if closeness isn't used it learns very slowly.

## Advanced versions of ACO

The biggest problem of the original Ant System is stagnation: once a few roads get very strong, all ants build the same tour and the search stops. Later versions solve this in different ways:

- **Elitist Ant System:** extra pheromone is added to the best tour so far in every iteration. It converges faster but also raises the risk of stagnation. The simulation's "extra on the best route so far" option is this.
- **Ant Colony System (ACS, Dorigo and Gambardella, 1997):** with some probability ants directly pick the best candidate (exploitation); an ant passing along a road lowers that road's pheromone a little, so later ants try different roads (exploration); only the best ant deposits pheromone.
- **MAX-MIN Ant System (MMAS, Stützle and Hoos, 2000):** only the best ant deposits pheromone, and pheromone values are kept between a lower and an upper bound. Thanks to the lower bound no road's probability drops to zero; thanks to the upper bound no road can dominate completely. It is one of the most effective versions against stagnation.
- **Combining with local search:** in practice the best ACO results come when each ant's tour is improved with a local search like [2-opt](#heuristik-temel). Dorigo and Stützle's book (Ant Colony Optimization, 2004) stresses this too: ACO is a good generator of starting points and local search a good polisher.

There is also a difference in tone between sources: texts introducing ACO often put the inspiration from nature in front. The operations research side reminds us that on large TSP instances specialised algorithms (the Lin-Kernighan heuristic, exact solvers like Concorde) usually beat ACO. ACO's real strength is its flexibility when a problem can be expressed as building a path on a graph and the constraints are messy (vehicle routing with time windows, sequential job planning).

**In short:** versions like ACS and MMAS reduce stagnation by bounding pheromone and letting only good ants update it; the best results come from combining ACO with local search.

## In Python

```python
import numpy as np, pandas as pd, itertools

# 1) double bridge experiment: a short (1 unit) and a long (2 units) path from nest to food
tau = np.array([1.0, 1.0]); length = np.array([1.0, 2.0]); rng = np.random.default_rng(0); rows = []
for it in range(1, 11):
    p = tau / tau.sum()                                        # α = 1: probability proportional to pheromone
    choice = rng.random(20) < p[1]                             # 20 ants; True = long path
    tau *= 1 - 0.3                                             # 30% evaporation
    tau += np.bincount(choice.astype(int), minlength=2) / length   # each ant deposits 1/length
    rows.append([it, round(p[0], 3), int((~choice).sum())])
print(pd.DataFrame(rows, columns=['iteration', 'P(short path)', 'ants on short path']).to_string(index=False))

# 2) recycling truck: depot + 15 containers, km
P = np.array([[10, 10], [15.8, 15.9], [10.3, 5.9], [1.5, 7.8], [8.3, 1.4], [1.4, 19.5], [12.9, 5], [8.8, 19], [13.4, 1.7],
              [17.2, 1.7], [13.4, 17], [4.8, 17.5], [4.4, 6.7], [15.8, 6.5], [3.3, 13.8], [9, 15.7]])
n = len(P); D = np.linalg.norm(P[:, None] - P[None], axis=2); np.fill_diagonal(D, np.inf)
tour_len = lambda t: sum(D[t[i], t[(i + 1) % n]] for i in range(n))

def held_karp():                                               # exact shortest tour: dynamic programming, O(2^n n^2)
    dp = {(1, 0): 0.0}
    for size in range(2, n + 1):
        for sub in itertools.combinations(range(1, n), size - 1):
            S = 1 | sum(1 << k for k in sub)
            for j in sub:
                prev = S ^ (1 << j)
                dp[(S, j)] = min(dp[(prev, k)] + D[k, j] for k in ([0] if prev == 1 else sub) if k != j and (prev, k) in dp)
    full = (1 << n) - 1
    return min(dp[(full, j)] + D[j, 0] for j in range(1, n))

def ant_system(m=10, alpha=1, beta=3, rho=0.3, iters=100, seed=0):
    rng = np.random.default_rng(seed); tau = np.full((n, n), 1 / (n * 80)); eta = 1 / D; best = np.inf
    for it in range(iters):
        tours = []
        for _ in range(m):
            t = [0]; left = np.ones(n, bool); left[0] = False
            while left.any():
                w = (tau[t[-1]] ** alpha) * (eta[t[-1]] ** beta) * left
                t.append(rng.choice(n, p=w / w.sum())); left[t[-1]] = False
            tours.append(t)
        L = np.array([tour_len(t) for t in tours])
        tau *= 1 - rho                                         # evaporation
        for t, l in zip(tours, L):                             # each ant deposits 1/L of pheromone
            for a, b in zip(t, t[1:] + t[:1]): tau[a, b] += 1 / l; tau[b, a] += 1 / l
        best = min(best, L.min())
    return best

opt = held_karp(); print(f'shortest possible tour (Held-Karp): {opt:.2f} km')
settings = {'default (m=10, α=1, β=3, ρ=0.3)': {}, 'β=0 (ignore distance)': {'beta': 0}, 'α=0 (ignore pheromone)': {'alpha': 0},
            'α=2 (pheromone too strong)': {'alpha': 2}, 'ρ=0.9 (fast evaporation)': {'rho': 0.9}, '25 ants': {'m': 25}}
rows = []
for name, kw in settings.items():
    r = np.array([ant_system(seed=s, **kw) for s in range(20)])
    rows.append([name, np.median(r).round(2), r.max().round(2), int((r < opt + 0.01).sum())])
print(pd.DataFrame(rows, columns=['setting', 'median best', 'worst', 'runs finding the optimum (of 20)']).to_string(index=False))
```

Output:

```
 iteration  P(short path)  ants on short path
         1          0.500                  12
         2          0.730                  17
         3          0.844                  16
         4          0.864                  18
         5          0.898                  19
         6          0.927                  15
         7          0.904                  20
         8          0.937                  17
         9          0.932                  20
        10          0.954                  19
shortest possible tour (Held-Karp): 73.01 km
                        setting  median best  worst  runs finding the optimum (of 20)
default (m=10, α=1, β=3, ρ=0.3)        73.01  73.01                                20
          β=0 (ignore distance)       115.01 124.28                                 0
         α=0 (ignore pheromone)        75.62  79.96                                 1
     α=2 (pheromone too strong)        73.01  82.54                                13
       ρ=0.9 (fast evaporation)        73.01  77.82                                16
                        25 ants        73.01  73.01                                20
```

The key points of the code: the double bridge part shows how the process we computed by hand with expected values looks with random ants; the ant counts fluctuate from iteration to iteration, but the probability keeps shifting to the short path. The Held-Karp function computes the shortest tour exactly (a few seconds for 16 points; the time grows exponentially with the number of points, and at 30 points it is no longer feasible). `ant_system` is the same algorithm as in the simulation. The table repeats the simulation's lessons with 20 seeds: with $\beta = 0$ the colony can't learn at all (median 115 km), with $\alpha = 0$ each iteration becomes an independent greedy search, and with $\alpha = 2$ some runs lock in early (the worst at 82.5 km).

## Common problems and how to fix them

**Stagnation: all ants build the same route.** *Fix:* lower $\alpha$, tune evaporation, set pheromone bounds as in MMAS, reset the pheromone and restart when stagnation appears.

**The colony learns very slowly.** There is no or weak heuristic information ($\beta$ small), or evaporation is too low. *Fix:* raise $\beta$ to 2-5, increase $\rho$, use an elitist update.

**Each iteration is very slow.** With $n$ points and $m$ ants an iteration needs $O(m\,n^2)$ operations. *Fix:* candidate lists (choose only among each point's 10-20 nearest neighbours), fewer ants, parallel computation.

**Results are good but not close to the best.** *Fix:* add a local search like 2-opt to each ant's tour; this usually improves the result clearly.

**The initial pheromone value affects the results.** A very large initial value drowns the information from the first iterations, a very small one makes the first chance tours too important. *Fix:* a common choice is $\tau_0 = 1/(n \cdot L_{nn})$, where $L_{nn}$ is the length of the nearest neighbour tour.

**The problem isn't a path on a graph.** ACO's natural domain is path and ordering problems. *Fix:* for continuous problems [PSO](#pso) or differential evolution, and for binary choices a [genetic algorithm](#genetic-algorithm), are usually a better fit.

**In short:** ACO's main problems are stagnation, slow learning and computational cost; pheromone bounds, heuristic information, candidate lists and local search are the main remedies.

## Test yourself

<details><summary>1. A road has 4 units of pheromone and the evaporation rate is 0.25. This iteration two tours of length 10 and 20 used that road. What is the new pheromone (Ant System)?</summary>

$0.75 \times 4 + 1/10 + 1/20 = 3 + 0.1 + 0.05 = 3.15$.
</details>

<details><summary>2. α = 1, β = 1. There are two candidates: X is 2 km away with pheromone 1, Y is 4 km away with pheromone 3. What are their probabilities?</summary>

X: $1 \times 1/2 = 0.5$; Y: $3 \times 1/4 = 0.75$. The total is 1.25; X's probability is 0.4 and Y's 0.6. Y is twice as far but more likely thanks to three times the pheromone.
</details>

<details><summary>3. What would happen without evaporation (ρ = 0)?</summary>

Pheromone would never decrease and would keep accumulating. The trails of chance, poor tours from the first iterations would stay forever; the colony would learn slowly and could lock onto the roads that got strong first. Pheromone values would also grow without bound.
</details>

<details><summary>4. Why is the lower pheromone bound in the MAX-MIN Ant System important?</summary>

Thanks to the lower bound, no road's pheromone, and hence no road's probability of being chosen, drops to zero. So even if the colony locks onto a route, ants keep trying other roads now and then; this is a safeguard against stagnation.
</details>

<details><summary>5. Which kinds of problems does ACO fit naturally, and which not?</summary>

It fits problems that can be expressed as building a path or ordering step by step on a graph: the travelling salesman, vehicle routing, job sequencing, network routing. It doesn't fit continuous parameter optimization naturally; PSO or differential evolution suit that better.
</details>

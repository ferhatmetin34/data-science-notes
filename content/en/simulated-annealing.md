## Why does this topic exist?

On the [heuristic search basics](#heuristik-temel) page we saw hill climbing's biggest weakness: it gets stuck on the first local hill because it never makes a bad move. But sometimes you have to go down a little before you can climb a higher hill. **Simulated annealing (SA)** applies this idea in a measured way: it also accepts bad moves, but with a probability that shrinks over time.

The name comes from metallurgy. When a blacksmith heats steel to a high temperature and cools it slowly (annealing), the atoms move freely while hot and settle into the most orderly, lowest-energy crystal structure as it cools. If the metal is cooled fast (quenching), the atoms freeze in their disordered places and the metal becomes brittle. In SA the "energy" is the objective function (the route length), and the "temperature" is how much tolerance there is for bad moves. At high temperature the algorithm roams the map freely; at low temperature it turns into a hill climber that only improves.

> **In real life:** SA was proposed in 1983 by Kirkpatrick, Gelatt and Vecchi at IBM to solve the placement problem of computer chips: placing thousands of circuit elements on a chip so that the wiring between them is as short as possible. Today it is still used in chip design software, airline crew scheduling and school timetabling.

**In short:** simulated annealing adds the rule "sometimes accept a bad move too, but do it less and less over time" to hill climbing, and so it can escape local optima.

## The acceptance rule: the Metropolis criterion

We propose a neighbouring solution of the current one and call the change in the objective function $\Delta$ (in minimization, $\Delta > 0$ means getting worse). The rule:

$$P(\text{accept}) = \begin{cases} 1 & \Delta \le 0 \\ e^{-\Delta / T} & \Delta > 0 \end{cases}$$

**Terms:**
- $\Delta$: how much the proposed move changes the objective; in the bakery example, how many km the route gets longer or shorter.
- $T$: the temperature, measured in the same unit as $\Delta$ (km here). When large, bad moves are accepted often; when small, rarely.
- $e^{-\Delta/T}$: the probability of accepting a bad move. In practice a random number $u$ between 0 and 1 is drawn, and the move is accepted if $u < e^{-\Delta/T}$.

This is the rule Metropolis and colleagues proposed in 1953 for physics simulations, and it is also the basis of [MCMC](#bayesian-ml) methods. Murphy (Machine Learning: A Probabilistic Perspective, section 24.6.1) makes the link like this: SA is really a Metropolis-Hastings algorithm sampling from the Boltzmann distribution $p(x) \propto e^{-f(x)/T}$; as $T$ approaches zero, this distribution piles all its probability on the lowest value of $f$.

**With numbers.** With what probability is a move that lengthens the route accepted at different temperatures?

| Temperature | $\Delta$ = 0.5 km | $\Delta$ = 2 km | $\Delta$ = 5 km |
|---|---|---|---|
| $T = 4$ | 0.88 | 0.61 | 0.29 |
| $T = 1$ | 0.61 | 0.14 | 0.007 |
| $T = 0.25$ | 0.14 | 0.0003 | ≈ 0 |

Two things stand out. First, at the same temperature **small worsenings are accepted much more easily than big ones**: at $T = 1$ a half-km longer route is accepted with probability 61%, a 5 km longer one with 0.7%. Second, as the temperature falls, all bad moves become rare: at $T = 0.25$ a 2 km increase is accepted less than once in a thousand. When $T = 0$ no bad move is accepted and SA is exactly hill climbing.

**In short:** an improving move is always accepted and a worsening move with probability $e^{-\Delta/T}$; small worsenings and high temperature make acceptance easier.

## The cooling schedule

The second component of the algorithm is how the temperature falls:

- **Geometric cooling** (the most common): every $M$ moves $T \leftarrow \alpha \cdot T$, with $\alpha$ typically between 0.8 and 0.99. In the simulation $M = 100$ and the default is $\alpha = 0.99$: after 30,000 moves the temperature has fallen to $4 \times 0.99^{300} \approx 0.2$.
- **Linear cooling:** $T_k = T_0 (1 - k/K)$; it reaches zero within a given move budget.
- **Logarithmic cooling:** $T_k = c / \ln(1 + k)$. Geman and Geman (1984) proved that with cooling this slow, the probability that SA finds the best solution goes to 1. But this cooling is so slow that it can't be used in practice.

A difference between sources is worth noting here. Some texts introducing SA say "SA finds the global optimum", relying on this logarithmic cooling theorem. Murphy, on the other hand, stresses that choosing the cooling schedule is hard and that this is SA's main weakness; in section 11.3.2 he also reminds us that such "global optimum" claims only hold under unrealistic assumptions like cooling infinitely slowly. Practice is closer to the second view: SA finds good solutions but gives no guarantee.

**How do we choose the starting temperature?** A common rule is to choose the temperature at which about 80% of bad moves are accepted at the start: $T_0 = -\bar\Delta_+ / \ln(0.8)$, where $\bar\Delta_+$ is the average size of randomly proposed bad moves. In the bakery example, bad 2-opt moves on a random route average 5.9 km, and this rule gives $T_0 \approx 26$. But with our budget of 30,000 moves, starting at $T_0 = 20$ made the result worse (median 102.9 km over 30 seeds), because most moves were spent shuffling the route at random. With $T_0 = 4$ the median was 98.0 km. The "melt it completely" rule fits when the budget is generous; when the budget is limited, a lower start and slower cooling can do better.

**In short:** the temperature is usually lowered geometrically; cooling too fast leads to hill climbing, starting too hot wastes moves, and the best setting depends on the move budget.

## Simulation: the bakery van

<!-- sim -->

**How to read the chart:** on the map the orange square is the bakery, the white dots are the 29 shops and the blue line is the current route. When stepping with "One move", the proposed 2-opt move is shown: for an accepted move, green lines are the new edges and dashed red lines the removed edges; for a rejected move, thick blue lines are the edges that stay and dashed red lines the proposed edges that weren't made. The text below gives $\Delta$, the acceptance probability and the random number drawn. In the top chart, the blue line is the current route length, the green line the best so far, and the dashed grey line the best route found with OR-Tools (95.8 km). The bottom chart shows the temperature falling.

We ran each setting with 30 different seeds for 30,000 moves:

- **Default ($T_0 = 4$, $\alpha = 0.99$, geometric):** median best route 98.0 km; 7 of 30 runs found 95.8 km.
- **Hill climbing ($T_0 = 0$):** median 103.8 km; 1 of 30 found it. It gets stuck in a random 2-opt local optimum.
- **Fast cooling ($\alpha = 0.95$):** median 100.5 km. The temperature falls so fast that the algorithm soon turns into hill climbing.
- **Constant high temperature ($T = 20$):** median 195 km. Bad moves are always accepted, so the route never tidies up; this behaves close to random search.
- **Constant low temperature ($T = 1$):** median 97.7 km and 10 of 30 found the best. That is even better than the default.

The last result is interesting: because the algorithm always keeps the best route so far, a suitable constant low temperature can also work well. In that case the method behaves less like a "cooling" algorithm and more like a Metropolis sampler wandering around good solutions. There are studies in the literature reporting that constant-temperature SA does as well as the cooling version on many problems. But finding the right constant temperature is as hard as finding a good cooling schedule.

**In short:** SA escapes the local optima where hill climbing gets stuck by accepting bad moves in moderation; cooling too fast or a constant temperature that is too high destroys that advantage.

## Designing SA: four decisions

An SA implementation consists of four decisions, each chosen to fit the problem:

1. **Solution representation and neighbourhood.** As in hill climbing: 2-opt or moving one stop elsewhere (or-opt) in the TSP, shifting one lesson to another hour in a timetable. The neighbourhood should be small and $\Delta$ quick to compute.
2. **Starting temperature $T_0$.** The acceptance rate rule above, or a few trials.
3. **Cooling schedule and the number of moves at each temperature.** Bigger problems need more moves at each temperature; a common choice is a number proportional to the neighbourhood size.
4. **Stopping criterion.** The temperature falling below a threshold, no improvement for a given number of moves, or running out of time. The result is always the **best solution found**, not the last one.

**Reheating.** Raising the temperature again after a long stretch without improvement; an idea similar to iterated local search (see the [tabu search](#tabu-search) page).

**In short:** to apply SA you choose a neighbourhood, a starting temperature, a cooling schedule and a stopping criterion; the result is always the best solution found.

## SA, hill climbing and the others

| Method | Bad moves | Memory | Solutions at once |
|---|---|---|---|
| Hill climbing | Never | None | 1 |
| Simulated annealing | With a probability that shrinks | None (only the best) | 1 |
| [Tabu search](#tabu-search) | Even if the best allowed neighbour is worse | Recent moves are forbidden | 1 |
| [Genetic algorithm](#genetic-algorithm) | Indirectly, through selection and mutation | The population | Many |

Because SA works with a single solution, it uses little memory and is very short to implement (the function in the Python section is about 15 lines). Its weaknesses are sensitive parameter tuning and the large number of moves it needs. On problems with strong specialised solvers (like OR-Tools for the TSP and vehicle routing), those solvers usually give a better result in less time: in the Python section OR-Tools' guided local search found 95.83 km in 10 seconds.

For continuous problems, SciPy's `dual_annealing` combines SA with a local optimization method; on the 5-dimensional Rastrigin function it found the best value (0) in 10 of 10 seeds.

**In short:** SA is a short, flexible metaheuristic that works with one solution; its parameters are sensitive, and when a good specialised solver exists it is usually slower than that solver.

## In Python

```python
import numpy as np, pandas as pd, math
from ortools.constraint_solver import pywrapcp, routing_enums_pb2
from scipy.optimize import dual_annealing, minimize

# bakery (point 0) and 29 shops, coordinates in km
P = np.array([[10, 10], [15.3, 12], [14, 2.2], [12.5, 19.1], [8.5, 2.6], [18.7, 13.3], [4.2, 13.3], [19.4, 4.5], [16.7, 13.8], [4.7, 4],
              [18.6, 7], [8.9, 13], [8.9, 0.5], [5.4, 9.5], [15.4, 4.1], [14.3, 10], [11, 7.8], [12.7, 5.7], [0.8, 4.2], [12.5, 0.7],
              [18, 0.8], [0.7, 2.3], [6.9, 17.3], [11.2, 13.1], [8.5, 5.4], [14.9, 17.5], [15.5, 0.8], [13.6, 12.7], [19.2, 8.7], [18, 15.2]])
n = len(P); D = np.linalg.norm(P[:, None] - P[None], axis=2)
length = lambda t: D[t, np.roll(t, -1)].sum()

# 1) acceptance probability e^(-Δ/T): the same bad move at different temperatures
print(pd.DataFrame({f'T={T}': [math.exp(-d / T) for d in (0.5, 2, 5)] for T in (4, 1, 0.25)}, index=['Δ=0.5 km', 'Δ=2 km', 'Δ=5 km']).round(4))

# 2) simulated annealing: random 2-opt moves, geometric cooling (every 100 moves T ← α·T)
def anneal(seed, T0=4.0, alpha=0.99, moves=30000):
    rng = np.random.default_rng(seed)
    t = np.r_[0, rng.permutation(np.arange(1, n))]; cur = length(t); best = cur
    for k in range(moves):
        T = T0 * alpha ** (k // 100)
        i, j = sorted(rng.choice(n, 2, replace=False))
        if j - i < 2 or (i == 0 and j == n - 1): continue
        a, b, c, d = t[i], t[i + 1], t[j], t[(j + 1) % n]
        delta = D[a, c] + D[b, d] - D[a, b] - D[c, d]
        if delta <= 0 or (T > 0 and rng.random() < math.exp(-delta / T)):  # Metropolis rule
            t[i + 1:j + 1] = t[i + 1:j + 1][::-1]; cur += delta; best = min(best, cur)
    return best

runs = pd.DataFrame({'hill climbing (T0 = 0)': [anneal(s, T0=0) for s in range(30)],
                     'annealing T0 = 4, alpha = 0.99': [anneal(s) for s in range(30)],
                     'annealing, cooling too fast (alpha = 0.9)': [anneal(s, alpha=0.9) for s in range(30)]})
pd.set_option('display.width', 120); pd.set_option('display.max_columns', 10)
summary = runs.agg(['min', 'median', 'max']).round(2)
summary.loc['runs reaching 95.83'] = (runs <= 95.835).sum()
print(summary.T)

# 3) the same problem with OR-Tools: greedy start + guided local search
m = pywrapcp.RoutingIndexManager(n, 1, 0); r = pywrapcp.RoutingModel(m)
cb = r.RegisterTransitCallback(lambda i, j: int(round(D[m.IndexToNode(i), m.IndexToNode(j)] * 1000)))  # metres, integer
r.SetArcCostEvaluatorOfAllVehicles(cb)
prm = pywrapcp.DefaultRoutingSearchParameters()
prm.first_solution_strategy = routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
prm.local_search_metaheuristic = routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
prm.time_limit.seconds = 10
sol = r.SolveWithParameters(prm); i, tour = r.Start(0), []
while not r.IsEnd(i): tour.append(m.IndexToNode(i)); i = sol.Value(r.NextVar(i))
print(f'OR-Tools guided local search, 10 s: {length(np.array(tour)):.2f} km')

# 4) continuous problem: 5-dimensional Rastrigin with SciPy dual_annealing
rastrigin = lambda x: 10 * len(x) + np.sum(x ** 2 - 10 * np.cos(2 * np.pi * x))
da = [dual_annealing(rastrigin, [(-5.12, 5.12)] * 5, seed=s).fun for s in range(10)]
print(f'dual_annealing, 10 seeds: worst {max(da):.4f}, reached 0 in {sum(d < 1e-6 for d in da)} of 10')
```

Output:

```
             T=4     T=1  T=0.25
Δ=0.5 km  0.8825  0.6065  0.1353
Δ=2 km    0.6065  0.1353  0.0003
Δ=5 km    0.2865  0.0067  0.0000
                                             min  median     max  runs reaching 95.83
hill climbing (T0 = 0)                     97.62  103.82  109.99                  0.0
annealing T0 = 4, alpha = 0.99             95.83   98.31  101.85                  4.0
annealing, cooling too fast (alpha = 0.9)  95.83  101.42  106.17                  1.0
OR-Tools guided local search, 10 s: 95.83 km
dual_annealing, 10 seeds: worst 0.0000, reached 0 in 10 of 10
```

The key points of the code: the acceptance probability table checks the numbers above. The `anneal` function is the same algorithm as in the simulation, run with three settings on 30 seeds each. Because the random number generator differs from the simulation's, the numbers aren't identical, but the table tells the same story. Hill climbing found the best in no run (median 103.8 km). Default SA brought the median down to 98.3 km and found the best in 4 of 30. Fast cooling landed in between. OR-Tools solves the same problem in 10 seconds with the best known value, though without proof of optimality; that's why in a real routing project a specialised solver like OR-Tools should be tried first ([network optimization](#network-opt)).

## Common problems and how to fix them

**The result is no different from hill climbing.** The temperature starts too low or falls too fast. *Fix:* choose $T_0$ so that a substantial share of bad moves is accepted at first, bring $\alpha$ closer to 1, make more moves at each temperature.

**The route never tidies up and the result looks random.** The temperature is too high or never falls. *Fix:* check the cooling; monitor the acceptance rate (it should drop below 5% towards the end).

**The move budget isn't enough.** On large problems SA needs millions of moves. *Fix:* compute $\Delta$ incrementally (only the changed edges), narrow the neighbourhood with candidate lists, start from a good solution (for example nearest neighbour) at a lower $T_0$.

**Parameters work on one problem but not another.** $T$ is in the same unit as $\Delta$; when the problem's scale changes, the temperature must change too. *Fix:* compute $T_0$ automatically from the acceptance rate for every problem; scale the objective function.

**The last solution is worse than the best.** At high temperature the search may have moved away from a good solution. *Fix:* always keep the best so far and return it; if needed, finish with a short hill climb from the best solution.

**Results vary from run to run.** *Fix:* several seeds, reporting the median and worst results.

**In short:** most of SA's problems come from the temperature setting; monitoring the acceptance rate, incremental computation and keeping the best solution are the main remedies.

## Test yourself

<details><summary>1. At T = 2, what is the probability of accepting a move that lengthens the route by 1 km? At T = 0.5?</summary>

$e^{-1/2} \approx 0.61$ and $e^{-1/0.5} = e^{-2} \approx 0.14$.
</details>

<details><summary>2. A move shortens the route by 0.3 km. Is it accepted whatever the temperature?</summary>

Yes. Moves with $\Delta \le 0$, that is, improving or neutral moves, are always accepted.
</details>

<details><summary>3. At the start, bad moves average 3 units. If we want about 80% of bad moves accepted, what should T₀ be?</summary>

$T_0 = -3/\ln(0.8) = 3/0.223 \approx 13.4$.
</details>

<details><summary>4. T₀ = 10 with geometric cooling of α = 0.9 per block. After how many blocks does the temperature fall below 1?</summary>

$10 \times 0.9^k < 1 \Rightarrow k > \ln(0.1)/\ln(0.9) \approx 21.9$, so after 22 blocks.
</details>

<details><summary>5. Why should SA return the best solution found rather than the last one?</summary>

Because SA also accepts bad moves; during the search it may have moved from a good solution to a worse one. Especially if it stops before the temperature reaches zero, the last solution can be worse than the best one visited.
</details>

<details><summary>6. You compared SA with hill climbing on the same move budget and SA came out worse. What are possible reasons?</summary>

The temperature may have started too high and most of the budget was spent wandering at random; the cooling may be too slow for the budget (still hot at the end); or the problem has few local optima and hill climbing is already good. Plotting the acceptance rate and the temperature curve shows the reason.
</details>

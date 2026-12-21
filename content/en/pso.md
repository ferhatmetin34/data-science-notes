## Why does this topic exist?

When a flock of birds searches for food, no bird knows the map. Each bird remembers the best place it has seen, watches where its neighbours are heading, and flies in a direction between the two. Although nobody leads it, the flock gathers where the food is. In 1995 the social psychologist James Kennedy and the engineer Russell Eberhart tried to model this behaviour on a computer and noticed that the model was really an optimization method: **particle swarm optimization (PSO)**.

PSO is designed for problems with continuous variables and no derivatives (or derivatives that are hard to get): the parameters that optimize a simulation's output, the coefficients a model needs to fit the data, the dimensions of an engineering design. Unlike the [genetic algorithm](#genetic-algorithm), it uses neither crossover nor mutation; each particle moves like a point with a velocity in space and learns from the swarm.

> **In real life:** electricity companies use PSO and similar swarm methods when they plan how much each power plant produces at what hour (economic dispatch) to minimise fuel cost, because the plants' cost curves are irregular and gradient-based methods get stuck. PSO is also used in antenna design, in tuning robot controllers (PID), and in searching the hyperparameters of machine learning models.

**In short:** PSO is a search method inspired by bird flocks; each particle moves through a continuous space by combining its own experience with the swarm's.

## Particles, velocity and two memories

For each particle $i$ we keep four things:

- **Position** $x_i$: the current candidate solution (a point on the map, a parameter vector).
- **Velocity** $v_i$: how far and in which direction to go next.
- **Personal best** $p_i$ (pbest): the best position this particle has found so far.
- **Neighbourhood best** $g$ (gbest): the best position found by the swarm (or by the particle's neighbours).

At each step the velocity and position are updated like this:

$$v_i \leftarrow w\,v_i + c_1 r_1 (p_i - x_i) + c_2 r_2 (g - x_i)$$
$$x_i \leftarrow x_i + v_i$$

**Terms:**
- $w$: the **inertia weight**; how much of the previous velocity is kept. When large the particle scans a wide area (exploration), when small it slows down quickly (exploitation).
- $c_1$: the **cognitive coefficient**; how strongly the particle is pulled towards its own best ("I trust my own experience").
- $c_2$: the **social coefficient**; how strongly it is pulled towards the swarm's best ("I trust what the swarm found").
- $r_1, r_2$: random numbers between 0 and 1 drawn afresh at every step (and for every dimension); they vary the movement.
- $p_i - x_i$ and $g - x_i$: the vectors from the particle to its own best and to the swarm's best.
- The velocity is usually clipped at an upper limit ($v_{\max}$); otherwise particles can fly out of the space.

**One step with numbers.** A drone is at (2, 3) with velocity (1, 0). Its own best is (4, 3) and the swarm's best is (6, 7). Let $w = 0.7$, $c_1 = c_2 = 1.5$, and let the random numbers drawn this step be $r_1 = 0.5$, $r_2 = 0.2$:

- Inertia: $0.7 \times (1, 0) = (0.7, 0)$.
- Cognitive pull: $1.5 \times 0.5 \times ((4, 3) - (2, 3)) = 0.75 \times (2, 0) = (1.5, 0)$.
- Social pull: $1.5 \times 0.2 \times ((6, 7) - (2, 3)) = 0.3 \times (4, 4) = (1.2, 1.2)$.
- New velocity: $(0.7 + 1.5 + 1.2,\ 0 + 0 + 1.2) = (3.4, 1.2)$, new position: $(2 + 3.4,\ 3 + 1.2) = (5.4, 4.2)$.

The drone moved in a direction between the good point it knows (to the right) and the better point the swarm knows (up and to the right). Because $r_2$ came out small this step, the social pull stayed weak; next step it could be the other way round.

**In short:** each particle's new velocity is the sum of three parts: part of the old velocity, a pull towards its own best and a pull towards the swarm's best; random coefficients change the strength of the pulls at every step.

## Simulation: a drone swarm over a fire

<!-- sim -->

**How to read the chart:** the map is the same as on the [hill climbing](#heuristik-temel) page, but here it is read as the heat map of a forest fire: yellow is hottest. White dots are drones and white arrows their velocities. Hollow rings show the hottest spot each drone has found, and the red star the swarm's best. When you press "Step", the three parts of the velocity of the thick drone are drawn as separate arrows: grey inertia, blue pull to its own best, orange pull to the swarm's best. Below, the green line is the swarm's best, the blue line the drones' average measurement, and the dashed purple line the swarm's spread.

We ran the simulation with 30 different seeds for 100 steps each ("found the hottest spot" = within 0.5 of the map's highest value):

- **Default (12 drones, $w = 0.7$, $c_1 = c_2 = 1.5$, global):** 16 of 30 runs found it; those that did found it at step 7 (median).
- **Number of drones:** with 5 drones 9 of 30 found it, with 25 drones 21, with 40 drones 27.
- **$c_2 = 0$ (no information sharing):** none found it; the swarm stayed spread out (mean distance 14 cells).
- **Ring topology:** 19 of 30 found it, and the swarm stayed spread out longer.
- **Inertia 0.4 or 0.9:** 16-17 of 30; on this map it barely changes the result, only how fast the swarm gathers.

That last observation shows an important lesson: on this two-dimensional map with only a few hills, what decides the outcome is whether the drones happen to start near the hottest hill, so the most effective parameter is the swarm size. The picture changes as the number of dimensions grows: on the 10-dimensional problem in the Python section, the inertia weight changed the result by a factor of three.

**In short:** the simulation shows that information sharing (c₂) and swarm size are decisive, while inertia matters little in two dimensions and a lot in many.

## Choosing the parameters

**Inertia weight $w$.** $w$ was added in 1998 by Shi and Eberhart (the first PSO didn't have it). There are two common views. Shi and Eberhart suggested decreasing $w$ from 0.9 to 0.4 over the search: exploration at the start, exploitation at the end; this is similar to cooling in [simulated annealing](#simulated-annealing). Clerc and Kennedy (2002), on the other hand, derived fixed values from a mathematical stability analysis (the **constriction factor**): $w \approx 0.729$ and $c_1 = c_2 \approx 1.49$. Today these are the defaults in many libraries. In the Python experiment this setting gave the best PSO result on the 10-dimensional Rastrigin, a median of 7.0.

**$c_1$ and $c_2$.** The balance between them sets exploration and exploitation. With large $c_1$ and small $c_2$, particles roam independently (slow but wide search). With large $c_2$, the swarm quickly gathers at a single point (fast but at risk of premature convergence). Setting $c_2 = 0$ turns the swarm into lone searchers unaware of each other, and the result gets much worse (a median of 86.5 against 9.0 in Python).

**Velocity limit $v_{\max}$.** Usually 10-20% of the search range. Without a limit and with a large $w$, particle speeds can explode.

**Topology.** In **global** (gbest) PSO, everyone knows the swarm's best: it converges fast but risks getting stuck on the first good hill found. In **ring** (lbest) PSO, each particle hears only its two neighbours; good information spreads slowly through the swarm, so different regions are explored for longer. Bratton and Kennedy (2007) recommend the ring topology for standard PSO. Sources don't speak with one voice here either: the global topology is faster on single-peaked, easy problems.

**Swarm size.** Typically 20-50 particles. Each particle means one function evaluation per step; if fitness is expensive, the swarm is kept small.

**In short:** a common and reliable start is Clerc's constriction values (w ≈ 0.73, c₁ = c₂ ≈ 1.49) with the ring topology; setting c₂ to zero destroys the swarm's strength.

## PSO, GA and DE

| | PSO | [Genetic algorithm](#genetic-algorithm) | Differential evolution |
|---|---|---|---|
| Natural domain | Continuous | Binary and combinatorial | Continuous |
| How is a new solution made? | Velocity update | Crossover and mutation | Differences and crossover |
| Memory | Each particle's own best | Only the population | Only the population |
| Information sharing | Through the swarm's best | Selection and crossover | Differences of random individuals |

PSO also has versions for binary problems (binary PSO: the velocity is turned into the probability that a bit is 1), but there a GA is usually more natural. On continuous problems PSO and differential evolution are close rivals; in the Python experiment, with the same evaluation budget, DE did a little better (median 4.0 against 7.0 for PSO's best setting). On the [comparing metaheuristics](#metaheuristik-uygulama) page we look at how to make such comparisons fair.

**In short:** PSO competes with DE on continuous problems, while a GA is usually a better fit for binary and combinatorial ones; all of them strike the same balance of exploration and exploitation with different mechanisms.

## In Python

```python
import numpy as np, pandas as pd
from scipy.integrate import solve_ivp
from scipy.optimize import differential_evolution

def pso(f, lo, hi, n=30, iters=300, w=0.7, c1=1.5, c2=1.5, ring=False, seed=0):
    rng = np.random.default_rng(seed); d = len(lo); vmax = 0.2 * (hi - lo)
    x = rng.uniform(lo, hi, (n, d)); v = rng.uniform(-vmax, vmax, (n, d))
    fx = np.array([f(p) for p in x]); pb, pf = x.copy(), fx.copy()
    for _ in range(iters):
        if ring:                                               # each particle sees the best of itself and its two neighbours
            nb = np.stack([np.roll(pf, 1), pf, np.roll(pf, -1)])
            k = nb.argmin(0); idx = (np.arange(n) + np.array([-1, 0, 1])[k]) % n; g = pb[idx]
        else:
            g = pb[pf.argmin()]                                # the swarm's best (minimization)
        r1, r2 = rng.random((n, d)), rng.random((n, d))
        v = w * v + c1 * r1 * (pb - x) + c2 * r2 * (g - x)     # inertia + cognitive + social
        v = np.clip(v, -vmax, vmax); x = np.clip(x + v, lo, hi)
        fx = np.array([f(p) for p in x]); better = fx < pf
        pb[better], pf[better] = x[better], fx[better]
    return pf.min(), pb[pf.argmin()]

# 1) 10-dimensional Rastrigin (best value 0): effect of the parameters, 20 seeds per setting
rastrigin = lambda x: 10 * len(x) + np.sum(x ** 2 - 10 * np.cos(2 * np.pi * x))
lo, hi = np.full(10, -5.12), np.full(10, 5.12)
settings = {'w=0.7, c1=c2=1.5 (global)': {}, 'w=0.7 ring topology': {'ring': True}, 'w=0.4 (low inertia)': {'w': 0.4},
            'w=0.9 (high inertia)': {'w': 0.9}, 'c2=0 (no sharing)': {'c2': 0}, 'Clerc constriction w=0.729, c=1.49': {'w': 0.729, 'c1': 1.49, 'c2': 1.49}}
rows = []
for name, kw in settings.items():
    r = [pso(rastrigin, lo, hi, seed=s, **kw)[0] for s in range(20)]
    rows.append([name, np.median(r), np.min(r), np.max(r)])
de = [differential_evolution(rastrigin, list(zip(lo, hi)), seed=s, maxiter=300, popsize=3, polish=False).fun for s in range(20)]
rows.append(['differential evolution (similar budget)', np.median(de), np.min(de), np.max(de)])
pd.set_option('display.width', 120)
print(pd.DataFrame(rows, columns=['setting', 'median', 'best', 'worst']).round(2).to_string(index=False))

# 2) black-box calibration: fitting an SIR model to the daily case counts of a flu outbreak
def sir_cases(beta, gamma, i0, days=60, N=50000):
    sol = solve_ivp(lambda t, y: [-beta * y[0] * y[1] / N, beta * y[0] * y[1] / N - gamma * y[1]],
                    (0, days), [N - i0, i0], t_eval=np.arange(days + 1), rtol=1e-6)
    S = sol.y[0]; return -np.diff(S)                            # new cases per day
true = (0.42, 0.20, 8)
obs = np.random.default_rng(1).poisson(sir_cases(*true))
loss = lambda p: np.mean((sir_cases(*p) - obs) ** 2)
best, p = pso(loss, np.array([0.1, 0.05, 1]), np.array([1.0, 0.5, 50]), n=20, iters=60, seed=0)
print('true beta, gamma, I0:', true, '| PSO estimate:', p.round(3), '| R0 true', round(true[0] / true[1], 2), 'estimated', round(p[0] / p[1], 2))
```

Output:

```
                                setting  median  best  worst
              w=0.7, c1=c2=1.5 (global)    8.95  2.98  17.91
                    w=0.7 ring topology    9.13  4.02  14.98
                    w=0.4 (low inertia)   14.44  4.97  42.78
                   w=0.9 (high inertia)   24.50 15.53  47.59
                      c2=0 (no sharing)   86.52 63.63 103.04
     Clerc constriction w=0.729, c=1.49    7.00  2.98  13.93
differential evolution (similar budget)    4.02  2.00  12.03
true beta, gamma, I0: (0.42, 0.2, 8) | PSO estimate: [0.433 0.211 7.188] | R0 true 2.1 estimated 2.05
```

The key points of the code: the `pso` function is a vectorised version of the simulation's algorithm; in the ring topology each particle uses the best among itself and its two neighbours. Each row of the Rastrigin table is the result of 20 seeds, and each run does 30 particles × 300 steps = 9,000 evaluations; DE was run with roughly the same budget. High inertia (0.9) delayed the swarm settling and pushed the median up to 24.5; low inertia (0.4) gathered the swarm too early (14.4). The second part shows PSO's real strength: it found three parameters of an epidemic model without ever using the model's derivative, only by asking "how well does a simulation with these parameters fit the data?". The true $R_0$ was 2.1 and the estimate 2.05. In real projects you can use libraries like `pyswarms` or Optuna's samplers.

## Common problems and how to fix them

**The swarm gathers on the first hill it finds and stays there (premature convergence).** *Fix:* the ring topology, a larger swarm, lowering $c_2$ a little, restarting some particles at random when the spread gets very low.

**Particles fly out of the space and the swarm never gathers.** $w$ is too large or there is no velocity limit. *Fix:* set $v_{\max}$, keep $w$ below 1, or use Clerc's constriction values.

**Particles pile up at the boundaries.** If the velocity isn't reset when the position is clipped, the particle "sticks" to the wall. *Fix:* zero or reflect the velocity at the boundary; scale the variables and choose the search range to fit the problem.

**The variables have very different scales.** If one parameter is in 0-1 and another in 0-10,000, the same $v_{\max}$ is far too big for one and far too small for the other. *Fix:* scale all variables to [0, 1], or set the velocity limit for each dimension from its range (as in the Python code).

**Fitness is expensive to compute.** *Fix:* a small swarm, parallel evaluation, or [Bayesian optimization](#bayesian-opt) when the budget is very tight.

**There are constraints.** PSO naturally knows only box bounds. *Fix:* a penalty function (as on the [genetic algorithm](#genetic-algorithm) page), or a comparison rule that always prefers valid solutions over invalid ones.

**In short:** PSO's problems are premature convergence, exploding velocities, piling up at boundaries, scale differences, expensive fitness and constraints; the remedies are topology, velocity limits, scaling and penalty functions.

## Test yourself

<details><summary>1. A particle is at (1, 1) with velocity (0, 2). Its own best is (3, 1) and the swarm's best is (1, 5). w = 0.5, c₁ = c₂ = 2, r₁ = 0.5, r₂ = 0.25. What are the new velocity and position?</summary>

Inertia $0.5 \times (0, 2) = (0, 1)$. Cognitive $2 \times 0.5 \times (2, 0) = (2, 0)$. Social $2 \times 0.25 \times (0, 4) = (0, 2)$. Velocity $(2, 3)$, new position $(3, 4)$.
</details>

<details><summary>2. What happens if c₁ = 0?</summary>

Particles forget their own bests and are pulled only towards the swarm's best. The swarm gathers at one point very quickly, which raises the risk of premature convergence.
</details>

<details><summary>3. If the swarm's best is exactly where a particle is, and that particle's own best is the same point, how does it move?</summary>

Both pull terms are zero ($p_i - x_i = g - x_i = 0$); the particle moves only by inertia, that is, $w$ times its previous velocity, and slows down every step. If it finds no better point, it is pulled back. That's why the best particle can be the swarm member that "marks time"; some PSO variants add a special random search for it.
</details>

<details><summary>4. Which converges faster, the global or the ring topology, and which is more reliable on multi-peaked problems? Why?</summary>

The global topology converges faster, because good information reaches the whole swarm in one step. The ring topology is more reliable on multi-peaked problems, because information spreads slowly and different parts of the swarm keep exploring different hills for longer.
</details>

<details><summary>5. One parameter lies between 0 and 1, another between 0 and 1,000. What happens if the velocity limit is 5 for both dimensions?</summary>

In the first dimension a single step overshoots the whole range and particles keep hitting the boundaries; in the second the steps are tiny and the search crawls. You need to scale the variables or choose the velocity limit for each dimension from its range.
</details>

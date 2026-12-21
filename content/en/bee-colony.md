## Why does this topic exist?

Honey bees solve the problem of finding food through a division of labour. In a colony some bees work known flower patches and, back at the hive, use a "waggle dance" to tell where a patch is and how rich it is. Bees waiting in the hive watch these dances and go more often to the patches danced more enthusiastically, that is, the richer ones. When a patch runs out it is abandoned, and a few bees set out to search for new patches at random. In 2005 Derviş Karaboğa at Erciyes University in Turkey turned this behaviour into an optimization method: the **artificial bee colony (ABC)**. It is one of the most cited metaheuristics in the world to come out of Turkey.

After ABC, dozens of nature-inspired algorithms were proposed: firefly, cuckoo, grey wolf, bat, whale... The second half of this page takes a critical look at this "algorithm zoo": an algorithm carrying the name of a new animal doesn't mean it contains a genuinely new idea.

> **In real life:** ABC has been used in continuous optimization problems such as placing capacitors in power grids, minimising the weight of structural elements, choosing thresholds in image processing and training neural network weights. Its code is short and it has few parameters to tune (the number of patches and the limit).

**In short:** ABC is a continuous optimization method that imitates the division of labour among bees; whether many of the "nature-inspired" algorithms that followed it are genuinely new is debatable.

## Three kinds of bees

In ABC each **food source** (flower patch) is a candidate solution and its richness is its fitness. An iteration has three phases:

**1. Employed bees.** Each patch has one employed bee. The bee tries a new point near its patch. The new point is made using another randomly chosen patch $k$, changing only one dimension $j$:

$$v_{ij} = x_{ij} + \phi_{ij}\,(x_{ij} - x_{kj})$$

**Terms:**
- $x_i$: the position of patch $i$ (a parameter vector); $x_{ij}$ is its $j$-th component.
- $x_k$: another randomly chosen patch; it sets the direction and size of the step.
- $\phi_{ij}$: a random number between $-1$ and $1$.
- $v_i$: the candidate point; only its $j$-th component differs from $x_i$.

If the new point is better the bee moves there (greedy selection) and the patch's **trial counter** is reset; otherwise the counter goes up by one.

*With numbers:* let the patch be $x_i = (3, 7)$, the randomly chosen patch $x_k = (5, 2)$, the dimension to change the first, and $\phi = -0.4$. Then $v_{i1} = 3 + (-0.4) \times (3 - 5) = 3 + 0.8 = 3.8$; the new candidate is $(3.8, 7)$.

**2. Onlooker bees.** The onlookers waiting in the hive choose patches with probability proportional to their richness (a roulette wheel) and try a new point near the chosen patch in the same way as the employed bees:

$$p_i = \frac{\text{fit}_i}{\sum_{n} \text{fit}_n}, \qquad \text{fit}_i = \frac{1}{1 + f(x_i)} \ \ (\text{in minimization, for } f \ge 0)$$

**Terms:**
- $\text{fit}_i$: the patch's fitness; in minimization it grows as the cost $f$ shrinks.
- $p_i$: the probability that an onlooker chooses patch $i$.

*With numbers:* if three patches cost 1, 3 and 9, their fitness values are 0.5, 0.25 and 0.1, and their probabilities $0.5/0.85 = 0.59$, $0.29$ and $0.12$. Good patches attract more onlookers: this is the **exploitation** part of the search.

**3. Scout bees.** A patch whose trial counter exceeds the **limit** is considered exhausted and abandoned; its employed bee becomes a scout and finds a new random patch in the search space. This is the **exploration** part of the search and keeps the colony from getting stuck on an exhausted local hill.

**In short:** employed bees try near every patch, onlookers concentrate on rich patches, and scouts leave exhausted patches to find new random places; the limit sets the balance between the two.

## Simulation: the nectar map

<!-- sim -->

**How to read the chart:** the map is the same as on the [hill climbing](#heuristik-temel) and [PSO](#pso) pages; here it is read as nectar richness. Yellow circles are flower patches; the number beside each is its trial counter (shown in red one step before the limit). When stepping with "Next phase", white lines are accepted tries and dashed red lines rejected ones; in the scout phase the abandoned patch is marked ✕ and the path to the new patch is a dashed black line. The red star is the richest point found so far.

We ran the simulation with 30 seeds for 60 iterations each:

- **Default (8 patches, limit 8):** 20 of 30 found the richest point on the map, at iteration 16 (median).
- **Limit 1:** 21 of 30, but at iteration 25 (median); patches are abandoned so quickly that the search gets close to random search.
- **Limits 15 and 40:** 27 and 28 of 30. On this two-dimensional map the result is good even though scouts rarely go out, because the employed bees' steps use other patches' positions, so patches can also move towards each other.
- **4 patches:** 18 of 30; **16 patches:** 26 of 30 (but with twice the measurements).

On the 10-dimensional problem in the Python section, the limit matters much more: with limit 5 the median cost is 47.8, with limit 100 it is 0.

**In short:** in the simulation you can follow the jobs of the three kinds of bees separately; in low dimensions the limit affects the result little, in high dimensions a lot.

## A critical look: a new animal, a new algorithm?

After the 2000s the number of nature-inspired metaheuristics exploded: firefly (2008), cuckoo search (2009), the bat algorithm (2010), grey wolf optimization (2014), whale optimization (2016) and hundreds more. Kenneth Sörensen's 2015 paper "Metaheuristics: the metaphor exposed" is the best-known critique of this trend. Its main points are:

- **The metaphor gets mistaken for the idea.** Describing an algorithm as "wolves encircling their prey" or "fireflies attracted to brightness" can hide what it actually does mathematically. Analyses by Camacho-Villalón, Dorigo and Stützle (2023) showed that the grey wolf, firefly and bat algorithms are largely variants of [PSO](#pso) written in different terms. Weyland (2010) likewise showed that harmony search is a special case of a known evolution strategy.
- **Comparisons are unfair.** New algorithms are often compared with untuned old ones, with different evaluation budgets, or with few seeds ([comparing metaheuristics](#metaheuristik-uygulama)).
- **Test functions can mislead.** Some algorithms look very good on test functions whose best point is exactly at the centre (zero), thanks to a bias pulling the search towards the centre; once the function is shifted, the advantage disappears.

ABC itself is a nice example of that last point. ABC changes **only one dimension** at each step. On **separable** functions like Rastrigin, where each variable can be optimized independently of the others, this strategy is very strong. In the Python experiment ABC found exactly 0 on the 10-dimensional Rastrigin (median over 20 seeds); differential evolution stayed at 3.98 with the same budget. But when the axes of the same function are rotated (so the variables depend on each other) the picture flips: ABC's median became 41.4 and DE's 35.1. Saying "ABC beats DE" from a single test function would therefore be misleading.

This critique doesn't mean that ABC or the other methods don't work. The practical lesson is: don't trust a new algorithm without understanding what it does mathematically and comparing it fairly with well-tuned classic methods (DE, CMA-ES, PSO, GA).

**In short:** many "new" nature-inspired algorithms are old ideas rewritten with new metaphors; an algorithm's success can depend on the structure of the test function, so fair and varied comparison is essential.

## Other swarm algorithms in brief

| Algorithm | Metaphor | What it does mathematically |
|---|---|---|
| Firefly | A dim firefly flies to a brighter one; light fades with distance | Each individual approaches better ones with an attraction that weakens with distance; close to PSO |
| Cuckoo search | Lays its eggs in other birds' nests | A random walk with Lévy flight (occasionally very large) steps, and renewal of part of the worse solutions |
| Grey wolf | Alpha, beta and delta wolves encircle the prey | Each individual takes a noisy step towards the average of the best three |
| Harmony search | Musicians improvising | An evolution strategy that picks components from the population and adds small noise |

All of these share the same two components: a pull towards good solutions (exploitation) and random moves (exploration). When judging a method, look at how these two components are built, not at the metaphor.

**In short:** firefly, cuckoo, grey wolf and harmony search combine a pull towards good solutions with random exploration in different ways; most are close relatives of PSO or evolution strategies.

## In Python

```python
import numpy as np, pandas as pd
from scipy.optimize import differential_evolution

rastrigin = lambda x: 10 * len(x) + np.sum(x ** 2 - 10 * np.cos(2 * np.pi * x))
d, lo, hi = 10, -5.12, 5.12

def abc(f, sn=20, limit=100, cycles=225, seed=0):
    rng = np.random.default_rng(seed)
    X = rng.uniform(lo, hi, (sn, d)); F = np.array([f(x) for x in X]); trial = np.zeros(sn, int); evals = sn
    def try_near(i):
        nonlocal evals
        k = rng.choice([j for j in range(sn) if j != i]); dim = rng.integers(d)
        v = X[i].copy(); v[dim] = np.clip(X[i, dim] + rng.uniform(-1, 1) * (X[i, dim] - X[k, dim]), lo, hi)
        fv = f(v); evals += 1
        if fv < F[i]: X[i], F[i], trial[i] = v, fv, 0                     # greedy selection
        else: trial[i] += 1
    for _ in range(cycles):
        for i in range(sn): try_near(i)                                    # employed bees
        fit = 1 / (1 + F); p = fit / fit.sum()                             # fitness for minimization
        for i in rng.choice(sn, sn, p=p): try_near(i)                      # onlooker bees
        w = trial.argmax()
        if trial[w] > limit:                                               # scout bee
            X[w] = rng.uniform(lo, hi, d); F[w] = f(X[w]); trial[w] = 0; evals += 1
    return F.min(), evals

# the same function with rotated axes: the variables are no longer independent
Q, _ = np.linalg.qr(np.random.default_rng(42).normal(size=(d, d)))
rotated = lambda x: rastrigin(np.clip(Q @ x, lo, hi))

rows = []
for name, f in [('Rastrigin', rastrigin), ('rotated Rastrigin', rotated)]:
    for limit in (5, 100):
        r = [abc(f, limit=limit, seed=s)[0] for s in range(20)]
        rows.append([name, f'ABC, limit {limit}', np.median(r), np.max(r)])
    de = [differential_evolution(f, [(lo, hi)] * d, seed=s, maxiter=300, popsize=3, polish=False, tol=0, atol=0).fun for s in range(20)]
    rows.append([name, 'differential evolution', np.median(de), np.max(de)])
print('evaluations per run: ABC', abc(rastrigin)[1], '| DE about', 30 * 301)
print(pd.DataFrame(rows, columns=['function (10 dims)', 'method', 'median', 'worst']).round(2).to_string(index=False))
```

Output:

```
evaluations per run: ABC 9020 | DE about 9030
function (10 dims)                 method  median  worst
         Rastrigin           ABC, limit 5   47.77  78.93
         Rastrigin         ABC, limit 100    0.00   1.04
         Rastrigin differential evolution    3.98  11.94
 rotated Rastrigin           ABC, limit 5   76.82  98.49
 rotated Rastrigin         ABC, limit 100   41.38  58.72
 rotated Rastrigin differential evolution   35.14  46.22
```

The key points of the code: the `abc` function is Karaboğa's original algorithm: employed and onlooker bees use the same `try_near` function, and only which patch gets tried differs. Each method was run with the same budget (about 9,000 evaluations) and 20 seeds; we passed `tol=0` so DE wouldn't stop early. The rotated Rastrigin is the same function computed on coordinates multiplied by a random rotation matrix $Q$: the location and number of the hills stay the same, they just stop being aligned with the axes. The effect of the limit is clear too: with limit 5 patches are abandoned so often that ABC did poorly on both functions.

## Common problems and how to fix them

**The colony converges slowly.** Since only one dimension changes per step, progress is slow in high dimensions. *Fix:* ABC variants that change several dimensions at once, "gbest-guided ABC" that brings the best solution into the step, or DE or CMA-ES if dependencies between variables are strong.

**The limit is too small.** Patches are abandoned before they get a chance to improve and the search turns random. *Fix:* Karaboğa's suggestion is limit = number of patches × number of dimensions; start there and tune.

**The limit is too large.** Scouts never go out and exploration fades. *Fix:* lower the limit, or force a scout out when diversity gets very low.

**An algorithm looks great in its paper but poor on my problem.** *Fix:* compare it on shifted and rotated test functions, with the same budget and against well-tuned classic methods; test it with several seeds on instances of your own problem.

**Not knowing which swarm algorithm to pick.** *Fix:* look at the structure of the problem first (continuous or discrete, constrained, expensive evaluations); for continuous problems start with well-studied methods like DE and CMA-ES, and use newer ones only if they win a fair comparison.

**In short:** ABC's problems are the slowness of one-dimensional steps and the limit setting; when choosing among nature-inspired algorithms, look at fair comparison and the problem's structure, not at the metaphor.

## Test yourself

<details><summary>1. The patch is x = (4, 6), the randomly chosen patch x_k = (1, 6), the changed dimension the first, and φ = 0.5. What is the candidate point?</summary>

$v_1 = 4 + 0.5 \times (4 - 1) = 5.5$; the candidate is $(5.5, 6)$.
</details>

<details><summary>2. Three patches cost 0, 1 and 4 (minimization). Using fit = 1/(1 + f), what are the onlookers' selection probabilities?</summary>

The fitness values are 1, 0.5 and 0.2, totalling 1.7. The probabilities are $1/1.7 \approx 0.59$, $0.29$ and $0.12$.
</details>

<details><summary>3. Ten tries in a row near the same patch failed and the limit is 8. What happens?</summary>

Since the patch's trial counter exceeded the limit, the patch is abandoned; its employed bee becomes a scout and finds a new random patch in the search space. The counter is reset.
</details>

<details><summary>4. Why can ABC be very good on separable functions but weaker on rotated ones?</summary>

ABC changes a single coordinate at each step. On a separable function every coordinate can be improved independently of the others, so this strategy is very efficient. When the axes are rotated, the good directions are no longer aligned with the coordinate axes, and one-coordinate steps struggle to make progress along them.
</details>

<details><summary>5. A new paper says an algorithm called "eagle hunt optimization" beats PSO on 10 test functions. What questions do you ask?</summary>

What does the algorithm do mathematically, and how does it differ from a known method (PSO or an evolution strategy, for example)? Did both methods run with the same evaluation budget in the comparison, and was PSO well tuned? How many seeds were used, and is the difference statistically significant? Is the best point of the test functions at the centre; is the result the same on shifted and rotated functions?
</details>

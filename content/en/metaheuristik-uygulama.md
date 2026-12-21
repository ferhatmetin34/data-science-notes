## Why does this topic exist?

In this section we have seen seven different heuristic methods, and each looked like it "works" on its own page. Faced with a real problem, which one would you choose? If you look at published papers, almost every new algorithm comes out "better" than the methods it is compared with. On the [bee colony](#bee-colony) page we saw how that can happen: ABC clearly beat differential evolution on separable Rastrigin, but fell behind once the same function was rotated.

Metaheuristics are random, their results vary with the seed, they are sensitive to their parameters, and their success depends on the structure of the problem. So comparing two methods needs even more care than comparing two machine learning models ([model comparison](#model-karsilastirma)). This page covers the rules of a fair comparison, combining methods (hybrid and memetic algorithms), and which tool to reach for on which problem in practice.

> **In real life:** a logistics company's data science team is trying two methods for picking routes inside a warehouse: a genetic algorithm they wrote themselves and a commercial solver from a vendor. In the demo, the vendor shows routes 12% shorter on 5 sample days it chose itself. When the team runs both methods 10 times each on their own last 60 days with the same time limit, the gap shrinks to 3%, and the GA is better on 18 of the 60 days. The purchase decision is based on this comparison, not on the demo.

**In short:** because metaheuristics are random, parameter-sensitive and problem-dependent, comparing them is only reliable with the same budget, many seeds, varied test problems and statistical tests.

## Test functions

Methods are first tried on artificial functions whose properties are known. Since we know where the best value is, we can measure how close a method gets. The functions used in the simulation and the Python section:

$$\text{Sphere: } f(x) = \sum_{i=1}^{d} x_i^2 \qquad \text{Rastrigin: } f(x) = 10d + \sum_{i=1}^{d}\left(x_i^2 - 10\cos(2\pi x_i)\right)$$

$$\text{Rosenbrock: } f(x) = \sum_{i=1}^{d-1}\left(100\,(x_{i+1} - x_i^2)^2 + (1 - x_i)^2\right)$$

**Terms:**
- $x = (x_1, \dots, x_d)$: a $d$-dimensional candidate solution; here each component is in $[-5.12, 5.12]$.
- **Sphere:** a single bowl; best value 0 at $x = 0$. It measures how fast a method converges.
- **Rastrigin:** the cosine term added on top of the bowl creates about 10 pits in each dimension; in 5 dimensions there are roughly $10^5$ local minima. The best value is again 0 at $x = 0$.
- **Rosenbrock:** the best point is at $x = (1, \dots, 1)$, inside a narrow, curved valley; finding the valley is easy, moving along it is hard.

Three properties set the functions apart:

- **Multimodality:** how many local optima there are. Sphere has one, Rastrigin many.
- **Separability:** whether each variable can be optimized independently of the others. Rastrigin is separable; once its axes are rotated with a random rotation matrix (rotated Rastrigin), it isn't.
- **Conditioning:** how differently the function changes in different directions. Rosenbrock's valley is badly conditioned.

There is also **shifting**: moving the best point away from the centre. Some methods unintentionally pull the search towards the centre and gain an unfair advantage on functions whose best point is exactly there. That's why serious comparisons use standard suites made of shifted and rotated functions: Hansen and colleagues' **COCO/BBOB** platform and the test suites of the yearly **CEC** competitions.

**In short:** test functions differ in multimodality, separability and conditioning; a fair comparison uses a varied suite that includes shifted and rotated versions.

## The rules of a fair comparison

**1. The same budget.** Methods are compared with the same number of **function evaluations**, not the same number of "iterations" or "generations". One generation of a 30-individual GA is 30 evaluations; one step of single-solution SA is 1. In the simulation, when we gave differential evolution 3 times the budget, its average rank went from 3.93 to 1.40 and it became "the best method"; with the same budget it was below the middle. If evaluations aren't expensive and the methods' own overheads differ a lot, wall-clock time should also be reported.

**2. Many seeds.** A single run depends on luck. Use at least 15, preferably 25-30 seeds, and report the distribution of results, not just the mean: the median, the interquartile range and the worst result. The mean can be heavily affected by a few very bad runs.

**3. Everyone tuned equally.** Carefully tuning your new method while running its rivals with default parameters is the most common unfairness. Give all methods the same tuning budget; tools like **irace** (López-Ibáñez and colleagues), SMAC or [Optuna](#hiperparametre) are used for this.

**4. Tuning and testing on separate problems.** Tuning parameters on the test problems is like training a model on the test data: the results come out optimistic. A separate set of problems is used for tuning.

**5. Varied problems.** A method that wins on one function can lose on another. In the simulation, on 5-dimensional Rastrigin PSO (average rank 1.53) and GA (1.80) led; on Sphere differential evolution was clearly first (1.00); on Rosenbrock the simplest method, hill climbing with restarts, was best (2.00). This is the "[no free lunch](#heuristik-temel)" theorem in concrete form.

**6. Performance across the budget.** Look at the convergence curve, not just the final value. Fast-converging methods lead with a short budget, methods with strong exploration with a long one. In the simulation, with a budget of 1,000 on Sphere, hill climbing with restarts rose to first place (average rank 1.00). That's why the COCO platform summarises results with curves (ECDFs) showing what share of the targets is reached at each budget.

**7. Statistical testing.** A difference in medians can be luck. For several methods on several problems, Demšar (2006) recommends: rank the methods in each (problem, seed) block, apply the **Friedman test** to the ranks; if the difference is significant, compare the best method with each of the others using the **paired Wilcoxon** test and apply the **Holm correction** to the p-values ([non-parametric tests](#nonparametrik), [multiple testing](#coklu-test)).

**8. Report implementation details too.** Two implementations with the same name can give different results. The simulation's differential evolution (F = 0.5, CR = 0.9) stopped at a median of 5.7 on 5-dimensional Rastrigin; the SciPy implementation in the Python section (dithered F, CR = 0.7) got down to 0.99 with the same budget. Before saying "DE is bad", you need to say which DE.

**In short:** a fair comparison needs the same evaluation budget, many seeds, equal tuning, separate tuning and test problems, varied functions, convergence curves, statistical testing and implementation details written out.

## Simulation: six methods race

<!-- sim -->

**How to read the chart:** the horizontal axis is the number of function evaluations spent, the vertical axis the best value found so far (log scale: each gridline is a tenth of the one above). Each colour is a method; the thick line is the median over all seeds and the light band the middle 50%. A wide band means the method's result depends heavily on the seed. The table gives the median and worst result at the end of the budget, and the last column the average of each method's rank across seeds (1 best, 6 worst). With "unfair comparison", the chosen method gets 3 times the budget; its line is drawn dashed and continues past the point where the others stop.

The numbers in the rules section above come from this simulation (15 seeds, 3,000 evaluations, 5 dimensions). Raising the dimension to 10 changes the ranking again: GA (1.53) and PSO (1.60) take the lead, while differential evolution stays near the bottom (5.00) because its 60-individual population can't produce enough generations within this budget. Lower the number of seeds to 1-3 and run it a few times to see how much the ranking moves.

**In short:** the simulation shows how the methods' ranking changes with the function, dimension, budget and number of seeds, and how budget unfairness distorts the result.

## Hybrid and memetic algorithms

Population-based methods (GA, DE, PSO) scan the space widely but are slow to refine a good point once found. Local search ([hill climbing](#heuristik-temel), gradient methods) is the opposite. Algorithms that combine the two are called **memetic algorithms** (Moscato, 1989): the population finds good regions, and local search goes down to the best point of those regions.

There are two ways to combine them:

- **Lamarckian:** the improved solution found by local search is written back into the population; later generations use it.
- **Baldwinian:** only the improved fitness value is used, the solution isn't changed; the population's diversity is better preserved.

In the Python experiment we gave the last 300 evaluations of differential evolution's budget to an L-BFGS-B local search starting from the best solution. On rotated Rastrigin the median fell from 5.4 to 3.0, and on shifted Rastrigin from 0.0016 to almost zero. SciPy's `dual_annealing` is itself a hybrid: it combines a kind of simulated annealing with local search. In the experiment it had the best average rank (2.13), but gave the second-worst result on rotated Rastrigin (9.9). And the Wilcoxon tests showed the differences between the top three methods weren't significant (p = 0.43 against memetic DE, p = 0.10 against CMA-ES). So there is no evidence to call a "winner".

"ACO + 2-opt" and iterated local search, which we saw on the [ant colony](#ant-colony) page, are combinatorial examples of the same idea. In practice, the best results almost always come from combining a general search strategy with a problem-specific local search.

**In short:** memetic algorithms combine wide search with a population and refinement with local search; in practice the strongest results come from such hybrids.

## Which tool for which problem?

| Problem | Try first | Why |
|---|---|---|
| Continuous, differentiable, convex | Gradient methods, [convex optimization](#convex-opt) | Global optimum guaranteed, and very fast |
| Continuous, differentiable, multimodal | Multi-start L-BFGS, dual annealing | Derivative information is valuable |
| Continuous, black box, cheap evaluations | CMA-ES, differential evolution | The most studied and robust methods for black-box problems |
| Very expensive evaluations (hours) | [Bayesian optimization](#bayesian-opt) | Aims for the best result with few trials |
| Linear objective and constraints | [Linear programming](#linear-programming) | Exact and very fast |
| Integer decisions | [Integer programming](#integer-programming), OR-Tools CP-SAT | Exact solution or a guarantee on the distance to the best |
| Routes and vehicle routing | OR-Tools routing, [network optimization](#network-opt) | Includes specialised heuristics and local search |
| Job sequencing, scheduling | OR-Tools CP-SAT, [tabu search](#tabu-search) | Constraint programming handles complicated rules well |
| Multi-objective | NSGA-II (pymoo, Optuna) | Finds the Pareto front in a single run |
| Hyperparameter search | Optuna (TPE, CMA-ES), [AutoML](#automl) | Ready-made, tested tools |

This table is a starting point. If an exact method exists and the problem size allows it, try that first; turn to metaheuristics only when exact methods don't scale, the objective is a black box, or the constraints are very complicated.

**Python libraries.** `scipy.optimize` (differential_evolution, dual_annealing, basinhopping), `cma` (CMA-ES), `DEAP` (a flexible framework for GAs and genetic programming), `pymoo` (multi-objective optimization, NSGA-II), `pyswarms` (PSO), `nevergrad` (Meta's derivative-free optimization library), Optuna (hyperparameter search) and OR-Tools (routing, scheduling, integer programming).

**In short:** choose the method from the structure of the problem; if exact or specialised solvers exist try them first, CMA-ES and DE for continuous black-box problems, and Bayesian optimization for expensive evaluations.

## In Python

```python
import numpy as np, pandas as pd, cma, warnings
from scipy.optimize import differential_evolution, dual_annealing, minimize
from scipy.stats import friedmanchisquare, wilcoxon
warnings.filterwarnings('ignore')

d, lo, hi, BUDGET, SEEDS = 5, -5.12, 5.12, 3000, 15
Q, _ = np.linalg.qr(np.random.default_rng(42).normal(size=(d, d)))
shift = np.random.default_rng(7).uniform(-3.5, 3.5, d)
ras = lambda x: 10 * len(x) + np.sum(x ** 2 - 10 * np.cos(2 * np.pi * x))
FUNCS = {'sphere': lambda x: np.sum(x ** 2), 'rastrigin': ras,
         'rotated rastrigin': lambda x: ras(np.clip(Q @ x, lo, hi)), 'shifted rastrigin': lambda x: ras(x - shift),
         'rosenbrock': lambda x: np.sum(100 * (x[1:] - x[:-1] ** 2) ** 2 + (1 - x[:-1]) ** 2)}

class Budget:                                         # each method may make at most BUDGET evaluations
    def __init__(s, f): s.f, s.n, s.best = f, 0, np.inf
    def __call__(s, x):
        if s.n >= BUDGET: return 1e12                 # budget used up: later calls don't count
        s.n += 1; v = float(s.f(np.clip(x, lo, hi))); s.best = min(s.best, v); return v

def random_search(f, seed):
    r = np.random.default_rng(seed)
    for _ in range(BUDGET): f(r.uniform(lo, hi, d))

def de(f, seed):                                      # 6 x 5 = 30 individuals: 30 + 99 x 30 = 3,000 evaluations
    differential_evolution(f, [(lo, hi)] * d, seed=seed, popsize=6, maxiter=(BUDGET - 30) // 30, tol=0, atol=0, polish=False)

def de_memetic(f, seed):                              # memetic: DE + local search from the best (L-BFGS-B)
    r = differential_evolution(f, [(lo, hi)] * d, seed=seed, popsize=6, maxiter=(BUDGET - 330) // 30, tol=0, atol=0, polish=False)
    minimize(f, r.x, method='L-BFGS-B', bounds=[(lo, hi)] * d, options={'maxfun': 300})

def annealing(f, seed):
    dual_annealing(f, [(lo, hi)] * d, seed=seed, maxfun=BUDGET)

def cmaes(f, seed):
    es = cma.CMAEvolutionStrategy(np.random.default_rng(seed).uniform(lo, hi, d), 2.0,
                                  {'bounds': [lo, hi], 'seed': seed + 1, 'verbose': -9, 'maxfevals': BUDGET})
    while not es.stop() and f.n < BUDGET:
        X = es.ask(); es.tell(X, [f(x) for x in X])

METHODS = {'random search': random_search, 'differential evolution': de, 'DE + local search (memetic)': de_memetic,
           'dual annealing': annealing, 'CMA-ES': cmaes}
rows = []
for fname, f in FUNCS.items():
    for m, run in METHODS.items():
        for s in range(SEEDS):
            b = Budget(f); run(b, s); rows.append([fname, m, s, b.best, b.n])
R = pd.DataFrame(rows, columns=['function', 'method', 'seed', 'best', 'evals'])
assert R['evals'].max() <= BUDGET
pd.set_option('display.width', 140); pd.set_option('display.max_columns', 10)
print(R.pivot_table(index='method', columns='function', values='best', aggfunc='median').map(lambda v: f'{v:.2g}'))

# each (function, seed) pair is a block: rank the methods within each block, then the Friedman test
wide = R.pivot_table(index=['function', 'seed'], columns='method', values='best')
ranks = wide.rank(axis=1)
print('\naverage rank over 75 blocks:\n', ranks.mean().sort_values().round(2).to_string())
print('Friedman test p =', f'{friedmanchisquare(*[wide[c] for c in wide]).pvalue:.1e}')

# compare the best method with the others using the paired Wilcoxon test, apply the Holm correction
best = ranks.mean().idxmin(); others = [c for c in wide if c != best]
p = np.array([wilcoxon(wide[best], wide[c]).pvalue for c in others]); order = np.argsort(p)
holm = np.maximum.accumulate(np.minimum(1, p[order] * (len(p) - np.arange(len(p)))))
for i, k in enumerate(order): print(f'{best} vs {others[k]}: Holm-adjusted p = {holm[i]:.1e}')
```

Output:

```
function                    rastrigin rosenbrock rotated rastrigin shifted rastrigin   sphere
method                                                                                       
CMA-ES                              4      1e-14                 5                 7  5.9e-15
DE + local search (memetic)      0.99    3.4e-11                 3           3.6e-14  4.4e-14
differential evolution           0.99      0.012               5.4            0.0016  1.3e-15
dual annealing                1.4e-14    2.8e-11               9.9           1.4e-14  2.6e-15
random search                      23    1.7e+02                23                21      1.9

average rank over 75 blocks:
 method
dual annealing                 2.13
DE + local search (memetic)    2.26
CMA-ES                         2.78
differential evolution         2.87
random search                  4.96
Friedman test p = 8.2e-33
dual annealing vs random search: Holm-adjusted p = 4.4e-13
dual annealing vs differential evolution: Holm-adjusted p = 1.6e-02
dual annealing vs CMA-ES: Holm-adjusted p = 1.0e-01
dual annealing vs DE + local search (memetic): Holm-adjusted p = 4.3e-01
```

The key points of the code: the `Budget` class limits every method to the same number of evaluations and records the best value itself. That way no method can exceed the budget and "best value" is measured the same way for every method; the `assert` line checks this. Differential evolution's number of generations is computed from the budget (a starting population of 30 + 99 generations × 30 = 3,000 evaluations). In the results table each method has a function where it is best: dual annealing gets almost to zero on separable and shifted Rastrigin but is second worst on rotated Rastrigin; memetic DE is best on the rotated function. The Friedman test says the methods differ (p ≈ 10⁻³³), but that difference comes mostly from random search lagging far behind. The Holm-corrected Wilcoxon tests can't separate the top three methods.

## Common problems and how to fix them

**Comparing by number of iterations.** A GA generation and an SA step don't cost the same. *Fix:* fix the number of function evaluations; report time separately if needed.

**A single seed, or only the mean.** *Fix:* 15-30 seeds; median, quartiles and worst result; convergence curves with bands.

**Running rival methods with default settings.** *Fix:* the same tuning budget for all methods (irace, Optuna); separate problems for tuning.

**Testing only on functions with the optimum at the centre, or separable ones.** *Fix:* shifted and rotated functions, the COCO/BBOB or CEC suites, and above all instances of your own real problem.

**No correction for multiple comparisons.** Comparing 6 methods pairwise means 15 tests; some will come out significant by chance. *Fix:* the Friedman test, followed by pairwise tests with Holm or Nemenyi correction.

**Forgetting the real problem.** A method that wins on test functions can lose on your problem. *Fix:* do the final comparison on many instances of your own problem (different days, different customers).

**In short:** most comparison mistakes come from unfair choices of budget, seeds, tuning and test problems; the remedy is a pre-planned experiment that is equal for everyone, and the right statistical tests.

## Test yourself

<details><summary>1. Method A ran for 100 generations with a population of 50, method B for 10,000 steps with a single solution. Are their budgets equal?</summary>

No. A made 50 × 100 = 5,000 evaluations (not counting the initial population), B made 10,000. For a fair comparison both must be limited to the same number of function evaluations.
</details>

<details><summary>2. A method gives a mean of 12 and a median of 0.5 over 30 seeds. What does that tell you?</summary>

Most runs are very good (half are below 0.5), but a few runs gave very bad results and pulled the mean up. The method isn't reliable; the worst results and the distribution should be reported, and restarts may need adding.
</details>

<details><summary>3. Why can separable test functions be misleading on their own?</summary>

Methods that improve each variable separately (for example ABC, which takes one-coordinate steps) gain an artificial advantage on these functions. In real problems variables are usually linked; once the function is rotated, this advantage disappears.
</details>

<details><summary>4. You compared 5 methods over 75 blocks and the Friedman test is significant. Does this show the best-ranked method is significantly better than the others?</summary>

No. The Friedman test only says the methods aren't all the same; the difference could come from one very bad method (random search, for example). To show the best method differs from the others you need pairwise tests (Wilcoxon) with a multiple testing correction.
</details>

<details><summary>5. What is a memetic algorithm? What is the difference between its Lamarckian and Baldwinian forms?</summary>

An algorithm combining a population-based search (GA, DE) with local search. In the Lamarckian form the improved solution found by local search is written into the population; in the Baldwinian form only the improved fitness is used, the solution itself doesn't change, and the population's diversity is better preserved.
</details>

<details><summary>6. You have a production planning problem with linear constraints, a linear objective and 2,000 variables. Do you use a genetic algorithm?</summary>

No. This is a linear programming problem, and simplex or interior point methods solve it exactly in seconds. If the variables are integers, integer programming solvers (OR-Tools, HiGHS) are used. Metaheuristics should only be considered when exact methods don't scale.
</details>

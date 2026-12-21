On the [linear programming](#linear-programming) and [dynamic programming](#dynamic-programming) pages we assumed the data were known: demand was 30 units, a job took 4 hours. In reality tomorrow's demand, when the next customer arrives or how many minutes a job takes are not known today. **Stochastic optimization** is the search for the best decision in problems where some parameters are random variables, taking every possible outcome into account. Randomness makes the objective random too, so "best" is no longer a single number but a summary of a distribution: usually the **expected value**, sometimes a risk measure.

This page covers three tools together, because OR uses them side by side when it deals with uncertainty. The **newsvendor model** and **two-stage stochastic programming** decide how much to commit today under uncertainty. **Queueing theory** uses formulas to compute how long systems keep people waiting when jobs arrive at random and take random times, such as a bank branch or a call centre. **Discrete-event simulation** answers the same questions by running the system on a computer thousands of times when there is no formula or its assumptions do not hold.

**In short:** stochastic optimization optimizes the expected outcome under uncertain parameters; the newsvendor and two-stage models settle capacity, queueing theory settles waiting, and simulation covers what the formulas cannot.

## Deciding under uncertainty: why the average is not enough

The first idea is to replace the random parameter by its mean and solve the deterministic problem. This is the **expected value problem** (EV), and it usually gives the wrong decision. The reason is Jensen's inequality: if cost is a nonlinear function of demand, the cost at mean demand is not the expected cost. When running short costs something different from having too much (a lost customer on one side, wasted product on the other), the best decision moves away from the mean in that direction.

Formally, the problem we want to solve is:

$$
\min_{x \in X} \; \mathbb{E}_\xi\big[F(x, \xi)\big]
$$

**Terms:**
- $x$: the decision made today, before the uncertainty resolves (order quantity, capacity).
- $X$: the allowed values of $x$, the feasible set.
- $\xi$: the random parameter (demand, service time); its distribution is assumed known.
- $F(x, \xi)$: the cost that results if the decision is $x$ and $\xi$ occurs.
- $\mathbb{E}_\xi[\cdot]$: the expected value over the distribution of $\xi$.

**In short:** under uncertainty the objective is the expected cost; replacing the parameter by its mean gives the wrong decision when costs are asymmetric.

## The newsvendor model

The **newsvendor model** is a single-period stocking decision: unsold product loses its value at the end of the period, and unmet demand is lost. Newspapers, bagels, fresh flowers, programmes printed for a concert or a budget set aside for a campaign all have this shape. There are two costs: the cost of being one unit short, $c_u$ (underage, lost profit), and the cost of one unit too many, $c_o$ (overage, wasted product). Raising the order $q$ by one unit gains $c_u$ if demand exceeds $q$ and loses $c_o$ if it does not. At the optimum these two expected effects balance:

$$
c_u \, P(D > q^*) = c_o \, P(D \le q^*) \quad\Longrightarrow\quad F(q^*) = \frac{c_u}{c_u + c_o}
$$

**Terms:**
- $D$: random demand; $F$ is its cumulative distribution function (CDF), $F(q) = P(D \le q)$.
- $c_u = p - c$: selling price $p$ minus unit cost $c$; the price of every lost sale.
- $c_o = c - s$: unit cost minus salvage value $s$; the price of every unsold unit.
- $\frac{c_u}{c_u + c_o}$: the **critical ratio**; the best order is this quantile of demand.

If demand is normal, $q^* = \mu + \sigma\, z_{CR}$, where $z_{CR}$ is the critical-ratio quantile of the standard normal. When the critical ratio is above 0.5 the order is above the mean; below 0.5 it is below.

**Worked example: a bagel seller.** A bagel sells for 15 TL and costs 5 TL; bagels left in the evening go for 1 TL as animal feed. Daily demand is normal with mean 200 and standard deviation 40. The steps:

| Step | Calculation | Result |
|---|---|---|
| 1 | $c_u = 15 - 5$ | 10 TL |
| 2 | $c_o = 5 - 1$ | 4 TL |
| 3 | $CR = 10 / (10 + 4)$ | 0.714 |
| 4 | $z_{0.714}$ | 0.566 |
| 5 | $q^* = 200 + 40 \times 0.566$ | 222.6 bagels |

Baking about 23 more than the mean (200) raises expected profit from 1776 to 1810 TL; baking far too many (260) drops it to 1744. Because running short is 2.5 times as costly as having too many, the best decision moves up.

**In short:** in the newsvendor model the best order is the critical-ratio quantile of demand; when running short is expensive, the order goes above the mean.

## Two-stage stochastic programming

The newsvendor is a one-variable example. Its general form is **two-stage stochastic programming**: in the first stage a decision $x$ is made before the uncertainty resolves (here-and-now); then $\xi$ occurs, and in the second stage a **recourse** decision $y$ closes the gaps (wait-and-see).

$$
\min_{x} \; c^\top x + \mathbb{E}_\xi\big[Q(x, \xi)\big], \qquad Q(x, \xi) = \min_{y \ge 0} \{\, q^\top y \;:\; W y = h(\xi) - T x \,\}
$$

**Terms:**
- $c^\top x$: the certain cost of the first-stage decision.
- $Q(x, \xi)$: the **recourse function**; the cheapest recourse given $x$ and the realized $\xi$.
- $y$: the second-stage decision (rush purchase, overtime, scrapping).
- $q$: the unit costs of the recourse decisions.
- $W, T, h(\xi)$: coefficients of the second-stage constraints; $h(\xi)$ is the random right-hand side (demand).

With finitely many scenarios (each $\xi_s$ with probability $\pi_s$), the expectation becomes a sum and the problem becomes a large but ordinary linear program. This is the **extensive form** (deterministic equivalent): each scenario gets its own variable $y_s$, while $x$ is the same in all scenarios.

```mermaid
flowchart LR
  X["Stage 1: order x portions<br/>cost 4·x"] --> S1["demand 60 (prob 0.2)"]
  X --> S2["demand 100 (prob 0.3)"]
  X --> S3["demand 140 (prob 0.5)"]
  S1 --> R1["Stage 2: sell leftovers at 1"]
  S2 --> R2["Stage 2: rush-buy if short (9), sell leftovers (1)"]
  S3 --> R3["Stage 2: rush-buy the shortfall (9)"]
```

**Worked example: a caterer.** The caterer orders portions a day ahead at 4 TL. If it runs short the next day it rush-buys at 9 TL; leftovers go to a charity at 1 TL. Demand is 60, 100 or 140 portions with probabilities 0.2, 0.3 and 0.5. Mean demand is 112. Let us compare two candidates:

| Scenario | Prob. | $x = 112$ (EV decision): stage 2 | cost | $x = 140$: stage 2 | cost |
|---|---|---|---|---|---|
| Demand 60 | 0.2 | 52 left over | $-52$ | 80 left over | $-80$ |
| Demand 100 | 0.3 | 12 left over | $-12$ | 40 left over | $-40$ |
| Demand 140 | 0.5 | 28 rush-bought | $+252$ | 0 | 0 |
| **Expected stage 2** | | | $-10.4 - 3.6 + 126 = 112$ | | $-16 - 12 = -28$ |
| **Total** | | $448 + 112$ | **560** | $560 - 28$ | **532** |

Ordering 140 portions cuts expected cost from 560 to 532. This matches the newsvendor result: $c_u = 9 - 4 = 5$, $c_o = 4 - 1 = 3$, critical ratio $5/8 = 0.625$; the 0.625 quantile of demand is 140.

These two decisions define three measures:

$$
\text{VSS} = \text{EEV} - \text{RP}, \qquad \text{EVPI} = \text{RP} - \text{WS}
$$

**Terms:**
- **RP** (recourse problem): the best expected cost of the stochastic model; here 532.
- **EEV** (expected result of the EV solution): the true expected cost of the decision made for mean demand; here 560.
- **WS** (wait-and-see): the expected cost if we knew each scenario in advance; here $0.2 \cdot 240 + 0.3 \cdot 400 + 0.5 \cdot 560 = 448$.
- **VSS** (value of the stochastic solution): the gain from modelling uncertainty; 28 TL.
- **EVPI** (expected value of perfect information): the most a perfect forecast is worth; 84 TL. Paying more than 84 TL for a demand forecasting project makes no sense.

The order $\text{WS} \le \text{RP} \le \text{EEV}$ always holds (Birge and Louveaux). When there are very many scenarios or the distribution is continuous, **sample average approximation** (SAA) is used: draw $N$ samples, replace the expectation by the sample mean, and solve the resulting scenario problem. As $N$ grows the SAA solution converges to the true one, with an error that shrinks roughly like $1/\sqrt{N}$.

**In short:** in a two-stage model today's decision is made by looking at the recourse cost of every scenario; VSS measures the value of modelling, EVPI the value of perfect information.

## Queueing theory

A **queueing system** consists of arriving customers, one or more **servers** (tellers, call agents, CPUs) and a waiting area. Kendall's notation sums a system up in three letters, $A/S/c$: the distribution of arrivals, the distribution of service times and the number of servers. M (Markovian) means exponential, D a constant time, G a general distribution. If arrivals form a Poisson process, the times between them are exponential; this "memorylessness" is what makes the formulas possible.

**Little's law** is an identity that holds for every stable queue, whatever the distributions:

$$
L = \lambda W
$$

**Terms:**
- $L$: the average number of customers in the system.
- $\lambda$: the average number of arrivals per unit time (arrival rate).
- $W$: the average time a customer spends in the system.

The same identity holds for the queue alone: $L_q = \lambda W_q$. For example, if 30 customers an hour arrive at a branch and on average 8 people are inside, each customer stays $8 / 30$ hours, or 16 minutes.

**M/M/1.** With one server, arrival rate $\lambda$, service rate $\mu$ and **utilization** $\rho = \lambda/\mu < 1$, the balance equations of the birth-death process give $\pi_n = (1-\rho)\rho^n$. From this:

$$
L = \frac{\rho}{1 - \rho}, \qquad W = \frac{1}{\mu - \lambda}, \qquad W_q = \frac{\rho}{\mu - \lambda}
$$

**Terms:**
- $\mu$: the number of jobs a server can finish per unit time.
- $\rho$: the fraction of time the server is busy; above 1 the queue grows without bound.
- $\pi_n$: the probability of exactly $n$ customers in the system.
- $W_q$: the waiting time in the queue (excluding service).

For $\lambda = 8$, $\mu = 10$ customers per hour, $\rho = 0.8$, $L = 4$, $W = 30$ minutes and $W_q = 24$ minutes. When $\rho$ rises from 0.8 to 0.9, $W_q$ jumps from 24 to 54 minutes: since waiting grows like $1/(1-\rho)$, a small rise in demand at high utilization multiplies the wait.

**M/M/c and Erlang C.** With $c$ servers and $a = \lambda/\mu$ (offered load), the probability that a customer has to wait is given by the Erlang C formula:

$$
P(\text{wait}) = \frac{\dfrac{a^c}{c!}\dfrac{1}{1-\rho}}{\displaystyle\sum_{k=0}^{c-1}\frac{a^k}{k!} + \frac{a^c}{c!}\frac{1}{1-\rho}}, \qquad W_q = \frac{P(\text{wait})}{c\mu - \lambda}
$$

**Terms:**
- $a = \lambda/\mu$: how many servers are busy on average (load in Erlangs).
- $\rho = a/c$: utilization per server.
- $c\mu - \lambda$: the spare capacity of the system; the smaller it is, the longer the wait.

**Worked example: a bank branch.** 50 customers an hour arrive and a teller serves 20 an hour, so $a = 2.5$. How many tellers should be open?

| Tellers $c$ | $\rho = 2.5/c$ | $P(\text{wait})$ | $W_q$ (min) |
|---|---|---|---|
| 2 | 1.25 | 1 | infinite (unstable) |
| 3 | 0.833 | 0.702 | 4.21 |
| 4 | 0.625 | 0.320 | 0.64 |
| 5 | 0.500 | 0.130 | 0.16 |

Going from three tellers to four cuts the wait from 4.21 to 0.64 minutes, to a sixth; the fifth teller adds only half a minute. These diminishing returns are typical of capacity decisions.

**The price of variability.** When service times are not exponential, the **Kingman** (and Allen-Cuneen) approximation is used for G/G/c:

$$
W_q^{G/G/c} \approx W_q^{M/M/c} \cdot \frac{c_a^2 + c_s^2}{2}
$$

**Terms:**
- $c_a$: the coefficient of variation of interarrival times (standard deviation / mean); 1 for Poisson arrivals.
- $c_s$: the coefficient of variation of service times; 1 for exponential service, 0 for constant service.

Making service time constant ($c_s = 0$) halves the wait. There are two ways to shorten a queue: add capacity (lower $\rho$) or reduce variability (standardize the work). Kingman's formula shows their effects as a product.

**In short:** Little's law holds in every queue; waiting explodes like $1/(1-\rho)$, Erlang C sets the number of servers, and Kingman's formula prices variability.

<!-- sim -->

**How to read the chart:** the top chart shows the number of people waiting in the queue over a simulated 8-hour day. The bottom curve plots the formula's waiting time against utilization $\rho$; the orange dot is the current setting. A single simulated day can differ from the formula, because the day starts with an empty branch and one day does not capture all the randomness; the long simulation in the Python section agrees with the formula. Dropping from 3 tellers to 2 pushes $\rho$ above 1 and the queue grows all day.

## Discrete-event simulation

Formulas need assumptions: Poisson arrivals, constant rates, unlimited waiting room, a steady state. In a real branch the lunch hour is busier, customers give up when they see a long queue, and some transactions need two tellers. For such systems we use **discrete-event simulation** (DES): the system changes only at the moments when events happen (an arrival, a service start, a service end), so the clock jumps from one event to the next.

```mermaid
flowchart LR
  A["Take the earliest event from the event list"] --> B{"Event type?"}
  B -->|arrival| C["Start service if a server is free, otherwise join the queue; schedule the next arrival"]
  B -->|service end| D["Serve the next in queue if any, otherwise the server becomes free"]
  C --> E["Update statistics"]
  D --> E
  E --> A
```

A simulation is a measurement experiment, so it needs statistical care. The first customers meet an empty system and wait less than usual; this **warm-up** period is discarded. Consecutive customers' waits are dependent, so a naive confidence interval misleads; with **batch means** the observations are split into large batches whose means are treated as roughly independent when building the interval. When comparing two designs, using the same random numbers (**common random numbers**) reduces the variance of the difference.

When simulation is combined with optimization it is called **simulation optimization**: the objective can only be measured by simulating. Each evaluation is expensive and noisy, so [Bayesian optimization](#bayesian-opt) or [metaheuristic](#heuristik-temel) methods are used here.

**In short:** DES moves the system from event to event; discarding the warm-up, building intervals with batch means and using common random numbers make the results trustworthy.

## Where do sources differ?

| Topic | One view | Another view |
|---|---|---|
| Objective: expectation or risk? | Birge and Louveaux take expected cost as the standard objective. | Shapiro, Dentcheva and Ruszczyński propose risk measures such as CVaR for risk-averse decisions; the expectation can hide bad scenarios. |
| Modelling uncertainty | Stochastic programming assumes the distribution is known. | Robust optimization (Ben-Tal and Nemirovski) uses an uncertainty set instead of a distribution and optimizes the worst case. |
| Formula or simulation? | Hillier and Lieberman present closed-form formulas (Erlang C) as the first tool for capacity planning. | Law and Kelton argue that real systems rarely meet the assumptions, so simulation is the main tool. |
| The Kingman approximation | Hopp and Spearman (Factory Physics) use it as a practical rule for production lines. | Queueing theory texts stress that it is accurate only at high utilization and can be off at low $\rho$. |

## In Python

The code has five steps. The first computes the bagel seller's newsvendor decision and compares the expected profit of three order sizes by Monte Carlo. The second solves the caterer's two-stage problem as an extensive form with OR-Tools GLOP and computes RP, EEV, WS, VSS and EVPI. The third shows how the SAA solution converges with sample size. The fourth builds the Erlang C table for the bank branch. The fifth runs the same branch as a discrete-event simulation written with heapq and compares it with the formula.

```python
import heapq, math
import numpy as np, pandas as pd
from scipy.stats import norm
from ortools.linear_solver import pywraplp

# 1) Newsvendor: bagel seller (price 15, cost 5, leftover bagel in the evening 1)
p, c, s = 15, 5, 1
cu, co = p - c, c - s                       # underage and overage costs
cr = cu / (cu + co)
mu, sd = 200, 40
q_opt = mu + sd * norm.ppf(cr)
def expected_profit(q, n=400_000, seed=0):
    D = np.random.default_rng(seed).normal(mu, sd, n).clip(min=0)
    return (p * np.minimum(q, D) + s * np.maximum(q - D, 0) - c * q).mean()
print("critical ratio:", round(cr, 3), "| q* =", round(q_opt, 1))
print(pd.DataFrame({"q": [200, round(q_opt, 1), 260],
                    "expected profit": [round(expected_profit(q), 2) for q in [200, q_opt, 260]]}))

# 2) Two-stage stochastic program: a caterer orders portions in advance
scenario = pd.DataFrame({"demand": [60, 100, 140], "prob": [0.2, 0.3, 0.5]})
advance_cost, rush_cost, salvage = 4, 9, 1
def solve(scenarios, x_fixed=None):
    m = pywraplp.Solver.CreateSolver("GLOP")
    x = m.NumVar(0, 1e4, "x") if x_fixed is None else None
    total = advance_cost * (x if x is not None else x_fixed)
    for i, (d, pr) in enumerate(scenarios):
        y = m.NumVar(0, 1e4, f"rush{i}"); z = m.NumVar(0, 1e4, f"left{i}")
        m.Add((x if x is not None else x_fixed) + y - z == d)   # demand is met
        total += pr * (rush_cost * y - salvage * z)
    m.Minimize(total); m.Solve()
    return (x.solution_value() if x is not None else x_fixed), m.Objective().Value()
S = list(zip(scenario.demand, scenario.prob))
x_rp, RP = solve(S)                                        # recourse problem
x_ev, _ = solve([(float((scenario.demand * scenario.prob).sum()), 1.0)])  # mean demand
_, EEV = solve(S, x_ev)                                    # true expected cost of the EV decision
WS = sum(pr * solve([(d, 1.0)])[1] for d, pr in S)        # if we knew each scenario in advance
print(pd.DataFrame({"measure": ["x (RP)", "x (EV)", "RP", "EEV", "WS", "VSS = EEV - RP", "EVPI = RP - WS"],
                    "value": [x_rp, x_ev, RP, EEV, WS, EEV - RP, RP - WS]}).round(2))

# 3) SAA: as the sample grows the newsvendor decision approaches q*
rng = np.random.default_rng(1)
rows = []
for N in [10, 100, 1000, 10000]:
    qs = [np.quantile(rng.normal(mu, sd, N), cr) for _ in range(200)]   # SAA solution = sample quantile
    rows.append({"N": N, "mean q": round(np.mean(qs), 1), "q std": round(np.std(qs), 2)})
print(pd.DataFrame(rows))

# 4) M/M/c: the Erlang C formula (λ = 50 customers/hour, μ = 20 customers/hour)
def erlang_c(lam, mu_, c_):
    a = lam / mu_; rho = a / c_
    total = sum(a ** k / math.factorial(k) for k in range(c_))
    last = a ** c_ / math.factorial(c_) / (1 - rho)
    pw = last / (total + last)
    return pw, pw / (c_ * mu_ - lam)                       # probability of waiting, Wq (hours)
print(pd.DataFrame([{"servers": k, "ρ": round(50 / (20 * k), 3),
                     "P(wait)": round(erlang_c(50, 20, k)[0], 3),
                     "Wq (min)": round(erlang_c(50, 20, k)[1] * 60, 2)} for k in [3, 4, 5]]))

# 5) Discrete-event simulation: the same system, with an event list (heapq)
def simulate(lam, mu_, c_, n_customers=200_000, warmup=10_000, seed=0):
    r = np.random.default_rng(seed)
    arrive = np.cumsum(r.exponential(1 / lam, n_customers))
    service = r.exponential(1 / mu_, n_customers)
    free = [0.0] * c_                                       # when each server becomes free
    heapq.heapify(free); waits = []
    for t, sv in zip(arrive, service):
        first = heapq.heappop(free)
        start = max(t, first); waits.append(start - t)
        heapq.heappush(free, start + sv)
    w = np.array(waits[warmup:]) * 60
    batch = w[: len(w) // 20 * 20].reshape(20, -1).mean(axis=1)      # confidence interval from 20 batches
    return w.mean(), 1.96 * batch.std(ddof=1) / math.sqrt(20)
for k in [3, 4]:
    m_, h = simulate(50, 20, k)
    print(f"{k} servers: simulated Wq = {m_:.2f} ± {h:.2f} min | Erlang C = {erlang_c(50, 20, k)[1] * 60:.2f} min")
```

Output:

```
critical ratio: 0.714 | q* = 222.6
       q  expected profit
0  200.0          1776.22
1  222.6          1809.57
2  260.0          1743.67
          measure  value
0          x (RP)  140.0
1          x (EV)  112.0
2              RP  532.0
3             EEV  560.0
4              WS  448.0
5  VSS = EEV - RP   28.0
6  EVPI = RP - WS   84.0
       N  mean q  q std
0     10   219.4  15.63
1    100   221.8   5.16
2   1000   222.4   1.76
3  10000   222.6   0.52
   servers      ρ  P(wait)  Wq (min)
0        3  0.833    0.702      4.21
1        4  0.625    0.320      0.64
2        5  0.500    0.130      0.16
3 servers: simulated Wq = 4.26 ± 0.29 min | Erlang C = 4.21 min
4 servers: simulated Wq = 0.64 ± 0.04 min | Erlang C = 0.64 min
```

The newsvendor decision is the 222.6 bagels found by hand. GLOP picks 140 portions in the two-stage problem; VSS is 28 and EVPI 84 TL, the same as the hand table. In SAA, as the sample grows from 10 to 10,000, the standard deviation of the decision falls from 15.6 to 0.5; a 100 times larger sample cuts the spread to about a tenth, the $1/\sqrt{N}$ rule. The 200,000-customer simulation gives 4.26 ± 0.29 minutes for three tellers; Erlang C's 4.21 minutes is inside the confidence interval.

## Common problems and how to fix them

| Problem | Symptom | How to fix it |
|---|---|---|
| Planning with the average | Actual cost is always above plan | Build a scenario model; compute VSS to show how big the gap is. |
| Wrong demand distribution | The model often leaves too little or too much stock | Fit a distribution to past data and account for lost sales (censored demand); if the distribution is uncertain, try robust optimization. |
| Too many scenarios | The extensive form is too big to solve | Sample with SAA, apply scenario reduction, or use Benders decomposition (the L-shaped method). |
| Looking at the average wait | The average looks fine but customers complain | Look at percentiles of waiting time (say the 90th) and at $P(\text{wait})$; set a service-level target. |
| Planning $\rho$ too close to 1 | The queue explodes with a small rise in demand | Keep capacity around $\rho \approx 0.8$ or reduce variability. |
| Warm-up and dependence in simulation | Results vary a lot between runs; the interval is narrow but wrong | Discard the warm-up, use batch means or independent replications, compare with common random numbers. |

## Test yourself

1. If the bagel seller's salvage value were 4 TL instead of 1 TL, how would the critical ratio and the order change?
2. Why does $\text{WS} \le \text{RP} \le \text{EEV}$ always hold? Explain each inequality in one sentence.
3. If the caterer's rush price were 5 TL instead of 9 TL, what would the best order be? (Hint: recompute the critical ratio.)
4. A call centre receives 120 calls an hour and an average call lasts 4 minutes. How many agents are needed at least for stability?
5. Why is Little's law independent of the service-time distribution?
6. By how much does halving service-time variability ($c_s$ from 1 to 0.5) reduce waiting, according to Kingman?
7. Why should the waits of the first customers be discarded in a simulation?

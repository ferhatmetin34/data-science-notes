## Why does this topic exist?

Many decisions are not made once; they are made in sequence, and today's decision changes the situation we face tomorrow. However much stock a pharmacy orders today, it starts tomorrow with that stock; wherever a traveller stays tonight, they set off from there tomorrow. **Dynamic programming (DP)** solves such a problem by breaking it into nested smaller subproblems, solving each subproblem once and storing its result. Richard Bellman introduced the method under this name in the 1950s at the RAND Corporation while studying multistage decision processes; here too "programming" means planning, not writing computer programs.

Dynamic programming appears in many corners of operations research and machine learning: inventory and production planning, resource allocation, shortest-path algorithms ([Bellman-Ford](#shortest-path)), the Held-Karp algorithm for the traveling salesman problem ([network optimization](#network-opt)), the Viterbi and forward-backward algorithms in [hidden Markov models](#hmm), sequence alignment and text similarity (edit distance), dynamic time warping (DTW) for time series, and the Bellman equation at the heart of [reinforcement learning](#rl). This page sets out the two conditions of the method and the Bellman equation, solves deterministic and stochastic examples by hand, shows why value and policy iteration converge in infinite-horizon problems, and discusses the limit of the method, the **curse of dimensionality**.

**In short:** dynamic programming solves a problem made of sequential decisions by breaking it into subproblems and solving and storing each one once; it is the common skeleton of a wide area from shortest paths and inventory control to Viterbi and reinforcement learning.

## Two conditions: optimal substructure and overlapping subproblems

For dynamic programming to work, a problem must have two properties.

**Optimal substructure** means that an optimal solution of a problem can be built from optimal solutions of its subproblems. Bellman stated it as the **principle of optimality**: an optimal policy has the property that, whatever the first decision, the remaining decisions form an optimal policy from the state that decision leads to. If the shortest route from Istanbul to Antalya passes through Afyon, the part of it from Afyon to Antalya must also be the shortest route from Afyon to Antalya; otherwise we could replace that part with a shorter one and shorten the whole route. Not every problem has this property: in the longest simple path problem (the longest path that never visits a node twice), the best version of a sub-path can collide with other parts of the whole path, and the principle breaks.

**Overlapping subproblems** means that a recursive solution meets the same subproblems again and again. The simplest example is the Fibonacci numbers: computing $F(n) = F(n-1) + F(n-2)$ by direct recursion calls the function 2,692,537 times for $F(30)$, because $F(28)$ is computed twice, $F(27)$ three times, $F(26)$ five times, and the number of calls grows exponentially. If each result is stored the first time it is computed, there are only 31 distinct subproblems and 31 calls suffice. If subproblems do not overlap (each appears once, as in merge sort), storing brings nothing; then the method is called "divide and conquer".

Storing comes in two styles. In the **top-down (memoization)** style the recursive definition is written as is and every result is stored in a table (`functools.lru_cache` in Python); only the subproblems that are really needed are solved. In the **bottom-up (tabulation)** style the subproblems are filled into a table in order, starting from the smallest; there is no recursion-depth problem and memory use is usually easier to reduce.

**In short:** dynamic programming needs the optimal solution to be built from optimal solutions of subproblems and the subproblems to recur; results are either stored during recursion or the table is filled from small to large.

## The Bellman equation

The mathematical heart of dynamic programming is the **Bellman equation**. We split the problem into stages ($t = 1, \dots, T$), the **state** at each stage ($s$) and the **decisions** that can be taken in that state ($a$). Let a decision have immediate cost $c_t(s, a)$ and lead to the next state $s' = f_t(s, a)$. The **value function** $V_t(s)$ is the total cost paid from state $s$ at stage $t$ to the end if optimal decisions are taken:

$$V_t(s) = \min_{a}\Big[\, c_t(s, a) + V_{t+1}\big(f_t(s, a)\big) \Big], \qquad V_{T+1}(s) = 0$$

**Terms:**
- $s$: the state; a summary of everything we need to know about the past to decide about the future (stock level, the city we are in, remaining capacity).
- $a$: a decision available in that state.
- $c_t(s, a)$: today's cost of this decision.
- $f_t(s, a)$: the new state the decision leads to.
- $V_{t+1}$: the value function of the next stage; it summarizes the effect of today's decision on the future.

The equation says: today's best decision minimizes the sum of today's cost and the cost paid from tomorrow on if we behave optimally. Value functions are computed backwards from the last stage (**backward recursion**); the best decision in each state is recorded as well, and the collection of these records is called a **policy**. The requirement that the state summarize "everything we need to know about the future" is the **Markov property**: the rest of the past is irrelevant to the decision. Defining the state correctly is the most creative step in dynamic programming.

If the next state is random (tomorrow's demand is unknown), the equation contains an expectation:

$$V_t(s) = \min_{a}\Big[\, c_t(s, a) + \mathbb{E}\big[V_{t+1}(S')\,\big|\, s, a\big] \Big]$$

- $S'$: the next state after the decision, not yet known (e.g. tomorrow's stock); $\mathbb{E}[\cdot \mid s, a]$: the average over all possible tomorrows, given today's state $s$ and decision $a$.

This is **stochastic dynamic programming**, and the problem is a **Markov decision process (MDP)**. There is an important difference: in a deterministic problem finding a sequence of decisions (a route) is enough; in a stochastic problem we need a policy that says what to do in every possible state, because we do not know in advance which state we will land in.

**In short:** the Bellman equation defines today's best decision by minimizing today's cost plus tomorrow's value function; values are computed from the end backwards, the stochastic version takes the expectation of tomorrow's value, and the result is a state-to-decision policy.

## Worked example: a staged journey

A traveller goes from city A to city J in four days, staying overnight in a city each night. The cities reachable each day and the cost of each leg (fuel and tolls, hundred TL) are:

| Day | Legs and costs |
|---|---|
| 1 | A→B 3, A→C 4, A→D 6 |
| 2 | B→E 8, B→F 6, B→G 8; C→E 7, C→F 4, C→G 8; D→E 2, D→F 8, D→G 2 |
| 3 | E→H 6, E→I 2; F→H 6, F→I 4; G→H 3, G→I 5 |
| 4 | H→J 3, I→J 2 |

A greedy traveller who picks the cheapest leg each day goes A→B (3), B→F (6), F→I (4), I→J (2) and pays 15. Dynamic programming starts at the end. Let $f(n)$ be the lowest cost from city $n$ to J; $f(J) = 0$.

- Day 4: $f(H) = 3$, $f(I) = 2$.
- Day 3: $f(E) = \min(6 + 3,\; 2 + 2) = 4$ (via I); $f(F) = \min(6 + 3,\; 4 + 2) = 6$ (I); $f(G) = \min(3 + 3,\; 5 + 2) = 6$ (H).
- Day 2: $f(B) = \min(8 + 4,\; 6 + 6,\; 8 + 6) = 12$ (E); $f(C) = \min(7 + 4,\; 4 + 6,\; 8 + 6) = 10$ (F); $f(D) = \min(2 + 4,\; 8 + 6,\; 2 + 6) = 6$ (E).
- Day 1: $f(A) = \min(3 + 12,\; 4 + 10,\; 6 + 6) = 12$ (D).

The best journey is A→D→E→I→J at a cost of 12. Going to D, the most expensive option on day 1, opens the door to cheap legs later; the greedy traveller cannot see this. The computation is efficient too: instead of adding up all 18 possible routes, we took one small minimum per city. In a network with $N$ stages and $k$ cities per stage there are $k^{N}$ routes, while dynamic programming does about $N k^2$ operations.

**In short:** backward recursion computes each city's lowest cost to the destination once; here the greedy journey costs 15 and dynamic programming 12, because the expensive first-day decision makes the following days cheap.

## Knapsack and pseudo-polynomial time

Recall the drone example from the [integer programming page](#integer-programming): from 8 parcels, choose those with the largest total value without exceeding 50 units of weight. With the state defined as "the first $i$ parcels and remaining capacity $w$", the Bellman equation is:

$$T(i, w) = \max\Big\{\, T(i-1, w),\;\; T(i-1, w - a_i) + d_i \Big\} \quad (\text{if } a_i \le w)$$

**Terms:**
- $T(i, w)$: the largest value obtainable with the first $i$ parcels and capacity $w$.
- $a_i, d_i$: the weight and value of parcel $i$.
- The first option skips parcel $i$, the second takes it; taking it uses $a_i$ of capacity and adds $d_i$ of value.

The table is $9 \times 51$ and its bottom-right corner gives 95; the code finds this value and the parcels chosen. The set CP-SAT found there was different (0, 2, 3, 4 and 7) but had the same value: the problem has more than one optimal solution.

The running time of this algorithm is $O(nW)$. Why is this not a contradiction, given that knapsack is NP-hard? Because $W$ is not the **size** of the input but its **value**: writing $W$ takes only $\log_2 W$ bits, and $O(nW)$ is exponential in the number of bits. Such algorithms are called **pseudo-polynomial**. With a capacity of 50 billion instead of 50 the table would be unusable; [branch and bound](#integer-programming) would then be more suitable.

**In short:** knapsack is solved in $O(nW)$ time with a table whose state is the remaining capacity; this time depends on the magnitude of the capacity, so it is pseudo-polynomial and does not contradict NP-hardness.

## Edit distance: dynamic programming on sequences

The **edit distance (Levenshtein distance)** is the smallest number of letter insertions, deletions and substitutions needed to turn one text into another. Spelling correction, record linkage (merging different spellings of customer names) and sequence alignment in biology rely on it. Let $D(i, j)$ be the lowest cost of turning the first $i$ letters of text $a$ into the first $j$ letters of text $b$:

$$D(i, j) = \min\Big\{ D(i-1, j) + 1,\;\; D(i, j-1) + 1,\;\; D(i-1, j-1) + [a_i \ne b_j] \Big\}$$

**Terms:**
- $D(i-1, j) + 1$: delete the $i$-th letter of $a$.
- $D(i, j-1) + 1$: insert the $j$-th letter of $b$.
- $D(i-1, j-1) + [a_i \ne b_j]$: pass for free if the letters match, otherwise substitute one for the other ($[\cdot]$ is 1 if the condition holds, 0 otherwise).
- Start: $D(i, 0) = i$, $D(0, j) = j$ (turning into the empty text, or building from it).

The table for "kitap" (Turkish for book) and "katip" (clerk) appears in the code output, and its bottom-right corner is 2: the second letter changes i→a and the fourth a→i. The same logic underlies **dynamic time warping (DTW)**, which compares two [time series](#ts-ml) by stretching them along the time axis, and the **Viterbi algorithm** in [hidden Markov models](#hmm), which finds the most likely sequence of hidden states; Viterbi takes "highest log probability" instead of "lowest cost".

**In short:** the edit distance between two sequences is found with a table of distances between prefixes; DTW and Viterbi use the same table logic with different costs.

## Stochastic dynamic programming: inventory control

Every morning a pharmacy checks the stock of a drug and places an order, which arrives at once. Daily demand is random: 0, 1 or 2 boxes with probabilities 0.3, 0.4 and 0.3. An order has a fixed cost of 3 and costs 2 per box. Every box left in the evening costs 1 (holding) and every unmet demand costs 6 (lost sale). The store holds at most 2 boxes. We want a two-day plan.

First compute, for the stock level $y$ after ordering, the expected holding and shortage cost of one day: $L(y) = \mathbb{E}[\,1 \cdot (y - D)^+ + 6 \cdot (D - y)^+\,]$. $L(0) = 6(0.4 \cdot 1 + 0.3 \cdot 2) = 6.0$; $L(1) = 1 \cdot 0.3 + 6 \cdot 0.3 = 2.1$; $L(2) = 1 \cdot (0.3 \cdot 2 + 0.4 \cdot 1) = 1.0$.

**Last day (day 2).** There is no tomorrow to think about. With stock 0 there are three options: no order, $L(0) = 6.0$; top up to 1, $3 + 2 + 2.1 = 7.1$; top up to 2, $3 + 4 + 1.0 = 8.0$. The best is not to order: $V_2(0) = 6.0$. The same calculation gives $V_2(1) = 2.1$ (no order) and $V_2(2) = 1.0$. On the last day the fixed cost is more expensive than the expected loss of a box.

**Day 1.** Now the effect of today's decision on tomorrow also counts. If we top up to 2, today's cost is $3 + 4 + 1.0 = 8$ and tomorrow's stock is 2, 1 or 0 depending on demand; the expected cost of tomorrow is $0.3 \cdot V_2(2) + 0.4 \cdot V_2(1) + 0.3 \cdot V_2(0) = 0.3 + 0.84 + 1.8 = 2.94$. The total is 10.94. If we do not order we pay 6 today and certainly start tomorrow with 0: $6 + 6 = 12$. Topping up to 1 costs 11.93. The best is to top up to 2: $V_1(0) = 10.94$. On the last day not ordering at zero stock was best; over a two-day horizon ordering is best, because the fixed cost is spread over two days. Taking the future into account changes the decision.

When the horizon is long and costs are discounted, this structure leads to a famous theorem: in inventory problems with a fixed ordering cost and costs satisfying certain convexity conditions, the optimal policy is an **(s, S) policy** (Scarf, 1960). When stock falls to $s$ or below, order up to $S$; otherwise do not order. The simulation and code below find this structure as $(s, S) = (3, 15)$ in an example with mean demand 5.

**In short:** in stochastic dynamic programming the expectation of tomorrow's value is added to today's decision; in the two-day example not ordering is best on the last day and topping up to 2 is best on the first, and over a long horizon the optimal policy takes the (s, S) form.

## Infinite horizon: value iteration and policy iteration

If the horizon is infinite (the pharmacy is open every day), future costs are weighted with a **discount factor** $\gamma \in (0, 1)$, and the value function no longer depends on the stage:

$$V(s) = \min_{a}\Big[\, c(s, a) + \gamma \sum_{s'} P(s' \mid s, a)\, V(s') \Big]$$

**Terms:**
- $\gamma$: today's value of one lira tomorrow; $1/(1-\gamma)$ is read as the "effective horizon" ($\gamma = 0.9$ means about 10 days).
- $P(s' \mid s, a)$: the probability of moving to state $s'$ tomorrow when decision $a$ is taken in state $s$.
- The equation is now a fixed-point equation for $V$: writing the operation on the right as $\mathcal{T}$, $V = \mathcal{T}V$.

**Value iteration** starts from any $V_0$ and repeats $V_{k+1} = \mathcal{T} V_k$. One line shows why it converges. For two value functions $V$ and $W$, in every state

$$\big|(\mathcal{T}V)(s) - (\mathcal{T}W)(s)\big| \le \gamma \max_{a} \sum_{s'} P(s' \mid s, a)\, \big|V(s') - W(s')\big| \le \gamma\, \lVert V - W \rVert_\infty$$

because the difference between the minima of two functions cannot exceed the largest difference between their values for the same decision, and probabilities sum to 1. So $\mathcal{T}$ is a **contraction** with rate $\gamma$ in the maximum norm. By the Banach fixed-point theorem it has a unique fixed point, and the iteration approaches it by at least a factor $\gamma$ at every step: $\lVert V_k - V^* \rVert_\infty \le \gamma^k \lVert V_0 - V^* \rVert_\infty$. With $\gamma = 0.9$, cutting the error to one millionth takes about 130 steps; with $\gamma = 0.99$ the number rises to about 1400.

**Policy iteration** works differently: it starts with a policy, computes that policy's value exactly from a linear system (**policy evaluation**: $V^\pi = c^\pi + \gamma P^\pi V^\pi$, that is $V^\pi = (I - \gamma P^\pi)^{-1} c^\pi$), and then picks the best decision in every state against this value (**policy improvement**). At each step the policy improves or stays the same; since there are finitely many policies, it ends in finitely many steps. In practice it converges in very few steps (5 in the inventory example), but each step solves a linear system. Value iteration is cheap but takes many steps; policy iteration is expensive but takes few.

These two algorithms are the ancestors of [reinforcement learning](#rl). In reinforcement learning $P$ and $c$ are unknown; the agent learns them from experience through samples (Q-learning is a sampled version of value iteration). Dynamic programming also has a linear programming form: $V$ is found by maximizing $\sum_s V(s)$ subject to $V(s) \le c(s, a) + \gamma \sum_{s'} P(s' \mid s, a) V(s')$ for every state-decision pair; this is the bridge between [linear programming](#linear-programming) and MDPs.

**In short:** the infinite-horizon Bellman operator is a contraction with rate γ, so value iteration converges to a unique fixed point at speed γᵏ, while policy iteration evaluates and improves the policy and ends in very few steps; both are the foundation of reinforcement learning.

## The curse of dimensionality and approximate dynamic programming

Bellman also named the limit of the method himself: the **curse of dimensionality**. If the state consists of several variables, the number of states grows multiplicatively. In a pharmacy holding 0 to 20 boxes of each of 10 drugs, there are $21^{10} \approx 1.7 \times 10^{13}$ states; even storing this table is impossible. If the decisions and the randomness are multidimensional too, the minimization and the expectation at every step also grow exponentially.

In that case **approximate dynamic programming** is used: the value function is represented by a function with a few parameters (linear basis functions, decision trees or neural networks) instead of a table, expectations are estimated by sampling, and decisions are improved only in the states actually visited. Deep reinforcement learning is the best-known example of this approach. Another route is to exploit structure: knowing the (s, S) structure in the inventory problem reduces the search to two parameters.

**In short:** when the state consists of several variables the number of states grows exponentially; this curse of dimensionality is escaped with approximate value functions, sampling and the structure of the problem.

## Where do sources disagree?

| Topic | Difference | What to do |
|---|---|---|
| Cost or reward? | Operations research books mostly minimize cost and write $\min$; reinforcement learning books maximize reward and write $\max$ | It is the same theory; flip the signs to go from one to the other, and check which is used before mixing formulas |
| Numbering stages | Some sources number backwards by "stages to go" ($V_n$, $n$ days left), others forwards by calendar ($V_t$) | Read correctly by checking at which end the boundary condition ($V = 0$) sits |
| Memoization vs tabulation | Algorithms books (Cormen and colleagues) present both as equivalent forms of DP; some sources count only the table as "real" DP | Both store the same subproblems; choose by recursion depth and unnecessary subproblems |
| Number of policy iteration steps | Introductory sources say policy iteration finishes "in a few steps"; theoretical work shows the worst case can be large (though strongly polynomial for fixed γ) | Expect few steps in practice; on large state spaces also count the cost of the linear system at each step |
| Assumptions of the (s, S) policy | Practitioner books present (s, S) as a general rule; Scarf's theorem needs conditions such as linear ordering cost, a fixed cost and K-convex expected cost | Remember that capacity limits, lost sales or lead times may break the structure; verify the policy with DP |

**In short:** sources use different language for cost and reward, stage numbering, memoization versus tables, the speed of policy iteration and the assumptions of the (s, S) policy; know that these are different notations for the same theory and check the assumptions.

## Simulation: value iteration for inventory control

The simulation solves the pharmacy's infinite-horizon inventory problem by value iteration. You can change the mean demand, the fixed ordering cost, the holding and lost-sale costs, the discount factor and the number of iterations. The upper chart shows the best decision at each morning stock level, the lower chart the convergence.

<!-- sim -->

Things worth trying:

- **Default setting (mean demand 5, K = 20, h = 1, p = 12, γ = 0.9):** the policy is (s, S) = (3, 15): if stock is 3 or below, order up to 15; otherwise do not order. The expected total cost starting from stock 0 is about 270. The Python code gives the same result.
- **Set K to 0:** the policy becomes (7, 8); with no fixed cost it is best to top up to 8 with small orders every day. **Set K to 60:** the policy becomes (2, 20); orders are rare but large.
- **Raise the lost-sale cost to 30 (K = 20):** the policy becomes (5, 16); as unmet demand gets more expensive, both the reorder point and the target stock rise.
- **Lower the discount factor to 0.5:** the policy becomes (2, 9); the effective horizon falls to 2 days, and since future losses matter less, less stock is held. Convergence takes a few steps.
- **Raise the discount factor to 0.99 and stop at 80 steps:** the change in the last step is still about 11; the value function has not settled. With an effective horizon of 100 days value iteration becomes very slow; here policy iteration finishes in far fewer steps.
- **With γ = 0.9, lower the number of steps to 3 and then 10:** at 3 steps the target stock is 14, at 10 steps it is 15, and the value function is still changing; the policy can settle before the value function does.

**In short:** a fixed ordering cost gives the policy a two-threshold (s, S) structure, the lost-sale cost and discount factor raise the thresholds; value iteration converges at speed γᵏ and slows down as γ approaches 1.

## In Python

The code has five steps. The first compares the number of calls in naive and memoized Fibonacci recursion. The second solves the staged journey by backward recursion and compares it with the greedy route. The third selects the drone parcels with the knapsack table, and the fourth builds the edit distance table between "kitap" and "katip". The fifth solves the pharmacy's infinite-horizon inventory problem with both value iteration and policy iteration and compares their step counts.

```python
import numpy as np, pandas as pd
from functools import lru_cache
from scipy.stats import poisson

# 1) Overlapping subproblems: number of calls in Fibonacci
calls = {"naive": 0, "memoized": 0}
def fib_naive(n):
    calls["naive"] += 1
    return n if n < 2 else fib_naive(n - 1) + fib_naive(n - 2)
@lru_cache(None)
def fib_memo(n):
    calls["memoized"] += 1
    return n if n < 2 else fib_memo(n - 1) + fib_memo(n - 2)
print("fib(30) =", fib_naive(30), fib_memo(30), "| number of calls:", calls)

# 2) Staged route: backward recursion f(n) = min_m [c(n, m) + f(m)]
E = {"A": {"B": 3, "C": 4, "D": 6}, "B": {"E": 8, "F": 6, "G": 8}, "C": {"E": 7, "F": 4, "G": 8},
     "D": {"E": 2, "F": 8, "G": 2}, "E": {"H": 6, "I": 2}, "F": {"H": 6, "I": 4}, "G": {"H": 3, "I": 5},
     "H": {"J": 3}, "I": {"J": 2}}
f, nxt = {"J": 0}, {}
for n in ["H", "I", "E", "F", "G", "B", "C", "D", "A"]:
    m = min(E[n], key=lambda k: E[n][k] + f[k]); f[n], nxt[n] = E[n][m] + f[m], m
path = ["A"]
while path[-1] != "J": path.append(nxt[path[-1]])
greedy = ["A"]
while greedy[-1] != "J": greedy.append(min(E[greedy[-1]], key=E[greedy[-1]].get))
print("f values:", f, "| best path:", "".join(path), f["A"],
      "| greedy path:", "".join(greedy), sum(E[a][b] for a, b in zip(greedy, greedy[1:])))

# 3) 0/1 knapsack: table T[i][w] = best value with the first i parcels and capacity w
weight = [12, 7, 11, 8, 9, 15, 6, 10]; value = [24, 13, 23, 15, 16, 28, 9, 17]; W = 50
T = np.zeros((len(weight) + 1, W + 1), int)
for i in range(1, len(weight) + 1):
    for w in range(W + 1):
        T[i, w] = T[i - 1, w]
        if weight[i - 1] <= w: T[i, w] = max(T[i, w], T[i - 1, w - weight[i - 1]] + value[i - 1])
chosen, w = [], W
for i in range(len(weight), 0, -1):
    if T[i, w] != T[i - 1, w]: chosen.append(i - 1); w -= weight[i - 1]
print("knapsack value:", T[-1, W], "| parcels chosen:", sorted(chosen), "| table size:", T.shape)

# 4) Edit (Levenshtein) distance
def edit(a, b):
    D = np.zeros((len(a) + 1, len(b) + 1), int); D[:, 0] = range(len(a) + 1); D[0, :] = range(len(b) + 1)
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            D[i, j] = min(D[i - 1, j] + 1, D[i, j - 1] + 1, D[i - 1, j - 1] + (a[i - 1] != b[j - 1]))
    return D
print(pd.DataFrame(edit("kitap", "katip"), index=list("-kitap"), columns=list("-katip")))

# 5) Inventory control: infinite-horizon MDP, value iteration and policy iteration
def model(mu=5, K=20, h=1, p=12, c=2, SM=20, DM=35):
    pd_ = poisson.pmf(np.arange(DM + 1), mu); pd_[-1] += 1 - pd_.sum()
    y, d = np.arange(SM + 1), np.arange(DM + 1)
    Lc = (pd_ * (h*np.maximum(y[:, None] - d, 0) + p*np.maximum(d - y[:, None], 0))).sum(1)
    P = np.zeros((SM + 1, SM + 1))                       # transition from level y to next morning's stock
    for yy in range(SM + 1):
        for dd in range(DM + 1): P[yy, max(yy - dd, 0)] += pd_[dd]
    now = (c*y[None, :] - c*y[:, None] + K*(y[None, :] > y[:, None]) + Lc[None, :])  # now[s, y]: today's cost
    now[y[None, :] < y[:, None]] = np.inf
    return now, P
now, P = model(); g = 0.9
V, k = np.zeros(21), 0
while True:
    Q = now + g*(P @ V)[None, :]; V2 = Q.min(1); k += 1
    if np.abs(V2 - V).max() < 1e-8: V = V2; break
    V = V2
pol_vi = Q.argmin(1)
pol, k2 = np.arange(21), 0                               # policy iteration: start by never ordering
while True:
    k2 += 1
    Ppi, cpi = P[pol], now[np.arange(21), pol]
    Vpi = np.linalg.solve(np.eye(21) - g*Ppi, cpi)        # evaluate the policy
    new = (now + g*(P @ Vpi)[None, :]).argmin(1)          # improve the policy
    if (new == pol).all(): break
    pol = new
s_pt = max(s for s in range(21) if pol_vi[s] > s)
print(f"(s, S) = ({s_pt}, {pol_vi[0]}) | V(0) = {V[0]:.2f} | value iteration {k} steps, policy iteration {k2} steps,",
      "same policy:", (pol == pol_vi).all())
```

Output:

```
fib(30) = 832040 832040 | number of calls: {'naive': 2692537, 'memoized': 31}
f values: {'J': 0, 'H': 3, 'I': 2, 'E': 4, 'F': 6, 'G': 6, 'B': 12, 'C': 10, 'D': 6, 'A': 12} | best path: ADEIJ 12 | greedy path: ABFIJ 15
knapsack value: 95 | parcels chosen: [1, 2, 3, 4, 5] | table size: (9, 51)
   -  k  a  t  i  p
-  0  1  2  3  4  5
k  1  0  1  2  3  4
i  2  1  1  2  2  3
t  3  2  2  1  2  3
a  4  3  2  2  2  3
p  5  4  3  3  3  2
(s, S) = (3, 15) | V(0) = 270.17 | value iteration 207 steps, policy iteration 5 steps, same policy: True
```

Reading the results: naive recursion calls the function 2,692,537 times for $F(30)$, the memoized version 31 times; both give 832,040. The difference is the price of overlapping subproblems and grows exponentially with $n$.

The journey table matches our backward calculation by hand: $f(A) = 12$, the best route is A→D→E→I→J, while the greedy route A→B→F→I→J costs 15.

The knapsack table gives a value of 95 and chooses parcels 1, 2, 3, 4 and 5 (weights $7 + 11 + 8 + 9 + 15 = 50$). The set CP-SAT found on the integer programming page was different but also worth 95; the two methods reach the same optimal value and show that the optimum is not unique.

The bottom-right corner of the edit distance table is 2. Reading the table along the diagonal shows which operation was used: the value does not grow at the "k" and "t" matches and grows by one at the "i/a" and "a/i" pairs.

In the inventory problem value iteration reaches $10^{-8}$ precision in 207 steps and policy iteration finishes in 5; both find the same policy (s, S) = (3, 15), and the expected total discounted cost from stock 0 is 270.17. The 207 steps fit the number needed for $0.9^{k}$ to bring the initial difference below $10^{-8}$.

**In short:** the code shows that storing cuts the number of calls from millions to thirty-one, that backward recursion finds a better route than the greedy one, that the knapsack table gives the same value as integer programming, and that value iteration and policy iteration reach the same (s, S) policy with very different step counts.

## Common problems and how to fix them

**The recursive solution is very slow.** Subproblems are not stored. Add a cache to the function (`functools.lru_cache`) or fill the table bottom-up. Make sure the parameters used as cache keys are immutable (tuples, numbers).

**"RecursionError: maximum recursion depth exceeded".** The top-down solution produces deep recursion. Switch to filling the table bottom-up; `sys.setrecursionlimit` can be raised as a stopgap but may overflow memory.

**Memory runs out.** The table is too large. Often only the previous row is needed (in knapsack $T(i, \cdot)$ depends only on $T(i-1, \cdot)$); work with two rows, or even one (scanning capacity backwards). If the solution itself is needed, store only the decisions or use divide-and-conquer techniques such as Hirschberg's.

**The state is not Markov and the result is wrong.** Some information needed for the decision is missing from the state (for example, orders take a day to arrive but only stock on hand is used as the state). Extend the state to include everything that affects the future (stock on hand and orders in transit); this increases the number of states, so add only what is needed.

**The number of states explodes (curse of dimensionality).** Multidimensional states cannot be handled with tables. Represent the value function approximately with a parametric function, estimate expectations by sampling, exploit structure (known policy forms such as (s, S)), or split the problem into smaller separable subproblems.

**Value iteration converges very slowly.** The discount factor is close to 1. Use policy iteration or modified policy iteration (evaluating the policy with a few steps instead of exactly), start from a good initial value function, and choose a stopping threshold such as $\varepsilon(1-\gamma)/(2\gamma)$ that guarantees the quality of the policy.

**In short:** add storing when slow, switch to a table for deep recursion, keep only the rows needed when memory is short, check that the state is Markov when results are wrong, move to approximate methods under the curse of dimensionality, and use policy iteration when convergence is slow.

## Test yourself

<details><summary>1. What property must a problem have for a function to be sped up just by storing results? Why is merge sort not counted as dynamic programming?</summary>

The subproblems must overlap: the same subproblem must be solved more than once for storing to pay off. In merge sort each sub-array is sorted once and no subproblem recurs; storing brings nothing, so the method is called "divide and conquer".
</details>

<details><summary>2. In the journey example, if the cost of E→I rises from 2 to 7, what are the best route and its cost?</summary>

$f(E) = \min(6 + 3,\; 7 + 2) = 9$. Then $f(B) = \min(8 + 9,\; 6 + 6,\; 8 + 6) = 12$, $f(C) = \min(7 + 9,\; 4 + 6,\; 8 + 6) = 10$, $f(D) = \min(2 + 9,\; 8 + 6,\; 2 + 6) = 8$ (via G). $f(A) = \min(3 + 12,\; 4 + 10,\; 6 + 8) = 14$; A→C→F→I→J and A→D→G→H→J both cost 14.
</details>

<details><summary>3. Why can the table method not be applied to a knapsack with capacity 10⁹? How does this relate to NP-hardness?</summary>

The table needs $n \times (W+1)$ cells; with $W = 10^9$ that is billions of cells. The $O(nW)$ time depends on the value of $W$, but the input writes $W$ with only about 30 bits; the time is exponential in the input size. So the algorithm is pseudo-polynomial and does not contradict the NP-hardness of knapsack.
</details>

<details><summary>4. What is the edit distance between "kalem" and "kelam"?</summary>

The second letter changes a→e and the fourth e→a; the other letters match. The distance is 2 (it cannot be done with fewer operations, since the letters differ in two positions and the lengths are equal).
</details>

<details><summary>5. In the two-day inventory example, why is not ordering best on the last day at zero stock, but topping up to 2 boxes best on the first day?</summary>

On the last day the fixed cost (3) plus the unit cost of an order is more expensive than one day's expected loss. On the first day an order of 2 boxes both cuts today's loss and leaves stock for tomorrow; tomorrow's expected cost falls from 6 to 2.94. Because the fixed cost is spread over two days, ordering becomes profitable.
</details>

<details><summary>6. With γ = 0.95 and an initial error of 1000, within how many steps at most does value iteration bring the error below 0.01?</summary>

We need $1000 \cdot 0.95^k < 0.01$, that is $0.95^k < 10^{-5}$: $k > \ln(10^{-5}) / \ln(0.95) \approx 11.51 / 0.0513 \approx 224.5$. It is guaranteed within 225 steps.
</details>

<details><summary>7. Why does policy iteration end in finitely many steps?</summary>

Each improvement step does not worsen the policy's value in any state and, if the policy changes, strictly improves it in at least one state; the method cannot return to a previous policy. With finitely many states and decisions there are finitely many deterministic policies, so the method reaches the optimal policy in finitely many steps.
</details>

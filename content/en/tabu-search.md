## Why does this topic exist?

[Hill climbing](#heuristik-temel) stops when no improving move is left. [Simulated annealing](#simulated-annealing) escapes with randomness: it accepts a bad move with some probability. **Tabu search** uses **memory** instead of randomness. Proposed by Fred Glover in 1986, it reasons like this: "If I'm at a local optimum, I'll still move to the best neighbour, even if it's worse. But I won't undo the move I just made for a while; otherwise I'd go straight back to the same hill." Recent moves are written on a **tabu list** and forbidden for a few iterations.

Imagine you are lost in a city. Hill climbing turns into the street that goes most uphill at every junction and stops when it reaches the top. Tabu search keeps walking after reaching the top, but it chalks a cross on the streets it just walked and avoids them for a while; so it doesn't circle the same square and gets to explore other neighbourhoods of the city.

> **In real life:** tabu search and related local search methods are often used when airlines schedule flight crews, hospitals plan nurse shifts and universities build exam timetables. These problems have natural moves like "swap two of a nurse's days", and their many complicated rules make exact methods struggle.

**In short:** instead of stopping at a local optimum, tabu search moves to the best allowed neighbour and stops itself from going back by temporarily forbidding recent moves.

## The problem: sequencing jobs at a print shop

A print shop has a single press and 12 jobs to print one after another. Each job $j$ has a print time $p_j$ (hours), a delivery hour $d_j$ promised to the customer, and a penalty weight $w_j$ for each hour it is late (an important customer has a high weight). The goal is to minimise the **total weighted tardiness**:

$$\text{penalty} = \sum_{j} w_j \cdot \max(0,\ C_j - d_j)$$

**Terms:**
- $C_j$: the hour the job finishes; the print times of the jobs before it in the order, plus its own.
- $C_j - d_j$: how long after its delivery hour the job finishes; if negative, the job is on time.
- $\max(0, \cdot)$: a job that finishes early has zero penalty; finishing early isn't rewarded.
- $w_j$: the penalty points for each hour late.

**With numbers.** Take three jobs: X (3 hours, due at hour 4, weight 2), Y (2 hours, due at hour 3, weight 3), Z (4 hours, due at hour 9, weight 1). In the order X-Y-Z the jobs finish at hours 3, 5 and 9; only Y is late, by 2 hours, and the penalty is $3 \times 2 = 6$. If we swap Y and X (Y-X-Z), the jobs finish at hours 2, 5 and 9; only X is late, by 1 hour, and the penalty is $2 \times 1 = 2$. This swap lowers the penalty by 4 points ($\Delta = -4$).

This problem is NP-hard even on a single machine. With 12 jobs there are $12! \approx 479$ million orders; in the Python section we computed the best penalty (23) exactly with subset dynamic programming. Let the neighbourhood be **swapping the places of two jobs**; each order has $12 \times 11 / 2 = 66$ neighbours.

This problem has an interesting difficulty: swapping jobs that are on time among themselves often doesn't change the penalty at all. So the search space has many **plateaus**. Hill climbing stops when it reaches a plateau; in the Python experiment it reached the best order from only 9 of 30 random starts, and the others stayed at local optima with penalties 27 or 29.

**In short:** the weighted tardiness problem is NP-hard even on one machine; the swap neighbourhood has many plateaus and local optima.

## How does tabu search work?

At each step:

1. Evaluate all neighbours of the current order (66 swaps).
2. Move to the best neighbour that is **not** on the tabu list, even if it increases the penalty.
3. **Aspiration criterion:** if a move on the tabu list gives something better than the best result seen so far, lift the ban. The ban exists to protect the search from repeating itself; blocking a brand new record makes no sense.
4. Forbid the reverse of the move for **tabu tenure** iterations.
5. Keep the best solution found.

**What gets forbidden?** Keeping all solutions in memory is expensive, so the tabu list usually stores **attributes** of moves rather than solutions. In the simulation and the Python code the ban is: if X and Y swapped places, X can't return to its old slot and Y can't return to its old slot for the tenure. This stops the move from being undone but allows many other moves. A coarser choice (for example, X can't be moved at all) restricts the search too much; a finer choice (only the same swap is forbidden) may fail to stop circling on plateaus. Choosing the right attribute is the most important design decision in tabu search.

**Tabu tenure.** A short tenure allows cycles; a long one forbids too many moves. Common starting values are around 7, or numbers that grow with the problem like $\sqrt{n}$; **reactive tabu search** lengthens the tenure itself when it notices a cycle and shortens it when there is progress. The simulation shows an interesting result: on this problem tenures longer than 10 worked better, because the plateaus are wide and the search needs a long "no going back" to get off them.

**In short:** tabu search moves to the best allowed neighbour at every step, forbids the reverse move for a while, and allows new records through the aspiration criterion; what is forbidden, and for how long, decides the method's success.

## Simulation: the print order

<!-- sim -->

**How to read the chart:** the bar at the top is the press's timeline (a Gantt chart): each coloured block is a job and its width is the print time. Jobs with a red frame are late; the number under them is how many hours late. The table shows the six best swaps evaluated at this step, the new penalty, the change ($\Delta$) and the status (free, tabu, or allowed by aspiration); the green row is the chosen move. Below it is the tabu list: "C → 5." shows for how many more iterations job C can't return to slot 5. In the chart, the blue line is the current penalty, the green line the best found, and the dashed grey line the best possible penalty (23).

We ran each setting from 30 different starting orders for 100 steps each:

- **Hill climbing:** 12 of 30 reached the best order; median penalty 27.
- **Tabu tenure 0:** still 12; at the local optimum it makes a swap that doesn't change the penalty, undoes the same swap on the next step, and goes back and forth between two orders (cycling).
- **Tabu tenure 3:** 13 of 30; a short tenure isn't enough to get off the plateau.
- **Tabu tenure 12 (default):** 27 of 30 found the best.
- **Tabu tenure 20:** 30 of 30.
- **Aspiration off (tenure 12):** 26 of 30; on this problem aspiration has a small effect.

**In short:** the tabu list pushes the search to new orders by stopping it going back on the plateaus where hill climbing gets stuck; choosing a tenure that fits the problem decides the result.

## Other uses of memory

The tabu list above is **short-term memory**. Advanced tabu search implementations also use two kinds of long-term memory:

- **Intensification:** record attributes that appear often in good solutions (for example "job J is always first") and bring the search back to that region.
- **Diversification:** penalise very frequent moves and reward attributes never tried, pushing the search into new regions; this uses a **frequency memory** that counts how often each attribute is used.

Glover and Laguna's *Tabu Search* (1997) stresses that the method's real strength is this adaptive memory. Simpler introductions describe tabu search only as "hill climbing with a tabu list". In practice the difference between the two is usually small on medium-sized problems and large on very big, hard ones.

**In short:** short-term memory stops going back; long-term memory lets the search return to good regions (intensification) or go to new ones (diversification).

## Relatives: ILS, VNS and GRASP

Three more methods from the same family repeat local search in smarter ways:

**Iterated local search (ILS).** Climb to a local optimum, disturb the solution a little (a few random swaps, a "kick"), climb again; move to the new local optimum if it isn't worse than the old one. The difference from random restarts is that each time it starts near a good region. As Lourenço, Martin and Stützle (2003) point out, it is very easy to implement and surprisingly strong: in the Python experiment it reached the best order from 29 of 30 starts.

**Variable neighbourhood search (VNS).** Several neighbourhoods are defined (for example, swap, move a job elsewhere, reverse a block). When stuck in a small neighbourhood, it switches to the next larger one; when it finds an improvement, it returns to the smallest. A local optimum of one neighbourhood need not be a local optimum of another.

**GRASP (greedy randomized adaptive search procedure).** In each round, build a new start with a randomised greedy method (at each step not the best, but a random one of the best few candidates) and improve it with local search. It combines the quality of greedy construction with the variety of randomness.

**In short:** ILS says disturb and climb again, VNS says change the neighbourhood, GRASP says climb from randomised greedy starts; all of them use local search again and again, in smart ways.

## In Python

```python
import numpy as np, pandas as pd

# print shop: 12 jobs, print time (hours), delivery hour, penalty points per hour late
p = np.array([6, 1, 2, 2, 2, 6, 7, 5, 1, 1, 3, 4]); due = np.array([18, 18, 23, 22, 12, 25, 26, 30, 26, 14, 15, 23])
w = np.array([4, 3, 2, 1, 4, 4, 1, 1, 3, 2, 5, 3]); n = len(p)
def cost(seq):
    finish = np.cumsum(p[seq]); return int((w[seq] * np.maximum(0, finish - due[seq])).sum())

# 1) exact solution: subset dynamic programming (2^12 = 4,096 states)
total = np.array([p[[j for j in range(n) if S >> j & 1]].sum() for S in range(1 << n)])
dp = np.zeros(1 << n, dtype=np.int64)
for S in range(1, 1 << n):                           # the jobs in S are finished first; which one goes last?
    dp[S] = min(dp[S ^ (1 << j)] + w[j] * max(0, total[S] - due[j]) for j in range(n) if S >> j & 1)
opt = int(dp[-1]); print('best possible total penalty:', opt)

def neighbours(seq):                                  # 66 swaps
    for i in range(n):
        for j in range(i + 1, n):
            s = seq.copy(); s[i], s[j] = s[j], s[i]; yield i, j, s

def hill_climb(seq):
    c = cost(seq)
    while True:
        i, j, s = min(neighbours(seq), key=lambda m: cost(m[2]))
        if cost(s) >= c: return seq, c
        seq, c = s, cost(s)

def tabu_search(seq, tenure=12, iters=100, aspiration=True):
    c = best = cost(seq); best_seq = seq.copy(); tabu = {}          # (job, slot) -> step at which the ban ends
    for it in range(1, iters + 1):
        moves = []
        for i, j, s in neighbours(seq):
            cs = cost(s); forbidden = tabu.get((seq[i], j), 0) >= it or tabu.get((seq[j], i), 0) >= it
            if not forbidden or (aspiration and cs < best): moves.append((cs, i, j, s))
        if not moves: continue
        cs, i, j, s = min(moves, key=lambda m: m[0])                # best allowed move, even if it is worse
        tabu[(seq[i], i)] = tabu[(seq[j], j)] = it + tenure          # forbidden to return to their old slots
        seq, c = s, cs
        if c < best: best, best_seq = c, seq.copy()
    return best_seq, best

def ils(seq, rng, rounds=20, kick=3):                 # iterated local search: climb, disturb a little, climb again
    seq, c = hill_climb(seq); best = c
    for _ in range(rounds):
        s = seq.copy()
        for _ in range(kick):
            i, j = rng.choice(n, 2, replace=False); s[i], s[j] = s[j], s[i]
        s, cs = hill_climb(s)
        if cs <= c: seq, c = s, cs                    # acceptance rule: move to the new point if it isn't worse
        best = min(best, c)
    return best

rng = np.random.default_rng(0); starts = [rng.permutation(n) for _ in range(30)]
res = pd.DataFrame({'hill climbing': [hill_climb(s)[1] for s in starts],
                    'tabu, tenure 3': [tabu_search(s, tenure=3)[1] for s in starts],
                    'tabu, tenure 12': [tabu_search(s)[1] for s in starts],
                    'tabu, tenure 12, no aspiration': [tabu_search(s, aspiration=False)[1] for s in starts],
                    'iterated local search': [ils(s, np.random.default_rng(k)) for k, s in enumerate(starts)]})
pd.set_option('display.width', 120); pd.set_option('display.max_columns', 10)
summary = res.agg(['median', 'max']).T; summary['runs reaching the optimum (of 30)'] = (res == opt).sum()
print(summary)
seq, c = tabu_search(starts[0])
print('a best order:', ''.join('ABCDEFGHIJKL'[j] for j in seq), '| penalty', c)
```

Output:

```
best possible total penalty: 23
                                median   max  runs reaching the optimum (of 30)
hill climbing                     27.0  29.0                                  9
tabu, tenure 3                    27.0  29.0                                  9
tabu, tenure 12                   23.0  29.0                                 24
tabu, tenure 12, no aspiration    23.0  29.0                                 24
iterated local search             23.0  27.0                                 29
a best order: JAKEBLCFIDHG | penalty 23
```

The key points of the code: dynamic programming keeps which set of jobs is finished first as a bit string (a number from 0 to 4,095). Because a set's finishing hour is the sum of the print times of its jobs, the penalty of the last job is computed at once; that's why 4,096 states are enough instead of 479 million orders. The tabu dictionary stores (job, slot) pairs and the step at which each ban ends. In the table, tabu tenure 3 is no different from hill climbing, while with 12, 24 of 30 starts found the best. On this problem the most successful method was iterated local search (29/30), because each kick shakes the order enough to get off the plateau. The simulation's numbers differ a little because its starting orders differ, but they show the same ranking.

## Common problems and how to fix them

**The search circles between the same few solutions.** The tenure is too short or the wrong attribute is forbidden. *Fix:* lengthen the tenure, choose an attribute that blocks undoing the move, adjust the tenure automatically with reactive tabu search.

**Almost every move is forbidden.** The tenure is too long or the ban too coarse. *Fix:* shorten the tenure, forbid a finer attribute, turn on aspiration; if everything is forbidden, make the move whose ban ends soonest.

**Each step is very slow.** Evaluating all neighbours is expensive. *Fix:* compute $\Delta$ incrementally (in a swap only the finishing hours of the jobs between the two change), narrow the neighbourhood with candidate lists, look at a random sample of neighbours.

**It wanders on plateaus for a long time.** *Fix:* add a secondary criterion to the objective (among orders with equal penalty, prefer the one with a smaller total finishing time), diversification memory, ILS-style kicks.

**The result depends on the start.** *Fix:* several starts, a constructive start like GRASP, reporting the spread of results.

**An exact method exists for the problem.** Dynamic programming solved this page's 12-job problem exactly in seconds. *Fix:* try exact methods first ([integer programming](#integer-programming), [dynamic programming](#dynamic-programming), OR-Tools CP-SAT); use heuristics when the scale grows.

**In short:** tabu search's problems are cycling, too many bans, slow steps, plateaus and dependence on the start; the remedies are the right tabu attribute and tenure, incremental computation, secondary criteria and diversification.

## Test yourself

<details><summary>1. There are two jobs: P (4 hours, due at hour 5, weight 1) and R (2 hours, due at hour 2, weight 4). What are the penalties of the orders P-R and R-P?</summary>

P-R: P finishes at hour 4 (on time), R finishes at hour 6, 4 hours late: penalty $4 \times 4 = 16$. R-P: R finishes at hour 2 (on time), P finishes at hour 6, 1 hour late: penalty $1 \times 1 = 1$.
</details>

<details><summary>2. Why does tabu search accept a worsening move when it is at a local optimum?</summary>

Because if it stopped, it would be no different from hill climbing. By moving to the best allowed neighbour it leaves the local optimum, and the tabu list stops it from going straight back to the same point.
</details>

<details><summary>3. What happens if the tabu tenure is 0?</summary>

No move is forbidden. At a local optimum the algorithm goes to the best neighbour; on the next step that neighbour's best neighbour is usually the old point and it goes back: it goes back and forth between two solutions forever (cycling).
</details>

<details><summary>4. What is the aspiration criterion and why is it needed?</summary>

It lifts the ban on a move on the tabu list if the move gives something better than the best result so far. The ban exists to avoid going back and repeating the same places; a move leading to a solution better than anything seen before can't be a repetition, so forbidding it makes no sense.
</details>

<details><summary>5. Why does the tabu list store attributes of moves instead of the solutions themselves?</summary>

Storing all visited solutions and searching each neighbour in that list is expensive in memory and time. Keeping an attribute of the move (for example "job X can't return to slot 3") is cheap and enough to block going back. The price is that good solutions never visited can sometimes be forbidden too; the aspiration criterion partly makes up for this.
</details>

<details><summary>6. What is the difference between ILS and random restarts?</summary>

Random restarts begin from a completely random point each time and learn nothing from earlier climbs. ILS disturbs the current good solution a little and climbs from there; it searches near a good region. If the kick is too small it returns to the same local optimum, and if it is too large it turns into random restarts.
</details>

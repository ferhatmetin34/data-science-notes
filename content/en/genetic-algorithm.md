## Why does this topic exist?

A relief plane is about to leave for an earthquake zone. It can carry at most 28 kg, and the warehouse has 16 kinds of supplies: a water drum, a tent, medicine, a generator, a vaccine cooler... Each item has a weight and a priority score given by the team on the ground. Which items should we load to get the highest total priority?

Each of the 16 items is either loaded or not, so there are $2^{16} = 65{,}536$ different loading plans. A computer tries them all in under a second. But with 40 items there would be about 1.1 trillion plans. With 80 items there are more than $10^{24}$: even a computer trying a billion plans per second would need about 38 million years to finish. Problems like this are called **combinatorial optimization** problems, and for many of them no fast method is known that guarantees the best solution ([heuristic search basics](#heuristik-temel)).

A **genetic algorithm (GA)** borrows an idea from nature here. A species doesn't try millions of possible gene combinations one by one. In every generation, individuals that fit their environment better leave more offspring, the offspring mix the genes of two parents, and now and then small copying errors (mutations) happen. Over many generations these three simple mechanisms adapt the species to its environment. A GA does the same with solutions: it keeps a **population** of solutions, **selects** the good ones, produces new solutions by **crossing them over**, and adds small **mutations**.

> **In real life:** the antenna of NASA's ST5 satellites, launched in 2006, was designed not by people but by an evolutionary algorithm. Engineers wrote down the conditions the antenna had to meet (frequency, radiation pattern, size); the algorithm evolved thousands of odd-looking wire shapes over many generations and finally found an antenna that looks like a bent paper clip and works better than the hand-designed one. Building university exam timetables, sequencing jobs in factories and network design are other common uses of GAs.

**In short:** in problems where the number of possibilities is astronomical, a genetic algorithm improves a population of solutions over generations with selection, crossover and mutation, and finds a "good enough" (often the best) solution.

## Core concepts: from biology to optimization

The GA vocabulary comes from biology. Let's map each term onto the relief plane:

| Biology | Meaning in a GA | On the relief plane |
|---|---|---|
| Individual | One candidate solution | One loading plan |
| Chromosome | The encoded form of the solution | A string of 16 zeros and ones |
| Gene | One position of the chromosome | "Load item 3?" (1 = yes) |
| Population | The solutions kept at the same time | For example 12 different plans |
| Fitness | How good the solution is | Total priority score of the loaded items |
| Generation | One round of the algorithm | Selection, crossover, mutation, new population |

The **encoding** is the most important design decision, because it decides what crossover and mutation mean. For yes/no decisions such as "load this item?", a 0/1 string is natural. In problems like the order of a city tour, the chromosome is a permutation (for example 3-1-4-2), and for continuous parameters a list of real numbers is used. A poor encoding makes crossover produce meaningless children when it combines two good solutions.

The **fitness function** is the only place that tells the algorithm what we want. A GA doesn't know what the problem is; it only knows which of two solutions scores higher. So if the fitness function is written wrongly, the algorithm optimizes the wrong thing very well.

**In short:** each candidate solution is encoded as a chromosome; the fitness function gives each chromosome a score, and that score is all the algorithm knows.

## One generation, step by step: a festival stand

First let's walk through one generation by hand with a very small example. You are opening a lemonade stand at a festival and will pick the price of a cup as a whole number between 0 and 31 TL. From past years you know that at a price of $x$ TL roughly $31 - x$ people (in hundreds) buy lemonade. Revenue is $x \cdot (31 - x)$. A very low price sells a lot but earns little; a very high price sells nothing. (We could solve this at once with a derivative, the answer is 15 or 16 TL; the example was chosen to show the steps.)

Let's encode the price as a 5-bit binary number: 01101 = 13, 11000 = 24. We start with a random population of 4 individuals:

| Chromosome | Price | Revenue $x(31-x)$ | Roulette share |
|---|---|---|---|
| 01101 | 13 | 234 | 0.287 |
| 11000 | 24 | 168 | 0.206 |
| 01000 | 8 | 184 | 0.226 |
| 10011 | 19 | 228 | 0.280 |

Average revenue is 203.5 and the best is 234.

**1. Evaluation.** Each individual's fitness was computed (the revenue column).

**2. Selection.** There are two common ways to choose parents. In **roulette wheel (fitness-proportional) selection** each individual gets a slice proportional to its fitness, and the wheel is spun once per parent:

$$p_i = \frac{f_i}{\sum_{j=1}^{N} f_j}$$

**Terms:**
- $p_i$: the probability that individual $i$ is picked in one spin.
- $f_i$: the fitness of individual $i$ (here its revenue); it must not be negative.
- $N$: the number of individuals in the population; the denominator is the sum of all fitness values (here 814).

The share of 01101 is $234/814 = 0.287$; in 4 spins it is picked $4 \times 0.287 = 1.15$ times on average, and 11000 $4 \times 0.206 = 0.82$ times. Notice that the gap between best and worst is small: when fitness values are close, roulette selection is almost random. Conversely, if one individual is far better than the others, it takes most of the wheel and quickly takes over the population.

In **tournament selection**, $k$ individuals are drawn at random and the best of them becomes a parent. $k = 2$ is gentle selection, $k = 4$ or more is harsh. Because a tournament only looks at the ranking, it isn't affected by the scale of fitness; that's why it is used more often than roulette in practice.

**3. Crossover.** Let the chosen parents be 01101 (13) and 10011 (19). In one-point crossover a random cut point is chosen, say after the 3rd gene. The first child takes the first three genes of the first parent and the last two genes of the second parent:

- 011|01 and 100|11 → children **011|11** = 15 TL (revenue 240) and **100|01** = 17 TL (revenue 238).

Neither parent knew 15 TL, but combining the "head" of one with the "tail" of the other produced the best price. That is the power of crossover: bringing together the good parts of two good solutions. In two-point crossover the segment between two cut points is swapped; in **uniform** crossover a coin is flipped for every gene. Crossover is usually applied with a probability between 60% and 90%; when it isn't, the child is a copy of a parent.

**4. Mutation.** Each gene is flipped with a small probability ($p_m$). Say 01000 (8 TL) has its 4th gene flipped while being copied: **01010** = 10 TL, revenue 210. Mutation can also make things worse: had the 1st gene of the same individual flipped, we would get 11000 = 24 TL and revenue 168. The main job of mutation isn't to improve; it is to **let a gene appear that nobody in the population carries**. If a gene is fixed at 0 in the whole population, crossover can never make it 1 again, however much it mixes; only mutation can.

How many genes change in a chromosome on average? With length $L$ and per-gene probability $p_m$, the expected number is $L \cdot p_m$. A common starting rule is $p_m = 1/L$, which means one gene per child on average. On the relief plane, with $L = 16$ and $p_m = 0.05$, an average of 0.8 genes change per child.

**5. The new generation and elitism.** The children form the new population. With **elitism**, the best one or two individuals of the previous generation are copied unchanged into the new one, so the best solution isn't lost by bad luck. In the example, if the best individual 01101 (234) stays as an elite, the new population is {01111: 240, 10001: 238, 01010: 210, 01101: 234}. Average revenue rose from 203.5 to 230.5 in one generation, and the best price (15 TL) was found.

**In short:** one generation has four steps: compute fitness, pick good individuals as parents more often, cross over the parents' genes, mutate genes with a small probability; elitism protects the best.

## Simulation: the relief plane

<!-- sim -->

**How to read the chart:** each row of the table is a loading plan. The 16 boxes are the 16 items (their numbers are in the list under the table); a dark box means "loaded", a light box "not loaded". At the end of the row are the plan's weight (red if over 28 kg) and its fitness with a green bar. In the selection phase "×2" means the plan was picked as a parent twice, and plans never picked are faded. In the crossover phase a child's blue genes come from the first parent and its orange genes from the second; the black line is the cut point. In the mutation phase flipped genes have a red frame. In the chart below, the green line is the best plan of each generation, the blue line the population average, the dashed purple line genetic diversity, and the dashed grey line the best possible score (81).

The best solution of this problem is a single plan that uses all 28 kg and scores 81. The **greedy** rule that loads items starting from the best score per kg and adds whatever still fits stops at 76: it takes the canned food, then the 8 kg solar panel no longer fits and 4 kg stay empty. The number of plans a GA tries (you can follow it in the tiles) is typically a few hundred to a few thousand; it doesn't look at all 65,536.

Running the simulation 80 generations each on 30 different seeds, we saw:

- **Default (penalty, tournament of 2, 5% mutation, 1 elite):** 16 of 30 runs found 81 (median at generation 51); most of the others stopped at 79 or 80.
- **Constraint method repair:** 25 of 30 found it and the median generation fell to 17. The next section explains why.
- **Zero mutation:** no run found it. Diversity fell to 3% by generation 10 and the average best score stayed at 64.4. Raising the tournament to 4 as well wiped diversity out completely by generation 10.
- **Random selection:** the population's average score rose only from 34 to 50 (69 with the defaults).
- **Population 24:** 20 of 30 found it.

**In short:** in the simulation you can see selection raising the average, mutation keeping diversity, and the way the constraint is handled changing the outcome a lot.

## Constraints: penalty or repair?

A GA naturally searches without constraints: crossover and mutation can produce a plan over 28 kg. There are two ways to deal with this.

**Penalty.** Instead of throwing away a solution that breaks the constraint, we lower its score:

$$f(x) = \begin{cases} \text{value}(x) & \text{weight}(x) \le C \\ \max\big(0,\ \text{value}(x) - \lambda\,(\text{weight}(x) - C)\big) & \text{otherwise} \end{cases}$$

**Terms:**
- $x$: a loading plan (chromosome); value($x$) is the total priority score of the loaded items, weight($x$) their total kg.
- $C$: the capacity, here 28 kg.
- $\lambda$: points lost for each kg over the limit (3 in the simulation).
- $\max(0, \cdot)$: keeps fitness from going negative, because roulette selection doesn't work with negative fitness.

For example, a plan of 32 kg and 90 points scores $90 - 3 \times 4 = 78$. If $\lambda$ is too small, the algorithm gets stuck on heavy but "profitable-looking" plans and the best plan returned may be over capacity; if it is too large, it closes the path to good plans near the limit. The advantage of a penalty is that the algorithm can roam on both sides of the constraint and approach the boundary.

**Repair.** Every plan over capacity is brought back under the limit by dropping the items with the lowest score per kg one by one. No invalid plans remain in the population, and problem-specific knowledge (which items are inefficient) is added to the search. On the relief plane this clearly raised the success rate. The downside is that you need a separate repair rule for every problem, and the rule itself pushes the search in a particular direction.

A third way is to **choose an encoding that always satisfies the constraint**. For example, if a city tour problem is encoded as a permutation and special operators like order crossover (explained below) are used, every child is a valid tour; no city is visited twice.

**In short:** constraints are handled with a penalty function, a repair rule, or an encoding that always satisfies them; the right choice often affects a GA's success more than its parameters.

## Crossover types: the right operator for the encoding

Crossover always has the same job: combine good parts of two parents in one child. But what a "part" means depends on the encoding. In a 0/1 string a part is a group of genes; in a tour it is the relative order of cities, or which city sits in which position; in real numbers it is a range of values. That is why each encoding has its own family of crossovers. Think of a tailor: you can cut two pieces of fabric with scissors and sew them together, but you cannot join two pieces of glass the same way. The tool depends on the material.

**Which ones does the simulation offer?** The relief plane problem uses a 0/1 encoding, so the simulation's "crossover type" option offers only the binary operators: **one-point, two-point and uniform**. The permutation operators (OX, PMX, cycle) and the real-valued ones (arithmetic, BLX-α, SBX) cannot be applied to this problem; we work through them by hand below and run them in the code at the end of this section.

### Binary (0/1) encoding

Let the parents be two 8-gene loading plans: $P_1 = 11001010$, $P_2 = 00110111$.

- **One-point:** one cut point is chosen (after gene 3). Children: 110|10111 and 001|01010. Genes that sit close together usually stay together, while distant genes get separated; the first and last gene can never come together from the same parent.
- **Two-point:** the segment between two cut points (after genes 2 and 5) is swapped. Children: 11|110|010 and 00|001|111. Because both ends of the chromosome can stay together, it reduces one-point's bias against the ends.
- **Uniform:** a coin is tossed for every gene. With the mask 10110010 (1: from the first parent, 0: from the second) the children are 10000111 and 01111010. Whether genes are neighbours no longer matters at all; this option mixes the most but also breaks building blocks the most.

When we ran the simulation itself for 80 generations on 30 seeds each (penalty method, other settings at their defaults), the three gave very similar results: the optimum 81 was found 16 times with one-point, 17 with two-point and 17 with uniform. Among the runs that found it, the median generation was 51 for one-point, 31 for two-point and 29 for uniform. With the repair method the counts were 25, 24 and 26. So in this small problem the way the constraint is handled matters much more than the crossover type. If the order of the genes means something (neighbouring genes work together), one- or two-point is the natural choice; if it does not, uniform is.

### Permutation encoding

A courier has 8 stops. The chromosome is the visiting order and every stop must appear exactly once. Parents: $P_1 = 1\,2\,3\,4\,5\,6\,7\,8$ and $P_2 = 3\,7\,5\,1\,6\,8\,2\,4$.

First, why do we need a special operator? If we apply one-point crossover after position 4, the child is $1\,2\,3\,4\,|\,6\,8\,2\,4$: stops 2 and 4 are visited twice and 5 and 7 never. That is not a valid tour. The three operators below always produce a valid permutation.

- **Order crossover (OX):** a segment of $P_1$ is copied as is, say positions 3 to 5 (3 4 5). The remaining slots are filled keeping the **relative order** in $P_2$: $P_2$ is read starting after the second cut (8 2 4 3 7 5 1 6), the genes already in the child (3, 4 and 5) are skipped, and the remaining 8 2 7 1 6 go into the empty slots in order, starting at position 6 and wrapping around. Child: $1\,6\,3\,4\,5\,8\,2\,7$. OX keeps the information of who follows whom, and that is what determines the length of a tour.
- **Partially mapped crossover (PMX):** again the segment 3 4 5 of $P_1$ is copied into the child. This segment defines a mapping with 5 1 6, the genes of $P_2$ in the same positions. A gene that should come from $P_2$ but whose slot is taken is sent along this mapping chain to a new slot: the slot of 1 (position 4) holds 4, and 4 is at position 8 in $P_2$, so 1 goes to position 8. For 6 the chain runs through 5 to 3 and from there to position 1. The other slots are copied straight from $P_2$. Child: $6\,7\,3\,4\,5\,8\,2\,1$. PMX keeps part of the order and part of the absolute positions.
- **Cycle crossover (CX):** every gene keeps its **absolute position** from one of the parents. Start at position 1: the child takes 1 from $P_1$. At the same position $P_2$ has 3; 3 is at position 3 in $P_1$, so 3 is written there from $P_1$. At position 3 $P_2$ has 5, and the chain goes 5 → 6 → 8 → 4 → 1 back to the start. The positions in this cycle (1, 3, 4, 5, 6, 8) come from $P_1$, the rest (2 and 7) from $P_2$. Child: $1\,7\,3\,4\,5\,6\,2\,8$. The value at every position is one parent's value at that position; it never creates a new position assignment.

We ran the same GA (80 individuals, 400 generations, tournament of 3, inversion mutation) with 10 seeds on a route of 30 random delivery points. The average tour length was 51.95 km with OX, 53.06 km with PMX and 52.85 km with cycle crossover. In one seed OX matched the 49.40 km tour that OR-Tools found in 10 seconds. This agrees with the literature: in routing problems the edges (who comes after whom) matter, so OX and other edge-preserving operators do best. When the position itself matters, that is, which slot or which machine a job gets, PMX and cycle crossover are more natural.

### Real-valued encoding

We are looking for two settings of a greenhouse: temperature (°C) and humidity (%). The parents are $x^{(1)} = (22,\ 60)$ and $x^{(2)} = (26,\ 70)$. With real numbers, merely swapping genes creates no new values; the children's values should fall between the parents', or a little outside when needed.

**Arithmetic crossover** takes a weighted average of the two parents:

$$c^{(1)} = a\,x^{(1)} + (1-a)\,x^{(2)}, \qquad c^{(2)} = (1-a)\,x^{(1)} + a\,x^{(2)}$$

**Terms:**
- $x^{(1)}, x^{(2)}$: the parents' parameter vectors.
- $a$: a mixing weight between 0 and 1; fixed, or drawn at random for each crossover.
- $c^{(1)}, c^{(2)}$: the children; they always lie on the line segment joining the parents.

With $a = 0.3$ the children are $(24.8,\ 67)$ and $(23.2,\ 63)$. The problem is that because children always stay between their parents, the population shrinks inward every generation, and if the best value lies outside the population it becomes hard to reach.

**BLX-α (blend crossover)** fixes this by widening the parents' range on both sides for each gene. Each gene of the child is drawn uniformly from this interval:

$$\big[\min(x_i^{(1)}, x_i^{(2)}) - \alpha\,d_i,\ \ \max(x_i^{(1)}, x_i^{(2)}) + \alpha\,d_i\big], \qquad d_i = |x_i^{(1)} - x_i^{(2)}|$$

**Terms:**
- $i$: the gene (parameter) index; here 1 is temperature and 2 is humidity.
- $d_i$: the difference between the two parents in that gene.
- $\alpha$: how far the interval is widened on each side; $\alpha = 0.5$ is a common choice, and with $\alpha = 0$ the child stays between the parents.

With $\alpha = 0.5$ the temperature interval is $[22 - 2,\ 26 + 2] = [20,\ 28]$ and the humidity interval is $[60 - 5,\ 70 + 5] = [55,\ 75]$. If the random numbers are 0.10 and 0.80, the child is $(20.8,\ 71)$: its temperature lies outside both parents and tries a cooler region.

**SBX (simulated binary crossover, Deb and Agrawal 1995)** imitates how one-point binary crossover behaves on real numbers: the children's mean equals the parents' mean, and the children usually land close to the parents and occasionally far away. A random $u$ is drawn and a spread factor $\beta$ is computed:

$$\beta = \begin{cases} (2u)^{1/(\eta+1)} & u \le 0.5 \\ \big(\tfrac{1}{2(1-u)}\big)^{1/(\eta+1)} & u > 0.5 \end{cases} \qquad c^{(1,2)} = \tfrac{1}{2}\big[(1 \pm \beta)\,x^{(1)} + (1 \mp \beta)\,x^{(2)}\big]$$

**Terms:**
- $u$: a uniform random number between 0 and 1, drawn separately for each gene.
- $\eta$ (eta): the distribution index; a large $\eta$ keeps children close to their parents (fine search), a small $\eta$ also sends them far (broad search). Typical values are between 2 and 20.
- $\beta$: the spread factor; with $\beta < 1$ the children lie between the parents, with $\beta > 1$ outside them.
- $\pm$, $\mp$: the upper sign is for the first child, the lower sign for the second.

With $\eta = 2$ and $u = 0.20$ for temperature, $\beta = 0.4^{1/3} \approx 0.737$ and the children are 22.53 °C and 25.47 °C (between the parents). For humidity with $u = 0.90$, $\beta = 5^{1/3} \approx 1.71$ and the children are 56.45% and 73.55% (outside the parents). In both genes the children's mean equals the parents': 24 °C and 65%. SBX is the standard crossover of the multi-objective NSGA-II algorithm.

### Which one to use when?

| Encoding | Operator | What it preserves | When? |
|---|---|---|---|
| 0/1 | One-point | Groups of neighbouring genes | Gene order is meaningful and neighbouring genes work together |
| 0/1 | Two-point | Gene groups, with less bias against the ends | As the default in the same situations as one-point |
| 0/1 | Uniform | No positional links; mixes the most | Gene order is meaningless (feature selection, for example) |
| Permutation | OX | Relative order and adjacency | Routing and tour problems (travelling salesman, courier) |
| Permutation | PMX | Partly order, partly absolute position | Scheduling where order and position both matter |
| Permutation | Cycle (CX) | Each gene's absolute position | Assignment problems: which job on which machine, which class in which slot |
| Real | Arithmetic | The region between the parents | Fine tuning; on its own it shrinks the population |
| Real | BLX-α | The parents' range, widened a little | General continuous search |
| Real | SBX | The mean; children mostly near their parents | Continuous and multi-objective problems (NSGA-II) |

Sources weigh this differently. Goldberg (1989) and Holland's building-block view favour one- and two-point crossover because they preserve building blocks. Syswerda (1989), on the other hand, showed that uniform crossover did better in many tests, because in most problems the order of the genes carries no real meaning. Both views are right under their own conditions: what decides it is whether gene order means something. If you are unsure, the safest route is to try two-point and uniform and compare them on the same seeds.

**In short:** the encoding chooses the crossover. Use one-point, two-point or uniform for 0/1 strings; OX, PMX or cycle crossover for tours and orderings; arithmetic, BLX-α or SBX for real numbers. An operator that does not fit the encoding (one-point crossover on a permutation, for example) produces invalid children.

```python
import numpy as np

# Binary encoding: two 8-gene parents
p1 = "11001010"; p2 = "00110111"
def one_point(a, b, k): return a[:k]+b[k:], b[:k]+a[k:]
def two_point(a, b, i, j): return a[:i]+b[i:j]+a[j:], b[:i]+a[i:j]+b[j:]
def uniform(a, b, mask):
    c1 = "".join(x if m=="1" else y for x,y,m in zip(a,b,mask))
    c2 = "".join(y if m=="1" else x for x,y,m in zip(a,b,mask))
    return c1, c2
print("one-point (3):", one_point(p1,p2,3))
print("two-point (2,5):", two_point(p1,p2,2,5))
print("uniform 10110010:", uniform(p1,p2,"10110010"))

# Permutation: the courier's 8 stops
P1 = [1,2,3,4,5,6,7,8]; P2 = [3,7,5,1,6,8,2,4]
print("naive one-point (4):", P1[:4]+P2[4:])
def ox(a, b, i, j):
    n=len(a); c=[None]*n; c[i:j]=a[i:j]
    fill=[g for g in (b[j:]+b[:j]) if g not in c]
    pos=list(range(j,n))+list(range(0,i))
    for p,g in zip(pos,fill): c[p]=g
    return c
def pmx(a, b, i, j):
    n=len(a); c=[None]*n; c[i:j]=a[i:j]
    for k in range(i,j):
        g=b[k]
        if g in c: continue
        p=k
        while i<=p<j: p=b.index(a[p])
        c[p]=g
    for k in range(n):
        if c[k] is None: c[k]=b[k]
    return c
def cx(a, b):
    n=len(a); c=[None]*n; p=0
    while c[p] is None:
        c[p]=a[p]; p=a.index(b[p])
    return [x if x is not None else b[k] for k,x in enumerate(c)]
print("OX (3..5):", ox(P1,P2,2,5), ox(P2,P1,2,5))
print("PMX (3..5):", pmx(P1,P2,2,5), pmx(P2,P1,2,5))
print("cycle:", cx(P1,P2), cx(P2,P1))

# Real-valued: greenhouse setting (temperature °C, humidity %)
x1=np.array([22.0,60.0]); x2=np.array([26.0,70.0])
a=0.3
print("arithmetic a=0.3:", a*x1+(1-a)*x2, (1-a)*x1+a*x2)
alpha=0.5; u=np.array([0.10,0.80])
lo=np.minimum(x1,x2)-alpha*abs(x1-x2); hi=np.maximum(x1,x2)+alpha*abs(x1-x2)
print("BLX interval:", lo, hi, "child:", lo+u*(hi-lo))
eta=2; u=np.array([0.20,0.90])
beta=np.where(u<=0.5,(2*u)**(1/(eta+1)),(1/(2*(1-u)))**(1/(eta+1)))
c1=0.5*((1+beta)*x1+(1-beta)*x2); c2=0.5*((1-beta)*x1+(1+beta)*x2)
print("SBX beta:", beta.round(4), "c1:", c1.round(2), "c2:", c2.round(2), "mean:", ((c1+c2)/2).round(2))
```

Output:

```
one-point (3): ('11010111', '00101010')
two-point (2,5): ('11110010', '00001111')
uniform 10110010: ('10000111', '01111010')
naive one-point (4): [1, 2, 3, 4, 6, 8, 2, 4]
OX (3..5): [1, 6, 3, 4, 5, 8, 2, 7] [3, 4, 5, 1, 6, 7, 8, 2]
PMX (3..5): [6, 7, 3, 4, 5, 8, 2, 1] [4, 2, 5, 1, 6, 3, 7, 8]
cycle: [1, 7, 3, 4, 5, 6, 2, 8] [3, 2, 5, 1, 6, 8, 7, 4]
arithmetic a=0.3: [24.8 67. ] [23.2 63. ]
BLX interval: [20. 55.] [28. 75.] child: [20.8 71. ]
SBX beta: [0.7368 1.71  ] c1: [22.53 56.45] c2: [25.47 73.55] mean: [24. 65.]
```

## Exploration and exploitation: premature convergence

Every search algorithm balances two needs. **Exploitation** is searching for something better around known good solutions; **exploration** is going to regions never looked at. In a GA, selection stands for exploitation and mutation and population diversity stand for exploration. In terms of a mountaineer: one who only exploits climbs to the top of the hill they are on but never knows whether it's the highest hill around; one who only explores wanders everywhere but never climbs any peak.

If **selection pressure** is too high (a large tournament, a small population, no mutation), the best few individuals take over the population within a few generations. Everyone becomes a copy of everyone else, crossover mixes the same thing with the same thing, and the search stops. This is called **premature convergence**. In the simulation, with zero mutation and a tournament of 4, diversity fell to zero within 10 generations and the best score stayed at 60.7 on average.

How to prevent it?

- **Raise mutation or adapt it:** increase mutation as diversity falls. But very high mutation (20% in the simulation) turns a GA into random search: only 7 of 30 runs found the best.
- **A larger population:** more diversity, but more fitness evaluations per generation.
- **Gentler selection:** keep the tournament at 2, or use rank-based selection instead of roulette.
- **Niching and fitness sharing:** share out and lower the fitness of individuals that are very similar, so the population spreads over different peaks.
- **Restarts:** when diversity drops below a threshold, renew the population at random except for the best, or run the algorithm several times with different seeds.
- **Island model:** split the population into separate "islands" and let individuals migrate now and then.

**In short:** selection exploits, mutation explores; if selection pressure kills diversity the search stops early, and we prevent that with mutation, population size, gentler selection, niching or restarts.

## Why does a GA work, and what doesn't it guarantee?

John Holland's (1975) **schema theorem** and Goldberg's (1989) **building block hypothesis** explain why a GA works like this: if short groups of nearby genes ("building blocks", for example "medicine and the vaccine cooler both loaded") go with good fitness, selection multiplies the individuals that carry them, and crossover combines good building blocks from different individuals. This explanation gives intuition but is debated: a cut point can split building blocks, and in real problems the interactions between genes are rarely that tidy.

Sources speak in different tones here. Some introductory texts on GAs and simulated annealing say these methods "find the global optimum". Murphy (Machine Learning: A Probabilistic Perspective, section 11.3.2) reminds us that this holds only under unrealistic assumptions (such as running forever); in practice these methods find a good solution but can't prove it is the best. Wolpert and Macready's (1997) **no free lunch** theorem also says that, averaged over all possible problems, no search algorithm is better than another. A GA's success depends on how much knowledge about the problem it carries through its encoding, operators and fitness function.

That gives an important practical rule: **if an exact method exists for the problem, use it first.** The relief plane problem (the 0/1 knapsack problem) is solved exactly and very fast with [dynamic programming](#dynamic-programming) or [integer programming](#integer-programming). A linear problem is solved with [linear programming](#linear-programming), and a differentiable convex problem with [gradient methods](#optimizasyon). A GA belongs where fitness is a black box (a simulation, another program's output), derivatives aren't available, constraints are messy, or exact solvers don't scale.

**In short:** a GA works by combining good building blocks but doesn't guarantee the best solution; if an exact method exists try it first, and keep the GA for black-box and irregular problems.

## The evolutionary computation family

The GA is the best-known member of a wide family called **evolutionary computation**. The others use the same population idea in different ways:

**Differential evolution (DE, Storn and Price, 1997).** A very effective and simple method for continuous parameters. For each individual, three different individuals are drawn at random from the population and a "mutant" is built:

$$v = x_{r_1} + F \cdot (x_{r_2} - x_{r_3})$$

**Terms:**
- $x_{r_1}, x_{r_2}, x_{r_3}$: the parameter vectors of three different individuals drawn at random from the population.
- $x_{r_2} - x_{r_3}$: the difference of two individuals; large while the population is spread out and small once it gathers, so the step size adjusts itself.
- $F$: the scale factor, typically between 0.5 and 1.
- $v$: the mutant vector; it is then crossed with the current individual, parameter by parameter with probability $CR$, and the resulting trial individual replaces the current one if it is better.

A numeric example: with $x_{r_1} = (2, 1)$, $x_{r_2} = (3, 4)$, $x_{r_3} = (1, 3)$ and $F = 0.8$, $v = (2, 1) + 0.8 \cdot (2, 1) = (3.6, 1.8)$.

In the experiment in the Python section, on the 5-dimensional Rastrigin function with thousands of local minima (best value 0), the gradient-based L-BFGS-B method found at best 10.94 from 20 random starts (median 48.75), while SciPy's `differential_evolution` found exactly 0 in 19 of 20 seeds. A local method goes down to the bottom of the pit it starts in and stays there; population-based DE can jump between pits.

**CMA-ES (Hansen).** It samples the population from a multivariate normal distribution and updates the distribution's mean and covariance matrix by looking at the good individuals; over time it "learns" the search directions. It is one of the strongest black-box methods for continuous, badly conditioned problems.

**Genetic programming (GP, Koza).** The chromosome is a program or a formula tree; for example symbolic regression, which tries to find a formula like $x^2 + \sin(x)$ from data.

**Evolution strategies (ES).** They use real-valued vectors and normally distributed mutations; the mutation step size itself also evolves. CMA-ES is the advanced form of this family.

**In short:** GAs are used for binary decisions, DE and CMA-ES for continuous parameters, and genetic programming for searching formulas or programs; all of them share the idea of a population, selection and variation.

## GAs in machine learning

**Feature selection.** The chromosome is a 0/1 string saying whether each feature enters the model, and fitness is the cross-validation score. With 50 features there are $2^{50}$ subsets, so trying them all is impossible, and a GA offers an alternative to forward or backward stepwise selection ([feature selection](#ozellik-secimi)). But there is a trap: because the GA makes thousands of subsets compete on the same cross-validation score, the score becomes optimistic, meaning the selection process itself overfits. The fix is to run the selection inside nested cross-validation, or to take the final measurement on a test set the selection never touched.

**Hyperparameter search.** The chromosome is a list of hyperparameters ([hyperparameter optimization](#hiperparametre)). Optuna's `NSGAIISampler` (a multi-objective GA) and the TPOT library use this idea. But since every fitness evaluation means training a model, Bayesian optimization ([bayesian-opt](#bayesian-opt)) usually gives good results with fewer trials when the budget is tight.

**Neural architecture search and neuroevolution.** Evolving the structure or weights of a network (like NEAT). Evolution strategies drew new interest because they can compete with gradient-based methods on reinforcement learning problems.

**Multi-objective optimization.** If on the relief plane we want the plan with the highest priority and the lowest weight at the same time, there is no single "best", there is a **Pareto front**. Multi-objective GAs like NSGA-II find many solutions on that front in one run, and the decision maker picks among them.

**In short:** in ML, GAs are used for feature selection, hyperparameter search, architecture search and multi-objective problems; in feature selection, nested validation is a must against overfitting of the selection process.

## In Python

```python
import numpy as np, pandas as pd, itertools
from scipy.optimize import differential_evolution, minimize

# 1) hand example: festival stand price x (0-31 TL, 5 bits), buyers 31 - x, revenue x(31 - x)
rev = lambda x: x * (31 - x)
pop = ['01101', '11000', '01000', '10011']
f = np.array([rev(int(b, 2)) for b in pop])
print(pd.DataFrame({'chromosome': pop, 'price': [int(b, 2) for b in pop], 'revenue': f, 'roulette share': (f / f.sum()).round(3)}))
kids = ['01101'[:3] + '10011'[3:], '10011'[:3] + '01101'[3:], '01010']   # cut after gene 3; 01000 -> 01010 mutation
print('children:', [(k, int(k, 2), rev(int(k, 2))) for k in kids])

# 2) relief plane: 16 items, at most 28 kg
names = ['water drum', 'tent', 'first aid kit', 'blankets', 'generator', 'canned food', 'radio', 'water purifier', 'baby food',
         'torches', 'heater', 'medicine', 'portable toilet', 'water pump', 'solar panel', 'vaccine cooler']
w = np.array([5, 8, 2, 3, 12, 4, 1, 3, 2, 1, 6, 1, 9, 9, 8, 2]); v = np.array([10, 9, 9, 5, 14, 6, 7, 8, 6, 4, 8, 8, 5, 7, 11, 13]); CAP = 28
B = np.array(list(itertools.product([0, 1], repeat=16)), dtype=np.int8)       # 65,536 plans
ok = B @ w <= CAP
V = np.where(ok, B @ v, -1); best_plan = B[V.argmax()]
print('feasible plans:', ok.sum(), '| best value:', V.max(), '| plans within 2 points of it:', (V >= V.max() - 2).sum())
print('best plan:', [names[j] for j in np.flatnonzero(best_plan)], best_plan @ w, 'kg')
order = np.argsort(-v / w); load = np.zeros(16, int)
for j in order:
    if (load @ w) + w[j] <= CAP: load[j] = 1
print('greedy by value per kg:', load @ v, 'points,', load @ w, 'kg | differs from best: takes', [names[j] for j in np.flatnonzero(load > best_plan)],
      'instead of', [names[j] for j in np.flatnonzero(best_plan > load)])

def ga(rng, n=12, gens=80, pc=0.8, pm=0.05, elite=1, k=2, repair=False):
    ratio_order = np.argsort(v / w)                                            # dropped first when repairing
    def fix(b):
        b = b.copy()
        for j in ratio_order:
            if b @ w <= CAP: break
            b[j] = 0
        return b
    def fitness(P):
        W, V = P @ w, P @ v
        return np.where(W <= CAP, V, np.maximum(0, V - 3 * (W - CAP)))
    P = (rng.random((n, 16)) < 0.35).astype(int)
    if repair: P = np.array([fix(b) for b in P])
    best, found_at = 0, None
    for g in range(gens):
        F = fitness(P); idx = np.argsort(-F); P, F = P[idx], F[idx]
        if F[0] > best: best = F[0]
        if best == 81 and found_at is None: found_at = g
        def pick():                                                             # tournament of k individuals
            c = rng.integers(0, n, k); return P[c[np.argmax(F[c])]]
        kids = []
        while len(kids) < n - elite:
            a, b = pick(), pick()
            if rng.random() < pc:
                cut = rng.integers(1, 16); a, b = np.r_[a[:cut], b[cut:]], np.r_[b[:cut], a[cut:]]
            kids += [a, b]
        kids = np.array(kids[:n - elite])
        kids = np.where(rng.random(kids.shape) < pm, 1 - kids, kids)            # bit-flip mutation
        if repair: kids = np.array([fix(b) for b in kids])
        P = np.vstack([P[:elite], kids])
    return best, found_at

rows = []
for name, kw in [('penalty', {}), ('repair', {'repair': True}), ('penalty, no mutation', {'pm': 0}),
                 ('penalty, no elitism', {'elite': 0}), ('penalty, population 24', {'n': 24})]:
    res = [ga(np.random.default_rng(s), **kw) for s in range(100)]
    hits = [g for b, g in res if g is not None]
    rows.append([name, sum(b == 81 for b, _ in res), np.median(hits) if hits else None, np.mean([b for b, _ in res])])
pd.set_option('display.width', 120); pd.set_option('display.max_columns', 10)
print(pd.DataFrame(rows, columns=['setting', 'runs reaching 81 (of 100)', 'median generation', 'mean best']).round(1))

# 3) continuous problem: 5-dimensional Rastrigin (many local minima, best value 0)
rastrigin = lambda x: 10 * len(x) + np.sum(x ** 2 - 10 * np.cos(2 * np.pi * x))
rng = np.random.default_rng(0)
local = [minimize(rastrigin, rng.uniform(-5.12, 5.12, 5), method='L-BFGS-B').fun for _ in range(20)]
de = [differential_evolution(rastrigin, [(-5.12, 5.12)] * 5, seed=s, tol=1e-8).fun for s in range(20)]
print(f'L-BFGS-B from 20 random starts: best {min(local):.2f}, median {np.median(local):.2f}')
print(f'differential evolution, 20 seeds: best {min(de):.2f}, median {np.median(de):.2f}, reached 0 in {sum(d < 1e-6 for d in de)} of 20')
```

Output:

```
  chromosome  price  revenue  roulette share
0      01101     13      234           0.287
1      11000     24      168           0.206
2      01000      8      184           0.226
3      10011     19      228           0.280
children: [('01111', 15, 240), ('10001', 17, 238), ('01010', 10, 210)]
feasible plans: 14090 | best value: 81 | plans within 2 points of it: 3
best plan: ['water drum', 'first aid kit', 'blankets', 'radio', 'water purifier', 'baby food', 'torches', 'medicine', 'solar panel', 'vaccine cooler'] 28 kg
greedy by value per kg: 76 points, 24 kg | differs from best: takes ['canned food'] instead of ['solar panel']
                  setting  runs reaching 81 (of 100)  median generation  mean best
0                 penalty                         56               38.0       80.0
1                  repair                         73               19.0       80.4
2    penalty, no mutation                          0                NaN       64.0
3     penalty, no elitism                         55               45.0       80.0
4  penalty, population 24                         90               21.5       80.8
L-BFGS-B from 20 random starts: best 10.94, median 48.75
differential evolution, 20 seeds: best 0.00, median 0.00, reached 0 in 19 of 20
```

The key points of the code: the hand example only checks the numbers of one generation. The relief plane part first finds the best value (81) by looking at all 65,536 plans and shows why the greedy rule stops at 76; then it runs a GA written from scratch 100 times each with five different settings. The results resemble the simulation's but aren't identical, because the random number generators differ and it uses 100 runs instead of 30: repair and a larger population raise the success rate, and a GA without mutation never reaches 81. The last part compares a local method with differential evolution on a function with many peaks. In real projects you would use a library like DEAP, PyGAD or pymoo instead of writing a GA from scratch; but the 30 lines above show there is nothing hidden inside the algorithm.

## Common problems and how to fix them

**Premature convergence: the population becomes copies of each other within a few generations.** Monitor genetic diversity. *Fix:* raise mutation or adapt it when diversity falls, enlarge the population, shrink the tournament, use niching or restarts.

**The GA behaves like random search and the average doesn't rise.** Selection pressure is too low or mutation too high. *Fix:* use tournament selection, lower mutation to around $1/L$, turn on elitism.

**The best solution breaks the constraint.** The penalty factor is too small. *Fix:* increase the penalty, write a repair operator, or choose an encoding that always satisfies the constraint.

**Crossover produces meaningless children.** For example, with a permutation encoding, one-point crossover produces tours that visit the same city twice. *Fix:* use operators suited to the encoding (order crossover, partially mapped crossover, cycle crossover, swap mutation; see the crossover types section).

**Fitness is very expensive to compute.** If every individual means training a model or running a long simulation, a GA needs thousands of evaluations. *Fix:* cache chromosomes already seen, evaluate fitness in parallel, use a cheap surrogate model, or switch to Bayesian optimization when the budget is tight.

**Results vary a lot from run to run.** A GA is a random method. *Fix:* run it with several seeds and report the best, median and worst result; when comparing methods, use the same seeds and the same evaluation budget ([comparing metaheuristics](#metaheuristik-uygulama)).

**Using a GA when an exact method exists.** For knapsack, assignment or linear problems, exact solvers are both faster and guaranteed. *Fix:* understand the problem first; if dynamic programming, integer programming or a solver like OR-Tools works, use it.

**In short:** the typical problems of a GA are premature convergence, weak selection pressure, constraint violations, operators that don't fit the encoding, expensive fitness and variable results; each has a known remedy.

## Test yourself

<details><summary>1. With roulette selection on four individuals of fitness 10, 20, 30 and 40, what is the probability that the 40 individual is picked in one spin? How many times is it picked on average in 4 spins?</summary>

$40/100 = 0.4$. In four spins, $4 \times 0.4 = 1.6$ times on average.
</details>

<details><summary>2. The parents are 110010 and 001101 and the cut point is after the 2nd gene. What are the two children of one-point crossover?</summary>

11|0010 and 00|1101 → children **11**1101 and **00**0010, that is 111101 and 000010.
</details>

<details><summary>3. Chromosome length is 50 and per-gene mutation probability 0.02. How many genes change in a child on average? What is the probability that no gene changes?</summary>

On average $50 \times 0.02 = 1$ gene. The probability of no change is $0.98^{50} \approx 0.364$.
</details>

<details><summary>4. The 5th gene of every individual in the population is 0. If mutation probability is zero, can the 5th gene ever become 1? Why?</summary>

No. Crossover only mixes genes that exist in the parents; since the 5th gene is 0 in all parents, it can't be 1 in any child. Only mutation can change that.
</details>

<details><summary>5. A knapsack GA with penalty factor λ = 1 returns as its best solution a plan that is 3 kg over capacity and scores 95. The best plan within capacity scores 90. What happened and what should you do?</summary>

The penalized fitness is $95 - 1 \times 3 = 92$, higher than the valid 90-point plan; the penalty leaves breaking the constraint profitable. Increase λ (for example above the highest score per kg of any item), add a repair operator, or return the best among valid plans only.
</details>

<details><summary>6. The problem is a differentiable convex function. Should you use a GA or gradient descent?</summary>

Gradient descent (or another convex optimization method). On a convex function a local minimum is the global minimum, and gradient methods find it with far fewer function evaluations, with a guarantee. A GA is needlessly slow here.
</details>

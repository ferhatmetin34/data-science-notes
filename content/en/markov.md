## Why this topic?

So far we have mostly studied **a single moment**: one die roll, one customer clicking once. But in the real world many things unfold **over time**: the weather changes from day to day, a customer moves from "active" to "at risk" and then to "churned", a user wanders between web pages, a sentence is built word by word. A **Markov chain** is the simplest and one of the most powerful ways to model such processes.

In this topic we first split variables by whether we can observe them (observable and latent), then look at the Markov property, the transition matrix, the stationary distribution, and where all of this is used, from PageRank to LLMs.

> **In real life:** Google's first search engine treated every page on the internet as one huge Markov chain: how much time a user who clicks random links spends on each page in the long run determined that page's importance (PageRank). The next-word suggestion on your phone's keyboard is, in its simplest form, a Markov chain too.

## Variable types: what we see and what we don't

- **Observable variable:** something we can measure directly. How many times a customer logged in this month, how much they spent, what the thermometer shows.
- **Latent (hidden) variable:** something we can't see directly but that affects the observations. A customer's "satisfaction", a student's "true ability", a text's "topic", a patient's "true disease state".
- **Stochastic process:** a sequence of variables that changes randomly over time: $X_0, X_1, X_2, \dots$

> **In real life:** You can't directly see how close a customer is to churning (latent). But you can see their login frequency dropping and support requests rising (observable). Many ML models try to infer the hidden from the observed: topic modeling finds hidden topics from texts, recommender systems find hidden tastes from ratings, hidden Markov models find hidden words from sounds.

## The Markov property: only the present matters

A process has the **Markov property** if the future depends **only on the current state** (not on the rest of the past):

$$P(X_{t+1} \mid X_t, X_{t-1}, \dots, X_0) = P(X_{t+1} \mid X_t)$$

- $X_t$: the state of the process at time $t$; $X_{t+1}$: the state at the next step; $X_0, \dots, X_{t-1}$: the past states.

Example: you play heads or tails, winning 1 TL on heads and losing 1 TL on tails. If you have 13 TL, next step you'll have 14 or 12. How you got to 13 (winning all along, or losing and recovering) changes nothing.

This is an **assumption** and may not be exactly true in reality. But it works surprisingly well. If the past matters, you can enlarge the state: instead of "today's weather", use the pair "today's and yesterday's weather" as the state.

## Transition matrix

With a finite number of states, we collect all transition probabilities in a **transition matrix** $P$. $P_{ij}$ = the probability of being in state $j$ at the next step if we are in state $i$ now.

The weather example (row: today, column: tomorrow):

| Today \ Tomorrow | Sunny | Cloudy | Rainy |
|---|---|---|---|
| **Sunny** | 0.7 | 0.2 | 0.1 |
| **Cloudy** | 0.3 | 0.4 | 0.3 |
| **Rainy** | 0.2 | 0.4 | 0.4 |

**Each row sums to 1**, because at the next step you always go somewhere. (Columns don't have to sum to 1.)

### After n steps: matrix multiplication

If today is rainy, we write the state as a row vector: $\pi_0 = (0, 0, 1)$. One step later: $\pi_1 = \pi_0 P$. Two steps later: $\pi_2 = \pi_1 P = \pi_0 P^2$. In general:

$$\pi_n = \pi_0 P^n$$

- $\pi_0$: the starting state probabilities (a row vector); $\pi_n$: the probabilities after $n$ steps.
- $P$: the transition matrix; $P_{ij}$ is the probability of moving from state $i$ to state $j$. $P^n$: $P$ multiplied by itself $n$ times.

### Worked example: the weather in 2 days

Today is rainy. $\pi_1 = (0.2,\; 0.4,\; 0.4)$ (the third row of the matrix).

$\pi_2 = \pi_1 P$:

- Sunny: $0.2 \times 0.7 + 0.4 \times 0.3 + 0.4 \times 0.2 = 0.14 + 0.12 + 0.08 = 0.34$
- Cloudy: $0.2 \times 0.2 + 0.4 \times 0.4 + 0.4 \times 0.4 = 0.04 + 0.16 + 0.16 = 0.36$
- Rainy: $0.2 \times 0.1 + 0.4 \times 0.3 + 0.4 \times 0.4 = 0.02 + 0.12 + 0.16 = 0.30$

Check: $0.34 + 0.36 + 0.30 = 1$. ✓ Each term is the probability of one path "tomorrow this, the day after that"; we add them all up (the law of total probability).

<!-- sim:markovchain -->

Try this in the simulation:

- In **Weather**, change the starting state and slide n from 0 to 15. Whichever state you start from, the lines settle at the same heights.
- Press "Random walk": in one random sequence of 1,000 days, the share of days spent in each state is very close to the equilibrium probabilities.
- Switch to **Customer state**: the probability of churn climbs slowly but steadily toward 1.
- Switch to **Web pages**: the stationary distribution gives the PageRank scores.

## Stationary distribution: the long-run equilibrium

After enough steps, in many chains the probabilities stop changing and settle into an equilibrium. This equilibrium is called the **stationary distribution** $\pi$:

$$\pi P = \pi, \qquad \sum_i \pi_i = 1$$

Taking one more step doesn't change the distribution. In linear algebra language: $\pi$ is the **eigenvector** of $P^\top$ with eigenvalue 1.

For the weather, $\pi = (6/13,\; 4/13,\; 3/13) \approx (0.46,\; 0.31,\; 0.23)$. In the long run 46% of days are sunny, whatever today is.

The stationary distribution has two readings:

1. **Over time:** if you follow one process for a very long time, the share of time it spends in each state is $\pi$. (The random walk in the simulation.)
2. **Over a crowd:** if you run many independent processes (e.g. a million customers) for a long time, at any moment the share in each state is $\pi$.

**When does it exist and is it unique?** If the chain is **irreducible** (every state can reach every other state by some path) and **aperiodic** (it doesn't cycle with a fixed rhythm), there is a single stationary distribution and the chain converges to it from any start. Such chains are called **ergodic**.

### Worked example: finding the stationary distribution by hand

Write out $\pi P = \pi$ (with $\pi = (s, c, r)$):

- $s = 0.7s + 0.3c + 0.2r$
- $c = 0.2s + 0.4c + 0.4r$
- $s + c + r = 1$

From the first: $0.3s = 0.3c + 0.2r$. From the second: $0.6c = 0.2s + 0.4r$. Solving gives $s = 6/13$, $c = 4/13$, $r = 3/13$. In Python this is an eigenvector calculation (below).

## Absorbing states: in but never out

Some states have no exit: $P_{ii} = 1$. These are **absorbing states**. In the customer example, **churn** is one (at least in this model).

| This month \ Next month | Active | At risk | Churned |
|---|---|---|---|
| **Active** | 0.85 | 0.12 | 0.03 |
| **At risk** | 0.30 | 0.50 | 0.20 |
| **Churned** | 0 | 0 | 1 |

In a chain with an absorbing state everyone ends up there in the long run; the real question is **how soon**. Two useful questions for such chains:

- **Expected time to absorption:** in this model an active customer churns after about **15.9 months** on average, an at-risk customer after about **11.5 months**. (Computation: $N = (I - Q)^{-1}$, where $Q$ is the transition matrix among the transient states; its row sums give the expected number of steps.)
- **State after 12 months:** the probability that a customer who is active today has churned within 12 months ≈ 53%.

> **In real life:** A subscription company estimates this matrix from past data and computes how much a campaign that raises "at risk → active" from 30% to 40% would increase **customer lifetime value**. If the campaign costs less than that increase, it runs.

Another classic example is **gambler's ruin**: for a gambler playing with a starting stake, 0 TL and the "target amount" are two absorbing states. Even if the game is fair, if the house's money is practically unlimited, the gambler goes broke sooner or later.

## PageRank: seeing the internet as a Markov chain

A user wanders around random pages: they click one of the links on the current page at random. Now and then (with probability 15%) they get bored and jump to a completely random page (the **damping factor** is 0.85). This is a Markov chain, and its stationary distribution, the share of time spent on each page, is **PageRank**.

An important page is one that gets links from many (and important) pages. The 15% random jump makes the chain ergodic: you never get stuck on a page, and a single equilibrium is guaranteed. Page D in the simulation gets no links, so it is only visited by random jumps and gets the lowest score.

## Hidden Markov Model (HMM)

Sometimes we **can't see** the states, only the observations they produce.

```mermaid
flowchart LR
    X1((x1)) -- a12 --> X2((x2))
    X2 -- a23 --> X3((x3))
    X1 -- b1 --> Y1[y1]
    X2 -- b2 --> Y2[y2]
    X3 -- b3 --> Y3[y3]
```

- The hidden states ($x$) form a Markov chain; transition probabilities $a_{ij}$.
- Each hidden state produces an observation ($y$); **emission** probabilities $b$.

> **In real life:** You can't directly see whether someone is "healthy" or "sick" (hidden), but you see their daily temperature and cough (observations). HMMs have been used in speech recognition (hidden: words, observed: the sound wave), part-of-speech tagging (hidden: noun/verb, observed: words), finance (hidden: "bull / bear market", observed: returns) and gene sequences.

HMMs have three classic questions: the probability of an observation sequence (the forward algorithm), the most likely sequence of hidden states (the **Viterbi** algorithm), and learning the parameters from data (Baum-Welch, an EM algorithm).

## Bayesian network: a map of conditional dependencies

A Markov chain is a chain through time. A **Bayesian network** shows the conditional dependencies among variables with any **directed graph** (a DAG).

Classic example: rain ($R$) affects both whether the sprinkler is on ($S$) and whether the grass is wet ($W$); the sprinkler also wets the grass.

```mermaid
flowchart TD
    R((Rain)) --> S((Sprinkler))
    R --> W((Grass wet))
    S --> W
```

The joint distribution factorizes according to the graph:

$$P(R, S, W) = P(R)\,P(S \mid R)\,P(W \mid S, R)$$

The graph says "each variable depends only on its parents". So instead of the full table with $2^3 - 1 = 7$ parameters we work with fewer; as the number of variables grows, the savings become enormous. Seeing the grass wet, "did it rain, or was the sprinkler on?" is answered with Bayes' theorem on this graph. Bayesian networks are also the foundation of causal inference (DAGs).

## Where is it in machine learning?

| Concept | Where it shows up in ML |
|---|---|
| Markov chain | n-gram language models, customer journey analysis, attribution models |
| Transition matrix | Credit rating migrations, churn models, inventory levels |
| Stationary distribution | PageRank, random walks on graphs (node2vec, DeepWalk) |
| Absorbing chain | Customer lifetime value, conversion funnel analysis |
| MCMC | Sampling from the posterior in Bayesian models: build a chain whose stationary distribution is the posterior (Metropolis-Hastings, Gibbs) |
| Markov decision process | The foundation of **reinforcement learning**: state + action + reward |
| HMM | Speech recognition, POS tagging, regime change detection |
| Latent variable | Topic modeling (LDA), GMM, VAE, matrix factorization |
| LLM | Produces the distribution of the next token at each step; the whole context window acts like the "state" |

## Problems: how to detect them, how to fix them

**1. The Markov assumption fails in reality.**
- *Detect:* the distribution of the next state depends clearly not only on today's state but on yesterday's too. Splitting customers with "today = at risk" into "yesterday = active" and "yesterday = at risk" gives very different transition rates.
- *Fix:* enlarge the state (a second-order Markov chain: the pair (yesterday, today)), or add relevant features (customer tenure, the average of the last 3 months) to the state. For more complex dependencies, sequence models such as RNNs/transformers.

**2. Estimating the transition matrix from too little data.**
- *Detect:* some transitions were never observed, show up as 0 in the matrix, and the model says "this never happens".
- *Fix:* add a small constant to the counts (Dirichlet prior / Laplace smoothing), merge similar segments.

**3. Missing that transition probabilities change over time (non-stationarity).**
- *Detect:* matrices estimated from different periods are very different (e.g. campaign periods, a pandemic, seasonality).
- *Fix:* estimate the matrix separately per period, use a sliding window, or model the transition probabilities as a function of features (e.g. multinomial logistic regression).

**4. Assuming the chain converges.**
- *Detect:* there are absorbing or periodic states; or in MCMC, chains started from different points go to different places (R-hat > 1.01).
- *Fix:* check the chain's structure (is it irreducible and aperiodic?), run several chains in MCMC, use burn-in, look at convergence diagnostics.

## Python

```python
import numpy as np

# The weather chain
P = np.array([[0.7, 0.2, 0.1],
              [0.3, 0.4, 0.3],
              [0.2, 0.4, 0.4]])
pi0 = np.array([0, 0, 1])                        # rainy today
print(pi0 @ np.linalg.matrix_power(P, 2))        # [0.34 0.36 0.30]

# Stationary distribution: eigenvector of P^T with eigenvalue 1
w, v = np.linalg.eig(P.T)
pi = np.real(v[:, np.argmin(np.abs(w - 1))])
pi = pi / pi.sum()
print(pi)                                        # [0.462 0.308 0.231]

# Check with a random walk
rng = np.random.default_rng(0)
s, counts = 2, np.zeros(3)
for _ in range(100_000):
    s = rng.choice(3, p=P[s]); counts[s] += 1
print(counts / counts.sum())                     # ~ pi

# Absorbing chain: expected months until churn
C = np.array([[0.85, 0.12, 0.03],
              [0.30, 0.50, 0.20],
              [0.00, 0.00, 1.00]])
Q = C[:2, :2]                                    # transient states
N = np.linalg.inv(np.eye(2) - Q)                 # fundamental matrix
print(N.sum(axis=1))                             # [15.9 11.5] months

# Estimating a transition matrix from data (with smoothing)
states = [0, 0, 1, 0, 2, 2, 1, 1, 0, 0]
counts = np.ones((3, 3))                         # Laplace smoothing
for a, b in zip(states[:-1], states[1:]):
    counts[a, b] += 1
P_hat = counts / counts.sum(axis=1, keepdims=True)

# PageRank with networkx
import networkx as nx
G = nx.DiGraph([("A","B"), ("A","C"), ("B","C"), ("C","A"), ("D","A"), ("D","B"), ("D","C")])
print(nx.pagerank(G, alpha=0.85))
```

## Common mistakes

- **Mixing up rows and columns.** On this site (and in most ML sources) $P_{ij}$ means "from $i$ to $j$" and the **rows** sum to 1. Some sources use the transpose; check which one before mixing formulas.
- **Reading the Markov property as "the past doesn't matter at all".** The past matters, but all its influence passes through the current state. Defining the state well is the most important modelling decision.
- **Thinking the stationary distribution is "the most likely state".** $\pi$ is the long-run **share of time**. In the short run the starting state matters a lot (n = 1–3 in the simulation).
- **Thinking every chain goes to an equilibrium.** A periodic chain (A → B → A → B…) oscillates and doesn't converge; a chain with an absorbing state collects everything in one state.
- **Treating the hidden states of an HMM as "real".** The model finds states that explain the observations; calling them "bull market" is an interpretation.

## Test yourself

<details><summary><b>1. A coffee shop's customers drink either "espresso" or "filter" every day. An espresso drinker drinks espresso again the next day with probability 60%; a filter drinker switches to espresso with probability 20%. In the long run, on what share of days is espresso drunk?</b></summary>

$P = \begin{pmatrix} 0.6 & 0.4 \\ 0.2 & 0.8 \end{pmatrix}$ (rows/columns: espresso, filter).

$\pi = (e, f)$, $\pi P = \pi$: $e = 0.6e + 0.2f \Rightarrow 0.4e = 0.2f \Rightarrow f = 2e$. $e + f = 1 \Rightarrow e = 1/3$.

In the long run, espresso on about 33% of days. Intuition: leaving espresso (0.4) is twice as fast as leaving filter (0.2), so twice as much time is spent on filter.
</details>

<details><summary><b>2. A chain has P = [[0, 1], [1, 0]]. Does it have a stationary distribution? Does the chain converge to it?</b></summary>

$\pi = (0.5,\; 0.5)$ is stationary: $\pi P = (0.5,\; 0.5)$. ✓

But the chain is **periodic**: start in A and it goes A, B, A, B… $\pi_n$ oscillates between $(1, 0)$ and $(0, 1)$ and doesn't converge to $(0.5,\; 0.5)$. The time average is still 0.5. Convergence requires the chain to be aperiodic (adding a small "stay put" probability does it).
</details>

<details><summary><b>3. On an e-commerce site the user journey is: Home → Product → Cart → Purchase (absorbing) or Exit (absorbing). Marketing asks "how much would sales rise if we improve the cart page?". How can a Markov chain help?</b></summary>

You estimate the transition matrix from past sessions. Purchase and exit are absorbing states. With absorbing-chain calculations you find the **probability that a user starting at the home page is absorbed into purchase**.

Then you change the "Cart → Purchase" probability (e.g. from 30% to 35%) and redo the calculation. The difference between the two results is the expected effect of the improvement. This is also the basis of **Markov chain attribution** models: how much does conversion drop if a channel is removed from the chain (the "removal effect")? But it is an **estimate**: to see the real effect you need an A/B test.
</details>

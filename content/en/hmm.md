## Why does this topic exist?

On the [Kalman filter](#kalman) page we estimated an unobservable but continuous state (position, level) from noisy measurements. In some problems the hidden state is not a continuous quantity but one of a few categories: a machine runs "normal" or "worn", the market is in a "calm" or "turbulent" period, a speaker produces a particular sound at a given moment, a piece of DNA is inside or outside a gene region. We cannot see the state directly; we see only observations affected by it.

The **hidden Markov model** (HMM) is the standard probability model for such problems. It was developed in the 1960s by Leonard Baum and colleagues and from the 1970s became the basis of speech recognition; today it is used in bioinformatics, regime analysis in finance, and behavioural data. An HMM lets us answer three questions: what is the probability of the observation sequence (**forward algorithm**), which hidden state sequence best explains the observations (**Viterbi**), and how can the model's parameters be learned from the observations alone (**Baum-Welch**).

**In short:** an HMM is a model in which a discrete, unobservable state changes according to a Markov chain and the observations are produced depending on the current state; it is the discrete-state counterpart of the Kalman filter.

## The model: hidden states and emissions

The hidden state $z_t$ takes one of $N$ values. In each period an observation $o_t$ is produced. The model is defined by three sets of parameters:

$$\pi_i = P(z_1 = i), \qquad a_{ij} = P(z_t = j \mid z_{t-1} = i), \qquad b_j(o) = P(o_t = o \mid z_t = j)$$

**Terms:**
- $\pi_i$: the **initial probability**; the probability of being in state $i$ in the first period.
- $a_{ij}$: the **transition probability**; the probability of moving to state $j$ in the next period when in state $i$. Each row of the matrix $A$ sums to 1.
- $b_j(o)$: the **emission probability**; the probability of producing observation $o$ in state $j$. If the observation is continuous (for example a return) this is a density, usually normal: $b_j(o) = \mathcal N(o;\, \mu_j, \sigma_j^2)$.

The model rests on two conditional independence assumptions. **Markov assumption**: today's state depends only on yesterday's state; older states carry no extra information. **Emission assumption**: today's observation depends only on today's state; given the state, it is independent of the other observations. Thanks to these two assumptions the joint probability of a state path $Z = (z_1, \dots, z_T)$ and the observation sequence $O$ is written as a product:

$$P(O, Z) = \pi_{z_1}\, b_{z_1}(o_1)\prod_{t=2}^{T} a_{z_{t-1}z_t}\, b_{z_t}(o_t)$$

**Terms:**
- $\pi_{z_1} b_{z_1}(o_1)$: the probability of choosing the first state and producing the first observation.
- $a_{z_{t-1}z_t} b_{z_t}(o_t)$: the probability at each step of moving to a state and producing an observation from it.

One consequence: the time spent in a state follows a geometric distribution with mean $1/(1 - a_{ii})$. A regime with a stay probability of 0.98 lasts 50 days on average.

An HMM is a [mixture model](#gmm) spread over time: each observation comes from a component (state), but the component is not chosen independently; it depends on the previous component. If all rows of the transition matrix are made identical, the HMM reduces to an ordinary mixture model.

**In short:** an HMM is defined by initial, transition and emission probabilities, and thanks to the Markov and emission assumptions the joint probability of a state path and the observations is a simple product.

## The forward algorithm: the probability of the observation sequence

The probability of the observation sequence $P(O)$ is a sum over all state paths: $P(O) = \sum_Z P(O, Z)$. But with $N$ states and $T$ periods there are $N^T$ paths; with 2 states and 100 days that is $10^{30}$. The **forward algorithm** computes the same sum with $N^2T$ operations. The idea is to keep, for each period, "the probability of being in state $j$ now together with the observations so far":

$$\alpha_t(j) = P(o_1, \dots, o_t,\; z_t = j), \qquad \alpha_1(j) = \pi_j\, b_j(o_1), \qquad \alpha_t(j) = b_j(o_t)\sum_{i=1}^{N}\alpha_{t-1}(i)\,a_{ij}$$

**Terms:**
- $\alpha_t(j)$: the **forward variable**; the joint probability of the first $t$ observations and being in state $j$ at time $t$.
- $\sum_i \alpha_{t-1}(i) a_{ij}$: the total probability of arriving at state $j$ today from all possible states yesterday.
- $b_j(o_t)$: the probability that today's observation comes from state $j$.
- Result: $P(O) = \sum_j \alpha_T(j)$.

The recursion is correct because of the Markov assumption: how state $j$ was reached today does not matter, only which state we were in yesterday. So we can summarize the whole history of each of yesterday's states in a single number ($\alpha_{t-1}(i)$).

Dividing $\alpha_t(j)$ by $\sum_j \alpha_t(j)$ gives the **filtered probability** $P(z_t = j \mid o_1, \dots, o_t)$: the probability of today's state using only the observations so far. This is the discrete counterpart of the Kalman filter's prediction and update steps: $\sum_i \alpha_{t-1}(i) a_{ij}$ is the prediction step, and multiplying by $b_j(o_t)$ is the update step.

**Worked example.** A machine in a factory is in one of two states: normal (N) or worn (A). Every day one product is inspected: good or defective. The parameters are:

$$\pi = (0.8,\; 0.2), \qquad A = \begin{pmatrix} 0.9 & 0.1 \\ 0.2 & 0.8 \end{pmatrix}, \qquad P(\text{defective} \mid N) = 0.05,\quad P(\text{defective} \mid A) = 0.4$$

**Terms:**
- $a_{NA} = 0.1$: the probability that a normal machine becomes worn the next day; $a_{AN} = 0.2$ is the probability that it is serviced and returns to normal.
- Emissions: a normal machine produces 5% defective products, a worn machine 40%.

Over three days the observations are: good, defective, defective.

- Day 1 (good): $\alpha_1(N) = 0.8 \times 0.95 = 0.76$; $\alpha_1(A) = 0.2 \times 0.6 = 0.12$.
- Day 2 (defective): $\alpha_2(N) = (0.76 \times 0.9 + 0.12 \times 0.2) \times 0.05 = 0.0354$; $\alpha_2(A) = (0.76 \times 0.1 + 0.12 \times 0.8) \times 0.4 = 0.0688$.
- Day 3 (defective): $\alpha_3(N) = (0.0354 \times 0.9 + 0.0688 \times 0.2) \times 0.05 = 0.00228$; $\alpha_3(A) = (0.0354 \times 0.1 + 0.0688 \times 0.8) \times 0.4 = 0.02343$.

The probability of the sequence is $P(O) = 0.00228 + 0.02343 = 0.02571$; adding up the probabilities of the eight paths one by one gives the same result. At the end of day 3 the probability that the machine is worn is $0.02343/0.02571 = 0.911$.

**In short:** for each period the forward algorithm carries yesterday's state probabilities through the transition matrix and multiplies by today's emission; with $N^2T$ instead of $N^T$ operations it gives the probability of the observation sequence and the filtered state probabilities.

## The backward algorithm and smoothing

To estimate the state on a past day using later observations too, the **backward variable** is defined:

$$\beta_t(i) = P(o_{t+1}, \dots, o_T \mid z_t = i), \qquad \beta_T(i) = 1, \qquad \beta_t(i) = \sum_{j=1}^{N} a_{ij}\, b_j(o_{t+1})\,\beta_{t+1}(j)$$

**Terms:**
- $\beta_t(i)$: the probability of the later observations, given state $i$ at time $t$.
- The recursion runs from the end to the beginning.

Combining forward and backward variables gives the **smoothed probability** of each period:

$$\gamma_t(i) = P(z_t = i \mid O) = \frac{\alpha_t(i)\,\beta_t(i)}{P(O)}$$

**Terms:**
- $\gamma_t(i)$: the probability of being in state $i$ at time $t$ when all observations are known.
- $\alpha_t(i)\beta_t(i)$: the probability of the past and future observations together with being in state $i$ at time $t$.

In the machine example, the filtered probability of being worn on day 1 (with only the "good" observation) is $0.12/0.88 = 0.136$; but once the defective products of the next two days are known, the smoothed probability rises to $P(z_1 = A \mid O) = 0.497$. This is the discrete counterpart of the RTS smoother on the Kalman page.

**In short:** the backward algorithm carries the probability of future observations from the end to the beginning; the product of forward and backward variables gives each period's state probability based on all the data.

## Viterbi: the most likely state sequence

Sometimes, instead of each day's probability separately, we want **one consistent path**: the answer to "from which day was the machine worn?" is a path. The **Viterbi algorithm** finds the path that maximizes $P(O, Z)$. The sum in the forward algorithm is replaced by a maximum:

$$\delta_t(j) = \max_{z_1, \dots, z_{t-1}} P(o_1, \dots, o_t,\, z_1, \dots, z_{t-1},\, z_t = j) = b_j(o_t)\max_{i}\bigl[\delta_{t-1}(i)\,a_{ij}\bigr]$$

**Terms:**
- $\delta_t(j)$: the probability of the most likely path ending in state $j$ at time $t$.
- $\psi_t(j) = \arg\max_i \delta_{t-1}(i)a_{ij}$: yesterday's state on this path; stored as a **back-pointer**.
- At the end $\arg\max_j \delta_T(j)$ is chosen and the path is built backwards by following the back-pointers.

This is a **dynamic programming** algorithm and rests on Bellman's principle of optimality: every part of the best path is itself optimal. So it is enough to store the best path ending in each state.

In the machine example: on day 2, $\delta_2(N) = \max(0.76 \times 0.9;\ 0.12 \times 0.2) \times 0.05 = 0.0342$ (from N), $\delta_2(A) = \max(0.76 \times 0.1;\ 0.12 \times 0.8) \times 0.4 = 0.0384$ (from A). On day 3, $\delta_3(N) = 0.00154$ and $\delta_3(A) = \max(0.0342 \times 0.1;\ 0.0384 \times 0.8) \times 0.4 = 0.01229$ (from A). Following the back-pointers, the most likely path is **A, A, A**.

There is an important subtlety here. If we label each day separately with its most likely state (the largest smoothed probability), we get **N, A, A**, because for day 1 $P(A \mid O) = 0.497 < 0.5$. But the probability of the path N, A, A is 0.00973, while that of A, A, A is 0.01229. The two methods answer different questions: smoothing maximizes the expected number of days labelled correctly, Viterbi maximizes the probability that the whole path is correct at once. The combination of daily labels may not even be a valid path; for example it may contain two consecutive states with zero transition probability.

**In short:** Viterbi is dynamic programming that replaces the sum in the forward algorithm with a maximum; it gives a single, consistent state path, and this path can differ from the individually most likely states of the days.

## A numerical problem: vanishing probabilities

Because $\alpha_t$ is multiplied by numbers smaller than one at every step, it shrinks exponentially. In the Python experiment the product of the densities of 1000 daily returns comes out exactly 0 on the computer; the sum of their logarithms is $-2164.6$. There are two fixes. In the forward-backward algorithm $\alpha_t$ is divided by its sum at every step (scaling); the divisors $c_t$ are stored and the log-likelihood is found as $\ln P(O) = \sum_t \ln c_t$. In Viterbi, since a maximum rather than a sum is taken, one works directly with logarithms: products become sums.

**In short:** in long sequences the probabilities round to zero; the forward-backward algorithm is scaled at every step and Viterbi works with logarithms.

## Baum-Welch: learning the parameters

In real problems $\pi$, $A$ and $B$ are unknown and must be learned from the observations alone. If the states were observed, it would be easy: the transition probability would be the number of transitions from $i$ to $j$ divided by all transitions out of $i$. Because the states are not observed, the **expectation-maximization** (EM) algorithm is used; for HMMs its special name is the **Baum-Welch algorithm**.

**E step:** the forward-backward algorithm is run with the current parameters, and for each period the state probabilities $\gamma_t(i)$ and the joint state probabilities of two consecutive periods are computed:

$$\xi_t(i, j) = P(z_t = i,\; z_{t+1} = j \mid O) = \frac{\alpha_t(i)\,a_{ij}\,b_j(o_{t+1})\,\beta_{t+1}(j)}{P(O)}$$

**Terms:**
- $\xi_t(i, j)$: the probability of being in state $i$ at time $t$ and in state $j$ at time $t+1$; one period's share of the "expected number of transitions".

**M step:** the parameters are re-estimated using expected counts instead of counts:

$$\hat a_{ij} = \frac{\sum_{t=1}^{T-1}\xi_t(i, j)}{\sum_{t=1}^{T-1}\gamma_t(i)}, \qquad \hat\mu_j = \frac{\sum_t \gamma_t(j)\, o_t}{\sum_t \gamma_t(j)}, \qquad \hat\sigma_j^2 = \frac{\sum_t \gamma_t(j)\,(o_t - \hat\mu_j)^2}{\sum_t \gamma_t(j)}$$

**Terms:**
- $\hat a_{ij}$: the expected number of transitions from $i$ to $j$ divided by the expected number of departures from $i$.
- $\hat\mu_j$, $\hat\sigma_j^2$: for normal emissions, a weighted mean and variance; each observation is weighted by its probability of being in state $j$.

The guarantee from the general theory of EM is that the log-likelihood does not decrease at any iteration. But the method converges only to a **local** maximum; the result can depend on the starting values. So it is run several times from different starts and the result with the highest likelihood is chosen. A second subtlety is **label switching**: state numbers carry no meaning, and in different runs "state 0" may once be the calm and once the turbulent regime. States should be named by sorting them on the estimated parameters (for example by variance).

The number of states $N$ must also be chosen from the data. The likelihood always increases with $N$, so a penalty such as BIC is needed. An HMM with $N$ states and one-dimensional normal emissions has $N(N-1) + (N-1) + 2N$ parameters.

**In short:** because the states are unknown, Baum-Welch is an EM algorithm that uses the expected counts from the forward-backward algorithm instead of real counts; it increases the likelihood at every step but can get stuck in a local optimum, so several starts are tried.

## Limitations and how to fix them

- **The geometric duration assumption.** A geometric time in a state means the most likely duration is always 1 period; many real regimes (the stage of a disease, a machine's maintenance cycle) do not behave like this. *How to fix it:* use **hidden semi-Markov models** (HSMM), which model the duration distribution separately, or split a state into several consecutive sub-states.
- **The first-order Markov assumption.** Today's state depends only on yesterday's. *How to fix it:* enlarge the state space (treat two days together as a state) or move to more flexible sequence models (CRFs, recurrent neural networks).
- **Observations independent given the state.** Returns can be autocorrelated within the same regime. *How to fix it:* make the emission an AR model (Markov-switching autoregression, Hamilton 1989).
- **Local optima and label switching.** *How to fix it:* several starts, reasonable starting values (for example from K-means), sorting states by a parameter.
- **Choosing the number of states.** *How to fix it:* choose it with BIC and check whether the states are interpretable; many small states are usually overfitting.

## Where do the sources differ?

| Topic | Speech recognition classics | Machine learning books | Finance literature (regime models) | Speech and bioinformatics applications |
|---|---|---|---|---|
| Framework | Three basic problems: probability computation, decoding, learning | A graphical model; presents the HMM in the same chapter as state space models, as the discrete and continuous-state counterparts | Markov-switching regression; states are economic regimes | States are phonemes or gene regions; the structure is usually fixed by domain knowledge |
| Decoding | Defines Viterbi and individually most likely states as separate criteria | Stresses that Viterbi gives the MAP path while smoothing maximizes daily accuracy | Reports filtered and smoothed regime probabilities | Mostly Viterbi, because a consistent sequence is needed |
| Learning | Baum-Welch and scaling in detail | Bayesian and spectral methods alongside EM | Maximum likelihood and EM | Direct counting if labelled data exist; otherwise Baum-Welch |
| Duration | Notes the geometric duration as a limitation | Suggests semi-Markov models | Computes expected regime duration from stay probabilities | Duration models are used often |

## Simulation: market regimes

<!-- sim -->

A few things worth trying:

- With the default settings (stay probabilities 0.98 and 0.95, volatility ratio 3), filtering labels 91.2% of the days correctly, while smoothing and Viterbi label 99.6% correctly. Filtering falls behind because it notices a regime change only after seeing a few large returns.
- Lower the volatility ratio to 1.2: the two regimes are very similar and accuracy drops to 52-55%, i.e. the level of a coin toss. No algorithm can extract information the data do not carry.
- Lower the stay probabilities to 0.7: regimes last 3.3 days on average. Viterbi's accuracy (72.4%) falls below smoothing's (77.6%), because fitting short regimes into a single consistent path loses probability at every switch.

## In Python

We ran three experiments: verifying the machine example with the forward algorithm, enumerating the eight paths one by one, Viterbi and smoothing; recovering the parameters with Baum-Welch on a 2000-day return series generated with known parameters, and detecting the regimes with Viterbi, smoothing, filtering and a simple volatility threshold; and finally choosing the number of states with BIC. We used the `hmmlearn` library for Baum-Welch.

```python
import warnings, itertools
import numpy as np, pandas as pd
from scipy.stats import norm
from hmmlearn.hmm import GaussianHMM
warnings.filterwarnings("ignore")
pd.set_option("display.width", 120)

# 1) Hand-worked example: machine state (N: normal, A: worn), observation: product good (0) or defective (1)
pi = np.array([0.8, 0.2]); A = np.array([[0.9, 0.1], [0.2, 0.8]]); B = np.array([[0.95, 0.05], [0.6, 0.4]])
o = [0, 1, 1]
al = [pi * B[:, o[0]]]
for t in o[1:]: al.append((al[-1] @ A) * B[:, t])
print("1) Forward variables α_t (N, A):", [a.round(5).tolist() for a in al], "  P(O) =", round(al[-1].sum(), 6))
print("   filtered probability P(state | first 3 observations):", (al[-1] / al[-1].sum()).round(4))
paths = {s: pi[s[0]] * B[s[0], o[0]] * np.prod([A[s[k - 1], s[k]] * B[s[k], o[k]] for k in (1, 2)])
       for s in itertools.product([0, 1], repeat=3)}
print("   probabilities of the 8 paths:", {"".join("NA"[i] for i in s): round(p, 6) for s, p in paths.items()})
print("   total:", round(sum(paths.values()), 6), "  most likely path:", "".join("NA"[i] for i in max(paths, key=paths.get)))
d = pi * B[:, o[0]]; back = []
for t in o[1:]:
    c = d[:, None] * A; back.append(c.argmax(0)); d = c.max(0) * B[:, t]
v = [int(d.argmax())]
for g in reversed(back): v.insert(0, int(g[v[0]]))
print("   Viterbi: δ_3 =", d.round(6), " path:", "".join("NA"[i] for i in v))
be = [np.ones(2)]
for t in reversed(o[1:]): be.insert(0, A @ (B[:, t] * be[0]))
gam = np.array([a * b for a, b in zip(al, be)]) / al[-1].sum()
print("   smoothed P(A) each day:", gam[:, 1].round(4), " → individually most likely states:", "".join("NA"[i] for i in gam.argmax(1)))

# 2) Market regimes: calm (σ = 0.8) and turbulent (σ = 2.5) daily returns, 2000 days
rng = np.random.default_rng(9); T = 2000
At = np.array([[0.98, 0.02], [0.05, 0.95]]); mu = np.array([0.05, -0.10]); sd = np.array([0.8, 2.5])
s = np.zeros(T, int)
for t in range(1, T): s[t] = rng.choice(2, p=At[s[t - 1]])
x = rng.normal(mu[s], sd[s]); X = x[:, None]
print("\n2) Raw product of probabilities (1000 days):", np.prod(norm.pdf(x[:1000], 0.05, 0.8)), "  sum of logs:", round(np.log(norm.pdf(x[:1000], 0.05, 0.8)).sum(), 1))
mods = [GaussianHMM(2, "diag", n_iter=200, random_state=k).fit(X) for k in range(6)]
print("   Baum-Welch log-likelihoods from 6 different starts:", [round(m.score(X), 2) for m in mods])
m = max(mods, key=lambda mm: mm.score(X)); o2 = np.argsort(m.covars_.ravel()); lab = np.argsort(o2)
print(pd.DataFrame({"true μ": mu, "estimated μ": m.means_.ravel()[o2].round(3), "true σ": sd,
                    "estimated σ": np.sqrt(m.covars_.ravel()[o2]).round(3)}, index=["calm", "turbulent"]).to_string())
At_hat = m.transmat_[np.ix_(o2, o2)]
print("   estimated transition matrix:", At_hat.round(3).tolist(), "  expected durations (days):", (1 / (1 - np.diag(At_hat))).round(1), " true: [50. 20.]")
# Decoding: Viterbi, smoothing, filtering (past only) and a 20-day volatility threshold
em = norm.pdf(x[:, None], m.means_.ravel(), np.sqrt(m.covars_.ravel())); f = np.zeros((T, 2)); a = m.startprob_ * em[0]; f[0] = a / a.sum()
for t in range(1, T): a = (f[t - 1] @ m.transmat_) * em[t]; f[t] = a / a.sum()
methods = {"Viterbi": lab[m.predict(X)], "smoothing": lab[m.predict_proba(X).argmax(1)], "filtering": lab[f.argmax(1)],
          "20-day σ > 1.6": (pd.Series(x).rolling(20).std().fillna(0) > 1.6).astype(int).values}
sw = [t for t in range(1, T) if s[t] == 1 and s[t - 1] == 0]
rows = []
for name, k in methods.items():
    lag = [next((j for j in range(60) if t + j < T and k[t + j] == 1), 60) for t in sw]
    rows.append([name, round((k[20:] == s[20:]).mean(), 3), int(np.median(lag)), int(((k == 1) & (s == 0)).sum())])
print(pd.DataFrame(rows, columns=["method", "accuracy", "delay in catching a switch (median days)", "false alarm days"]).to_string(index=False))

# 3) Choosing the number of states: BIC
bic = []
for n in range(1, 5):
    b = max((GaussianHMM(n, "diag", n_iter=200, random_state=k).fit(X) for k in range(4)), key=lambda mm: mm.score(X))
    p = n * (n - 1) + (n - 1) + 2 * n          # transition + start + means + variances
    bic.append([n, p, round(b.score(X), 1), round(-2 * b.score(X) + p * np.log(T), 1)])
print("\n3) Choosing the number of states")
print(pd.DataFrame(bic, columns=["states", "parameters", "log-likelihood", "BIC"]).to_string(index=False))
```

Output:

```
1) Forward variables α_t (N, A): [[0.76, 0.12], [0.0354, 0.0688], [0.00228, 0.02343]]   P(O) = 0.025713
   filtered probability P(state | first 3 observations): [0.0887 0.9113]
   probabilities of the 8 paths: {'NNN': np.float64(0.001539), 'NNA': np.float64(0.001368), 'NAN': np.float64(0.000304), 'NAA': np.float64(0.009728), 'ANN': np.float64(5.4e-05), 'ANA': np.float64(4.8e-05), 'AAN': np.float64(0.000384), 'AAA': np.float64(0.012288)}
   total: 0.025713   most likely path: AAA
   Viterbi: δ_3 = [0.001539 0.012288]  path: AAA
   smoothed P(A) each day: [0.4968 0.883  0.9113]  → individually most likely states: NAA

2) Raw product of probabilities (1000 days): 0.0   sum of logs: -2164.6
   Baum-Welch log-likelihoods from 6 different starts: [-3244.86, -3244.86, -3244.86, -3244.86, -3244.86, -3244.86]
           true μ  estimated μ  true σ  estimated σ
calm         0.05        0.035     0.8        0.846
turbulent   -0.10       -0.057     2.5        2.376
   estimated transition matrix: [[0.982, 0.018], [0.041, 0.959]]   expected durations (days): [55.4 24.2]  true: [50. 20.]
        method  accuracy  delay in catching a switch (median days)  false alarm days
       Viterbi     0.952                                         1                25
     smoothing     0.962                                         0                19
     filtering     0.934                                         1                62
20-day σ > 1.6     0.832                                         8               180

3) Choosing the number of states
 states  parameters  log-likelihood    BIC
      1           2         -3617.2 7249.7
      2           7         -3244.9 6542.9
      3          14         -3244.0 6594.4
      4          23         -3237.7 6650.2
```

What the results show:

- **The hand calculations are confirmed and the two decoding methods differ.** The forward algorithm gives $P(O) = 0.025713$; the sum of the eight paths' probabilities is the same. The Viterbi path is A, A, A (probability 0.012288); labelling the days one by one gives N, A, A (probability 0.009728).
- **The product of probabilities rounds to zero.** The product of 1000 days of densities comes out 0; working with logarithms causes no problem.
- **Baum-Welch gets close to the true parameters.** All six starts converge to the same likelihood ($-3244.86$). The estimated volatilities are 0.846 and 2.376 (true 0.8 and 2.5); the expected regime durations are 55.4 and 24.2 days (true 50 and 20). The means are estimated less well, because the mean daily return is very small relative to its volatility.
- **The model is much better than a simple threshold rule.** Smoothing has an accuracy of 0.962 and Viterbi 0.952; even filtering, which uses only the past, reaches 0.934 and catches switches with a median delay of 1 day. The 20-day volatility threshold gives 0.832 accuracy, an 8-day delay and 180 false alarm days.
- **BIC picks the right number of states.** Two states give the smallest BIC (6542.9). With three states the likelihood hardly rises ($-3244.0$); with four it rises by 7 units but needs 16 extra parameters.

## Common problems and how to fix them

**The meaning of the states changes from run to run.** EM numbers the states arbitrarily (label switching). *How to fix it:* sort and name the states by their estimated mean or variance; use meanings, not numbers, when reporting results.

**Different starts give different results.** Baum-Welch converges to a local optimum. *How to fix it:* try several random starts and choose the highest log-likelihood; give starting values from a simple clustering such as K-means.

**The model finds very short, jittery regimes.** If the emissions do not separate well, or there are too many states, the model takes noise for regimes. *How to fix it:* choose the number of states with BIC; put a prior on the transition matrix that keeps the stay probabilities large, or apply a threshold to the smoothed probabilities.

**Past regimes change later.** Smoothed probabilities and the Viterbi path change retroactively as new data arrive. *How to fix it:* use only filtered probabilities in real-time decisions and in backtests; keep smoothing for historical analysis. Otherwise future information leaks in.

**The log-likelihood comes out as NaN or infinite.** The probabilities have rounded to zero, or a state's variance has collapsed to zero. *How to fix it:* use the scaled forward-backward algorithm or compute in log space; put a lower bound on the variances.

## Test yourself

<details><summary>1. A 3-state HMM has 50 observations. Compare the number of possible state paths with the number of operations of the forward algorithm.</summary>

The number of paths is $3^{50} \approx 7 \times 10^{23}$. Because the forward algorithm does $N$ additions for each state in each period, it needs about $N^2 T = 9 \times 50 = 450$ multiply-add operations. The difference comes from the Markov assumption, which lets the past be summarized in a single number ($\alpha_t(j)$) for each state.
</details>

<details><summary>2. Why can the Viterbi path differ from each day's individually most likely state?</summary>

Viterbi maximizes the joint probability of the whole path; individual labelling maximizes each day's marginal probability separately. In the machine example $P(A \mid O) = 0.497$ for day 1, so individual labelling says N, but the probability of the path N, A, A (0.00973) is smaller than that of A, A, A (0.01229). Combining individual labels can even produce a path that can never occur because it contains a transition with zero probability.
</details>

<details><summary>3. If the probability of staying in a regime is 0.95, how long does the regime last on average?</summary>

The time in the regime follows a geometric distribution with mean $1/(1 - a_{ii}) = 1/0.05 = 20$ periods. The same model also says the most likely duration is 1 period; if real durations are not like this, a hidden semi-Markov model is needed.
</details>

<details><summary>4. What do the ξ and γ computed in the E step of Baum-Welch stand in for?</summary>

If the states were observed, we would estimate the transition probabilities as the number of transitions from $i$ to $j$ divided by the number of times in $i$. Because the states are not observed, the expected values of these counts are used: $\sum_t \xi_t(i,j)$ is the expected number of transitions and $\sum_t \gamma_t(i)$ is the expected number of times in state $i$.
</details>

<details><summary>5. Why is it wrong to determine regimes with smoothed probabilities in the backtest of an investment strategy?</summary>

The smoothed probability $\gamma_t$ also uses observations after time $t$. Someone trading on that day could not have had this information; the test is then done with future information and the performance is exaggerated. In real-time decisions only filtered probabilities (the normalized $\alpha_t$) should be used.
</details>

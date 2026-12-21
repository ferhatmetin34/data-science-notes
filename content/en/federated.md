## Why this topic exists

Three banks want to build a shared **fraud model**. Each bank has its own customers and its own fraud examples; together they would see far more fraud patterns. But they cannot pool their data: sending customer data to another bank or to a shared server runs into data protection law (GDPR and similar) and banking secrecy rules. The same situation shows up elsewhere:

- **Hospitals:** a tumor detection model needs images from ten hospitals, but patient data cannot leave the hospital.
- **Phones:** a keyboard app wants to improve its "next word" prediction with what millions of users type, but does not want to collect users' messages on a server.

**Federated learning** (FL) answers like this: **don't bring the data to the model, bring the model to the data.** Each participant (client) trains the model on its own data and sends only a **model update** (weights or gradients) to the server, which combines them into a new shared model. The data never leaves its place.

> **In real life:** Google has trained the next-word prediction model of its Android keyboard, Gboard, with federated learning since 2017: the model is trained on phones, while the phone is charging and on Wi-Fi, and only updates go to the server. The term "federated learning" and the FedAvg algorithm come from Google's 2017 paper (McMahan et al.).

## How one round works: FedAvg

**FedAvg** (Federated Averaging) is the most basic FL algorithm. Each **round** (communication round) goes like this:

1. The server sends the global model $w$ to every bank.
2. Each bank $k$ trains the model for $E$ epochs on its own data and gets new weights $w_k$.
3. The banks send $w_k$ to the server.
4. The server takes a **data-size-weighted average**:

$$w \leftarrow \sum_k \frac{n_k}{n}\, w_k$$

Here $n_k$ is the bank's number of examples and $n$ the total. The big bank has more say, because in centralized training its data would also make up a bigger part of the loss.

### Worked example: three banks, one parameter

To see the intuition, shrink the model to a single number: $w$ (say, the weight of "night-time transaction" in a fraud score). Each bank's best $w$ on its own data is different:

| Bank | Examples $n_k$ | Share $n_k/n$ | Its own best $w$ |
|---|---|---|---|
| A | 100 | 0.1 | 2.0 |
| B | 300 | 0.3 | 3.0 |
| C | 600 | 0.6 | 2.5 |

Let each bank's loss be $L_k(w) = (w - w_k^*)^2$. With all the data in one place, the best model would be the weighted average of the banks' own bests: $0.1 \times 2.0 + 0.3 \times 3.0 + 0.6 \times 2.5 = 0.2 + 0.9 + 1.5 = $ **2.6**. Let's see whether FedAvg gets there.

**Learning rate 0.25, one local step per round ($E=1$).** The gradient is $2(w - w_k^*)$, the step is $w - 0.25 \cdot 2(w - w_k^*)$: each step closes **half** the distance to the bank's own best. Start at $w = 0$.

| Round | Global $w$ (start) | A's result | B's result | C's result | New global $w$ |
|---|---|---|---|---|---|
| 1 | 0 | 1.0 | 1.5 | 1.25 | $0.1 \cdot 1.0 + 0.3 \cdot 1.5 + 0.6 \cdot 1.25 = $ **1.30** |
| 2 | 1.30 | 1.65 | 2.15 | 1.90 | **1.95** |
| 3 | 1.95 | 1.975 | 2.475 | 2.225 | **2.275** |

The distance to the target (2.6) halves every round: 2.6 → 1.3 → 0.65 → 0.325. The global model converges to 2.6 and no bank sent its data; each sent a single number.

### Local epochs: saving communication

With $E = 1$, FedAvg is exactly centralized gradient descent, but every step needs a communication round. In a real model each round means, say, 100 MB of weights travelling to 1,000 phones and back; communication is far more expensive than computation.

The fix: take **several local steps** per round. Same example with $E = 3$: each bank closes $1 - 0.5^3 = 0.875$ of the distance in one round.

- Round 1: A → 1.75, B → 2.625, C → 2.1875. Average: $0.175 + 0.7875 + 1.3125 = $ **2.275**.

Where $E = 1$ needed 3 rounds, $E = 3$ needs **one**. In this example local steps have no side effect, because the three banks' losses have the same shape. Real life is not like that.

## Non-IID data: the real difficulty

In centralized training the data is shuffled and every mini-batch represents all of it (IID: independent and identically distributed). In FL each client's data comes from **its own world**:

| Kind of non-IID | Example |
|---|---|
| **Label skew** | Fraud rate 3% at a bank in a tourist region, 0.3% at another |
| **Feature skew** | One bank's customers are young and digital, another's older and branch-based |
| **Quantity skew** | 10 million transactions at one bank, 50 thousand at another |
| **Concept shift** | The same pattern means different things: a foreign transaction at 3 a.m. is fraud at one bank, normal at another that serves airline staff |
| **On phones** | Every user writes in their own language about their own topics; a phone holds only a few hundred sentences |

### Worked example: client drift

Two hospitals of equal size. A one-parameter model and losses of different **shape**:

- Hospital 1: $L_1(w) = \tfrac12 (w - 0)^2$. Its own best is 0; the loss curve is flat.
- Hospital 2: $L_2(w) = \tfrac92 (w - 4)^2$. Its own best is 4; the loss curve is **9 times steeper** (its data pins the parameter down much more precisely).

**Centralized best model:** the derivative of the joint loss is $\tfrac12\big(w + 9(w - 4)\big) = 0$ → $10w = 36$ → $w^* = $ **3.6**. The hospital with the steep loss pulls the model toward itself.

**FedAvg with many local steps:** as each hospital keeps training on its own data, it reaches its own best: Hospital 1 → 0, Hospital 2 → 4. Average: $(0 + 4)/2 = $ **2**. Next round both go to 0 and 4 again; the global model is stuck at 2. Error: $3.6 - 2 = 1.6$.

**FedAvg with $E = 1$, learning rate 0.1:** start at $w = 2$.
- Hospital 1: $2 - 0.1 \cdot 2 = 1.8$
- Hospital 2: $2 - 0.1 \cdot 9 \cdot (2 - 4) = 3.8$
- Average: **2.8**. One more round: Hospital 1 → 2.52, Hospital 2 → 3.88, average **3.2**. The global model moves toward 3.6.

This is called **client drift**: the more local steps, the further each client "drifts" toward its own best, and the average of the clients' bests is not the global best. The gap appears when the loss curves have different **shapes**, and it grows with how non-IID the data is. It comes with a trade-off: larger $E$ means fewer rounds (less communication) but more drift.

### Fixes for client drift

- **Smaller $E$ and learning rate:** simple, but the number of rounds grows.
- **FedProx:** add a penalty for moving away from the global model to each client's loss: $L_k(w) + \tfrac{\mu}{2}\lVert w - w_{\text{global}}\rVert^2$. Like a spring: as the client heads for its own best, the spring pulls it back toward the global model. $\mu = 0$ is FedAvg; as $\mu$ grows drift shrinks but progress slows.
- **SCAFFOLD:** each client estimates how far its gradient deviates from the global gradient (a control variate) and subtracts that deviation during local steps. It removes drift almost entirely, at the cost of sending twice as much.
- **Personalization:** perhaps one global model is not the right target anyway. Starting from the global model and fine-tuning it a little at each client (or keeping the model's last layer client-specific, FedPer) uses both the shared patterns and the local differences.
- **Clustered FL:** group similar clients and give each group its own model.

## Simulation: drift and communication

The three banks' losses live in a two-dimensional parameter space. Try:

- **E = 1:** the global model reaches the star (the centralized best) but needs more rounds.
- **Raise E to 20-50:** fewer rounds, but the purple ring (where FedAvg ends up) moves away from the star: client drift.
- **Raise FedProx μ:** the purple ring moves back toward the star, and the number of rounds grows again.
- **Set the non-IID degree to 0:** all banks are the same; the drift disappears.

<!-- sim -->

## Kinds of FL

| | Cross-device | Cross-silo |
|---|---|---|
| Clients | Millions of phones, watches, IoT devices | 2-100 organizations: banks, hospitals |
| Data per client | Little (a few hundred examples) | A lot (millions of records) |
| Availability | Only a small part online each round (charging, on Wi-Fi) | Always online |
| Each round | A few thousand randomly sampled clients | All clients |
| Typical problem | Communication, dropped devices (stragglers) | Non-IID data, trust, legal agreements |

**Horizontal vs vertical FL:**

- **Horizontal FL:** clients have **the same features** for **different customers**. Two banks in different cities: same columns, different rows. FedAvg is built for this case.
- **Vertical FL:** clients have **the same customers** with **different features**. A bank (income, credit history) and an e-commerce company (shopping behaviour) want to build a credit model together for the same people: same rows, different columns. First the shared customers are found without revealing identities (private set intersection); then the model is split, each side computes a sub-model on its own columns and only intermediate outputs are shared (split learning).

## FL is not private by itself

"The data never leaves" is true, but the **updates** that are sent carry information too.

### Worked example: one customer's gradient is the customer

A client has a single customer, the model is $\hat y = w_1 x_1 + w_2 x_2 + b$ and the loss $(\hat y - y)^2$. Customer: $x = (3, 5)$, $y = 10$. Model: $w = (1, 1)$, $b = 0$.

- Prediction: $\hat y = 3 + 5 = 8$, error $e = \hat y - y = -2$.
- Gradients: $\partial L/\partial w = 2e\,x = (-12, -20)$, $\partial L/\partial b = 2e = -4$.

The server sees these three numbers. Dividing $\partial L/\partial w$ by $\partial L/\partial b$: $(-12, -20) / (-4) = $ **(3, 5)**. The customer's features are recovered exactly. With big models and batches it is not this easy, but **gradient inversion** attacks can reconstruct images and text from gradients to a surprising degree. **Membership inference** attacks can also guess whether a particular person is in a client's data.

### Secure aggregation: the server sees only the sum

The server does not need the individual updates, only their sum. **Secure aggregation** hides the clients' updates behind random masks that cancel each other out.

**Worked example:** the updates of A, B and C are 2, 3 and 5. Each pair of clients secretly agrees on a shared random number: $r_{AB} = 7$, $r_{AC} = -4$, $r_{BC} = 10$. Rule: the member of the pair that comes first alphabetically adds the mask, the other subtracts it.

- A sends: $2 + r_{AB} + r_{AC} = 2 + 7 - 4 = $ **5**
- B sends: $3 - r_{AB} + r_{BC} = 3 - 7 + 10 = $ **6**
- C sends: $5 - r_{AC} - r_{BC} = 5 + 4 - 10 = $ **−1**

The server sees 5, 6 and −1; none of them is a real value. But the sum is $5 + 6 - 1 = 10 = 2 + 3 + 5$: the masks cancelled. Real protocols also handle how to recover the masks if a client drops out mid-round.

### Differential privacy

Secure aggregation hides things from the server, but the **final model** may still have memorized training data. The fix is to clip each client's update and add calibrated noise (DP-FedAvg), so that no single person's data can noticeably change the final model. Details: [Differential privacy](#differential-privacy).

### Malicious clients

A client can corrupt the model by sending fake updates (**model poisoning**) or plant a hidden backdoor that gives a wrong output on a specific input. A weighted average is very fragile against this.

**Example:** four clients send updates 2.4, 2.6, 2.5 and 50. Mean: $57.5 / 4 = $ **14.4**. A single client moved the model six times further away. The **median** is $(2.5 + 2.6)/2 = $ **2.55**. That is why robust aggregation methods (coordinate-wise median, trimmed mean, Krum) are used, at the cost of possibly suppressing legitimate differences in non-IID data too.

## Problems and fixes

| Problem | Symptom | Fix |
|---|---|---|
| Client drift (non-IID) | Global model worse than centralized; more local epochs make it worse | Small $E$, FedProx, SCAFFOLD, personalization |
| Communication cost | Rounds are very long, devices complain about data usage | More local epochs, compressing updates (quantization, sparsification), sampling clients each round |
| Dropped / slow clients | Each round waits for the slowest client | Asynchronous FL, timeouts, partial participation |
| Data leaking through gradients | Gradient inversion, membership inference | Secure aggregation, differential privacy, large local batches |
| Malicious client | Model suddenly breaks, or a backdoor appears | Robust aggregation, update norm limits, anomaly detection |
| Evaluation | No central test set | Each client measures on its own test set, the server aggregates weighted metrics; also look at performance gaps between clients (fairness) |
| Different feature definitions | "Active customer" means 30 days at one bank, 90 at another | Agree on a shared feature dictionary, schema and preprocessing before the rounds |

## Where it shows up in ML

- **Mobile keyboards and voice assistants:** next-word prediction, the "Hey Google / Siri" wake word.
- **Healthcare:** medical imaging models across hospitals (tumor segmentation, chest X-rays).
- **Finance:** fraud and anti-money-laundering (AML) models across banks; a fraud pattern seen by one bank is learned by the others' models too.
- **IoT and industry:** predictive maintenance from factory machines, driving data from vehicles.
- **Advertising and recommendations (vertical FL):** combining different companies' features about the same users.

## Python

```python
import numpy as np

rng = np.random.default_rng(0)

def make_client(n, shift, fraud_rate):
    # feature skew (shift) + label skew (fraud_rate)
    y = (rng.uniform(size=n) < fraud_rate).astype(float)
    X = rng.normal(0, 1, (n, 3)) + shift + 1.5 * y[:, None] * np.array([1.0, -0.5, 0.8])
    return np.column_stack([X, np.ones(n)]), y

clients = [make_client(2000, 0.0, 0.02),    # bank A: little fraud
           make_client(6000, 1.0, 0.10),    # bank B: different customers, lots of fraud
           make_client(12000, -0.5, 0.05)]  # bank C: the biggest
sig = lambda z: 1 / (1 + np.exp(-z))

def local_train(w, X, y, epochs, lr=0.1, batch=64, mu=0.0):
    w0, w = w.copy(), w.copy()
    for _ in range(epochs):
        idx = rng.permutation(len(y))
        for s in range(0, len(y), batch):
            b = idx[s:s + batch]
            grad = X[b].T @ (sig(X[b] @ w) - y[b]) / len(b) + mu * (w - w0)   # mu > 0: FedProx
            w -= lr * grad
    return w

def fedavg(rounds=30, epochs=1, mu=0.0):
    w = np.zeros(4)
    n = np.array([len(y) for _, y in clients])
    for r in range(rounds):
        local = [local_train(w, X, y, epochs, mu=mu) for X, y in clients]   # at each bank, in parallel
        w = sum(nk * wk for nk, wk in zip(n, local)) / n.sum()              # server: weighted average
    return w

def logloss(w):
    X = np.vstack([c[0] for c in clients]); y = np.concatenate([c[1] for c in clients])
    p = np.clip(sig(X @ w), 1e-9, 1 - 1e-9)
    return -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))

# Reference: all the data in one place (what cannot be done in reality)
Xall = np.vstack([c[0] for c in clients]); yall = np.concatenate([c[1] for c in clients])
w_central = local_train(np.zeros(4), Xall, yall, epochs=30)
print("centralized", round(logloss(w_central), 4))              # ~0.138
for E in [1, 5, 20]:
    print(f"FedAvg E={E}", round(logloss(fedavg(epochs=E)), 4))  # client drift grows with E: ~0.144 → ~0.152
print("FedProx E=20", round(logloss(fedavg(epochs=20, mu=0.5)), 4))
```

Ready-made frameworks for a real system: **Flower** (`flwr`, framework-agnostic, the most widely used), **TensorFlow Federated**, **NVIDIA FLARE** (common in healthcare), **FATE** (vertical FL, finance), **PySyft**. In Flower a client implements `fit` (train on its own data, return the weights) and `evaluate`; on the server side strategies such as `FedAvg` and `FedProx` are built in.

## Common mistakes

- **Thinking "the data isn't shared, so privacy is solved":** updates leak information too. Consider secure aggregation and differential privacy.
- **Taking a plain average:** counting a client with 100 examples the same as one with a million. FedAvg weights by $n_k$.
- **Designing under an IID assumption:** splitting data at random in a simulation and getting great results, then disappointment with real non-IID clients.
- **Raising local epochs blindly:** communication drops but drift grows; $E$ is a hyperparameter.
- **Forgetting preprocessing:** if the mean and standard deviation for normalization are computed separately at each client, features end up on different scales. Global statistics should be computed federatedly too (from sums).
- **Settling for a single global metric:** the average can look good while the model is very poor for a small client. Report metrics per client.

## Test yourself

<details><summary><b>1. Two clients: A has 200 examples and $w_A = 1.0$ after local training; B has 800 examples and $w_B = 2.0$. What is FedAvg's new global model? What would a plain average give?</b></summary>

FedAvg: $\frac{200}{1000} \cdot 1.0 + \frac{800}{1000} \cdot 2.0 = 0.2 + 1.6 = $ **1.8**. Plain average: $(1.0 + 2.0)/2 = 1.5$. With all the data in one place, B's data would make up 80% of the loss; FedAvg reflects that.
</details>

<details><summary><b>2. A team moved from $E = 1$ to $E = 20$ and saw training finish in 15 times fewer rounds, but accuracy dropped 4 points. What is happening, and what do you suggest?</b></summary>

**Client drift.** The data is non-IID; over 20 epochs each client drifts toward its own best, and their average stays away from the global best. Suggestions: lower $E$ to something in between (say 3-5) and plot the number of rounds and accuracy together; add $\mu$ with FedProx; try SCAFFOLD; if the clients really are very different, consider personalization (global model + local fine-tuning).
</details>

<details><summary><b>3. Secure aggregation: the clients' updates are 4, −1 and 6. The masks are $r_{AB} = 3$, $r_{AC} = 8$, $r_{BC} = -5$ (A adds; B subtracts $r_{AB}$ and adds $r_{BC}$; C subtracts both). What does the server see, and what is the sum?</b></summary>

- A: $4 + 3 + 8 = 15$
- B: $-1 - 3 + (-5) = -9$
- C: $6 - 8 - (-5) = 3$

The server sees 15, −9 and 3. Sum: $15 - 9 + 3 = $ **9** $= 4 - 1 + 6$. The individual values stayed hidden and the sum is correct.
</details>

<details><summary><b>4. A client has a single customer. The model is $\hat y = w x + b$ with loss $(\hat y - y)^2$. The server sees the gradients $\partial L / \partial w = 24$, $\partial L / \partial b = 6$. What is the customer's $x$?</b></summary>

$\partial L/\partial w = 2e\,x$ and $\partial L/\partial b = 2e$. The ratio: $x = 24 / 6 = $ **4**. A single example's gradient gives the example away. That is why clients train with large batches, updates are summed with secure aggregation, and differential privacy is added when needed.
</details>

<details><summary><b>5. A bank and an e-commerce company want to build a shared credit risk model for the same customers. The bank has income and credit history, the e-commerce company has shopping behaviour. Which kind of FL fits, and what is the first step?</b></summary>

**Vertical FL:** the same customers (rows), different features (columns). The first step is to find the customers the two sides share without revealing identities to each other (private set intersection). Then the model is split in two; each side computes an intermediate representation from its own columns, and only these intermediate outputs (and the gradients flowing back) are shared. FedAvg cannot be applied directly here, because the two sides are not training the same parameters of the same model.
</details>

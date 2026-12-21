## Why this topic exists

In real problems many uncertain variables affect each other. Whether a card transaction is fraud depends on where the customer is, where the transaction was made and whether the customer disputes it. Keeping probabilities for every combination of these variables quickly becomes impossible: the joint distribution of 30 yes/no variables needs $2^{30} - 1$, more than a billion, numbers. **Probabilistic graphical models** show the dependency structure among variables with a graph and split the joint distribution into small, local pieces. Every missing link in the graph is a **conditional independence** assumption and makes the model smaller.

There are two large families. A **Bayesian network** uses a directed graph, and the arrows are usually read as "direct influence"; it is used in diagnosis, risk assessment and decision support systems built with expert knowledge. A **conditional random field (CRF)** uses an undirected graph and models the probability of a label sequence given an input sequence; it is used in sequence labelling problems such as named entity recognition (NER) in text. This page compares the two families in terms of theory, interpretation and use.

**In short:** graphical models show the dependency structure with a graph and split large joint distributions into small local pieces; a Bayesian network is directed, a CRF undirected and conditional.

## Bayesian network: structure and factorisation

A **Bayesian network** is a model made of a directed acyclic graph (DAG), whose nodes are random variables and whose arrows are direct dependencies, together with a conditional probability table (CPT) for each node given its parents. The joint distribution is the product of each variable's probability conditional only on its parents:

$$P(x_1, \ldots, x_n) = \prod_{i=1}^{n} P\big(x_i \mid \text{pa}(x_i)\big)$$

**Terms:**
- $\text{pa}(x_i)$: the parents of $x_i$, that is, the nodes that send arrows to it.
- $P(x_i \mid \text{pa}(x_i))$: the node's CPT; one probability for each combination of its parents' values.
- For a node with no parents this is just its prior probability.

### Example network: fraud detection

Throughout this page we use a network of four yes/no variables:

```mermaid
flowchart TD
  S["S: customer abroad<br/>P = 0.05"] --> Y["Y: foreign transaction"]
  F["F: card fraud<br/>P = 0.01"] --> Y
  F --> A["A: customer dispute"]
```

| S | F | P(Y = yes ∣ S, F) |
|---|---|---|
| yes | yes | 0.95 |
| yes | no | 0.90 |
| no | yes | 0.70 |
| no | no | 0.01 |

The probability of a dispute is 0.80 with fraud and 0.02 without. The full joint distribution of four variables needs 15 numbers; this network defines the same distribution with 1 + 1 + 4 + 2 = 8. The saving grows exponentially with the number of variables: a 30-node network where each node has at most 2 parents needs at most 120 numbers.

**In short:** a Bayesian network factorises the joint distribution as "each variable, given its parents"; the number of parameters is no longer exponential.

## Inference by hand: enumeration

**Inference** is computing the probability of some variables when others are observed. A foreign transaction was observed (Y = yes); what is the probability that it is fraud? The simplest route is **enumeration**: sum the joint probabilities of all combinations consistent with the evidence and take the ratio. A is irrelevant to the query and sums out (its probabilities over its two values add up to 1), leaving the four combinations of S and F:

| S | F | P(S) | P(F) | P(Y = yes ∣ S, F) | Product |
|---|---|---|---|---|---|
| no | no | 0.95 | 0.99 | 0.01 | 0.009405 |
| no | **yes** | 0.95 | 0.01 | 0.70 | **0.006650** |
| yes | no | 0.05 | 0.99 | 0.90 | 0.044550 |
| yes | **yes** | 0.05 | 0.01 | 0.95 | **0.000475** |

$P(F = \text{yes} \mid Y = \text{yes})$ is the sum of the bold rows divided by the sum of all rows: $(0.006650 + 0.000475) / 0.061080 = 0.1167$. A foreign transaction raises the fraud probability from 1% to 11.7%; but the most likely explanation of the transaction is still that the customer is abroad (the third row contributes most).

Different evidence on the same network gives very different results:

| Evidence | P(fraud ∣ evidence) |
|---|---|
| No evidence | 0.0100 |
| Foreign transaction | 0.1167 |
| Foreign transaction + customer abroad | 0.0105 |
| Foreign transaction + customer at home | 0.4142 |
| Foreign transaction + dispute | 0.8408 |
| Dispute only | 0.2878 |

The third row shows **explaining away**: once another strong explanation of the foreign transaction is observed (the customer really is abroad), the fraud explanation is no longer needed and the probability drops almost to its prior (0.0105). In the fourth row, when that explanation disappears, the probability jumps to 0.41.

Enumeration grows exponentially with the number of variables. **Variable elimination** orders the summations cleverly and reuses intermediate results; on tree-shaped networks **belief propagation** (Pearl, 1988) gives the exact result in linear time; on general networks the **junction tree** algorithm is used. Exact inference on general networks is NP-hard, so on large networks approximate inference is done with sampling methods such as **likelihood weighting** or **Gibbs sampling**.

**In short:** inference sums and divides the probabilities of combinations consistent with the evidence; the same evidence can give very different results depending on other variables' values (explaining away).

## Conditional independence and d-separation

A Bayesian network's graph lets you read directly which variables are independent given which evidence. All cases derive from three basic structures:

| Structure | Graph | Middle node not observed | Middle node observed |
|---|---|---|---|
| Chain | A → B → C | A and C dependent | A and C independent |
| Fork | A ← B → C | A and C dependent (common cause) | A and C independent |
| Collider | A → B ← C | A and C **independent** | A and C **dependent** (explaining away) |

The collider is the only counter-intuitive case: when the common effect of two independent causes is observed, the causes become dependent. In the example network, S and F are independent at first, but once Y is observed, learning one changes the probability of the other. **d-separation** generalises these three rules to long paths: if all paths between two variables are "blocked" by the evidence, the variables are conditionally independent. When a node's **Markov blanket** (its parents, its children and its children's other parents) is known, the node is independent of the rest of the network.

This structure is the same as the DAGs on the [causal inference](#nedensellik) page; the difference is whether the arrows carry a causal meaning. If a Bayesian network encodes only conditional independences, the direction of the arrows does not by itself prove causation: A → B and B → A can represent the same independences.

**In short:** in a chain or fork, observing the middle node blocks the dependency, while in a collider it creates one; d-separation reads conditional independence from the graph with these rules.

## Learning parameters and structure

If the network's structure is known, the CPTs are learned from data by counting: $P(Y = 1 \mid S = 0, F = 1)$ is the share of records with S = 0 and F = 1 that have Y = 1. For rare combinations the counts stay small, so they are smoothed with a Dirichlet prior (Laplace smoothing). If data is missing, the EM algorithm is used ([GMM and EM](#gmm)).

Learning the structure itself from data is much harder. **Score-based** methods search with hill climbing for the graph that best fits a score such as BIC. **Constraint-based** methods (e.g. the PC algorithm) add and remove arrows using conditional independence tests. Both can only pin the graph down to an **equivalence class** of graphs that encode the same independences; the direction of some arrows cannot be inferred from data. In practice the structure is usually built with expert knowledge and the parameters learned from data.

Two well-known models are in fact Bayesian networks. [Naive Bayes](#naive-bayes) is a network with arrows from the class node to all features and no arrows between features. A [hidden Markov model](#hmm) is a network repeated over time (a dynamic Bayesian network): at each step the hidden state sends arrows to the next hidden state and to that step's observation.

**In short:** if the structure is known, parameters are learned by counting; learning the structure is hard and cannot fully determine arrow directions; naive Bayes and the HMM are Bayesian networks.

## Conditional random field (CRF)

Bayesian networks and HMMs are **generative** models: they model the joint distribution of input $x$ and output $y$, $P(x, y)$. In sequence labelling, however, $x$ (the words) is always observed; the goal is only $P(y \mid x)$. Modelling $P(x)$ makes it hard to use rich, interdependent features (the word starting with a capital letter, the previous and next words, a suffix), because the joint distribution of these features must also be modelled.

A **conditional random field** (Lafferty, McCallum and Pereira, 2001) is a **discriminative** graphical model that directly models the conditional probability of the label sequence given the input sequence. In its most common form, the **linear-chain CRF**, each label depends only on the previous label and on the whole input:

$$P(y \mid x) = \frac{1}{Z(x)} \exp\left(\sum_{t=1}^{T} \sum_{k} \lambda_k\, f_k(y_{t-1}, y_t, x, t)\right)$$

**Terms:**
- $f_k(y_{t-1}, y_t, x, t)$: feature functions. There are two kinds: **transition features** (e.g. "the previous label is O and this label is I") and **observation features** (e.g. "this word starts with a capital letter and the label is B").
- $\lambda_k$: the learned weight of each feature; a positive weight makes that situation more likely.
- $Z(x)$: the normalising constant (partition function); the sum over all possible label sequences. In the linear-chain structure it is computed efficiently with the forward-backward algorithm.
- $T$: the length of the sequence.

In training the log-likelihood is concave, so there is a single global optimum, found with methods such as L-BFGS. At prediction time the most likely label sequence is found with the **Viterbi** algorithm. The CRF is the discriminative counterpart of the HMM, just as logistic regression is the discriminative counterpart of naive Bayes:

| | A single label | A label sequence |
|---|---|---|
| Generative, $P(x, y)$ | Naive Bayes | Hidden Markov model (HMM) |
| Discriminative, $P(y \mid x)$ | Logistic regression | Linear-chain CRF |

What sets a CRF apart from classifying each token separately is that it uses **dependencies between labels**. In BIO labelling (B: beginning of an entity, I: inside, O: outside), "I" following "O" is invalid; separate classification does not know this, while a CRF learns it through transition weights. In the experiment below, token-by-token classification produces 139 invalid transitions in 300 sentences, while the CRF produces only 8. Today in NER models a CRF is usually added as the final layer on top of a BiLSTM or transformer (BiLSTM-CRF).

**In short:** a CRF is a discriminative model that directly models the conditional probability of the label sequence given the input; it can use rich, interdependent features and learns the transition rules between labels.

## Benefits, drawbacks and use cases

| Model | Benefit | Drawback | When? |
|---|---|---|---|
| Bayesian network | Interpretable; directly includes expert knowledge; works with missing data and reasons in every direction (cause to effect, effect to cause); gives uncertainty explicitly | Learning the structure from data is hard; CPTs grow for nodes with many parents; exact inference is NP-hard on general networks; continuous variables need extra assumptions | Medical diagnosis, fault diagnosis, risk assessment, domains with little data and strong expert knowledge |
| CRF | Rich, interdependent features; dependencies between labels; concave training | Only $P(y \mid x)$; cannot work with missing inputs; needs feature engineering; usually outperformed today unless combined with deep models | NER, POS tagging, address and document field parsing, biological sequence labelling |

**In short:** if little data, expert knowledge and reasoning in every direction are needed, use a Bayesian network; if a label sequence must be predicted from input, use a CRF.

## Where do sources differ?

| Topic | Difference | What to do |
|---|---|---|
| Meaning of arrows | Some sources read arrows causally; Koller and Friedman stress that arrows only encode the independence structure | A causal reading needs extra assumptions and experiments or [causal inference](#nedensellik) methods |
| CRF and MEMM | Some sources skip MEMMs; Lafferty and colleagues present the CRF as the fix for the MEMM's "label bias" problem | An MEMM normalises locally at each step, a CRF globally over the whole sequence; the difference comes from this |
| Difficulty of inference | Some accounts make inference look always easy | It is easy on trees and NP-hard on general networks; large networks need approximate inference |
| Structure learning | Score-based and constraint-based methods make different assumptions and may find different graphs | Read the graph found as an equivalence class and check it with expert knowledge |

**In short:** the causal meaning of arrows, the difference between CRF and MEMM, the difficulty of inference and the reliability of structure learning are stressed differently across sources.

## Simulation: reasoning by adding evidence

In the simulation the example fraud network is solved by exact inference (enumeration). You can mark any variable as observed and watch how the others' probabilities change; the priors can also be changed.

<!-- sim -->

A few things worth trying:

- **Only a foreign transaction:** the fraud probability rises from 1% to 11.7%.
- **Mark the customer as "abroad":** the probability drops to 1.05%. This is explaining away: since the common effect Y of S and F is observed, the two have become dependent.
- **Mark the customer as "at home":** the probability jumps to 41.4%; the innocent explanation of the foreign transaction is gone.
- **Set the foreign transaction to unknown and mark only the dispute:** the fraud probability becomes 28.8%, and this rise spreads to Y as well; information also flows against the arrows.
- **Lower the prior fraud rate to 0.1%:** the same evidence gives much lower results; the conclusion is always the combination of prior and evidence.

**In short:** in a Bayesian network evidence spreads in every direction; in a collider structure, observing one cause lowers or raises the probability of the other.

## In Python

We ran four experiments: checking the enumeration done by hand; the fraud probability under different evidence; approximate inference by likelihood weighting approaching the exact value as the number of samples grows; and comparing token-by-token logistic regression with a linear-chain CRF on synthetic BIO labelling data.

```python
import numpy as np, pandas as pd, itertools, warnings
from sklearn.linear_model import LogisticRegression
import sklearn_crfsuite
warnings.filterwarnings("ignore")

# Network: S (customer abroad) -> Y (foreign transaction) <- F (card fraud) -> A (customer dispute)
pS, pF = 0.05, 0.01
pY = {(1, 1): 0.95, (1, 0): 0.90, (0, 1): 0.70, (0, 0): 0.01}
pA = {1: 0.80, 0: 0.02}
def joint(s, f, y, a):
    return ((pS if s else 1 - pS) * (pF if f else 1 - pF) * (pY[(s, f)] if y else 1 - pY[(s, f)]) * (pA[f] if a else 1 - pA[f]))
def query(target, evidence):
    num = den = 0.0
    for s, f, y, a in itertools.product([0, 1], repeat=4):
        v = dict(S=s, F=f, Y=y, A=a)
        if any(v[k] != x for k, x in evidence.items()): continue
        p = joint(s, f, y, a); den += p
        if v[target] == 1: num += p
    return num / den

# 1) Enumeration by hand: step table for P(F=1 | Y=1)
rows = []
for s, f in itertools.product([0, 1], repeat=2):
    p = (pS if s else 1 - pS) * (pF if f else 1 - pF) * pY[(s, f)]
    rows.append([s, f, f"{(pS if s else 1 - pS):.2f}", f"{(pF if f else 1 - pF):.2f}", pY[(s, f)], f"{p:.6f}"])
t = pd.DataFrame(rows, columns=["S", "F", "P(S)", "P(F)", "P(Y=1|S,F)", "product"])
print("1) Enumeration for P(F=1 | Y=1) (A sums out)"); print(t.to_string(index=False))
print(f"P(F=1 | Y=1) = {query('F', {'Y': 1}):.4f}")

# 2) Fraud probability as evidence is added (including explaining away)
cases = [("no evidence", {}), ("foreign transaction", {"Y": 1}), ("foreign transaction + customer abroad", {"Y": 1, "S": 1}),
         ("foreign transaction + customer at home", {"Y": 1, "S": 0}), ("foreign transaction + dispute", {"Y": 1, "A": 1}),
         ("dispute only", {"A": 1})]
print("\n2) P(fraud | evidence)")
print(pd.DataFrame([[name, f"{query('F', k):.4f}"] for name, k in cases], columns=["evidence", "P(F=1 | evidence)"]).to_string(index=False))

# 3) Approximate inference: P(F=1 | Y=1, S=0) by likelihood weighting
r = np.random.default_rng(7); exact = query("F", {"Y": 1, "S": 0}); rows = []
for n in [100, 1000, 10000, 100000]:
    f = r.random(n) < pF; w = np.array([pY[(0, int(x))] for x in f])      # S=0 and Y=1 fixed; weight = P(Y=1 | S=0, F)
    rows.append([n, f"{(w * f).sum() / w.sum():.4f}", f"{exact:.4f}"])
print("\n3) P(F=1 | Y=1, S=0) by likelihood weighting")
print(pd.DataFrame(rows, columns=["samples", "estimate", "exact value"]).to_string(index=False))

# 4) Sequence labelling (BIO): classifying each token separately vs linear-chain CRF
r = np.random.default_rng(1)
def sentence():
    n = r.integers(8, 15); lab = ["O"] * n; i = 0
    while i < n:
        if r.random() < 0.15:
            L = r.integers(1, 4)
            for j in range(i, min(n, i + L)): lab[j] = "B" if j == i else "I"
            i += L + 1
        else: i += 1
    feats = []
    for j, l in enumerate(lab):
        m = {"B": [2.0, 0.5], "I": [2.0, -0.5], "O": [0.0, 0.0]}[l]          # B and I differ only in the 2nd feature
        x = np.array(m) + r.normal(scale=[1.0, 1.0])
        feats.append(x)
    return feats, lab
tr = [sentence() for _ in range(800)]; te = [sentence() for _ in range(300)]
Xtok = np.vstack([np.vstack(f) for f, _ in tr]); ytok = sum([l for _, l in tr], [])
clf = LogisticRegression(max_iter=1000).fit(Xtok, ytok)
def d2f(f): return [{"x0": float(v[0]), "x1": float(v[1]), "x0x1": float(v[0] * v[1])} for v in f]
crf = sklearn_crfsuite.CRF(algorithm="lbfgs", c1=0.0, c2=0.1, max_iterations=200).fit([d2f(f) for f, _ in tr], [l for _, l in tr])
def invalid(seq): return sum(1 for a, b in zip(["O"] + seq[:-1], seq) if a == "O" and b == "I")
def evaluate(preds):
    ok = sum(p == g for (_, l), pr in zip(te, preds) for p, g in zip(pr, l)); tot = sum(len(l) for _, l in te)
    return ok / tot, sum(invalid(pr) for pr in preds)
p_tok = [list(clf.predict(np.vstack(f))) for f, _ in te]; p_crf = crf.predict([d2f(f) for f, _ in te])
a1, g1 = evaluate(p_tok); a2, g2 = evaluate(p_crf)
print("\n4) BIO labelling, 300 test sentences")
print(pd.DataFrame([["each token separately (logistic regression)", f"{a1:.3f}", g1], ["linear-chain CRF", f"{a2:.3f}", g2]],
                   columns=["method", "token accuracy", "invalid 'O → I' transitions"]).to_string(index=False))
tw = crf.transition_features_
print("CRF transition weights:", {f"{a}->{b}": round(tw.get((a, b), 0.0), 2) for a, b in [("O", "B"), ("B", "I"), ("I", "I"), ("O", "I"), ("O", "O")]})
```

Output:

```
1) Enumeration for P(F=1 | Y=1) (A sums out)
 S  F P(S) P(F)  P(Y=1|S,F)  product
 0  0 0.95 0.99        0.01 0.009405
 0  1 0.95 0.01        0.70 0.006650
 1  0 0.05 0.99        0.90 0.044550
 1  1 0.05 0.01        0.95 0.000475
P(F=1 | Y=1) = 0.1167

2) P(fraud | evidence)
                              evidence P(F=1 | evidence)
                           no evidence            0.0100
                   foreign transaction            0.1167
 foreign transaction + customer abroad            0.0105
foreign transaction + customer at home            0.4142
         foreign transaction + dispute            0.8408
                          dispute only            0.2878

3) P(F=1 | Y=1, S=0) by likelihood weighting
 samples estimate exact value
     100   0.5882      0.4142
    1000   0.3304      0.4142
   10000   0.4017      0.4142
  100000   0.4120      0.4142

4) BIO labelling, 300 test sentences
                                     method token accuracy  invalid 'O → I' transitions
each token separately (logistic regression)          0.844                          139
                           linear-chain CRF          0.860                            8
CRF transition weights: {'O->B': 6.11, 'B->I': 6.39, 'I->I': 5.07, 'O->I': 0.0, 'O->O': 8.06}
```

What the results show:

- **Enumeration:** the code gives exactly the products in the step table and $P(F = 1 \mid Y = 1) = 0.1167$.
- **Evidence:** knowing the customer is abroad lowers the probability from 0.1167 to 0.0105 (explaining away), knowing the customer is at home raises it to 0.4142. A dispute is the strongest evidence: together with a foreign transaction the probability is 0.8408.
- **Likelihood weighting:** with 100 samples the estimate is 0.5882, with 1000 it is 0.3304, both far from the exact value (0.4142). At 100,000 samples the estimate approaches 0.4120. For rare events (1% fraud) approximate inference needs many samples.
- **CRF:** token accuracy rises from 0.844 to 0.860, but the real difference is validity: token-by-token classification produces 139 invalid "O → I" transitions while the CRF produces only 8. The CRF's transition weights explain why: O → B is 6.11, B → I 6.39, I → I 5.07 and O → O 8.06, while the O → I transition, never seen in training, stays at 0; relative to the other transitions it is strongly penalised.

**In short:** exact inference matches the hand calculation, approximate inference needs many samples for rare events, and the CRF almost eliminates invalid sequences by learning the rules between labels.

## Common problems and how to solve them

**A node's CPT is very large.** The node has too many parents; $k$ binary parents means $2^k$ rows. Split the structure by adding intermediate variables, or use low-parameter CPT forms such as noisy-OR.

**Some parent combinations never appear in the data.** That row of the CPT cannot be estimated. Smooth with a Dirichlet prior (Laplace smoothing) or use an expert estimate.

**The arrow directions in a learned structure make no sense.** Structure learning can determine arrow directions only up to an equivalence class. Do not read the arrows causally; fix their direction with expert knowledge.

**Inference is very slow.** The network is large and has loops. Use variable elimination with a good elimination order, a junction tree or sampling-based approximate inference; for rare evidence prefer Gibbs sampling or importance sampling over likelihood weighting.

**CRF predictions contain invalid label sequences.** Transition features were not added to the model, or regularisation is too strong. Use transition features and, if needed, constrain the disallowed transitions.

**The CRF fails on new words.** The features rely only on the word itself. Add features that generalise, such as suffixes, capitalisation and word shape, or place the CRF on top of an embedding model.

**In short:** split large CPTs, smooth missing combinations with a prior, do not read arrows causally, use approximate inference on large networks, and do not neglect transition and generalising features in a CRF.

## Test yourself

<details><summary>1. How many numbers does the full joint distribution of 5 binary variables need? How many does the chain A → B → C → D → E need?</summary>

The full joint distribution needs $2^5 - 1 = 31$ numbers. In the chain, A needs 1 and each of the other four nodes needs 2: $1 + 4 \times 2 = 9$.
</details>

<details><summary>2. In the example network P(F = 1 | Y = 1) is about 0.12; why does it drop to 0.01 once we learn the customer is abroad?</summary>

S and F are two separate causes of Y (a collider). When Y is observed the two causes become dependent: once a strong explanation of Y (S = 1) is found, the other explanation (F = 1) is no longer needed. This is called explaining away.
</details>

<details><summary>3. In the structure A ← B → C, are A and C dependent when B is observed?</summary>

No. In a fork, A and C are conditionally independent once the common cause B is observed; learning A gives no new information about C.
</details>

<details><summary>4. What is the key difference between an HMM and a linear-chain CRF?</summary>

The HMM is a generative model and models the joint distribution of observations and labels, $P(x, y)$; each observation depends only on its own hidden state. The CRF is discriminative and models only $P(y \mid x)$; so it can use rich, interdependent features that look at the whole input.
</details>

<details><summary>5. In BIO labelling, why does a model that classifies each token separately produce invalid sequences such as "O, I"? How does a CRF prevent this?</summary>

Separate classification chooses each token's label independently of the neighbouring labels; it does not know that "I" cannot follow "O". In a CRF the weights of transition features are learned; the O → I transition, never seen in training, gets a low weight relative to the others, and Viterbi avoids it when choosing the most likely sequence.
</details>

<details><summary>6. A hospital will build a diagnostic support system with little data but strong expert knowledge. Is a Bayesian network or a CRF more suitable? Why?</summary>

A Bayesian network. The structure and probabilities can be built from expert knowledge, it works with missing test results, it reasons in every direction from symptoms to diseases and from diseases to symptoms, and the results are interpretable. A CRF is a sequence labelling model and needs a lot of labelled data.
</details>

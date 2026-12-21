## Why this topic?

**Association rule mining** is an unsupervised learning method that finds which items appear together more often than expected across many transactions (shopping baskets, lists of watched films, the drugs prescribed in one patient visit) and expresses this as rules of the form "if X is present, Y tends to be present too". There is no target variable; the method looks only at how often things occur together. Its best-known application is **market basket analysis**: extracting from a supermarket's till records which products are bought together.

These rules are used for cross-selling suggestions, for placing products on shelves and web pages, for designing bundle promotions, and as a simple starting model for recommender systems. The same idea applies to pages visited together on a website, products held together in banking, diagnoses that co-occur in medicine and files that change together in software.

The method has two difficulties. The first is computational: a shop with $n$ products has $2^n - 1$ different itemsets and counting them all is impossible. The Apriori and FP-growth algorithms prune this search cleverly. The second is interpretive: thousands of rules come out, and most are either misleading because they predict an already popular product or are products of chance. Knowing what the measures mean and when they mislead is therefore as important as knowing the algorithm.

**In short:** association rules summarise items that appear together in transactions as "if X then Y"; the real work is both to make the search efficient and to measure correctly whether the resulting rules are actually interesting.

## Basic concepts

A **transaction** is the set of items bought together in a single purchase. An **itemset** is any set of items; if it contains $k$ items it is a **$k$-itemset**. The **support count** $\sigma(X)$ of an itemset is the number of transactions that contain all of its items. Itemsets whose support count is above a given threshold are called **frequent itemsets**.

An **association rule** has the form $X \to Y$, where $X$ and $Y$ are two itemsets with no item in common. $X$ is the **antecedent** and $Y$ the **consequent**. The rule says "transactions containing X tend to contain Y as well". It is not a causal claim; it only summarises co-occurrence.

All measures can be written in the language of probability. With $N$ the total number of transactions, $P(X) = \sigma(X)/N$ is the probability that a randomly chosen transaction contains all items of $X$. This viewpoint explains what the measures mean and how they relate to each other.

**In short:** a transaction is a basket, an itemset is a set of products, and support is the share of baskets containing that set; a rule $X \to Y$ summarises the tendency of baskets containing X to contain Y as well.

## The measures and what they mean

### Support, confidence and lift

$$\text{support}(X \to Y) = P(X \cup Y) = \frac{\sigma(X \cup Y)}{N}, \qquad \text{confidence}(X \to Y) = P(Y \mid X) = \frac{\sigma(X \cup Y)}{\sigma(X)}$$

$$\text{lift}(X \to Y) = \frac{P(Y \mid X)}{P(Y)} = \frac{P(X \cup Y)}{P(X)\,P(Y)}$$

**Terms:**
- $\sigma(X \cup Y)$: the number of transactions containing all items of both $X$ and $Y$. Here $X \cup Y$ means "the union of the items"; in probability language it corresponds to the event "X and Y together".
- $N$: the total number of transactions.
- **Support:** how common the rule is in the data; if low, the rule rests on few transactions.
- **Confidence:** the conditional probability that Y is bought when X is bought; the rule's "hit rate".
- **Lift:** the ratio of confidence to the overall probability of buying Y.

The meaning of lift shows in its second form: the numerator $P(X \cup Y)$ is the observed probability of co-occurrence, and the denominator $P(X)P(Y)$ is the probability expected **if X and Y were independent**. Lift 1 means the products are independent; above 1 they are bought together more often than expected, below 1 less often. When lift is below 1 the two products may substitute for each other. Lift is symmetric: $\text{lift}(X \to Y) = \text{lift}(Y \to X)$. So lift carries no direction; confidence carries the direction.

The reason confidence alone misleads is this: if Y is already very common, $P(Y \mid X)$ comes out high even when X has no relation to Y. In a shop where bread is in 80% of baskets, the rule "anything → bread" has a confidence of about 80%. Lift removes this baseline by dividing it out.

### Leverage, conviction and null-invariant measures

**Leverage** (the Piatetsky-Shapiro measure) is the **difference** between the probability of co-occurrence and the probability expected under independence: $\text{leverage} = P(X \cup Y) - P(X)P(Y)$. Lift is a ratio, leverage is a difference. Leverage zero means independence. While lift can become huge for very rare items, leverage stays small for them, so it highlights associations that are both strong and common.

**Conviction** also takes the rule's direction into account and answers this question: how often would the rule be wrong if X and Y were independent, and how often is it actually wrong?

$$\text{conviction}(X \to Y) = \frac{P(X)\,P(\neg Y)}{P(X \cup \neg Y)} = \frac{1 - \text{support}(Y)}{1 - \text{confidence}(X \to Y)}$$

**Terms:**
- $P(X \cup \neg Y)$: the share of transactions with X but without Y; the cases where the rule is wrong.
- $P(X)P(\neg Y)$: the error rate expected under independence.
- A value of 1 means independence; larger means the rule errs less than expected; when confidence is 1 the denominator is zero and conviction is infinite.

The second form follows by dividing the numerator and denominator of the first by $P(X)$: $P(X \cup \neg Y)/P(X) = 1 - P(Y \mid X)$.

Lift, leverage and conviction share a weakness: they depend on the number of **null transactions**, those containing neither X nor Y. This number changes arbitrarily with how the data set is defined: adding every till record from every branch to the same shop's data raises lift although the relation between the two products is unchanged. Tan, Kumar and Srivastava (2004) and the textbook by Han and colleagues therefore recommend **null-invariant** measures. These look only at transactions containing X or Y:

| Measure | Formula | Meaning |
|---|---|---|
| All-confidence | $\dfrac{P(Z)}{\max_{z \in Z} P(z)}$ | Confidence of the weakest rule that can be derived from the itemset |
| Kulczynski | $\tfrac{1}{2}\big(P(Y \mid X) + P(X \mid Y)\big)$ | Average of the confidences in both directions |
| Cosine | $\dfrac{P(X \cup Y)}{\sqrt{P(X)P(Y)}}$ | Similarity of the sets of transactions the two items appear in |
| Jaccard | $\dfrac{P(X \cup Y)}{P(X) + P(Y) - P(X \cup Y)}$ | Shared transactions as a share of transactions containing at least one of the items |

On a streaming platform, suppose that of 200 active users 150 watched series A, 120 watched series B and 100 watched both. With these 200 users lift is 1.11. Adding 1000 users who watched neither series raises lift to 6.67, and adding 100 000 such users raises it to 556.67. Yet the relation between the audiences of the two series has not changed at all. Kulczynski stays at 0.75 and cosine at 0.745 in every case.

### Worked example

Take the five baskets from the course notes:

| No | Basket |
|---|---|
| 1 | Bread, milk |
| 2 | Bread, tea, coffee, eggs |
| 3 | Milk, tea, coffee, cola |
| 4 | Bread, milk, tea, coffee |
| 5 | Bread, milk, tea, cola |

The single supports are 0.8 for bread, milk and tea, and 0.6 for coffee. Compare three rules:

- **{milk, tea} → coffee:** the three items appear together in baskets 3 and 4, support $2/5 = 0.4$. {milk, tea} appears in three baskets, so confidence is $2/3 = 0.67$. Lift is $0.67 / 0.6 = 1.11$, leverage $0.4 - 0.6 \times 0.6 = 0.04$, conviction $(1 - 0.6)/(1 - 0.67) = 1.2$. A weak but positive relation.
- **coffee → tea:** all three baskets with coffee contain tea; confidence 1, lift $1/0.8 = 1.25$, conviction infinite. The rule is never wrong in this data.
- **bread → milk:** confidence $3/4 = 0.75$ looks quite high. But the overall share of milk is already 0.8; lift comes out at $0.75/0.8 = 0.94$ and leverage is negative ($-0.04$). A customer who buys bread is slightly **less** inclined than average to buy milk. Recommending this rule on the basis of confidence would be a mistake.

The all-confidence of the itemset {milk, tea, coffee} is $0.4 / \max(0.8, 0.8, 0.6) = 0.5$: the weakest rule that can be derived from it (milk → tea, coffee) works with only 50% confidence.

**In short:** support measures how common a rule is, confidence its hit rate, lift and leverage its departure from independence and conviction its directed departure; confidence misleads for common products, lift and leverage depend on the number of null transactions, and measures such as Kulczynski and cosine are robust to that.

## The size of the problem and the two-step solution

With $d$ different items there are $2^d - 1$ possible itemsets: over a million for 20 products, of the order of $10^{30}$ for 100. The number of possible rules is larger still. Each item in a rule is either in the antecedent, in the consequent or absent; that gives $3^d$ options. Removing the cases where the antecedent or the consequent is empty, the number of rules is:

$$R = 3^d - 2^{d+1} + 1$$

**Terms:**
- $3^d$: three options for each item (antecedent, consequent, not in the rule).
- $2^{d+1}$: the cases with an empty antecedent ($2^d$) and with an empty consequent ($2^d$); the single case where both are empty is subtracted twice, so 1 is added back at the end.

With only 6 items there are already $729 - 128 + 1 = 602$ rules. The problem is therefore split into two steps. First the **frequent itemsets** whose support passes the threshold are found. Then from each frequent itemset the rules that split it into antecedent and consequent are generated, and those passing the confidence threshold are kept. Because a rule's support depends only on the itemset $X \cup Y$, all rules derived from the same itemset have the same support. The main computational load is in the first step.

**In short:** the number of itemsets grows as $2^d - 1$ and the number of rules as $3^d - 2^{d+1} + 1$; so frequent itemsets are found first and rules are derived only from them.

## The Apriori algorithm

### The Apriori principle

The **Apriori principle** says that if an itemset is not frequent, no larger itemset containing it can be frequent. The proof is one line: if $X \subseteq Y$, every transaction containing all items of Y also contains those of X, so $\sigma(Y) \le \sigma(X)$. This property of support is called **anti-monotonicity**: support cannot grow as the itemset grows. So if {bread, coffee} is not frequent, there is no need to count the support of {bread, coffee, milk} or {bread, coffee, tea} at all.

### Steps

The algorithm of Agrawal and Srikant (1994) searches itemsets level by level according to their size:

1. **Single items:** the data is scanned once, the support of each item is counted and those above the threshold form $F_1$.
2. **Candidate generation:** the itemsets in $F_{k-1}$ are kept sorted, and two itemsets with the same first $k-2$ items are joined to produce candidates with $k$ items. For example {bread, milk} and {bread, tea} join to give the candidate {bread, milk, tea}.
3. **Pruning:** for each candidate, check whether all its subsets with $k-1$ items are in $F_{k-1}$; if even one is missing, the candidate cannot be frequent by the Apriori principle and is discarded without counting.
4. **Counting:** the data is scanned once more and the support of the remaining candidates is counted; those above the threshold form $F_k$.
5. Steps 2–4 repeat until no new frequent itemset remains.

The algorithm scans the data one more time than the size of the longest frequent itemset. Hash trees or per-item transaction lists are used to count candidate supports quickly.

### Tracing the example from the notes

Minimum support is 60%, that is, at least three of the five baskets.

1. **Single items:** bread 4, milk 4, tea 4 and coffee 3 baskets are frequent. Cola (2) and eggs (1) are dropped.
2. **Pairs:** the four frequent items give 6 candidates. Counting shows bread-milk, bread-tea, milk-tea and tea-coffee in 3 baskets each, so they are frequent. Bread-coffee (2) and milk-coffee (2) are dropped.
3. **Triples:** joining the frequent pairs gives three candidates: {bread, milk, tea}, {bread, tea, coffee} and {milk, tea, coffee}. The last two are pruned because their subsets {bread, coffee} and {milk, coffee} are not frequent; the support of these two candidates is never counted. {bread, milk, tea} is counted, appears only in baskets 4 and 5 (2) and is dropped. No new frequent itemset remains, so the algorithm stops.

Of the $2^6 - 1 = 63$ possible itemsets of the six items, the support of only 13 (6 singles, 6 pairs, 1 triple) was counted; on large data this proportion is far more striking.

### Generating rules and pruning on confidence

For each frequent itemset $Z$, rules with antecedent $X \subset Z$ and consequent $Y = Z \setminus X$ are tried. There is a pruning rule here too: among rules derived from the same itemset, moving items from the antecedent to the consequent makes the confidence decrease or stay the same. The reason shows in the formula for confidence: the numerator $\sigma(Z)$ is always the same, while the denominator $\sigma(X)$ can only grow as X shrinks. For example $\text{conf}(\{a, b, c\} \to d) \ge \text{conf}(\{a, b\} \to \{c, d\}) \ge \text{conf}(a \to \{b, c, d\})$. If a rule fails the confidence threshold, none of the rules whose consequent contains its consequent can pass it, and they are discarded without computation.

**In short:** Apriori uses the fact that support decreases as itemsets grow, so it never counts the supersets of itemsets that are not frequent; the same idea holds for confidence and prunes rule generation.

## FP-growth: frequent itemsets without candidate generation

Apriori has two costs: it rescans the data at every level and generates many candidates. **FP-growth**, proposed by Han, Pei and Yin (2000), is an algorithm that turns the data once into a compressed tree called an **FP-tree (frequent pattern tree)** and finds frequent itemsets recursively on parts of this tree without generating candidates.

### Building the FP-tree

1. The data is scanned once and item supports are counted. Infrequent items are dropped and the rest are ordered by decreasing support.
2. The data is scanned a second time. The frequent items of each transaction are sorted in this order and inserted into the tree as a path starting from the root. Transactions with a common prefix share the same path, and the counters of the nodes on that path are increased.
3. A **header table** keeps, for each item, links to all of its nodes in the tree.

In the five baskets, order the frequent items as bread, milk, tea, coffee. The baskets become the paths (bread, milk), (bread, tea, coffee), (milk, tea, coffee), (bread, milk, tea, coffee) and (bread, milk, tea). In the tree a node "bread:4" hangs from the root. Below it are the branches "milk:3 → tea:2 → coffee:1" and "tea:1 → coffee:1". From the root there is also the branch "milk:1 → tea:1 → coffee:1". The five baskets are represented by nine nodes that share common prefixes. Because common items sit near the root, sharing is maximal.

### Mining frequent itemsets from the tree

Mining starts from the least frequent item. An item's **conditional pattern base** is the set of prefixes of the paths leading to that item in the tree, with the item's counters on those paths. Coffee has three prefixes: {bread, milk, tea}:1, {bread, tea}:1 and {milk, tea}:1. Within these prefixes tea occurs 3 times, bread 2 and milk 2. Since the threshold is 3, only tea remains and the frequent itemset {tea, coffee} (support 3) is found.

For tea the prefixes are {bread, milk}:2, {bread}:1 and {milk}:1. Bread occurs 3 times and milk 3 times; {bread, tea} and {milk, tea} are frequent. On the **conditional FP-tree** built from these prefixes the same step is repeated: {bread, milk} occur together only 2 times, so {bread, milk, tea} is not frequent. For milk the prefix is {bread}:3, so {bread, milk} is found. The result is the same eight frequent itemsets Apriori found.

### Why is it faster?

FP-growth scans the data only twice and generates no candidates: at each step it looks only at combinations of items that actually occur together in the data. Because the tree shares common prefixes, it is usually much smaller than the data. On the other hand, if the data is very sparse and transactions differ from each other, the tree grows almost as large as the data and memory can become a problem; the recursive conditional trees also use memory.

A third approach, **Eclat**, keeps the data in vertical form: for each item, the list of transaction numbers containing it (its tidset). The support of an itemset is the size of the intersection of its items' lists. In the example milk appears in baskets {1, 3, 4, 5} and tea in {2, 3, 4, 5}; the intersection is {3, 4, 5}, so the support of {milk, tea} is 3. Eclat searches depth-first and does not rescan the data.

### Closed and maximal frequent itemsets

The number of frequent itemsets can also grow very large, because all subsets of a frequent itemset are frequent too. Two concepts summarise them. A **maximal frequent itemset** is a frequent itemset none of whose supersets is frequent. A **closed itemset** is one none of whose supersets has the same support. Maximal itemsets summarise without loss which itemsets are frequent, but lose their supports. Closed frequent itemsets keep the supports of all frequent itemsets without loss. In the five-basket example there are four maximal itemsets: {bread, milk}, {bread, tea}, {milk, tea} and {tea, coffee}. {coffee} is not closed, because its superset {tea, coffee} has the same support (3); everyone who bought coffee also bought tea.

**In short:** FP-growth compresses the data into a tree that shares common prefixes and finds frequent itemsets from conditional pattern bases without generating candidates; Eclat does the same by intersecting transaction lists; closed and maximal itemsets summarise the result.

## A statistical view: rule or chance?

Every rule is really a hypothesis test of whether two products are independent. A four-cell cross table is built for X and Y (both, only X, only Y, neither) and a [chi-square test](#ki-kare) or Fisher's exact test is applied. If lift is above 1 but support is small, the difference may be due to chance.

The problem is that thousands of rules are tested at once. In data with hundreds of products, even with no real relation at all, hundreds of rules give lift > 1.5 and p < 0.05 by chance. This is a [multiple comparisons](#coklu-test) problem. Webb (2007) recommends either testing rules with corrections such as Bonferroni, or finding them on one part of the data and validating them on a separate **holdout** set. In the Python experiment below, data made of completely independent products gives 368 rules with lift ≥ 1.5; after the Bonferroni correction none remains significant.

Two more warnings. The first is **Simpson's paradox**: two products can look as if they are bought together in the whole data yet be independent in every customer segment; a common cause (for example weekend shopping or household size) raises both. The second is that there is no **causation**: the rule "pasta → tomato paste" does not show that pasta increases sales of tomato paste. The effect of a promotion can only be measured with an [experiment](#ab-testi).

**In short:** every rule is a test of independence; because many rules are searched at once, a multiple-comparison correction or validation on a holdout set is needed, and rules do not show causation.

## Market basket analysis in practice

A retailer uses rules to offer products bought together as cross-sell suggestions, to place them side by side on the shelf or website, to design bundle promotions, and to avoid discounting substitutes with lift below 1 in the same promotion. In banking the same approach shows which products are used together (for example a current account and a credit card); in recommender systems it gives a simple, explainable "people who bought this also bought" model.

When reading rules, watch out for the following:

- **If the consequent is very common, confidence misleads.** Look at lift or leverage.
- **If support is very low, lift explodes.** Rules resting on a handful of transactions are statistically unreliable; use a minimum support and a significance test.
- **Redundant rules crowd the list.** Rules such as {crisps, u00} → {cola, nuts} from the experiment below arise only by adding an unrelated, popular item to a more general rule; if a shorter rule gives the same lift, drop the longer one.
- **Use the product hierarchy.** If supports stay low for individual products, search for rules at category level (dairy, snacks); these are called multi-level association rules.
- **If time order matters**, use sequential pattern mining (for example GSP and PrefixSpan): "buys a case after buying a phone" is not a basket rule but a sequence rule.

**In short:** rules are used for cross-selling, placement and bundle design; but common consequents, low support, redundant long rules and the causation fallacy must always be checked.

## Where do sources disagree?

| Topic | Difference | What to do |
|---|---|---|
| Support of a rule | Most sources use $P(X \cup Y)$; some older texts and tools give the antecedent's support $P(X)$ as the rule's support (the "coverage" in the notes) | Check which definition a tool's `support` column uses |
| The $X \cup Y$ notation | Data mining books say "union of the items"; in probability this is the event "X and Y together", written with an intersection ($X \cap Y$) | Read the notation in context; in both it means "transactions containing both" |
| Name of lift | Some sources call it "interest" or the "observed/expected ratio" | Look at the formula: $P(X,Y)/(P(X)P(Y))$ |
| Interpreting conviction | Brin and colleagues (1997) define it as "expected error / observed error"; some explanations present it as a transformation of confidence | Both lead to the same formula; 1 means independence, infinity a rule that never fails |
| Definition of all-confidence | Han and colleagues divide the itemset's support by the largest single-item support; some sources write it for two items as $\min(P(Y \mid X), P(X \mid Y))$ | For two items both give the same result |
| Minimum support | Some tools want a fraction (0.6), others a count (3); the original Apriori paper uses a fraction | Check the unit of the parameter |

**In short:** which itemset support is computed on, the names of the measures and the unit of minimum support vary from source to source; looking at the formula prevents confusion.

## Simulation: from frequent itemsets to rules

In the simulation random baskets are generated from a 12-product aisle with three real associations planted in them: cheese, olives and bread in breakfast shopping; pasta with tomato paste; crisps with cola. The chart shows how many itemsets Apriori generates, prunes and finds frequent at each level, and the table shows the first eight rules sorted by the chosen measure.

<!-- sim -->

A few things worth trying:

- **The default setting (1000 baskets, support 5%, confidence 50%):** of 4095 possible itemsets the support of only 115 is counted and 49 frequent itemsets are found. At the triples level 79 candidates are generated, but 44 are pruned without counting because one of their subsets is not frequent. Sorted by lift, tomato paste with pasta (lift about 5.7) comes out on top.
- **Sort by confidence and lower the minimum confidence to 10%:** 124 rules come out and 27 of them have lift below 1. These rules can rise high in a confidence table, although their left side lowers the chance of buying the right side.
- **Lower the minimum support to 2%:** the counted candidates rise from 115 to 231, the frequent itemsets from 49 to 120, and 110 candidates are generated at the four-item level. The support threshold decides both the computational load and the number of chance rules.
- **Raise the minimum support to 15%:** only 14 frequent itemsets remain; associations other than the popular breakfast trio disappear. If the threshold is too high, rare but valuable associations (pasta with tomato paste) become invisible.
- **Add 10 000 empty baskets:** confidence and Kulczynski values do not change at all, while the lift of tomato paste and pasta rises from about 5.7 to 62.8. The dependence of lift on null transactions shows directly here.
- **Reduce the number of baskets to 200:** the real associations still come out on top, but with the second seed quite different rules enter the list too; with little data rules are unstable.

**In short:** pruning brings the number of counted candidates down to a small fraction of the possible itemsets; the support threshold decides both the computational load and the quality of the rules; lift swells with null transactions while Kulczynski is unaffected.

## In Python

We ran five experiments: frequent itemsets and all rule measures on the five baskets from the notes; the number of candidates Apriori counts at each level in a synthetic shop with 20 000 baskets, with a check that FP-growth finds the same result; a comparison of the top rules by support and by lift; a significance test of "interesting-looking" rules in data with no real relation; and the effect of the number of null transactions on lift and Kulczynski. The code uses the `mlxtend` package.

```python
import numpy as np, pandas as pd, warnings, time
from itertools import combinations
from mlxtend.preprocessing import TransactionEncoder
from mlxtend.frequent_patterns import apriori, fpgrowth, association_rules
from scipy.stats import fisher_exact
warnings.filterwarnings("ignore")
pd.set_option("display.width", 200)

def table(baskets):
    te = TransactionEncoder()
    return pd.DataFrame(te.fit(baskets).transform(baskets), columns=te.columns_)

# 1) The 5 baskets from the course notes, minimum support 60%
baskets = [["bread", "milk"], ["bread", "tea", "coffee", "eggs"],
           ["milk", "tea", "coffee", "cola"], ["bread", "milk", "tea", "coffee"],
           ["bread", "milk", "tea", "cola"]]
D = table(baskets)
freq = apriori(D, min_support=0.6, use_colnames=True)
freq["itemset"] = freq["itemsets"].apply(lambda s: ", ".join(sorted(s)))
print("1) Frequent itemsets (support >= 0.6)")
print(freq[["itemset", "support"]].to_string(index=False))
k = association_rules(freq, metric="confidence", min_threshold=0.0)
k["rule"] = k["antecedents"].apply(lambda s: ", ".join(sorted(s))) + " → " + k["consequents"].apply(lambda s: ", ".join(sorted(s)))
print(k[["rule", "support", "confidence", "lift", "leverage", "conviction"]].round(3).to_string(index=False))

# 2) Synthetic shop: 20,000 baskets, 40 products, three hidden associations
rng = np.random.default_rng(7)
products = [f"u{i:02d}" for i in range(40)]
pop = 0.6 / (np.arange(1, 41) ** 0.8)               # a few products are very popular
baskets = []
for _ in range(20000):
    s = {u for u, p in zip(products, pop) if rng.random() < p}
    if rng.random() < 0.10: s |= {"pasta", "tomato paste"}  # pair bought together
    elif rng.random() < 0.05: s |= {"pasta"}
    if rng.random() < 0.06: s |= {"crisps", "cola", "nuts"}  # party trio
    if rng.random() < 0.08: s |= {"cola"}
    if rng.random() < 0.03: s |= {"nappies", "wet wipes"}
    baskets.append(sorted(s) or ["u00"])
D = table(baskets)

# Candidates and frequent itemsets at each Apriori level (our own implementation)
X = D.values; minsup = 0.03 * len(D)
F = [frozenset([i]) for i in range(X.shape[1]) if X[:, i].sum() >= minsup]
rows = [[1, X.shape[1], len(F)]]
k_ = 2
while F:
    Fset = set(F)
    cand = {a | b for a in F for b in F if len(a | b) == k_}
    pruned = [c for c in cand if all(frozenset(s) in Fset for s in combinations(c, k_ - 1))]
    F = [c for c in pruned if X[:, list(c)].all(axis=1).sum() >= minsup]
    rows.append([k_, len(pruned), len(F)]); k_ += 1
print("\n2) Apriori levels (support >= 0.03, 20,000 baskets)")
print(pd.DataFrame(rows, columns=["itemset size k", "candidates counted", "frequent"]).to_string(index=False))

t0 = time.perf_counter(); a1 = apriori(D, min_support=0.03, use_colnames=True); t1 = time.perf_counter()
a2 = fpgrowth(D, min_support=0.03, use_colnames=True); t2 = time.perf_counter()
print("Apriori and FP-growth found the same itemsets:", set(a1["itemsets"]) == set(a2["itemsets"]), "| itemsets:", len(a1))

# 3) Top rules by support and by lift
k = association_rules(a2, metric="confidence", min_threshold=0.3)
k["rule"] = k["antecedents"].apply(lambda s: ", ".join(sorted(s))) + " → " + k["consequents"].apply(lambda s: ", ".join(sorted(s)))
k["kulczynski"] = k["kulczynski"] if "kulczynski" in k else 0.5 * (k["support"] / k["antecedent support"] + k["support"] / k["consequent support"])
cols = ["rule", "support", "confidence", "lift", "kulczynski"]
print("\n3a) Top 5 rules by support")
print(k.sort_values("support", ascending=False)[cols].head(5).round(3).to_string(index=False))
high = k[k["confidence"] >= 0.5]
print("rules with confidence >= 0.5:", len(high), "| of these with lift between 0.9 and 1.1:", int(high["lift"].between(0.9, 1.1).sum()))
print("3b) Top 5 rules by lift")
print(k.sort_values("lift", ascending=False)[cols].head(5).round(3).to_string(index=False))

# 4) "Interesting" rules in data with no relation at all
rng = np.random.default_rng(1)
R = pd.DataFrame(rng.random((2000, 60)) < 0.05, columns=[f"p{i}" for i in range(60)])
pairs = apriori(R, min_support=0.004, use_colnames=True, max_len=2)
kr = association_rules(pairs, metric="lift", min_threshold=1.5)
kr = kr[kr["antecedents"].apply(len) == 1]
def p_value(r):
    a, b = list(r["antecedents"])[0], list(r["consequents"])[0]
    t = pd.crosstab(R[a], R[b]).values
    return fisher_exact(t, alternative="greater")[1]
kr["p"] = kr.apply(p_value, axis=1)
tests = 60 * 59
print("\n4) 60 independent products, 2000 baskets")
print("rules with lift >= 1.5:", len(kr), "| largest lift:", round(kr["lift"].max(), 2),
      "| p < 0.05:", int((kr["p"] < 0.05).sum()), "| Bonferroni (p < 0.05/%d):" % tests, int((kr["p"] < 0.05 / tests).sum()))

# 5) Null transactions: lift changes, Kulczynski does not
rows = []
for null in [0, 1000, 10000, 100000]:
    n = 200 + null; a, b, ab = 150, 120, 100
    lift = (ab / n) / ((a / n) * (b / n)); kulc = 0.5 * (ab / a + ab / b)
    rows.append([null, round(lift, 2), round(kulc, 3), round(ab / np.sqrt(a * b), 3)])
print("\n5) Number of null transactions and the measures (A:150, B:120, both:100)")
print(pd.DataFrame(rows, columns=["null transactions", "lift", "Kulczynski", "cosine"]).to_string(index=False))
```

Output:

```
1) Frequent itemsets (support >= 0.6)
    itemset  support
      bread      0.8
     coffee      0.6
       milk      0.8
        tea      0.8
bread, milk      0.6
 bread, tea      0.6
coffee, tea      0.6
  milk, tea      0.6
        rule  support  confidence  lift  leverage  conviction
bread → milk      0.6        0.75 0.937     -0.04         0.8
milk → bread      0.6        0.75 0.937     -0.04         0.8
 bread → tea      0.6        0.75 0.937     -0.04         0.8
 tea → bread      0.6        0.75 0.937     -0.04         0.8
coffee → tea      0.6        1.00 1.250      0.12         inf
tea → coffee      0.6        0.75 1.250      0.12         1.6
  milk → tea      0.6        0.75 0.937     -0.04         0.8
  tea → milk      0.6        0.75 0.937     -0.04         0.8

2) Apriori levels (support >= 0.03, 20,000 baskets)
 itemset size k  candidates counted  frequent
              1                  47        47
              2                1081        50
              3                  33        11
              4                   1         1
              5                   0         0
Apriori and FP-growth found the same itemsets: True | itemsets: 109

3a) Top 5 rules by support
     rule  support  confidence  lift  kulczynski
u01 → u00    0.206       0.600 0.967       0.466
u00 → u01    0.206       0.331 0.967       0.466
u02 → u00    0.151       0.612 0.987       0.428
u03 → u00    0.121       0.609 0.982       0.402
u04 → u00    0.101       0.598 0.963       0.380
rules with confidence >= 0.5: 72 | of these with lift between 0.9 and 1.1: 36
3b) Top 5 rules by lift
                    rule  support  confidence   lift  kulczynski
     nappies → wet wipes    0.030         1.0 33.003         1.0
     wet wipes → nappies    0.030         1.0 33.003         1.0
crisps, u00 → cola, nuts    0.034         1.0 17.715         0.8
nuts, u00 → cola, crisps    0.034         1.0 17.715         0.8
     cola, crisps → nuts    0.056         1.0 17.715         1.0

4) 60 independent products, 2000 baskets
rules with lift >= 1.5: 368 | largest lift: 3.07 | p < 0.05: 116 | Bonferroni (p < 0.05/3540): 0

5) Number of null transactions and the measures (A:150, B:120, both:100)
 null transactions   lift  Kulczynski  cosine
                 0   1.11        0.75   0.745
              1000   6.67        0.75   0.745
             10000  56.67        0.75   0.745
            100000 556.67        0.75   0.745
```

What the results show:

- **The example from the notes:** the frequent itemsets and rules match what we found by hand. Six of the eight rules have confidence 0.75 yet lift 0.94; only the rules between tea and coffee (lift 1.25) show a genuinely positive relation. The rule coffee → tea has infinite conviction, because it is never wrong in this data.
- **Apriori levels:** instead of the roughly $2^{47}$ possible itemsets of 47 products, the support of 1162 candidates in total was counted and 109 frequent itemsets were found. At the pair level 1081 candidates were counted but only 50 were frequent; at the triple level pruning meant only 33 candidates were counted. FP-growth found the same 109 itemsets without generating candidates.
- **Sorting by support versus lift:** the rules with the highest support link the most popular products (u00, u01) and have lift close to 1 (0.96–0.99); they show popularity, not a relation. Of the 72 rules with confidence above 0.5, 36 have lift between 0.9 and 1.1. Sorted by lift, the first five rules belong to two of the planted associations: nappies with wet wipes (lift 33) and the crisps, cola, nuts trio (lift 17.7). The third real association, pasta with tomato paste, is also near the top of the list with lift 6.9. Long rules that repeat the same lift (such as {crisps, u00} → {cola, nuts}) are examples of redundant rules.
- **Chance rules:** among 60 completely independent products, 368 rules gave lift ≥ 1.5, the largest lift was 3.07, and 116 rules looked significant on their own at p < 0.05. With the Bonferroni correction for 3540 comparisons, none remained significant.
- **Null transactions:** although the relation between the audiences of the two series stayed the same, lift went from 1.11 to 556.67; Kulczynski stayed at 0.75 and cosine at 0.745.

**In short:** pruning brings the number of candidates down to a tiny fraction of the possible itemsets; support and confidence cannot separate popularity from a relation, lift can but is sensitive to null transactions; when many rules are searched, a significance correction is essential.

## Common problems and how to fix them

**Thousands of rules come out and it is unclear which matter.** Raise the minimum support and confidence, sort rules by lift or leverage, limit the consequent to one item and remove redundant rules (extensions of a shorter rule with the same lift). Working with closed or maximal frequent itemsets also shrinks the list.

**No rules come out, or only obvious ones.** The minimum support is probably too high and rare but interesting associations are being removed. Lower the support, merge products at category level, or look at methods that use different thresholds for different products (multiple minimum support).

**The algorithm is too slow or runs out of memory.** Use FP-growth or Eclat instead of Apriori, limit the maximum itemset size (`max_len`), drop very rare products beforehand and keep the data as a sparse matrix. On very large data Spark's distributed FP-growth can be used.

**Rules do not hold on new data.** Low-support rules may be chance. Find rules on one part of the data, validate them on a held-out period, apply a multiple-comparison correction and recompute rules periodically to allow for seasonal effects.

**A rule that looks reliable produces bad recommendations.** If the consequent already sells a lot, confidence is high but the recommendation adds nothing. Look at lift and leverage; measure the effect of the recommendation with an [A/B test](#ab-testi).

**Lift values change a lot between data sets.** Lift is sensitive to null transactions. When comparing data sets of different scope, use null-invariant measures such as Kulczynski, cosine or all-confidence.

**In short:** choose thresholds and the measure for the purpose, remove redundant rules, use FP-growth on large data, validate rules on separate data and measure the effect with an experiment.

## Test yourself

<details><summary>1. Of 1000 baskets, 200 contain tea, 100 contain biscuits and 60 contain both. What are the support, confidence and lift of the rule tea → biscuits?</summary>

Support $60/1000 = 0.06$; confidence $60/200 = 0.3$; lift $0.3 / 0.1 = 3$. The probability that tea buyers buy biscuits is three times the overall rate.
</details>

<details><summary>2. In the same data, what are the confidence and lift of biscuits → tea? Why is lift the same?</summary>

Confidence $60/100 = 0.6$, lift $0.6/0.2 = 3$. Because lift can be written as $P(X \cup Y)/(P(X)P(Y))$, swapping X and Y does not affect it; confidence, by contrast, is directional.
</details>

<details><summary>3. If {a, b} is not frequent, why is there no need to count the support of {a, b, c}?</summary>

Every transaction containing {a, b, c} also contains {a, b}, so $\sigma(\{a, b, c\}) \le \sigma(\{a, b\})$. If {a, b} is below the threshold, {a, b, c} is below it too. This is the Apriori principle.
</details>

<details><summary>4. How many different association rules can be written for data with 5 items?</summary>

$3^5 - 2^6 + 1 = 243 - 64 + 1 = 180$.
</details>

<details><summary>5. A rule has confidence 0.8 and the consequent has support 0.6. What is the conviction and what does it mean?</summary>

$(1 - 0.6)/(1 - 0.8) = 0.4/0.2 = 2$. The rule is wrong half as often as it would be if X and Y were independent.
</details>

<details><summary>6. You compare the relation between visitors of pages A and B on a website in two periods; in the second period many new visitors arrived who never visited these pages. Which measure should you use?</summary>

Lift and leverage depend on the number of users who visited neither A nor B, and would make the two periods look unfairly different. A null-invariant measure such as Kulczynski, cosine or all-confidence should be used.
</details>

<details><summary>7. Let the baskets be (a, b), (a, c), (a, b, c) and (b, c), with frequent item order a, b, c. How many nodes does the FP-tree have, and what is the conditional pattern base of c?</summary>

The paths are (a, b), (a, c), (a, b, c) and (b, c). The tree has a node a:3 with b:2 → c:1 and c:1 below it, and from the root also b:1 → c:1; 6 nodes excluding the root. The conditional pattern base of c is {a}:1, {a, b}:1 and {b}:1.
</details>

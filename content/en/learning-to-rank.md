## Why this topic exists

A search engine finds thousands of results for a query, but the user looks only at the first few. An online shop may show hundreds of products for a "winter boots" search; a bank may have ten products to offer a customer but can highlight only three on the screen. In these problems what matters is not predicting each result correctly on its own, but **putting the results in the right order**. **Learning to rank (LTR)** is the general name for machine learning methods that give candidate items a score for a query or context and learn to maximise the quality of the ranking that score produces.

The data structure differs from ordinary supervised learning. Observations are grouped by **query**; each query has several candidate **documents** (products, pages, recommendations), and each document has a **relevance label** for that query, for example from 0 (irrelevant) to 3 (highly relevant). Features come in three kinds: those of the document alone (the product's rating, its price), those of the query alone (its length, its category) and interactions of the two (how often the query words appear in the product title, the BM25 score). Comparisons are meaningful only between documents of **the same query**: comparing the 2nd product for "winter boots" with the 5th product for "coffee machine" makes no sense.

**In short:** learning to rank learns to put the candidate list of each query in the right order; the data is grouped by query and quality is measured at the top of the ranking.

## Ranking metrics: DCG and NDCG

**DCG (discounted cumulative gain)** is the metric that turns the relevance of each document in the ranking into a gain and sums these gains with a discount that grows as the rank goes down. It rests on two assumptions: a more relevant document is more valuable, and the user's probability of looking at a result falls further down the list. **NDCG** is DCG divided by the DCG of the best possible ranking for the same query (IDCG); it lies between 0 and 1, so it can be averaged across queries:

$$\text{DCG@}k = \sum_{i=1}^{k} \frac{2^{\text{rel}_i} - 1}{\log_2(i + 1)}, \qquad \text{NDCG@}k = \frac{\text{DCG@}k}{\text{IDCG@}k}$$

**Terms:**
- $\text{rel}_i$: the true relevance grade of the document the model put at rank $i$.
- $2^{\text{rel}_i} - 1$: the gain. Since it is exponential, a grade-3 document is worth 7 times a grade-1 document. Some sources use linear gain ($\text{rel}_i$).
- $\log_2(i + 1)$: the position discount; 1 at rank 1, 2 at rank 3, 3 at rank 7.
- $k$: the number of ranks evaluated; the depth the user really looks at.
- $\text{IDCG@}k$: the DCG obtained when documents are sorted by decreasing relevance.

### Worked example: step table

Let the model show five products for a search in this order; the true relevance grades are in the second column:

| Rank $i$ | Relevance | Gain $2^{\text{rel}} - 1$ | Discount $\log_2(i+1)$ | Contribution |
|---|---|---|---|---|
| 1 | 2 | 3 | 1.000 | 3.000 |
| 2 | 3 | 7 | 1.585 | 4.416 |
| 3 | 0 | 0 | 2.000 | 0.000 |
| 4 | 1 | 1 | 2.322 | 0.431 |
| 5 | 2 | 3 | 2.585 | 1.161 |
| | | | **DCG@5** | **9.008** |

The ideal order is 3, 2, 2, 1, 0, and its DCG (IDCG@5) is 10.823. NDCG@5 $= 9.008 / 10.823 = 0.832$. The largest loss comes from putting the most relevant product at rank 2 instead of rank 1: its gain of 7 is divided by 1.585.

Two other metrics are common. **MRR (mean reciprocal rank)** is the average over queries of the inverse rank of the first relevant document; it suits cases where only a single correct answer matters (question answering, searching for a known item). **MAP (mean average precision)** averages, for binary relevance, the precision at the rank of each relevant document (the AP on the [anomaly evaluation](#anomali-degerlendirme) page extended over queries).

**In short:** NDCG rewards rankings that show relevant documents near the top; the gain and the position discount shape that reward.

## Three approaches: pointwise, pairwise, listwise

A ranking is not directly a target variable; LTR methods learn it in three different ways. All three learn a score function $f(x)$ for each document and sort documents by that score; they differ in what training penalises.

The **pointwise** approach treats each document as a separate example and predicts its relevance grade with regression or classification. It is the simplest and fastest route and works with any existing model. Its weakness is that it does not see the query structure: although the goal is the relative order of documents within a query, the model tries to hit absolute labels. If the features of all documents in a query shift on a common scale (for example, all products in an expensive category have high prices), a pointwise model may mistake that shift for relevance.

The **pairwise** approach looks at pairs of documents in the same query and penalises the cases where the more relevant document does not get the higher score. **RankNet** (Burges and colleagues, 2005) frames this with a probabilistic model:

$$P(i \succ j) = \sigma\big(f(x_i) - f(x_j)\big) = \frac{1}{1 + e^{-(s_i - s_j)}}, \qquad \mathcal{L} = -\sum_{(i,j):\,\text{rel}_i > \text{rel}_j} \log P(i \succ j)$$

**Terms:**
- $s_i = f(x_i)$: the score the model gives document $i$.
- $P(i \succ j)$: the probability that the model finds $i$ more relevant than $j$; a logistic function of the score difference.
- $\mathcal{L}$: the cross-entropy loss over all pairs with different relevance. Since only score differences matter, query-specific scale shifts do not affect the result.

RankSVM frames the same idea with the hinge loss. The weakness of the pairwise approach is that it weighs all pairs equally: swapping the documents at ranks 1 and 2 produces the same loss as swapping those at ranks 49 and 50, though the first matters far more to the user.

The **listwise** approach evaluates the whole list together and tries to approach a ranking metric directly. **ListNet** (Cao and colleagues, 2007) reads the softmax of the scores as a probability distribution of "being ranked first" and fits it to the distribution derived from the true relevances with cross-entropy.

**In short:** pointwise predicts labels one by one, pairwise optimises the relative order of pairs, and listwise the quality of the whole list; the closer the method gets to the metric, the more complex it becomes, but the better it uses the query structure.

## LambdaRank and LambdaMART

Optimising NDCG directly is hard, because NDCG is a function of the ranking, not the scores. When scores change slightly the ranking usually does not change and NDCG stays constant; when two documents swap places it jumps suddenly. So the derivative of NDCG is zero almost everywhere and gradient-based methods cannot use it directly.

**LambdaRank** (Burges and colleagues, 2006) solves this without defining a loss: it defines only the **gradient** to apply to each document's score. It multiplies RankNet's pair gradient by how much NDCG would change if the two documents swapped places:

$$\lambda_{ij} = \frac{-\sigma'}{1 + e^{\sigma(s_i - s_j)}}\,\big|\Delta \text{NDCG}_{ij}\big|, \qquad \lambda_i = \sum_{j} \lambda_{ij} - \sum_{j} \lambda_{ji}$$

**Terms:**
- $\lambda_{ij}$: the "force" the pair $i$, $j$ applies to the scores when $i$ is more relevant; it pushes $i$ up and $j$ down.
- $|\Delta \text{NDCG}_{ij}|$: how much NDCG would change if only $i$ and $j$ swapped. It is large for pairs at the top of the list and small at the bottom.
- $\lambda_i$: the total force from all pairs of the document; the gradient that the tree or network follows for this document.

The model thus focuses on the errors that affect NDCG most, that is, misorderings at the top of the list. Burges and colleagues show empirically that these gradients do point in a direction that improves NDCG. **LambdaMART** teaches these lambda gradients to decision trees with [gradient boosting](#boosting). The `lambdarank` objectives in LightGBM, XGBoost and CatBoost implement it, and LambdaMART won many competitions, including the Yahoo! Learning to Rank Challenge (2010), and was long the industry standard.

**In short:** NDCG depends on the ranking and cannot be differentiated; LambdaRank defines the gradient instead of the loss and weights each pair by its effect on NDCG, and LambdaMART implements this with gradient boosting.

## Click data and position bias

Having people assign relevance labels is expensive, so in practice **click data** is often used. A click, however, is a biased signal of relevance: users look more at results near the top, so a top-ranked result gets more clicks even if it is less relevant. This is called **position bias**. A new model trained on biased clicks learns the old model's ranking and repeats its mistakes.

The **examination hypothesis** assumes that a click is two events happening together: the user looks at the result and the result is relevant. $P(\text{click}) = P(\text{examined} \mid \text{rank})\,P(\text{relevant} \mid x)$. Joachims and colleagues (2017) show that if the examination probability (propensity) is known, dividing the click by this probability gives an unbiased estimate of relevance; this is called **inverse propensity weighting (IPW)**. The propensity is estimated with small experiments in which the order of results is randomly changed. In the experiment below the old ranker favours a feature that is inversely related to relevance; the model that treats clicks directly as relevance gets 0.651 test NDCG@5, the model that divides clicks by the propensity 0.762 (0.902 with true labels).

**In short:** clicks are biased by position; the examination hypothesis and IPW correct this bias by dividing the click by the examination probability.

## Benefits, drawbacks and use cases

| Approach | Benefit | Drawback | When? |
|---|---|---|---|
| Pointwise | Simple, fast, works with any model; scores have an absolute meaning (e.g. click probability) | Does not see the query structure; sensitive to query-specific scale shifts; gives no special weight to the top of the list | When the score itself is also used (thresholds, pricing), with few queries and many documents |
| Pairwise (RankNet, RankSVM) | Learns relative order; robust to scale shifts | All pairs weigh equally; the number of pairs grows quadratically per query | When labels are only preferences (A is better than B) |
| Listwise / LambdaMART | Approaches metrics like NDCG directly; focuses on the top of the list | Scores are meaningful only within a query, not probabilities; harder to tune | Search, e-commerce ranking, re-ranking in recommender systems |

Common use cases are search engines, e-commerce product listings, re-ranking candidate lists in recommender systems, ad ranking, ranking the products or campaigns shown to a customer in banking, and job matching. In practice a two-stage architecture is used: a fast method (e.g. BM25 or vector search) picks a few hundred candidates out of thousands, and LambdaMART or a neural network re-ranks them.

**In short:** choose pointwise if the score needs an absolute meaning, and LambdaMART if only the ranking matters and labels are graded; in large systems LTR is usually used in the second stage, for re-ranking.

## Where do sources differ?

| Topic | Difference | What to do |
|---|---|---|
| DCG gain | Some sources use $2^{\text{rel}} - 1$, others $\text{rel}$; results are not comparable | State which gain is used; use exponential gain if the difference between grades matters |
| Classifying ListNet and LambdaRank | LambdaRank is counted as pairwise in some sources and listwise in others | It is computed over pairs but targets NDCG; think of it as in between |
| Clicks | Some sources treat clicks directly as labels; Joachims and later work consider position bias correction essential | Estimate the propensity and apply IPW; if possible, run small experiments that randomise the order of results |
| Ties and empty queries in NDCG | Implementations differ in counting NDCG as 0 or 1 for queries where all documents are 0, or dropping them | Handle these queries explicitly; align the rule when comparing libraries |

**In short:** the gain function, the classification of methods, the use of clicks and special cases in NDCG vary across sources.

## Simulation: rotating the score direction

The simulation has 10 products for a single query. By changing the direction of a linear score function, you can follow the ranking, NDCG, the number of misordered pairs and MRR.

<!-- sim -->

A few things worth trying:

- **Turn the arrow to the best direction:** on the first data the best direction is around 95° and NDCG@5 rises to 0.965; at θ = 20° it is 0.295 and 19 of 35 pairs are misordered.
- **NDCG and pairwise loss do not always agree:** on the first data at θ = 150° NDCG@5 is 0.962, yet 8 of 35 pairs are misordered. All the errors are low in the list, so NDCG@5 does not see them.
- **k = 1:** NDCG evaluates only the first rank. On the first data at θ = 65°, only 4 pairs are misordered, yet NDCG@1 is 0.143, because the most relevant product is not at the top.
- **Make the gain linear:** errors at the top are penalised less and NDCG values move closer together.

**In short:** NDCG focuses on the top of the list and changes in jumps as the score changes; these two properties explain why LambdaRank weights the gradient by the change in NDCG.

## In Python

We ran three experiments: checking the DCG step table; comparing pointwise regression, listwise (XE-NDCG) and LambdaMART on synthetic search data with 20 products per query, with and without a query-specific scale shift; and learning naively and with IPW from click data with position bias.

```python
import numpy as np, pandas as pd, warnings
from lightgbm import LGBMRegressor, LGBMRanker
warnings.filterwarnings("ignore")

def dcg(rel, k): rel = np.asarray(rel)[:k]; return np.sum((2**rel - 1) / np.log2(np.arange(2, len(rel) + 2)))
def ndcg(rel, k): ideal = dcg(sorted(rel, reverse=True), k); return dcg(rel, k) / ideal if ideal > 0 else 0.0

# 1) Hand example: 5 products ranked by the model for one search and their true relevance grades (0-3)
rel = [2, 3, 0, 1, 2]
t = pd.DataFrame({"rank i": range(1, 6), "relevance": rel, "gain 2^rel - 1": [2**r - 1 for r in rel],
                  "discount log2(i+1)": np.log2(np.arange(2, 7)).round(3)})
t["contribution"] = (t["gain 2^rel - 1"] / t["discount log2(i+1)"]).round(3)
print("1) DCG step table"); print(t.to_string(index=False))
print(f"DCG@5 = {dcg(rel, 5):.3f}, with the ideal order {sorted(rel, reverse=True)} IDCG@5 = {dcg(sorted(rel, reverse=True), 5):.3f}, NDCG@5 = {ndcg(rel, 5):.3f}")

# Synthetic search data: 20 products per query; relevance depends on the relative position within the query
def data(nq, r, shift=True):
    X, y, g = [], [], []
    for q in range(nq):
        f = r.normal(size=(20, 5)); latent = f @ np.array([1.0, 0.8, -0.5, 0.3, 0.0]) + 0.5 * r.normal(size=20)
        if shift: f[:, :3] += r.normal(scale=2.0, size=3)        # scale that varies across queries (e.g. category price level)
        order = latent.argsort().argsort()                        # relative rank within the query
        lab = np.digitize(order, [10, 15, 18])                    # 0: bottom 10, 1, 2, 3: top 2
        X.append(f); y.append(lab); g.append(20)
    return np.vstack(X), np.concatenate(y), np.array(g)
def mean_ndcg(score, y, g, k=5):
    out, s = [], 0
    for n in g: o = np.argsort(-score[s:s + n]); out.append(ndcg(y[s:s + n][o], k)); s += n
    return np.mean(out)

rows = []
for shift in [False, True]:
    r = np.random.default_rng(0)
    Xtr, ytr, gtr = data(400, r, shift); Xte, yte, gte = data(200, r, shift)
    pw = LGBMRegressor(n_estimators=300, learning_rate=0.05, verbose=-1).fit(Xtr, ytr)
    pair = LGBMRanker(objective="rank_xendcg", n_estimators=300, learning_rate=0.05, verbose=-1).fit(Xtr, ytr, group=gtr)
    lam = LGBMRanker(objective="lambdarank", n_estimators=300, learning_rate=0.05, verbose=-1).fit(Xtr, ytr, group=gtr)
    rnd = np.random.default_rng(1).random(len(yte))
    rows.append(["yes" if shift else "no", f"{mean_ndcg(rnd, yte, gte):.3f}", f"{mean_ndcg(pw.predict(Xte), yte, gte):.3f}",
                  f"{mean_ndcg(pair.predict(Xte), yte, gte):.3f}", f"{mean_ndcg(lam.predict(Xte), yte, gte):.3f}"])
print("\n2) Mean NDCG@5 on test queries")
print(pd.DataFrame(rows, columns=["query-specific scale shift", "random", "pointwise (regression)", "listwise (XE-NDCG)", "LambdaMART"]).to_string(index=False))

# 3) Click data and position bias: the user examines rank i with probability 1/i
r = np.random.default_rng(2); Xtr, ytr, gtr = data(3000, r, False); Xte, yte, gte = data(200, r, False)
old = Xtr[:, 2] + 0.5 * Xtr[:, 0]                                        # old ranker: favours the 3rd feature, which is inversely related to relevance
click, weight, s = np.zeros(len(ytr)), np.ones(len(ytr)), 0
for n in gtr:
    o = np.argsort(-old[s:s + n]); pos = np.empty(n); pos[o] = np.arange(1, n + 1)
    seen = r.random(n) < 1 / pos                                          # examination probability (propensity) 1/rank
    click[s:s + n] = seen & (r.random(n) < ytr[s:s + n] / 3)              # if examined, clicked in proportion to relevance
    weight[s:s + n] = pos                                                 # IPW: 1 / propensity
    s += n
naive = LGBMRegressor(n_estimators=300, learning_rate=0.05, verbose=-1).fit(Xtr, click)
ipw = LGBMRegressor(n_estimators=300, learning_rate=0.05, verbose=-1).fit(Xtr, click * weight)   # target: click / propensity, expected value relevance/3
full = LGBMRegressor(n_estimators=300, learning_rate=0.05, verbose=-1).fit(Xtr, ytr)
print(f"\n3) Learning from clicks (click rate {click.mean():.3f})")
print(pd.DataFrame([["click = relevance (naive)", f"{mean_ndcg(naive.predict(Xte), yte, gte):.3f}"],
                    ["click / propensity (IPW target)", f"{mean_ndcg(ipw.predict(Xte), yte, gte):.3f}"],
                    ["true relevance labels (upper bound)", f"{mean_ndcg(full.predict(Xte), yte, gte):.3f}"]],
                   columns=["training", "test NDCG@5"]).to_string(index=False))
```

Output:

```
1) DCG step table
 rank i  relevance  gain 2^rel - 1  discount log2(i+1)  contribution
      1          2               3               1.000         3.000
      2          3               7               1.585         4.416
      3          0               0               2.000         0.000
      4          1               1               2.322         0.431
      5          2               3               2.585         1.161
DCG@5 = 9.008, with the ideal order [3, 2, 2, 1, 0] IDCG@5 = 10.823, NDCG@5 = 0.832

2) Mean NDCG@5 on test queries
query-specific scale shift random pointwise (regression) listwise (XE-NDCG) LambdaMART
                        no  0.271                  0.880              0.876      0.890
                       yes  0.262                  0.605              0.865      0.857

3) Learning from clicks (click rate 0.051)
                           training test NDCG@5
          click = relevance (naive)       0.651
    click / propensity (IPW target)       0.762
true relevance labels (upper bound)       0.902
```

What the results show:

- **Step table:** the code computes DCG@5 as 9.008, IDCG@5 as 10.823 and NDCG@5 as 0.832; it matches the hand calculation in the table.
- **Scale shift:** without a shift the three methods are close (pointwise 0.880, XE-NDCG 0.876, LambdaMART 0.890). When a common shift is added to each query's features, the pointwise model drops to 0.605, while the two ranking methods stay at 0.857–0.865. The pointwise model mistook the shift for relevance; the ranking methods look only at differences within the same query and are not affected. A random ranking scores 0.26–0.27.
- **Clicks:** the click rate is only 5.1%. The naive model that treats clicks as relevance stays at 0.651, because products favoured by the old ranker were seen more and clicked more. The model that divides clicks by the propensity rises to 0.762; the model trained on true labels gets 0.902. IPW reduces the bias but increases variance, so it does not fully replace true labels.

**In short:** methods that use the query structure are robust to query-specific shifts; if position bias in click data is not corrected, the model learns the old system's mistakes.

## Common problems and how to solve them

**The model does well on offline NDCG, but clicks do not rise in the live system.** Labels may come from clicks and carry position bias, or offline evaluation is limited to documents the old ranking showed. Apply a propensity correction and confirm the result with an A/B test.

**The pointwise model ranks some queries very badly.** There are query-specific scale differences. Normalise features within the query (use the difference from the query mean or the within-query rank), or switch to a pairwise/listwise method.

**Training and test queries are mixed.** If documents of the same query are in both training and test, the result is optimistic. Split at the query level, not the document level.

**Most queries have no relevant documents.** These queries make NDCG undefined or zero and contribute nothing to learning. Report them separately in evaluation, and down-weight or drop them in training.

**The model puts popular products at the top for every query.** Document-level features overpower query–document matching. Add interaction features (text similarity between query and document, category match), and control popularity as a separate term in re-ranking.

**The scores cannot be used for a threshold.** LambdaMART scores are meaningful only for ranking within a query. If an absolute probability is needed, add a separate pointwise model or a calibration layer.

**In short:** correct position bias in clicks, normalise features within the query, split at the query level, handle empty queries separately and do not mistake LambdaMART scores for probabilities.

## Test yourself

<details><summary>1. If the relevance grades of a ranking are 3, 0, 2 in order, what is DCG@3 (exponential gain)?</summary>

$7/1 + 0/1.585 + 3/2 = 7 + 0 + 1.5 = 8.5$.
</details>

<details><summary>2. In the same example, what is the ideal order and what is NDCG@3?</summary>

The ideal order is 3, 2, 0: $7/1 + 3/1.585 + 0 = 8.893$. NDCG@3 $= 8.5 / 8.893 \approx 0.956$.
</details>

<details><summary>3. Why is a pointwise model sensitive to query-specific scale shifts, and why is a pairwise model not?</summary>

A pointwise model predicts absolute labels and compares all queries on a common scale; it may mistake a common shift in a query's features for a difference in relevance. A pairwise model looks only at the score difference between two documents of the same query; a common shift does not change this difference.
</details>

<details><summary>4. Why can NDCG not be optimised directly with gradient descent? How does LambdaRank get around this?</summary>

NDCG depends on the ranking; when scores change slightly the ranking usually does not change, so the derivative is zero almost everywhere. Instead of writing a loss function, LambdaRank defines a gradient for each document directly: it multiplies RankNet's pair gradient by how much NDCG would change if the two documents swapped places.
</details>

<details><summary>5. A result is shown at rank 4, and the probability that users examine this rank is 0.25. If this result is clicked, what value does it get in the IPW target? Why?</summary>

$1/0.25 = 4$. Since the result is seen only a quarter of the time, each observed click counts four times; the expected value then equals the probability that the result would be clicked if seen, that is, its relevance.
</details>

<details><summary>6. You want to rank five campaigns to show a customer at a bank, but you will also use the campaign's acceptance probability for a budget calculation. Which approach suits better?</summary>

A pointwise model (e.g. a calibrated classifier predicting the acceptance probability). LambdaMART scores are meaningful only for ranking, not as probabilities. If desired, candidates can be picked with the pointwise probabilities and re-ranked with LambdaMART.
</details>

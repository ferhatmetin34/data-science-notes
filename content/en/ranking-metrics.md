## Why does this topic exist?

Imagine typing "Ottoman architecture" into a library's search box. The system finds 500 books, but we look only at the 10 results on the first page, and usually at the first three. If the book we want is at position 47, it means nothing to us that the system "found" it. A music app's "for you" list, an online shop's "you may also like" row and a news app's feed work the same way: the user looks at the top of the list and never sees the rest.

[Confusion matrix](#confusion) and [ROC](#roc-pr) metrics treat each prediction independently; it makes no difference whether a "right" prediction is first or hundredth in the list. **Ranking metrics** care about order: they measure how **high up** the good results are. This page covers the five most common: precision@k and recall@k, hit rate, MRR, MAP and NDCG. Then it looks at aspects of list quality these numbers can't measure (coverage, diversity, novelty) and at the limits of offline measurement.

> **In real life:** a podcast app shows a 10-show "just for you" row on each user's home screen. Before a new recommendation model goes live, the shows users listened to in the last two weeks are held out, the model is trained on older data, and the team measures how many of its 10 suggestions were actually listened to (NDCG@10 and hit rate@10). If the offline scores are good, the model is shown to 5% of users and listening time is measured with an A/B test.

**In short:** because users only look at the top of a list, the order of good results matters in search and recommendation systems; ranking metrics measure that order.

## Example: a search on a recipe site

On a recipe site, the search "easy vegan dessert" shows 8 results. Experts gave each recipe a **relevance grade** from 0 to 3: 3 exactly what was wanted, 2 good, 1 partly fitting, 0 irrelevant (not vegan, say). The catalogue has one more grade-1 recipe that isn't shown in the list; so there are 5 relevant recipes for this search in total.

| Rank | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Recipe | Baked apple oats | Chocolate mousse | Date balls | Cream cake | Banana ice cream | Rice pudding | Baklava | Chia pudding |
| Grade | 3 | 0 | 2 | 0 | 1 | 0 | 0 | 2 |

For precision, recall, MRR and MAP we split the grades into "relevant" (grade 1 and above) and "irrelevant"; NDCG uses the grades themselves.

## Precision@k, recall@k and hit rate

We look only at the first $k$ results of the list and compute [confusion matrix](#confusion) metrics there:

$$\text{P@}k = \frac{\text{relevant items in the top } k}{k}, \qquad \text{R@}k = \frac{\text{relevant items in the top } k}{\text{total relevant items}}$$

**Terms:**
- $k$: the number of results the user is assumed to look at; the first row of the screen, the first page, or the length of the recommendation row. 3 in the example.
- Relevant items in the top $k$: in the example 2 of the first 3 are relevant (apple oats and date balls).
- Total relevant items: all relevant items in the catalogue, including those not shown; 5 in the example.
- In the example P@3 $= 2/3 = 0.667$, R@3 $= 2/5 = 0.40$. For the whole list, P@8 $= 4/8 = 0.50$, R@8 $= 4/5 = 0.80$.

**Hit rate@k** asks whether there is **at least one** relevant item in the top $k$: 1 if so, 0 if not. Averaged over many users or queries, it answers "what share of users saw at least one useful thing in the list?". It is widely used in recommendation evaluations that hold out just one "right" item per user.

The shared weakness of these three is that they don't see the order **within** the top $k$: two relevant recipes at ranks 1 and 2 or at ranks 2 and 3 give the same P@3.

**In short:** precision@k measures how much of the top k is relevant, recall@k how much of the relevant set made the top k, hit rate whether the top k has at least one relevant item; none of them sees the order inside the top k.

## MRR: where is the first right answer?

In some searches the user needs a single right answer: a company's website, the answer to a question, a product code. What matters is how high the **first** relevant result is. The **reciprocal rank** (RR) is the inverse of the first relevant result's rank; **MRR** (mean reciprocal rank) is its average over queries:

$$\text{MRR} = \frac{1}{|Q|}\sum_{q \in Q} \frac{1}{\text{rank}_q}$$

**Terms:**
- $Q$: the set of evaluated queries (or users), $|Q|$ their number.
- $\text{rank}_q$: the rank of the first relevant result for query $q$. If there is no relevant result, the term counts as 0.
- $1/\text{rank}_q$: 1 if the first relevant result is at rank 1, 0.5 at rank 2, 0.333 at rank 3, 0.1 at rank 10.

**Example: three searches.** In the recipe search the first result is relevant: RR 1. A second search ("gluten-free breakfast") shows its first relevant result at rank 3: RR 0.333. In a third search ("15-minute dinner") the first result is relevant: RR 1. MRR $= (1 + 0.333 + 1)/3 = 0.778$.

MRR is simple and intuitive but never looks past the first relevant result: if the first result is relevant, RR is 1 even if the other 9 are all irrelevant. It falls short where several good results matter.

**In short:** MRR is the average inverse rank of the first relevant result; it suits cases where one right answer is sought, and ignores the rest.

## MAP: the average precision over all relevant results

**Average precision** (AP) computes the precision at the rank of each relevant result and averages them. It is the ranking version of the AP on the [PR curve page](#roc-pr). **MAP** (mean average precision) is AP averaged over queries.

$$\text{AP} = \frac{1}{\text{total relevant}}\sum_{i=1}^{n} \text{P@}i \cdot \text{rel}_i, \qquad \text{MAP} = \frac{1}{|Q|}\sum_{q \in Q} \text{AP}_q$$

**Terms:**
- $n$: the list length; 8 in the example.
- $\text{rel}_i$: 1 if the result at rank $i$ is relevant, 0 otherwise. So only the precisions at ranks holding relevant results are added up.
- $\text{P@}i$: the precision up to that rank.
- Total relevant: all relevant items in the catalogue (5 in the example). Some sources and libraries count only the relevant items found in the list; then the relevant recipe that isn't shown isn't penalized.

**In the example** the relevant results are at ranks 1, 3, 5 and 8. The precisions at those ranks are $1/1 = 1$, $2/3 = 0.667$, $3/5 = 0.60$ and $4/8 = 0.50$. They sum to 2.767; with 5 relevant items, AP $= 0.553$. The relevant recipe missing from the list stays in the denominator and lowers AP: an unfound relevant item counts as if found infinitely far down. In the small example in Murphy's book (relevance 1, 0, 1, 0, 1) AP is $(1 + 2/3 + 3/5)/3 \approx 0.76$; the structure is the same.

For three searches: the recipe search 0.553; gluten-free breakfast (2 relevant, at ranks 3 and 6) $(1/3 + 2/6)/2 = 0.333$; dinner (2 relevant, at ranks 1 and 2) 1. MAP $= (0.553 + 0.333 + 1)/3 = 0.629$.

**In short:** AP averages the precision at each relevant result's rank and accounts for all relevant items and their ranks; MAP averages it over queries.

## DCG and NDCG: graded relevance

The metrics so far counted a result only as "relevant" or "irrelevant". But exactly the recipe wanted (grade 3) and a partly fitting one (grade 1) aren't worth the same. **DCG** (discounted cumulative gain) counts each result's grade as a **gain** and shrinks it with a **discount** as its rank goes down. **NDCG** divides DCG by the DCG of the best possible ordering (IDCG), bringing it between 0 and 1 (Järvelin and Kekäläinen, 2002).

$$\text{DCG@}k = \sum_{i=1}^{k} \frac{\text{rel}_i}{\log_2(i + 1)}, \qquad \text{NDCG@}k = \frac{\text{DCG@}k}{\text{IDCG@}k}$$

**Terms:**
- $\text{rel}_i$: the grade of the result at rank $i$ (0 to 3); this is the gain.
- $1/\log_2(i + 1)$: the discount. 1 at rank 1, 0.631 at rank 2, 0.5 at rank 3, 0.387 at rank 5, 0.315 at rank 8. Because the logarithm grows slowly, the discount is gentle: a result at rank 8 is still worth a third of one at rank 1.
- $\text{IDCG@}k$: the ideal DCG, the DCG we'd get if all relevant items (including those in the catalogue) were sorted by grade from high to low.
- NDCG: between 0 and 1; 1 is a perfect ordering.

**In the example** the contributions of the first 3 results are $3/1 = 3$, $0$ and $2/2 = 1$; DCG@3 $= 4.0$. The ideal order would be 3, 2, 2, 1, 1, and its first three would give $3 + 2/1.585 + 2/2 = 5.262$. NDCG@3 $= 4.0/5.262 = 0.760$. For the whole list DCG@8 $= 3 + 1 + 0.387 + 0.631 = 5.018$, IDCG@8 $= 6.079$, NDCG@8 $= 0.825$.

**Sources define NDCG differently, and the results change.** Three differences are common:

1. **Gain:** the definition above uses the grade itself (linear gain; scikit-learn's `ndcg_score` does the same). The definition that spread from the search engine work of Burges et al. (2005) uses $2^{\text{rel}_i} - 1$, which rewards high grades far more (grade 3 = 7 points, grade 1 = 1 point). With it, the example's NDCG@3 is 0.818 and NDCG@8 0.877.
2. **Discount:** the definition in Murphy's book leaves the first result undiscounted and divides the rest by $\log_2 i$; rank 2 gets no discount at all there. With this definition the example's NDCG@8 is 0.745.
3. **Ideal list:** is IDCG computed with all relevant items in the catalogue, or only with the items in the shown list? scikit-learn's `ndcg_score` only knows the list it is given; it can't see the relevant recipe missing from the list, so it gives the example's NDCG@8 as 0.881 instead of 0.825.

The same system's NDCG can range from 0.745 to 0.881 depending on these three choices. When comparing two systems, use the same definition and state in the report which one it is.

**In short:** NDCG judges graded relevance and order together and is normalized by the ideal ordering; the gain, the discount and the ideal list differ between sources and change the result noticeably.

## Simulation: reorder the list

<!-- sim -->

**How to read the simulation:** the table on the left lists the recipes in the order shown; the number in the coloured box is the relevance grade (dark green 3, light grey 0). Use the arrow buttons to move a recipe up or down; the dashed orange line marks the edge of the top $k$. On the right chart the horizontal axis is the rank and the vertical axis each result's contribution to DCG (grade times discount). The coloured bars are the actual contributions, the dashed grey frames the contribution there would be without a discount, and the gap between them is what the discount takes away; the orange curve is how much a grade-3 result would contribute at each rank. The tiles show precision and recall at the chosen $k$, RR, AP and NDCG.

In the starting order P@3 is 0.667, RR 1, AP 0.553, NDCG@3 0.760. The "Best order" button lifts NDCG@8 to 0.937 but can't reach 1, because one relevant recipe in the catalogue isn't in the list; for the same reason AP stays at 0.80. Moving the rice pudding to first place drops RR to 0.5, while P@8 and R@8 don't change, because they ignore the order within the list. Moving the grade-3 apple oats below a grade-2 recipe leaves P, R, RR and AP almost unchanged while NDCG drops: only NDCG sees the difference between grades.

## Offline evaluation of recommender systems

In search engines, relevance grades are usually given by people. In recommender systems, "relevant" items are those the user interacts with **in the future**: how well does a model trained on past data predict the listens, clicks or purchases in the held-out period? The experiment in the Python section does this for a podcast app: 2,000 listeners, 500 shows, 20% of each listener's listens held out for testing. Three recommendation methods were compared.

| Method | HR@10 | P@10 | R@10 | MRR | MAP@10 | NDCG@10 | Coverage | Novelty |
|---|---|---|---|---|---|---|---|---|
| Random | 0.121 | 0.013 | 0.021 | 0.038 | 0.007 | 0.018 | 1.00 | 4.98 |
| Most popular | 0.473 | 0.064 | 0.114 | 0.173 | 0.042 | 0.094 | 0.04 | 2.41 |
| Taste model | 0.860 | 0.245 | 0.390 | 0.638 | 0.266 | 0.403 | 0.99 | 3.98 |

How to read the table: the first six columns are ranking metrics, higher is better. **Coverage** (catalogue coverage) is the share of the catalogue recommended to at least one user. **Novelty** measures how little-known the recommended shows are: the negative logarithm of popularity; a large value means less familiar things are recommended.

"Most popular" recommends the same 10 shows to everyone (among those they haven't heard). It shows nearly half the users at least one useful thing (HR 0.473), but uses only 4% of the catalogue and always recommends familiar things. The taste model leads clearly on every ranking metric and uses 99% of the catalogue. Random recommendations have the highest coverage and novelty but are useless: these two measures aren't goals on their own, they are balances to be read **alongside** the ranking metrics.

**The limits of offline scores.** Kaminskas and Bridge (2016) and the recommender systems literature repeat three warnings. First, past data is shaped by what the current system recommended: users could only listen to what they were shown; a good show a new model recommends but nobody was shown counts as "irrelevant". Second, popularity bias: popular items also appear often in the test data, so models leaning on popularity look better offline than they are. Third, the user's real response (how long they listened, whether they came back) can't be measured offline. So offline metrics are used to shortlist candidate models, and the final decision is made with an [A/B test](#ab-testi).

**Why aren't ranking metrics optimized directly?** As Murphy notes, these metrics depend on the ordering, so they aren't differentiable with respect to the model's parameters: nudging a score either doesn't change the ordering at all or changes it in a jump. So models are trained with differentiable **surrogate losses**: pointwise losses that predict each item's relevance, pairwise losses that learn which of two items should be higher (RankNet, for example), or listwise losses that consider the whole list. Methods like LambdaMART weight the gradients of pairwise losses by how much NDCG would change if the pair were swapped. LightGBM's and XGBoost's `lambdarank` objective uses this approach.

**In short:** in recommender systems, ranking metrics are computed on held-out future interactions and read together with coverage and novelty; offline scores carry the biases of the current system and of popularity, and the final decision is made with an A/B test.

## Which metric when?

| Situation | Suitable metric |
|---|---|
| The user wants a single right answer (navigational search, Q&A) | MRR, hit rate@1 or @3 |
| Several relevant results, all of equal value | MAP, precision@k, recall@k |
| Graded relevance (exactly right, partly right) | NDCG@k |
| The screen shows a fixed number of items (a row of 10) | The @k versions, with k = items on screen |
| One held-out item per user | Hit rate@k, MRR |
| Catalogue health and discovery matter | Coverage, novelty and diversity alongside ranking metrics |

## In Python

The code first writes the metrics from scratch and checks the recipe example's numbers, then compares three recommendation methods in a synthetic podcast app. The data is generated from hidden "taste" vectors for each listener and show and from the shows' popularity; the taste model knows these vectors with noise.

```python
import numpy as np, pandas as pd

def precision_at_k(rec, rel, k): return len(set(rec[:k]) & rel) / k
def recall_at_k(rec, rel, k): return len(set(rec[:k]) & rel) / len(rel)
def rr(rec, rel): return next((1 / (i + 1) for i, x in enumerate(rec) if x in rel), 0.0)
def ap_at_k(rec, rel, k):
    hits, s = 0, 0.0
    for i, x in enumerate(rec[:k]):
        if x in rel:
            hits += 1; s += hits / (i + 1)
    return s / min(len(rel), k)
def ndcg_at_k(rec, grade, k):                      # grade: item -> relevance (0 if missing)
    gains = np.array([grade.get(x, 0) for x in rec[:k]], float)
    disc = 1 / np.log2(np.arange(2, k + 2))
    ideal = np.sort(np.array(list(grade.values()), float))[::-1][:k]
    return (gains * disc[:len(gains)]).sum() / (ideal * disc[:len(ideal)]).sum()

# 1) The hand example: one recipe search, grades 0-3, five relevant recipes in the catalogue
ranked = ["r1", "r2", "r3", "r4", "r5", "r6", "r7", "r8"]
grade = {"r1": 3, "r3": 2, "r5": 1, "r8": 2, "r9": 1}            # r9 is relevant but was not shown
rel = set(grade)
res = {"P@3": precision_at_k(ranked, rel, 3), "R@3": recall_at_k(ranked, rel, 3), "RR": rr(ranked, rel),
       "AP@8": ap_at_k(ranked, rel, 8), "NDCG@3": ndcg_at_k(ranked, grade, 3), "NDCG@8": ndcg_at_k(ranked, grade, 8)}
print({key: round(float(v), 3) for key, v in res.items()})

# 2) A podcast app: 2,000 listeners, 500 shows; compare three recommenders offline
rng = np.random.default_rng(3)
U, I, d = 2000, 500, 8
pop = rng.zipf(1.6, I).clip(max=200).astype(float)                     # a few shows are very popular
uf, itf = rng.normal(size=(U, d)), rng.normal(size=(I, d))
affinity = uf @ itf.T + 0.6 * np.log(pop)                              # taste + popularity
listened = affinity + rng.gumbel(size=(U, I)) > np.quantile(affinity, 0.97)   # about 3% listened
train = listened & (rng.random((U, I)) < 0.8)                          # 80% of history for training
test = listened & ~train                                                # held-out listens to predict
users = np.where(test.sum(1) > 0)[0]
k = 10
recs = {
    "random": lambda u: rng.permutation(I),
    "most popular": lambda u: np.argsort(-train.sum(0)),
    "taste model": lambda u: np.argsort(-(uf[u] @ itf.T + 0.6 * np.log(pop) + rng.normal(0, 1.5, I))),
}
item_pop = train.mean(0)
rows = []
for name, f in recs.items():
    m, shown = [], set()
    for u in users:
        ranked = [i for i in f(u) if not train[u, i]][:k]                # never re-recommend what they heard
        rel_u = set(np.where(test[u])[0])
        shown |= set(ranked)
        m.append((len(set(ranked) & rel_u) > 0, precision_at_k(ranked, rel_u, k), recall_at_k(ranked, rel_u, k),
                  rr(ranked, rel_u), ap_at_k(ranked, rel_u, k), ndcg_at_k(ranked, {i: 1 for i in rel_u}, k),
                  np.mean(-np.log2(item_pop[ranked] + 1e-6))))
    m = np.array(m, float).mean(0)
    rows.append(dict(model=name, HR=m[0], **{"P@10": m[1], "R@10": m[2], "MRR": m[3], "MAP@10": m[4],
                     "NDCG@10": m[5]}, coverage=len(shown) / I, novelty=m[6]))
print(f"users evaluated: {len(users)}")
print(pd.DataFrame(rows).round(3).to_string(index=False))
```

Output:

```
{'P@3': 0.667, 'R@3': 0.4, 'RR': 1.0, 'AP@8': 0.553, 'NDCG@3': 0.76, 'NDCG@8': 0.825}
users evaluated: 1943
       model    HR  P@10  R@10   MRR  MAP@10  NDCG@10  coverage  novelty
      random 0.121 0.013 0.021 0.038   0.007    0.018      1.00    4.981
most popular 0.473 0.064 0.114 0.173   0.042    0.094      0.04    2.414
 taste model 0.860 0.245 0.390 0.638   0.266    0.403      0.99    3.975
```

Key points of the code: shows the user listened to during the training period were removed from the recommendation list, otherwise the model would recommend known things and score high. In this code the MAP@10 denominator is $\min(\text{total relevant}, k)$; this is a common adaptation because at most $k$ relevant items can be shown, and it differs from the "total relevant" definition in the hand example. Since listens are binary, all relevant items got grade 1 in NDCG. In real projects these functions can come from libraries such as `scikit-learn` (`ndcg_score`, `top_k_accuracy_score`), `ranx` or `recmetrics`; but, as shown above, you need to know the subtle differences between definitions.

## Common problems and how to fix them

**Comparing with different NDCG definitions.** The choice of gain, discount and ideal list moved the same system's NDCG between 0.745 and 0.881. *Fix:* evaluate all systems with the same code and report the definition used.

**Counting only the relevant items shown in the list.** If IDCG or the AP denominator uses only the relevant items in the list, a system that never retrieves relevant items isn't penalized. *Fix:* where possible use an evaluation set that knows all relevant items in the catalogue; otherwise state this limitation in the report.

**Recommending items the user already knows.** If items interacted with in the training period stay in the recommendations, scores inflate. *Fix:* remove known items from the list, or evaluate the "re-recommendation" scenario separately and explicitly.

**Mixing random splits with time.** If interactions are split at random, the model predicts the past by seeing the future. *Fix:* split by time (hold out interactions after a given date); the logic of [time series backtesting](#ts-backtest) applies here too.

**Popularity bias.** Popular items appear often in the test data, so even the most-popular list looks good, and models leaning on popular items are rewarded. *Fix:* always put the "most popular" baseline in the table; read results with coverage and novelty; if needed use popularity-weighted (inverse propensity) metrics.

**Treating the offline score as the final decision.** An offline improvement doesn't always show up live. *Fix:* use offline metrics for shortlisting and make the final decision with an A/B test that measures user behaviour.

**Deciding with few queries.** In a 20-query evaluation, a 0.05 difference in MRR can be luck. *Fix:* bootstrap confidence intervals at the query or user level, paired tests (the difference between two systems on the same queries).

**In short:** the common problems with ranking metrics are definition differences, missing relevant items, recommending known items, splits that ignore time, popularity bias, over-trusting offline scores, and deciding with few queries.

## Test yourself

<details><summary>1. The relevance sequence is 0, 0, 1, 0, 1 (2 relevant in total). What are RR, P@3, R@3 and AP?</summary>

RR $= 1/3 = 0.333$. P@3 $= 1/3$. R@3 $= 1/2$. AP: the relevant items are at ranks 3 and 5, with precisions $1/3$ and $2/5$; AP $= (0.333 + 0.4)/2 = 0.367$.
</details>

<details><summary>2. Two systems have the same P@5. One shows its relevant results at ranks 1-2-3, the other at ranks 3-4-5. Which metrics see the difference?</summary>

P@5 and R@5 don't. MRR (1 versus 0.333), AP and NDCG do; all of them rate the first system higher.
</details>

<details><summary>3. Compute DCG@3 with linear gain for a list with grades 2, 0, 1.</summary>

$2/1 + 0/1.585 + 1/2 = 2.5$.
</details>

<details><summary>4. In a news app, evaluation holds out the single story each user actually read. Which metrics make sense?</summary>

With one relevant item per user, hit rate@k and MRR are natural choices; NDCG@k can be used too (with one relevant item it equals $1/\log_2(\text{rank}+1)$). Precision@k can be at most $1/k$, so it is hard to interpret.
</details>

<details><summary>5. A recommendation model beats the "most popular" list on every ranking metric, but its coverage is 3%. What should you think?</summary>

The model most likely leans on a small subset of popular items; most of the catalogue is never recommended. That means good short-term scores but, in the long run, poor discovery and imbalance for sellers or content creators. Add novelty and diversity measures, check offline popularity bias, and confirm the result with an A/B test.
</details>

<details><summary>6. Why can't ranking metrics be optimized directly with gradient descent?</summary>

The metrics depend on the ordering; a small change in scores either doesn't change the ordering at all (zero gradient) or changes it in a jump when two items swap (no derivative). So models are trained with differentiable surrogate losses (pointwise, pairwise, listwise; LambdaRank, for example).
</details>

## Why this topic?

An e-commerce site has hundreds of thousands of products and a music app tens of millions of songs; a user can see only a tiny fraction of them. A **recommender system** is a model that picks, for each user, the few items in this large catalogue most likely to interest them. Which product or campaign to show which customer in banking, which story to feature on a news site, which video comes next on a video platform: all are instances of this problem. It has three distinctive difficulties: the data is very **sparse** (each user interacts with a few per mille of the items), the observed interactions are not random (people choose things they expect to like, and the system shows what it already recommends), and the goal is not to predict a number but to produce a good **ranking**. This page covers the main families of methods (content-based, collaborative filtering, matrix factorization), the theoretical links between them, and what works and what does not in a real system.

**In short:** A recommender system produces an interest score for the items each user has not seen from a sparse user-item interaction matrix and ranks the highest-scoring items; methods derive that score from item features, from similar users, or from hidden taste dimensions.

## Setting up the problem: the user-item matrix

Every method starts from the **user-item matrix**: rows are users, columns are items (products, films, songs), cells are interactions. Interactions come in two kinds. **Explicit feedback** is a rating the user gives on purpose (1-5 stars, like/dislike); it carries a lot of information but is scarce. **Implicit feedback** is a signal inferred from behaviour (clicks, purchases, listening time, add-to-basket); it is plentiful but noisy and is observed only in the positive direction: not having bought a product does not mean disliking it, perhaps the user never saw it.

The empty cells of the matrix are **missing not at random** (MNAR). Users watch and rate films of genres they like, and popular products get far more interactions. So the mean of observed ratings is usually higher than the mean of the whole matrix, and "filling the empty cells" and "finding what the user will actually choose" are different problems.

There are two basic tasks. **Rating prediction** is predicting the rating of an empty cell and is measured by RMSE (the Netflix Prize focused on this task). **Top-N recommendation** is giving each user a list of N items and is measured with [ranking metrics](#ranking-metrics) (hit rate, recall@k, NDCG). In practice the real task is the second one.

**In short:** The user-item matrix is sparse and its gaps are not random; rating prediction and ranking are different tasks, and in real systems ranking is what matters.

## Content-based filtering

The most intuitive approach is to recommend items that **resemble** items the user liked before. Each item is represented by a feature vector (category, brand, the TF-IDF vector of its description, an image embedding); the user's profile is a weighted average of the vectors of the items they interacted with, and candidate items are ranked by cosine similarity to that profile.

Its advantage is that it needs no data from other users: a newly added product can be recommended even with no interactions, because its features are known (no item cold start), and it can be explained as "we recommended this because it resembles that". Its drawback is that it keeps the user inside familiar territory (**overspecialization**): someone who reads crime novels is always offered crime novels, and unexpected but welcome discoveries (**serendipity**) do not appear. Its quality also depends on the features; two films can share a genre while one is excellent and the other terrible, and the feature vector cannot see that.

**In short:** Content-based filtering recommends items similar to a user profile built from item features; it can recommend new items and is explainable, but it keeps the user in familiar territory.

## Collaborative filtering: similar users, similar items

**Collaborative filtering** (CF) does not use item features at all; it looks only at the interaction matrix. The idea: users who showed similar tastes in the past will like similar things in the future. It comes in two forms. **User-based CF** finds users similar to the target user and takes a weighted average of their ratings. **Item-based CF** finds items similar to the target item that the user has already rated and predicts from the user's ratings of those items. The item-based prediction is

$$\hat r_{ui} = \bar r_u + \frac{\sum_{j \in N_k(i;\,u)} s_{ij}\,(r_{uj} - \bar r_u)}{\sum_{j \in N_k(i;\,u)} \lvert s_{ij}\rvert}, \qquad s_{ij} = \frac{\sum_{v} (r_{vi} - \bar r_v)(r_{vj} - \bar r_v)}{\sqrt{\sum_{v} (r_{vi} - \bar r_v)^2}\sqrt{\sum_{v} (r_{vj} - \bar r_v)^2}}$$

**Terms:**
- $\hat r_{ui}$: the predicted rating of user $u$ for item $i$.
- $\bar r_u$: the mean of user $u$'s ratings; some users give everyone 4-5, others 2-3, and this difference is removed.
- $r_{uj} - \bar r_u$: how much the user liked item $j$ relative to their own mean (the deviation).
- $N_k(i;\,u)$: the $k$ items most similar to $i$ among those $u$ has rated.
- $s_{ij}$: **adjusted cosine** similarity; the cosine between the mean-removed ratings of users ($v$) who rated both items. $+1$ means "the same people like both", $-1$ means "those who like one dislike the other".

Item-based CF is more common in large systems (Amazon's 2003 paper popularised it): there are fewer items than users, item similarities change more slowly and can be precomputed, and recommendations can be explained as "because you bought this".

**Worked example.** In a book club four readers rated four books from 1 to 5; reader A has not read the History book yet.

| reader | Crime 1 | Crime 2 | Popular science | History | mean |
|---|---|---|---|---|---|
| A | 5 | 4 | 1 | **?** | 3.33 |
| B | 4 | 5 | 2 | 1 | 3 |
| C | 1 | 2 | 5 | 4 | 3 |
| D | 2 | 1 | 4 | 5 | 3 |

First we compute the similarity of History to the other books using the deviations from the mean of readers B, C and D, who rated both. History's deviations are $(-2, 1, 2)$.

| book | deviations (B, C, D) | numerator $\sum$ products | denominator | $s_{\text{History},\,j}$ |
|---|---|---|---|---|
| Crime 1 | $(1, -2, -1)$ | $-2 - 2 - 2 = -6$ | $\sqrt{9 \cdot 6} = 7.35$ | $-0.816$ |
| Crime 2 | $(2, -1, -2)$ | $-4 - 1 - 4 = -9$ | $\sqrt{9 \cdot 9} = 9$ | $-1.000$ |
| Popular science | $(-1, 2, 1)$ | $2 + 2 + 2 = 6$ | $7.35$ | $0.816$ |

Then we weight A's deviations from their own mean on these books by the similarities:

| book | $s$ | A's deviation $r_{Aj} - 3.33$ | $s \times$ deviation |
|---|---|---|---|
| Crime 1 | $-0.816$ | $1.67$ | $-1.361$ |
| Crime 2 | $-1.000$ | $0.67$ | $-0.667$ |
| Popular science | $0.816$ | $-2.33$ | $-1.905$ |
| **total** | $\sum\lvert s\rvert = 2.633$ | | $-3.933$ |

The prediction is $\hat r_{A,\text{History}} = 3.33 + (-3.933 / 2.633) = 1.84$. Read it like this: those who like History dislike the crime novels and like popular science; A does the exact opposite, so A will most likely not like History. All three terms point the same way.

The problems of memory-based CF come from sparsity. In real data the number of users who rated both items is often one or two, and a similarity computed from so few common observations easily reaches $\pm 1$. So similarities are shrunk by the number of common users (**shrinkage**: $s_{ij} \cdot n_{ij}/(n_{ij} + \beta)$). Also, for $m$ items the similarity matrix has $m^2$ entries.

**In short:** Collaborative filtering predicts from the ratings of similar users or similar items without looking at item features; item-based CF weights the user's ratings of similar items by their similarities.

## Matrix factorization: hidden taste dimensions

Memory-based CF keeps a separate similarity for each pair of users or items. **Matrix factorization** (MF) instead represents every user and every item by a vector in the same $k$-dimensional **latent factor** space and explains the rating by the inner product of the two vectors:

$$\hat r_{ui} = \mu + b_u + b_i + \mathbf p_u^\top \mathbf q_i$$

**Terms:**
- $\mu$: the global mean of all ratings.
- $b_u$: the **user bias**; how generous or stingy the user is overall.
- $b_i$: the **item bias**; how much the item is liked overall.
- $\mathbf p_u \in \mathbb R^k$: the user's hidden taste vector; each component shows how much weight they give to a dimension (for example "fiction or non-fiction").
- $\mathbf q_i \in \mathbb R^k$: the item's position on the same dimensions.
- $\mathbf p_u^\top \mathbf q_i$: the personal fit; positive when the user's taste and the item's features point the same way.
- $k$: the number of latent factors; usually chosen between 10 and 200.

This is a low-rank approximation $R \approx \mathbf 1\mu + PQ^\top$ and a relative of [PCA](#pca) and the SVD. The difference: the SVD is applied to a full matrix with every cell known; in a rating matrix more than 95% of the cells are empty, and filling them with zeros or means before an SVD treats missing information as data. MF solves the following problem over the **observed** cells only:

$$\min_{P,\,Q,\,b} \sum_{(u,i) \in \Omega} \big(r_{ui} - \mu - b_u - b_i - \mathbf p_u^\top \mathbf q_i\big)^2 + \lambda\Big(\sum_u \lVert \mathbf p_u\rVert^2 + \sum_i \lVert \mathbf q_i\rVert^2 + \sum_u b_u^2 + \sum_i b_i^2\Big)$$

**Terms:**
- $\Omega$: the set of observed (user, item) pairs; the sum runs over these only.
- $\lambda$: the **regularization** coefficient. It pulls the vector of a user with few ratings towards zero, so an extreme taste vector is not learned from a handful of ratings.
- $\lVert \cdot \rVert^2$: the sum of squares of a vector (L2 penalty).

This problem is not jointly convex in $P$ and $Q$, but with one fixed it is a ridge regression in the other. **Alternating least squares** (ALS) uses this structure: with $Q$ fixed, each user's vector has a closed form, $\mathbf p_u = (Q_u^\top Q_u + \lambda I)^{-1} Q_u^\top \mathbf r_u$ ($Q_u$ holds the vectors of the items the user rated); then $P$ is fixed and the items are updated, and so on. Each step decreases the objective, and since users are updated independently it parallelises easily (this is the ALS in Spark MLlib). Alternatively, **stochastic gradient descent** (SGD) uses the error $e_{ui} = r_{ui} - \hat r_{ui}$ of each observed rating for the update $\mathbf p_u \leftarrow \mathbf p_u + \eta(e_{ui}\mathbf q_i - \lambda \mathbf p_u)$; this is Funk's method, known as "SVD" in the Netflix Prize.

The link between MF and memory-based CF is clear too: the more two items' vectors point the same way, the more the users who like them overlap. Similarity now comes not from sparse common ratings but from a compressed representation learned from all the data, which is why MF is more robust on sparse data.

**Worked example (continued).** We fitted a $k = 2$ MF to the book club matrix ($\lambda = 0.1$, ALS). The learned book vectors and the completed matrix are:

| book | factor 1 | factor 2 | A's completed rating |
|---|---|---|---|
| Crime 1 | 1.00 | $-0.98$ | 5.01 (observed 5) |
| Crime 2 | 1.35 | 0.33 | 4.01 (observed 4) |
| Popular science | $-1.00$ | 0.99 | 1.12 (observed 1) |
| History | $-1.33$ | $-0.42$ | **2.25** (prediction) |

<svg viewBox="0 0 440 250" width="100%" style="max-width:540px" role="img" aria-label="Four readers and four books in a two-dimensional hidden taste space">
<line x1="40" y1="120" x2="400" y2="120" stroke="currentColor" stroke-opacity=".3"/><line x1="220" y1="20" x2="220" y2="230" stroke="currentColor" stroke-opacity=".3"/>
<text x="398" y="112" font-size="11" fill="currentColor" text-anchor="end">factor 1: fiction →</text><text x="226" y="30" font-size="11" fill="currentColor">factor 2</text>
<rect x="285" y="183.6" width="10" height="10" fill="#e03131"/><rect x="309.5" y="91.9" width="10" height="10" fill="#e03131"/><rect x="145" y="45.7" width="10" height="10" fill="#e03131"/><rect x="121.9" y="144.4" width="10" height="10" fill="#e03131"/>
<circle cx="285.8" cy="192.1" r="6" fill="#1c7ed6" fill-opacity=".8"/><circle cx="314.5" cy="94.8" r="6" fill="#1c7ed6" fill-opacity=".8"/><circle cx="149.3" cy="52.8" r="6" fill="#1c7ed6" fill-opacity=".8"/><circle cx="125.5" cy="145.2" r="6" fill="#1c7ed6" fill-opacity=".8"/>
<text x="300" y="210" font-size="11" fill="currentColor">A · Crime 1</text><text x="326" y="88" font-size="11" fill="currentColor">B · Crime 2</text><text x="160" y="44" font-size="11" fill="currentColor">C · Popular science</text><text x="60" y="172" font-size="11" fill="currentColor">D · History</text>
<text x="40" y="244" font-size="11" fill="#1c7ed6">● reader</text><text x="110" y="244" font-size="11" fill="#e03131">■ book</text>
</svg>

The first factor separates the crime novels ($+1.00$ and $+1.35$) from the non-fiction books ($-1.00$ and $-1.33$); nobody told the model about this dimension, it emerged from the ratings by itself. In the figure each reader sits right next to their favourite book. A is in the half opposite the History book, and the prediction is 2.25. Item-based CF predicted 1.84; the two methods point the same way, and MF is a little more cautious because of regularization.

**In short:** Matrix factorization places users and items in a shared hidden factor space and explains the rating by bias terms plus an inner product; it is learned from the observed cells only, with regularization, using ALS or SGD.

## Implicit feedback and ranking

Click and purchase data has no "rating"; only whether an interaction happened and how intense it was are known. Hu, Koren and Volinsky (2008) adapted MF for this: each cell gets a **preference** $p_{ui} = 1$ (if there is an interaction) or 0 and a **confidence** $c_{ui} = 1 + \alpha\, r_{ui}$; the objective covers **all** cells:

$$\min_{P,\,Q} \sum_{u,\,i} c_{ui}\big(p_{ui} - \mathbf p_u^\top \mathbf q_i\big)^2 + \lambda\Big(\sum_u \lVert \mathbf p_u\rVert^2 + \sum_i \lVert \mathbf q_i\rVert^2\Big)$$

**Terms:**
- $p_{ui}$: 1 if the user interacted with the item, 0 otherwise.
- $r_{ui}$: the intensity of the interaction (number of purchases, number of plays).
- $c_{ui}$: how much the cell is trusted; empty cells enter with weight 1 as a "weak no", intense interactions with high weight as a "strong yes".
- $\alpha$: how fast intensity turns into confidence; the paper suggests around 40.

Leaving out the empty cells does not work here, because all observed cells are 1 and the model would drive the error to zero by saying 1 to everything. Including all cells means billions of terms; ALS computes them at the cost of the observed cells only, through the decomposition $Q^\top C_u Q = Q^\top Q + Q^\top (C_u - I) Q$, because $Q^\top Q$ is computed once and reused for all users.

Another approach optimises the ranking directly. **BPR** (Bayesian personalized ranking; Rendle et al., 2009) uses, for each user, pairs "item $i$ the user interacted with should rank above item $j$ they did not" and maximises $\sum \log \sigma(\hat x_{ui} - \hat x_{uj})$. This is the recommender counterpart of the pairwise approach on the [learning to rank](#learning-to-rank) page.

Being good at rating prediction does not mean giving a good list. In the Python section, an MF model that is clearly better than the bias model at rating prediction finds the held-out interaction in the top 10 only 6% of the time when the list is ranked by predicted rating; a list ranked by popularity finds it 38% of the time. The reason is the MNAR structure: MF answers "how would this user rate this film if they watched it", not "which film will this user watch". Niche items with high predicted ratings that nobody watches rise to the top of the list. Cremonesi et al. (2010) showed the same result on Netflix data.

**In short:** With implicit feedback, empty cells enter the model as low-confidence negatives (implicit ALS) or the ranking is learned directly from pairs (BPR); a model that predicts ratings well may not give a good recommendation list.

## In real systems: cold start, popularity and feedback

**Cold start.** A new user's or item's row is empty, and CF and MF can say nothing about it. In the Python experiment, for users with fewer than 5 training ratings MF's error (1.067) is only slightly better than the bias model's (1.113); for users with more than 20 ratings the gap is large (0.784 vs 0.979). *How to address:* Show new users popular or locally popular items, ask for a few preferences at sign-up, move to **hybrid** models that use content features and demographics (a new item gets a vector thanks to its features). **Factorization machines** and **two-tower** neural networks do this systematically by embedding user and item features together with identities in the same hidden space.

**Popularity bias.** Popular items get more interactions, and models recommend them more. In the experiment 66% of implicit ALS recommendations come from the most popular 10% of items, which account for 45% of interactions: the model amplifies popularity. *How to address:* Correct scores for popularity (inverse propensity weighting), add diversity or novelty criteria to the list, and track catalogue coverage separately.

**Feedback loop.** The system shows only what it recommends, users click only what is shown, and the model is retrained on those clicks. An item that is never shown can never collect data. *How to address:* Set aside a small share of recommendations for exploration ([multi-armed bandits](#bandit)), log impressions and train the model conditional on exposure.

**Evaluation.** A random test split leaks the future: interactions the user will make later appear in training. *How to address:* Split by time or hold out each user's last interaction (leave-last-out), pick metrics as on the [ranking metrics](#ranking-metrics) page, and confirm offline results with an A/B test.

**Two-stage architecture.** Scoring millions of items one by one for every user is expensive. Real systems first select a few hundred candidates with a fast **retrieval** stage (approximate nearest neighbour search on MF or two-tower embeddings), then order them with a **ranking** model that uses rich features (gradient boosting or a deep network).

**In short:** In real systems the main difficulties are cold start, popularity amplifying itself and recommendations producing their own data; hybrid models, exploration and time-based evaluation are used against them.

## Which method when?

| method | strength | weakness | typical use |
|---|---|---|---|
| Popularity | Very simple, a strong benchmark; works for new users | Not personal, amplifies popularity | Cold start, home page, benchmark |
| Content-based | Works for new items, explainable | Keeps users in familiar territory, depends on feature quality | News, job ads, text-heavy catalogues |
| Item-based CF | Simple, explainable ("people who bought this also bought"), precomputable | Noisy similarities on sparse data, memory quadratic in the number of items | Similar products, basket completion |
| Matrix factorization | Robust on sparse data, scales, learns hidden dimensions | Cold start, factors may not be interpretable | Catalogues with plenty of rating or interaction data |
| Implicit ALS, BPR | Suited to click and purchase data, focused on ranking | Need tuning of confidence weights and negative sampling | E-commerce, music, video |
| Hybrid, two-tower, factorization machines | Combine features and identities, reduce cold start | More complex, need more data | Large-scale production systems |

## Limitations and how to address them

- **Sparsity.** Common ratings are few and similarities are noisy. *How to address:* Shrinkage in similarities, low-dimensional representation with matrix factorization, using implicit signals (views, add-to-basket) as well.
- **Cold start.** *How to address:* Popularity, asking for preferences at sign-up, hybrid models with content and demographic features.
- **Overfitting.** Extreme vectors are learned for users with few ratings. *How to address:* Choose $\lambda$ and $k$ on a validation set; a large $k$ only works with strong regularization.
- **MNAR and popularity bias.** *How to address:* Propensity correction, diversity and coverage criteria, logging impression data.
- **Interpretability.** The meaning of latent factors is not always clear. *How to address:* Name factors by looking at their highest-loading items, show item-based similarities for explanations.
- **Scale.** Scoring every item is expensive. *How to address:* Two-stage retrieval and ranking, approximate nearest neighbour indexes.

## Where do the sources differ?

| Topic | Koren, Bell and Volinsky (2009); the Netflix Prize tradition | Aggarwal (Recommender Systems: The Textbook) | Hu, Koren and Volinsky (2008); Rendle et al. (2009) | Industry papers (YouTube 2016, two-tower models) |
|---|---|---|---|---|
| Main task | Rating prediction, RMSE | Rating prediction and ranking together | Ranking, implicit data | Ranking and business metrics |
| Core model | Bias terms plus MF, temporal effects | Classifies all families systematically | Confidence-weighted MF, pairwise BPR | Deep networks for retrieval and ranking |
| Training | SGD and ALS | Both | ALS (implicit), SGD (BPR) | Mini-batch SGD, negative sampling |
| Evaluation | Randomly held-out ratings | Discusses the pitfalls of offline metrics | Ranking metrics | Online A/B tests |

## Simulation: matrix factorization

<!-- sim -->

A few things worth trying:

- With the defaults ($k = 3$, $\lambda = 2$, 15% density) MF test RMSE is 0.763; the bias-only model gives 0.980 and the noise floor is 0.595. Since the true taste dimension is 3, the model captures most of the personal taste.
- Set $\lambda$ to 0: training error drops to 0.471 but test error rises to 1.245; the vectors learned for users with few ratings are extreme. With $k = 12$ and $\lambda = 0$ training error falls to 0.049 and test error rises to 4.45.
- Raise $\lambda$ to 30: the factors are pushed to zero and MF returns exactly to the bias model (0.980).
- $k = 12$, $\lambda = 2$: test error is 0.843; regularization makes the extra factors partly harmless, but it is still worse than the right dimension (0.763).
- Lower the density to 5%: MF (1.063) is barely better than the bias model (1.064); about 5 training ratings per user are not enough to learn personal taste. At 30% MF drops to 0.693.

## In Python

We ran four experiments: checking the item-based prediction and the two-dimensional MF of the book club example; comparing the global mean, biases, item-based kNN and MF with different $k$ and $\lambda$ on synthetic ratings for 600 users and 400 films, with error by user activity; comparing popularity and implicit ALS on implicit data in two scenarios; and how an MF trained for rating prediction behaves in a top-N list.

```python
import warnings
import numpy as np, pandas as pd
warnings.filterwarnings("ignore")
pd.set_option("display.width", 120)

# 1) Hand-worked example: a book club with 4 readers and 4 books; reader A's rating of the History book is unknown
books = ["Crime 1", "Crime 2", "Popular science", "History"]
R = np.array([[5, 4, 1, np.nan], [4, 5, 2, 1], [1, 2, 5, 4], [2, 1, 4, 5.]]); m = ~np.isnan(R)
umean = np.array([np.nanmean(R[a]) for a in range(4)]); Cm = np.where(m, R - umean[:, None], 0)
def sim(j, k):                       # adjusted cosine: ratings with the user mean removed
    o = m[:, j] & m[:, k]; a, b = Cm[o, j], Cm[o, k]; return a @ b / np.sqrt((a @ a) * (b @ b))
s = np.array([sim(3, j) for j in range(3)]); dev = R[0, :3] - umean[0]
print(pd.DataFrame({"book": books[:3], "similarity to History": s.round(4), "A's deviation": dev.round(3), "product": (s * dev).round(4)}).to_string(index=False))
print("item-based prediction:", round(umean[0] + (s * dev).sum() / np.abs(s).sum(), 3))
mu = np.nanmean(R); g = np.random.default_rng(0); X = g.normal(0, .5, (4, 2)); Y = g.normal(0, .5, (4, 2))
for _ in range(200):                   # k = 2 dimensional matrix factorization, ALS
    for a in range(4): o = m[a]; X[a] = np.linalg.solve(Y[o].T @ Y[o] + .1 * np.eye(2), Y[o].T @ (R[a, o] - mu))
    for b in range(4): o = m[:, b]; Y[b] = np.linalg.solve(X[o].T @ X[o] + .1 * np.eye(2), X[o].T @ (R[o, b] - mu))
print(pd.DataFrame(np.round(mu + X @ Y.T, 2), index=["A", "B", "C", "D"], columns=books).to_string())
print(pd.DataFrame(np.round(Y, 2), index=books, columns=["factor 1", "factor 2"]).to_string())

# 2) Rating prediction: 600 users, 400 films, 4 true taste dimensions, 4% observed ratings
rng = np.random.default_rng(13); U, I = 600, 400
P = rng.normal(0, 1, (U, 4)); Q = rng.normal(0, 1, (I, 4))
truth = 3.4 + rng.normal(0, .4, U)[:, None] + rng.normal(0, .6, I)[None, :] + 0.45 * P @ Q.T
pop = (np.arange(1, I + 1) ** -0.8)[rng.permutation(I)]; act = rng.lognormal(0, .8, U)
p = np.outer(act, pop); observed = rng.uniform(size=(U, I)) < np.clip(p / p.mean() * 0.04, 0, 1)
Rt = np.clip(np.round(truth + rng.normal(0, .5, (U, I))), 1, 5)
u, i = np.nonzero(observed); r = Rt[u, i]; n = len(r)
perm = rng.permutation(n); te, tr = perm[:n // 5], perm[n // 5:]
rmse = lambda pred, idx: round(float(np.sqrt(np.mean((r[idx] - pred) ** 2))), 4)
mu = r[tr].mean(); bu, bi = np.zeros(U), np.zeros(I)
for _ in range(10):                    # bias terms, regularization 5
    bi = np.bincount(i[tr], r[tr] - mu - bu[u[tr]], I) / (np.bincount(i[tr], None, I) + 5)
    bu = np.bincount(u[tr], r[tr] - mu - bi[i[tr]], U) / (np.bincount(u[tr], None, U) + 5)
resid = r[tr] - mu - bu[u[tr]] - bi[i[tr]]
ku = [np.where(u[tr] == a)[0] for a in range(U)]; ki = [np.where(i[tr] == b)[0] for b in range(I)]
def als(k, lam, it=15):
    g = np.random.default_rng(0); X = g.normal(0, .1, (U, k)); Y = g.normal(0, .1, (I, k))
    for _ in range(it):
        for a in range(U): Yi = Y[i[tr][ku[a]]]; X[a] = np.linalg.solve(Yi.T @ Yi + lam * np.eye(k), Yi.T @ resid[ku[a]])
        for b in range(I): Xu = X[u[tr][ki[b]]]; Y[b] = np.linalg.solve(Xu.T @ Xu + lam * np.eye(k), Xu.T @ resid[ki[b]])
    return X, Y
pred = lambda X, Y, idx: mu + bu[u[idx]] + bi[i[idx]] + np.sum(X[u[idx]] * Y[i[idx]], 1)
print("ratings", n, "| density", round(n / U / I, 4))
rows = [["global mean", "-", "-", rmse(np.full(len(te), mu), te)], ["bias terms", "-", "-", rmse(mu + bu[u[te]] + bi[i[te]], te)]]
for k, lam in [(1, 1), (4, 1), (4, 15), (16, 1), (16, 5)]:
    X, Y = als(k, lam); rows.append([f"MF k={k}, λ={lam}", rmse(pred(X, Y, tr), tr), "", rmse(pred(X, Y, te), te)])
M = np.zeros((U, I)); Mk = np.zeros((U, I), bool); M[u[tr], i[tr]] = resid; Mk[u[tr], i[tr]] = True
S = (M.T @ M) / np.outer(np.sqrt((M ** 2).sum(0)), np.sqrt((M ** 2).sum(0))).clip(1e-9)
common = Mk.T.astype(float) @ Mk.astype(float); S = S * common / (common + 10); np.fill_diagonal(S, 0)
def knn(a, b, k=20):
    c = np.where(Mk[a])[0]; ss = S[b, c]; o = np.argsort(-np.abs(ss))[:k]; d = np.abs(ss[o]).sum()
    return mu + bu[a] + bi[b] + (ss[o] @ M[a, c[o]] / d if d > 0 else 0)
rows.append(["item-based kNN (k=20)", "-", "", rmse(np.array([knn(u[t], i[t]) for t in te]), te)])
rows.append(["true mean (unreachable floor)", "-", "", rmse(truth[u[te], i[te]], te)])
print(pd.DataFrame(rows, columns=["model", "train RMSE", "", "test RMSE"]).drop(columns="").to_string(index=False))
X, Y = als(4, 1); cnt = np.bincount(u[tr], None, U); pt = pred(X, Y, te); groups = []
for a, b in [(0, 5), (5, 20), (20, 10 ** 4)]:
    s_ = (cnt[u[te]] >= a) & (cnt[u[te]] < b)
    groups.append([f"{a}-{b if b < 10**4 else '∞'}", int(s_.sum()), rmse((mu + bu[u[te]] + bi[i[te]])[s_], te[s_]), rmse(pt[s_], te[s_])])
print(pd.DataFrame(groups, columns=["user's training ratings", "test ratings", "bias RMSE", "MF RMSE"]).to_string(index=False))

# 3) Top-N recommendation: implicit feedback, one interaction held out per user; popularity vs implicit ALS
def scenario(taste, exponent, seed=5, U=600, I=400):
    g = np.random.default_rng(seed); P = g.normal(0, 1, (U, 4)); Q = g.normal(0, 1, (I, 4))
    af = P @ Q.T; af = (af - af.mean()) / af.std(); pop = (np.arange(1, I + 1) ** -exponent)[g.permutation(I)]
    p = np.outer(g.lognormal(0, .8, U), pop) * np.exp(taste * af); B = (g.uniform(size=(U, I)) < np.clip(p / p.mean() * 0.04, 0, 1)).astype(float)
    held = []
    for a in range(U):
        its = np.where(B[a] > 0)[0]
        if len(its) >= 5: b = g.choice(its); B[a, b] = 0; held.append((a, b))
    def hit(skor):
        h = 0
        for a, b in held: s = skor(a).astype(float).copy(); s[B[a] > 0] = -np.inf; h += np.sum(s > s[b]) < 10
        return round(h / len(held), 3)
    k, lam, alpha = 4, 10, 20; Cc = 1 + alpha * B; X = g.normal(0, .1, (U, k)); Y = g.normal(0, .1, (I, k))
    for _ in range(10):                # implicit ALS (Hu, Koren and Volinsky, 2008)
        YtY = Y.T @ Y
        for a in range(U): c = Cc[a]; X[a] = np.linalg.solve(YtY + (Y.T * (c - 1)) @ Y + lam * np.eye(k), (Y.T * c) @ B[a])
        XtX = X.T @ X
        for b in range(I): c = Cc[:, b]; Y[b] = np.linalg.solve(XtX + (X.T * (c - 1)) @ X + lam * np.eye(k), (X.T * c) @ B[:, b])
    return hit(lambda a: B.sum(0)), hit(lambda a: X[a] @ Y.T), len(held)
res = [["choices depend only on popularity"] + list(scenario(0.0, 0.8)), ["choices also depend on taste"] + list(scenario(1.5, 0.8))]
print(pd.DataFrame(res, columns=["scenario", "popularity HR@10", "implicit ALS HR@10", "users"]).to_string(index=False))

# 4) Does a good rating predictor give a good top-N list? (rating data from part 2)
B = observed.astype(float); held = []
for a in range(U):
    its = np.where(observed[a])[0]
    if len(its) >= 5: b = rng.choice(its); B[a, b] = 0; held.append((a, b))
def hit(skor):
    h = 0
    for a, b in held: s = skor(a).astype(float).copy(); s[B[a] > 0] = -np.inf; h += np.sum(s > s[b]) < 10
    return round(h / len(held), 3)
print(pd.DataFrame({"ranking criterion": ["popularity", "rating predicted by MF"],
                    "HR@10": [hit(lambda a: B.sum(0)), hit(lambda a: mu + bu[a] + bi + X[a] @ Y.T)]}).to_string(index=False))
```

```text
           book  similarity to History  A's deviation  product
        Crime 1                -0.8165          1.667  -1.3608
        Crime 2                -1.0000          0.667  -0.6667
Popular science                 0.8165         -2.333  -1.9052
item-based prediction: 1.84
   Crime 1  Crime 2  Popular science  History
A     5.01     4.01             1.12     2.25
B     4.07     5.02             2.07     1.12
C     1.12     2.01             5.02     4.01
D     2.06     1.12             4.07     5.01
                 factor 1  factor 2
Crime 1              1.00     -0.98
Crime 2              1.35      0.33
Popular science     -1.00      0.99
History             -1.33     -0.42
ratings 9240 | density 0.0385
                        model train RMSE  test RMSE
                  global mean          -     1.1256
                   bias terms          -     0.9911
                  MF k=1, λ=1      0.759     0.9433
                  MF k=4, λ=1     0.4492     0.8597
                 MF k=4, λ=15      0.859     0.9765
                 MF k=16, λ=1     0.1813     0.9674
                 MF k=16, λ=5      0.584     0.8887
        item-based kNN (k=20)          -     0.9257
true mean (unreachable floor)          -     0.5981
user's training ratings  test ratings  bias RMSE  MF RMSE
                    0-5           116     1.1129   1.0670
                   5-20          1004     0.9851   0.8849
                   20-∞           728     0.9787   0.7841
                         scenario  popularity HR@10  implicit ALS HR@10  users
choices depend only on popularity             0.337               0.323    499
     choices also depend on taste             0.267               0.372    363
     ranking criterion  HR@10
            popularity   0.38
rating predicted by MF   0.06
```

What the results show:

- **The hand calculations check out.** The similarities are $-0.816$, $-1$ and $0.816$; the item-based prediction is 1.84. MF reproduces the observed ratings within 0.1 and says 2.25 for the empty cell; the first factor separates crime from non-fiction.
- **With the right $k$ and $\lambda$, MF is best.** The global mean gives test RMSE 1.126, the bias terms 0.991 and item-based kNN 0.926. With $k = 4$, equal to the true dimension, and $\lambda = 1$, MF drops to 0.860. With $k = 16$ and $\lambda = 1$ training error falls to 0.181 while test error rises to 0.967 (overfitting); with $\lambda = 5$ it comes back to 0.889. $\lambda = 15$ suppresses the factors (0.977). The unreachable floor, the error of someone who knows the true mean, is 0.598.
- **MF's gain depends on how much data a user has.** For users with fewer than 5 ratings MF gives 1.067 and biases 1.113; for users with more than 20, MF gives 0.784 and biases 0.979.
- **Personalisation pays only if choices reflect taste.** When interactions depend only on popularity, the popularity list (HR@10 0.337) beats implicit ALS (0.323). When choices also depend on taste, implicit ALS at 0.372 clearly beats popularity (0.267).
- **Good rating prediction is not a good list.** On the same data, ranking by MF's predicted rating gives HR@10 0.06, ranking by popularity 0.38.

## Common problems and how to fix them

**Training error is very low, test error is worse than the bias model.** $\lambda$ is too small or $k$ too large. *Fix:* Search $\lambda$ and $k$ jointly on a validation set; track users with few ratings separately.

**Recommendation lists are almost the same for everyone.** The model has learned popularity or the item bias, and the personal factors are weak. *Fix:* Compare the personalised list with the popularity list, lower $\lambda$, measure diversity and coverage.

**Offline metrics are excellent, but the A/B test shows no improvement.** A random split leaked the future, or the offline data contains only what the old system showed. *Fix:* Split by time, use impression logs, and calibrate the offline metric against online results.

**Niche, odd items rise to the top of the list.** A rating-prediction model was used for ranking, or the bias of items with few ratings was overestimated. *Fix:* Use an implicit or ranking-oriented model (implicit ALS, BPR) and strong regularization on item biases.

**New products are never recommended.** Item cold start and the feedback loop are working together. *Fix:* A hybrid model with content features, and an exploration share for new items.

## Test yourself

<details><summary>1. Why is applying the SVD directly to a rating matrix wrong, and how does matrix factorization fix it?</summary>

The SVD needs a full matrix; most of a rating matrix is empty, and filling the gaps with zeros or means treats missing information as data. Matrix factorization builds the objective over the observed cells only and uses regularization to pull the vectors of users and items with little data towards zero.
</details>

<details><summary>2. Why is the user's mean removed in item-based CF?</summary>

Users' rating scales differ: one gives everyone 4-5, another 2-3. After removing the mean, each rating shows how much the user liked the item by their own standard; both the similarity (adjusted cosine) and the prediction use these deviations, and the user's mean is added back at the end.
</details>

<details><summary>3. Why can we not train on the observed cells only with implicit feedback?</summary>

All observed cells are "there was an interaction", that is 1; the model drives the error to zero by saying 1 to everything and learns no distinction. Implicit ALS includes empty cells as 0 with low confidence; BPR requires interacted items to rank above non-interacted ones.
</details>

<details><summary>4. What does matrix factorization become if $\lambda$ is chosen very large?</summary>

The personal factor vectors are pushed to zero and $\mathbf p_u^\top \mathbf q_i \approx 0$; the prediction returns to $\mu + b_u + b_i$, the bias model with no personalisation.
</details>

<details><summary>5. Why can a rating-prediction model with low RMSE give a poor recommendation list?</summary>

The model answers "how would they rate it if they watched it", not "what will they watch". Observed ratings are not random; niche items with high predicted ratings that the user would never engage with rise to the top of the list. A list needs implicit or pairwise models that target ranking and the probability of interaction.
</details>

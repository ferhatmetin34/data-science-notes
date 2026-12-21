## Why does this topic exist?

Supervised learning needs the right answer, the label, for every example. In practice labels are often expensive: labelling an X-ray takes a radiologist, labelling a contract takes a lawyer, and transcribing a recorded conversation takes hours. Unlabelled data, on the other hand, is usually plentiful and cheap. This topic covers two approaches used when there are few labels and lots of unlabelled data:

- **Semi-supervised learning** is the approach of training a model on a small number of labelled examples together with a large number of unlabelled ones. The classes of the unlabelled examples are unknown, but where the examples cluster and how close they are to each other is known. This information gives hints about where the border between classes should run.
- **Active learning** is the approach of choosing, when the labelling budget is limited, the examples the model would benefit from most and having only those labelled. The examples to label are chosen not at random but according to what the model currently knows.

The example on this page comes from a vineyard. The vineyard wants to decide whether each batch of grapes should be sold for wine or for the table. Measuring the sugar and acidity of each batch is cheap and fast. But saying for certain which class a batch belongs to requires experts to taste it, and the experts can taste only a few batches a day. In the end there are thousands of measurements but only a few labels. Semi-supervised learning also uses the thousands of unlabelled measurements; active learning chooses which batches the experts should taste.

An analogy: the map of a new city shows the names of only two neighbourhoods, but you can see the roads and the clusters of buildings. Thinking that the densely built areas around these two names belong to those neighbourhoods, and that the empty land between them is the border, resembles semi-supervised learning. If you may ask a local only three questions, asking not about a street whose name you already know but about the area you can't place at all resembles active learning.

**In short:** when labels are expensive and unlabelled data is cheap, semi-supervised learning uses the structure of the unlabelled examples, and active learning spends the labelling budget on the most informative examples.

## The assumptions of semi-supervised learning

Unlabelled examples carry no direct information about the classes. For them to help, we have to assume some relationship between the data and the classes. The book by Chapelle, Schölkopf and Zien (2006) groups these assumptions under three headings:

- **Smoothness:** two examples that are very close to each other are probably in the same class. Two batches with almost the same sugar and acidity are most likely the same kind of product.
- **Cluster assumption:** if the examples form clusters, examples in the same cluster are in the same class. Put equivalently, the border between classes runs through **low-density** regions where examples are sparse.
- **Manifold assumption:** high-dimensional data actually lies on a lower-dimensional surface (a manifold). For example, 64-pixel digit images don't spread over all of 64-dimensional space; different ways of writing the same digit line up along a narrow surface. Distances measured along this surface are more meaningful.

If these assumptions don't hold, unlabelled data gains nothing and can even hurt. If two classes are spread inside each other over the same region (no gap in density), the shape of the unlabelled examples says nothing about the border. Oliver and colleagues (2018) re-evaluated semi-supervised methods in deep learning under realistic conditions. They showed that performance can drop when the unlabelled data contains examples from classes not in the labelled data, and that a well-tuned supervised model, or a model transferred from another dataset, often closes the gap more than expected.

**In short:** semi-supervised learning rests on the assumption that nearby examples share a class and that the border runs through sparse regions; without it, unlabelled data is useless or harmful.

## Label propagation: labels flow along a graph

**Label propagation** is a semi-supervised method that links the examples into a graph by their similarity and spreads the known labels over this graph to neighbouring examples. Each node in the graph is an example; examples close to each other are linked by edges as strong as their closeness. The values of labelled nodes stay fixed. The value of an unlabelled node is computed so that it equals the weighted average of its neighbours' values:

$$f(u) = \frac{\sum_{v} w_{uv}\, f(v)}{\sum_{v} w_{uv}}$$

**Terms:**
- $u$: an unlabelled node (example); $v$ its neighbours.
- $w_{uv}$: the weight of the edge between $u$ and $v$; large if the examples are close, small if far apart (usually computed with a kernel such as $e^{-d^2/2\sigma^2}$).
- $f(u)$: the node's value; here 1 means "wine", 0 means "table", and values in between show how sure the model is. Above 0.5 is a wine prediction.

The solution that satisfies this condition is called the **harmonic function** (Zhu, Ghahramani and Lafferty, 2003). A heat analogy gives the best intuition: if you keep one end of a metal bar hot (1) and the other cold (0), after a while every point reaches the average temperature of its neighbours. Heat passes easily through thick, well-conducting sections and gets stuck at a thin neck.

**Hand example.** Six batches of grapes are lined up in a chain: A–B–C–D–E–F. The experts determined that A is for wine ($f = 1$) and F is for the table ($f = 0$). B, C, D and E are unlabelled. Neighbouring batches resemble each other (edge weight 1), but between C and D there is a clear gap in the measurements (edge weight 0.2). If we start the unlabelled nodes at 0.5 and take the neighbour average in each round:

| Round | B | C | D | E |
|---|---|---|---|---|
| 0 | 0.500 | 0.500 | 0.500 | 0.500 |
| 1 | 0.750 | 0.500 | 0.500 | 0.250 |
| 2 | 0.750 | 0.708 | 0.292 | 0.250 |
| 3 | 0.854 | 0.674 | 0.326 | 0.146 |
| In the end (harmonic) | 0.889 | 0.778 | 0.222 | 0.111 |

For example, in the second round C's value is $(1 \times 0.75 + 0.2 \times 0.5)/(1 + 0.2) = 0.708$. In the end C falls firmly on the wine side (0.78) and D firmly on the table side (0.22): the border runs through the C–D gap where examples are sparse. Had all edges had equal weight, the values would simply spread linearly with distance (B 0.8, C 0.6, D 0.4, E 0.2), and C and D would be assigned to their classes far less confidently. The distribution of the unlabelled examples, that is, where the gap is, set the border.

In practice the graph is built by linking each example to its $k$ nearest neighbours. `LabelSpreading` in scikit-learn is a variant: instead of fixing the labelled nodes completely, it lets them change by a factor $\alpha$. That way, if one of the labels is wrong, the graph can correct it a little.

**In short:** label propagation links the examples with a graph and makes each unlabelled example's value the average of its neighbours; labels spread through densely connected regions and stop at sparse gaps, so the border settles in the low-density region.

## Self-training: a model learning from its own predictions

**Self-training** is a method in which the model repeatedly retrains itself, using as labels the confident predictions it makes for unlabelled examples. It is the oldest and simplest semi-supervised method. Predictions accepted as labels in this way are called **pseudo-labels**. The steps are: the model is first trained on the labelled examples only; then it predicts on the unlabelled examples and adds the predictions whose probability clears a threshold as pseudo-labels; then it is retrained together with these examples. The loop continues until there are no new pseudo-labels to add.

The method has a well-known trap: **confirmation bias**, the model accepting and reinforcing its own wrong predictions. If the model is wrong about an example and adds it as a pseudo-label, it uses that mistake like a real label in later rounds and makes the same error on similar examples with more confidence. The error feeds on itself.

The experiment in the Python section shows a striking example. On handwritten digits, starting with 50 labelled examples and a confidence threshold of 0.9, self-training added 102 pseudo-labels and **all of them were the digit 7**. The model trained on 50 examples could only become sure enough to clear 0.9 in the class with the most labels (7, with eight labels). Only 4 of the pseudo-labels were wrong, but the model was now skewed towards 7. Its average test accuracy fell below that of the model using only the labelled examples (72.5% versus 79.1%). With the threshold lowered to 0.5, the pseudo-labels were spread evenly across the classes, and although about 11% of them were wrong, accuracy rose slightly.

How can it be prevented?

- **Class-balanced selection:** in each round, add a fixed number of the most confident examples from each class.
- **Per-class thresholds**, or choosing the threshold on calibrated probabilities ([calibration](#kalibrasyon)).
- **More than one model:** **co-training** (Blum and Mitchell, 1998) trains two models on two different "views" of the data (for example a web page's text and the text of the links pointing to it); each model learns from the examples the other is sure about, so it doesn't directly reinforce its own mistakes.
- **Consistency regularisation:** the basis of modern methods in deep learning. FixMatch (Sohn and colleagues, 2020) produces a pseudo-label from a lightly altered version of an image (threshold 0.95) and asks the model to give the same answer for a heavily distorted version of the same image. The model is forced to be stable against small changes.

**In short:** self-training adds the model's confident predictions as pseudo-labels; but the model can reinforce its own mistakes, and the pseudo-labels can pile up in one class. Balanced selection, calibrated thresholds, multiple models and consistency regularisation reduce this risk.

## Simulation: grape batches

<!-- sim -->

**How to read the chart:** large dots with black edges are batches labelled by the experts. The colour of a small dot is the model's prediction; the paler the colour, the less sure the model is. A red cross is a wrong prediction, and dots with dashed edges are pseudo-labels added by self-training. The background shows the model's prediction everywhere on the map. In the active learning task a learning curve appears below: the grey dashed line is the average accuracy of random picks, the blue line that of the chosen strategy, over 12 different datasets.

With the default settings (2 labelled batches per class, noise 0.12) we ran each method to the end with 30 different seeds and looked at the accuracy on the unlabelled batches:

- **Labelled only:** 82.3% on average. With four labels the model cannot see the shape of the two interleaved crescents.
- **Self-training (threshold 0.9):** 83.0% on average, almost no gain. On average 14% of the pseudo-labels were wrong; the model multiplied its mistakes too.
- **Label propagation:** 94.6% on average (median 99%). The labels flowed along the inside of each crescent and stopped at the gap between the two. With 5 labels per class the same method reached 98.7%; the model using only the labelled batches stayed at 93.6% with 5 labels.
- **With noise 0.25** the crescents blend into each other and the gap between them disappears. Label propagation fell to 82.4% (labelled only: 77.3%). As the cluster assumption weakens, the advantage of semi-supervised learning shrinks.
- **Number of neighbours in the graph:** with $k = 3$ accuracy fell to 87.6%, because the graph broke into disconnected pieces and no label could reach some of them. With $k = 20$ it was 95.5%.

In the active learning task, starting with 2 labels per class and asking 10 questions, the uncertainty strategy reached 99% accuracy on average over the 12 datasets, random picks 91%. With noise 0.25 these numbers were 90% and 84%. The uncertainty × density strategy fell slightly behind plain uncertainty here (98% and 88%), because this data has no odd examples standing alone; density weighting helps in data with many outliers.

**In short:** when there is a clear gap between the classes, label propagation reaches almost perfect accuracy with a few labels, while self-training can multiply its own mistakes; active learning also does clearly better than random picks with the same labelling budget.

## Active learning: which example should be labelled?

The most common form of active learning is **pool-based active learning**: a loop in which the examples to label are chosen in each round from a large pool of unlabelled examples. The loop works like this: the model is trained on the current labels, an "information value" is computed for every example in the pool, the most valuable example (or examples) goes to the expert, the returned label is added and the model is retrained. Settles's (2009) survey systematically summarises the methods in this field.

The most common selection criterion is **uncertainty sampling**: having the example labelled that the model is least sure about. The reasoning is this: if the model is already sure about an example, its label teaches the model nothing new; if the model is unsure, it does. There are three common ways to measure uncertainty:

**Least confidence:**

$$1 - \hat{p}(\hat{y}_1 \mid x)$$

**Margin:**

$$\hat{p}(\hat{y}_1 \mid x) - \hat{p}(\hat{y}_2 \mid x)$$

**Entropy:**

$$-\sum_{c} \hat{p}(c \mid x) \log \hat{p}(c \mid x)$$

**Terms:**
- $\hat{p}(c \mid x)$: the probability the model gives class $c$ for example $x$.
- $\hat{y}_1$, $\hat{y}_2$: the classes the model finds most likely and second most likely.
- **Least confidence:** the lower the probability of the most likely class, the more uncertain; the example with the largest value is chosen.
- **Margin:** the smaller the gap between the top two classes, the more uncertain; the example with the smallest value is chosen.
- **Entropy:** the more evenly the probabilities are spread across classes, the more uncertain; the example with the largest entropy is chosen. The base of the logarithm doesn't change the ranking.

In two-class problems all three choose the same example: the one whose probability is closest to 0.5. With three or more classes they can differ. Look at the probabilities a handwriting recognition system gives for two characters:

| Example | p(a) | p(o) | p(e) | Least confidence | Margin | Entropy (bits) |
|---|---|---|---|---|---|---|
| First character | 0.50 | 0.49 | 0.01 | 0.50 | 0.01 | 1.07 |
| Second character | 0.40 | 0.30 | 0.30 | 0.60 | 0.10 | 1.57 |

Least confidence and entropy choose the second character, because there is general indecision among the three classes. Margin chooses the first character, because the model is stuck exactly between two classes ("a" or "o"); this character's label directly fixes the border between those two classes. So it is no surprise that margin clearly beat the other two in the Python experiment: in multi-class problems, the examples that sharpen the borders are usually the ones stuck between two classes.

There are other strategies too:

- **Query by committee:** several different models are trained and the example they disagree on most is asked.
- **Density-weighted uncertainty** (Settles and Craven, 2008): uncertainty is multiplied by how crowded the example's region is. That way, instead of a lone outlier that resembles nothing, an uncertain example in a region that represents many examples is chosen.
- **Diversity-based selection:** if several examples are to be asked at once, choose examples unlike each other (for example cluster first and take one example from each cluster).

Active learning has four known problems:

1. **Cold start:** a model trained on very few labels is bad, and so are its uncertainty estimates. The first labels should be chosen at random or spread evenly across clusters.
2. **Sampling bias:** the chosen examples don't represent the data as a whole; they are always the hard examples near the border. So labels collected through active learning cannot be used as a test set; evaluation needs a separate, randomly chosen test set.
3. **Repetition in batch selection:** choosing the 10 most uncertain examples at once in every round can mean choosing 10 near-copies of each other. In the Python experiment, with 10 examples per round, least confidence and entropy fell behind even random picks in the first rounds; with 2 examples per round they beat random picks.
4. **When to stop?** When the labelling budget runs out or the accuracy curve flattens. Tracking the learning curve on a separate validation set is the most reliable way.

**In short:** active learning spends the labelling budget on the examples the model is least sure about; in multi-class problems margin is usually the best measure. Cold start, sampling bias and repetition in batch selection are the problems to watch.

## The two together

Active learning and semi-supervised learning complement each other. Active learning sends the examples the model is **least sure** about to the expert; semi-supervised learning spreads labels by itself to the examples the model is **most sure** about. Both can be used in the same loop: in each round the most uncertain examples are labelled, and then label propagation spreads the new labels along the graph. That way the expert's time is spent only on the genuinely hard examples.

When choosing methods, keep in mind that the sources stress different things. The classic semi-supervised literature (Chapelle and colleagues, Zhu) focuses on graph and cluster methods and works well on small, tabular data. The deep learning literature (such as FixMatch) favours consistency methods based on data augmentation, but these are strong on data where meaningful augmentation is possible, like images and text. The warning of Oliver and colleagues (2018) comes before both: [transfer learning](#transfer) from a large pretrained model is often a cheaper and stronger start than a semi-supervised method, so it must be included in the comparison.

**In short:** leaving hard examples to the expert and easy ones to label propagation is the way to use the labelling budget most efficiently; but a semi-supervised method should always be compared with a well-tuned supervised model and with transfer learning.

## In Python

We made 70% of the handwritten digits dataset an unlabelled pool and 30% the test set. In the first part we assumed we knew the labels of only 20, 50 or 100 examples of the pool and compared four approaches (average of 5 different random picks). In the second part we started with 10 labels and went up to 200 labels with active learning strategies, choosing 10 or 2 examples per round.

```python
import numpy as np, pandas as pd, warnings
warnings.filterwarnings("ignore")
from sklearn.datasets import load_digits
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.semi_supervised import SelfTrainingClassifier, LabelSpreading

X, y = load_digits(return_X_y=True); X = X / 16       # 1797 digits, pixels scaled to 0-1
Xp, Xte, yp, yte = train_test_split(X, y, test_size=0.3, stratify=y, random_state=0)
lr = lambda: LogisticRegression(max_iter=3000)

# 1) Semi-supervised: only a few examples in the pool are labelled, -1 = unlabelled
rows = []
for nl in [20, 50, 100]:
    for s in range(5):
        idx = np.random.default_rng(s).choice(len(yp), nl, replace=False)
        yl = np.full(len(yp), -1); yl[idx] = yp[idx]
        acc = {"labelled only": lr().fit(Xp[idx], yp[idx]).score(Xte, yte),
               "self-training, threshold 0.9": SelfTrainingClassifier(lr(), threshold=0.9).fit(Xp, yl).score(Xte, yte),
               "self-training, threshold 0.5": SelfTrainingClassifier(lr(), threshold=0.5).fit(Xp, yl).score(Xte, yte),
               "label spreading (k=7)": LabelSpreading(kernel="knn", n_neighbors=7, alpha=0.2, max_iter=200).fit(Xp, yl).score(Xte, yte)}
        rows += [[nl, k, v] for k, v in acc.items()]
t = pd.DataFrame(rows, columns=["labels", "method", "accuracy"]).pivot_table(index="method", columns="labels", values="accuracy")
print(t.round(3)); print("with the whole pool labelled:", round(lr().fit(Xp, yp).score(Xte, yte), 3))

# Why did self-training get worse? Class distribution of pseudo-labels with 50 labels
idx = np.random.default_rng(0).choice(len(yp), 50, replace=False); yl = np.full(len(yp), -1); yl[idx] = yp[idx]
for th in [0.9, 0.5]:
    st = SelfTrainingClassifier(lr(), threshold=th).fit(Xp, yl); new = st.labeled_iter_ > 0
    print(f"threshold {th}: {new.sum()} pseudo-labels, {(st.transduction_[new] != yp[new]).sum()} wrong, "
          f"per class {np.bincount(st.transduction_[new], minlength=10).tolist()}")

# 2) Active learning: start with 10 labels, label the most uncertain examples each round
def uncertainty(P, how):
    s = np.sort(P, 1)
    if how == "least confidence": return 1 - s[:, -1]
    if how == "margin": return -(s[:, -1] - s[:, -2])
    return -(P * np.log(P + 1e-12)).sum(1)                # entropy
def run(how, seed, batch, start=10, end=200):
    r = np.random.default_rng(seed); lab = list(r.choice(len(yp), start, replace=False)); curve = {}
    while True:
        m = lr().fit(Xp[lab], yp[lab]); curve[len(lab)] = m.score(Xte, yte)
        if len(lab) >= end: return curve
        pool = np.setdiff1d(np.arange(len(yp)), lab)
        new = r.choice(pool, batch, replace=False) if how == "random" else pool[np.argsort(-uncertainty(m.predict_proba(Xp[pool]), how))[:batch]]
        lab += list(new)
rows = []
for batch in [10, 2]:
    for how in ["random", "least confidence", "margin", "entropy"]:
        cs = [run(how, s, batch) for s in range(5)]
        avg = {k: np.mean([c[k] for c in cs]) for k in cs[0]}
        need = next((k for k, v in avg.items() if v >= 0.95), None)
        rows.append([batch, how, avg[50], avg[100], avg[200], need if need else "not reached by 200"])
print(pd.DataFrame(rows, columns=["per round", "strategy", "50 labels", "100", "200", "for 95%"]).round(3).to_string(index=False))
```

Output:

```
labels                          20     50     100
method                                           
label spreading (k=7)         0.697  0.917  0.956
labelled only                 0.550  0.791  0.889
self-training, threshold 0.5  0.505  0.796  0.918
self-training, threshold 0.9  0.407  0.725  0.858
with the whole pool labelled: 0.97
threshold 0.9: 102 pseudo-labels, 4 wrong, per class [0, 0, 0, 0, 0, 0, 0, 102, 0, 0]
threshold 0.5: 1175 pseudo-labels, 132 wrong, per class [121, 91, 130, 101, 93, 129, 121, 127, 132, 130]
 per round         strategy  50 labels   100   200            for 95%
        10           random      0.780 0.881 0.934 not reached by 200
        10 least confidence      0.731 0.886 0.950                200
        10           margin      0.854 0.924 0.964                140
        10          entropy      0.722 0.864 0.947 not reached by 200
         2           random      0.784 0.881 0.922 not reached by 200
         2 least confidence      0.840 0.909 0.961                158
         2           margin      0.847 0.936 0.965                144
         2          entropy      0.758 0.892 0.948                186
```

We can read the results like this:

1. **Label propagation gave the largest gain.** With 50 labels it reached 91.7%; the model using only the labelled examples stayed at 79.1%. With 100 labels it reached 95.6%, very close to the 97% reached when the whole pool is labelled. Digit images fit the cluster assumption well: ways of writing the same digit form clusters close to each other.
2. **Self-training is very sensitive to the threshold.** With a threshold of 0.9 it fell behind the labelled-only model at every number of labels. The distribution of the pseudo-labels shows why: all 102 pseudo-labels were the digit 7. With a threshold of 0.5 the pseudo-labels were spread evenly and gave a small gain at 50 and 100 labels, but at 20 labels it made things worse again.
3. **In active learning, margin is clearly the best.** With 10 examples per round it reached 95% accuracy with 140 labels; random picks didn't reach it even with 200 labels (93.4%). Least confidence and entropy, on the other hand, were behind random picks at 50 labels in rounds of 10; they chose similar uncertain examples in bulk. With 2 examples per round, least confidence rose to 84% at 50 labels and beat random picks. That is why it is important to consider diversity in batch selection.

## Common problems and how to fix them

**The semi-supervised method does worse than the labelled-only model.** The cluster assumption may not hold (the classes are interleaved), or the unlabelled data contains classes that aren't in the labelled data. *Fix:* always keep the labelled-only model as a comparison, take the unlabelled data from the same source as the labelled data, and first weed out unrelated examples with [anomaly detection](#anomali-yakinlik).

**Self-training piles the pseudo-labels into one class.** The model can be sure enough only in some classes. *Fix:* add an equal number of pseudo-labels from each class, use per-class thresholds, calibrate the probabilities, and monitor the class distribution of the pseudo-labels in every round.

**Label propagation never reaches some regions.** The graph has broken into disconnected pieces ($k$ is too small), or the features are on different scales and the distances are meaningless. *Fix:* [scale](#olcekleme) the features, increase $k$, check whether the graph is connected. Conversely, if $k$ is too large, edges are built across the gap between classes too; tune it on a validation set.

**Label propagation is very slow or runs out of memory.** A full similarity matrix grows as $n^2$. *Fix:* use a sparse graph with `kernel="knn"`, approximate nearest neighbour libraries, or first take a subsample of the unlabelled data.

**In active learning the first rounds are worse than random picks.** The model was trained on so few labels that its uncertainty estimates are unreliable (cold start). *Fix:* choose the first labels at random or evenly across clusters, and mix in random picks in the first few rounds.

**Batch selection picks the same kind of examples.** The most uncertain examples usually resemble each other. *Fix:* choose fewer examples per round, or cluster the candidates first and take the most uncertain one from each cluster.

**The model was evaluated on labels collected through active learning, and the result was very bad (or very good).** These examples are not random; they are deliberately hard ones. *Fix:* set aside a separate, randomly chosen test set from the start for evaluation ([cross-validation](#capraz-dogrulama)).

## Test yourself

<details><summary>1. In a chain, A = 1 and C = 0 are labelled, B is between them, and the edge weights are 3 for A–B and 1 for B–C. What is B's value in the harmonic solution?</summary>

$f(B) = (3 \times 1 + 1 \times 0)/(3 + 1) = 0.75$. B is closer to the wine side because it resembles A, the heavier-weighted neighbour, more.
</details>

<details><summary>2. In a three-class problem, two examples have probabilities (0.6, 0.38, 0.02) and (0.45, 0.30, 0.25). Which one do margin and least confidence choose?</summary>

The margins are $0.6 - 0.38 = 0.22$ and $0.45 - 0.30 = 0.15$; margin chooses the smallest, the second example. The least confidence values are $0.40$ and $0.55$; it also chooses the second example. This time both criteria choose the same example.
</details>

<details><summary>3. In self-training, 95% of the pseudo-labels are correct but the model got worse. How can that be?</summary>

Even if the pseudo-labels are correct, they may be unevenly spread across the classes (for example all from the easiest class). The model drifts towards that class and makes more errors in the others. The class distribution of the pseudo-labels should be monitored, and they should be added evenly from each class.
</details>

<details><summary>4. The examples of two classes are completely interleaved over the same region, with no density gap between them. What do you expect from label propagation?</summary>

Don't expect a clear gain. Since the cluster assumption doesn't hold, the distribution of the unlabelled examples gives no information about where the border runs; labels flow equally into both classes along the graph. It must be compared with the labelled-only model.
</details>

<details><summary>5. You collected 300 labels with active learning and set aside 60 of them as a test set. Why is this test set misleading?</summary>

Active learning deliberately chooses the hard examples near the border that the model is unsure about. These examples don't represent the data as a whole, so accuracy comes out lower than it really is. The test set should be chosen at random from the start and kept outside the active learning loop.
</details>

<details><summary>6. You label the 50 most uncertain examples in each round and the results are worse than random picks. What are the first two changes to try?</summary>

Choose fewer examples per round, and take diversity into account in the selection (for example, cluster the candidates and take the most uncertain from each cluster). The 50 most uncertain examples very likely resemble each other closely and carry almost the same information.
</details>

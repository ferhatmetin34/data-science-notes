## Why does this topic exist?

**Transfer learning** is the approach of reusing what a model learned on one task, where it was trained with lots of data, on another related task that has little data. The task the knowledge comes from is called the **source**, and the task it is carried to is called the **target**. The aim is to do better on the target with little data than a model trained from scratch.

The same thing happens in everyday life. Someone who can drive a car learns to drive a van in a few hours, because they already know the steering wheel, the pedals and the traffic rules; they only need to get used to the size and the brakes of the vehicle. For someone starting from zero the same thing takes weeks.

Transfer learning is today the most widely used method in deep learning. An image model trained on millions of photos is adapted to recognise a disease from a few hundred X-rays. A language model trained on billions of sentences from the internet is adapted to sort complaint types from a few thousand customer complaints. Banking has the same need: a model built with lots of data for one product or city should be carried over to a newly launched product or branch with little data.

The source model itself is often trained on unlabelled data, because labelling millions of examples one by one is very expensive. The approach that makes this possible is **self-supervised learning**: training a model on auxiliary tasks whose labels are not given by people but produced automatically from the data itself. For example, a word in a sentence is hidden and the model tries to predict it; the right answer is already in the sentence. While solving these tasks the model learns the structure of the data, and the representation it learns is later useful for other tasks too.

**In short:** transfer learning carries what was learned on one task to another; self-supervised learning does that first learning without labels, using tasks produced from the data itself. Together they are the basic recipe of modern deep learning: pretraining on large unlabelled data first, then adapting with few labels.

## The language of transfer learning

The survey by Pan and Yang (2010) defines transfer with two concepts. The **domain** is the data itself: which features there are and how they are distributed. The **task** is what is predicted: which labels there are and how they relate to the features. Source and target can differ in one of these or in both:

| Situation | What changes? | Example |
|---|---|---|
| Domain adaptation | Different domain, same task | Carrying a lateness model from one city to another |
| Task transfer | Same domain, different task | Using the representation of a "card usage" model built on credit card customers to predict "will complain" |
| Both | Different domain and task | Adapting a model trained on general photos to recognise disease on X-rays |

Two things decide how much transfer helps: **how similar** source and target are, and **how much data** the target has. The more similar they are, the more valuable the knowledge carried over; the more target data there is, the less the source is needed.

**In short:** transfer happens when the domain (data distribution) or the task (what is predicted) of source and target differ; the gain grows with similarity and shrinks as target data grows.

## Freeze or fine-tune?

The layers of a neural network learn things of different generality. Yosinski and colleagues (2014) showed that the first layers of image networks learn **general** features, such as edges and colour blobs, that are useful in almost any image task, while the last layers learn **specific** features tied to the task they were trained on. The two basic ways of transfer rest on this observation:

- **Feature extraction (freezing):** the way of transfer in which the layers of the source network are used unchanged and only the final decision layer is trained on the target data. Because few parameters are trained, it works with very little data and the risk of overfitting is low. But if the features aren't enough to describe the target task, there is no way to fix them.
- **Fine-tuning:** the way of transfer in which all of the network's weights start from their source values and training continues on the target data, usually with a small learning rate. Meanwhile the features can change a little towards the target. It is more flexible but needs more data; with little data it can destroy what the source knew. This is called **catastrophic forgetting**.

A practical decision table:

| | Little target data | Plenty of target data |
|---|---|---|
| **Source very similar** | Freeze, train only the last layer | Fine-tune |
| **Source different** | Hard case: freeze the first layers and train the later ones, or try a simple model on the target data only | Fine-tune, or train from scratch |

In their ULMFiT method, Howard and Ruder (2018) proposed two techniques that make fine-tuning safer: **a different learning rate per layer** (the first layers, which carry general knowledge, change more slowly) and **gradual unfreezing** (first only the last layer is trained, then the layers are opened to training one by one).

**Fine-tuning on tabular data.** The same idea applies to models that aren't neural networks. Its simplest form is to take the source model's prediction as the starting point and learn the difference in the target with a small second model:

$$\hat{y}_{\text{target}}(x) = \hat{y}_{\text{source}}(x) + g(x)$$

**Terms:**
- $\hat{y}_{\text{source}}(x)$: the prediction for $x$ of the model trained on lots of source data.
- $g(x)$: the correction model trained on the little target data; it learns the difference (the residual) between the actual target value and the source prediction.
- $\hat{y}_{\text{target}}(x)$: the final prediction for the target. In gradient boosting this means "continuing boosting" from the source model.

**Hand example.** A courier company has a delivery time model trained on lots of data in Istanbul, and in a newly opened city only 4 deliveries have been recorded:

| Delivery | Source model's prediction (min) | Actual (min) | Difference |
|---|---|---|---|
| 1 | 22 | 25 | +3 |
| 2 | 35 | 39 | +4 |
| 3 | 28 | 30 | +2 |
| 4 | 41 | 46 | +5 |

Let's compare three strategies:

- **Target data only:** the simplest model that 4 records can support is to tell everyone the average (35 min). The mean absolute error is $(10 + 4 + 5 + 11)/4 = 7.5$ minutes.
- **Source model as is:** the mean absolute error is $(3 + 4 + 2 + 5)/4 = 3.5$ minutes. The model knows which deliveries will be long and which short, but everything is a bit slower in the new city.
- **Fine-tuning (the simplest correction, $g(x) = $ a constant):** the average difference is $+3.5$ minutes. The predictions become 25.5, 38.5, 31.5 and 44.5; the mean absolute error is $(0.5 + 0.5 + 1.5 + 1.5)/4 = 1.0$ minute.

The source model brought the ability to tell deliveries apart (which is far, which is stuck in traffic); the target data only fixed the shift specific to the new city. Four records aren't enough to build a model from scratch, but they are enough to estimate a single correction number. (These numbers were computed on the same four records; a real evaluation should use new records. The experiment in the Python section does that.)

**In short:** freezing is safe with little data but not flexible, fine-tuning is flexible but needs more data; on tabular data the simple form of fine-tuning is adding a correction model to the source prediction.

## Negative transfer: when does the source hurt?

**Negative transfer** is when carrying knowledge over from the source gives a worse result than training the target model on its own data only (Rosenstein and colleagues, 2005; Wang and colleagues, 2019). It usually happens when source and target aren't similar enough. In the courier example, if deliveries in the new city are made by bicycle, traffic affects the time differently and a different rule holds in the evening; the relationships the Istanbul model "knows" now pull in the wrong direction.

The only reliable protection against negative transfer is measuring:

- Always keep **a model trained on the target data only** as a comparison, and see on the target's own validation data that transfer really beats it.
- Measure how different source and target are. A practical way is to train a classifier that predicts whether an example comes from the source or the target: if this classifier can tell them apart easily, the domains are very different ([data drift](#izleme)).
- If there are several possible sources, choose the most similar one, or use the source only for similar subgroups.

The sources also stress a different point here. Yosinski and colleagues (2014) found that even starting from weights taken from a distant task is better than a random start. He, Girshick and Dollár (2019), on the other hand, showed in object detection that when the target data is large enough and training long enough, a model starting from random weights catches up with the pretrained one; the main gain of pretraining was faster training and holding up with little data. The two findings don't contradict each other: the value of transfer grows as target data shrinks.

**In short:** if the source is very different from the target, transfer can hurt; always compare transfer with a model trained on the target data only, on the target's own validation data.

## Simulation: a model carried to a new city

<!-- sim -->

**How to read the chart:** on the map at the top, large dots with black edges are labelled deliveries in the new city and small dots are the deliveries used for testing; the background is the chosen strategy's prediction. The grey lines are the borders of the network's 12 hidden units, that is, the features the network learned; thicker lines carry more weight in the final decision. With "freeze the features" the grey lines stay as they were in the source; with "fine-tune" they shift a little towards the new pattern. The tiles show side by side the accuracy all four strategies reach with the same data. The chart below shows how each strategy's accuracy changes as the number of labels in the new city grows, at the chosen angle.

We ran each setting with 8 different seeds (order: source as is, from scratch, frozen, fine-tuned):

- **When the new city is the same (0°, 5 labels per class):** source as is 99.8%, frozen features 99.0%, fine-tuning 91.6%, training from scratch 86.8%. If the pattern hasn't changed, leaving the source alone is best; fine-tuning fiddled needlessly with 10 points and spoiled it a little.
- **When slightly different (20°):** with only 2 labels per class, the source as is gave 93%, fine-tuning 86%, from scratch 77% and freezing 77%. With 5 labels freezing rose to 94.9% and was the best; with 20 labels the three trained strategies met at around 98%.
- **When clearly different (45°):** the source as is fell to 56%. With 5 labels fine-tuning was best at 90.4% (from scratch 87%, freezing 87.3%).
- **When very different (90°):** the source as is gave 20%, worse than a coin toss; the pattern has turned over. With 20 labels training from scratch reached 97.9%, while fine-tuning stayed at 93.5% and freezing at 89.5%. Even with 60 labels freezing couldn't pass 89.5%: the source's features aren't enough to describe the new pattern. This is negative transfer itself.

**In short:** with a similar source and little data, transfer brings a big gain; as the source moves away from the target, first freezing and then fine-tuning lose their advantage, and with enough data training from scratch takes the lead.

## Self-supervised learning: producing labels from the data

The main tool of self-supervised learning is the **pretext task**: an auxiliary task that is not the task we actually care about, whose labels can be extracted from the data automatically, and that is set up only to teach the model the structure of the data. The model is first trained on this task, and then the representation it learned is transferred to the real task, the **downstream task**. The main families of pretext tasks are:

- **Masked prediction:** part of the data is hidden and the model tries to reconstruct it. BERT (Devlin and colleagues, 2019) hides 15% of the words in sentences and predicts them. The masked autoencoder (MAE, He and colleagues, 2022) hides 75% of the patches of an image and reconstructs them.
- **Predicting the next item:** language models such as GPT are trained by predicting the next word in a text. The label is the text itself.
- **Contrastive learning:** a learning method that pulls together the representations of two differently distorted copies (two "views") made from the same example, and pushes apart the representations of different examples. SimCLR (Chen and colleagues, 2020) and MoCo are well-known members of this family. Methods such as BYOL and SimSiam reach a similar result without negative examples.

**The contrastive loss.** The **InfoNCE** loss used by SimCLR turns the question of finding an image's partner among the other images into a classification problem:

$$\ell_i = -\log \frac{\exp\big(\text{sim}(z_i, z_{i^+})/\tau\big)}{\sum_{k \ne i} \exp\big(\text{sim}(z_i, z_k)/\tau\big)}$$

**Terms:**
- $z_i$: the representation of view $i$ (a vector normalised to unit length).
- $z_{i^+}$: the other view of the same image, the "positive" partner.
- $\text{sim}(a, b)$: cosine similarity, between $-1$ and $1$.
- $\tau$ (tau): the temperature; a small $\tau$ magnifies differences in similarity and makes the model focus on hard negatives.
- The denominator: the sum over all views except $i$, the positive included. The loss shrinks as the positive's share of this sum grows.

**Hand example.** Let a view's similarity to its positive partner be 0.9, its similarities to three negatives 0.2, 0.1 and $-0.3$, and $\tau = 0.5$. Dividing the similarities by $\tau$ and exponentiating gives $e^{1.8} = 6.05$, $e^{0.4} = 1.49$, $e^{0.2} = 1.22$ and $e^{-0.6} = 0.55$. The positive's share is $6.05 / (6.05 + 1.49 + 1.22 + 0.55) = 0.65$ and the loss is $-\ln 0.65 = 0.43$. Had the similarity to the positive partner been 0.5 instead of 0.9, the share would drop to 0.45 and the loss would rise to 0.79. Throughout training the model is pushed to make the views of the same image similar and to tell different images apart.

**The distortions decide what the representation becomes insensitive to.** The model learns to ignore the properties that change between the two views. If the views are made by shifting, the model becomes insensitive to shifts; if they are made by changing colours, it becomes insensitive to colour. Chen and colleagues (2020) found that the composition of distortions (cropping and colour change together) was the design choice that affected the result most. So distortions should be chosen to suit the downstream task: if colour is the sign that identifies a disease, colour distortion should not be used.

**How is the quality of the representation measured?** The most common method is the **linear probe**: the learned representation is kept unchanged, only a linear classifier (for example logistic regression) is trained on top of it with few labels, and the accuracy of this classifier is checked. If even a linear classifier does well, the representation carries the information that separates the classes in an easily accessible form.

**Tabular data is different.** On images and text, self-supervised pretraining has been a great success. On tabular data the results are mixed: in the comparison by Grinsztajn and colleagues (2022), tree-based models mostly beat deep learning models on medium-sized tabular datasets. It is also hard to define meaningful distortions on tabular data; randomly changing a customer's age is not "a different view of the same thing" the way cropping a photo is. That is why transfer on tabular data is mostly done with simple routes such as the correction model or pooling above.

**In short:** self-supervised learning produces labels from the data itself (masked prediction, next item, contrastive learning); the distortions decide what the learned representation becomes insensitive to, and quality is measured with a linear probe. It is very strong on images and text, while its gain on tabular data is limited.

## In Python

We ran two experiments. The first is transfer on tabular data: we carried a delivery time model, trained by a courier company on 20,000 deliveries in the source city, to a new city that has only 30 to 1,000 deliveries. The new city is either similar to the source (traffic a little lighter, rain more influential) or very different (cyclist couriers, a different rule in the evening). We compared four strategies by mean absolute error on 5,000 new deliveries. The noise itself sets an error floor of about 2.4 minutes; no model can go below it.

The second is self-supervised learning: we shifted the handwritten digits by one random pixel each (as if the scanner doesn't centre the digits exactly). Then, without using the labels at all, we trained a small SimCLR model written in numpy: two randomly distorted views of each digit were produced and the network learned to match them. Finally we trained a linear classifier with few labels on the learned representation and compared it with raw pixels and with the untrained version of the same network.

```python
import numpy as np, pandas as pd

# ---------- 1) Transfer: carrying a delivery time model trained in one city to a new city ----------
from sklearn.ensemble import HistGradientBoostingRegressor as HGB
from sklearn.metrics import mean_absolute_error

def city(n, r, kind):            # n deliveries in a city: duration (minutes) and features
    km = r.uniform(0.5, 12, n); traffic = r.uniform(0, 1, n); hour = r.integers(8, 23, n)
    rain = (r.random(n) < 0.25).astype(float); kg = r.uniform(0.2, 15, n)
    rush = ((hour >= 17) & (hour <= 19)).astype(float)
    t = 8 + 3.2 * km * (1 + 0.8 * traffic) + 6 * rush + 4 * rain + 0.15 * kg      # source city
    if kind == "similar": t = 0.85 * t + 2 + 3 * rain                             # traffic a little lighter, rain more influential
    if kind == "different": t = 10 + 1.2 * km + 14 * traffic + 10 * (hour >= 21) + 0.6 * kg   # cyclist couriers
    return np.c_[km, traffic, hour, rain, kg], t + r.normal(0, 3, n)

Xs, ys = city(20000, np.random.default_rng(0), "source")
src = HGB(random_state=0).fit(Xs, ys)                                  # model trained in the source city
rows = []
for kind in ["similar", "different"]:
    Xte, yte = city(5000, np.random.default_rng(1), kind)
    for n in [30, 100, 300, 1000]:
        res = {}
        for s in range(5):
            Xt, yt = city(n, np.random.default_rng(10 + s), kind)
            pred = {}
            pred["target only"] = HGB(random_state=s, min_samples_leaf=5).fit(Xt, yt).predict(Xte)
            pred["source as is"] = src.predict(Xte)
            # fine-tuning: start from the source's prediction, learn the target's difference (residual) with a small model
            fix = HGB(max_iter=60, learning_rate=0.05, max_depth=3, min_samples_leaf=5, random_state=s).fit(Xt, yt - src.predict(Xt))
            pred["fine-tune (source + correction)"] = src.predict(Xte) + fix.predict(Xte)
            # pooling: both cities' data together, with a "which city" column
            pool = HGB(random_state=s).fit(np.vstack([np.c_[Xs, np.zeros(len(Xs))], np.c_[Xt, np.ones(n)]]), np.concatenate([ys, yt]))
            pred["pooling + city column"] = pool.predict(np.c_[Xte, np.ones(len(Xte))])
            for k, p in pred.items(): res.setdefault(k, []).append(mean_absolute_error(yte, p))
        rows += [[kind, n, k, np.mean(v)] for k, v in res.items()]
df = pd.DataFrame(rows, columns=["new city", "n", "method", "MAE"]).pivot_table(index=["new city", "method"], columns="n", values="MAE", sort=False)
print("Mean absolute error in the new city (minutes), n = labelled deliveries in the new city")
print(df.round(2))

# ---------- 2) Self-supervised: contrastive learning without labels (the SimCLR idea, in numpy) ----------
from sklearn.datasets import load_digits
from sklearn.linear_model import LogisticRegression
X, y = load_digits(return_X_y=True); X = X / 16
order = np.random.default_rng(0).permutation(len(y)); X, y = X[order], y[order]

def shift(A, r):                 # shift each image randomly by at most 1 pixel (the edge fills with zeros)
    B = np.pad(A.reshape(-1, 8, 8), ((0, 0), (1, 1), (1, 1))); out = np.empty((len(A), 8, 8))
    for i in range(len(A)):
        dx, dy = r.integers(-1, 2, 2); out[i] = B[i, 1 + dy:9 + dy, 1 + dx:9 + dx]
    return out.reshape(-1, 64)
X = shift(X, np.random.default_rng(9))       # the scanner doesn't always centre the digits
Xu, yu, Xte, yte = X[:1200], y[:1200], X[1200:], y[1200:]
def augment(A, r):                            # two different "views" of the same digit
    B = shift(A, r) * (r.random(A.shape) > 0.15)
    return np.clip(B + r.normal(0, 0.1, B.shape), 0, 1)

r = np.random.default_rng(1); D, H, Z, tau = 64, 256, 64, 0.2
W1 = r.normal(0, np.sqrt(2 / D), (D, H)); b1 = np.zeros(H); W2 = r.normal(0, np.sqrt(1 / H), (H, Z)); b2 = np.zeros(Z)
params = [W1, b1, W2, b2]; m1 = [np.zeros_like(p) for p in params]; m2 = [np.zeros_like(p) for p in params]; t = 0
W1_0, b1_0 = W1.copy(), b1.copy()
encode0 = lambda A: np.maximum(A @ W1_0 + b1_0, 0)    # comparison: the same network, untrained (random weights)
encode = lambda A: np.maximum(A @ W1 + b1, 0)          # learned representation: the hidden layer
for epoch in range(150):
    idx = r.permutation(len(Xu))
    for s in range(0, len(idx), 256):
        bi = idx[s:s + 256]; B = len(bi)
        A = np.vstack([augment(Xu[bi], r), augment(Xu[bi], r)])   # no labels, just two views
        h1 = A @ W1 + b1; a1 = np.maximum(h1, 0); hz = a1 @ W2 + b2
        nr = np.linalg.norm(hz, axis=1, keepdims=True) + 1e-8; z = hz / nr
        S = z @ z.T / tau; np.fill_diagonal(S, -1e9); S -= S.max(1, keepdims=True)
        Wm = np.exp(S); Wm /= Wm.sum(1, keepdims=True)
        pos = np.concatenate([np.arange(B, 2 * B), np.arange(0, B)])   # each image's partner
        Pm = np.zeros_like(Wm); Pm[np.arange(2 * B), pos] = 1
        Gz = ((Wm - Pm) + (Wm - Pm).T) @ z / tau / (2 * B)            # gradient of the InfoNCE loss
        Gh = (Gz - z * (z * Gz).sum(1, keepdims=True)) / nr
        Ga = Gh @ W2.T; Ga[h1 <= 0] = 0
        t += 1
        for p, g, a, v in zip(params, [A.T @ Ga, Ga.sum(0), a1.T @ Gh, Gh.sum(0)], m1, m2):   # Adam
            a *= 0.9; a += 0.1 * g; v *= 0.999; v += 0.001 * g * g
            p -= 1e-3 * (a / (1 - 0.9 ** t)) / (np.sqrt(v / (1 - 0.999 ** t)) + 1e-8)

rows = []
for n in [2, 5, 10, 30]:
    for s in range(10):
        rr = np.random.default_rng(s); ix = np.concatenate([rr.choice(np.where(yu == c)[0], n, replace=False) for c in range(10)])
        rows.append([n, "raw pixels", LogisticRegression(max_iter=3000).fit(Xu[ix], yu[ix]).score(Xte, yte)])
        rows.append([n, "untrained network", LogisticRegression(max_iter=3000).fit(encode0(Xu[ix]), yu[ix]).score(encode0(Xte), yte)])
        rows.append([n, "contrastive representation", LogisticRegression(max_iter=3000).fit(encode(Xu[ix]), yu[ix]).score(encode(Xte), yte)])
print("\nDigits: test accuracy of a linear classifier with n labels per class")
print(pd.DataFrame(rows, columns=["n", "input", "accuracy"]).pivot_table(index="input", columns="n", values="accuracy").round(3))
print("With all 1200 labels: raw pixels", round(LogisticRegression(max_iter=3000).fit(Xu, yu).score(Xte, yte), 3),
      "| untrained network", round(LogisticRegression(max_iter=3000).fit(encode0(Xu), yu).score(encode0(Xte), yte), 3),
      "| contrastive representation", round(LogisticRegression(max_iter=3000).fit(encode(Xu), yu).score(encode(Xte), yte), 3))
```

Output:

```
Mean absolute error in the new city (minutes), n = labelled deliveries in the new city
n                                           30     100    300    1000
new city  method                                                     
similar   target only                       4.55   3.78   3.16   2.73
          source as is                      4.12   4.12   4.12   4.12
          fine-tune (source + correction)   2.92   2.78   2.52   2.45
          pooling + city column             3.14   2.67   2.55   2.50
different target only                       4.08   3.26   2.96   2.67
          source as is                     12.57  12.57  12.57  12.57
          fine-tune (source + correction)   5.05   4.02   3.48   3.36
          pooling + city column             9.41   4.80   3.35   2.73

Digits: test accuracy of a linear classifier with n labels per class
n                              2      5      10     30
input                                                 
contrastive representation  0.342  0.473  0.592  0.767
raw pixels                  0.292  0.368  0.421  0.493
untrained network           0.299  0.382  0.464  0.620
With all 1200 labels: raw pixels 0.583 | untrained network 0.819 | contrastive representation 0.888
```

We can read the results like this:

1. **In the similar city, transfer gained a lot.** With 30 deliveries fine-tuning gave an error of 2.92 minutes; the model trained on target data only stayed at 4.55 and the source model as is at 4.12 minutes. The source model brought the general pattern, the correction model the difference specific to the city. At 1,000 deliveries the gap started to close (2.45 versus 2.73).
2. **In the different city, transfer hurt.** The source model as is gave an error of 12.57 minutes. Fine-tuning fell behind target data only at every amount of data (5.05 versus 4.08 at 30 deliveries). Pooling was the worst at 30 deliveries with 9.41: under the weight of 20,000 source records, the model hardly noticed the new city's 30 records. This is negative transfer, and we can only see it by measuring on the target's own data.
3. **The self-supervised representation gave much better results with the same labels.** With 10 labels per class the linear classifier reached 42% accuracy on raw pixels, 46% on the untrained network's representation and 59% on the representation trained with contrastive learning; with 30 labels the numbers were 49%, 62% and 77%. Part of the gain comes from the network's non-linear structure (the untrained network also beats raw pixels), but the real jump comes from the training that used no labels. Even when all 1,200 labels were used the gap remained (58%, 82%, 89%): the shift distortions used in training taught the network to be insensitive to shifts, and a linear model on raw pixels can't learn that with any number of labels.

## Common problems and how to fix them

**The transferred model is worse than one trained on target data only (negative transfer).** Source and target aren't similar enough. *Fix:* always keep a comparison model trained on target data only, measure the difference between domains with a "source or target" classifier, choose a more similar source, or use the source only for the first layers.

**Fine-tuning with little data destroyed what the source knew.** The learning rate was too high or training went on too long (catastrophic forgetting). *Fix:* a small learning rate, different learning rates per layer, training only the last layer first and opening the layers gradually, early stopping on the target's validation data.

**With frozen features accuracy gets stuck, and adding data doesn't help.** The source's features aren't enough to describe the target task. *Fix:* open the last few layers to fine-tuning, or use the output of a more general (earlier) layer as features.

**The target gets lost in the pooled data.** Because the source data is many times larger than the target, the model doesn't learn the target-specific differences. *Fix:* give target examples a larger weight, add the domain as a feature, or add a correction model to the source prediction instead of pooling.

**The data used for pretraining includes the target task's test data.** Large off-the-shelf models are trained on data collected from the internet, so they may have memorised test examples and the result looks better than it really is ([data leakage](#leakage)). *Fix:* check the documentation for what data the model was trained on, and pick test data from your own organisation and from recent, unpublished sources.

**The self-supervised representation doesn't help in the downstream task.** The distortions may have been chosen wrongly: the model was made insensitive to information that matters for the downstream task. *Fix:* choose distortions to suit the task (drop colour distortion in a task where colour matters), and compare a few distortion combinations with a linear probe.

**Deep pretraining on tabular data doesn't bring the expected gain.** It is hard to define meaningful distortions on tabular data, and tree-based models are already strong. *Fix:* first build a good baseline with gradient boosting; if transfer is needed, add a correction model to the source prediction or try pooling.

## Test yourself

<details><summary>1. A source model predicts spending of 10, 20, 15, 30 and 25 thousand TL for 5 customers at a new branch; the actuals are 12, 23, 16, 33 and 26. What are the predictions with the simplest fine-tuning (a constant correction)?</summary>

The differences are +2, +3, +1, +3, +1; their mean is +2. The fine-tuned predictions are 12, 22, 17, 32 and 27 thousand TL.
</details>

<details><summary>2. The target has only 50 labelled examples and the source is very similar. Do you try freezing or fine-tuning?</summary>

Freezing first: since the source is very similar, its features are most likely enough, and training only the last layer with little data keeps the risk of overfitting low. If fine-tuning is tried, it should be with a small learning rate and early stopping.
</details>

<details><summary>3. A "source or target" classifier can tell the two domains apart with 99% accuracy. What does this mean?</summary>

The domains are very different: the distribution of the features has changed clearly. Transfer isn't guaranteed to help and the risk of negative transfer is high; it must be compared with a model trained on target data only.
</details>

<details><summary>4. In InfoNCE the similarity to the positive partner is 0.8, the similarities to two negatives are 0 and 0, and τ = 1. What is the loss?</summary>

The numerator is $e^{0.8} = 2.23$, the denominator $2.23 + 1 + 1 = 4.23$. The positive's share is $2.23/4.23 = 0.53$ and the loss is $-\ln 0.53 \approx 0.64$.
</details>

<details><summary>5. You are doing self-supervised pretraining for a model that will recognise a disease from photos of skin spots. Should you use colour-change distortion?</summary>

Be careful. If the colour of the spot is an important sign for the diagnosis, colour distortion makes the model insensitive to colour and erases exactly the information needed. Distortions that don't change the diagnosis, such as cropping and rotation, should be preferred, and a linear probe comparison should make the decision.
</details>

<details><summary>6. You pooled a source of 1 million records and a target of 200 records into one model, and the result on the target is poor. Why, and what should you do?</summary>

Under the weight of 1 million source records the model hardly adapts to the target's 200 records. Giving target examples a larger weight, adding the domain as a feature, or adding a correction model trained on the target to the source model's prediction can be tried.
</details>

## Why this topic exists

You've moved to a new city and wonder whether the rent for a flat is reasonable. The most natural way to find out is to look at the rent of a few flats most similar to it: in the same district, of similar size, of similar age. If they rent for around 20 thousand TL, this flat's rent is probably around that too. The **k-nearest neighbours** (k-NN) method rests on exactly this common sense: it predicts the class or value of a new observation by looking at the class or value of the **$k$ observations most similar to it**.

An interesting thing about k-NN is that it doesn't actually "learn" anything. Models like logistic regression compute coefficients during training and can then throw the data away. k-NN, on the other hand, keeps the whole training set as it is and does the real work at prediction time: when a new point arrives, it measures the distance to every training point, finds the nearest $k$ and counts their votes. That's why it's called a **lazy learner**. Training is instant, but prediction is expensive, because every prediction has to look at all the data.

k-NN matters because it's simple: it makes almost no assumptions, it can follow complex boundary shapes on its own, and its results are easy to explain ("4 of the 5 customers most like this one left"). The same "find the similar ones" idea also underlies many other methods, such as recommender systems, similar-product search, anomaly detection and missing-value imputation.

> **In real life:** an e-commerce site represents each product as a vector for its "people who viewed this also viewed" recommendations and shows the 10 nearest products to each one. Computing this on every request among millions of products would be far too slow, so special structures that find the nearest neighbours approximately but very fast (approximate nearest neighbour indexes) are used.

**In short:** k-NN classifies a new observation by looking at the $k$ observations most similar to it; it doesn't learn, it stores, and compares at prediction time.

## How it works: a step-by-step example

A bank wants to predict whether a new customer will buy a product. We have six past customers with two known features:

| Customer | Age | Monthly income (TL) | Bought the product? |
|---|---|---|---|
| A | 25 | 40,000 | Yes |
| B | 30 | 45,000 | Yes |
| C | 45 | 42,000 | No |
| D | 52 | 60,000 | No |
| E | 28 | 80,000 | No |
| F | 60 | 48,000 | No |

The new customer Q is **33 years old with a monthly income of 47,000 TL**. Let's decide with $k = 3$. The algorithm has three steps: compute Q's distance to every past customer, pick the three nearest, and give the majority answer among them.

**First attempt: raw values.** The Euclidean distance between Q and F is $\sqrt{(33 - 60)^2 + (47{,}000 - 48{,}000)^2} = \sqrt{729 + 1{,}000{,}000} \approx 1{,}000$. The same calculation gives about 7,000 to A, 2,000 to B, 5,000 to C, 13,000 to D and 33,000 to E. The three nearest customers are F, B and C; their votes are No, Yes, No; the decision is **No**.

But there's something odd about this result. The customer "nearest" to Q turned out to be F, who is 27 years older. The reason is this: income is measured in thousands of TL, age in tens of years. A 27-year age difference adds $27^2 = 729$ to the distance, while a 1,000 TL income difference adds $1{,}000{,}000$. So the distance looks almost entirely at income and ignores age completely. This has nothing to do with a year being less important than a thousand lira; it comes purely from the units of measurement.

**Second attempt: with scaling.** Let's turn each feature into a **z-score** by subtracting its mean and dividing by its standard deviation ([Scaling](#olcekleme)). Age has mean 40 and standard deviation 13.2; income has mean 52,500 and standard deviation 13,877. Q's z-scores are $(33 - 40)/13.2 = -0.53$ and $(47{,}000 - 52{,}500)/13{,}877 = -0.40$. Now both features have an equal say, because both are measured in "how many standard deviations away". The new distances: 0.27 to B, 0.79 to A, 0.98 to C, 1.72 to D, 2.05 to F and 2.41 to E. The three nearest customers are B, A and C; their votes are Yes, Yes, No; the decision is **Yes**.

Same data, same method, opposite decision, purely because of scaling. That's why **scaling is essential** in k-NN.

**In short:** because k-NN computes distances, it's very sensitive to the units of the features; without scaling, the feature measured in large numbers decides on its own.

## Distance measures: what does "similar" mean?

All of k-NN's power comes from its definition of "nearness", and that definition depends on the data. The three most common measures are:

$$d_{Euclidean} = \sqrt{\sum_i (a_i-b_i)^2} \qquad d_{Manhattan} = \sum_i |a_i-b_i| \qquad \cos\theta = \frac{A\cdot B}{\|A\|\,\|B\|}$$

**Terms:**
- $a_i$, $b_i$: the values of the two observations on feature $i$.
- **Euclidean distance**: the straight-line distance between two points. The squared differences are added and the square root is taken; large differences get more weight because of the squaring.
- **Manhattan distance**: the sum of the absolute differences. The name comes from Manhattan's grid of streets, where you can only get from one point to another by walking at right angles. It doesn't overreact to a large difference on a single feature the way Euclidean does.
- $A \cdot B$: the dot product of the two vectors, the sum of the products of matching elements.
- $\|A\|$: the length of the vector, $\sqrt{\sum a_i^2}$.
- $\cos\theta$: **cosine similarity**, the cosine of the angle between the two vectors. 1 is the same direction, 0 unrelated, −1 opposite directions. It looks only at the direction of the vectors, not their size.

**Worked example.** For the points $a = (1, 2, 3)$ and $b = (4, 0, 3)$, the differences are $3$, $-2$, $0$. The Euclidean distance is $\sqrt{9 + 4 + 0} = 3.61$ and the Manhattan distance is $3 + 2 + 0 = 5$.

Let's see through text why cosine similarity has a place of its own. In one document "interest" appears 2 times and "loan" once: $(2, 1)$. In a much longer document on the same subject, "interest" appears 20 times and "loan" 10: $(20, 10)$. Euclidean distance considers them very far apart ($\sqrt{18^2 + 9^2} \approx 20$), because one is long and the other short. But both talk about the same subject in the same proportions; the cosine similarity is $\frac{2 \cdot 20 + 1 \cdot 10}{\sqrt 5 \cdot \sqrt{500}} = \frac{50}{50} = 1$, exactly the same direction. That's why cosine is preferred for text and embedding vectors.

| Distance | When |
|---|---|
| Euclidean | Continuous variables, few dimensions |
| Manhattan | Many dimensions, grid structure, less sensitivity to outliers |
| Cosine | Text, embeddings: direction matters, not size |
| Hamming | Categorical variables: on how many features do they differ? |
| Jaccard | Sets: how much of what two customers bought is shared? |
| Gower | Data that mixes numeric and categorical variables |

Let's briefly explain the last three. **Hamming** distance counts how many features two observations differ on: between (Istanbul, Gold, female) and (Istanbul, Classic, male) the distance is 2. **Jaccard** similarity is the size of the intersection of two sets divided by the size of their union: if one customer bought {bread, milk, eggs} and the other {milk, eggs, cheese}, there are 2 shared and 4 distinct products in total, so the similarity is $2/4 = 0.5$. **Gower** distance computes a separate difference between 0 and 1 for each variable (for a numeric variable, the difference divided by the range; for a categorical variable, "same or different") and takes their average; it suits customer data where age, city and income come together.

**In short:** "nearness" is chosen according to the data: Euclidean or Manhattan for continuous data, cosine for text, Hamming for categories, Jaccard for sets and Gower for mixed data.

## How is k chosen?

$k$ is k-NN's only, but very important, setting. **A small k** (for example 1) ties every prediction to a single neighbour. The model follows every detail of the training data, noise included; even a single mislabelled point forms a little "island" around itself. This is memorisation (overfitting). **A large k** averages over many neighbours; noise is suppressed, but the boundary becomes so smooth that real curves are lost too (underfitting). In the extreme case where $k$ is the whole training set, the model predicts the majority class everywhere.

The right $k$ is the balance between the two and is chosen with [cross-validation](#capraz-dogrulama): a few values of $k$ are tried and the one that does best on data it hasn't seen is taken. In two-class problems an odd $k$ is used so that votes don't tie. Another option is **weighted voting**: each neighbour's vote is made inversely proportional to its distance ($1/d$), so a very close neighbour gets more say than several distant ones.

<!-- sim -->

**In short:** a small $k$ memorises, a large $k$ smooths too much; the best $k$ is found with cross-validation.

## The curse of dimensionality: with many features, nothing stays "near"

k-NN's most important weakness appears as the number of features grows. You can think about it intuitively like this. If you scatter 100 random points on a line (1 dimension), every point has a neighbour very close by. If you scatter the same 100 points inside a square (2 dimensions), they become sparser. Inside a cube (3 dimensions), sparser still. As the dimension grows, the volume grows exponentially and a fixed number of points gets lost in this huge volume. This is called the **curse of dimensionality**, and it has three surprising consequences.

**1. Everything is at the edges.** In a cube with side 1, the share of the region within 0.05 of an edge is $1 - 0.9^d$. In 2 dimensions this is 19%, in 10 dimensions 65%, in 50 dimensions 99.5%. So in high dimensions almost all points sit "at the edge"; hardly any are left in the middle, the "normal" region in a sense.

**2. The neighbourhood is no longer local.** Consider a small cube holding 1% of the data. Its side must be $0.01^{1/d}$: 0.10 in 2 dimensions, 0.63 in 10 dimensions, 0.955 in 100 dimensions. So in data with 100 features, catching the nearest 1% neighbourhood means covering 95% of the range on every feature. The "neighbours" are no longer observations similar to the new point, but observations spread across almost all of the data.

**3. Distances look alike.** When we measure the distances from a random point to 1,000 random points, the ratio of the largest distance to the smallest is in the tens or even hundreds in 2 dimensions; it falls to 4–5 in 10 dimensions and to only 1.4 in 100 dimensions. So in high dimensions the "nearest neighbour" isn't much nearer than the others; the idea k-NN rests on, "what is near is similar", loses its meaning.

<!-- sim:cursedim -->

The remedy is not to give k-NN unnecessary features. The most common ways are choosing the genuinely relevant features ([feature selection](#ozellik-secimi)), reducing the data to fewer dimensions with methods like [PCA](#pca), or using learned embeddings that measure similarity in a meaningful space. The good news is that real data usually doesn't spread equally over all dimensions; it concentrates on a lower-dimensional surface. That's why k-NN can work well even in high dimensions on a representation that captures that surface.

**In short:** as the number of features grows, the data becomes sparse and all distances look alike; before k-NN, drop unnecessary features or reduce the dimension.

## k-NN for regression, and speed

k-NN is used not only for classification but also for numeric prediction: in **k-NN regression**, the prediction is the average of the values of the $k$ nearest neighbours (or their distance-weighted average). The rent example is exactly this.

On speed, k-NN has a price. Computing the distance to all training points for every prediction means $n \times d$ operations for $n$ observations and $d$ features; with a million observations every prediction slows down. There are two solutions. Data structures such as the **KD-tree** and **ball tree** split the space into regions and find the nearest neighbours exactly without looking at distant regions at all; they're very fast in low dimensions but lose their advantage in high dimensions (again because of the curse of dimensionality). **Approximate nearest neighbour** methods, such as HNSW graphs or the FAISS library, give up a little of 100% accuracy to search millions of vectors in milliseconds; recommender systems and vector databases rely on them.

**In short:** k-NN averages the neighbours for regression; on large data it's sped up with tree structures or approximate search.

## Python

```python
from sklearn.neighbors import KNeighborsClassifier, KNeighborsRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import GridSearchCV

# Scaling + k-NN in a single pipeline (the scaler is learned from train only)
pipe = make_pipeline(StandardScaler(), KNeighborsClassifier())
grid = GridSearchCV(pipe, {
    "kneighborsclassifier__n_neighbors": [1, 3, 5, 9, 15, 31],
    "kneighborsclassifier__weights": ["uniform", "distance"],
    "kneighborsclassifier__metric": ["euclidean", "manhattan"],
}, cv=5).fit(X_train, y_train)
grid.best_params_

# Text / embeddings: cosine distance
knn_cos = KNeighborsClassifier(n_neighbors=10, metric="cosine", algorithm="brute")

# Regression: the mean of the neighbours
reg = make_pipeline(StandardScaler(), KNeighborsRegressor(n_neighbors=7, weights="distance"))
```

## Common mistakes

- **Forgetting to scale.** A feature with large units (income in TL) completely drowns out a feature with small units (age). Learn the scaler from the training data only and use it inside a pipeline.
- **Choosing k by looking at the test data.** The test set is for the final check; $k$ should be chosen with cross-validation.
- **Working with many irrelevant features.** Every irrelevant feature adds noise to the distances and deepens the curse of dimensionality. Do feature selection or dimensionality reduction first.
- **Coding categorical variables as numbers and using Euclidean distance.** If you code Istanbul = 1, Ankara = 2, Izmir = 3, the "distance" between Istanbul and Izmir becomes twice that to Ankara, which is meaningless. Use one-hot, Hamming or Gower.
- **Overlooking imbalanced classes.** A rare class (fraud, for example) will be a minority in most neighbourhoods, so k-NN may almost never predict it. Consider weighted voting, adjusting the threshold or resampling ([Imbalanced data](#dengesiz-veri)).

## Test yourself

<details><summary><b>1. What are the Euclidean and Manhattan distances between the points a = (2, 5) and b = (6, 2)?</b></summary>

The differences are 4 and −3. Euclidean $\sqrt{16 + 9} = $ **5**, Manhattan $4 + 3 = $ **7**.
</details>

<details><summary><b>2. With k = 5, a new point's nearest neighbours have labels Yes, No, Yes, No, No at distances 1, 2, 2, 4, 5. What do equal voting and 1/distance-weighted voting say?</b></summary>

Equal voting: 2 Yes, 3 No, **No**. Weighted: Yes $1 + 0.5 = 1.5$; No $0.5 + 0.25 + 0.2 = 0.95$; **Yes**. The nearest neighbour being Yes changes the decision under weighted voting.
</details>

<details><summary><b>3. One customer bought {bread, milk, cheese, olives}, another {milk, olives, honey}. What is the Jaccard similarity?</b></summary>

Shared: {milk, olives} = 2. Union: {bread, milk, cheese, olives, honey} = 5. Similarity $2/5 = $ **0.4**.
</details>

<details><summary><b>4. In a 20-dimensional unit cube, roughly what is the side of the small cube that holds 1% of the data? What does it tell you?</b></summary>

$0.01^{1/20} = e^{\ln 0.01 / 20} = e^{-0.23} \approx$ **0.79**. You need to cover 79% of the range on every feature; so even the "nearest 1%" is actually a very wide region, and the neighbourhood isn't local.
</details>

<details><summary><b>5. With k = 1, training accuracy is 100% and test accuracy 82%. With k = 15, training is 90% and test 89%. Which do you choose, and why?</b></summary>

**k = 15**. The 100% training accuracy of k = 1 comes from each point being its own nearest neighbour and shows memorisation. What really matters is performance on unseen data, and there k = 15 is better.
</details>

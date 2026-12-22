# Glossary of core concepts

This page collects short, plain definitions of concepts that come up often on the site. Each concept has an everyday example and a link to the page where it is explained in full. If you get stuck on an unfamiliar word while reading a topic, come back here and search for it.

> **In real life:** Like a pocket dictionary when travelling abroad. It doesn't teach you the whole language, but it gives you enough to read a sign and shows you where to learn the rest.

<!-- sim:glosslab -->

Below, the groups of concepts that get mixed up most often are explained in a bit more detail.

## 1. Sparsity, density and dimensionality

**Sparse** data is data where most values are zero. In **dense** data most values are non-zero.

**Worked example:** An e-commerce site has 1,000,000 customers and 100,000 products. A customer × product table has 1,000,000 × 100,000 = 100 billion cells. If each customer bought 50 products on average, the number of filled cells is 1,000,000 × 50 = 50 million. The fill rate is 50 million / 100 billion = **0.05%**; 99.95% of the cells are zero.

Storing this table cell by cell (8 bytes per number) takes about 800 GB. Storing only the filled cells as "row, column, value" (a sparse format) takes about 50 million × 16 bytes ≈ 0.8 GB. That is why sparse data is kept in special formats (see [Sparse data](#seyrek-veri), [Norms and condition numbers](#norm-kosul)).

A **sparse model** is a model whose weights are mostly zero. L1 regularization (Lasso) produces sparse models by pushing the weights of useless features to exactly zero (see [Regularization](#regularization)).

**Dimensionality** is the number of features describing one data point. As dimensionality grows, data points drift apart:

<!-- fig:cursefig -->

## 2. Bias, variance, overfitting, underfitting, generalization

These five concepts are parts of one story. The goal is **generalization**: the model working well on data it hasn't seen.

| situation | training error | test error | cause | analogy |
|---|---|---|---|---|
| underfitting | high | high | high **bias**: the model is too simple | a student who answers "the average" to everything |
| good balance | low | low | | a student who understood the subject |
| overfitting | very low | high | high **variance**: the model is too flexible | a student who memorized questions with answers |

Details and a simulation: [Bias-variance](#bias-varyans).

## 3. i.i.d., distribution shift, data leakage, class imbalance

These four concepts are about the question "does the training data represent reality?".

- **i.i.d.:** most ML methods assume training and test data are independent and come from the same distribution. In time series this breaks: today's value depends on yesterday's. That is why time series are split by date, not at random.
- **Distribution shift:** if live data moves away from training data, the model gets worse. See [Monitoring](#izleme).
- **Data leakage:** if information that won't be known at prediction time leaks into training, the model looks falsely good. See [Data leakage](#leakage).
- **Class imbalance:** if one class is very rare, accuracy misleads: if 5 of 10,000 transactions are fraud, a model saying "none are fraud" is 99.95% accurate but useless. See [Imbalanced data](#dengesiz-veri).

## 4. Convexity, smoothness, regularization, inductive bias

These concepts are about the question "how does the model learn?".

- A **convex** loss function has a single bowl; gradient descent reaches the same best point wherever it starts. Linear and logistic regression are convex, neural networks are not (see [Convex optimization](#convex-opt)).
- A **smooth** function doesn't jump suddenly; its gradient can be followed safely in small steps.
- **Regularization** adds a "stay simple" penalty to the model and reduces overfitting.
- **Inductive bias** is the assumptions an algorithm holds before seeing data. KNN assumes "nearby points are similar", linear regression "the relationship is a straight line", a CNN "a pattern means the same thing anywhere in the image". If the assumption fits the data, the algorithm learns well from little data.

## 5. Embedding, latent variable, feature space, manifold

- **Feature space:** the space where every feature is an axis. Each customer described by age and income is a point in two dimensions.
- **Embedding:** turning an object such as a word, product or user into a vector of numbers that keeps its meaning. Similar objects have nearby vectors. See [Text](#metin).
- **Latent variable:** a hidden variable not observed directly but explaining the data. A student's "maths ability" is invisible; it is inferred from test scores. The small layer in the middle of an autoencoder is also a latent representation (see [Autoencoder](#autoencoder)).
- **Manifold:** the low-dimensional surface that high-dimensional data actually lives on. Face photos with 10,000 pixels can be described by a few "expression and lighting" directions. See [Manifold learning](#manifold).

## Test yourself

<details><summary>1. In a 500,000 users × 20,000 films table, each user rated 40 films on average. What is the fill rate?</summary>

Filled cells: 500,000 × 40 = 20 million. Total cells: 500,000 × 20,000 = 10 billion. Fill rate 20 million / 10 billion = 0.2%. The table is 99.8% sparse.
</details>

<details><summary>2. In 2 dimensions, how much of each axis must the edge of a cube holding 10% of the data cover?</summary>

0.1^(1/2) = √0.1 ≈ 0.316, about 32% of each axis. (10% in 1 dimension, 79% in 10 dimensions.)
</details>

<details><summary>3. Training error is 2% and test error is 25%. What is this, and what do you do?</summary>

Overfitting: the model memorized the training data and does badly on new data. Fixes: regularization, a simpler model, more data, choosing hyperparameters with cross-validation, early stopping.
</details>

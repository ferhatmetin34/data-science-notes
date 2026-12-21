## Why this topic?

**Sparse data** is data in which the vast majority of values are zero. The **density** of a matrix is the share of its cells that are non-zero; its **sparsity** is $1 - \text{density}$. The number of non-zero values is usually abbreviated **nnz** (number of non-zeros).

Sparsity is the rule in real data, not the exception. In a supermarket chain's customer × product matrix, each customer buys a few dozen of tens of thousands of products. When a text collection is turned into word counts, each document uses less than a thousandth of the vocabulary. When a categorical variable is one-hot encoded, each row contains a single 1. In a social network, not everyone knows everyone. In all of these, more than 99% of the cells are zero.

Sparse data raises three separate questions, and this page takes them in turn:

- **How is it stored?** Storing a matrix of one million customers and 50 thousand products cell by cell takes 400 GB; storing only the non-zero values takes 124 MB.
- **Which preprocessing steps destroy sparsity?** A step that looks as innocent as subtracting the mean turns every zero into a non-zero and brings the 124 MB matrix back to 400 GB.
- **Which models work well on sparse data, and why?** Linear models and Naive Bayes are very good on sparse data; kNN based on Euclidean distance finds misleading neighbours.

The sparse matrix section of the [Norms and condition number](#norm-kosul) page gives a short introduction to this topic; this page goes into the details and the theory.

**In short:** sparse data consists mostly of zeros; stored correctly, memory and time shrink by factors of thousands, but one wrong preprocessing step can wipe out this gain at once, and the assumptions of some models break down on sparse data.

## Kinds of sparsity: a zero is not always a zero

A zero in a cell can mean two very different things. A **structural zero** is a value that is truly zero: the customer did not buy that product at all this month, the word does not occur in the document. A **missing value** is an unknown value: on a film site, the films a user has not rated are not "rated 0" but "rating unknown". The two look the same in memory, but they must be modelled completely differently.

The distinction matters because treating missing values as zeros misleads a model systematically. On a site where users rate 1% of the films, if you fill the rating matrix with zeros and train a model, the model learns not "how much does this user like this film" but "has this user watched this film", and every predicted rating is pulled towards zero. This is why, with explicit feedback (ratings), the matrix factorisation of [recommender systems](#recsys) computes the loss only over the observed cells. With implicit feedback (clicks and purchases), the zeros are used with low confidence in the sense of "probably not interested": Hu, Koren and Volinsky (2008) give each cell a confidence weight such as $c_{ui} = 1 + \alpha\, r_{ui}$, so zero cells enter the model too, but with little weight.

Typical sources of sparse data are:

| Source | A row | A column | What a zero means |
|---|---|---|---|
| One-hot encoding | an observation | a level of the category | structural: not that level |
| Word counts, TF-IDF | a document | a word | structural: the word does not occur |
| Transaction and category counts | a customer | a product or spending category | structural: not bought in this period |
| User-item ratings | a user | an item | missing: rating unknown |
| Graph adjacency matrix | a node | a node | structural: no link |

On this page we will work with a small supermarket example. Let the numbers of items five customers bought in one week be:

| | Milk | Bread | Coffee | Tea | Pet food | Detergent |
|---|---|---|---|---|---|---|
| Ayşe | 2 | 1 | 0 | 0 | 0 | 0 |
| Burak | 0 | 0 | 1 | 0 | 0 | 3 |
| Cem | 0 | 1 | 0 | 0 | 0 | 0 |
| Deniz | 1 | 0 | 0 | 2 | 0 | 1 |
| Ece | 0 | 0 | 1 | 0 | 0 | 0 |

9 of the 30 cells are non-zero, so the density is 0.30. In a real supermarket's matrix the density is below one in a thousand; here we chose a small example so the formats can be followed by hand.

**In short:** a structural zero is a real zero, while a missing value is an unknown value. Treating empty cells of a rating matrix as zeros misleads the model; this is why the loss is computed only on observed cells, or the zeros get low confidence.

## Storage: COO, CSR and CSC

The idea of sparse storage is simple: do not store the zeros; for each non-zero value store the value itself and its position. The three basic formats record this "position" in different ways.

The **COO (coordinate)** format stores each non-zero value as a (row, column, value) triple. In the supermarket example the rows are [0, 0, 1, 1, 2, 3, 3, 3, 4], the columns [0, 1, 2, 5, 1, 0, 3, 5, 2] and the values [2, 1, 1, 3, 1, 1, 2, 1, 1]. COO is ideal for building a matrix, because adding a new value just means appending a triple to the list. But "give me Deniz's row" requires scanning the whole list.

The **CSR (Compressed Sparse Row)** format compresses the row numbers of COO. The values are ordered row by row and three arrays are stored:

- `data` = [2, 1, 1, 3, 1, 1, 2, 1, 1]: the non-zero values, in row order.
- `indices` = [0, 1, 2, 5, 1, 0, 3, 5, 2]: the column number of each value.
- `indptr` = [0, 2, 4, 5, 8, 9]: where each row starts inside `data`. The values of row $i$ lie in `data[indptr[i]:indptr[i+1]]`.

Deniz's row (number 3) lies between `indptr[3] = 5` and `indptr[4] = 8`: values [1, 2, 1], columns [0, 3, 5], that is 1 milk, 2 tea and 1 detergent. Reading a row takes time proportional to the number of values in it.

**CSC (Compressed Sparse Column)** is the column version of the same idea: `data` = [2, 1, 1, 1, 1, 1, 2, 3, 1], `indices` (now row numbers) = [0, 3, 0, 2, 1, 4, 3, 1, 3], `indptr` = [0, 2, 4, 6, 7, 7, 9]. The pet food column (number 4) has no values, because `indptr[4] = indptr[5] = 7`. CSC is fast for column operations; because decision trees walk through all the values of one variable in order, scikit-learn trees use CSC during training.

### Memory arithmetic

For $n$ rows, $p$ columns and $\text{nnz}$ non-zero values, the memory taken by the three formats is:

$$M_{\text{dense}} = n\,p\,s_v, \qquad M_{\text{CSR}} = \text{nnz}\,(s_v + s_i) + (n + 1)\,s_i, \qquad M_{\text{COO}} = \text{nnz}\,(s_v + 2\,s_i)$$

**Terms:**
- $s_v$: the size of one value in bytes; 8 for float64, 4 for float32.
- $s_i$: the size of one index; 4 for int32, 8 for int64. int64 is needed if there are more than about 2 billion non-zero values.
- $\text{nnz}\,(s_v + s_i)$: in CSR, the value itself and its column number for each value.
- $(n + 1)\,s_i$: the `indptr` array; it depends on the number of rows, not on the number of values.

With one million customers, 50 thousand products and 10 products per customer on average, the dense matrix takes $10^6 \times 5 \times 10^4 \times 8 = 400$ GB. CSR takes $10^7 \times 12 + (10^6 + 1) \times 4 \approx 124$ MB, about 3,200 times less. Ignoring `indptr`, the density at which CSR takes as much space as the dense matrix is $s_v / (s_v + s_i)$, which is $8/12 = 0.67$ for float64 and int32. So in terms of memory, sparse storage pays off as long as the density is below 67%. In practice the threshold is much lower (usually around 10%), because sparse operations access each value indirectly (first the index, then the value) and cannot use the processor's cache well.

### Cost of operations

The main gain of sparse storage is speed. A matrix-vector product $Xv$ needs $n\,p$ multiplications for a dense matrix but only $\text{nnz}$ for CSR, because in each row only the non-zero values are multiplied by the corresponding elements of the vector. Training linear models consists largely of such products: the gradient of logistic regression, $X^\top(\hat{p} - y)$, is also computed in $O(\text{nnz})$ time. On the 5,000 × 5,000 matrix in the Python section (density 0.0005), the sparse product is about 100 times faster than the dense one.

The format has a price too: changing the structure of CSR or CSC, that is inserting a new non-zero value, requires shifting all the arrays. This is why a matrix is built in COO or LIL (list of lists) format and converted to CSR once.

**In short:** COO is suited to building a matrix, CSR to row operations and matrix-vector products, CSC to column operations. Sparse storage reduces memory and computation time in proportion to the density; a 400 GB matrix shrinks to 124 MB.

## Preprocessing that keeps sparsity

There is a simple rule for keeping sparsity: a transformation $f$ applied to each cell separately keeps sparsity only if $f(0) = 0$. If the zeros stay zero they need not be stored; if they turn into non-zero values every cell must be stored.

### Why does subtracting the mean destroy sparsity?

Standardisation subtracts each column's mean and divides by its standard deviation: $z = (x - \mu)/\sigma$. A zero cell becomes $-\mu/\sigma$, which is not zero. In the supermarket example the mean of the milk column is $(2 + 0 + 0 + 1 + 0)/5 = 0.6$, and the milk cells of Burak, Cem and Ece become $-0.6$. In a matrix with a million rows this means all the zeros of every column become non-zero. In the Python section, subtracting the means from a 100,000 × 20,000 matrix raises the share of non-zero cells from 0.0005 to 1.0. This is why scikit-learn refuses to apply `StandardScaler` with mean subtraction to a sparse matrix and raises an error.

The options that keep sparsity are:

- **`StandardScaler(with_mean=False)`:** divides by the standard deviation only and does not subtract the mean: $f(x) = x/\sigma$ and $f(0) = 0$.
- **`MaxAbsScaler`:** divides each column by its largest absolute value: $f(x) = x / \max|x|$. The values land in $[-1, 1]$ and the zeros stay zero. In the supermarket example the milk column becomes [1; 0; 0; 0.5; 0].
- **`Normalizer`:** divides each row (not each column) by its own norm. In text data, bringing every document to unit length makes long and short documents comparable.
- **`log1p`:** the transformation $\log(1 + x)$ keeps sparsity because $\log 1 = 0$, and it reduces the skew of counts. A plain $\log x$ is undefined at zero.
- **TF-IDF:** weights a word's count by how many documents the word occurs in; a zero count stays zero.

### If centring is really needed

Some methods need centred data for theoretical reasons; PCA is chief among them. Here there is a neat mathematical way out: products with the centred matrix can be computed without ever building it. If $\tilde{X} = X - \mathbf{1}\mu^\top$, then:

$$\tilde{X} v = X v - \mathbf{1}\,(\mu^\top v)$$

**Terms:**
- $\tilde{X}$: the centred matrix; it is dense and we do not want to build it.
- $X$: the original sparse matrix.
- $\mathbf{1}$: a vector of length $n$ whose elements are all 1; $\mathbf{1}\mu^\top$ is the matrix whose every row consists of the column means.
- $\mu^\top v$: a single number; the same amount is subtracted from every row.

The right-hand side is just a sparse product and a constant correction. Since iterative eigenvalue methods such as Lanczos or ARPACK access the matrix only through such products, centred PCA can be computed on sparse data without building a dense matrix. In recent versions of scikit-learn, `PCA` accepts sparse input this way with `svd_solver="arpack"`; older versions refuse it, which is why sources and forum answers disagree here.

### Rare columns

Most columns of sparse data contain very few non-zero values: a word occurs in only two documents, a product is bought by only three customers. The coefficient of such a column is very variable because it was learned from two observations, and the model can memorise the training data through these columns. The fix has three sides: drop columns that occur in fewer than $k$ rows (such as `CountVectorizer(min_df=5)`), shrink their coefficients towards zero with L2 regularisation, or set them exactly to zero with L1.

**In short:** transformations with $f(0) = 0$ keep sparsity. Subtracting the mean destroys sparsity; use `with_mean=False`, `MaxAbsScaler`, `log1p` or row normalisation instead. If centring is really needed, it can be done implicitly inside products, without building the matrix.

## How do models behave on sparse data?

### Linear models and regularisation

Linear models work very well on sparse data. The first reason is computational: the prediction $w^\top x$ sums only over the non-zero elements of $x$, and each step of training takes $O(\text{nnz})$ time. The second reason is theoretical. In data such as text, the number of columns is much larger than the number of rows ($p \gg n$), and in such data a hyperplane that separates two classes almost always exists. In that case the generalisation error depends not on the number of dimensions but on the **margin** between the classes: for a problem separated with a large margin, the error bound is of order $R^2\,\|w\|^2 / n$ ($R$ is the norm of the data, $\|w\|$ the norm of the weights). The absence of the number of dimensions from this bound explains why linear SVMs and logistic regression are strong baselines on text data with hundreds of thousands of columns (Joachims, 1998). For the same reason regularisation is essential: if a hyperplane separates the classes perfectly, the coefficients of unregularised logistic regression go to infinity.

L2 regularisation shrinks all coefficients; L1 sets most of them exactly to zero and produces a **sparse model**. In the 5,000-word experiment in the Python section, logistic regression with L2 uses 2,223 non-zero coefficients, while the L1 model reaches almost the same accuracy with 605 coefficients (0.953 against 0.955). The sparsity of the data and the sparsity of the model are different concepts, but they complement each other: a sparse model shows directly which words matter.

### Naive Bayes

Multinomial Naive Bayes is a model designed for count data: for each class it estimates the probability of each word by summing word counts ([Naive Bayes](#naive-bayes)). Training finishes in a single pass, in $O(\text{nnz})$ time. In the experiment Naive Bayes gives the highest accuracy (0.982). One reason must be stated honestly: the documents in the experiment were generated exactly as Naive Bayes assumes, by independent draws from a word distribution that depends on the class. In real texts words depend on each other and this advantage usually shrinks. Still, Naive Bayes is a strong and very fast starting point for text problems with little data and many classes.

### Trees and boosting

A decision tree looks at a single column in each split. On a sparse column a split usually becomes the question "zero or not", and because non-zero values are few, each split separates a very small part of the data. Many splits are needed to combine the information of thousands of weak columns, and random forest's column sampling mostly picks uninformative, rare columns. In the experiment random forest falls behind the linear models with 0.922 accuracy and is much slower.

Gradient boosting libraries use sparsity with two clever ideas. **XGBoost's sparsity-aware split finding** learns, for each split, a default direction for zero or missing values and scans only the non-zero values, so the cost is proportional to nnz rather than to the number of rows (Chen and Guestrin, 2016). **LightGBM's Exclusive Feature Bundling (EFB)** merges mutually exclusive columns (Ke et al., 2017). If two columns are never non-zero in the same row, both can be stored losslessly in a single column: the values of the first column as they are, and the values of the second shifted by a constant. The 81 columns of a one-hot encoded province variable are exactly in this situation and can be reduced to a single column. Which columns to merge is a graph colouring problem: columns that are non-zero together in some row are neighbours, and the same colour means the same bundle. Finding the best solution is NP-hard; LightGBM uses a greedy approach and allows a small number of conflicts. In the small implementation in the Python section, a 50-column one-hot variable shrinks to a single bundle; adding five independent columns that are 30% filled gives 6 bundles, because these columns conflict both with each other and with the one-hot columns.

### kNN and distances

The square of the Euclidean distance expands as:

$$\|a - b\|^2 = \|a\|^2 + \|b\|^2 - 2\,a^\top b$$

**Terms:**
- $\|a\|^2$, $\|b\|^2$: the squared lengths of the two vectors; in the customer example, the sum of the squared numbers of items bought.
- $a^\top b$: the inner product; it gets contributions only from the products the two customers have in common.

In sparse data two vectors often share no non-zero element, so $a^\top b = 0$. The distance then depends only on the lengths of the two vectors, and **the nearest neighbours are not those with similar taste but those with short vectors**. In the supermarket example Cem bought only one loaf of bread. The Euclidean distances are 2 to Ayşe, 3.32 to Burak, 2.65 to Deniz and 1.41 to Ece. Cem's nearest neighbour is Ece, who has no product in common with him and bought only a coffee; Ayşe, who shares the bread, stays further away because her basket is larger.

The fix is to use measures that take length out of the comparison. **Cosine similarity** is the cosine of the angle between two vectors: $\cos(a, b) = a^\top b / (\|a\|\,\|b\|)$. It is $1 / (1 \times \sqrt{5}) = 0.447$ between Cem and Ayşe and 0 between Cem and Ece, so the right neighbour is found. **Jaccard similarity** is, for binary data, the ratio of shared elements to the union: $|A \cap B| / |A \cup B|$. In the neighbours view of the simulation the difference is striking: when basket sizes vary, only 45% of Euclidean neighbours share the taste, against 75% for cosine and Jaccard. When all customers' baskets have the same size, the difference almost disappears (84% against 86%).

There is another problem in high dimensions: the **concentration of distances**. As the dimension grows, the ratio of a point's distances to its nearest and farthest neighbours approaches 1 and "nearest" loses its meaning (Beyer et al., 1999; details on the [kNN](#knn) page). This is why kNN is usually weak on high-dimensional sparse data: in the experiment it reaches 0.535 accuracy with Euclidean distance, 0.591 with cosine and 0.647 with TF-IDF and cosine, all far behind the linear models. The recommended route is to reduce the dimension first (below) and then use cosine similarity.

### Neural networks

In a neural network, the product $x^\top W$ of a one-hot input and a weight matrix just selects a single row of $W$. An **embedding layer** is exactly this: it reads the corresponding row of $W$ from the category's index, without ever building the one-hot vector with thousands of columns. So deep learning processes sparse categorical data in the most efficient form of a sparse product.

**In short:** linear models are both fast and theoretically suited to sparse data, because generalisation depends on the margin, not on the dimension; L1 also makes the model sparse. Naive Bayes is fast on count data. Trees are weak on sparse columns, but XGBoost and LightGBM exploit sparsity with special algorithms. Euclidean distance picks short vectors as neighbours in sparse data; cosine and Jaccard solve this.

## Dimensionality reduction

### TruncatedSVD (LSA)

**TruncatedSVD** is the method that reduces a matrix to its $k$ largest components with the singular value decomposition (SVD), without subtracting the mean:

$$X \approx U_k\,\Sigma_k\,V_k^\top$$

**Terms:**
- $U_k$: an $n \times k$ matrix; multiplied by $\Sigma_k$ it gives the new $k$-dimensional representation of each row.
- $\Sigma_k$: the diagonal matrix of the $k$ largest singular values; the weight of each component in the data.
- $V_k$: a $p \times k$ matrix; which columns each component is made of (a "topic" in text).

Because no centring is done, sparsity is kept and the method works on large text collections. On text this method is called **LSA (Latent Semantic Analysis)** (Deerwester et al., 1990). Its difference from [PCA](#pca) is theoretical: PCA decomposes the covariance matrix $\Sigma = \frac{1}{n}\tilde{X}^\top\tilde{X}$, while TruncatedSVD decomposes the uncentred second-moment matrix, which is $\frac{1}{n}X^\top X = \Sigma + \mu\mu^\top$. If the mean vector $\mu$ is large, the first component largely captures the direction of the mean; the later components resemble those of PCA. In the experiment, 100 components explain only 27% of the variance, yet logistic regression trained on these 100 numbers reaches 0.936 accuracy (0.955 with 5,000 columns).

### Feature hashing

**Feature hashing (the hashing trick)** is the method that limits the dimension without building a vocabulary, by mapping each column name to one of a fixed number $m$ of buckets with a hash function (Weinberger et al., 2009). With the bucket hash $h(i) \in \{0, \dots, m-1\}$ and a separate sign hash $\xi(i) \in \{-1, +1\}$ for feature $i$, element $j$ of the new vector and the expected inner product are:

$$\phi_j(x) = \sum_{i:\; h(i) = j} \xi(i)\, x_i, \qquad E\big[\phi(x)^\top \phi(y)\big] = x^\top y$$

**Terms:**
- $h(i)$: which bucket the feature falls into; features in the same bucket are added together (a collision).
- $\xi(i)$: a random sign; it makes colliding features cancel each other out on average.
- The expectation identity: thanks to the sign hash, the inner product of the hashed vectors is an unbiased estimate of the original inner product. Collisions only increase the variance.

Hashing has two big advantages: no vocabulary needs to be stored, so millions of words need not be kept in memory; and a category the model has never seen also falls into a bucket. The price is collisions. If $u$ distinct features are spread randomly over $m$ buckets, the probability that a feature shares its bucket with another feature is about $1 - e^{-(u-1)/m}$. In the experiment, for $m = 4{,}096$ this share is measured at 0.420 (theory 0.432) and the accuracy is 0.945; at $m = 65{,}536$ the collision share drops to 0.041 and the accuracy equals that of the vocabulary model (0.957). Collisions do so little harm because most of the colliding words are rare and uninformative anyway. In scikit-learn's `FeatureHasher` the sign hash is on by default (`alternate_sign=True`).

### Random projection

**Random projection** is the method that reduces data to fewer dimensions by multiplying it with a random matrix while approximately preserving the distances between points. It rests on the Johnson–Lindenstrauss lemma: to reduce $n$ points to $k$ dimensions while preserving every distance within a factor $(1 \pm \varepsilon)$, this many dimensions suffice (Dasgupta and Gupta, 2003):

$$k \ge \frac{4 \ln n}{\varepsilon^2/2 - \varepsilon^3/3}$$

**Terms:**
- $n$: the number of points. The required dimension depends on the logarithm of the number of points, not on the original number of dimensions.
- $\varepsilon$: the allowed relative distance error; 0.1 means distances are distorted by no more than 10%.
- $k$: the new number of dimensions.

For 1,000 points, 5,920 dimensions suffice at $\varepsilon = 0.1$ and 767 at $\varepsilon = 0.3$. The surprising part of the lemma is that it does not matter whether the original dimension is 5,000 or 5 million. **Sparse random projection** makes most elements of the random matrix zero (Achlioptas, 2003; Li, Hastie and Church, 2006): each element is $+\sqrt{s/k}$ with probability $1/(2s)$, $-\sqrt{s/k}$ with the same probability and 0 otherwise. With $s = \sqrt{p}$ the product becomes much faster and the distance guarantee stays almost the same. In the experiment, when 5,000-dimensional TF-IDF vectors are reduced to 700 dimensions, the mean distance ratio is 1.001 and 98% of the ratios lie between 0.924 and 1.077.

### Sparse PCA

The methods here reduce the dimension while keeping the data sparse. If the components themselves should be sparse, that is each component should be made of few original columns, sparse PCA from the [PCA page](#pca) is used; that is done for interpretability, not for memory.

**In short:** TruncatedSVD decomposes without centring and its first component may drift towards the mean; feature hashing works without a vocabulary and gives an unbiased estimate of the inner product, at the price of collisions; random projection preserves distances by the JL lemma, and the required dimension depends on the logarithm of the number of points.

## Sparsity and cold start in recommender systems

Sparsity reaches its extreme in a user-item matrix: with millions of users and items, each user's interactions are limited to a few dozen. Collaborative filtering finds similar users or items from a user's history and faces two problems. First, two users have very few items in common, so direct user similarity is unreliable, and methods such as matrix factorisation, which represent every user and item by a low-dimensional vector, are preferred. Second is the **cold start** problem: a new user's row is all zeros and no history-based method can recommend anything to them. The fix is to use other information instead of history: a new user is first shown popular items, asked a few preferences when signing up, or served by hybrid models that use features of the items and users (category, age group). Details are on the [recommender systems](#recsys) page.

## Simulation

The simulation has two views. In the memory view you can change the number of rows, the number of columns and the number of non-zero values per row, and compare the space taken by dense and sparse formats. In the neighbours view each of 240 customers has one of four shopping tastes, and for each customer the share of the 10 nearest neighbours with the same taste is computed with three different measures.

<!-- sim -->

Some things worth trying (the neighbour numbers are averages over 10 different datasets):

- **Memory:** with the default settings (1 million rows, about 31,600 columns, 10 values per row) the dense matrix takes 253 GB and CSR 124 MB. Raise the rows to 10 million and the columns to 100 thousand: the dense matrix becomes 8 TB while CSR stays at 1.2 GB.
- **Spread of basket sizes:** with a spread of 0 (everyone's basket the same size), Euclidean, cosine and Jaccard give almost the same purity (84%, 86%, 86%). Raise the spread to 1: Euclidean drops to 45% while cosine stays at 75%. The average basket of the Euclidean neighbours is 1.9 items against an overall mean of 8: Euclidean is choosing neighbours by small baskets, not by taste. In the chart this shows as the small-basket customers on the left gathering at the bottom with low purity: for these customers, who share no products with most others, Euclidean distance depends almost only on basket size.
- **Fuller baskets:** raising the average basket to 20 lifts cosine to 93% but Euclidean only to 56%. More shared products help both measures, but Euclidean's length problem persists.

## In Python

The code computes the CSR and CSC arrays of the supermarket example and the distances to Cem; shows the memory arithmetic and how centring destroys sparsity; compares models on 6,000 text-like documents; tries TruncatedSVD, feature hashing and random projection; and finally implements a greedy EFB bundling. In scikit-learn 1.10, `LogisticRegression` takes the regularisation strength as `alpha` instead of `C`, and the L1 penalty as `l1_ratio=1`.

```python
import numpy as np, pandas as pd, scipy.sparse as sp, time, warnings
from sklearn.preprocessing import StandardScaler, MaxAbsScaler
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction import FeatureHasher
from sklearn.random_projection import johnson_lindenstrauss_min_dim, SparseRandomProjection
from sklearn.naive_bayes import MultinomialNB
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.ensemble import RandomForestClassifier
from sklearn.neighbors import KNeighborsClassifier
from sklearn.feature_extraction.text import TfidfTransformer
from sklearn.model_selection import train_test_split
from sklearn.utils import murmurhash3_32
warnings.filterwarnings("ignore")

# 1) Hand-worked example: 5 customers x 6 products (milk, bread, coffee, tea, pet food, detergent)
X = np.array([[2, 1, 0, 0, 0, 0], [0, 0, 1, 0, 0, 3], [0, 1, 0, 0, 0, 0], [1, 0, 0, 2, 0, 1], [0, 0, 1, 0, 0, 0]])
A = sp.csr_matrix(X)
print("density:", A.nnz / np.prod(A.shape))
print("CSR data   :", A.data); print("CSR indices:", A.indices); print("CSR indptr :", A.indptr)
C = A.tocsc(); print("CSC data   :", C.data); print("CSC indices:", C.indices); print("CSC indptr :", C.indptr)
from sklearn.metrics.pairwise import euclidean_distances, cosine_similarity
print("Euclidean distance to Cem:", np.round(euclidean_distances(X[[2]], X)[0], 2))
print("cosine similarity to Cem:", np.round(cosine_similarity(X[[2]], X)[0], 3))

# 2) Memory: 1 million customers x 50 thousand products, 10 products per customer on average
n, p, nnz = 1_000_000, 50_000, 10_000_000
print(f"\ndense float64: {n * p * 8 / 1e9:.0f} GB | CSR (float64 + int32 index): {(nnz * (8 + 4) + (n + 1) * 4) / 1e6:.0f} MB")
g = np.random.default_rng(0); k = 1_000_000
R = sp.csr_matrix((g.random(k), (g.integers(0, 100_000, k), g.integers(0, 20_000, k))), shape=(100_000, 20_000)); R.sum_duplicates()
print("random 100,000 x 20,000, density 0.0005: CSR bytes", R.data.nbytes + R.indices.nbytes + R.indptr.nbytes, "| dense bytes", 100_000 * 20_000 * 8)
try:
    StandardScaler().fit(R)
except Exception as e:
    print("StandardScaler(with_mean=True) error:", str(e)[:80], "...")
S = StandardScaler(with_mean=False).fit_transform(R); M = MaxAbsScaler().fit_transform(R)
print("nnz after with_mean=False:", S.nnz, "| nnz after MaxAbsScaler:", M.nnz, "| original nnz:", R.nnz)
sub = R[:500]; dense_centered = sub.toarray() - np.asarray(R.mean(axis=0)).ravel()
print("share of non-zeros in the first 500 rows after subtracting the means:", round(np.mean(dense_centered != 0), 4))
R5 = R[:5000, :5000].tocsr(); v = np.random.default_rng(1).normal(size=5000); D = R5.toarray()
t = time.perf_counter(); [R5 @ v for _ in range(20)]; ts = (time.perf_counter() - t) / 20
t = time.perf_counter(); [D @ v for _ in range(20)]; td = (time.perf_counter() - t) / 20
print(f"matrix x vector (5,000 x 5,000): sparse {ts*1000:.2f} ms, dense {td*1000:.1f} ms")

# 3) Text-like data: two classes, a 5000-word vocabulary, ~60 words per document
rng = np.random.default_rng(7); V, N = 5000, 6000
base = rng.dirichlet(np.full(V, 0.05)); shift = rng.dirichlet(np.full(V, 0.05))
y = rng.integers(0, 2, N); rows = []
for i in range(N):
    w = 0.85 * base + 0.15 * (shift if y[i] else base)
    L = max(5, int(rng.lognormal(np.log(60), 0.8)))
    rows.append(sp.csr_matrix(rng.multinomial(L, w / w.sum())))
Xc = sp.vstack(rows).tocsr(); print(f"\ndocument-word matrix {Xc.shape}, density {Xc.nnz / np.prod(Xc.shape):.4f}")
Xtr, Xte, ytr, yte = train_test_split(Xc, y, test_size=0.3, random_state=0)
tf = TfidfTransformer().fit(Xtr); Ttr, Tte = tf.transform(Xtr), tf.transform(Xte)
models = {"Multinomial NB (counts)": (MultinomialNB(), Xtr, Xte), "Logistic L2 (TF-IDF)": (LogisticRegression(alpha=0.1, max_iter=2000), Ttr, Tte),
          "Logistic L1 (TF-IDF)": (LogisticRegression(alpha=0.1, l1_ratio=1.0, solver="saga", max_iter=5000), Ttr, Tte), "Linear SVM (TF-IDF)": (LinearSVC(C=1), Ttr, Tte),
          "Random forest (TF-IDF)": (RandomForestClassifier(300, n_jobs=-1, random_state=0), Ttr, Tte),
          "kNN k=15 Euclidean (counts)": (KNeighborsClassifier(15), Xtr, Xte), "kNN k=15 cosine (counts)": (KNeighborsClassifier(15, metric="cosine"), Xtr, Xte),
          "kNN k=15 cosine (TF-IDF)": (KNeighborsClassifier(15, metric="cosine"), Ttr, Tte)}
out = []
for k, (m, a, b) in models.items():
    t = time.perf_counter(); m.fit(a, ytr); acc = (m.predict(b) == yte).mean()
    extra = int((m.coef_ != 0).sum()) if hasattr(m, "coef_") else None
    out.append({"model": k, "accuracy": round(acc, 3), "time (s)": round(time.perf_counter() - t, 2), "non-zero coefficients": extra})
print(pd.DataFrame(out).to_string(index=False))

# 4) Dimensionality reduction: TruncatedSVD (no centring), hashing, random projection
svd = TruncatedSVD(100, random_state=0).fit(Ttr)
print("\nTruncatedSVD 100 components, explained variance:", round(svd.explained_variance_ratio_.sum(), 3))
Z = svd.transform(Ttr); lr = LogisticRegression(max_iter=2000).fit(Z, ytr); print("SVD-100 + logistic accuracy:", round(lr.score(svd.transform(Tte), yte), 3))
words = [{f"w{j}": int(c) for j, c in zip(r.indices, r.data)} for r in Xc]
for m in [2 ** 8, 2 ** 10, 2 ** 12, 2 ** 16]:
    H = FeatureHasher(m, input_type="dict").transform(words).tocsr(); Htr, Hte = H[: len(ytr)], H[len(ytr):]
    Htr, Hte, ytr2, yte2 = train_test_split(H, y, test_size=0.3, random_state=0)
    t2 = TfidfTransformer().fit(Htr); acc = LogisticRegression(alpha=0.1, max_iter=2000).fit(t2.transform(Htr), ytr2).score(t2.transform(Hte), yte2)
    used = np.unique(Xc.indices); b = np.array([murmurhash3_32(f"w{j}", positive=True) % m for j in used])
    shared = np.mean(np.bincount(b, minlength=m)[b] > 1)
    print(f"hashing m={m:6d}: accuracy {acc:.3f}, share of words sharing a bucket with another word {shared:.3f} (theory {1 - np.exp(-(len(used) - 1) / m):.3f})")
print("JL minimum dimension (n=1000 points): eps=0.1 ->", johnson_lindenstrauss_min_dim(1000, eps=0.1), "| eps=0.3 ->", johnson_lindenstrauss_min_dim(1000, eps=0.3))
P = SparseRandomProjection(700, random_state=0).fit(Ttr[:1000]); Q = P.transform(Ttr[:1000])
d0 = euclidean_distances(Ttr[:200]); d1 = euclidean_distances(Q[:200]); mask = d0 > 0
r = d1[mask] / d0[mask]; print(f"sparse random projection 5000 -> 700: distance ratio mean {r.mean():.3f}, 1%-99% range {np.quantile(r, .01):.3f}-{np.quantile(r, .99):.3f}")

# 5) The EFB idea: pack columns that are never non-zero together into one column (greedy)
cities = rng.integers(0, 50, 2000); onehot = sp.csr_matrix((np.ones(2000), (np.arange(2000), cities)), shape=(2000, 50)).tocsc()
def greedy_bundles(Xcsc, max_conflict=0):
    nz = [set(Xcsc.indices[Xcsc.indptr[j]:Xcsc.indptr[j + 1]]) for j in range(Xcsc.shape[1])]; bundles = []
    for j in np.argsort([-len(s) for s in nz]):
        for b in bundles:
            if len(b["rows"] & nz[j]) <= max_conflict: b["rows"] |= nz[j]; b["cols"].append(j); break
        else: bundles.append({"rows": set(nz[j]), "cols": [j]})
    return bundles
print("\n50-column one-hot province variable -> number of bundles:", len(greedy_bundles(onehot)))
mix = sp.hstack([onehot, sp.csr_matrix((rng.random((2000, 5)) < 0.3).astype(float))]).tocsc()
print("same data + 5 independent sparse columns (30% filled) -> number of bundles:", len(greedy_bundles(mix)))
```

Output:

```
density: 0.3
CSR data   : [2 1 1 3 1 1 2 1 1]
CSR indices: [0 1 2 5 1 0 3 5 2]
CSR indptr : [0 2 4 5 8 9]
CSC data   : [2 1 1 1 1 1 2 3 1]
CSC indices: [0 3 0 2 1 4 3 1 3]
CSC indptr : [0 2 4 6 7 7 9]
Euclidean distance to Cem: [2.   3.32 0.   2.65 1.41]
cosine similarity to Cem: [0.447 0.    1.    0.    0.   ]

dense float64: 400 GB | CSR (float64 + int32 index): 124 MB
random 100,000 x 20,000, density 0.0005: CSR bytes 12397040 | dense bytes 16000000000
StandardScaler(with_mean=True) error: Cannot center sparse matrices: pass `with_mean=False` instead. See docstring for ...
nnz after with_mean=False: 999753 | nnz after MaxAbsScaler: 999753 | original nnz: 999753
share of non-zeros in the first 500 rows after subtracting the means: 1.0
matrix x vector (5,000 x 5,000): sparse 0.05 ms, dense 5.1 ms

document-word matrix (6000, 5000), density 0.0136
                      model  accuracy  time (s)  non-zero coefficients
    Multinomial NB (counts)     0.982      0.01                    NaN
       Logistic L2 (TF-IDF)     0.955      0.04                 2223.0
       Logistic L1 (TF-IDF)     0.953      6.51                  605.0
        Linear SVM (TF-IDF)     0.957      0.03                 1976.0
     Random forest (TF-IDF)     0.922      1.94                    NaN
kNN k=15 Euclidean (counts)     0.535      0.16                    NaN
   kNN k=15 cosine (counts)     0.591      0.15                    NaN
   kNN k=15 cosine (TF-IDF)     0.647      0.16                    NaN

TruncatedSVD 100 components, explained variance: 0.272
SVD-100 + logistic accuracy: 0.936
hashing m=   256: accuracy 0.768, share of words sharing a bucket with another word 1.000 (theory 1.000)
hashing m=  1024: accuracy 0.905, share of words sharing a bucket with another word 0.902 (theory 0.896)
hashing m=  4096: accuracy 0.945, share of words sharing a bucket with another word 0.420 (theory 0.432)
hashing m= 65536: accuracy 0.957, share of words sharing a bucket with another word 0.041 (theory 0.035)
JL minimum dimension (n=1000 points): eps=0.1 -> 5920 | eps=0.3 -> 767
sparse random projection 5000 -> 700: distance ratio mean 1.001, 1%-99% range 0.924-1.077

50-column one-hot province variable -> number of bundles: 1
same data + 5 independent sparse columns (30% filled) -> number of bundles: 6
```

The results match the theoretical expectations. Centring raises the share of non-zero cells to 1 and scikit-learn refuses it; `with_mean=False` and `MaxAbsScaler` do not change the number of non-zero values at all. Naive Bayes, L2 logistic regression and the linear SVM train in less than a tenth of a second and give the highest accuracy; L1 logistic regression takes a few seconds because of the saga solver it uses; random forest is slower and falls behind; in kNN cosine beats Euclidean, but both are weak in high dimensions. The collision share measured for hashing matches the formula $1 - e^{-(u-1)/m}$.

**In short:** on sparse data, linear models and Naive Bayes are both the fastest and the most accurate options; scaling that keeps sparsity and cosine similarity should be used, and methods that do not centre should be chosen for dimensionality reduction.

## Common problems and how to fix them

- **Memory blows up suddenly.** Usually a step has silently made the matrix dense: `.toarray()`, mean subtraction, an operation such as `X + 1`, or a model that does not accept sparse input and converts it to a dense matrix. *Fix:* check `scipy.sparse.issparse(X)` and `X.nnz` after each step, avoid transformations without $f(0) = 0$, and choose models that support sparse input.
- **Counting missing values as zeros.** If the empty cells of a rating matrix are treated as zeros, the predictions are pulled towards zero. *Fix:* compute the loss only on observed cells; with implicit feedback give the zeros a low confidence weight.
- **Too many rare columns.** The model memorises rarely occurring words or products. *Fix:* drop rare columns with a threshold such as `min_df`, use L2 or L1 regularisation, or limit the number of columns with hashing.
- **Euclidean distance finds meaningless neighbours.** In sparse data the nearest neighbours are short vectors. *Fix:* use cosine or Jaccard similarity, normalise the rows, or reduce the dimension with TruncatedSVD first.
- **Tree models are slow and weak.** Thousands of sparse columns are inefficient for trees. *Fix:* try a linear model; if boosting is needed, use XGBoost or LightGBM, which support sparsity (EFB bundles one-hot columns); give categorical variables through the library's own categorical support instead of one-hot encoding.
- **Inserting values into CSR one by one is very slow.** Every insertion shifts the arrays. *Fix:* build the matrix in COO or LIL format and convert it once with `tocsr()`; choose CSR for row operations and CSC for column operations.
- **Unexplainable features with hashing.** It is unknown which words a bucket came from. *Fix:* if interpretability matters, use a vocabulary-based vectoriser; if hashing is needed, choose a large $m$ and record the bucket-word mapping on a sample.
- **New users and items (cold start).** No history-based recommendation can be made for someone whose row is empty. *Fix:* build hybrid models that use popularity, preferences asked at sign-up and content features.

## Test yourself

<details><summary>1. A matrix has 10,000 rows, 2,000 columns and 60,000 non-zero values. What is the density? How many bytes does CSR take with float64 and int32, and how many does the dense matrix take?</summary>

Density $60{,}000 / (10{,}000 \times 2{,}000) = 0.003$. CSR: $60{,}000 \times 12 + 10{,}001 \times 4 = 720{,}000 + 40{,}004 = 760{,}004$ bytes, about 0.76 MB. Dense: $10{,}000 \times 2{,}000 \times 8 = 160{,}000{,}000$ bytes, that is 160 MB. CSR is about 210 times smaller.
</details>

<details><summary>2. The CSR arrays are data = [5, 1, 4], indices = [2, 0, 2], indptr = [0, 1, 1, 3]. Write the three-column matrix.</summary>

The first row is `data[0:1]` = [5] in column 2: [0, 0, 5]. The second row is empty because `indptr[1] = indptr[2] = 1`: [0, 0, 0]. The third row is `data[1:3]` = [1, 4] in columns 0 and 2: [1, 0, 4].
</details>

<details><summary>3. log1p, squaring, x + 1 and standardisation with mean subtraction are to be applied to a sparse matrix. Which keep sparsity?</summary>

Because $\log(1 + 0) = 0$ and $0^2 = 0$, log1p and squaring keep sparsity. Because $0 + 1 = 1$ and $(0 - \mu)/\sigma \ne 0$, x + 1 and standardisation with mean subtraction destroy it.
</details>

<details><summary>4. A customer's vector has length 1. A second customer, who shares no product with them, also has length 1. A third customer, who shares one product (inner product 1), has length 3. Which is the first customer's neighbour under Euclidean distance?</summary>

The distance to the second customer is $\sqrt{1 + 1 - 0} = 1.41$ and to the third $\sqrt{1 + 9 - 2} = 2.83$. Euclidean picks the second customer, who shares no product. Cosine similarity gives 0 to the second and $1/3 = 0.33$ to the third, and picks the customer with the shared product.
</details>

<details><summary>5. Why do all columns often have weights of the same sign in TruncatedSVD's first component?</summary>

TruncatedSVD does not centre and decomposes the matrix $\frac{1}{n}X^\top X = \Sigma + \mu\mu^\top$. In count or TF-IDF data all values are positive and the mean vector $\mu$ is large, so the largest direction is mostly the direction of $\mu$. This component reads like a "general activity level"; the real structure is in the later components.
</details>

<details><summary>6. If you hash 20,000 distinct words into $m = 2^{14} = 16{,}384$ buckets, what is the approximate probability that a word shares its bucket with another word?</summary>

$1 - e^{-(20{,}000 - 1)/16{,}384} = 1 - e^{-1.22} \approx 0.70$. About 70% of the words share a bucket with another word. Accuracy is still often only slightly affected, because most colliding words are rare and the sign hash cancels the effect of collisions on average.
</details>

<details><summary>7. Into how many bundles can LightGBM's EFB reduce the 81 one-hot province columns? Why?</summary>

Into a single bundle. In every row only one province column is 1, so no two columns are non-zero together in the same row. Such mutually exclusive columns can be stored losslessly in a single column by shifting their values into different ranges.
</details>

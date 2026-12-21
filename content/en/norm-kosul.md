## Why this topic?

So far we have done "exact" calculations with matrices. In the real world we hit three problems:

1. **We need to measure how big something is.** The size of an error, of a weight vector, of the difference between two customers. A **norm** measures that.
2. **Data is never perfect.** How much does a small measurement error damage the answer? The **condition number** tells you.
3. **Matrices are not always square and invertible, and they are often huge and almost empty.** For this there are the **pseudo-inverse**, **sparse** matrices and iterative methods.

This topic is the bridge that carries linear algebra from paper to the computer.

## Vector norms: different answers to "how big?"

The **norm** of a vector is its length. But there is more than one way to measure length. For $x = (3, -4)$:

| Norm | Formula | $x = (3, -4)$ | Intuition |
|---|---|---|---|
| L1 (Manhattan) | $\|x\|_1 = \sum \lvert x_i \rvert$ | 7 | The route a taxi drives on a street grid |
| L2 (Euclidean) | $\|x\|_2 = \sqrt{\sum x_i^2}$ | 5 | As the crow flies |
| L∞ (max) | $\|x\|_\infty = \max \lvert x_i \rvert$ | 4 | The single worst component |

In general the **Lp norm** is $\|x\|_p = \left(\sum \lvert x_i \rvert^p\right)^{1/p}$. Always $\|x\|_\infty \le \|x\|_2 \le \|x\|_1$.

A norm's character shows best in its **unit ball**: all points with length exactly 1. A diamond for L1, a circle for L2, a square for L∞. Change p below and drag the point.

<!-- sim:norms -->

> **In real life:** For a taxi driver in a city, the distance between two addresses is close to L1: they cannot drive through buildings, they follow the streets. For a drone it is L2: it flies straight. If a warehouse robot has motors that move along both axes **at the same time**, the time is set by the longer axis: L∞. A chess king is the same: it reaches a square (3, 4) away in 4 moves.

> **In real life:** In a factory, 5 measurements of a part are checked against tolerance. Quality control decides by the "worst deviation" (L∞), not the "total deviation" (L1): if even one measurement is far off, the part is scrapped.

### Where are norms used in ML?

- **Loss functions:** MSE is a squared L2 norm, MAE is an L1 norm. L1 is less sensitive to outliers (it does not square the error).
- **Regularization:** Ridge penalizes the L2 norm of the weights, Lasso the L1 norm. Because the L1 unit ball is a diamond with sharp corners, the solution often lands on a corner, where some weights are **exactly zero**. That is the geometric reason Lasso gives **sparse** models (more in the Regularization topic).
- **Distances:** in k-NN, k-means and anomaly detection, the norm you pick changes the answer to "who is close to whom".
- **Gradient clipping:** in deep learning, if the L2 norm of the gradient passes a threshold, it is scaled down.

## Matrix norms

A matrix's "size" can be measured too. Two common choices, for $A = \begin{bmatrix} 1 & 2 \\ 3 & 4 \end{bmatrix}$:

- **Frobenius norm:** treat all entries as one long vector and take its L2. $\sqrt{1 + 4 + 9 + 16} = \sqrt{30} \approx 5.477$.
- **Spectral norm (operator 2-norm):** **by how much at most** can the matrix stretch a vector? The answer is the largest singular value: $\sigma_{\max} \approx 5.465$.

The spectral norm is the "worst-case stretch", and it is the basis of the condition number.

## Condition number: the magnifying glass for errors

You are solving $Ax = b$, but you measured $b$ and the measurement is slightly off. How much does the answer $x$ get damaged?

$$\frac{\|\Delta x\|}{\|x\|} \le \kappa(A) \, \frac{\|\Delta b\|}{\|b\|}, \qquad \kappa(A) = \frac{\sigma_{\max}}{\sigma_{\min}}$$

The **condition number** $\kappa$ tells you how many times the relative error in the input can be amplified in the output, at most.

- $\kappa \approx 1$: well-conditioned. Orthogonal matrices have exactly 1.
- $\kappa = 10^k$: you roughly **lose k digits of accuracy**. Computers work with about 16 digits, so at $\kappa \approx 10^{16}$ the answer is pure noise.
- $\kappa = \infty$: the matrix is singular.

**By hand:** two equations say almost the same thing:

$$\begin{bmatrix} 1 & 1 \\ 1 & 1.0001 \end{bmatrix} x = \begin{bmatrix} 2 \\ 2.0001 \end{bmatrix} \quad\Rightarrow\quad x = (1, 1)$$

Now change $b_2$ by just 0.0001: $b = (2, 2.0002)$. The new solution is $x = (0, 2)$! A change of one part in ten thousand in the input completely changed the output. This matrix's condition number is about **40,000**.

Geometrically: the two lines are almost parallel. Shift one slightly and the crossing point slides far away. Make the angle small below and change the measurement error.

<!-- sim:condnum -->

> **In real life:** Picture a model that predicts a house's price from its floor area and its number of rooms. The two features carry almost the same information (big house = many rooms). The model's $X^TX$ is ill-conditioned: add 3 new houses to the data and the "floor area coefficient" can jump from +2,000 to −500. Predictions may still be fine, but interpreting the coefficients becomes meaningless.

## Pseudo-inverse: the best answer for a matrix with no inverse

An inverse exists only for square, non-singular matrices. What if $A$ is rectangular or singular? The **Moore-Penrose pseudo-inverse** $A^+$ is defined for every matrix and gives the "best possible" answer:

- **More equations than unknowns (no exact solution):** $x = A^+ b$ is the least squares solution.
- **More unknowns than equations (infinitely many solutions):** $x = A^+ b$ is the one with the **smallest norm** among all solutions.

It is built from the SVD: if $A = U\Sigma V^T$ then $A^+ = V\Sigma^+U^T$. In $\Sigma^+$ each non-zero singular value is inverted and zeros stay zero.

**By hand, example 1 (more equations):** $A = \begin{bmatrix} 1 \\ 2 \end{bmatrix}$, $b = \begin{bmatrix} 3 \\ 4 \end{bmatrix}$. $A^+ = \begin{bmatrix} 0.2 & 0.4 \end{bmatrix}$, so $x = 0.6 + 1.6 = 2.2$. This is the value at which $x \cdot (1, 2)$ is closest to $(3, 4)$.

**By hand, example 2 (more unknowns):** $x_1 + x_2 = 2$. Infinitely many solutions: (2, 0), (0, 2), (1, 1), (5, −3)… For $A = [1\ \ 1]$, $A^+ = \begin{bmatrix} 0.5 \\ 0.5 \end{bmatrix}$ and $x = (1, 1)$. Of all solutions, this is the one closest to the origin.

> **In real life:** Two friends paid a 200 TL bill, but nobody wrote down who paid how much. The information is not enough; there are infinitely many answers. The pseudo-inverse gives the most "moderate" one: 100 and 100. This is exactly the **minimum-norm solution** idea in ML: in big models with more parameters than data points, gradient descent started from zero tends to head towards solutions like this.

## Sparsity and sparse matrices

A matrix whose entries are mostly zero is called **sparse**. In real data this is the rule, not the exception:

- On a movie site each user rates a tiny fraction of the movies.
- In one-hot encoding each row has a single 1.
- In bag of words / TF-IDF each document uses less than a thousandth of the vocabulary.
- In a social network's adjacency matrix, not everyone knows everyone.

<!-- fig:sparse -->

Storing a sparse matrix densely (keeping every cell) wastes both memory and time. Instead, only the non-zeros are stored:

| Format | What it stores | Good for |
|---|---|---|
| COO | (row, column, value) triples | Building the matrix |
| CSR | values, column indices, row starts | Reading row by row, matrix × vector |
| CSC | The column version of CSR | Column operations |

**Two meanings of sparsity:** (1) the *data* is sparse: most values are zero. (2) the *model* is sparse: most weights are zero (Lasso, pruning). Both bring speed, memory savings and interpretability.

## Iterative methods and power iteration

Apply Gaussian elimination to a sparse matrix with millions of rows and elimination fills in the zeros ("fill-in"), and memory explodes. Instead, **iterative** methods are used: start with a guess and improve it step by step using only matrix × vector products. Conjugate gradient (for positive definite matrices) and GMRES are the best known.

**Power iteration** is the simplest way to find the largest eigenvalue: multiply a vector by the matrix again and again, and rescale it to length 1. The direction of the largest eigenvalue becomes a little more dominant at each step.

**By hand:** $A = \begin{bmatrix} 2 & 1 \\ 1 & 2 \end{bmatrix}$, starting from $(1, 0)$:

$(1, 0) \to (2, 1) \to (5, 4) \to (14, 13) \to \dots$. The ratio approaches 1: the vector turns towards $(1, 1)$, and its length grows about **3** times per step. The largest eigenvalue is 3, with eigenvector $(1, 1)/\sqrt{2}$.

> **In real life:** PageRank, which a search engine uses to rank pages, is power iteration applied to the link matrix of billions of pages. The matrix is enormous but very sparse (each page links to only a few others); by doing only matrix × vector products the result is found in a few dozen steps. (More in the Graph theory part.)

## Problems: how to detect them, how to fix them

**1. Ill-conditioning (high condition number).**
- *Detect:* `np.linalg.cond(X)` is large (above $10^6$ is a warning sign); coefficients jump with small data changes; unscaled features (income in TRY next to age); high-degree polynomials. For example, a 9th-degree polynomial on 10 points between 0 and 1 has a matrix with condition number $1.5 \times 10^7$, and its $X^TX$ has $2.3 \times 10^{14}$.
- *Fix:* standardize features; drop or combine features that repeat each other; ridge regularization; QR/SVD (`lstsq`) instead of the normal equations; orthogonal polynomials or splines instead of raw polynomials.

**2. Accidentally turning sparse data dense.**
- *Detect:* MemoryError or a big slowdown; `X.toarray()`, huge DataFrames after `pd.get_dummies`; `StandardScaler` (centring turns zeros into non-zeros).
- *Fix:* stay in `scipy.sparse` formats; `OneHotEncoder(sparse_output=True)`; scaling without centring (`StandardScaler(with_mean=False)`, `MaxAbsScaler`); models that accept sparse input (linear models, LightGBM/XGBoost).

**3. Small singular values blow up noise in the pseudo-inverse.**
The inverse of $\sigma = 10^{-12}$ is $10^{12}$; an almost-zero direction takes over the answer.
- *Detect:* a big gap between large and tiny values in `np.linalg.svd`; a solution with an absurdly large norm.
- *Fix:* treat singular values below a threshold as zero (`np.linalg.pinv(A, rcond=1e-10)`, truncated SVD), or use ridge (Tikhonov).

**4. The wrong norm.**
- *Detect:* a model trained with MSE on data with outliers gets dragged by a few points; with features in different units, one dominates the L2 distance.
- *Fix:* MAE or Huber loss when there are outliers; scale before computing distances; pick the norm that fits the problem (L∞ when the worst case matters).

## Python

```python
import numpy as np
from scipy import sparse

x = np.array([3., -4.])
print(np.linalg.norm(x, 1), np.linalg.norm(x), np.linalg.norm(x, np.inf))   # 7 5 4

A = np.array([[1., 2.], [3., 4.]])
print(np.linalg.norm(A, 'fro'), np.linalg.norm(A, 2))   # 5.477 5.465

# Condition number
B = np.array([[1, 1], [1, 1.0001]])
print(np.linalg.cond(B))                                 # ~40002
print(np.linalg.solve(B, [2, 2.0001]))                   # [1, 1]
print(np.linalg.solve(B, [2, 2.0002]))                   # [0, 2]

# Pseudo-inverse
print(np.linalg.pinv(np.array([[1.], [2.]])) @ [3, 4])   # [2.2]
print(np.linalg.pinv(np.array([[1., 1.]])) @ [2])        # [1, 1]

# Sparse matrix
R = sparse.random(10_000, 5_000, density=0.001, format='csr', random_state=0)
print(R.nnz, R.data.nbytes + R.indices.nbytes + R.indptr.nbytes, 10_000 * 5_000 * 8)

# Power iteration
M = np.array([[2., 1.], [1., 2.]]); v = np.array([1., 0.])
for _ in range(20):
    w = M @ v; lam = np.linalg.norm(w); v = w / lam
print(lam, v)                                            # 3.0 [0.707 0.707]
```

## Common mistakes

- **Thinking "small determinant = ill-conditioned".** The determinant depends on scale: $0.1 I$ (100×100) has determinant $10^{-100}$ but condition number 1. Look at the condition number.
- **Solving equations with `np.linalg.inv`.** Computing the inverse explicitly is both slower and less accurate. Use `solve` or `lstsq`.
- **Treating L1 and L2 regularization as the same.** L2 shrinks weights but rarely zeroes them; L1 produces exact zeros.
- **Centring sparse data.** Subtracting the mean turns all zeros into non-zeros and makes the matrix dense.

## Test yourself

<details><summary><b>1. Find the L1, L2 and L∞ norms of x = (1, −2, 2).</b></summary>

L1 = 1 + 2 + 2 = 5. L2 = √(1 + 4 + 4) = 3. L∞ = 2. Order: 2 ≤ 3 ≤ 5. ✓
</details>

<details><summary><b>2. A matrix has singular values 50 and 0.005. Your data has 4 significant digits. Can you trust the solution?</b></summary>

$\kappa = 50 / 0.005 = 10^4$: you lose about 4 digits. Starting with 4 significant digits, almost no reliable digits are left in the solution. You need regularization, feature fixes or more precise measurements.
</details>

<details><summary><b>3. A click matrix has 1 million users × 100,000 products, and each user clicked 50 products on average. Roughly estimate the memory of the dense and the CSR versions (float64 values, int32 indices).</b></summary>

Dense: $10^6 \times 10^5 \times 8$ bytes = 800 GB. Non-zeros: $5 \times 10^7$. CSR: values 400 MB + column indices 200 MB + row starts about 4 MB ≈ **0.6 GB**. About 1,300 times smaller.
</details>

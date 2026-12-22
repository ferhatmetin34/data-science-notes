## Why this topic?

In the previous topic we saw that a matrix bends space: it rotates, stretches and shears. But most matrices hide an order inside. Arrows in some directions **do not turn at all** when the matrix acts; they only get longer or shorter. Once you find these special directions, a complicated-looking matrix becomes simple: "stretch 3× this way, leave that way as it is."

These special directions are called **eigenvectors**, and their stretch factors are **eigenvalues**. In the second half of this topic, **SVD** extends the same idea to every matrix, even non-square ones. PCA, recommendation systems, image compression, Google's first ranking algorithm: these two tools sit under all of them.

## Eigenvector: the direction a matrix cannot turn

Think of a sheet of dough. You roll the rolling pin only back and forth. Arrows drawn on the dough along the rolling direction just get longer, and arrows perpendicular to it stay as they are. An arrow drawn diagonally both stretches and changes direction. The first two directions are the eigenvectors of this "rolling-pin matrix".

In math:

$$A v = \lambda v$$

Apply the matrix to $v$ and you get $v$ multiplied by a number. That number, $\lambda$ (lambda), is the eigenvalue:

- $\lambda = 3$: the arrow got 3 times longer in the same direction.
- $\lambda = 1$: the arrow did not change at all.
- $0 < \lambda < 1$: the arrow got shorter.
- $\lambda < 0$: the arrow flipped to the opposite direction.
- $\lambda = 0$: the arrow was squashed to zero (the matrix destroys information in this direction, and the determinant is 0).

Turn the arrow below. Whenever the pink arrow lands on the blue one, you have caught an eigenvector:

<!-- sim:eigen -->

Lessons from the simulation:

- In a **symmetric** matrix (the top-right b equals the bottom-left c) the two eigenvectors are always **perpendicular** and the eigenvalues are real numbers. A covariance matrix is exactly this kind of matrix, which is why this property is so useful in PCA.
- In the **rotate** matrix no direction stays put: there is no real eigenvector.
- The **shear** matrix has only one eigenvector direction: the horizontal axis.
- The dashed circle turns into an ellipse. For a symmetric matrix the ellipse's axes are exactly the eigenvector directions.
- Always **trace = λ₁ + λ₂** and **determinant = λ₁ · λ₂**. This also explains why the determinant is the "area scale factor": stretch λ₁ times one way and λ₂ times the other, and areas grow λ₁λ₂ times.

> **In real life:** A bridge or a building vibrates in the wind or under people's footsteps. The structure's "natural frequencies" are the eigenvalues of a matrix, and its vibration shapes are the eigenvectors. Engineers compute them because if an outside push matches one of those frequencies, the vibration grows. That is why a pedestrian bridge in London swayed sideways on its opening day and was closed until dampers were added.

## Finding eigenvalues by hand

$A v = \lambda v$ means $(A - \lambda I) v = 0$. If a non-zero $v$ satisfies this, then $A - \lambda I$ squashes a direction to zero, so its determinant is zero:

$$\det(A - \lambda I) = 0$$

- $\lambda$: the eigenvalue we are looking for; $I$: the identity matrix.
- $\det$: the determinant. It is zero when $A - \lambda I$ squashes one direction completely.

**Example:** $A = \begin{bmatrix} 2 & 1 \\ 1 & 2 \end{bmatrix}$

$$\det \begin{bmatrix} 2-\lambda & 1 \\ 1 & 2-\lambda \end{bmatrix} = (2-\lambda)^2 - 1 = 0 \;\Rightarrow\; \lambda_1 = 3,\; \lambda_2 = 1$$

- For $\lambda_1 = 3$, $v_1 = [1, 1]$. Check: $A [1, 1] = [3, 3] = 3 \cdot [1, 1]$ ✓
- For $\lambda_2 = 1$, $v_2 = [1, -1]$. Check: $A [1, -1] = [1, -1]$ ✓

Interpretation: this matrix stretches one diagonal 3× and leaves the other diagonal unchanged. Trace $= 4 = 3 + 1$, determinant $= 3 = 3 \cdot 1$. The "Symmetric" button in the simulation is exactly this matrix.

## Eigendecomposition: taking a matrix apart

Put the eigenvectors into the columns of a matrix ($Q$) and the eigenvalues into a diagonal matrix ($\Lambda$):

$$A = Q \Lambda Q^{-1}$$

Read the formula like a recipe: "first switch to the eigenvectors' coordinate system ($Q^{-1}$), stretch each axis by its eigenvalue there ($\Lambda$), then switch back ($Q$)." A complicated transformation, seen from the right angle, is nothing but stretches along axes.

The big payoff comes when you must apply a matrix **again and again**:

$$A^n = Q \Lambda^n Q^{-1}$$

$\Lambda^n$ is easy: raise each eigenvalue to the n-th power. As $n$ grows, the largest eigenvalue dominates the others, and it tells you where the system goes in the long run.

<!-- fig:bikes -->

> **In real life:** Google's first ranking algorithm, PageRank, is the same idea. Picture someone surfing the web by clicking random links. How much of their time they spend on each page in the long run is the eigenvector with eigenvalue 1 of the "link matrix". A page that gets visited a lot is an important page. Same math as the 600 / 400 split in the bike example, just with billions of stations.

## The covariance matrix and the bridge to PCA

The **covariance matrix**, which shows how the features of a dataset vary together, is always symmetric. Its eigenvectors point in the directions where the data spreads most, and its eigenvalues are the amount of variance in each direction.

<!-- fig:covpca -->

> **In real life:** When a clothing brand collects 10 measurements from its customers (height, weight, shoulder width, arm length and so on), most of them rise together. The eigenvector of the covariance matrix with the largest eigenvalue is the "overall size" direction; the second is usually the "slim or broad" direction. Sizes S, M, L and XL can be designed from these two numbers instead of 10 measurements. We will see this in detail in the PCA topic.

## SVD: the decomposition that works for every matrix

Eigendecomposition only works for square matrices, and not always even then (remember the rotate example). Real data is rarely square: 10,000 customers × 50 products, say. **SVD (Singular Value Decomposition)** splits every matrix, without exception, into three simple pieces:

$$A = U \Sigma V^T$$

- $A$: any matrix (e.g. customers × products).
- $V^T$: the matrix doing the first rotation; $\Sigma$: the matrix with the singular values on its diagonal, stretching along the axes; $U$: the matrix doing the second rotation.

Read it like a recipe again: **rotate** ($V^T$), **stretch** along the axes ($\Sigma$), **rotate** again ($U$). Applied to a circle, the result is an ellipse, and the lengths of the ellipse's axes are the **singular values** ($\sigma_1 \ge \sigma_2 \ge \dots \ge 0$).

The same formula can also be written as a sum:

$$A = \sigma_1 u_1 v_1^T + \sigma_2 u_2 v_2^T + \sigma_3 u_3 v_3^T + \dots$$

- $\sigma_i$: the $i$-th singular value, the weight of that layer.
- $u_i$: the $i$-th column of $U$; $v_i^T$: the $i$-th column of $V$ written as a row. The product $u_i v_i^T$ is a "layer" matrix of the same size as $A$.

Each term is a "layer": a column vector times a row vector, weighted by a singular value. Layers with large singular values carry the main structure of the matrix; small ones carry fine detail and noise. Keeping the first $k$ layers and dropping the rest is called **low-rank approximation**, and it is the best possible rank-$k$ approximation.

<!-- sim:svdimg -->

> **In real life:** Picture a user × film rating table on a streaming platform. It is huge and most of its cells are empty. SVD splits the table into a few hidden "taste axes": one like action vs. romance, another like new vs. classic. Every user and every film is described by a few numbers on these axes, and your rating for a film you have not watched is predicted as the dot product of your taste vector and the film's vector. This idea was at the heart of the winning approach in a famous prediction contest run by a streaming company.

A small example. Ratings 1-5, users and films:

| | Action A | Action B | Romance A | Romance B |
|---|---|---|---|---|
| Ece | 5 | 5 | 1 | 1 |
| Kaan | 4 | 5 | 1 | 2 |
| Selin | 1 | 1 | 5 | 4 |
| Deniz | 2 | 1 | 4 | 5 |

SVD finds two large singular values in this table; the others are very small. The first layer is "how many points everyone gives on average", the second is the "action fan or romance fan" axis. Instead of 16 numbers, two layers carry 99% of the energy.

> **In real life:** The same family shows up elsewhere. Applying SVD to a word × document matrix (latent semantic analysis) discovers that "car" and "automobile" belong to the same topic. One of the earliest face recognition methods used the eigenvectors of face photos ("eigenfaces"). And to clean noise out of a recording, you drop the small singular values.

### How eigenvalues and singular values are linked

- $A^T A$ is a symmetric matrix. Its eigenvalues are the squares of $A$'s singular values: $\lambda_i = \sigma_i^2$. The columns of $V$ are the eigenvectors of $A^T A$.
- For a symmetric matrix with positive eigenvalues (such as a covariance matrix), SVD and eigendecomposition are the same thing.
- In practice PCA is usually computed by applying SVD directly to the mean-centred data matrix rather than to the covariance matrix. It is numerically more stable.

## Positive definite matrices: a bowl or a saddle?

A symmetric matrix whose eigenvalues are all positive is called **positive definite**. The easiest way to see what this means is through a surface: plot the function $f(x) = x^T A x$.

- All eigenvalues positive: the surface is a **bowl** that curves upward in every direction. It has a single lowest point.
- Some positive, some negative: a **saddle** that curves up one way and down the other (a horse saddle, or a Pringles crisp).
- Some equal to 0: a **trough** that is completely flat in one direction (**positive semi-definite**).

There are several equivalent tests: all eigenvalues > 0; all upper-left sub-determinants > 0; $x^T A x > 0$ for every non-zero $x$; or $A$ can be written as $A = R^T R$ with $R$ having independent columns. For example $\begin{bmatrix} 2 & 1 \\ 1 & 2 \end{bmatrix}$: top-left $2 > 0$, determinant $3 > 0$, eigenvalues 3 and 1. A bowl.

> **In real life:** Training a model means searching for the lowest point of the loss surface. Whether a flat spot you found is really "the bottom of a pit" or a saddle is decided by the matrix of second derivatives there (the **Hessian**): if it is positive definite, you are at the bottom of a bowl. The loss of linear regression is always a bowl, which is why it has a single exact solution. Also, a **covariance matrix** is always positive semi-definite; if a calculation gives a negative variance, there is a bug in the data or the code.

## Python

```python
import numpy as np

A = np.array([[2., 1.],
              [1., 2.]])
vals, vecs = np.linalg.eigh(A)      # eigh for symmetric matrices: [1., 3.]
vals, vecs                          # columns are eigenvectors (length 1)

# Bike example: Markov matrix, eigenvector for eigenvalue 1
M = np.array([[0.8, 0.3],
              [0.2, 0.7]])
w, V = np.linalg.eig(M)             # w = [1. , 0.5]
v = V[:, np.argmax(w)]
v / v.sum() * 1000                  # [600., 400.]

# Power iteration: apply the matrix again and again
x = np.array([1000., 0.])
for _ in range(30):
    x = M @ x
x                                   # ~[600., 400.]

# SVD and low-rank approximation
R = np.array([[5, 5, 1, 1],
              [4, 5, 1, 2],
              [1, 1, 5, 4],
              [2, 1, 4, 5]], dtype=float)
U, s, Vt = np.linalg.svd(R, full_matrices=False)
s                                   # singular values, largest first
k = 2
R_k = U[:, :k] @ np.diag(s[:k]) @ Vt[:k, :]
np.round(R_k, 1)                    # very close to the original
(s[:k]**2).sum() / (s**2).sum()     # share of "energy" kept

# Only the first k components, for large sparse matrices
from sklearn.decomposition import TruncatedSVD
svd = TruncatedSVD(n_components=2).fit(R)
```

## Common mistakes

- **Using `eig` on a symmetric matrix.** `np.linalg.eigh` is faster and more stable for symmetric matrices, and it returns real, sorted eigenvalues.
- **Reading meaning into an eigenvector's sign or length.** If $v$ is an eigenvector, so are $-v$ and $5v$. Libraries pick one of length 1, and the sign can change between versions. That is why a PCA component sometimes "flips"; it is not a bug.
- **Confusing singular values with eigenvalues.** Singular values are always 0 or positive; eigenvalues can be negative or even complex.
- **Interpreting eigenvectors of features on different scales.** With one column in TL and another in years, the top eigenvector points almost entirely at the TL column because its variance is enormous. Standardise first.
- **Computing a full SVD of a huge matrix.** For a table with a million rows you do not need every singular value; `TruncatedSVD` or randomized SVD finds just the first k quickly.

## Test yourself

<details><summary><b>1. What are the eigenvalues and eigenvectors of A = [[3, 0], [0, 0.5]]?</b></summary>

The eigenvalues of a diagonal matrix are the numbers on the diagonal: 3 and 0.5. The eigenvectors are the axes: [1, 0] (stretched 3×) and [0, 1] (halved).
</details>

<details><summary><b>2. A matrix has an eigenvalue of 0. Does it have an inverse?</b></summary>

No. The determinant is the product of the eigenvalues, so if one is 0 the determinant is 0. The matrix squashes that eigenvector's direction to zero, and squashed information cannot be recovered.
</details>

<details><summary><b>3. How many numbers do you store if you keep a 1000 × 1000 photo at rank 50?</b></summary>

Each layer needs 1000 (u) + 1000 (v) + 1 (σ) = 2001 numbers, so 50 layers need 100,050. The original had 1,000,000 numbers, so about 10%.
</details>

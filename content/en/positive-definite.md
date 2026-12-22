## Why this topic?

You can ask a matrix: "are you a bowl?" If the answer is yes, it is called **positive definite**, and life gets easier: there is a single lowest point, gradient descent rolls there safely, Cholesky solves it very fast, and it can be the covariance of a probability distribution.

In ML this question shows up everywhere:

- If the Hessian of a loss is positive definite, the point you found really is a **minimum**, not a saddle point.
- Every **covariance matrix** is at least positive semidefinite. If yours is not, something went wrong.
- $X^TX$ in linear regression, **kernel matrices** in SVMs and Gaussian processes, and $X^TX + \lambda I$ in ridge all belong to this family.

## Quadratic form: seeing a matrix as a surface

For a symmetric matrix $A$ and a vector $x$ we can produce a single number:

$$f(x) = x^T A x$$

In 2×2, with $A = \begin{bmatrix} a & b \\ b & c \end{bmatrix}$, this is $f(x, y) = ax^2 + 2bxy + cy^2$. Think of it as a landscape: a height at every point $(x, y)$.

There are three basic shapes:

| Shape | Meaning | Name |
|---|---|---|
| Bowl: up in every direction | $x^TAx > 0$ whenever $x \neq 0$ | Positive definite |
| Trough: one direction flat | $x^TAx \ge 0$, $= 0$ in some directions | Positive semidefinite |
| Saddle: up one way, down the other | Positive for some $x$, negative for others | Indefinite |

An upside-down bowl (a dome) is **negative definite**.

Change $a$, $b$, $c$ below. Be sure to press **Hidden saddle**: $a$ and $c$ on the diagonal are both positive, yet the surface is a saddle.

<!-- sim:quadform -->

> **In real life:** A marble dropped into a valley (a bowl) always rolls to the same lowest point, wherever you drop it. On a mountain pass (a saddle) you are low along the road, but there are peaks on either side. A hiker on the pass might think "I'm at the lowest point"; they are looking the wrong way. The point where an optimization algorithm gets stuck can be such a saddle.

## How do we know it is positive definite? Five equivalent tests

For a symmetric $A$, the five statements below are **either all true or all false**. Use whichever is easiest.

1. **Energy test:** $x^T A x > 0$ for every $x \neq 0$. (The definition itself.)
2. **Eigenvalue test:** all eigenvalues are positive.
3. **Upper-left determinants (Sylvester):** the determinants of the 1×1, 2×2, …, n×n submatrices starting at the top-left corner are all positive.
4. **Pivot test:** all pivots from Gaussian elimination without row swaps are positive.
5. **Cholesky test:** $A = LL^T$ with $L$ lower triangular and a positive diagonal.

**By hand, example 1:** $A = \begin{bmatrix} 2 & 1 \\ 1 & 2 \end{bmatrix}$

- Eigenvalues: $\lambda^2 - 4\lambda + 3 = 0$, so 3 and 1. Both positive. ✓
- Upper-left determinants: $2 > 0$ and $\det A = 4 - 1 = 3 > 0$. ✓
- Pivots: 2, then $2 - \tfrac{1}{2} \cdot 1 = 1.5$. ✓
- Energy: $2x^2 + 2xy + 2y^2 = (x+y)^2 + x^2 + y^2$. A sum of squares, zero only at $x = y = 0$. ✓

Verdict: **positive definite**. Like the "Bowl" in the simulation.

**By hand, example 2 (a trap):** $B = \begin{bmatrix} 1 & 2 \\ 2 & 1 \end{bmatrix}$

Positive diagonal, all entries positive. Looks like a bowl. But:

- $\det B = 1 - 4 = -3 < 0$. ✗
- Eigenvalues are 3 and −1.
- For $x = (1, -1)$: $1 - 4 + 1 = -2 < 0$. In this direction we go down.

Verdict: **indefinite**, a saddle. "All numbers positive" does not mean positive definite.

> **In real life:** A bridge engineer looks at the structure's **stiffness matrix**. If it is positive definite, whatever direction you push the bridge, it bends a little and springs back; the stored energy ($x^TKx$) is always positive. If it is not positive definite, the structure offers no resistance in some direction and collapses like a mechanism. That is why analysis software runs this test with Cholesky first.

## The eigenvalues tell the shape of the bowl

The eigenvectors of a positive definite $A$ are the **main axes** of the bowl, and the eigenvalues give the **steepness** along them. They are the yellow arrows in the simulation.

- Equal eigenvalues: a round bowl (contour lines are circles).
- One very large and one very small: a long, narrow valley (an ellipse). The ratio largest / smallest eigenvalue is the **condition number**.
- A zero eigenvalue: that direction is completely flat, a trough.

This is the source of the "narrow valley" problem in optimization: if the Hessian's condition number is large, gradient descent zig-zags. (We saw this in the Optimizers topic.)

## Cholesky decomposition: the square root of a matrix

Every positive definite matrix can be written as a lower triangular matrix times its transpose:

$$A = L L^T$$

- $L$: a lower-triangular matrix (zeros above the diagonal); $L^T$ is its transpose, the upper-triangular version.

It is the matrix version of taking the square root of a positive number. For example 1:

$$\begin{bmatrix} 2 & 1 \\ 1 & 2 \end{bmatrix} = \begin{bmatrix} 1.414 & 0 \\ 0.707 & 1.225 \end{bmatrix} \begin{bmatrix} 1.414 & 0.707 \\ 0 & 1.225 \end{bmatrix}$$

Working: $L_{11} = \sqrt{2}$, $L_{21} = 1/\sqrt{2}$, $L_{22} = \sqrt{2 - 1/2} = \sqrt{1.5}$. If the number under a square root comes out negative, the matrix is not positive definite. In practice this is the fastest positive definite test: try Cholesky; if it fails, it is not.

Why does it matter?

- It solves systems about **twice as fast** as LU, needs no pivoting and is numerically stable.
- It is used to **generate correlated data**: multiply independent noise $z$ by $L$ and $x = Lz$ has covariance exactly $A$.

<!-- fig:cholcorr -->

## Why is a covariance matrix always positive semidefinite?

Let $X$ be a random vector with covariance matrix $\Sigma$. Build any combination with a weight vector $w$: $w^TX$. Its variance is

$$\text{Var}(w^T X) = w^T \Sigma w$$

A variance cannot be negative. So $w^T\Sigma w \ge 0$ for every $w$: a covariance matrix is positive semidefinite. It can be zero only if one variable is an exact linear combination of the others (for example both a "price in TRY" and a "price in USD" column).

**By hand: portfolio risk.** Two stocks with annual volatility 20% and 30%, correlation 0.3.

$$\Sigma = \begin{bmatrix} 0.04 & 0.018 \\ 0.018 & 0.09 \end{bmatrix}, \quad w = \begin{bmatrix} 0.5 \\ 0.5 \end{bmatrix}$$

$$w^T \Sigma w = 0.25 \cdot 0.04 + 0.25 \cdot 0.09 + 2 \cdot 0.25 \cdot 0.018 = 0.0415$$

Portfolio volatility is $\sqrt{0.0415} \approx$ **20.4%**. The average volatility of the two stocks is 25%, yet the portfolio's is lower: diversification. What guarantees that this calculation always gives a meaningful (non-negative) number is that $\Sigma$ is positive semidefinite.

> **In real life:** If a bank's risk team estimates the covariance matrix of hundreds of stocks piece by piece, from different dates and with missing data, the matrix may not be positive semidefinite. Then some portfolios come out with "negative risk". That is impossible, and the optimizer immediately wants to put all the money into that portfolio. The "Problems" section below explains how to detect and fix this.

## Where does it show up in ML?

| Where | Why positive (semi)definite? |
|---|---|
| Hessian and minima | If the gradient is zero and the Hessian is positive definite, the point is a local minimum. Indefinite means a saddle |
| Convex functions | If the Hessian is positive semidefinite everywhere, the function is convex: every local minimum is global |
| Linear regression | $X^TX$ is positive semidefinite; with independent columns it is positive definite and the solution is unique |
| Ridge regression | The eigenvalues of $X^TX + \lambda I$ are $\lambda_i + \lambda > 0$: always positive definite, always solvable |
| Multivariate normal | The covariance must be positive definite; the density contains $\Sigma^{-1}$ and $\det\Sigma$ |
| Kernel methods (SVM, Gaussian process) | A valid kernel must produce a positive semidefinite matrix for any data |
| Mahalanobis distance | $\sqrt{(x-\mu)^T\Sigma^{-1}(x-\mu)}$ is a distance only if $\Sigma$ is positive definite |
| Newton's method | If the Hessian is positive definite, the Newton step goes downhill |

> **In real life:** You measure height and weight in a class. Being 10 cm taller than average is a different "distance" from being 10 kg heavier; also, tall people tend to be heavier. Mahalanobis distance uses the covariance matrix to account for both: someone 2 metres tall and 50 kg comes out very far away (an anomaly) as a combination, even though each value alone is ordinary.

## Problems: how to detect them, how to fix them

**1. An estimated covariance matrix is not positive semidefinite.**
Computing each pair separately (pairwise) with missing data, combining correlations from different sources by hand, or rounding can cause this.
- *Detect:* `np.linalg.eigvalsh(S).min() < 0`; `np.linalg.cholesky(S)` raises an error; some portfolios get a negative variance.
- *Fix:* clip the negative eigenvalues to zero (or a small positive number) and rebuild the matrix ("nearest PSD matrix"); compute the covariance from complete rows if possible; use shrinkage (Ledoit-Wolf).

**2. More variables than observations ($p > n$).**
The sample covariance has rank at most $n - 1$: positive semidefinite but singular. It has no inverse, so Mahalanobis distance and LDA break.
- *Detect:* `np.linalg.matrix_rank(S) < p`, the smallest eigenvalue is essentially zero, the condition number is huge.
- *Fix:* shrinkage ($\hat\Sigma = (1-\alpha)S + \alpha \cdot \text{diag}$), a ridge-like $S + \lambda I$, or dimensionality reduction with PCA.

**3. Cholesky fails on a nearly positive definite matrix.**
In Gaussian processes the kernel matrix is positive definite in theory, but with points close together the smallest eigenvalue is something like $10^{-17}$, and rounding pushes it negative.
- *Detect:* `LinAlgError: Matrix is not positive definite`; the smallest eigenvalue is about $-10^{-15}$.
- *Fix:* add a small **jitter** to the diagonal: $K + 10^{-6} I$. The `alpha` parameter in scikit-learn does exactly this.

**4. Newton's method heads the wrong way.**
If the Hessian is indefinite, the Newton step can head towards a saddle or a maximum.
- *Detect:* the loss goes up; the Hessian has a negative eigenvalue.
- *Fix:* add $\mu I$ to the Hessian (Levenberg-Marquardt / damping), use a line search, or use methods such as quasi-Newton (BFGS) that always keep a positive definite approximation.

**5. The "positive diagonal means positive definite" myth.**
As in example 2, a matrix with a positive diagonal can be a saddle.
- *Detect:* check the upper-left determinants or the eigenvalues.
- *Fix:* always run a full test (Cholesky is the cheapest). The one valid shortcut: if each diagonal entry is positive and larger than the sum of the absolute values of the other entries in its row (diagonally dominant), the matrix is positive definite.

## Python

```python
import numpy as np

A = np.array([[2., 1.], [1., 2.]])
B = np.array([[1., 2.], [2., 1.]])

def is_pd(M):
    try:
        np.linalg.cholesky(M)
        return True
    except np.linalg.LinAlgError:
        return False

print(is_pd(A), is_pd(B))                 # True False
print(np.linalg.eigvalsh(A))              # [1. 3.]
print(np.linalg.eigvalsh(B))              # [-1. 3.]
print(np.linalg.cholesky(A))              # [[1.414 0], [0.707 1.225]]

# Generating correlated data
Sigma = np.array([[1., .7], [.7, 1.]])
L = np.linalg.cholesky(Sigma)
z = np.random.default_rng(0).standard_normal((2, 10_000))
x = L @ z
print(np.corrcoef(x)[0, 1])               # ~0.70

# Portfolio risk
S = np.array([[.04, .018], [.018, .09]]); w = np.array([.5, .5])
print(np.sqrt(w @ S @ w))                 # 0.2037

# Repairing a broken covariance: clip negative eigenvalues
def nearest_psd(M, eps=1e-10):
    vals, vecs = np.linalg.eigh((M + M.T) / 2)
    return vecs @ np.diag(np.clip(vals, eps, None)) @ vecs.T

# Jitter for a Gaussian process
K = np.ones((3, 3))                       # singular
L = np.linalg.cholesky(K + 1e-6 * np.eye(3))
```

## Common mistakes

- **Applying these tests to a non-symmetric matrix.** Positive definiteness is normally used for symmetric matrices. If yours is not symmetric, look at $(A + A^T)/2$: $x^TAx$ only depends on the symmetric part.
- **Looking only at the diagonal or at the signs of the entries.** Example 2.
- **Using the upper-left determinant test for semidefiniteness.** For positive semidefinite you need **all principal minors** ≥ 0, not just the upper-left ones. To be sure, look at the eigenvalues.
- **Using `np.linalg.eig` for a symmetric matrix.** Tiny imaginary parts can appear. Use `eigvalsh` / `eigh` for symmetric matrices.
- **Confusing positive definite with "all entries positive" (a positive matrix).** They are different things: $\begin{bmatrix} 2 & -1 \\ -1 & 2 \end{bmatrix}$ is positive definite yet has negative entries.

## Test yourself

<details><summary><b>1. Is A = [[4, 2], [2, 3]] positive definite? Check with two different tests.</b></summary>

Upper-left determinants: $4 > 0$ and $12 - 4 = 8 > 0$. ✓ Pivots: 4 and $3 - 2 \cdot 2/4 = 2$. ✓ Yes, positive definite. Cholesky: $L = [[2, 0], [1, \sqrt{2}]]$.
</details>

<details><summary><b>2. At a point where a loss has zero gradient, the Hessian's eigenvalues are 5 and −0.1. Is it a minimum?</b></summary>

No. One eigenvalue is negative, so the Hessian is indefinite: this is a **saddle point**. Moving a little along the eigenvector of −0.1 lowers the loss. Most points where deep learning gets stuck are saddles like this.
</details>

<details><summary><b>3. Why does ridge regression give a unique solution even when the columns of X are dependent?</b></summary>

$X^TX$ is positive semidefinite; its eigenvalues are $\ge 0$, and some are 0 when there is dependence. The eigenvalues of $X^TX + \lambda I$ are $\lambda_i + \lambda$, all positive when $\lambda > 0$. The matrix is positive definite, it has an inverse, and the solution is unique.
</details>

## Why this topic?

The determinant boils a square matrix down to a single number, and that number says a lot: by how much the matrix scales areas and volumes, whether it flips space over, and above all **whether it can be undone**. If the determinant is zero, the matrix has squashed a dimension out of existence, and that information never comes back.

In ML you mostly meet the determinant indirectly: in the formula of the multivariate normal distribution, in how a probability density changes under a change of variables (the Jacobian), and in models' likelihood calculations.

## The area and volume factor

Draw the two columns of a 2×2 matrix as two arrows. The area of the parallelogram they form is the determinant:

$$\det \begin{bmatrix} a & b \\ c & d \end{bmatrix} = ad - bc$$

- $a, b, c, d$: the numbers of the matrix; the first arrow (column) is $(a, c)$, the second $(b, d)$.
- $ad - bc$: the area of the parallelogram the two arrows span; a negative value means the matrix flips the shape.

In a 3×3 matrix the three columns form a parallelepiped (a slanted box); the determinant is its volume. In higher dimensions it is the same idea: "by how much has the volume of the unit cube been multiplied?"

<!-- sim:det2 -->

> **In real life:** When you pinch-zoom a map 3× on your phone, every direction stretches 3×; the matrix is $\begin{bmatrix} 3 & 0 \\ 0 & 3 \end{bmatrix}$ with determinant 9. The area a neighbourhood covers on the screen grows 9 times. Stretching a photo 2× horizontally (determinant 2) doubles areas; mirroring it (determinant −1) leaves the area alone but swaps left and right.

## The sign: orientation

If the determinant is negative, the transformation **flips space over**: an anticlockwise ordering becomes clockwise, a left hand becomes a right hand. The absolute value is still the area factor.

## Rules of the determinant

A few rules that let you draw conclusions without calculating:

| Rule | Meaning |
|---|---|
| $\det(I) = 1$ | A transformation that does nothing leaves areas alone |
| Swapping two rows (or columns) flips the sign | The ordering is reversed |
| Multiplying a row by $k$ multiplies the determinant by $k$ | Stretching one direction $k$ times scales area $k$ times |
| Adding a multiple of one row to another leaves the determinant unchanged | A shear preserves area. That is why Gaussian elimination does not spoil the determinant |
| $\det(AB) = \det(A)\det(B)$ | The area factors of two successive transformations multiply |
| $\det(A^{-1}) = 1 / \det(A)$ | Undoing shrinks back what was enlarged |
| $\det(A^T) = \det(A)$ | Rows and columns have an equal say |
| For a triangular matrix, determinant = product of the diagonal | Easy to read off after elimination |
| $\det(A) = \lambda_1 \lambda_2 \cdots \lambda_n$ | The product of the eigenvalues |

Computers do not compute a big matrix's determinant by cofactor expansion but with LU decomposition: reduce to triangular form by elimination, multiply the diagonal, and fix the sign according to the number of row swaps. Cofactor expansion takes $n!$ operations; for a 20×20 matrix that is 2.4 quintillion operations.

## Determinant = 0: a loss with no way back

If the determinant is zero, the columns are linearly dependent, the matrix is singular, there is no inverse, and $Ax = b$ has either no solution or infinitely many. All the "bad news" from the previous two topics is collected in a single number.

**Example:** $A = \begin{bmatrix} 2 & 4 \\ 1 & 2 \end{bmatrix}$, $\det A = 2 \cdot 2 - 4 \cdot 1 = 0$. The second column is exactly twice the first; the plane gets squashed onto a line.

<!-- fig:shoelace -->

> **In real life:** In land registries the area of a plot is computed from its corner coordinates with exactly this formula: a small 2×2 determinant for each pair of neighbouring corners, half the sum of them all. In computer graphics the sign of a determinant decides whether a triangle faces the screen or faces away (back-face culling): that is how games avoid drawing faces you cannot see.

## Where is the determinant in ML?

- **Multivariate normal distribution:** the density formula contains $|\Sigma|^{-1/2}$. $\det \Sigma$ is the "volume" of the data cloud; when variables are strongly correlated the cloud becomes thin and the determinant shrinks.
- **Change of variables (the Jacobian determinant):** when you transform a random variable, its density is corrected by how much the transformation stretches areas. **Normalizing flow** models compute this correction at every layer.
- **Log-likelihood in Gaussian processes and Bayesian models:** the $\log \det$ term penalises model complexity.

## Problems: how to spot them, how to fix them

**Using the determinant as an "is it nearly singular?" test.**

- *The problem:* the determinant is very sensitive to scale. Multiply the 100×100 identity matrix by 0.1 and the determinant becomes $10^{-100}$, yet the matrix is flawless. Conversely, a matrix with a big determinant can be badly conditioned.
- *How do I spot it?* When a matrix's determinant comes out tiny or huge, do not jump to conclusions.
- *How do I fix it?* For "how close to singular?", look at the **condition number** (`np.linalg.cond`) or the smallest singular value; for rank, `matrix_rank`.

**Overflow / underflow with big matrices.**

- *How do I spot it?* `np.linalg.det` returns `inf` or `0.0`.
- *How do I fix it?* Use `np.linalg.slogdet`: it returns the sign and the logarithm of the determinant separately. Likelihood calculations need the log-determinant anyway.

## Python

```python
import numpy as np

A = np.array([[3., 1], [1, 2]])
np.linalg.det(A)                    # 5.0: areas grow 5 times

S = np.array([[2., 4], [1, 2]])
np.linalg.det(S)                    # 0.0: singular

# The rules
B = np.array([[0., -1], [1, 0]])    # 90° rotation, det = 1
np.isclose(np.linalg.det(A @ B), np.linalg.det(A) * np.linalg.det(B))   # True
np.prod(np.linalg.eigvals(A))       # 5.0: product of the eigenvalues

# The determinant depends on scale: it is NOT a singularity test
I = np.eye(100) * 0.1
np.linalg.det(I), np.linalg.cond(I) # 1e-100 but cond = 1 (flawless)

# Log-determinant for big matrices
sign, logdet = np.linalg.slogdet(np.eye(500) * 3)
sign, logdet                        # 1.0, 500*log(3) ≈ 549.3

# Area of a plot (shoelace)
P = np.array([[1, 1], [8, .5], [9, 6], [4, 8], [.5, 5]])
0.5 * abs(sum(np.linalg.det(np.array([P[i], P[(i+1) % len(P)]])) for i in range(len(P))))
```

## Common mistakes

- **Seeing the determinant as a memorised formula.** Its meaning is "area/volume factor"; most of the rules follow directly from that.
- **Thinking a small determinant means nearly singular.** It depends on scale. Use the condition number.
- **Looking for the determinant of a non-square matrix.** The determinant is only defined for square matrices. For a rectangular matrix the questions are the rank and the singular values.
- **Using `det` on big matrices.** It overflows. Use `slogdet`.

## Test yourself

<details><summary><b>1. If det(A) = 3 and det(B) = −2, what are det(AB), det(A⁻¹) and det(2A) (A is 2×2)?</b></summary>

$\det(AB) = 3 \cdot (-2) = -6$. $\det(A^{-1}) = 1/3$. $\det(2A) = 2^2 \cdot 3 = 12$: each row is multiplied by 2, and there are two rows.
</details>

<details><summary><b>2. Use a determinant to find the area of the triangle with corners (0, 0), (4, 0) and (0, 3).</b></summary>

Area = ½ |det [[4, 0], [0, 3]]| = ½ · 12 = 6.
</details>

<details><summary><b>3. A matrix has eigenvalues 2, 0.5 and 0. What is its determinant, and does it have an inverse?</b></summary>

Determinant = 2 · 0.5 · 0 = 0. No inverse: one direction is squashed completely.
</details>

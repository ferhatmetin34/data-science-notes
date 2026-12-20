## Why this topic?

The problem "find these unknowns from those knowns" is everywhere: finding prices from receipts, working out a mixing ratio, the currents in a circuit, the coefficients of a regression. All of them are a **system of linear equations**, written in matrix language in a single line:

$$A x = b$$

$A$ holds the known coefficients, $b$ the known results, and $x$ the unknowns we want. This topic answers three questions: Is there a solution? How many? How does a computer find it?

## Two pictures: rows and columns

A simple system:

$$\begin{aligned} x + 2y &= 3 \\ x + y &= 2 \end{aligned} \qquad \Longleftrightarrow \qquad \begin{bmatrix} 1 & 2 \\ 1 & 1 \end{bmatrix} \begin{bmatrix} x \\ y \end{bmatrix} = \begin{bmatrix} 3 \\ 2 \end{bmatrix}$$

- **Row picture:** each equation is a line in the plane. The solution is where the two lines cross: $(1, 1)$.
- **Column picture:** read the same system as "a mix of columns": $x \cdot [1, 1] + y \cdot [2, 1] = [3, 2]$. In what amounts do I mix them to reach the target?

The row picture is easier to see, the column picture easier to understand. Much of linear algebra grows out of the column picture: "is $b$ somewhere the columns of $A$ can reach?"

<!-- sim:linsys -->

> **In real life:** A coffee shop wants to blend two beans costing 400 TL and 700 TL per kilo into 10 kg of a blend costing 520 TL per kilo. Two unknowns (kilos of each bean), two equations: $x + y = 10$ and $400x + 700y = 5200$. Solution: 6 kg of the cheap bean, 4 kg of the expensive one. This is the column picture: mixing the two beans' "[weight, cost]" vectors in the right proportions to reach the target vector.

## Three possibilities

A linear system can have only three outcomes:

| Case | Row picture | Column picture | Matrix |
|---|---|---|---|
| **One solution** | The lines cross at a single point | The columns reach anywhere in the plane | $\det A \neq 0$, full rank |
| **No solution** | The lines are parallel | The target is outside what the columns can reach | $\det A = 0$, the equations contradict |
| **Infinitely many** | The lines coincide | The target is reachable in many ways | $\det A = 0$, one equation is redundant |

There is no such thing as "two or five solutions": if there are two different solutions, every point on the line between them is a solution too.

## Gaussian elimination: subtracting equations from each other

The systematic version of the school method "subtract one equation from another and eliminate an unknown" is **Gaussian elimination**. Computers still solve big systems essentially this way:

1. Pick the **pivot** in the first column (the number on the diagonal).
2. Zero out that column in the rows below by subtracting a suitable multiple of the pivot row.
3. Move to the next column. In the end the matrix is **upper triangular** (row echelon form).
4. **Back substitution:** the last row has a single unknown; solve it and plug it back in going upwards.

<!-- fig:elim -->

If a pivot is zero, rows are swapped (**pivoting**). If every candidate pivot is zero, that column is not independent: the matrix is **singular**.

## LU decomposition: recording the elimination

Write the multipliers of the subtractions you made during elimination into a lower triangular matrix ($L$) and the upper triangular matrix you arrived at into $U$:

$$A = L U$$

Why is that useful? When $A$ stays the same and $b$ changes (the same factory, a different order every day), you do the expensive elimination once; then for each new $b$ you only solve two easy triangular systems. For an $n \times n$ matrix, elimination costs about $n^3/3$ operations and each new $b$ only $n^2$. For $n = 1{,}000$ that is 333 million versus 1 million operations.

> **In real life:** In an engineering model of a bridge, $A$ is the structure itself (beams, joints) and $b$ is the load on it. The engineer tests the same bridge under hundreds of load scenarios (a convoy of lorries, wind, snow). Splitting $A$ into LU once makes each scenario almost free.

## The inverse: it exists, but you rarely compute it

On paper the solution of $A x = b$ is $x = A^{-1} b$. In practice, computing $A^{-1}$ and multiplying by $b$ is both **slower** and **less accurate**. The rule: to solve a system, use `solve`, not `inv`. The inverse's real value is theoretical: it answers "can this transformation be undone?"

## Problems: how to spot them, how to fix them

**1. A singular matrix (no solution or infinitely many).**

- *How do I spot it?* NumPy raises `LinAlgError: Singular matrix`; `np.linalg.matrix_rank(A)` is smaller than the number of columns; the determinant is 0.
- *How do I fix it?* The cause is usually a redundant variable (two columns carrying the same information, e.g. price in both TL and USD). Drop that column. If there are more equations than unknowns and they contradict each other (always the case with real, noisy data), find the "closest" solution with **least squares** (`np.linalg.lstsq`). If there are infinitely many solutions, **regularization** (ridge) or the pseudo-inverse picks the smallest one.

**2. An ill-conditioned matrix (almost singular).**

- *How do I spot it?* A solution exists, but a tiny change in $b$ changes $x$ wildly. `np.linalg.cond(A)` is very large (above $10^{10}$, say).
- *How do I fix it?* Scale the features, merge or drop columns that are very similar, add ridge regularization. We will look at this in detail in the condition number topic.

> **In real life:** Your GPS receiver finds its position from its distances to satellites by solving a system of equations. If the satellites sit very close together in the sky, the equations carry almost the same information, the system becomes ill-conditioned and the position error grows. The "DOP" value GPS devices show is exactly a measure of this poor conditioning; it is small when the satellites are well spread across the sky.

## Python

```python
import numpy as np
from scipy.linalg import lu, lu_factor, lu_solve

A = np.array([[2., 1, 1],
              [1, 2, 1],
              [1, 1, 2]])
b = np.array([230., 215, 195])          # three receipts

x = np.linalg.solve(A, b)               # [70, 55, 35]: latte, cookie, water
np.allclose(A @ x, b)                   # check: True

# LU: factor once, solve for many b
P, L, U = lu(A)                         # A = P @ L @ U (P: row swaps)
fac = lu_factor(A)
for b_day in ([230, 215, 195], [300, 250, 260]):
    print(lu_solve(fac, b_day))

# Diagnose problems
np.linalg.matrix_rank(A)                # 3: full rank
np.linalg.cond(A)                       # small: well conditioned

S = np.array([[1., 2], [2, 4]])         # row 2 = 2 × row 1
np.linalg.matrix_rank(S)                # 1: singular
# np.linalg.solve(S, [3, 6])            # LinAlgError
np.linalg.lstsq(S, [3, 6], rcond=None)[0]   # the minimum-norm solution
```

## Common mistakes

- **Writing `np.linalg.inv(A) @ b`.** Slower and numerically worse. Use `np.linalg.solve(A, b)`.
- **Silencing the singular error with `try/except`.** The error is telling you something: there is redundant or contradictory information. Check the rank and find the cause.
- **Forgetting the difference between "a solution exists" and "the solution is reliable".** On an ill-conditioned system `solve` returns an answer, but that answer is extremely sensitive to noise. Check `cond`.
- **Expecting an exact solution of $A x = b$ with real data.** With 1,000 observations and 5 parameters there is almost never an exact solution; the right question is "what is the best approximation?", and the answer is least squares.

## Test yourself

<details><summary><b>1. How many solutions does the system x + y = 4 and 2x + 2y = 9 have?</b></summary>

None. The second equation says $x + y = 4.5$, contradicting the first. The lines are parallel.
</details>

<details><summary><b>2. You will solve a system with a 500 × 500 matrix A for 200 different b. Why does LU help?</b></summary>

The elimination ($\approx n^3/3 \approx 42$ million operations) happens once; each b then needs only two triangular solves ($\approx n^2 = 250$ thousand operations). Solving from scratch each time would cost 200 × 42 million operations.
</details>

<details><summary><b>3. A regression throws `LinAlgError: Singular matrix`. What do you check first?</b></summary>

Columns that are exact multiples or sums of each other (e.g. keeping every category in a one-hot encoding while also adding an intercept, or the same measurement in two units). Compare the rank with the number of columns, then drop the redundant column or use ridge.
</details>

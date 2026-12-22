## Why this topic?

A dataset with 50 columns does not hold 50 different pieces of information. Some columns may be copies or mixes of others. "How many dimensions does this data really have?", "which columns are redundant?", "what can a model learn from these features, and what can it never learn?" are questions in the language of **vector spaces**. Span, basis, dimension and rank are the words of this language; PCA, multicollinearity and recommender systems are explained with them.

## Span: where can I get by mixing?

Multiplying your vectors by numbers and adding them up is a **linear combination**: $\alpha u + \beta v$. The set of all points you can reach with every value of $\alpha, \beta$ is the **span** of those vectors.

- The span of a single vector is a **line**.
- The span of two vectors pointing different ways is a **plane**.
- The span of two vectors along the same line is still a **line**: the second one adds no new direction.

<!-- sim:span -->

## Linear independence, basis and dimension

If none of a group of vectors can be written as a mix of the others, the vectors are **linearly independent**. If one can, it is redundant; throwing it away does not change the span.

A group of vectors that spans a space and contains nothing redundant is a **basis**. The number of vectors in a basis is the space's **dimension**. The plane has dimension 2: whichever basis you pick, you always need exactly 2 vectors.

<!-- fig:rgbspan -->

> **In real life:** If a recipe book has "banana milk" and "strawberry milk", then "banana-strawberry milk" is not a new ingredient but a mix of the two. The kitchen's real "basis" is milk, banana and strawberry. If a shop's sales table has "total revenue", "card revenue" and "cash revenue" columns, then since total = card + cash there are three columns but only two dimensions.

## Rank: the "real" size of a matrix

A matrix's **rank** is how many of its columns are independent. It is also the dimension of the span of its columns (the column space). A curious fact: the number of independent rows always equals the number of independent columns.

- The rank of an $m \times n$ matrix is at most $\min(m, n)$.
- If rank = number of columns, the matrix has **full column rank**: no information is lost.
- If the rank is smaller, some columns are redundant.

## The four fundamental subspaces

Every matrix $A$ brings four spaces with it, two on the input side and two on the output side. Two of them matter especially in ML:

- **Column space** $C(A)$: all values $Ax$ can take. In regression this means **all the predictions the model can produce**. If the true $y$ lies outside this space (it always does), the model cannot hit it exactly; it finds the closest point (least squares, in later topics).
- **Null space** $N(A)$: all $x$ with $Ax = 0$. In regression this means **coefficient changes that do not change the predictions at all**. If the null space is bigger than zero, the coefficients do not settle on single values.

The other two, the row space and the left null space, are their "transpose" counterparts. The sentence that ties them together is the **rank-nullity theorem**:

$$\text{rank}(A) + \dim N(A) = n \;(\text{number of columns})$$

- $\text{rank}(A)$: the number of columns of $A$ that really add a new direction (independent columns).
- $N(A)$: the null space, the set of all vectors $x$ with $Ax = 0$; $\dim N(A)$ is its dimension.
- $n$: the number of columns of $A$, i.e. the number of unknowns.

Each column either adds a new direction (counted in the rank) or is redundant (adds a dimension to the null space).

> **In real life:** If a house price model has both an "m²" column and an "ft²" column, raising the m² coefficient by 10.76 and lowering the ft² coefficient by 1 does **not change the predictions at all**. That change lives in the null space. The model could say "the effect of m² is 5,000 TL" or "−3,000 TL"; both give the same predictions. That is exactly how coefficients become meaningless (multicollinearity).

## Change of basis: describing the same thing in other coordinates

The same point is described by different numbers in different bases. In Istanbul you can give an address as latitude-longitude, or as "300 m north and 200 m east of this avenue". Same point, different coordinates.

Many ML methods are really a cleverly chosen **change of basis**:

- **PCA:** moves the data into a basis made of the directions with the most variance. The first few coordinates carry most of the information.
- **The Fourier transform:** moves a signal from the "time" basis to the "frequency" basis. Removing noise from audio is much easier in frequency coordinates.
- **Embeddings:** represent words in a basis that captures meaning.

Mathematically a change of basis is a matrix multiplication: with the new basis vectors as the columns of $B$, $x_{\text{new}} = B^{-1} x$.

## Problems: how to spot them, how to fix them

**Redundant (linearly dependent) features.**

- *How do I spot it?* `np.linalg.matrix_rank(X)` is smaller than the number of columns; regression coefficients are absurdly large with opposite signs; their standard errors are huge. If the dependence is not exact but close, the smallest singular values from SVD are very close to zero, and the VIF (variance inflation factor) is high.
- *How do I fix it?* Clean up known relationships (if total = sum of parts, drop the total; in one-hot encoding drop one category: `drop='first'`). Ridge regularization resolves the ambiguity in the null space in favour of the "smallest coefficients". Or move to independent components with PCA.

**Missing information (a narrow column space).**

- *How do I spot it?* The model is poor even on the training data (underfitting); a clear pattern remains in the residuals.
- *How do I fix it?* Add a feature that carries new information (a new direction). Mixes of existing features do not widen the span; but nonlinear transformations (squares, interaction terms) open new directions.

## Python

```python
import numpy as np
from scipy.linalg import null_space

# Sales table: total = card + cash
X = np.array([[100, 60, 40],
              [250, 200, 50],
              [180, 80, 100],
              [90, 30, 60]], dtype=float)
np.linalg.matrix_rank(X)        # 2: three columns, two dimensions
null_space(X)                    # ~[0.58, -0.58, -0.58]: total - card - cash = 0

# Seeing the redundant direction with SVD
U, s, Vt = np.linalg.svd(X)
s                                # the last singular value is ~0 -> one redundant direction

# The "dummy variable trap" in one-hot encoding
import pandas as pd
df = pd.DataFrame({'city': ['Ist', 'Ank', 'Izm', 'Ist']})
pd.get_dummies(df, drop_first=True)     # keeps full rank alongside an intercept

# Change of basis: new basis vectors in the columns
B = np.array([[1., 1], [1, -1]])
x = np.array([3., 1])
np.linalg.solve(B, x)            # new coordinates: [2, 1] -> 2*b1 + 1*b2 = x
```

## Common mistakes

- **Taking the number of columns as the amount of information.** A 200-column table can have rank 40. Look at the SVD or at PCA's explained variance plot.
- **Keeping every category in a one-hot encoding and adding an intercept as well.** The category columns sum to 1 in every row, which equals the intercept column: exact dependence. Use `drop_first=True` or regularization.
- **Interpreting coefficients one by one under multicollinearity.** If the null space is not zero, the coefficients mean nothing individually, even though the predictions may still be fine.
- **Thinking mixed features bring new information.** Adding an "a + b" column does not raise the rank. For a linear model, new information means a new direction.

## Test yourself

<details><summary><b>1. What is the span of [1, 2], [2, 4] and [3, 6]? What is the rank?</b></summary>

All three are multiples of [1, 2]. The span is the line along [1, 2]; the rank is 1.
</details>

<details><summary><b>2. A matrix X with 6 columns has rank 4. What is the dimension of its null space, and what does that mean for a regression?</b></summary>

Rank-nullity: 6 − 4 = 2. There are two independent directions of coefficient change that leave the predictions untouched, so the coefficients do not settle on single values. Find the two redundant columns or use regularization.
</details>

<details><summary><b>3. A product table has "price", "VAT" (20% of the price) and "price incl. VAT" columns. How many dimensions are there?</b></summary>

One. VAT = 0.2 × price and price incl. VAT = 1.2 × price. All three columns lie along the same line; rank 1.
</details>

## Why linear algebra?

Remember the customer table from the previous part. A computer sees that table as a block of numbers in rows and columns. Linear algebra is the language for working with such blocks. Recommendation systems, PCA, linear regression, neural networks: the same handful of operations runs inside all of them.

This topic builds two ideas: a **vector** is a list of numbers that describes something, and a **matrix** is a machine that transforms vectors.

## A vector: a row, a point, an arrow

Describe each customer with two numbers: age and monthly spend. Ayşe = [34, 820]. This two-number list is a **vector**. You can picture the same vector as a point on a chart, or as an arrow from the origin to that point:

<!-- fig:rowvec -->

A real customer has 200 features, not 2. We cannot picture 200-dimensional space, but the math is exactly the same as in 2D. So we build intuition in 2D and then generalise.

## Three basic operations on vectors

**Addition:** place them tip to tail. $[3, 1] + [1, 2] = [4, 3]$. Geometrically, the diagonal of a parallelogram.

**Scalar multiplication:** stretch or shrink. $2 \cdot [3, 1] = [6, 2]$. Same direction, twice the length. Multiply by a negative number and the direction flips.

**Dot product:** turns two vectors into a single number:

$$a \cdot b = a_1 b_1 + a_2 b_2 = \lVert a \rVert\, \lVert b \rVert \cos\theta$$

This number says **how much the two vectors point the same way**. Large and positive if they point the same way, zero if perpendicular, negative if opposite.

**Norm (length):** $\lVert a \rVert = \sqrt{a_1^2 + a_2^2}$, Pythagoras. The **Euclidean distance** between two points is the length of their difference: $\lVert a - b \rVert$.

Now try it. Drag the arrow tips:

<!-- sim:vectors -->

### Cosine similarity: the heart of a recommendation system

Divide the dot product by the lengths and only the angle remains:

$$\text{cosine similarity}(a, b) = \frac{a \cdot b}{\lVert a \rVert\, \lVert b \rVert} \in [-1, 1]$$

Think of two users' movie ratings as vectors. One rates everything generously (a long vector), the other is stingy (a short vector), but both love the same films. Different lengths, same direction: cosine similarity ≈ 1. Netflix's or Spotify's "people who liked this also liked..." rests on this simple calculation. Similarity between texts (**embeddings**) is measured the same way.

## A matrix: a machine that transforms vectors

A **matrix** is a rule that takes a vector and returns another vector:

$$\begin{bmatrix} a & b \\ c & d \end{bmatrix} \begin{bmatrix} x \\ y \end{bmatrix} = \begin{bmatrix} ax + by \\ cx + dy \end{bmatrix}$$

Here is the secret: to understand what a matrix does, you only need to watch two points. $i = [1, 0]$ goes to the first column $[a, c]$ and $j = [0, 1]$ goes to the second column $[b, d]$. Every other point is a combination of these two, so it moves the same way. **The columns of a matrix are the new positions of the axes.**

<!-- sim:matrix -->

Lessons from the simulation:

- **Scale** stretches the axes, **rotate** turns them, **shear** slants them, **reflect** mirrors them.
- The **determinant** is how much areas get scaled. If it is negative, space has been flipped.
- If the **determinant = 0**, the plane is squashed onto a line. Two different points land on the same spot, so you cannot tell where they came from: the matrix has **no inverse**.

## Rank, linear independence and the inverse

These three ideas are different faces of one question: *does the matrix lose information?*

- **Linear independence:** the columns are independent if none can be written as a combination of the others. In the "singular" example the second column $[2, 1]$ is exactly twice the first $[1, 0.5]$: not independent.
- **Rank:** the number of independent columns, i.e. how many dimensions survive the transformation. If the plane is squashed onto a line, the rank is 1.
- **Inverse ($A^{-1}$):** the matrix that undoes the transformation, $A^{-1}A = I$. Only square, **full rank** matrices have an inverse.

The ML consequence is concrete: if a table has both `price_TL` and `price_USD`, one is a fixed multiple of the other. The columns are linearly dependent, the matrix that linear regression must invert becomes singular and the coefficients become meaningless. This is **multicollinearity**, and we will meet it again in the regression part.

## Matrix multiplication: applying transformations one after another

$AB$ means "apply $B$ first, then $A$". That is why usually $AB \neq BA$: rotating then shearing is not the same as shearing then rotating. The layers of a neural network are exactly matrix multiplications applied one after another (with a nonlinearity in between, which we will see in deep learning).

```python
import numpy as np

a = np.array([3, 1]); b = np.array([1, 2.5])
a @ b                                   # dot product: 5.5
np.linalg.norm(a - b)                   # Euclidean distance
a @ b / (np.linalg.norm(a) * np.linalg.norm(b))   # cosine similarity

A = np.array([[1, 1],
              [0, 1]])                  # shear
A @ np.array([2, 1])                    # [3, 1]
np.linalg.det(A)                        # 1.0: area is preserved
np.linalg.inv(A)                        # the matrix that undoes it

S = np.array([[1, 2], [0.5, 1]])
np.linalg.matrix_rank(S)                # 1: singular, no inverse
```

## Test yourself

<details><summary><b>1. What is the dot product of [2, 3] and [−3, 2], and what does it mean?</b></summary>

$2 \cdot (-3) + 3 \cdot 2 = 0$. The vectors are perpendicular.
</details>

<details><summary><b>2. A matrix with determinant 3 transforms a shape of area 2 into what?</b></summary>

A shape of area 6. The determinant is the factor that multiplies areas.
</details>

<details><summary><b>3. A table has both `height_cm` and `height_m`. What is the problem in linear algebra terms?</b></summary>

The two columns are linearly dependent (one is 100 times the other). The matrix is not full rank, so wherever an inverse is needed the computation breaks or becomes unstable. Drop one of the columns.
</details>

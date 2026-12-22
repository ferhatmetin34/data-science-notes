## Why this topic?

You have a question that has no exact answer. You know the temperature and the number of ice creams sold on ten days; no straight line passes through every point. You still want the "best" line. Linear algebra answers this with one geometric idea: **the right angle**.

Three words in this topic belong together:

- **Orthogonality:** two vectors share no common direction at all.
- **Projection:** the shadow of one vector along another direction.
- **Least squares:** the closest answer to a system of equations that has no exact solution. This is the heart of linear regression.

## Inner product and orthogonality

The dot product (inner product) of two vectors measures how much they "point the same way":

$$a \cdot b = a_1 b_1 + a_2 b_2 + \dots + a_n b_n = \|a\| \, \|b\| \cos\theta$$

- $a_i, b_i$: the $i$-th components of the two vectors; $n$ is the number of components.
- $\|a\|$: the length of $a$; $\theta$: the angle between the two vectors.

- Pointing the same way: positive and large.
- Pointing in opposite directions: negative.
- **Exactly perpendicular: zero.** They are called **orthogonal**: $a \cdot b = 0$.

Orthogonality means "independent pieces of information". Walking 3 km north tells you nothing about how far east you went.

> **In real life:** Your phone's 4G/5G signal does not carry data on one frequency but on hundreds of sub-frequencies (subcarriers) at once. These subcarriers are chosen to be mathematically **orthogonal**: the dot product of one with another is zero. That is why the receiver can separate each one even though they overlap. The same idea keeps the left and right channels of a stereo apart.

> **In real life:** In a movie recommender, each user is a vector (their rating of each movie). The cosine of the angle between two users' vectors (**cosine similarity**) says how similar their tastes are. Close to zero (nearly orthogonal) means their tastes are unrelated.

**Orthogonal subspaces:** Two subspaces are orthogonal if every vector in one is perpendicular to every vector in the other. The key example: a matrix's **row space** and its **null space** are always orthogonal. $Ax = 0$ says exactly that $x$ has zero dot product with every row.

## Projection onto a line

At noon, when the sun is straight overhead, the shadow of a pole on the ground is the pole's **projection** onto the ground. Because the light hits the ground at a right angle, the shadow gives the points on the ground closest to the pole.

To project $b$ onto the line through $a$, ask: which multiple of $a$ is closest to $b$? If the answer is $\hat{x}\, a$, the error is $e = b - \hat{x}a$, and the closest point is where **the error is perpendicular to the line**:

$$a \cdot (b - \hat{x} a) = 0 \quad\Rightarrow\quad \hat{x} = \frac{a \cdot b}{a \cdot a}, \qquad p = \frac{a \cdot b}{a \cdot a}\, a$$

**By hand:** $a = (2, 1)$, $b = (1, 3)$.

- $a \cdot b = 2 + 3 = 5$, $a \cdot a = 4 + 1 = 5$, so $\hat{x} = 1$.
- Projection $p = (2, 1)$, error $e = b - p = (-1, 2)$.
- Check: $e \cdot a = -2 + 2 = 0$. The error really is perpendicular.

Drag the pink $b$ below. The yellow shadow $p$ and the grey dashed error $e$ always meet at a right angle.

<!-- sim:proj -->

> **In real life:** You are cycling on a windy day. The wind is one vector, your direction of travel is another. The part of the wind that pushes you forward or holds you back is its projection onto your direction. The sideways part (the error vector) neither speeds you up nor slows you down; it only pushes you sideways.

**Projection matrix:** The same operation as a matrix is $P = \dfrac{a a^T}{a^T a}$. Projecting twice is the same as projecting once ($P^2 = P$): the shadow of a shadow is itself.

## Projection onto a subspace

Often we project not onto a line but onto a plane or subspace spanned by several vectors. Put those vectors in the columns of a matrix $A$. Let $A\hat{x}$ be the closest point in $A$'s column space. Same rule again: the error must be perpendicular to **every column**.

$$A^T (b - A\hat{x}) = 0 \quad\Rightarrow\quad \boxed{A^T A\, \hat{x} = A^T b}$$

- $A$: the matrix whose columns span the subspace; $A^T$ is its transpose (rows and columns swapped).
- $b$: the vector we want to project; $\hat{x}$: the coefficients that give the closest point; $b - A\hat{x}$: the error (residual) vector.
- $A^T(b - A\hat{x}) = 0$: the error is perpendicular to every column of $A$.

These are the **normal equations**. "Normal" here means "perpendicular".

## Least squares: the closest solution when there is no exact one

When $Ax = b$ has more equations than unknowns (10 days, 2 parameters) there is usually no exact solution: $b$ lies outside $A$'s column space. Least squares projects $b$ onto the column space and solves that projection exactly.

This is the same as minimizing the sum of squared errors (**SSE**):

$$\min_x \|Ax - b\|^2$$

- $\|Ax - b\|^2$: the sum of squared differences between the prediction $Ax$ and the true $b$.
- $\min_x$: look for the $x$ that makes this sum as small as possible.

Why squares? Because squared length comes from Pythagoras, and the shortest distance is always the perpendicular one. Geometry (right angle) and calculus (set the derivative to zero) give the same answer.

**By hand:** Three points: (1, 1), (2, 2), (3, 2). We want a line $y = b_0 + b_1 x$.

$$A = \begin{bmatrix} 1 & 1 \\ 1 & 2 \\ 1 & 3 \end{bmatrix}, \quad b = \begin{bmatrix} 1 \\ 2 \\ 2 \end{bmatrix}, \quad A^T A = \begin{bmatrix} 3 & 6 \\ 6 & 14 \end{bmatrix}, \quad A^T b = \begin{bmatrix} 5 \\ 11 \end{bmatrix}$$

The determinant of $A^TA$ is $42 - 36 = 6$, and the solution is

$$\hat{x} = \frac{1}{6}\begin{bmatrix} 14 & -6 \\ -6 & 3 \end{bmatrix}\begin{bmatrix} 5 \\ 11 \end{bmatrix} = \begin{bmatrix} 0.667 \\ 0.5 \end{bmatrix}$$

The best line is $y = 0.667 + 0.5x$. Predictions 1.167, 1.667, 2.167; residuals −0.167, +0.333, −0.167. Checks:

- The residuals sum to 0 (perpendicular to the first column, the "all ones" column).
- Their dot product with $x$: $-0.167 + 0.667 - 0.5 = 0$ (perpendicular to the second column).
- SSE = 0.0278 + 0.111 + 0.0278 = 0.167. No line can do better.

Now try it yourself. Ice cream sales rise with temperature. Move the sliders for the intercept and slope and make the red squares (each point's squared error) as small as you can. Then press **Least squares**. You can drag the points too.

<!-- sim:lsq -->

For this data the best line is about $\text{ice creams} = -64.6 + 13.6 \times \text{temperature}$: each extra degree means about 14 more ice creams.

> **In real life:** When you add a "trendline" to a chart in Excel, when your phone's step counter is calibrated, or when your GPS receiver combines distances from several satellites, each a little off, to find your position, least squares is running underneath. In GPS there are 4 unknowns (x, y, z and the clock error) and usually more than 4 measurements; there is no exact solution, only a closest one.

## Orthonormal basis: axes that make life easy

Axes that are mutually perpendicular and each of length 1 are **orthonormal**. Put them in the columns of a matrix $Q$:

$$Q^T Q = I$$

- $Q$: a matrix whose columns are perpendicular to each other and of length 1; $Q^T$ is its transpose.
- $I$: the identity matrix (1 on the diagonal, 0 elsewhere). $Q^TQ = I$ says "each column has dot product 1 with itself and 0 with the others".

In practice: to find a vector's coordinates in an orthonormal basis you solve nothing, you just take dot products: $c_i = q_i \cdot b$. The normal equations become $\hat{x} = Q^T b$, no inverse needed.

> **In real life:** If a city's streets form a right-angled grid (orthogonal), "3 blocks east, 2 blocks north" is enough; each direction is independent of the other. If the streets are slanted and meet at odd angles, describing the same place means solving an equation.

## Gram-Schmidt: straightening slanted axes

Given vectors that are not perpendicular, you can turn them into orthonormal vectors spanning the same subspace. The idea: from each new vector, subtract its parts along the earlier ones (its projections), then scale what is left to length 1.

**By hand:** $v_1 = (1, 1, 0)$, $v_2 = (1, 0, 1)$.

1. $q_1 = v_1 / \|v_1\| = (1, 1, 0)/\sqrt{2} = (0.707, 0.707, 0)$.
2. The part of $v_2$ along $q_1$: $(v_2 \cdot q_1)\, q_1 = 0.707 \cdot q_1 = (0.5, 0.5, 0)$.
3. What is left: $v_2 - (0.5, 0.5, 0) = (0.5, -0.5, 1)$. Check: dot product with $q_1$ is 0.
4. Its length is $\sqrt{1.5} = 1.225$, so $q_2 = (0.408, -0.408, 0.816)$.

Written as matrices this is the **QR decomposition**: $A = QR$, with orthonormal columns in $Q$ and an upper triangular $R$. Least squares becomes $R\hat{x} = Q^T b$, solved by back substitution. Numerical libraries solve least squares with QR (or SVD), not with the normal equations.

> **In real life:** A survey asks about "income" and "spending". The two are strongly related; they point almost the same way. Gram-Schmidt asks: what part of spending is **not** explained by income? What is left ("spends more than their income suggests") is a new variable perpendicular to income. This is the geometric meaning of measuring an effect "controlling for the other variables" in regression.

## Orthogonal matrices: transformations that keep shapes

A square matrix $Q$ with orthonormal columns is an **orthogonal matrix**. Its properties:

- $Q^{-1} = Q^T$: the inverse is free.
- It preserves lengths and angles: $\|Qx\| = \|x\|$. It only rotates or reflects.
- Its determinant is +1 (rotation) or −1 (reflection).
- Its condition number is 1: numerically the safest matrix there is.

> **In real life:** When you turn your phone sideways the photo on screen rotates, but nobody's face gets stretched. That transformation is a rotation matrix, so it is orthogonal. PCA also rotates data onto new orthogonal axes; distances between points stay the same, only the point of view changes.

## Where does it show up in ML?

| Where | The role of orthogonality |
|---|---|
| Linear regression | The coefficients solve the normal equations; residuals are perpendicular to every feature |
| PCA | Principal components are orthogonal; none repeats another |
| SVD | $A = U\Sigma V^T$ with orthogonal $U$ and $V$ |
| Recommendation, NLP | Similarity via cosine similarity |
| Deep learning | Orthogonal weight initialization reduces exploding or vanishing gradients |
| Double ML (causal) | First "remove" the effect of the features (residualize), then measure the effect with the perpendicular leftovers |
| Signal processing | The Fourier basis is orthogonal, so a sound splits into frequencies |

## Problems: how to detect them, how to fix them

**1. The normal equations are numerically fragile.**
Forming $A^TA$ squares the condition number. If $A$'s condition number is $10^6$, $A^TA$'s is $10^{12}$, and in 16-digit arithmetic half the digits are lost.
- *Detect:* `np.linalg.cond(A)` is large (say above $10^6$); coefficients jump around with tiny data changes. Common with high-degree polynomial fits.
- *Fix:* use `np.linalg.lstsq` (SVD) or QR; scale (standardize) features; for polynomials, center $x$ or use orthogonal polynomials.

**2. Outliers pull the line towards themselves.**
Because errors are squared, an error of 10 costs 100; one bad measurement can tilt the whole line.
- *Detect:* isolated far-away points in the residual plot; the slope changes a lot when that point is removed (Cook's distance).
- *Fix:* correct it if it is a data error; otherwise use robust methods such as Huber loss, RANSAC or quantile regression.

**3. Columns point almost the same way (multicollinearity).**
If two features are nearly parallel, $A^TA$ is nearly singular; coefficients come out huge and with odd signs.
- *Detect:* high condition number, VIF > 10, very large standard errors on coefficients.
- *Fix:* drop or combine one of them, move to orthogonal components with PCA, or use ridge regression ($A^TA + \lambda I$ is always invertible).

**4. Classical Gram-Schmidt drifts away from orthogonality.**
Rounding errors pile up; for large matrices the columns of $Q$ are no longer exactly perpendicular.
- *Detect:* `np.abs(Q.T @ Q - np.eye(k)).max()` is clearly above zero.
- *Fix:* modified Gram-Schmidt, or `np.linalg.qr`, which uses Householder reflections.

**5. Extrapolating outside the data range.**
The line was learned between 14 and 35 °C. At 45 °C the model's "about 546 ice creams" is not reliable: there is no data there, and in that heat people may stop going out.
- *Detect:* the new point's feature values lie outside the training range; high leverage.
- *Fix:* warn when predicting there, show a prediction interval, collect data from that region if you can.

## Python

```python
import numpy as np

# Projection onto a line
a = np.array([2., 1.]); b = np.array([1., 3.])
p = (a @ b) / (a @ a) * a          # [2, 1]
e = b - p                          # [-1, 2]
print(e @ a)                       # 0.0, perpendicular

# Least squares: the ice cream example
D = np.array([[14,120],[17,160],[20,210],[23,230],[26,300],
              [29,320],[32,390],[35,400],[22,260],[30,330]], float)
A = np.column_stack([np.ones(len(D)), D[:, 0]])
y = D[:, 1]

x_ne = np.linalg.solve(A.T @ A, A.T @ y)        # normal equations (for teaching)
x_ls, *_ = np.linalg.lstsq(A, y, rcond=None)    # the recommended way (SVD)
print(x_ls)                                      # [-64.6, 13.57]
r = y - A @ x_ls
print(A.T @ r)                                   # ~[0, 0]: residuals perpendicular to columns

# With QR
Q, R = np.linalg.qr(A)
x_qr = np.linalg.solve(R, Q.T @ y)

# The condition number gets squared
print(np.linalg.cond(A), np.linalg.cond(A.T @ A))

# Orthogonal matrix: a 30 degree rotation
t = np.pi / 6
Qr = np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]])
print(np.allclose(Qr.T @ Qr, np.eye(2)), np.linalg.det(Qr))   # True 1.0
```

scikit-learn's `LinearRegression` solves the same least squares problem underneath.

## Common mistakes

- **Confusing "orthogonal" with "independent".** Every set of orthogonal (nonzero) vectors is linearly independent, but not the other way round: (1, 0) and (1, 1) are independent but not perpendicular. In statistics too, "zero correlation" (centered vectors are perpendicular) does not always mean "statistically independent".
- **Using the normal equations directly in code.** `inv(A.T @ A) @ A.T @ y` is instructive but fragile. Use `lstsq`.
- **Forgetting the intercept column.** Without an "all ones" column in $A$, the line is forced through the origin and the residuals no longer sum to zero.
- **Thinking least squares finds "the true model".** It only finds the best within the model you chose (for example a straight line). If the real relation is curved, you will see a pattern in the residual plot.

## Test yourself

<details><summary><b>1. a = (1, 1) and b = (3, 1). What are the projection of b onto a and the error vector?</b></summary>

$a \cdot b = 4$, $a \cdot a = 2$, $\hat{x} = 2$. Projection $p = (2, 2)$, error $e = (1, -1)$. Check: $e \cdot a = 1 - 1 = 0$.
</details>

<details><summary><b>2. Why do the residuals of a linear regression with an intercept sum to exactly zero?</b></summary>

The normal equations require the residual to be perpendicular to every column of $A$. The intercept's column is the "all ones" vector. The dot product of a vector with "all ones" is the sum of its entries, so the sum is zero.
</details>

<details><summary><b>3. Q is an orthogonal 3×3 matrix. What is the fastest way to solve Qx = b, and how do ||Qx|| and ||x|| compare?</b></summary>

$x = Q^T b$: the transpose replaces the inverse, no system to solve. An orthogonal matrix preserves length: $\|Qx\| = \|x\|$.
</details>

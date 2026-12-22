## Why this topic?

**Dimensionality reduction** is the task of expressing data described by many features with fewer new features while keeping most of the information it contains. There are two routes. **Feature selection** keeps some of the existing features and drops the rest. **Feature extraction** creates new features that are combinations of the existing ones. All the methods on this page are feature extraction methods.

**Principal Component Analysis (PCA)** is a linear dimensionality reduction method that rotates the data to the directions in which it varies most (with the largest variance) and reduces the dimension by dropping the directions that vary little. The new axes it finds are called **principal components**. The components are orthogonal, uncorrelated with each other, and ordered by the variance they carry: the first component carries the most variance, the second the most of what remains.

Dimensionality reduction has several aims. The first is visualisation: reducing data with dozens of features to two dimensions to see how the points cluster. The second is modelling: many strongly related features lead to [multicollinearity](#model-secimi) in regression and to overfitting; a few uncorrelated components reduce this problem. The third is compression and noise reduction: directions with small variance are often noise, and dropping them cleans the data. Reducing a customer's dozens of spending categories at a bank to a few "spending profile" components, reducing survey questions to a few latent attitudes, or expressing an image with a small number of basic patterns are examples of these aims.

This page starts with PCA and continues with six methods from the same family: **factor analysis**, which can be seen as a probability model behind PCA; **ICA**, which separates independent sources; **MDS**, which produces coordinates from distances alone; **NMF**, which splits data into non-negative parts; **PCR and PLS**, which reduce dimensions in order to predict a target; and **random projection**, which cuts the computation with randomness. Non-linear methods (kernel PCA, Isomap, t-SNE, UMAP) are on the [manifold learning](#manifold) page.

**In short:** dimensionality reduction expresses the data with fewer new features; PCA does this by finding the orthogonal directions in which the data varies most, and it is the foundation of this family.

## First, two concepts: eigenvector and eigenvalue

The mathematics of PCA rests on a single matrix concept. A vector whose **direction does not change** when multiplied by a square matrix $A$, and which only stretches or shrinks, is called an **eigenvector**, and the stretching factor is called an **eigenvalue**:

$$A\,v = \lambda\,v$$

**Terms:**
- $A$: a square matrix; in PCA it is the covariance matrix of the data.
- $v$: the eigenvector; the vector whose length changes but whose direction stays the same when multiplied by $A$.
- $\lambda$: the eigenvalue; the number showing how much $v$ stretches (or shrinks).

For example, since $\begin{bmatrix}2&3\\2&1\end{bmatrix}\begin{bmatrix}3\\2\end{bmatrix} = \begin{bmatrix}12\\8\end{bmatrix} = 4\begin{bmatrix}3\\2\end{bmatrix}$, the vector $(3, 2)$ is an eigenvector of this matrix and 4 is its eigenvalue. When $A$ is the covariance matrix in PCA, the eigenvectors give the main directions in which the data spreads, and the eigenvalues give the variance in those directions. The topic is covered in detail on the [eigenvalues and SVD](#matris-ayristirma) page.

**In short:** an eigenvector is a vector whose direction a matrix does not change, and the eigenvalue is the stretching factor in that direction; for a covariance matrix these are the main directions of the data and the variance along them.

## Deriving PCA: why eigenvectors?

PCA can be derived from two different questions, and both lead to the same answer. This explains why PCA is such a fundamental method.

### 1. Maximum variance

Let $X$ be the centred data ($n \times d$, each column with mean 0) and $\Sigma = \frac{1}{n-1}X^{\top}X$ its covariance matrix. If we choose a direction $w$ of unit length and project each point onto it, the variance of the projections ($z = Xw$) is:

$$\operatorname{Var}(z) = \frac{1}{n-1}\,w^{\top}X^{\top}X\,w = w^{\top}\Sigma\,w$$

**Terms:**
- $w$: the direction of projection; it is chosen so that $\|w\| = 1$, otherwise the variance could be made infinite by growing $w$.
- $z = Xw$: each point's coordinate along this direction (the component score).
- $w^{\top}\Sigma\,w$: the variance of these scores.

The first component is the direction that maximises this variance under the constraint $\|w\| = 1$. If we set to zero the derivative with respect to $w$ of $w^{\top}\Sigma w - \lambda(w^{\top}w - 1)$ with a [Lagrange multiplier](#kisitli-opt), we get $2\Sigma w - 2\lambda w = 0$, that is $\Sigma w = \lambda w$. So the best direction is an eigenvector of the covariance matrix. The variance is then $w^{\top}\Sigma w = \lambda\,w^{\top}w = \lambda$; the variance along that direction is the eigenvalue itself. To maximise the variance, the eigenvector of the largest eigenvalue is chosen. The second component is found the same way with the added constraint of being orthogonal to the first, and it is the eigenvector of the second-largest eigenvalue.

### 2. Minimum reconstruction error

The second question is this: if we wanted to project the data onto a single line and rebuild it from that line, which line distorts the points least? The projection of a point $x_i$ onto direction $w$ is $(w^{\top}x_i)\,w$, and the reconstruction error is $\|x_i - (w^{\top}x_i)w\|^2$. Pythagoras' theorem says, for every centred point:

$$\|x_i\|^2 = \underbrace{(w^{\top}x_i)^2}_{\text{squared projection}} + \underbrace{\|x_i - (w^{\top}x_i)w\|^2}_{\text{reconstruction error}}$$

The left-hand side does not depend on $w$. So when we sum over all points, the direction that maximises the sum of squared projections (that is, the variance) is the same as the direction that minimises the sum of squared errors. The two curves in the simulation show this equality: at every angle their sum is constant.

### 3. The link to SVD and the Eckart-Young theorem

In practice PCA is usually computed without forming the covariance matrix, through the **singular value decomposition (SVD)** of the centred data: $X = U D V^{\top}$. The columns of $V$ are the principal directions, $UD$ gives the component scores, and the variance of component $k$ is $d_k^2/(n-1)$. This route is numerically more stable; scikit-learn computes PCA this way too.

The **Eckart-Young theorem** says that the reconstruction from the first $k$ components is the rank-$k$ matrix closest to $X$ (in the sum-of-squares sense). No other $k$-dimensional linear projection can give a smaller error. The value of this smallest error is the sum of the discarded eigenvalues; we verify this equality numerically in the Python experiment below.

**In short:** the Lagrange condition shows that the direction of maximum variance is an eigenvector of the covariance matrix, and the variance along it is the eigenvalue. Because of Pythagoras' theorem, the same direction minimises the reconstruction error. The Eckart-Young theorem guarantees that the first $k$ components are the best among all $k$-dimensional linear projections.

## PCA step by step and a worked example

PCA is applied in four steps:

1. Centre the data (subtract each column's mean). If the features have different scales, standardise; this is equivalent to using the correlation matrix instead of the covariance matrix.
2. Compute the covariance matrix.
3. Find the eigenvalues and eigenvectors: $\Sigma v = \lambda v$.
4. Make the eigenvectors of the $k$ largest eigenvalues the columns of a matrix $V_k$ and multiply the data by it: $Z = X V_k$.

**Worked example.** Five branches have two measurements: $x$ = 12, 45, 65, 32, 78 (mean 46.4) and $y$ = 10, 41, 62, 32, 81 (mean 45.2). The covariance matrix of the centred data is:

$$\Sigma = \begin{bmatrix}684.3&712.65\\712.65&748.7\end{bmatrix}$$

The eigenvalues come from the equation $\det(\Sigma - \lambda I) = 0$. For a 2×2 matrix this equation has the form $\lambda^2 - (\text{trace})\,\lambda + \det = 0$. The trace (sum of the diagonal) is $684.3 + 748.7 = 1433$ and the determinant is $684.3 \times 748.7 - 712.65^2 = 4465.4$. The roots of the equation are $\lambda_1 = 1429.9$ and $\lambda_2 = 3.1$. The eigenvector of the first eigenvalue is about $(0.691,\ 0.723)$: a direction that adds the two features with almost equal weight.

The first component explains $1429.9 / 1433 = 99.8\%$ of the variance. The branches' scores on this component are $-49.2$, $-4.0$, $25.0$, $-19.5$ and $47.7$, while their scores on the second component lie only between $-1.9$ and $1.9$. A single column carries the information of the two columns almost without loss.

**In short:** centre, build the covariance matrix, find the eigenvalues and eigenvectors, and multiply the data by the eigenvectors of the largest eigenvalues. In this example a single component carried 99.8% of the variance.

## How many components to keep?

Common rules for the number of components are:

- **Total explained variance:** the share of variance explained by a component is $\lambda_k / \sum_j \lambda_j$. Components are added until the cumulative share reaches 90–95%.
- **Scree plot:** the eigenvalues are plotted from largest to smallest, and the point where the curve flattens is sought, like the [elbow in K-Means](#kume-kalitesi).
- **Kaiser rule:** on standardised data (the correlation matrix), components with an eigenvalue above 1 are kept; a component below 1 carries less variance than a single original feature. This rule often keeps too many components and has been widely criticised.
- **Parallel analysis:** the eigenvalues are compared with those from random data of the same size; components whose real eigenvalue is larger than the random one are kept. It is more reliable than the Kaiser rule.
- **By purpose:** if PCA feeds a model, the number of components can be chosen by the model's [cross-validation](#capraz-dogrulama) performance.

**Scaling is a critical decision.** PCA on the covariance matrix is sensitive to units: if income in lira and age in years are used together, the first component turns almost entirely into income, because the feature with larger numbers seems to "vary more". If the features are in different units, they must be standardised, that is, the correlation matrix used. For features in the same unit (for example the pixels of an image) the raw covariance can be more meaningful.

**In short:** choose the number of components with the cumulative explained variance, the scree plot or parallel analysis; standardise before PCA when the features have different units.

## Assumptions, limitations and fixes

| Limitation | Why? | How to fix it |
|---|---|---|
| Captures only linear structure | Components are linear combinations of the features | Non-linear methods such as [kernel PCA, Isomap, UMAP](#manifold) |
| Sensitive to scale | Variance depends on units | Standardisation or scaling with domain knowledge |
| Sensitive to outliers | Variance relies on squared deviations; a single extreme point can pull a component towards itself | Robust PCA, or [outlier handling](#aykiri-deger) first |
| Components are hard to interpret | Each component mixes all features | Sparse PCA (few non-zero loadings), factor analysis with rotation |
| High variance does not mean "important" | PCA ignores the target; the direction needed for prediction may have small variance | PLS |
| Uncorrelated is not independent | PCA uses only second moments (the covariance) | ICA |

**In short:** PCA is linear, sensitive to scale and outliers, and blind to the target; each limitation has a fix in one of the methods below.

## Factor analysis: the hidden causes behind the observed variables

**Factor analysis** is a probability model that explains the correlations between observed variables through the effect of fewer, not directly observable, **latent factors**. For example, the correlations between the scores of six different exams can be explained by two latent factors called "numerical ability" and "verbal ability".

$$x = \mu + \Lambda f + \varepsilon, \qquad \operatorname{Cov}(x) = \Lambda\Lambda^{\top} + \Psi$$

**Terms:**
- $x$: the observed vector of $d$ variables (a student's six exam scores).
- $f$: $q$ latent factors ($q < d$); assumed to have mean 0, variance 1 and to be independent of each other.
- $\Lambda$: the $d \times q$ **loading** matrix; how much each variable depends on each factor.
- $\varepsilon$: each variable's own noise; a vector with mean 0 and diagonal covariance $\Psi$.
- $\Psi$: the **uniquenesses**; each variable's own variance that the factors cannot explain.

The second equality is the heart of the model: all the covariance between variables comes only from the shared factors ($\Lambda\Lambda^{\top}$), because the noises are independent of each other. Each variable's variance is the sum of the **communality** explained by the factors and its unique variance.

**Hand calculation.** In a one-factor model, let the loading of a maths exam be 0.8 and that of a physics exam 0.6 (the variables standardised). The model predicts the correlation of the two exams as $0.8 \times 0.6 = 0.48$. The communality of maths is $0.8^2 = 0.64$ and its uniqueness $1 - 0.64 = 0.36$; physics has a communality of 0.36 and a uniqueness of 0.64.

**The difference from PCA.** PCA tries to explain all the variance and does not model noise separately. Factor analysis explains only the variance **shared** between variables and estimates each variable's own noise separately. So a very noisy variable can pull a component towards itself in PCA, while in factor analysis its noise goes into the uniqueness. **Probabilistic PCA** is the special case of factor analysis in which all uniquenesses are equal ($\Psi = \sigma^2 I$), and in the limit $\sigma^2 \to 0$ it becomes ordinary PCA (Tipping and Bishop, 1999).

**Rotation.** The factor model is not unique: if $\Lambda$ is rotated by any orthogonal matrix, $\Lambda\Lambda^{\top}$ does not change. This ambiguity is used to make interpretation easier: the **varimax** rotation rotates so that in each factor the loadings are either large or close to zero, so that each variable is linked, where possible, to a single factor.

**In short:** factor analysis explains the correlations between variables with a few latent factors and models each variable's own noise separately; PCA explains all the variance. Rotation makes the factors interpretable.

## ICA: separating mixed sources

**Independent Component Analysis (ICA)** is a method that models observed signals as a linear mixture of source signals that are statistically **independent** and not normally distributed, and recovers these sources. Its classic example is the "cocktail party problem": two microphones in a room record different mixtures of two people's voices; ICA recovers each person's voice separately.

$$x = A\,s, \qquad \hat{s} = W x$$

**Terms:**
- $s$: the independent sources (the voices of the two speakers).
- $A$: the unknown mixing matrix (how much of each voice each microphone picks up).
- $x$: the observed mixtures (the microphone recordings).
- $W$: the unmixing matrix ICA tries to find; ideally it corresponds to $A^{-1}$.

**Why can PCA not do this?** PCA only makes the components **uncorrelated**, that is, it sets their covariances to zero. Uncorrelatedness is weaker than independence. After the data has been whitened (variance 1 in every direction), every rotation also gives uncorrelated components; PCA cannot choose the right one among these infinitely many rotations. ICA finds the right rotation by looking beyond the second moments, at the shape of the distribution.

**Why is non-normality needed?** The central limit theorem says that a sum of independent variables looks more like a normal distribution than each of the variables being summed. So the mixtures are "more normal" than the sources. ICA turns this around: it searches for rows of $W$ that make the distribution of $Wx$ **as far from normal as possible**; the least normal directions are the sources themselves. One measure of distance from normality is the excess kurtosis; it is 0 for the normal distribution, about $-1.5$ for a sine wave and $-2$ for a square wave. The kurtosis of their sum is about $-1.0$, closer to zero. The **FastICA** algorithm (Hyvärinen, 1999) uses an approximation of negentropy, a more robust measure than kurtosis. A natural consequence of this logic is that at most one of the sources can be normally distributed; a mixture of two normal sources cannot be separated.

ICA has two ambiguities: the order and the scale (including the sign) of the sources cannot be determined. In practice the data is first centred and whitened with PCA, and ICA then searches for the right rotation of the whitened data.

**In short:** ICA separates mixtures into independent, non-normal sources; because the central limit theorem makes mixtures more normal, it searches for the least normal directions. PCA only ensures uncorrelatedness, so it cannot find this rotation.

## MDS: drawing a map from distances alone

**Multidimensional Scaling (MDS)** is a method that, given only the distances (or dissimilarities) between objects, finds low-dimensional coordinates that preserve these distances as well as possible. Drawing a map of Turkey from a table of road distances between cities, or deriving a "perception map" from customers' similarity ratings of products, are typical uses.

**Classical (metric) MDS** is solved in closed form. If $D^{(2)}$ is the matrix of squared distances, **double centring** gives the inner product (Gram) matrix of the points:

$$B = -\tfrac{1}{2}\,J\,D^{(2)}\,J, \qquad J = I - \tfrac{1}{n}\mathbf{1}\mathbf{1}^{\top}$$

**Terms:**
- $D^{(2)}$: the matrix of the values $d_{ij}^2$.
- $J$: the centring matrix; multiplying a matrix by $J$ on both sides subtracts the row and column means.
- $B$: the inner product matrix of the centred coordinates; if the distances really are Euclidean, $B = XX^{\top}$.

**Why is it true?** $d_{ij}^2 = \|x_i\|^2 + \|x_j\|^2 - 2x_i^{\top}x_j$. In centred coordinates, double centring removes the first two terms, which depend only on $i$ or only on $j$, and leaves $-2x_i^{\top}x_j$; multiplying by $-\tfrac{1}{2}$ gives the inner product. The coordinates are then found from the $k$ largest eigenvalues and eigenvectors of $B$ as $Y = V_k \Lambda_k^{1/2}$. When the distances are Euclidean, the result of classical MDS is the same as the PCA scores (up to a rotation or reflection).

**Hand calculation.** Suppose three stops stand on a line at positions 0, 3 and 5; we know only the distances between them (3, 5 and 2). Double centring the squared distance matrix gives

$$B = \begin{bmatrix}7.11&-0.89&-6.22\\-0.89&0.11&0.78\\-6.22&0.78&5.44\end{bmatrix}$$

The only non-zero eigenvalue is 12.67, and the coordinates come out as $2.67$, $-0.33$, $-2.33$. These are the centred and reflected versions of the original positions, whose mean is 2.67: the distances between them are exactly 3, 5 and 2. MDS rebuilt the coordinates correctly from the distances (up to a reflection).

**Non-metric MDS** tries to preserve not the distances themselves but only their order, and iteratively reduces a misfit measure called "stress". It is used on data such as surveys, where only "more similar, less similar" information is reliable.

**In short:** classical MDS turns the squared distance matrix into an inner product matrix by double centring and produces coordinates from its eigenvectors; if the distances are Euclidean, the result is the same as PCA.

## NMF: non-negative parts

**Non-negative Matrix Factorization (NMF)** is a method that approximates a data matrix with no negative values as the product of two smaller matrices that are also non-negative:

$$X \approx W H, \qquad \min_{W \ge 0,\ H \ge 0}\ \|X - WH\|_F^2$$

**Terms:**
- $X$: the $n \times d$ non-negative data (customer × category spending, document × word counts, image pixels).
- $H$: a $q \times d$ matrix; each row is a "part" or "profile" (for example a shopping profile).
- $W$: an $n \times q$ matrix; how much of each profile each example contains.
- $\|\cdot\|_F^2$: the squared Frobenius norm; the sum of the squared differences over all cells.

In PCA the components can have both positive and negative loadings, and an example is formed by adding and subtracting components. In NMF everything is non-negative, so examples are formed only by **adding** parts. This constraint produces interpretable "parts": eyes, noses and mouths in face images; topics in text; "grocery-heavy" or "electronics-heavy" profiles in spending data (Lee and Seung, 1999).

Lee and Seung's multiplicative update rules reduce the error without ever breaking non-negativity:

$$H \leftarrow H \odot \frac{W^{\top}X}{W^{\top}WH}, \qquad W \leftarrow W \odot \frac{XH^{\top}}{WHH^{\top}}$$

**Terms:**
- $\odot$: cell-by-cell multiplication; the divisions are also cell by cell.
- The fractions: the ratio of the positive and negative parts of the gradient. If the model underestimates the data the ratio is above 1 and the value grows; if it overestimates, the value shrinks.

The NMF solution is not unique and depends on the start; the components are not ordered by variance as in PCA.

**In short:** NMF expresses non-negative data as a sum of non-negative parts; this constraint produces interpretable profiles or topics.

## Sparse PCA: components defined by few features

**Sparse PCA** is a variant of PCA that sets most of the loadings of the principal components exactly to zero, so that each component is defined by only a few features. In ordinary PCA each component is a mixture of all the features; on data with 13 features, all 13 loadings of the first component are non-zero, and it is hard to give a clear answer to "what is this component?". At the cost of some variance, sparse PCA gives a clear interpretation such as "this component consists only of the phenol measurements".

The idea is the same as the L1 penalty in [Lasso regression](#regularization). The formulation used by scikit-learn approximates the data as the product of scores and sparse components, and penalises the sum of the absolute values of the components:

$$\min_{U,\,V}\ \tfrac{1}{2}\,\|X - U V\|_F^2 + \alpha\,\|V\|_1 \quad \text{subject to } \|U_k\|_2 = 1$$

**Terms:**
- $X$: the centred (usually standardised) data.
- $V$: the components; each row holds one component's loadings, and because of the L1 penalty most of them are zero.
- $U$: the component scores of the examples; its columns are fixed to unit length.
- $\|V\|_1$: the sum of the absolute values of all loadings. As in Lasso, the L1 penalty pushes small coefficients exactly to zero.
- $\alpha$: the parameter that sets the sparsity; the larger it is, the more loadings become zero.

The L1 penalty produces exact zeros because the absolute value function has a corner at zero: if the penalty cost of moving a small loading slightly away from zero is larger than the gain in reconstruction error, the best solution stays exactly at zero. The L2 (squared) penalty is smooth at zero, so it only shrinks the loadings and does not zero them. The approach of Zou, Hastie and Tibshirani (2006) applies the same idea by writing PCA as a regression problem and adding an elastic net penalty.

The price is twofold. First, the same number of components explains less variance, because the components are no longer the best directions. Second, sparse components are generally not exactly orthogonal and uncorrelated.

The code below compares two-component PCA with sparse PCA at different values of $\alpha$ on the standardised wine data.

```python
import numpy as np, pandas as pd
from sklearn.datasets import load_wine
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA, SparsePCA

w = load_wine(as_frame=True); Z = StandardScaler().fit_transform(w.data)
pca = PCA(2).fit(Z)
for alpha in [0, 1, 3, 8]:
    Y = pca.components_ if alpha == 0 else SparsePCA(2, alpha=alpha, random_state=0).fit(Z).components_
    nonzero = (np.abs(Y) > 1e-6).sum(1)
    # variance explained by the components: project the data onto the space they span
    Q, _ = np.linalg.qr(Y.T); expl = np.sum((Z @ Q) ** 2) / np.sum(Z ** 2)
    print(f"alpha={alpha}: non-zero loadings {nonzero} (out of 13 features) | variance explained by the two components {100*expl:.1f}%")
Y = SparsePCA(2, alpha=8, random_state=0).fit(Z).components_
print(pd.DataFrame(Y.T, index=w.data.columns, columns=["SPC1", "SPC2"]).round(2).loc[lambda d: (d != 0).any(axis=1)].to_string())
```

Output:

```
alpha=0: non-zero loadings [13 13] (out of 13 features) | variance explained by the two components 55.4%
alpha=1: non-zero loadings [12  9] (out of 13 features) | variance explained by the two components 55.2%
alpha=3: non-zero loadings [10  5] (out of 13 features) | variance explained by the two components 52.1%
alpha=8: non-zero loadings [4 2] (out of 13 features) | variance explained by the two components 34.1%
                              SPC1  SPC2
alcohol                       0.00  0.70
total_phenols                 0.58  0.00
flavanoids                    0.64  0.00
proanthocyanins               0.20  0.00
color_intensity               0.00  0.71
od280/od315_of_diluted_wines  0.48  0.00
```

At $\alpha = 3$ the two components explain 52.1% of the variance (55.4% in PCA), while the second component is defined by 5 features instead of 13. At $\alpha = 8$ the sparsity rises sharply: the first component consists only of four phenol and wine-colour measurements (total phenols, flavanoids, proanthocyanins and OD280/OD315), and the second only of alcohol and colour intensity. These components can be named directly as a "phenol axis" and an "alcohol-colour axis", but the explained variance falls to 34.1%. $\alpha$ sets the balance between interpretability and explained variance, and is usually chosen by looking at this balance.

**In short:** sparse PCA defines each component with few features by putting an L1 penalty on the loadings; it gains interpretability and loses part of the explained variance and the exact orthogonality of the components.

## PCR and PLS: dimensionality reduction for prediction

**Principal Component Regression (PCR)** is linear regression that uses the first few principal components instead of the features as inputs. It removes multicollinearity, because the components are uncorrelated. But the components are chosen by looking only at $X$; if the target $y$ is related to a direction with small variance, that direction stays in the dropped components and PCR misses it.

**Partial Least Squares (PLS)** is a dimensionality reduction and regression method that finds components by considering both the variance of $X$ and the relationship with $y$. The first PLS direction is the one that maximises the **covariance** of the scores with $y$:

$$w_1 = \arg\max_{\|w\| = 1} \operatorname{Cov}(Xw,\ y) \;\;\Rightarrow\;\; w_1 \propto X^{\top} y$$

**Terms:**
- $w_1$: the first PLS direction.
- $\operatorname{Cov}(Xw, y)$: the covariance between the component score and the target; it equals $\frac{1}{n-1}w^{\top}X^{\top}y$.
- $X^{\top}y$: the vector containing (up to a scale factor) each feature's covariance with the target.

The derivation is short: under the constraint $\|w\| = 1$, the expression $w^{\top}(X^{\top}y)$ takes its largest value when $w$ points in the same direction as $X^{\top}y$ (the Cauchy-Schwarz inequality). So the first direction weights each feature by its covariance with the target. Because the covariance contains both the spread of $X$ in that direction and the correlation with $y$, PLS sits somewhere between PCA and ordinary regression. Later directions are found the same way after removing the effect of the earlier components from $X$.

**In short:** PCR chooses components from $X$ alone and can miss a direction that matters for prediction but has small variance; PLS chooses directions to maximise the covariance with the target, and its first direction is proportional to $X^{\top}y$.

## Random projection and the Johnson-Lindenstrauss lemma

If computing the covariance matrix or the SVD is expensive in very high dimensions, the data can be reduced to a lower dimension by multiplying it by a **random** matrix. This approach is called **random projection**. It works because in high dimensions random vectors are almost orthogonal to each other, so the distances between points are approximately preserved.

The **Johnson-Lindenstrauss lemma** says that $n$ points can be reduced to the following dimension while preserving all pairwise distances to within a factor of $(1 \pm \varepsilon)$:

$$k \ge \frac{4\ln n}{\varepsilon^2/2-\varepsilon^3/3}$$

**Terms:**
- $n$: the number of points.
- $\varepsilon$: the accepted relative distortion (for example 0.1, meaning distances change by at most 10%).
- $k$: the number of dimensions needed.

What is striking is that the dimension needed depends not on the **original dimension** but only on the number of points and the tolerance. For 1000 points and $\varepsilon = 0.1$, $k \ge 5921$; for one million points $k \ge 11\,842$. This bound is a conservative guarantee for the worst case; in practice much smaller values of $k$ are often enough.

There are two common types. In **Gaussian** random projection each element of the matrix is drawn from a normal distribution. In **sparse** random projection most elements are zero; it gives similar quality with less memory and faster computation.

**In short:** random projection quickly reduces data to a low dimension while approximately preserving distances; the Johnson-Lindenstrauss lemma shows that the dimension needed depends only on the number of points and the tolerance.

**Why can random projection work without looking at the data?** The random matrix is generated once, before the data arrives. This gives two practical advantages:

- **Streaming data:** each new row can be multiplied by the same matrix and shrunk the moment it arrives. PCA first needs the covariance of all the data.
- **Few observations, many variables:** with 10,000 gene measurements for 50 patients, a 10,000 × 10,000 covariance matrix can't be estimated reliably from 50 observations. Random projection doesn't compute a covariance, so it isn't affected.

Different systems that use the matrix generated from the same seed also produce compatible data that lands in the same small space.

## Where do the sources differ?

| Topic | Difference | What to do |
|---|---|---|
| The divisor of the covariance | Most textbooks and R's `prcomp` function divide by $n-1$; R's older `princomp` function divides by $n$ | The eigenvalues come out slightly different, but the component directions and the explained variance ratios are the same |
| The sign of the components | $-1$ times an eigenvector is also an eigenvector; libraries can choose the sign differently (scikit-learn fixes the sign of the SVD result by its own rule) | Remember that the sign is arbitrary when interpreting loadings |
| The word "loading" | Some sources call the eigenvector itself the loading, others the eigenvector multiplied by $\sqrt{\lambda}$ (the correlation between the feature and the component) | Check which definition is used when reading a loading table |
| The Kaiser rule | Older textbooks recommend keeping components with an eigenvalue above 1; recent sources show that this rule often keeps too many components | Prefer parallel analysis or choosing by purpose |
| Factor analysis and PCA | Some software and presentations actually run PCA under the name "factor analysis" | Check whether a result really models the uniquenesses separately |

**In short:** the divisor, the sign and the definition of "loading" vary from source to source; they do not change the interpretation of the result, but they need care when comparing numbers.

## Simulation: variance and error point the same way

In the simulation you choose a candidate direction on two-dimensional data. Each point is projected onto this direction; the variance of the projections and the reconstruction error appear in the tiles, and how they change with the angle appears in the lower chart. The "Move the candidate to PC1" button moves the red arrow to the direction PCA finds.

<!-- sim -->

A few things worth trying:

- **Correlation 0.8, equal scales:** PC1 is at about 45 degrees and explains 88.8% of the variance. As you change the angle you see that the sum of the blue and orange curves stays constant, and that the peak of the blue curve is at the same angle as the bottom of the orange curve.
- **Scale of the second feature 4, raw data:** PC1 moves to 79 degrees, close to the second feature's axis, and seems to explain 97.9% of the variance. This high share is misleading; it comes only from the difference in units. With "standardised", PC1 returns to 45 degrees and the share falls to 88.8%.
- **Correlation 0.1:** PC1 explains only 57% of the variance and its direction changes a lot from dataset to dataset; reducing the dimension here loses information.
- **Correlation −0.9:** PC1 is at 135 degrees and explains 94% of the variance; a negative correlation also means a strong shared direction.

**In short:** the direction that maximises the variance minimises the error; a difference in scale can change this direction and the explained variance share misleadingly.

## In Python

We ran eight short experiments: the effect of scaling on the wine data, a numerical check of the Eckart-Young theorem on handwritten digits, PCA versus ICA on a mixture of two signals, factor analysis recovering the uniquenesses of a known structure, drawing a map with classical MDS from straight-line distances between cities computed from their approximate coordinates, NMF profiles on spending data, PCR versus PLS on data where the target depends on a low-variance direction, and how much random projection distorts distances on 10,000-dimensional data.

```python
import numpy as np, pandas as pd, warnings
from sklearn.datasets import load_wine, load_digits
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA, FastICA, FactorAnalysis, NMF
from sklearn.manifold import MDS
from sklearn.cross_decomposition import PLSRegression
from sklearn.linear_model import LinearRegression
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import cross_val_score
from sklearn.random_projection import GaussianRandomProjection
from scipy.spatial.distance import pdist
warnings.filterwarnings("ignore")
pd.set_option("display.width", 120)

# 1) The effect of scale: loadings of the first component on the wine data, raw and standardised
w = load_wine(as_frame=True); X = w.data
for name, Z in [("raw", X.values - X.values.mean(0)), ("standard", StandardScaler().fit_transform(X))]:
    p = PCA().fit(Z); largest = X.columns[np.argmax(np.abs(p.components_[0]))]
    print(f"{name:9s}: PC1 explains {100*p.explained_variance_ratio_[0]:.1f}% of the variance, largest loading: {largest}; "
          f"components needed for 90%: {np.searchsorted(np.cumsum(p.explained_variance_ratio_), 0.90) + 1}")

# 2) Eckart-Young: on handwritten digits (64 pixels), reconstruction error with k components = sum of discarded eigenvalues
D = load_digits().data; Dc = D - D.mean(0); p = PCA().fit(Dc)
for k in [2, 5, 10, 20, 40]:
    Zk = PCA(k).fit(Dc); err = np.mean(np.sum((Dc - Zk.inverse_transform(Zk.transform(Dc))) ** 2, 1))
    print(f"k={k:2d}: explained {100*p.explained_variance_ratio_[:k].sum():5.1f}% | mean reconstruction error {err:7.1f} | "
          f"sum of discarded eigenvalues {p.explained_variance_[k:].sum() * (len(D) - 1) / len(D):7.1f}")

# 3) Source separation with ICA: two signals are mixed, PCA and ICA try to unmix them
t = np.linspace(0, 8, 2000); S = np.c_[np.sin(2 * t), np.sign(np.sin(3 * t))]
Xm = S @ np.array([[1.0, 0.5], [0.6, 1.0]]).T
for name, M in [("PCA", PCA(2)), ("FastICA", FastICA(2, random_state=0))]:
    Sh = M.fit_transform(Xm); c = np.abs(np.corrcoef(S.T, Sh.T)[:2, 2:])
    print(f"{name:8s}: |correlation| of each source with its best-matching component = {c.max(1).round(3)}")

# 4) Factor analysis: 6 tests, 2 latent abilities, each test with its own noise level
rng = np.random.default_rng(0); f = rng.normal(size=(2000, 2))
L = np.array([[.9, 0], [.8, 0], [.7, 0], [0, .9], [0, .8], [0, .6]]); psi = np.array([.2, .3, .5, .2, .4, .7])
Xf = f @ L.T + rng.normal(size=(2000, 6)) * np.sqrt(psi)
fa = FactorAnalysis(2, rotation="varimax").fit(Xf)
print("true uniquenesses:        ", psi, "\nFA estimate (noise_variance_):", fa.noise_variance_.round(2))
print("FA loadings (varimax):\n", pd.DataFrame(fa.components_.T, columns=["factor 1", "factor 2"]).round(2).abs().to_string())

# 5) Classical MDS: rebuilding the map from straight-line distances between cities computed from approximate coordinates
city = {"Istanbul": (41.01, 28.98), "Ankara": (39.93, 32.86), "Izmir": (38.42, 27.14), "Antalya": (36.90, 30.70),
         "Trabzon": (41.00, 39.72), "Diyarbakir": (37.91, 40.24), "Erzurum": (39.90, 41.27)}
lat, lon = np.radians(np.array(list(city.values()))).T
Dkm = 6371 * 2 * np.arcsin(np.sqrt(np.sin((lat[:, None] - lat) / 2) ** 2 + np.cos(lat[:, None]) * np.cos(lat) * np.sin((lon[:, None] - lon) / 2) ** 2))
n = len(Dkm); J = np.eye(n) - 1 / n; B = -0.5 * J @ Dkm ** 2 @ J
ev, V = np.linalg.eigh(B); ev, V = ev[::-1], V[:, ::-1]; Y = V[:, :2] * np.sqrt(ev[:2])
Dy = np.sqrt(((Y[:, None] - Y) ** 2).sum(-1))
print("three largest eigenvalues of B:", ev[:3].round(0).astype(int), "| largest error in the distances (km):", np.abs(Dy - Dkm).max().round(1))

# 6) NMF: spending of 300 customers x 6 categories, two hidden shopping profiles
H0 = np.array([[5, 4, 3, 0, 0, 0], [0, 0, 1, 4, 5, 3]], float)       # profile 1: grocery-heavy, profile 2: electronics/entertainment-heavy
W0 = rng.gamma(1.0, 1.0, (300, 2)); Xn = W0 @ H0 + rng.gamma(1.0, 0.1, (300, 6))
nmf = NMF(2, init="nndsvda", max_iter=2000, random_state=0).fit(Xn)
cat = ["grocery", "bakery", "home", "electronics", "games", "cinema"]
print("NMF components (rows are profiles, scaled to sum to 1):\n", pd.DataFrame(nmf.components_ / nmf.components_.sum(1, keepdims=True), columns=cat).round(2).to_string())

# 7) PCR vs PLS: y depends on a low-variance direction
Xp = rng.normal(size=(2000, 10)) * np.r_[5, 4, 3, 2.5, 2, 1.5, 1, 0.8, 0.6, 0.5]
yp = 2 * Xp[:, 9] / 0.5 + rng.normal(size=2000)                         # y depends on the column that varies least
rows = []
for k in [1, 2, 5, 10]:
    pcr = make_pipeline(StandardScaler(with_std=False), PCA(k), LinearRegression())
    rows.append({"components": k, "PCR R²": cross_val_score(pcr, Xp, yp, cv=5, scoring="r2").mean(),
                  "PLS R²": cross_val_score(PLSRegression(k, scale=False), Xp, yp, cv=5, scoring="r2").mean()})
print(pd.DataFrame(rows).set_index("components").round(3).to_string())

# 8) Random projection: 300 points, 10,000 dimensions; largest relative distortion of pairwise distances
Xr = rng.normal(size=(300, 10_000)); d0 = pdist(Xr)
for k in [50, 200, 1000]:
    d = pdist(GaussianRandomProjection(k, random_state=0).fit_transform(Xr))
    print(f"k={k:4d}: largest relative distortion {100*np.abs(d / d0 - 1).max():.1f}%, mean {100*np.abs(d / d0 - 1).mean():.1f}%")
```

Output:

```
raw      : PC1 explains 99.8% of the variance, largest loading: proline; components needed for 90%: 1
standard : PC1 explains 36.2% of the variance, largest loading: flavanoids; components needed for 90%: 8
k= 2: explained  28.5% | mean reconstruction error   858.9 | sum of discarded eigenvalues   858.9
k= 5: explained  54.5% | mean reconstruction error   546.7 | sum of discarded eigenvalues   546.7
k=10: explained  73.8% | mean reconstruction error   314.5 | sum of discarded eigenvalues   314.5
k=20: explained  89.4% | mean reconstruction error   127.0 | sum of discarded eigenvalues   127.0
k=40: explained  98.8% | mean reconstruction error    14.2 | sum of discarded eigenvalues    14.2
PCA     : |correlation| of each source with its best-matching component = [0.791 0.841]
FastICA : |correlation| of each source with its best-matching component = [0.998 1.   ]
true uniquenesses:         [0.2 0.3 0.5 0.2 0.4 0.7] 
FA estimate (noise_variance_): [0.19 0.31 0.49 0.19 0.38 0.72]
FA loadings (varimax):
    factor 1  factor 2
0      0.91      0.00
1      0.80      0.00
2      0.71      0.04
3      0.00      0.91
4      0.02      0.82
5      0.02      0.57
three largest eigenvalues of B: [1543008  178765      44] | largest error in the distances (km): 0.5
NMF components (rows are profiles, scaled to sum to 1):
    grocery  bakery  home  electronics  games  cinema
0     0.01    0.01  0.08         0.30   0.38    0.23
1     0.40    0.32  0.25         0.01   0.01    0.01
            PCR R²  PLS R²
components                
1           -0.003   0.159
2           -0.004   0.625
5           -0.009   0.785
10           0.790   0.790
k=  50: largest relative distortion 46.1%, mean 7.8%
k= 200: largest relative distortion 19.8%, mean 3.9%
k=1000: largest relative distortion 8.8%, mean 1.7%
```

We can read the results as follows:

1. **PCA without scaling can mislead.** On the raw wine data PC1 explains 99.8% of the variance and a single component seems enough. But this component is almost only the amount of proline, because proline's numbers are hundreds of times larger than the other measurements. On the standardised data PC1 explains 36.2% of the variance, its largest loading is on flavanoids, and 8 components are needed for 90%; this reflects the real relationship structure of the 13 measurements.
2. **The Eckart-Young theorem is confirmed numerically.** On handwritten digits, the mean squared error of the reconstruction with $k$ components equals the sum of the discarded eigenvalues exactly for every $k$ (for example 314.5 at $k = 10$). Because the eigenvalues are computed by dividing by $n-1$, the sum was multiplied by $(n-1)/n$ to turn it into a mean. 89% of the information in the 64 pixels is collected in 20 components and 99% in 40.
3. **ICA separates the sources, PCA cannot.** On a mixture of a sine wave and a square wave, the correlations of the PCA components with the sources stay at 0.79 and 0.84; the components are still mixtures of the two signals. FastICA recovers both sources almost exactly (0.998 and 1.000).
4. **Factor analysis estimates the uniquenesses correctly.** The true uniquenesses were between 0.2 and 0.7; the estimates were within 0.03. After varimax rotation the first three tests load on the first factor and the last three on the second; the loadings on the other factor are below 0.04. The true structure (0.9, 0.8, 0.7 and 0.9, 0.8, 0.6) came out almost exactly.
5. **Classical MDS rebuilds the map.** From the straight-line distances computed from the approximate coordinates of seven cities, we produced a two-dimensional map without using the coordinates at all. The distances on the map deviate from the real distances by at most 0.5 km. The third eigenvalue being 44 rather than zero comes from the curvature of the Earth: distances on a sphere do not fit a plane exactly, but at this scale the difference is very small.
6. **NMF finds interpretable profiles.** One profile puts 97% of its spending on groceries, bakery and home, the other 91% on electronics, games and cinema; these are the two hidden profiles we used to generate the data. Because all values are non-negative, a direct interpretation such as "this customer is partly a grocery profile, partly an electronics profile" is possible.
7. **PCR misses the direction needed for prediction.** The target depends on the column with the smallest variance. PCR explains nothing with 1, 2 or 5 components ($R^2 \approx 0$), because this column stays in the last component; only when all 10 components are used does it reach 0.79. PLS chooses its directions by covariance with the target, so it reaches 0.63 with 2 components and 0.79 with 5.
8. **Random projection preserves distances well on average.** Going from 10,000 dimensions to 1000, distances change by 1.7% on average and by 8.8% for the worst pair. At 50 dimensions the mean distortion is 7.8% and the worst 46%. The Johnson-Lindenstrauss bound gives a conservative guarantee for the worst pair; the average behaviour is much better.

**In short:** think about scaling before PCA; use ICA to separate sources, factor analysis for hidden shared causes, MDS when only distances are available, NMF for interpretable parts in non-negative data, and PLS to reduce dimensions for prediction.

## Common problems and how to fix them

**The first component equals a single feature.** This is almost always a scale problem: that feature's numbers are much larger than the others'. Standardise the features or bring them to the same unit.

**I cannot interpret the components.** Each component is a mixture of all the features. Sort the loadings by size and interpret only the large ones; use sparse PCA for components defined by fewer features; if the goal is to name hidden structures, factor analysis with rotation is more suitable.

**The model's performance fell after PCA.** PCA ignores the target and may have dropped a direction that matters for prediction but has small variance. Choose the number of components by cross-validation or use PLS. Tree-based models can already work with correlated features, so PCA is often unnecessary for them.

**The test data gives a different result.** PCA (and standardisation) must be learned on the training data only, and the same transformation applied to the test data. Running PCA on all the data and splitting afterwards is [data leakage](#leakage). Using a `Pipeline` in scikit-learn ensures this automatically.

**Outliers distort the components.** A single extreme point contributes a lot to the variance and pulls a component towards itself. Examine the outliers first; if needed, use robust PCA or a robust covariance estimate.

**ICA gives components in a different order and sign on every run.** This is the natural ambiguity of ICA. Match the components to the sources by correlation or by their own properties (for example their kurtosis), and treat the sign as carrying no meaning in the interpretation.

**In short:** scale, learn the transformation only on the training data, choose the number of components by purpose, and switch to factor analysis or sparse PCA if interpretation is needed.

## Test yourself

<details><summary>1. A covariance matrix has eigenvalues 6, 3 and 1. What percentage of the variance do the first two components explain?</summary>

$(6 + 3)/(6 + 3 + 1) = 9/10 = 90\%$.
</details>

<details><summary>2. Explain in one sentence why the direction of maximum variance is an eigenvector of the covariance matrix.</summary>

When the derivative of the Lagrangian for maximising $w^{\top}\Sigma w$ under the constraint $\|w\| = 1$ is set to zero, $\Sigma w = \lambda w$ follows; so the best direction is an eigenvector and the variance along it is the eigenvalue itself.
</details>

<details><summary>3. In a one-factor model the loadings of two variables are 0.7 and 0.5. What correlation does the model predict between them? What is the first variable's uniqueness?</summary>

The correlation is $0.7 \times 0.5 = 0.35$. The first variable's communality is $0.49$ and its uniqueness is $1 - 0.49 = 0.51$.
</details>

<details><summary>4. If the two speakers' voices were normally distributed noise, could ICA separate them?</summary>

No. Any orthogonal rotation of two independent normal variables gives independent normal variables again; because the shape of the distribution is the same in every direction, ICA has no clue for choosing the right rotation. ICA allows at most one normal source.
</details>

<details><summary>5. A model's target depends on a feature with very small variance. Will PCR reducing 10 features to 3 components or 3-component PLS do better?</summary>

Most likely PLS. PCR chooses components only by variance, so this feature may stay in the discarded components. PLS's first direction is proportional to $X^{\top}y$; it gives weight to the feature that covaries with the target.
</details>

<details><summary>6. According to the Johnson-Lindenstrauss lemma, at least how many dimensions are needed to preserve the distances between 5000 customers with a 20% error margin?</summary>

$k \ge 4 \ln 5000 / (0.2^2/2 - 0.2^3/3) = 4 \times 8.517 / (0.02 - 0.00267) = 34.07 / 0.01733 \approx 1966$. This bound does not depend on how many features the customers originally have.
</details>

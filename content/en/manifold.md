## Why this topic?

**Manifold learning** is the common name for non-linear dimensionality reduction methods that assume data sitting in a high-dimensional space actually lies on a curved surface of far fewer dimensions, and try to describe the data with a few coordinates by flattening that surface. [PCA](#pca) projects the data onto a flat subspace; that is enough when the data stretches along a plane or a line. When the data is curled up like a spiral, a roll or a ring, a flat projection lays distant parts of the surface on top of each other. Manifold methods solve this by measuring distances along the surface itself instead of along straight lines, or by preserving only the close neighbourhoods.

The family has two branches. **Spectral methods** (kernel PCA, Isomap, LLE, Laplacian eigenmaps) build a matrix from the data and use its eigenvectors as coordinates; the result comes from a single linear algebra problem and is the same on every run. **Neighbour embedding methods** (t-SNE, UMAP) turn neighbourhood relations in the high-dimensional space into probabilities and search, by reducing a loss function with gradients, for points in two dimensions that produce similar probabilities; the result depends on the starting point, but gives much clearer clusters for visualisation.

These methods are used mostly for visualisation: seeing tens of features of thousands of customers, single-cell RNA measurements or the word vectors of a language model in two dimensions. They also appear as a pre-processing step before clustering ([HDBSCAN](#hiyerarsik) is often run on UMAP output), in label propagation in [semi-supervised learning](#semi-supervised) and in anomaly detection. Knowing what each method preserves matters, because the cluster sizes and the distances between clusters in a good-looking t-SNE map often mean nothing at all.

**In short:** manifold learning flattens curled-up data; spectral methods do it with an eigenvalue problem, t-SNE and UMAP with an optimisation that matches neighbourhood probabilities.

## The manifold hypothesis

A **manifold** is a geometric object whose every point has a neighbourhood that looks like a flat space (a piece of a line, a piece of a plane), while the object as a whole may be curved. The surface of the Earth is a good example: a map of a neighbourhood can be drawn on a flat sheet without trouble, but the whole world cannot be fitted onto one flat map without distortion. The dimension of the manifold is its **intrinsic dimension**. The Earth's surface sits in three-dimensional space, but its intrinsic dimension is two, because two numbers (latitude and longitude) are enough to pin down a point on it.

The **manifold hypothesis** says that real-world high-dimensional data does not spread over the whole space it lives in, but gathers near a manifold of much smaller intrinsic dimension. Photographs of a face at 64×64 pixels live in a 4096-dimensional space, but different photographs of the same person vary with a few factors (the turn of the head, the direction of the light, the expression); 4096 randomly chosen pixel values almost never look like a face. In the same way, the hundreds of spending items of a customer are largely determined by income level, stage of life and a few habits.

The length of the shortest path between two points on the manifold is the **geodesic distance**. It is measured without leaving the surface and can be larger than the **Euclidean distance** measured along a straight line. Think of two villages facing each other across a round lake with a 10 km shoreline. As the crow flies they are one diameter apart: $10/\pi \approx 3.18$ km. Along the shore road the distance is half the circumference, 5 km. For the villagers 5 km is what matters, because nobody walks across the lake. All manifold methods accept that Euclidean distance is reliable only between **nearby** points, and that the real relation between distant points has to be measured along the surface.

The shared assumptions of these methods are:

- The data lies near a smooth manifold of intrinsic dimension $d$, and the noise is smaller than the gap between the folds of the manifold.
- The manifold is sampled densely enough; the neighbours of each point really are nearby points on the surface.
- Euclidean distance is meaningful locally; for this the features must be on the same scale or standardised.
- Some methods such as Isomap also assume that the manifold can be opened onto a plane region without holes and without distorting distances. This does not hold for closed surfaces such as a ring or a sphere.

**In short:** a manifold is a surface that is flat locally and curved as a whole; the manifold hypothesis says that high-dimensional data gathers near such a low-dimensional surface, and that the meaningful distance between far-apart points is the geodesic distance measured along it.

## Kernel PCA

**Kernel PCA** is a method that first carries the data by a non-linear transformation into a high- (even infinite-) dimensional **feature space** and performs PCA there, but never computes the transformation explicitly and works only with similarities between pairs of points. This similarity function is called a **kernel**: $k(x, x') = \phi(x)^{\top}\phi(x')$, the inner product of the two points in feature space. The idea is known as the **kernel trick** and is the same as the kernels on the [SVM](#svm) page.

### Derivation

Assume the data is centred in feature space ($\sum_i \phi(x_i) = 0$). PCA looks for the eigenvectors of the covariance matrix in that space:

$$C = \frac{1}{n}\sum_{i=1}^{n}\phi(x_i)\,\phi(x_i)^{\top}, \qquad C\,v = \lambda\,v$$

**Terms:**
- $\phi(x_i)$: the image of point $i$ in feature space; its dimension can be very large.
- $C$: the covariance matrix in feature space; it may be too large to build explicitly.
- $v$, $\lambda$: a principal component in feature space and the variance along it.

The key step of the derivation is this observation: expanding $Cv = \lambda v$ gives $v = \frac{1}{n\lambda}\sum_i \phi(x_i)\,\big(\phi(x_i)^{\top}v\big)$. So $v$ is a linear combination of the images of the data points: $v = \sum_i \alpha_i\,\phi(x_i)$. Substituting this into the equation and multiplying both sides by $\phi(x_j)^{\top}$ turns every term into an inner product, that is, a kernel value, and the problem reduces to an $n \times n$ eigenvalue problem:

$$K\,\alpha = n\lambda\,\alpha, \qquad K_{ij} = k(x_i, x_j)$$

**Terms:**
- $K$: the **kernel matrix (Gram matrix)**; it holds the kernel value for every pair of points.
- $\alpha$: a coefficient vector of length $n$; the component written in terms of the data points.
- $n\lambda$: an eigenvalue of $K$; $n$ times the variance in feature space.

For the component to have unit length ($v^{\top}v = \alpha^{\top}K\alpha = 1$), $\alpha$ is rescaled so that $\alpha^{\top}\alpha = 1/(n\lambda)$. The coordinate of a new point $x$ on the component is again computed with the kernel alone: $z = v^{\top}\phi(x) = \sum_i \alpha_i\,k(x_i, x)$.

The centring assumption cannot be applied directly in feature space, because we never compute $\phi$. Instead the kernel matrix is centred from both sides: $\tilde K = JKJ$, where $J = I - \frac{1}{n}\mathbf{1}\mathbf{1}^{\top}$ is the centring matrix. This is the same as subtracting each row and column mean of $K$ and adding back the grand mean, and it is identical to the [double centring in MDS](#pca).

### Worked example

In a factory, a sensor's deviations from its target value are measured as $-2, -1, 1, 2$. $\pm 1$ is normal, $\pm 2$ is an alarm. No single threshold separates the two groups, because the alarms are at both ends of the number line. Choose the kernel $k(x, x') = (x\,x')^2$. It corresponds to the transformation $\phi(x) = x^2$, but we will not use $\phi$ in the calculation.

The first row of the kernel matrix is $(16, 4, 4, 16)$ and the second is $(4, 1, 1, 4)$. After double centring every element of the matrix is $\pm 2.25$ and its only non-zero eigenvalue is 9. The eigenvector is $(0.5, -0.5, -0.5, 0.5)$ and the rescaled coefficients are $\alpha = (1, -1, -1, 1)/6$. The coordinates of the points on the component are $\tilde K\alpha = (1.5, -1.5, -1.5, 1.5)$. These are the values of $x^2$ (4, 1, 1, 4) minus their mean of 2.5. The alarms are now on one side and the normal readings on the other, and a single threshold separates them.

### Choosing the kernel and limitations

The most common kernel is the **RBF (Gaussian) kernel**: $k(x, x') = \exp(-\gamma\,\|x - x'\|^2)$. Here $\gamma$ (or the width $\sigma = 1/\sqrt{2\gamma}$) decides at what distance points count as similar. A very small $\gamma$ turns the kernel into an almost flat similarity and the result approaches PCA; a very large $\gamma$ makes every point similar only to itself and the components pick out individual points. A suitable $\gamma$ depends on the scale of the data and is usually chosen by cross-validation on the success of a later task (classification or reconstruction error).

Kernel PCA has two important limitations. The first is cost: building and decomposing the $n \times n$ kernel matrix gets expensive as $n$ grows; with tens of thousands of points the Nyström approximation or random Fourier features are used. The second is the **pre-image problem**: a point in feature space usually has no exact counterpart in the original space, so denoising and reconstructing data with kernel PCA needs an approximate optimisation. Also, the RBF kernel is not designed to "unroll" a curve; the experiments below show it failing on the Swiss roll. Even so, Isomap, LLE and Laplacian eigenmaps can all be written as kernel PCA with a kernel built specially from the data; this link is covered in a later section.

**In short:** kernel PCA performs PCA in the feature space defined by the kernel; since the components are combinations of the data points, the problem becomes an eigenvalue problem of the $n \times n$ kernel matrix, and the choice of kernel and large $n$ are the main difficulties.

## Isomap: geodesic distances and MDS

**Isomap** is a method that approximates the geodesic distances between points by shortest paths on a neighbourhood graph and produces coordinates by applying [classical MDS](#pca) to those distances. The name comes from "isometric mapping": the aim is to carry the distances measured along the surface onto a flat map without distortion.

The method has three steps:

1. **Build the neighbourhood graph:** connect each point to its $k$ nearest neighbours (or to the points within radius $\varepsilon$); the edge weight is the Euclidean distance. Because Euclidean distance is reliable between nearby points, these edges stay on the surface.
2. **Approximate the geodesic distances:** for every pair of points compute the length of the [shortest path](#shortest-path) on the graph (Dijkstra or Floyd-Warshall). The shortest path moves along the surface from edge to edge, so its length approximates the geodesic distance. Bernstein and colleagues (2000) showed that this approximation converges to the true geodesic distance as the sampling gets denser.
3. **Apply classical MDS:** from the squared geodesic distances build $B = -\tfrac{1}{2}J D_G^{(2)} J$ and take the eigenvectors of its $d$ largest eigenvalues, scaled by $\sqrt{\lambda}$, as coordinates.

**Terms:**
- $D_G^{(2)}$: the matrix of squared shortest-path distances on the graph.
- $J$: the centring matrix; it makes $B$ the inner-product matrix of the centred coordinates.
- $d$: the target dimension; the number of large eigenvalues of $B$ also hints at the intrinsic dimension of the data.

### Worked example

Five villages lie on a mountain road: A (0, 0), B (1, 0), C (2, 0), D (2, 1) and E (2, 2). The road turns 90 degrees at C, so the villages form an L. As the crow flies, A and E are $\sqrt{8} \approx 2.83$ km apart, but along the road they are 4 km apart. If each village is linked to its two nearest neighbours the graph is the road itself, and the shortest-path distances are 1 between consecutive villages and 4 between A and E.

Applying classical MDS to these geodesic distances, the only non-zero eigenvalue of $B$ is 10 and the villages get the coordinates $2, 1, 0, -1, -2$: the road has been unrolled onto a line without distortion. Applying MDS to the Euclidean distances of the same villages would give two non-zero eigenvalues (5 and 1.4); showing the L correctly would need two dimensions, and in one dimension A and E would appear 2.83 apart instead of the 4 km along the road. Isomap correctly finds that the intrinsic dimension of the road is one.

### Assumptions, limitations and fixes

Isomap's theoretical guarantee rests on the assumption that the manifold is **isometric** to a **convex** region of $d$-dimensional space, that is, it can be opened onto a flat region without holes and without distorting distances. When this assumption fails, or the graph is built badly, the method gives wrong results.

| Problem | Cause | How to fix it |
|---|---|---|
| **Short circuit** | If $k$ is too large, or the noise is larger than the gap between folds, the graph contains an edge linking two distant parts of the surface; shortest paths jump through it and most geodesic distances break | Decrease $k$, reduce noise, prune overly long edges; compare the result across several values of $k$ |
| **Disconnected graph** | If $k$ is too small or the data has gaps, the graph falls apart and the distance between pieces is undefined | Increase $k$ or embed each piece separately |
| **Holes or a closed manifold** | A ring, a sphere or a surface with a hole cannot be opened onto a convex plane region without distorting distances | Increase the target dimension or use a method that preserves local structure (LLE, UMAP) |
| **Cost** | Shortest paths for all pairs and an $n \times n$ eigenvalue problem are expensive for large $n$ | **Landmark Isomap**: compute distances only to a few hundred chosen "landmark" points |

**In short:** Isomap approximates geodesic distances by shortest paths in the neighbourhood graph and applies classical MDS to them; as long as the surface can be unrolled it preserves global distances, but a badly chosen $k$ can wreck the whole map through a short circuit.

## LLE: locally linear reconstruction

**Locally Linear Embedding (LLE)** is a method that expresses each point as a weighted sum of its neighbours and looks for low-dimensional coordinates in which every point can still be rebuilt from its neighbours with the same weights. The idea behind it is this: because the manifold is locally flat, a point sits on the small flat patch formed by its nearest neighbours and is represented well by a linear combination of them. These weights are local geometric information that does not depend on how the surface is curled.

### Step one: the weights

For each point $x_i$, the weights given to its neighbours come from this constrained problem:

$$\min_{w}\ \Big\|x_i - \sum_{j \in N(i)} w_{ij}\,x_j\Big\|^2 \quad \text{subject to } \sum_{j} w_{ij} = 1$$

**Terms:**
- $N(i)$: the $k$ nearest neighbours of $x_i$; points that are not neighbours get weight zero.
- $w_{ij}$: the share $x_j$ takes in rebuilding $x_i$; it can be negative.
- The sum-to-one constraint: makes the weights independent of shifts of the data.

The reason for the sum constraint matters. If all points are shifted by the same amount ($x \to x + c$), then because the weights sum to 1, $\sum_j w_{ij}(x_j + c) = \sum_j w_{ij}x_j + c$ and the error does not change. Rotation does not change the error at all and scaling only multiplies it by a constant, so the best weights are invariant to rotation, scaling and translation. The weights therefore encode not where the point is in space but its **local geometry** relative to its neighbours.

The problem has a closed-form solution. With the local Gram matrix $G_{jl} = (x_i - x_j)^{\top}(x_i - x_l)$, solve $G\,w = \mathbf{1}$ and divide $w$ so that it sums to 1. If the number of neighbours $k$ is larger than the dimension of the data, $G$ is singular and there are infinitely many solutions; then a small regularisation term is added to the diagonal of $G$ (the `reg` parameter in scikit-learn).

A simple example: on a tram line the stop at km 2 has neighbours at km 1 and km 4. From $w_1 + w_2 = 1$ and $w_1 \cdot 1 + w_2 \cdot 4 = 2$ we get $w_2 = 1/3$ and $w_1 = 2/3$. The stop is rebuilt exactly, taking twice as much from its nearer neighbour. However the line bends, the weights stay the same as long as the stretch between these three stops stays straight.

### Step two: low-dimensional coordinates

The weights are fixed and now the low-dimensional coordinates $y_i$ are sought:

$$\min_{Y}\ \sum_i \Big\|y_i - \sum_j w_{ij}\,y_j\Big\|^2 = \operatorname{tr}\!\left(Y^{\top} M\, Y\right), \qquad M = (I - W)^{\top}(I - W)$$

**Terms:**
- $Y$: the $n \times d$ coordinate matrix; each row is the new coordinate of one point.
- $W$: the weight matrix found in step one.
- $M$: a sparse, symmetric, positive semi-definite matrix.

This expression could be driven to zero by putting all points in the same place, so two constraints are added: the coordinates have mean zero ($\sum_i y_i = 0$) and identity covariance ($\frac{1}{n}Y^{\top}Y = I$). Under these constraints the solution is given by the eigenvectors of the **smallest** eigenvalues of $M$. The smallest eigenvalue is always zero and its eigenvector is constant (it puts every point in the same place), so it is discarded and the next $d$ eigenvectors are taken as coordinates. The result is again an eigenvalue problem as in PCA, but this time it preserves local reconstruction relations rather than global distances.

LLE is fast because $M$ is sparse. On the other hand, when the sampling density varies from region to region or $k$ is badly chosen, it can pile points onto a line or into a few spots. To reduce these problems, **Modified LLE** (several weight vectors per point), **Hessian LLE** (second-derivative information measuring local curvature) and **LTSA** (aligning local tangent spaces) were developed.

**In short:** LLE rebuilds each point from its neighbours with weights that sum to 1; these weights are local geometry unaffected by rotation, scaling and translation, and the low-dimensional coordinates are the smallest eigenvectors of $M = (I-W)^{\top}(I-W)$, the ones that best satisfy the same weights.

## Laplacian eigenmaps

**Laplacian eigenmaps** is a method that wants neighbouring points to land close together in low dimensions too and solves this wish with the eigenvectors of a graph's Laplacian matrix. It rests on the same mathematics as [spectral clustering](#hiyerarsik): spectral clustering runs k-means on these eigenvectors, while Laplacian eigenmaps uses them directly as coordinates.

### Derivation

First the neighbourhood graph is built and the edges are weighted. A common choice is the **heat kernel**: $w_{ij} = \exp(-\|x_i - x_j\|^2 / t)$, with $w_{ij} = 0$ for pairs that are not neighbours. If we look for a single coordinate $y$ in low dimensions, the objective penalises nearby points whose coordinates end up far apart:

$$\frac{1}{2}\sum_{i,j} w_{ij}\,(y_i - y_j)^2 = y^{\top} L\, y, \qquad L = D - W$$

**Terms:**
- $w_{ij}$: the edge weight between $i$ and $j$; large for nearby points.
- $D$: the degree matrix; its diagonal holds each point's weight sum $d_i = \sum_j w_{ij}$.
- $L$: the graph Laplacian.

The equality shows up when the square is expanded: $\sum_{ij} w_{ij}(y_i^2 - 2y_iy_j + y_j^2) = 2\sum_i d_i y_i^2 - 2\sum_{ij} w_{ij}y_iy_j = 2\,y^{\top}(D - W)\,y$. This expression can be made zero by giving every point the same value, so two constraints are added: $y^{\top}Dy = 1$ fixes the scale and $y^{\top}D\mathbf{1} = 0$ rules out the constant solution. Taking the derivative with a Lagrange multiplier and setting it to zero gives a **generalised eigenvalue problem**:

$$L\,y = \lambda\,D\,y$$

- $L = D - W$: the graph Laplacian; $W$: the similarity weights between points, $D$: the degree matrix that holds each point's total weight on its diagonal.
- $y$: the low-dimensional coordinates we look for; $\lambda$: the eigenvalue. A small $\lambda$ means a solution that keeps neighbors close.

The smallest eigenvalue is 0 and its eigenvector is constant; this solution is discarded. The next $d$ eigenvectors give the coordinates. Having the degree matrix in the constraint gives more weight to well-connected points (those in dense regions) and links the method to spectral clustering through the normalised Laplacian $D^{-1/2}LD^{-1/2}$.

### Worked example

In a social network there are Ali, Berk and Ceren: Ali and Berk are friends, Berk and Ceren are friends, and Ali and Ceren do not know each other. The edge weights are 1 and the degrees are $(1, 2, 1)$. The eigenvalues of $Ly = \lambda Dy$ are 0, 1 and 2. The eigenvector of the zero eigenvalue is constant. The eigenvector with eigenvalue 1 is $(0.71, 0, -0.71)$: Ali and Ceren go to the two ends and Berk, the bridge between them, goes in the middle. For this coordinate the objective is $y^{\top}Ly = 0.5 + 0.5 = 1$, the eigenvalue itself: both edges are stretched by 0.71, and this is the smallest total tension achievable under the constraints.

### Theoretical meaning

Belkin and Niyogi (2003) showed that as the sampling gets denser the graph Laplacian converges to the **Laplace-Beltrami operator** on the manifold. The eigenfunctions of this operator are the most smoothly varying functions on the manifold; they resemble the vibration modes of a string or a drumhead. The first eigenfunction is the one that changes most slowly along the surface, and for a curve it sweeps from one end to the other in a single direction. This is why Laplacian eigenmaps can unroll a curve in the right order. Generalising the same idea through heat diffusion gives **diffusion maps**, where the distance between two points is measured by how easily random walks connect them.

This method only pulls neighbours together; the only thing keeping distant points apart is the constraints. It therefore does not preserve global distances and can squeeze many points into a small region. This property matters for the link with t-SNE and UMAP made later on.

**In short:** Laplacian eigenmaps minimises the weighted squared differences between the coordinates of neighbouring points; this objective equals $y^{\top}Ly$ and the solution is the smallest non-zero eigenvectors of $Ly = \lambda Dy$.

## A common frame: all of them are kernel PCA

Ham and colleagues (2004) showed that Isomap, LLE and Laplacian eigenmaps can each be written as kernel PCA with a special kernel matrix built from the data. This viewpoint explains why all of them reduce to an eigenvalue problem and why the difference between them lies only in how similarity is defined.

| Method | Kernel matrix it uses | What it tries to preserve |
|---|---|---|
| PCA | Linear kernel $K = XX^{\top}$ (on centred data) | Euclidean distances and variance |
| Classical MDS | $K = -\tfrac{1}{2}JD^{(2)}J$ (from Euclidean distances) | Euclidean distances |
| Isomap | $K = -\tfrac{1}{2}JD_G^{(2)}J$ (from graph distances) | Geodesic distances |
| LLE | $K = \lambda_{\max}I - M$ | Local reconstruction weights |
| Laplacian eigenmaps | The pseudo-inverse $L^{+}$ of $L$ | Closeness of neighbours (commute time on the graph) |

The last column shows the two ends of the family. PCA, MDS and Isomap try to preserve the distances between all pairs of points; they therefore preserve **global structure** (the relative position of distant clusters) well but can flatten local detail. LLE and Laplacian eigenmaps look only at neighbourhoods; they preserve **local structure** but say nothing about the distances between far-apart points.

**In short:** all spectral manifold methods are kernel PCA with a different kernel; distance-based kernels preserve global structure, neighbourhood-based kernels preserve local structure.

## t-SNE: matching neighbourhood probabilities

**t-SNE (t-distributed Stochastic Neighbor Embedding)** is a visualisation method that turns the question "are these two points neighbours?" into a probability for every pair of points in the high-dimensional space, and looks for positions in two dimensions that produce similar probabilities by minimising the KL divergence. It was proposed by van der Maaten and Hinton (2008) to fix two weaknesses of the older SNE method. Unlike the spectral methods it does not solve an eigenvalue problem; it moves the points step by step with gradient descent.

### Neighbourhood probabilities in high dimensions

A Gaussian is placed around each point $x_i$ and the probability that $x_j$ is picked as a neighbour of $x_i$ is defined as:

$$p_{j\mid i} = \frac{\exp\!\left(-\|x_i - x_j\|^2 / 2\sigma_i^2\right)}{\sum_{k \ne i}\exp\!\left(-\|x_i - x_k\|^2 / 2\sigma_i^2\right)}$$

**Terms:**
- $p_{j\mid i}$: the probability that $x_i$ would pick $x_j$ if it chose its neighbours at random according to distance; large for nearby points.
- $\sigma_i$: a width specific to $x_i$; chosen small in dense regions and large in sparse ones.

Choosing a separate $\sigma_i$ for each point lets points in regions of different density see a similar number of neighbours. This number is set by a single parameter called **perplexity**. With the entropy of the neighbourhood distribution $H_i = -\sum_j p_{j\mid i}\log_2 p_{j\mid i}$, the perplexity is $2^{H_i}$ and shows how many neighbours the distribution behaves as if it were spread evenly over, that is, the **effective number of neighbours**. For each point, $\sigma_i$ is adjusted by binary search until the perplexity equals the requested value.

In a music app, suppose a song's distances in audio-feature space to its three nearest songs are 1, 2 and 3. With $\sigma = 1$ the probabilities are 0.806, 0.180 and 0.015; the entropy is 0.79 bits and the perplexity 1.72: the song effectively sees only its nearest neighbour. With $\sigma = 2$ the probabilities spread to 0.487, 0.334 and 0.179 and the perplexity rises to 2.79. When perplexity 30 is requested, $\sigma_i$ is enlarged until about 30 neighbours get a meaningful probability.

The conditional probabilities are not symmetric ($p_{j\mid i} \ne p_{i\mid j}$), so t-SNE uses a symmetric joint probability: $p_{ij} = (p_{j\mid i} + p_{i\mid j}) / 2n$. This definition makes sure that even a distant outlier gets a total probability of at least $1/2n$, so it is attached somewhere on the map.

### Student-t in two dimensions and the crowding problem

For the two-dimensional positions $y_i$ similar probabilities are defined with a **Student-t distribution with one degree of freedom (Cauchy)** instead of a Gaussian:

$$q_{ij} = \frac{\left(1 + \|y_i - y_j\|^2\right)^{-1}}{\sum_{k \ne l}\left(1 + \|y_k - y_l\|^2\right)^{-1}}$$

**Terms:**
- $q_{ij}$: the probability that $y_i$ and $y_j$ count as neighbours on the two-dimensional map.
- $(1 + d^2)^{-1}$: the Student-t kernel; it decays with distance far more slowly than a Gaussian (a heavy tail).

The reason for the heavy tail is the **crowding problem**. In a ten-dimensional space a point can have eleven neighbours all at the same distance from each other; in two dimensions at most three points can be mutually equidistant. In high dimensions there are very many "medium-distance" points and in two dimensions there is not enough room for them. With a Gaussian these points would be squeezed into the middle of the map and the clusters would mix. The Student-t kernel allows medium-distance points to be placed farther apart in two dimensions. At distance 1 the Student-t value is 0.82 times the Gaussian, at distance 2 it is 1.48 times, at 3 it is 9 times and at 5 about 10 000 times. This is why t-SNE maps have wide gaps between clusters.

### The objective and why it preserves local structure

The positions are chosen to minimise the [KL divergence](#bilgi-teorisi) between the two probability distributions:

$$C = \mathrm{KL}(P\,\|\,Q) = \sum_{i \ne j} p_{ij}\,\log\frac{p_{ij}}{q_{ij}}$$

KL divergence is not symmetric, and this asymmetry shapes t-SNE's character. If two points that are neighbours in high dimensions ($p_{ij}$ large) are placed far apart on the map ($q_{ij}$ small), the penalty is large: for $p = 0.5$, $q = 0.05$ the term is $0.5\ln 10 \approx 1.15$. Conversely, if two points that are not neighbours ($p = 0.05$) are placed close together on the map ($q = 0.5$), the term is $0.05\ln 0.1 \approx -0.12$, and there is almost no penalty. As a result t-SNE works very hard to keep neighbours together but cares little about how far apart distant points end up. Local structure is preserved, while global structure is largely left to the starting point and to chance.

### The gradient: attraction and repulsion

Computing the derivative of $C$ with respect to $y_i$ by the chain rule gives a simple form:

$$\frac{\partial C}{\partial y_i} = 4\sum_{j}\left(p_{ij} - q_{ij}\right)\left(1 + \|y_i - y_j\|^2\right)^{-1}\left(y_i - y_j\right)$$

**Terms:**
- $p_{ij} - q_{ij}$: if positive, $j$ pulls $y_i$ towards itself (it is farther away on the map than it should be); if negative, it pushes it away.
- $(1 + \|y_i - y_j\|^2)^{-1}$: the factor that makes the effect fade with distance.
- $y_i - y_j$: the direction of the force; along the line joining the two points.

This expression can be read like a physical system: between every pair of points there is a spring whose tension is proportional to the probability difference. For example, if $p_{ij} = 0.02$, $q_{ij} = 0.005$ and the distance on the map is 2, the term is $4 \times 0.015 \times 0.2 \times 2 = 0.024$ and gradient descent pulls $y_i$ towards $y_j$. The sum can be split into an **attraction** term weighted by $p_{ij}$ and a **repulsion** term weighted by $q_{ij}$; since the repulsion involves every pair, the computation is $O(n^2)$. The **Barnes-Hut** approximation treats groups of distant points as a single mass and brings this down to $O(n\log n)$; FIt-SNE uses interpolation to get almost linear time.

### Optimisation details and pitfalls in reading the map

In the first 250 steps of the optimisation all $p_{ij}$ values are multiplied by a factor such as 12. This is called **early exaggeration**: the attractive forces get stronger, clusters first gather into tight groups and then move apart. Linderman and Steinerberger (2019) showed that in this phase t-SNE behaves like power iteration on the graph Laplacian, that is, it approaches spectral clustering. For the learning rate the current advice is around $n/12$ (Belkina and colleagues, 2019); a fixed value of 200 falls short on large data.

When reading t-SNE maps keep these points in mind:

- **Cluster sizes mean nothing.** Because $\sigma_i$ is chosen separately for each point, dense and sparse clusters come out at similar sizes. In the experiment below a cluster five times wider appears on the map the same size as the others.
- **Distances between clusters are not reliable.** The layout of distant points is set by weak forces; two clusters at four times the distance can appear equally far apart.
- **The starting point decides the global order.** Initialising with PCA instead of at random preserves the relative layout of clusters much better (Kobak and Linderman, 2021). This has been the scikit-learn default since version 1.2.
- **New points cannot be added directly.** t-SNE does not learn a transformation; a new point requires recomputing the whole map or using approximate methods (openTSNE). For this reason t-SNE output should not be used as model input.
- **Perplexity changes the result.** Very small perplexity can produce spurious small clusters, very large perplexity can merge clusters; several values should be tried.

**In short:** t-SNE matches Gaussian neighbourhood probabilities in high dimensions with Student-t probabilities in two dimensions through the KL divergence; the asymmetry of KL keeps neighbours together and the heavy tail pushes clusters apart, but cluster sizes and distances between clusters should not be interpreted.

## UMAP

**UMAP (Uniform Manifold Approximation and Projection)** is a method that builds from the data a neighbourhood graph weighted according to each point's own local scale, and searches for low-dimensional positions that produce a similar graph by minimising a cross-entropy loss. It was proposed by McInnes, Healy and Melville (2018) and takes its theoretical frame from Riemannian geometry and algebraic topology (fuzzy simplicial sets). In practice it produces maps similar to t-SNE, but it is faster and can transform new points.

### The weighted graph in high dimensions

UMAP's basic assumption is that the data is **uniformly** distributed on the manifold. Real data is not, so UMAP rescales distance locally around each point, so that each point's $k$ neighbours appear at the same "unit distance" on its own scale. The weights for the $k$ neighbours of $x_i$ are defined as:

$$w_{ij} = \exp\!\left(-\frac{\max(0,\ d(x_i, x_j) - \rho_i)}{\sigma_i}\right), \qquad \sum_{j=1}^{k} w_{ij} = \log_2 k$$

**Terms:**
- $\rho_i$: the distance from $x_i$ to its nearest neighbour; subtracting it means every point is linked to at least one neighbour with weight 1 and no point is left alone.
- $\sigma_i$: the scale found by binary search so that the weights sum to $\log_2 k$; the counterpart of $\sigma_i$ in t-SNE.
- $k$: the `n_neighbors` parameter; it plays a role similar to perplexity in t-SNE.

On an e-commerce site, suppose a product's distances to its three nearest products are 1, 2 and 3 ($k = 3$, target sum $\log_2 3 = 1.585$). $\rho = 1$. The scale that makes the sum hit the target is $\sigma \approx 1.13$, and the weights come out as 1, 0.41 and 0.17. The nearest neighbour always gets full weight and the others decrease with distance.

These weights are not symmetric either. UMAP combines them by a **fuzzy union**: $w_{ij}^{\text{sym}} = w_{ij} + w_{ji} - w_{ij}w_{ji}$. This is the probability of the event "at least one of them counts the other as a neighbour". For example the weights 0.8 and 0.5 give $0.8 + 0.5 - 0.4 = 0.9$. Unlike the averaging in t-SNE, even a strong one-way neighbourhood creates a strong edge.

### Low-dimensional similarity and the loss function

In low dimensions the similarity between two points is defined by a stretched version of t-SNE's Student-t kernel and is not normalised:

$$v_{ij} = \frac{1}{1 + a\,\|y_i - y_j\|^{2b}}$$

**Terms:**
- $a$, $b$: constants found by curve fitting from the `min_dist` parameter; for `min_dist` = 0.1, $a \approx 1.58$, $b \approx 0.90$; for `min_dist` = 0.5, $a \approx 0.58$, $b \approx 1.33$.
- `min_dist`: sets how close points may get to each other on the map; a small value gives tight clusters, a large one a more spread-out view.

With $a = b = 1$, $v_{ij}$ is exactly t-SNE's unnormalised kernel. The positions are chosen to minimise the **cross-entropy** between the two weighted graphs:

$$C = \sum_{i \ne j}\left[\,w_{ij}\log\frac{w_{ij}}{v_{ij}} + (1 - w_{ij})\log\frac{1 - w_{ij}}{1 - v_{ij}}\,\right]$$

**Terms:**
- First term: the **attraction** term, which forces pairs that are neighbours in high dimensions ($w_{ij}$ large) to stay close in low dimensions; it has the same form as t-SNE's KL.
- Second term: the **repulsion** term, which forces pairs that are not neighbours in high dimensions ($w_{ij}$ small) to stay apart in low dimensions; t-SNE has no explicit term like this.

Having an explicit repulsion term gives UMAP the potential to preserve global structure better. But because this term involves every pair of points it is not computed directly; at each step a few random "negative samples" are drawn (**negative sampling**) and the loss is reduced by stochastic gradient descent. UMAP also starts the optimisation from the eigenvectors of the graph Laplacian, that is, from the Laplacian eigenmaps result (**spectral initialisation**). This start places a large part of the global order from the outset.

### How UMAP differs from t-SNE

| Topic | t-SNE | UMAP |
|---|---|---|
| High-dimensional similarity | Gaussian, $\sigma_i$ tuned by perplexity, normalised probability | Exponential weight with local scale ($\rho_i$, $\sigma_i$), not normalised |
| Symmetrisation | Average: $(p_{j\mid i} + p_{i\mid j})/2n$ | Fuzzy union: $a + b - ab$ |
| Low-dimensional similarity | Student-t, normalised | Stretched Student-t ($a$, $b$), not normalised |
| Loss | KL divergence (repulsion is implicit, via normalisation) | Cross-entropy (explicit repulsion term) |
| Optimisation | Full gradient, Barnes-Hut or FIt-SNE | Stochastic gradient with negative sampling |
| Initialisation | PCA (current advice) or random | Spectral (Laplacian eigenmaps) |
| New points | Not directly | Yes, with `transform` |
| Speed | Slow on large data | Usually faster |

UMAP's theoretical description and its behaviour in practice do not match completely. Damrich and Hamprecht (2021) showed that, because of negative sampling, UMAP actually minimises a different effective loss rather than the one written down. Böhm, Berens and Kobak (2022) showed that UMAP maps look very much like a t-SNE whose attractive forces are exaggerated about fourfold. So UMAP's tendency to show tighter clusters comes more from this effective balance of attraction and repulsion than from the topological theory.

**In short:** UMAP builds a graph weighted by each point's own local scale, symmetrises it by a fuzzy union, and looks for positions that produce a similar graph in low dimensions using a cross-entropy with explicit attraction and repulsion terms; in practice it is close to t-SNE but faster and able to transform new points.

## Local and global structure: how the methods connect

**Local structure** is who each point's nearest neighbours are; **global structure** is the relative position, size and separation of distant points and clusters. No two-dimensional map can fully preserve both for high-dimensional data, because the crowding problem leaves too little room. Each method makes a trade-off between them.

Neighbour embedding methods can be placed on a single axis, which Böhm, Berens and Kobak (2022) call the **attraction-repulsion spectrum**. Multiply t-SNE's attractive forces by a factor $\rho$: $\rho = 1$ is standard t-SNE and shows clusters in the most detail; $\rho \approx 4$ produces UMAP-like maps; as $\rho$ grows very large the effect of repulsion disappears and the result converges to Laplacian eigenmaps. At one end of the spectrum local detail (fine sub-clusters) stands out, at the other continuity and global order (developmental paths, transitions).

| Method | Structure it tries to preserve | How it is solved | New points | Main parameter |
|---|---|---|---|---|
| PCA | Global: variance, Euclidean distances | Eigenvalues | Yes | Number of components |
| Kernel PCA | Depends on the kernel | Eigenvalues ($n \times n$) | Yes | Kernel, $\gamma$ |
| Isomap | Global: geodesic distances | Shortest paths + eigenvalues | Approximate | $k$ |
| LLE | Local: reconstruction weights | Sparse eigenvalues | Approximate | $k$, regularisation |
| Laplacian eigenmaps | Local: closeness of neighbours | Sparse generalised eigenvalues | Approximate | $k$, heat kernel |
| t-SNE | Local: neighbourhood probabilities | Gradient descent | No | Perplexity, initialisation |
| UMAP | Local, partly global | Stochastic gradient | Yes | `n_neighbors`, `min_dist` |

Two practical rules follow from this table. First, if you want to interpret the size of a cluster or the distance between two clusters on the map, look at a distance-preserving method such as PCA, MDS or Isomap; with t-SNE and UMAP trust only the answer to "which points belong together". Second, always compare a method's result with a second method and several parameter values; a structure that appears only under one setting may come from the method rather than the data.

**In short:** the methods make different trade-offs between local and global structure; distance-based spectral methods preserve global order, neighbourhood-based methods preserve local clusters, and t-SNE, UMAP and Laplacian eigenmaps are different points on a single attraction-repulsion spectrum.

## Where do sources disagree?

| Topic | Difference | What to do |
|---|---|---|
| Meaning of perplexity | Some explanations give perplexity directly as "the number of neighbours"; it is really the effective number of neighbours derived from entropy, and the probabilities spread over more points in small shares | Think of it roughly as a neighbour count, but try several values between 5 and 50 |
| Does t-SNE preserve global structure? | Early sources and popular articles (Wattenberg and colleagues, 2016) stress that it does not; Kobak and Linderman (2021) show that with PCA initialisation the order between clusters is largely preserved | Initialise with PCA; still do not interpret distances between clusters quantitatively |
| Does UMAP preserve global structure better? | The UMAP paper presents this as an important advantage; later work shows that the difference comes largely from initialisation and that t-SNE with the same start gives similar results | Compare the two methods with the same initialisation; do not credit the advantage to the method itself |
| Form of the Laplacian | The original Laplacian eigenmaps paper uses the generalised problem ($Ly = \lambda Dy$), some libraries the normalised symmetric Laplacian, some lecture notes the unnormalised $L$ | Prefer the normalised form when density varies; check which one is used when comparing sources |
| The graph in Isomap | The original paper proposes both a $k$-nearest-neighbour and an $\varepsilon$-radius graph; libraries mostly implement only $k$ neighbours | $k$ neighbours is more stable when density varies; take disconnected-graph warnings seriously |
| The "trustworthiness" measure | Venna and Kaski's definition penalises points that wrongly become neighbours on the map; some sources present it alone as "map quality" | Also report a global measure (distance correlation) and the success of a task |

**In short:** the meaning of perplexity, how far t-SNE and UMAP preserve global structure and the form of the Laplacian are described differently from source to source; most of the disagreements are explained by the choice of initialisation and of the measure.

## Simulation: unrolling a curved line

The points in the simulation lie on a one-dimensional curve folded in the plane; their colours show where they are along the curve. The method you choose gives each point a single number, and the lower chart shows how well that number agrees with the true position. With Isomap and Laplacian eigenmaps the neighbourhood graph is drawn too; faulty edges linking distant parts of the curve are marked in red.

<!-- sim -->

A few things worth trying:

- **Spiral, Isomap, $k = 5$:** the graph links only points that are neighbours along the curve, there is no short circuit and the rank correlation is 1.00. Choosing PCA on the same data drops the correlation to 0.21: the outer and inner parts of the spiral fold onto the same coordinates, even though PC1 appears to explain 56% of the variance.
- **Spiral, Isomap, raise $k$ to 8 and 12:** at $k = 8$ two to four red edges appear between the folds and the correlation falls to about 0.83; at $k = 12$ there are more than twenty short circuits and the correlation varies between 0.06 and 0.57 depending on the seed. A single wrong edge can change all the shortest paths.
- **Horseshoe and wave, PCA:** the wave keeps moving in the same direction along the horizontal axis, so PCA keeps the order perfectly (1.00). The horseshoe turns back, so its two ends fold onto the same coordinate (0.86); Isomap and Laplacian eigenmaps give 1.00 here.
- **Raise the noise to 0.06:** even at $k = 5$ some seeds produce a short circuit or a disconnected graph and the correlation falls to 0.6–0.8. As the noise approaches the gap between the folds, local neighbourhoods become unreliable.
- **Spiral with a gap:** at $k = 4$ the graph splits into two pieces and the smaller piece is left out; at $k = 10$ the pieces join, but at the same time seven to eleven short circuits form and the correlation drops to about 0.7. With gaps in the data, choosing $k$ is a balance between two dangers.
- **Closed ring:** no method manages to lay the ring out in one dimension; the correlation stays between 0.5 and 0.75. A ring has no ends and cannot be opened onto a line without cutting it. This is a consequence of the topology of the data, not of the method.
- **Kernel PCA:** on the spiral the correlation stays between 0.1 and 0.4 whatever $\sigma$ is set to. The RBF kernel measures closeness but does not know the order along the curve; this is where graph-based methods gain their advantage.

**In short:** graph-based methods unroll the curve as long as the neighbourhood graph is built correctly; the short circuits that appear as $k$ or the noise grows break the result, and topologies like a closed ring cannot be opened into one dimension by any method.

## In Python

We ran six experiments: whether seven methods can unroll a Swiss roll, measuring local and global structure separately on handwritten digits, the effect of the starting point in t-SNE and UMAP, whether t-SNE preserves cluster sizes and distances between clusters, the effect of the number of neighbours on short circuits in Isomap, and the sensitivity of kernel PCA to $\gamma$ on two nested rings. UMAP needs the `umap-learn` package.

```python
import numpy as np, pandas as pd, warnings
warnings.filterwarnings("ignore")
from sklearn.datasets import make_swiss_roll, load_digits, make_circles
from sklearn.decomposition import PCA, KernelPCA
from sklearn.manifold import (Isomap, LocallyLinearEmbedding, SpectralEmbedding,
                              TSNE, trustworthiness)
from sklearn.neighbors import KNeighborsClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score
from scipy.stats import spearmanr
from scipy.spatial.distance import pdist
import umap  # pip install umap-learn

def methods():
    return {
        "PCA": PCA(2),
        "Kernel PCA (RBF)": KernelPCA(2, kernel="rbf", gamma=0.01),
        "Isomap": Isomap(n_neighbors=10, n_components=2),
        "LLE": LocallyLinearEmbedding(n_neighbors=12, n_components=2, random_state=0),
        "Laplacian eigenmaps": SpectralEmbedding(2, n_neighbors=10, random_state=0),
        "t-SNE": TSNE(2, perplexity=30, random_state=0),
        "UMAP": umap.UMAP(n_neighbors=15, random_state=0),
    }

# 1) Swiss roll: a 2-D surface rolled up in 3-D; t is the position along the surface
X, t = make_swiss_roll(n_samples=1500, noise=0.05, random_state=0)
rows = []
for name, m in methods().items():
    Y = m.fit_transform(X)
    rho = max(abs(spearmanr(Y[:, j], t)[0]) for j in range(2))
    rows.append([name, round(rho, 2), round(trustworthiness(X, Y, n_neighbors=10), 3)])
print("1) Swiss roll")
print(pd.DataFrame(rows, columns=["method", "|ρ| (with t)", "trustworthiness"]).to_string(index=False))

# 2) Handwritten digits (64 dimensions): local and global structure
Xd, yd = load_digits(return_X_y=True)
centre = np.array([Xd[yd == c].mean(0) for c in range(10)])
rng = np.random.default_rng(0); smp = rng.choice(len(Xd), 400, replace=False)
rows = []
for name, m in methods().items():
    if name == "Kernel PCA (RBF)": m.set_params(gamma=1e-3)
    Y = m.fit_transform(Xd)
    knn = cross_val_score(KNeighborsClassifier(5), Y, yd, cv=5).mean()
    m2 = np.array([Y[yd == c].mean(0) for c in range(10)])
    rows.append([name, round(trustworthiness(Xd, Y, n_neighbors=10), 3), round(knn, 3),
                  round(spearmanr(pdist(centre), pdist(m2))[0], 2),
                  round(spearmanr(pdist(Xd[smp]), pdist(Y[smp]))[0], 2)])
print("\n2) Digits: local measures (first two) and global measures (last two)")
print(pd.DataFrame(rows, columns=["method", "trustworthiness", "2-D kNN accuracy",
                                   "centre distances ρ", "all distances ρ"]).to_string(index=False))

# 3) Effect of the starting point: is the ranking of distances between cluster centres kept?
def centre_rho(Y):
    return spearmanr(pdist(centre), pdist(np.array([Y[yd == c].mean(0) for c in range(10)])))[0]
rows = []
for s in range(3):
    rows.append([s,
        round(centre_rho(TSNE(2, init="pca", random_state=s).fit_transform(Xd)), 2),
        round(centre_rho(TSNE(2, init="random", random_state=s).fit_transform(Xd)), 2),
        round(centre_rho(umap.UMAP(init="spectral", random_state=s).fit_transform(Xd)), 2),
        round(centre_rho(umap.UMAP(init="random", random_state=s).fit_transform(Xd)), 2)])
print("\n3) Starting point and global structure (centre distances ρ)")
print(pd.DataFrame(rows, columns=["seed", "t-SNE pca", "t-SNE random",
                                   "UMAP spectral", "UMAP random"]).to_string(index=False))

# 4) Does t-SNE keep cluster sizes and distances between clusters?
rng = np.random.default_rng(1)
A = rng.normal(0, 1, (200, 10))                      # narrow cluster
B = rng.normal(0, 5, (200, 10)); B[:, 0] += 60       # 5 times wider, 60 units from A
Cc = rng.normal(0, 1, (200, 10)); Cc[:, 0] -= 15     # narrow, 15 units from A
Z = np.vstack([A, B, Cc]); g = np.repeat([0, 1, 2], 200)
def ratios(Y):
    spread = [np.sqrt(((Y[g == k] - Y[g == k].mean(0)) ** 2).sum(1).mean()) for k in range(3)]
    m = [Y[g == k].mean(0) for k in range(3)]
    return round(spread[1] / spread[0], 2), round(np.linalg.norm(m[0] - m[1]) / np.linalg.norm(m[0] - m[2]), 2)
rows = [["original 10 dimensions", *ratios(Z)]]
for p in [5, 30, 100]:
    rows.append([f"t-SNE perplexity={p}", *ratios(TSNE(2, perplexity=p, random_state=0).fit_transform(Z))])
print("\n4) Spread ratio B/A and distance ratio AB/AC")
print(pd.DataFrame(rows, columns=["data", "spread B/A", "distance AB/AC"]).to_string(index=False))

# 5) Number of neighbours and short circuits in Isomap
Xs, ts = make_swiss_roll(1000, noise=0.3, random_state=0)
rows = []
for k in [4, 6, 10, 20, 40]:
    Y = Isomap(n_neighbors=k, n_components=2).fit_transform(Xs)
    rows.append([k, round(max(abs(spearmanr(Y[:, j], ts)[0]) for j in range(2)), 2)])
print("\n5) Isomap: number of neighbours and unrolling")
print(pd.DataFrame(rows, columns=["n_neighbors", "|ρ| (with t)"]).to_string(index=False))

# 6) Kernel PCA: two nested rings; can one component separate the classes?
Xc, yc = make_circles(600, factor=0.35, noise=0.06, random_state=0)
rows = []
for name, m in [("PCA", PCA(1)), ("Kernel PCA γ=1", KernelPCA(1, kernel="rbf", gamma=1)),
              ("Kernel PCA γ=5", KernelPCA(1, kernel="rbf", gamma=5)),
              ("Kernel PCA γ=50", KernelPCA(1, kernel="rbf", gamma=50))]:
    Z1 = m.fit_transform(Xc)
    rows.append([name, round(cross_val_score(LogisticRegression(), Z1, yc, cv=5).mean(), 3)])
print("\n6) Rings: logistic regression accuracy on the first component")
print(pd.DataFrame(rows, columns=["transform", "accuracy"]).to_string(index=False))
```

Output:

```
1) Swiss roll
             method  |ρ| (with t)  trustworthiness
                PCA          0.21            0.975
   Kernel PCA (RBF)          0.15            0.864
             Isomap          1.00            0.999
                LLE          1.00            0.997
Laplacian eigenmaps          1.00            0.904
              t-SNE          0.84            1.000
               UMAP          0.95            0.999

2) Digits: local measures (first two) and global measures (last two)
             method  trustworthiness  2-D kNN accuracy  centre distances ρ  all distances ρ
                PCA            0.830             0.603                0.81             0.61
   Kernel PCA (RBF)            0.821             0.628                0.75             0.42
             Isomap            0.837             0.705                0.69             0.53
                LLE            0.913             0.855                0.56             0.38
Laplacian eigenmaps            0.927             0.913                0.50             0.34
              t-SNE            0.993             0.976                0.82             0.55
               UMAP            0.989             0.977                0.58             0.41

3) Starting point and global structure (centre distances ρ)
 seed  t-SNE pca  t-SNE random  UMAP spectral  UMAP random
    0       0.82          0.75           0.58         0.53
    1       0.82          0.76           0.56         0.55
    2       0.82          0.72           0.59         0.50

4) Spread ratio B/A and distance ratio AB/AC
                  data  spread B/A  distance AB/AC
original 10 dimensions        4.96            3.99
    t-SNE perplexity=5        1.00            1.02
   t-SNE perplexity=30        1.01            1.01
  t-SNE perplexity=100        1.00            0.95

5) Isomap: number of neighbours and unrolling
 n_neighbors  |ρ| (with t)
           4          1.00
           6          1.00
          10          1.00
          20          0.22
          40          0.20

6) Rings: logistic regression accuracy on the first component
      transform  accuracy
            PCA     0.485
 Kernel PCA γ=1     0.490
 Kernel PCA γ=5     1.000
Kernel PCA γ=50     0.680
```

What the results show:

- **Swiss roll:** Isomap, LLE and Laplacian eigenmaps unroll the surface completely (rank correlation 1.00). PCA and RBF kernel PCA lay the layers of the roll on top of each other (0.21 and 0.15). t-SNE gets the highest trustworthiness (1.000) but its correlation stays at 0.84: it splits the surface into a few pieces and shows each piece correctly on its own. Trustworthiness measures whether the neighbours on the map are true neighbours, so it cannot catch this splitting; it is a local measure.
- **Digits, local measures:** t-SNE and UMAP are clearly ahead: a classifier looking at the 5 nearest neighbours on the two-dimensional map reaches 97.6–97.7% accuracy; with PCA it is 60.3%. Laplacian eigenmaps (91.3%) and LLE (85.5%) also preserve local structure well.
- **Digits, global measures:** PCA best preserves the ranking of distances between all pairs of points (0.61). The ranking of distances between cluster centres is preserved about equally by PCA (0.81) and PCA-initialised t-SNE (0.82); Laplacian eigenmaps (0.50) and UMAP (0.58) are weaker. So the verdict "t-SNE does not preserve global structure at all" is too harsh when the starting point is chosen well.
- **Starting point:** in t-SNE, PCA initialisation gives 0.82 on all three seeds while random initialisation drops to 0.72–0.76; in UMAP, spectral initialisation gives 0.56–0.59 and random 0.50–0.55. Global order comes largely from the start.
- **Cluster size and distance:** in the original data cluster B is 4.96 times wider than A and the A–B distance is 3.99 times the A–C distance. On the t-SNE map, whether perplexity is 5, 30 or 100, both ratios come out close to 1. The clusters look equally large and equally far apart; neither piece of information can be read from the map.
- **Isomap and short circuits:** on the noisy Swiss roll the surface unrolls for $k \le 10$ (1.00), and at $k = 20$ the correlation suddenly falls to 0.22. The result does not degrade gradually; it collapses with the first short-circuit edge, so $k$ should be tried with several values.
- **Kernel PCA:** on the nested rings the first PCA component cannot separate the classes (48.5%). With the RBF kernel at $\gamma = 5$ the first component separates them perfectly (100%), but at $\gamma = 1$ (49%) and $\gamma = 50$ (68%) the success drops. The power of kernel PCA depends on the right kernel width.

**In short:** graph-based spectral methods lead at unrolling curves, t-SNE and UMAP at preserving local neighbourhoods; PCA is still a reliable reference for global distances, and the cluster sizes and distances on a t-SNE map should not be interpreted.

## Common problems and how to fix them

**Unexpected clusters appear on the map.** t-SNE and UMAP can create clusters out of noise, especially when perplexity or `n_neighbors` is small. Change the parameter over several values, rerun with different seeds and check the clusters in the original space with a clustering method or known labels. A cluster that appears under only one setting most likely comes from the method.

**Someone wants to interpret cluster sizes or the distance between clusters.** t-SNE and UMAP do not preserve this information. For cluster size compute the within-cluster variance in the original space; for relations between clusters use centre distances in the original space, PCA or MDS.

**Isomap or Laplacian eigenmaps gives a strange, folded result.** The neighbourhood graph probably has a short circuit or is disconnected. Compare the result while decreasing and increasing the number of neighbours, check the number of connected pieces of the graph and prune very long edges. If there is a lot of noise, reducing to 30–50 dimensions with PCA first cuts the noise.

**LLE piles points onto a line or into a few spots.** If the number of neighbours exceeds the dimension the local Gram matrix is singular; increase the regularisation parameter or use Modified LLE. If the sampling density varies a lot, Hessian LLE or LTSA is more stable.

**The method is too slow.** Isomap, kernel PCA and exact t-SNE scale with $n^2$. First reduce to about 50 dimensions with PCA, use Barnes-Hut or FIt-SNE (openTSNE) for t-SNE, prefer UMAP on large data, and use the landmark version of Isomap.

**New data needs to be placed on the map.** t-SNE does not learn a transformation. Use UMAP's `transform` method, kernel PCA or a parametric method (parametric UMAP, an autoencoder). If the manifold output will be a model's input, learn the transformation on the training data only; otherwise there is [data leakage](#leakage).

**Unscaled features dominate the map.** Every method relies on distance; a feature with large numbers decides the neighbourhoods on its own. Standardise the features or choose a distance suited to the data (cosine for text, Gower for categorical data).

**In short:** test the stability of the result by changing the parameters and the seed, check the neighbourhood graph, answer questions about size and distance in the original space, and choose a method that learns a transformation if new points are needed.

## Test yourself

<details><summary>1. Two stops face each other on a ring road with a 6 km circumference. What are the Euclidean and geodesic distances? Which one does Isomap find the distance between these stops to be close to?</summary>

The Euclidean distance is the diameter: $6/\pi \approx 1.91$ km. The geodesic distance is half the circumference, 3 km. If the neighbourhood graph is built correctly along the ring, Isomap finds a value close to 3 km; but because a ring cannot be opened into one dimension, a two-dimensional embedding is needed.
</details>

<details><summary>2. Explain why in kernel PCA the components are linear combinations of the images of the data points in feature space.</summary>

Since $Cv = \lambda v$ and $C = \frac{1}{n}\sum_i \phi(x_i)\phi(x_i)^{\top}$, we can write $v = \frac{1}{n\lambda}\sum_i \phi(x_i)\,(\phi(x_i)^{\top}v)$. The right-hand side is a weighted sum of the $\phi(x_i)$; the coefficients are $\alpha_i = \phi(x_i)^{\top}v/(n\lambda)$. This is what allows the problem to be written with inner products alone, that is, with the kernel matrix.
</details>

<details><summary>3. In LLE a point at position 4 (one dimension) has neighbours at 3 and 7. What are the weights?</summary>

$w_1 + w_2 = 1$ and $3w_1 + 7w_2 = 4$. From the first, $w_1 = 1 - w_2$; substituting gives $3 + 4w_2 = 4$, so $w_2 = 0.25$ and $w_1 = 0.75$.
</details>

<details><summary>4. In Laplacian eigenmaps, if $\tfrac{1}{2}\sum_{ij} w_{ij}(y_i - y_j)^2$ is left unconstrained, what is its smallest value and why is that useless?</summary>

If every $y_i$ is set to the same value or to zero, the expression is 0. That solution piles all points into one place. The constraint $y^{\top}Dy = 1$ rules out the trivial scale and $y^{\top}D\mathbf{1} = 0$ rules out the constant solution, so the first meaningful coordinate is the eigenvector of the smallest non-zero eigenvalue.
</details>

<details><summary>5. If a point's neighbourhood probabilities are 0.5, 0.25 and 0.25, what is the perplexity?</summary>

The entropy is $-(0.5\log_2 0.5 + 2 \times 0.25\log_2 0.25) = 0.5 + 1 = 1.5$ bits; the perplexity is $2^{1.5} \approx 2.83$. The point effectively sees about three neighbours.
</details>

<details><summary>6. On a t-SNE map cluster A looks twice as large as cluster B. Does this mean A is wider in the original space?</summary>

No. Because $\sigma_i$ is chosen separately for each point according to the perplexity, t-SNE brings dense and sparse clusters to similar sizes; in the experiment above a cluster five times wider came out the same size on the map. Measure cluster width in the original space with the within-cluster variance.
</details>

<details><summary>7. In UMAP a point's distances to its three neighbours are 2, 3 and 5. With $\sigma = 1$, what are the weights, and does the total fall above or below the target ($\log_2 3 \approx 1.585$)? Which way should $\sigma$ be adjusted?</summary>

$\rho = 2$. The weights are $e^{0} = 1$, $e^{-1} \approx 0.368$ and $e^{-3} \approx 0.050$; the total of 1.418 falls below the target. To make the weights larger $\sigma$ must be increased; binary search finds $\sigma \approx 1.35$ and the weights become 1, 0.48 and 0.11.
</details>

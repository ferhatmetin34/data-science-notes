## Why this topic?

Classification methods fall into two big families. **Discriminative models**, such as [logistic regression](#lojistik), model the probability of an observation's class $P(y \mid x)$ directly. **Generative models** instead model how each class's data is distributed, $P(x \mid y)$, and recover the class probability with Bayes' theorem. [Naive Bayes](#naive-bayes) is the simplest member of this family.

**Gaussian discriminant analysis** is a generative classification method that assumes the features of each class follow a multivariate normal distribution. If all classes are assumed to share the same covariance matrix, the method is called **Linear Discriminant Analysis (LDA)** and the boundaries between classes are straight lines (hyperplanes in general). If each class has its own covariance matrix, we get **Quadratic Discriminant Analysis (QDA)** and the boundaries are curved (second-order).

LDA has a second face that this page also covers. Ronald Fisher proposed it in 1936 as a **dimensionality reduction** method that looks for the direction best separating the classes. The two views find the same direction, so LDA is used both as a classifier and as a supervised counterpart of [PCA](#pca). The method is fast, solved in closed form, extends naturally to many classes and works surprisingly well with little data. Early credit scoring models, "Fisherfaces" in face recognition and species separation in biology are classic applications.

**In short:** LDA and QDA are generative methods that model each class with a normal distribution and classify with Bayes' theorem; a shared covariance gives a linear boundary, separate covariances a curved one, and LDA is also a supervised dimensionality reduction method.

## The Bayes decision rule: the basis of the generative approach

Let there be $K$ classes. The overall share of a class in the data is its **prior probability** $\pi_k = P(y = k)$, and the density of the features within that class is the **class-conditional density** $f_k(x) = p(x \mid y = k)$. Bayes' theorem gives the **posterior probability** after an observation is seen:

$$P(y = k \mid x) = \frac{\pi_k\, f_k(x)}{\sum_{j=1}^{K} \pi_j\, f_j(x)}$$

**Terms:**
- $\pi_k$: the prior probability of class $k$; estimated by the class's share in the data.
- $f_k(x)$: how dense the observations of class $k$ are around $x$.
- The denominator: the same for all classes; it only makes the probabilities sum to 1.

The rule that minimises the probability of error picks the class with the largest posterior. This is the **Bayes decision rule** and its error rate is the **Bayes error**; even with the true distributions known, no classifier can make fewer errors. Since the denominator is the same for every class and the logarithm does not change the ordering, it is enough to compare this **discriminant function**:

$$\delta_k(x) = \log \pi_k + \log f_k(x)$$

- $\delta_k(x)$: the score class $k$ gets at point $x$ (the discriminant function); the class with the highest score is chosen.

All generative methods use this rule; they differ in the model chosen for $f_k(x)$. Naive Bayes treats features as independent within a class, while LDA and QDA use a multivariate normal distribution that also includes the correlation between features.

**In short:** generative classifiers estimate each class's data distribution and prior, then pick the class with the largest $\log \pi_k + \log f_k(x)$; if the distributions are modelled correctly, this rule gives the lowest achievable error.

## QDA: a separate normal distribution for each class

The density of the multivariate normal distribution is:

$$f_k(x) = \frac{1}{(2\pi)^{d/2}\,|\Sigma_k|^{1/2}} \exp\!\left(-\tfrac{1}{2}(x - \mu_k)^{\top}\Sigma_k^{-1}(x - \mu_k)\right)$$

**Terms:**
- $d$: the number of features.
- $\mu_k$: the mean vector of class $k$; the centre of the class.
- $\Sigma_k$: the covariance matrix of class $k$; it holds how much the class spreads in which directions and how the features relate to each other.
- $|\Sigma_k|$: the determinant of the covariance matrix; a measure of the "volume" the distribution occupies.
- $(x - \mu_k)^{\top}\Sigma_k^{-1}(x - \mu_k)$: the **squared Mahalanobis distance**; the distance of $x$ from the class centre, scaled by the class's own spread.

Substituting the logarithm of this density into the discriminant function and dropping $-\tfrac{d}{2}\log 2\pi$, which is the same for every class, gives the **QDA discriminant function**:

$$\delta_k(x) = -\tfrac{1}{2}\log|\Sigma_k| - \tfrac{1}{2}(x - \mu_k)^{\top}\Sigma_k^{-1}(x - \mu_k) + \log \pi_k$$

The expression is a sum of three parts, each with an intuitive meaning. The Mahalanobis term measures how close the point is to the class centre in terms of the class's own shape: in an elongated class, distance along the long axis is penalised less. The determinant term penalises widely spread classes, because their density is lower everywhere. The prior term gives the common class an advantage up front. The boundary between two classes is defined by $\delta_1(x) = \delta_0(x)$; quadratic terms in $x$ remain in this equation, so the boundary is a second-order curve such as an ellipse, a parabola or a hyperbola.

**In short:** QDA fits each class a normal distribution with its own mean and covariance; the discriminant function is the sum of a Mahalanobis distance, a spread penalty and the prior, and the boundaries are second-order curves.

## LDA: shared covariance and the derivation of the linear boundary

LDA's only extra assumption is that all classes share the same covariance matrix: $\Sigma_k = \Sigma$. Under this assumption two things happen in the QDA discriminant function. First, the term $\log|\Sigma|$ is the same for every class and drops out of the comparison. Second, the Mahalanobis term expands as

$$(x - \mu_k)^{\top}\Sigma^{-1}(x - \mu_k) = x^{\top}\Sigma^{-1}x - 2\,x^{\top}\Sigma^{-1}\mu_k + \mu_k^{\top}\Sigma^{-1}\mu_k$$

and its first term $x^{\top}\Sigma^{-1}x$ also does not depend on the class, so it drops out too. What remains is linear in $x$:

$$\delta_k(x) = x^{\top}\Sigma^{-1}\mu_k - \tfrac{1}{2}\mu_k^{\top}\Sigma^{-1}\mu_k + \log \pi_k$$

**Terms:**
- $\Sigma$: the covariance matrix shared by all classes.
- $\Sigma^{-1}\mu_k$: the coefficient vector of $x$; the class centre "whitened" by the inverse covariance.
- $-\tfrac{1}{2}\mu_k^{\top}\Sigma^{-1}\mu_k + \log \pi_k$: a class-specific constant.

For two classes the difference $\delta_1(x) - \delta_0(x)$ equals the log ratio of the posteriors (the log-odds) and is exactly a linear function:

$$\log\frac{P(y = 1 \mid x)}{P(y = 0 \mid x)} = w^{\top}x + b, \qquad w = \Sigma^{-1}(\mu_1 - \mu_0), \qquad b = -\tfrac{1}{2}(\mu_1 + \mu_0)^{\top}\Sigma^{-1}(\mu_1 - \mu_0) + \log\frac{\pi_1}{\pi_0}$$

- $\mu_1$, $\mu_0$: the centers (mean vectors) of the two classes; $\Sigma$: their shared covariance matrix; $\pi_1$, $\pi_0$: the priors.
- $w$: the direction perpendicular to the decision boundary (how much weight each feature gets); $b$: the constant that shifts the boundary.

The decision boundary is the hyperplane $w^{\top}x + b = 0$. With equal priors it passes exactly through the midpoint of the two centres; if one class is more frequent, the plane moves towards the other class. The boundary is not perpendicular to the line joining the centres; the inverse covariance bends this direction according to the spread of the data.

### Worked example: one feature

A factory measures the vibration level of its machines. Healthy machines average 2 and faulty ones 5, both with standard deviation 1, and 10% of machines are faulty. With equal priors the boundary would be exactly halfway between the means, at 3.5. In one dimension the LDA boundary is given by:

$$x^{*} = \frac{\mu_0 + \mu_1}{2} + \frac{\sigma^2}{\mu_1 - \mu_0}\log\frac{\pi_0}{\pi_1} = 3.5 + \frac{\ln 9}{3} \approx 4.23$$

Because faults are rare, the boundary moves 0.73 units towards the faulty side. A machine vibrating at 4 has only a 0.33 probability of being faulty; at 5 this probability rises to 0.91.

If faulty machines vibrate more variably (standard deviation 2), the shared covariance assumption breaks and QDA is needed. The decision equation then becomes quadratic and has two roots: 4.42 and $-2.42$. A machine is classed as faulty above 4.42, but also below $-2.42$, because the density of the wider faulty group decays more slowly at the extremes than that of the healthy group. Even in one dimension the QDA boundary can come in two pieces.

### Worked example: two features

A screening programme measures the results of two lab tests (x₁, x₂). Four healthy people have results (1, 2), (2, 3), (3, 3), (2, 4); four people carrying the disease have (4, 5), (5, 5), (6, 7), (5, 7), and the priors are taken as equal.

1. **Means:** $\mu_0 = (2, 3)$ for the healthy group, $\mu_1 = (5, 6)$ for the ill group.
2. **Shared covariance:** each group's sample covariance is computed separately and combined by degrees of freedom: $\hat\Sigma = \frac{(n_0 - 1)S_0 + (n_1 - 1)S_1}{n_0 + n_1 - 2}$. Here $S_0 = \begin{bmatrix}0.67 & 0.33\\0.33 & 0.67\end{bmatrix}$, $S_1 = \begin{bmatrix}0.67 & 0.67\\0.67 & 1.33\end{bmatrix}$ and $\hat\Sigma = \begin{bmatrix}0.67 & 0.5\\0.5 & 1\end{bmatrix}$.
3. **Coefficients:** $\hat\Sigma^{-1} = \begin{bmatrix}2.4 & -1.2\\-1.2 & 1.6\end{bmatrix}$ and $w = \hat\Sigma^{-1}(\mu_1 - \mu_0) = \hat\Sigma^{-1}(3, 3) = (3.6, 1.2)$. The constant is $b = -18$.
4. **Boundary:** $3.6\,x_1 + 1.2\,x_2 = 18$, that is $x_2 = 15 - 3x_1$. The midpoint of the two centres, (3.5, 4.5), lies exactly on the boundary.

For someone with results (4, 4), $w^{\top}x + b = 1.2$ and the probability of illness is $1/(1 + e^{-1.2}) = 0.77$. For someone with (3, 5) the value is $-1.2$ and the probability 0.23. The two people are the same Euclidean distance from the midpoint, yet the results differ, because test x₁ is far more decisive than x₂ in this data. The inverse of the shared covariance carries this into the coefficients: the first component of $w$ is three times the second.

**In short:** under the shared covariance assumption the quadratic terms of the discriminant function cancel between classes and a linear function remains; for two classes the log-odds is $w^{\top}x + b$ with $w = \Sigma^{-1}(\mu_1 - \mu_0)$.

## Parameter estimation and the bias-variance trade-off

The parameters of Gaussian discriminant analysis are estimated in closed form by maximum likelihood: the prior $\hat\pi_k = n_k/n$, the mean $\hat\mu_k$ as the class sample mean, in QDA the covariance $\hat\Sigma_k$ as the class sample covariance, and in LDA the pooled covariance $\hat\Sigma = \frac{1}{n - K}\sum_k \sum_{i: y_i = k}(x_i - \hat\mu_k)(x_i - \hat\mu_k)^{\top}$. No iterations, learning rate or starting point are needed.

Choosing between LDA and QDA is a [bias-variance](#bias-varyans) trade-off. A symmetric $d \times d$ covariance matrix has $d(d+1)/2$ independent entries. In a problem with 50 features and 3 classes, LDA estimates 1275 covariance parameters while QDA estimates $3 \times 1275 = 3825$. Gaussian Naive Bayes estimates only $3 \times 50 = 150$ variances. QDA is flexible but cannot estimate this many parameters reliably from little data; LDA's stricter assumption brings bias but reduces variance. If the covariances really differ and data is plentiful QDA wins, otherwise LDA does.

### Regularised discriminant analysis

Friedman (1989) proposed a continuous path between the two methods. **Regularised Discriminant Analysis (RDA)** shrinks each class's covariance towards the shared covariance, and the shared covariance towards a diagonal matrix:

$$\hat\Sigma_k(\alpha) = \alpha\,\hat\Sigma_k + (1 - \alpha)\,\hat\Sigma, \qquad \hat\Sigma(\gamma) = \gamma\,\hat\Sigma + (1 - \gamma)\,\hat\sigma^2 I$$

**Terms:**
- $\alpha$: the position between QDA ($\alpha = 1$) and LDA ($\alpha = 0$).
- $\gamma$: the position between the full shared covariance ($\gamma = 1$) and a diagonal one with equal variance in all directions ($\gamma = 0$).
- $\hat\sigma^2 I$: a multiple of the identity matrix with the average variance on the diagonal.

This shrinkage is essential when the number of features approaches or exceeds the number of examples, because then the sample covariance is singular and cannot be inverted. The amount of shrinkage is chosen by cross-validation or by the analytic formula of Ledoit and Wolf (2004). In scikit-learn `shrinkage="auto"` uses this formula, and in the experiment below it lifts accuracy at 200 dimensions from 49.5% to 67.3%.

**In short:** the parameters are estimated in closed form; because QDA's parameter count multiplies with the number of classes, LDA generalises better with little data, and RDA and shrinkage strike a tunable balance between the two extremes.

## Relation to Naive Bayes and logistic regression

**Gaussian Naive Bayes** is the special case of QDA in which the covariance matrices are diagonal, that is, the features are treated as independent within each class. Only one variance is estimated for each feature in each class. This assumption ignores the correlation between features; when the correlation is strong, the same information is counted twice and the slope of the boundary is distorted. In return the number of parameters is very small and the method is robust in high dimensions.

The relation to logistic regression is deeper. As we saw in the derivation of LDA, under normal distributions with a shared covariance the log-odds is exactly $w^{\top}x + b$; so the posterior

$$P(y = 1 \mid x) = \frac{1}{1 + e^{-(w^{\top}x + b)}}$$

is a logistic function. Logistic regression uses the same functional form. The two methods estimate the same family of models in different ways:

- **LDA** maximises the **joint** likelihood of $x$ and $y$ and computes $w$ from the means and the covariance. In doing so it also uses information about the distribution of $x$.
- **Logistic regression** maximises only the **conditional** likelihood $P(y \mid x)$ and makes no assumption about the distribution of $x$.

This difference has two consequences. If the normality assumption is true, LDA is more efficient: Efron (1975) showed that in this case logistic regression needs roughly 1.5 to 2 times as much data to reach the same accuracy as LDA. Ng and Jordan (2002) also showed that generative models approach their asymptotic performance with fewer examples, while discriminative models reach a lower asymptotic error as data grows. If the assumption is false, for example when distributions are skewed, heavy-tailed or contain outliers, LDA's mean and covariance estimates are distorted, while logistic regression, which focuses on points near the decision boundary, stays much more robust. In the experiment below distant outliers lower LDA's accuracy from 92.1% to 82.4% while leaving logistic regression untouched.

**In short:** Gaussian Naive Bayes is QDA with diagonal covariances; LDA's posterior is exactly a logistic function, but LDA estimates it from the joint likelihood and logistic regression from the conditional likelihood; if normality holds LDA is more efficient, otherwise logistic regression is more robust.

## Fisher's LDA: the direction that separates the classes

Fisher's question is this: when we project the data onto a single direction, which direction should we choose if we want the class means as far apart as possible and the spread within each class as small as possible? The ratio of these two wishes is the **Fisher criterion**:

$$J(w) = \frac{w^{\top}S_B\,w}{w^{\top}S_W\,w}$$

**Terms:**
- $S_B$: the **between-class scatter matrix**; for two classes $S_B = (\mu_1 - \mu_0)(\mu_1 - \mu_0)^{\top}$, for $K$ classes the scatter of the class centres around the overall centre.
- $S_W$: the **within-class scatter matrix**; the sum of each class's scatter around its own centre.
- $w^{\top}S_B w$: the squared difference between the class means after projection.
- $w^{\top}S_W w$: the sum of the within-class variances after projection.

$J(w)$ does not depend on the length of $w$, so we can fix the denominator at 1 and set up a Lagrange problem maximising the numerator. Setting the derivative to zero gives the **generalised eigenvalue problem** $S_B w = \lambda S_W w$. For two classes, $S_B w = (\mu_1 - \mu_0)\,\big[(\mu_1 - \mu_0)^{\top}w\big]$ always points along $\mu_1 - \mu_0$, so the solution is

$$w \propto S_W^{-1}(\mu_1 - \mu_0)$$

This is the same direction as $w = \Sigma^{-1}(\mu_1 - \mu_0)$ from the Gaussian LDA, because $S_W$ is a multiple of the pooled covariance. What is striking is that Fisher reached this result **without any distributional assumption**; the normality assumption is needed only to interpret the threshold along this direction as a probability.

In the screening example the direction $S_W^{-1}(3, 3)$ as a unit vector is (0.95, 0.32), the same direction as $w = (3.6, 1.2)$. Along this direction the Fisher criterion is 2.4. Projecting along the line joining the centres, (1, 1), or along the x₁ axis alone, would leave the criterion at 2.25. After projection the healthy values fall in 1.6–3.8 and the ill ones in 5.4–7.9; the two groups separate without overlap.

With $K$ classes, $S_B$ is built from the differences of the $K$ centres from the overall centre and has rank at most $K - 1$. So Fisher LDA can reduce the data to at most $K - 1$ dimensions: three classes are fully separated on a two-dimensional map, ten classes in nine dimensions. PCA projects the data onto the directions of largest **total** variance and ignores class labels; LDA chooses the directions with the largest ratio of between-class to within-class variance. If the information separating the classes lies in a small-variance direction, PCA may discard it while LDA finds it.

**In short:** Fisher LDA looks for the direction that maximises the distance between class means relative to the spread within classes; the solution is $S_W^{-1}(\mu_1 - \mu_0)$, it gives the same direction as Gaussian LDA, and it is a supervised dimensionality reduction method that separates $K$ classes in at most $K - 1$ dimensions.

## Assumptions, limitations and fixes

| Assumption or problem | What happens when it fails | How to fix it |
|---|---|---|
| Multivariate normality within classes | Probabilities are miscalibrated; outliers pull the mean and covariance | Transform features (log, Box-Cox), examine outliers, use a robust covariance estimate or switch to logistic regression |
| Shared covariance (LDA) | A straight boundary is drawn where the true one is curved | Use QDA or RDA; test covariance equality with Box's M test (very sensitive to non-normality, so do not use its result alone) |
| Enough data (QDA) | Each class covariance is estimated unstably and the boundary follows noise | Use LDA, RDA or a shrunk covariance |
| Number of features close to or above the number of examples | The covariance is singular and cannot be inverted | Ledoit-Wolf shrinkage, PCA first, or diagonal LDA |
| Strong multicollinearity | Inverting the covariance is numerically unstable | Use the SVD solver (scikit-learn's default) or shrinkage |
| Class proportions differ between training and use | The priors are wrong, so the threshold shifts | Pass the real-world proportions via `priors` or re-tune the threshold |
| Non-linear, non-normal boundaries | Neither LDA nor QDA can draw the right boundary | Tree-based methods, kernel methods, or mixture discriminant analysis (modelling each class with a [GMM](#gmm)) |

**In short:** when normality, shared covariance or enough data fail, use transformations, QDA or RDA, shrinkage, and if needed logistic regression or more flexible models.

## Where do sources disagree?

| Topic | Difference | What to do |
|---|---|---|
| The name "LDA" | Some sources define LDA via Fisher's distribution-free criterion, others via the Gaussian model; both derivations give the same direction, but the threshold and the probability interpretation exist only in the Gaussian model | Check which derivation is used; if probabilities are needed, check normality |
| LDA vs Latent Dirichlet Allocation | The "LDA" of topic modelling is a completely different method | Tell them apart from context |
| Divisor of the pooled covariance | Statistics books use $n - K$ for an unbiased estimate, some machine learning texts use $n$ for the maximum likelihood estimate | The difference is negligible for large $n$; prefer $n - K$ for small samples |
| Default priors | scikit-learn and R's `MASS::lda` use the proportions in the training data; some lectures assume equal priors | If real-world proportions differ, pass the priors explicitly |
| LDA vs logistic regression | Some sources always treat logistic regression as more robust; Efron (1975) and Ng and Jordan (2002) show LDA is better when normality holds and data is scarce | With little data and near-normal distributions try LDA too; with outliers prefer logistic regression |
| Fisher's original assumption | Fisher (1936) set up the criterion without assuming equal covariances; some presentations make equal covariance a condition of Fisher LDA | The criterion is assumption-free; equal covariance only guarantees that this direction is Bayes-optimal |

**In short:** "LDA" names two different derivations and an entirely different topic model; sources speak from different assumptions about the covariance divisor, the priors and the advantage over logistic regression.

## Simulation: the decision boundaries of four methods

In the simulation two classes are drawn from two-dimensional normal distributions. You can change each class's correlation and the spread and share of the orange class, pick one of four methods and compare its decision boundary with the true Bayes boundary. Accuracies are measured on 4000 new examples not used in training; since this test set is finite too, a method can occasionally beat the Bayes boundary by a few tenths of a point.

<!-- sim -->

A few things worth trying:

- **The default setting (equal covariance, correlation 0.5, 200 examples):** the Bayes accuracy is 82.0%. LDA, QDA and logistic regression stay between 80.9% and 82.4% on three seeds, and their boundaries almost coincide with the black line.
- **Set both correlations to 0.8 and choose Naive Bayes:** the Bayes accuracy rises to 85.1% and LDA gives 84.4–85.0%. Naive Bayes, ignoring the correlation, draws the boundary with the wrong slope and stays at 78.7–79.9%.
- **Set the orange spread to 2.5 and its correlation to −0.5:** the Bayes boundary turns into a curve around the orange class and the Bayes accuracy is 86.8%. LDA and logistic regression stay at 73.6–75.6%; QDA reaches almost the best boundary at 86.1–86.8%.
- **With equal covariance, reduce the examples to 20:** QDA's accuracy swings between 65.7% and 81.7% depending on the seed, while LDA stays between 74.2% and 81.2%. With little data QDA's three extra covariance parameters learn noise.
- **Reduce the orange share to 15%:** the boundary moves towards the orange class and the Bayes accuracy rises to 90%; LDA uses the prior directly, so it makes this shift correctly.

**In short:** with equal covariances LDA and logistic regression capture the best boundary, with strong correlation Naive Bayes falls behind, with different covariances only QDA follows the curved boundary, but with little data QDA's flexibility turns into instability.

## In Python

We ran five experiments: the test accuracy of the four methods with equal and different covariances, LDA versus logistic regression as the number of training examples grows, shrinkage LDA as the dimension approaches the number of examples, PCA versus Fisher LDA as dimensionality reduction on the wine data, and the effect of outliers on LDA and logistic regression.

```python
import numpy as np, pandas as pd, warnings
warnings.filterwarnings("ignore")
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis as LDA, QuadraticDiscriminantAnalysis as QDA
from sklearn.naive_bayes import GaussianNB
from sklearn.linear_model import LogisticRegression
from sklearn.decomposition import PCA
from sklearn.neighbors import KNeighborsClassifier
from sklearn.model_selection import cross_val_score
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.datasets import load_wine

def sample(n, mu, S, pi, rng):
    y = (rng.random(n) < pi[1]).astype(int)
    X = np.array([rng.multivariate_normal(mu[k], S[k]) for k in y])
    return X, y

def models():
    return {"LDA": LDA(), "QDA": QDA(reg_param=1e-3), "Gaussian NB": GaussianNB(),
            "Logistic reg.": LogisticRegression(C=1e4, max_iter=2000)}

# 1) Equal or different covariances? (5 dimensions, 300 training, 20,000 test)
rng = np.random.default_rng(0); d = 5
A = rng.normal(size=(d, d)); S_shared = A @ A.T / d + np.eye(d) * 0.3
B = rng.normal(size=(d, d)); S_diff = B @ B.T / d * 3 + np.eye(d) * 0.3
mu = [np.zeros(d), np.r_[1.0, 0.5, 0, 0, 0]]
rows = []
for name, S in [("equal covariance", [S_shared, S_shared]), ("different covariance", [S_shared, S_diff])]:
    Xtr, ytr = sample(300, mu, S, [0.5, 0.5], rng); Xte, yte = sample(20000, mu, S, [0.5, 0.5], rng)
    rows.append([name] + [round(m.fit(Xtr, ytr).score(Xte, yte), 3) for m in models().values()])
print("1) Test accuracy")
print(pd.DataFrame(rows, columns=["data"] + list(models())).to_string(index=False))

# 2) Generative (LDA) vs discriminative (logistic) model with little data: 20 dimensions, equal covariance
d = 20; mu2 = [np.zeros(d), np.full(d, 0.3)]; S2 = [np.eye(d)] * 2
rows = []
for n in [30, 40, 60, 100, 200, 1000]:
    lda_s, lr_s = [], []
    for t in range(60):
        r = np.random.default_rng(100 + t)
        Xtr, ytr = sample(n, mu2, S2, [0.5, 0.5], r)
        if len(set(ytr)) < 2 or min(np.bincount(ytr)) < 3: continue
        Xte, yte = sample(3000, mu2, S2, [0.5, 0.5], r)
        lda_s.append(LDA().fit(Xtr, ytr).score(Xte, yte))
        lr_s.append(LogisticRegression(C=1e4, max_iter=2000).fit(Xtr, ytr).score(Xte, yte))
    rows.append([n, round(np.mean(lda_s), 3), round(np.mean(lr_s), 3)])
print("\n2) Mean test accuracy by number of training examples (60 repeats)")
print(pd.DataFrame(rows, columns=["n", "LDA", "Logistic reg."]).to_string(index=False))

# 3) As the dimension approaches the number of examples: shrinkage LDA
rows = []
for d in [10, 50, 100, 200]:
    r = np.random.default_rng(d)
    mu3 = [np.zeros(d), np.r_[np.full(10, 0.6), np.zeros(d - 10)]]
    Xtr, ytr = sample(120, mu3, [np.eye(d)] * 2, [0.5, 0.5], r); Xte, yte = sample(5000, mu3, [np.eye(d)] * 2, [0.5, 0.5], r)
    rows.append([d, round(LDA(solver="lsqr").fit(Xtr, ytr).score(Xte, yte), 3),
                  round(LDA(solver="lsqr", shrinkage="auto").fit(Xtr, ytr).score(Xte, yte), 3)])
print("\n3) 120 training examples, growing dimension")
print(pd.DataFrame(rows, columns=["dimension d", "LDA", "LDA (Ledoit-Wolf shrinkage)"]).to_string(index=False))

# 4) Dimensionality reduction: wine data, 2 dimensions with PCA and with Fisher LDA
X, y = load_wine(return_X_y=True)
for name, reducer in [("PCA (2 dimensions)", PCA(2)), ("Fisher LDA (2 dimensions)", LDA(n_components=2))]:
    pipe = make_pipeline(StandardScaler(), reducer, KNeighborsClassifier(5))
    print(f"4) {name}: kNN accuracy in 5-fold cross-validation {cross_val_score(pipe, X, y, cv=5).mean():.3f}")
lda = make_pipeline(StandardScaler(), LDA()).fit(X, y)
print("   Share of separation explained by the LDA components:", np.round(lda[-1].explained_variance_ratio_, 3))

# 5) When normality breaks: distant outliers added to class 0
rng = np.random.default_rng(5)
mu5 = [np.array([0.0, 0.0]), np.array([2.0, 2.0])]; S5 = [np.eye(2)] * 2
Xtr, ytr = sample(400, mu5, S5, [0.5, 0.5], rng); Xte, yte = sample(20000, mu5, S5, [0.5, 0.5], rng)
rows = []
for k in [0, 10, 30]:
    Xa = np.vstack([Xtr, rng.normal([-12, -12], 1, (k, 2))]); ya = np.r_[ytr, np.zeros(k, int)]
    rows.append([k, round(LDA().fit(Xa, ya).score(Xte, yte), 3),
                  round(LogisticRegression(C=1e4, max_iter=2000).fit(Xa, ya).score(Xte, yte), 3)])
print("\n5) Number of distant outliers added to class 0 and test accuracy")
print(pd.DataFrame(rows, columns=["outliers", "LDA", "Logistic reg."]).to_string(index=False))
```

Output:

```
1) Test accuracy
                data   LDA   QDA  Gaussian NB  Logistic reg.
    equal covariance 0.798 0.788        0.762          0.796
different covariance 0.762 0.889        0.820          0.762

2) Mean test accuracy by number of training examples (60 repeats)
   n   LDA  Logistic reg.
  30 0.595          0.611
  40 0.624          0.620
  60 0.664          0.649
 100 0.690          0.686
 200 0.718          0.717
1000 0.741          0.741

3) 120 training examples, growing dimension
 dimension d   LDA  LDA (Ledoit-Wolf shrinkage)
          10 0.797                        0.802
          50 0.677                        0.764
         100 0.673                        0.760
         200 0.495                        0.673
4) PCA (2 dimensions): kNN accuracy in 5-fold cross-validation 0.966
4) Fisher LDA (2 dimensions): kNN accuracy in 5-fold cross-validation 0.989
   Share of separation explained by the LDA components: [0.687 0.313]

5) Number of distant outliers added to class 0 and test accuracy
 outliers   LDA  Logistic reg.
        0 0.921          0.921
       10 0.889          0.921
       30 0.824          0.921
```

What the results show:

- **Equal and different covariance:** with equal covariances LDA (79.8%) and logistic regression (79.6%) do best; QDA falls slightly behind because of its extra parameters (78.8%), and Naive Bayes, ignoring correlation, is lowest (76.2%). With different covariances the picture reverses: QDA rises to 88.9%, while LDA and logistic regression, which draw linear boundaries, stay at 76.2%. Naive Bayes can also draw a quadratic boundary, so it beats the linear methods (82.0%).
- **Number of examples:** in 20 dimensions with normality true, LDA is slightly ahead of logistic regression between 40 and 100 examples (66.4% vs 64.9% at 60). At 30 examples LDA struggles to estimate its 210 covariance parameters and logistic regression moves ahead (61.1% vs 59.5%). From 200 examples on the two methods converge. The difference is small but in the direction predicted by Efron and by Ng and Jordan.
- **High dimension:** with 120 training examples, as the dimension grows from 10 to 200 plain LDA falls from 79.7% to 49.5%, the level of a coin toss. Ledoit-Wolf shrinkage gives 80.2%, 76.4%, 76.0% and 67.3% in the same settings. When the dimension exceeds the number of examples the covariance estimate becomes singular and shrinkage is essential.
- **Dimensionality reduction:** reducing the wine data to two dimensions and classifying with 5 nearest neighbours gives 96.6% with PCA and 98.9% with Fisher LDA. With three classes LDA produces at most two components; the first carries 68.7% of the between-class separation and the second 31.3%.
- **Outliers:** adding 30 distant outliers to class 0 lowers LDA's accuracy from 92.1% to 82.4%, because these points pull both the class mean and the shared covariance. Logistic regression stays at 92.1%; the distant points are already on the correct side and contribute almost nothing to the likelihood.

**In short:** LDA wins with equal covariances and QDA with different ones when there is enough data; with normality true and little data LDA is slightly more efficient than logistic regression, shrinkage is essential in high dimensions, and outliers damage LDA but not logistic regression.

## Common problems and how to fix them

**A "variables are collinear" warning or a singular covariance error.** The number of features is close to the number of examples, or some features are linear combinations of others. Use the SVD solver, choose `solver="lsqr"` with `shrinkage="auto"`, remove redundant features or apply PCA first.

**QDA is very good in training and poor in testing.** Each class covariance is estimated from little data, so it overfits. Shrink the covariances with `reg_param`, switch to LDA, or pick a point between the two with RDA by cross-validation.

**The probabilities are unrealistic (always very close to 0 or 1).** The normality assumption may not hold; even when LDA classifies well, its probabilities can be poorly calibrated. If probabilities matter, apply [calibration](#kalibrasyon) or try logistic regression.

**The minority class is never predicted.** Because its prior is small, the boundary moves towards the minority class. Change the `priors` parameter according to the real costs, or tune the probability threshold.

**Outliers distort the result.** The mean and covariance are sensitive to outliers. Examine them, transform features, use a robust covariance estimate (MCD) or switch to a discriminative model such as logistic regression.

**Classes separate well on a Fisher LDA map but not on new data.** LDA finds its direction using the labels, so the separation on training data is optimistic. Learn the projection on the training folds only and draw the map on test data.

**In short:** use shrinkage for singular covariances, regularisation for QDA overfitting, calibration for poor probabilities, prior adjustment for imbalanced classes and robust estimates for outliers.

## Test yourself

<details><summary>1. Two classes have means 10 and 16, shared standard deviation 2 and priors 0.5 and 0.5. Where is the LDA boundary? How far does it move if the first class's prior becomes 0.8?</summary>

With equal priors the boundary is $(10 + 16)/2 = 13$. With priors 0.8 and 0.2, $x^{*} = 13 + \frac{4}{6}\ln\frac{0.8}{0.2} = 13 + 0.667 \times 1.386 \approx 13.92$; the boundary moves about 0.92 units towards the rare class.
</details>

<details><summary>2. Under the shared covariance assumption, why does the term $x^{\top}\Sigma^{-1}x$ drop out of the decision function?</summary>

This term does not contain the class mean, and because the same $\Sigma$ is used for every class it is added equally to each class's discriminant function. It cancels when classes are compared, leaving only terms linear in $x$.
</details>

<details><summary>3. In a problem with 20 features and 4 classes, how many covariance parameters do LDA and QDA estimate?</summary>

A covariance matrix has $20 \times 21 / 2 = 210$ independent entries. LDA estimates 210 and QDA $4 \times 210 = 840$.
</details>

<details><summary>4. Since LDA and logistic regression use the same functional form, why do they give different results?</summary>

LDA computes the parameters from the joint likelihood of $x$ and $y$, that is from means and covariance, and assumes $x$ is normally distributed. Logistic regression maximises only $P(y \mid x)$ and makes no assumption about the distribution of $x$. If normality holds LDA does well with less data; otherwise logistic regression is more robust.
</details>

<details><summary>5. In a five-class problem, to at most how many dimensions can Fisher LDA reduce the data? Why?</summary>

Four. The between-class scatter matrix is built from the differences of the five centres from the overall centre; since these differences sum to zero, only four are independent and the matrix has rank at most 4.
</details>

<details><summary>6. In data where two features have within-class correlation 0.9, why can Gaussian Naive Bayes do worse than LDA?</summary>

Naive Bayes treats features as independent within a class and leaves correlation out of the model. With strong correlation the two features largely carry the same information, which Naive Bayes counts twice; it also draws the boundary's slope without accounting for the correlation. LDA models the correlation directly through the shared covariance matrix.
</details>

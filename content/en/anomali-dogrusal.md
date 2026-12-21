## Why this topic exists

Statistical tests mostly look at each variable on its own, or at a single distribution covering the whole data. Real data, however, has strong relations between variables: temperature and pressure sensors in a plant move together, and a customer's income tracks their spending. **Linear anomaly detection methods** assume that normal data fits a low-dimensional linear structure (a line, a plane or a subspace) that captures these relations, and they treat observations that depart clearly from that structure as outliers.

This page covers three approaches. **Regression-based** methods predict one variable from the others and look for observations that do not fit the prediction or that distort the model on their own. **PCA-based** methods find the main subspace of the data without picking a target variable, and they measure separately how far an observation lies from that subspace (the reconstruction error) and where it sits inside it; this is the basis of industrial process monitoring. **One-class SVM** draws the region where normal data lives as a flexible boundary through a kernel; it starts as a linear model, but the kernel lets it describe curved normal regions too.

**In short:** linear methods assume that normal data lies in a subspace that carries the relations between variables, and they look for observations that do not fit that structure; regression residuals, the two PCA statistics and the one-class SVM boundary are three forms of this idea.

## Regression-based outliers

In a regression model, being an outlier has two separate dimensions that are often confused. A **vertical outlier** is an observation that is ordinary in its explanatory variables but departs strongly from the model in the target; it produces a large residual. A **high-leverage observation** lies far from the rest of the data in its explanatory variables; it can pull the regression line towards itself, so its residual may turn out small. Whether an observation actually changes the model is called its **influence**.

### Leverage

In linear regression the fitted values are $\hat y = Hy$, where $H = X(X^{\top}X)^{-1}X^{\top}$ is called the **hat matrix**. Its diagonal element $h_{ii}$ shows how much observation $i$ contributes to its own fitted value and is that observation's **leverage**. Leverages lie between 0 and 1 and sum to the number of parameters $p$, so the average leverage is $p/n$. A common rule is to examine observations whose leverage exceeds $2p/n$. In simple regression the leverage is $h_{ii} = \frac{1}{n} + \frac{(x_i - \bar x)^2}{\sum_j (x_j - \bar x)^2}$; it grows as the observation moves away from the mean of $x$.

### Studentized residual and Cook's distance

The raw residual $e_i = y_i - \hat y_i$ is misleadingly small at high-leverage points, because the line has moved towards them. The residual's variance is in fact $\sigma^2(1 - h_{ii})$. The **externally studentized residual** applies this correction and leaves the observation itself out of the variance estimate:

$$t_i = \frac{e_i}{s_{(i)}\sqrt{1 - h_{ii}}}, \qquad D_i = \frac{e_i^2}{p\,s^2}\cdot\frac{h_{ii}}{(1 - h_{ii})^2}$$

**Terms:**
- $s_{(i)}$: residual standard deviation computed without observation $i$; it stops an outlier from inflating its own yardstick.
- $t_i$: if the model is right, it roughly follows a t distribution with $n - p - 1$ degrees of freedom; $|t_i| > 3$ is a common threshold.
- $D_i$: **Cook's distance**, a measure of how much all fitted values change when observation $i$ is removed. It contains both the size of the residual and the leverage. $D_i > 4/n$ is worth examining, and $D_i > 1$ counts as very influential.

### Worked example

Take seven stores with advertising spend (thousand TL) and sales (thousand units): (1; 3.2), (2; 4.8), (3; 7.1), (4; 9.0), (5; 10.9), (6; 13.2) and (15; 18.0). The last store is far from the others in advertising and its sales do not follow the trend of the first six: that trend (slope 2.0) predicts 31 thousand sales at 15 units of advertising.

The line fitted to all the data has its slope drop to 1.02; the last store has pulled the line towards itself. Its raw residual is therefore only $-1.5$, smaller even than those of the other stores (between −2.0 and 2.9). But its leverage is 0.885 (far above the $2p/n = 0.57$ limit), its externally studentized residual is $-24.3$ and its Cook's distance is 19.2. Someone looking at raw residuals would never notice this store; leverage and influence measures show it plainly. Conversely, a store at $x = 3.5$ and $y = 20$ would have a leverage of only 0.14 and a very large studentized residual but a Cook's distance of 0.42: a vertical outlier, but a point that does not move the line much.

Regression diagnostics are also open to masking: two high-leverage points close to each other can hide each other's influence. In that case **robust regression** is used: the Huber loss limits the effect of large residuals, **LTS (least trimmed squares)** sums the squares of only the smallest $h$ residuals and reaches a breakdown point of up to 50%, and **RANSAC** fits models to random small subsets and keeps the model that the most points agree with. The assumptions are covered in detail on the [regression assumptions](#regresyon-varsayimlari) page.

**In short:** in regression, outlyingness has two dimensions: a large residual (vertical outlier) and a large leverage; the raw residual misleads at high-leverage points, the studentized residual and Cook's distance correct this, and masking calls for robust regression.

## PCA-based methods: T² and SPE

PCA finds an $m$-dimensional subspace that carries most of the variance in the data (details on the [PCA](#pca) page). Each observation is the sum of a part lying in this subspace and a residual part orthogonal to it:

$$x = \hat x + e, \qquad \hat x = P\,P^{\top}x, \qquad t = P^{\top}x$$

**Terms:**
- $x$: the centred (usually standardised) observation vector.
- $P$: loadings of the first $m$ principal components; a $d \times m$ matrix.
- $t$: the observation's component scores, its coordinates inside the subspace.
- $\hat x$: the observation reconstructed from the subspace; $e = x - \hat x$ is its residual.

This decomposition separates two different kinds of outlyingness, and each gets its own statistic.

**Hotelling's T² statistic** measures how far the observation is from the centre inside the subspace, scaled by each component's variance: $T^2 = \sum_{k=1}^{m} t_k^2/\lambda_k$. A large T² means that all variables have gone to extreme values together while keeping their usual relation: the system is at a different operating point from normal.

The **squared prediction error (SPE)**, also known as the Q statistic, is the squared orthogonal distance of the observation from the subspace: $\text{SPE} = \|x - \hat x\|^2 = \sum_{k=m+1}^{d} t_k^2$. A large SPE shows that the usual relation between variables has broken: a sensor has failed, a record was entered wrongly, or a new event has appeared. When people speak of PCA-based anomaly detection they usually mean this **reconstruction error**.

### Worked example

Let two standardised variables have principal components along $(1, 1)/\sqrt 2$ and $(1, -1)/\sqrt 2$ with variances 9 and 1, and let the model keep only the first component. The point (6, 6) has a first component score of $8.49$ and a second of 0: $T^2 = 8.49^2/9 = 8$ and SPE is 0. The point is extreme but fully follows the relation. The point (2, −2) has scores 0 and 2.83: $T^2 = 0$ and SPE is 8. This point is closer to the centre but breaks the usual co-movement of the two variables. For (1, 1), $T^2 = 0.22$ and SPE is 0, and the point is entirely normal. Unless the two statistics are used together, one of these two kinds of outlier is missed.

### Control limits and the number of components

If the data is multivariate normal, an exact limit for T² comes from the F distribution: $T^2_{\alpha} = \frac{m(n-1)(n+1)}{n(n-m)}F_{m,\,n-m,\,\alpha}$. For SPE, the normal approximation of Jackson and Mudholkar (1979), computed from the discarded eigenvalues, or Box's scaled chi-square approximation is used. If normality is doubtful, the limits can also be taken from percentiles of the statistics on the training data; the experiment below uses 99% percentiles.

The choice of the number of components $m$ directly affects the result. If $m$ is too small, part of the normal variation is left in the residual and SPE produces false alarms; if it is too large, faults are also "explained" by the model and SPE cannot see them. Aggarwal (2017) stresses another point: most outliers show up in low-variance directions, because normal data barely varies there. Scaling all components by their eigenvalues and summing gives the full Mahalanobis distance, which is the same as the multivariate test on the [statistical methods](#anomali-istatistik) page.

If the training data contains outliers, the components can rotate towards them. **Robust PCA** methods prevent this: ROBPCA works with a robust covariance estimate, while principal component pursuit by Candès and colleagues (2011) splits the data matrix into a low-rank normal part plus a sparse outlier matrix.

**In short:** PCA splits each observation into a part inside the subspace and a part outside it; T² catches observations that are extreme inside the subspace but follow the relation, SPE (the reconstruction error) catches those that break the relation; the two are monitored together, and the number of components and robustness decide the outcome.

## One-class SVM

**One-class SVM** is a kernel method that learns the region where normal data lives from training data consisting only of normal examples, and treats new observations outside that region as outliers. The formulation of Schölkopf and colleagues (2001) maps the data to a feature space through a kernel and looks there for a hyperplane that separates most of the data from the origin with as large a margin as possible:

$$\min_{w,\,\xi,\,\rho}\ \frac{1}{2}\|w\|^2 + \frac{1}{\nu n}\sum_{i=1}^{n}\xi_i - \rho \qquad \text{subject to } w^{\top}\phi(x_i) \ge \rho - \xi_i,\ \ \xi_i \ge 0$$

**Terms:**
- $\phi(x_i)$: the observation's image in the feature space defined by the kernel.
- $w$, $\rho$: the hyperplane's normal vector and the threshold related to its distance from the origin.
- $\xi_i$: slack variable; how far the observation lies on the "wrong" side of the hyperplane.
- $\nu \in (0, 1]$: the model's one main parameter; it controls how much of the training data may lie outside.

The decision function is $f(x) = \operatorname{sign}\big(\sum_i \alpha_i K(x_i, x) - \rho\big)$. The dual problem obtained with Lagrange multipliers is: minimise $\tfrac{1}{2}\sum_{i,j}\alpha_i\alpha_j K(x_i, x_j)$ subject to $0 \le \alpha_i \le 1/(\nu n)$ and $\sum_i \alpha_i = 1$. Observations with $\alpha_i > 0$ are **support vectors**, and only they determine the boundary.

### The meaning of ν

The interpretation of ν follows directly from the dual problem. For every observation outside the boundary ($\xi_i > 0$), the multiplier sits at its upper bound: $\alpha_i = 1/(\nu n)$. Since the multipliers sum to 1, there can be at most $\nu n$ such observations. On the other hand, since each multiplier is at most $1/(\nu n)$, reaching a sum of 1 needs at least $\nu n$ nonzero multipliers, that is, support vectors. As a result, **ν is an upper bound on the share of training data outside and a lower bound on the share of support vectors**. If $\nu = 0.05$ is chosen for a training set of 200 observations, at most 10 observations lie outside and there are at least 10 support vectors. This makes it easy to choose ν from the expected contamination rate.

### SVDD and kernel width

The **Support Vector Data Description (SVDD)** of Tax and Duin (2004) sets up the same problem with another geometry: it looks for the smallest-radius sphere that contains most of the data. With an RBF kernel every point has length 1 in the feature space ($K(x, x) = 1$); all points then lie on the surface of a unit sphere, and "the smallest enclosing sphere" and "the hyperplane farthest from the origin" give the same solution. So with the RBF kernel, one-class SVM and SVDD are equivalent.

The width of the RBF kernel ($\gamma$ or $\sigma$) is the second parameter that decides the result. A very narrow kernel draws a small island around each training point: it memorises the training data, the number of support vectors grows, and new normal points that fall between the islands are counted as outliers. A very wide kernel brings the boundary close to an ellipse and cannot follow curved normal regions. Since there are no labelled outliers, the width is usually picked with heuristics (for example, the median of pairwise distances) or with a small validation set.

The basic assumption of one-class SVM is that the training data is clean; this use is called **novelty detection**. If the training data already contains outliers, ν has to be chosen large enough to leave them outside. The method is also sensitive to scale (features should be standardised) and slows down beyond tens of thousands of observations because of the $n \times n$ kernel matrix.

**In short:** one-class SVM bounds the region of normal data with a hyperplane in kernel space (with the RBF kernel, equivalently, with the smallest enclosing sphere); ν is an upper bound on the share outside and a lower bound on the share of support vectors, and the kernel width sets how flexible the boundary is.

## Nonlinear extensions

All three ideas on this page extend to nonlinear forms. With **kernel PCA**, the reconstruction error measures the distance of data lying on a curved surface from that surface (see [manifold learning](#manifold)). An **[autoencoder](#autoencoder)** learns to rebuild its input from a narrow code; it gives a small reconstruction error on normal data and a large one on outliers, and works like a nonlinear PCA. **Deep SVDD** (Ruff and colleagues, 2018) uses a neural network to map the data to a representation as close as possible to the centre of a sphere, and uses the distance from the centre as the anomaly score.

**In short:** kernel PCA, autoencoders and Deep SVDD are nonlinear counterparts of PCA's reconstruction error and SVDD's sphere.

## Where do sources differ?

| Topic | Difference | What to do |
|---|---|---|
| Leverage threshold | Some sources suggest $2p/n$, others $3p/n$; in small samples $2p/n$ can flag many observations | Use the threshold for an inspection list, not as a strict rule |
| Cook's distance threshold | Thresholds such as $D > 1$, $D > 4/n$ and the median of the $F_{p, n-p}$ distribution are used | Sort the values and look at those that stand clearly apart |
| Studentized residual | There are "internal" and "external" (leave-one-out) versions; some software gives only one | For outliers, use the external version, which leaves the observation out |
| PCA anomaly score | Some sources use only the reconstruction error (SPE), process monitoring sources use T² and SPE together; Aggarwal suggests a score that scales all components by their eigenvalues | Use both if you want to track broken relations and extreme operating points separately |
| SPE control limit | The Jackson–Mudholkar approximation, Box's chi-square approximation and empirical percentiles are all used | Prefer the empirical percentile if the data is not normal |
| One-class SVM vs SVDD | Some sources present them as different methods | They are equivalent with the RBF kernel; they differ with linear or polynomial kernels |
| Meaning of ν | Some accounts give ν directly as "the outlier rate" | ν is an upper bound on the share outside; the solution need not reach it |

**In short:** leverage and Cook thresholds, the type of studentized residual, the definition of the PCA score, the SPE limit and the meaning of ν vary across sources.

## Simulation: a linear region and a flexible boundary

The simulation generates normal data in four shapes, and the method learns the normal region from this clean data only; then all points, including the outliers added afterwards, are scored. The light blue area is the region the method treats as normal.

<!-- sim -->

A few things worth trying:

- **Elongated cloud:** because the data really lies around a line, SPE, T² and one-class SVM all catch 8 of the 8 outliers; a linear model is enough here.
- **Banana shape, T² or SPE:** an ellipse- or band-shaped normal region also covers the concave part of the banana. T² catches only 2–5 of the 8 outliers and SPE 6–7. On the same data, one-class SVM ($\sigma = 0.6$) catches 8 of 8 and leaves only 0.7–1.3% of the normal data outside.
- **Ring and two separate clusters:** T² misses most of the outliers in the middle of the ring or between the two clusters (1 to 3 of 8). One-class SVM leaves these gaps outside the normal region and catches 7–8 outliers.
- **Lower σ to 0.2:** the number of support vectors rises from 16 to 60 and the region breaks into small islands around each point. The training points stay inside, but new normal points falling between the islands would be counted as outliers.
- **Raise σ to 2.5:** the boundary approaches an ellipse and the number of outliers caught on the banana data drops to 3.
- **Raise ν to 0.2:** the region shrinks, all outliers are caught, but 17% of the normal data also ends up outside.

**In short:** linear methods work well when the data lies around a subspace, but on curved and multi-part shapes they count the gaps as normal too; one-class SVM follows these shapes, but the kernel width and ν must be chosen well.

## In Python

We ran four experiments: regression diagnostics on the seven-store example, PCA's T² and SPE separating two different fault types in a process with ten sensors, an ellipse (Mahalanobis) compared with one-class SVM at different kernel widths on banana-shaped data, and the effect of ν on the share outside and the share of support vectors.

```python
import numpy as np, pandas as pd, warnings
import statsmodels.api as sm
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler
from sklearn.svm import OneClassSVM
from sklearn.covariance import EllipticEnvelope
warnings.filterwarnings("ignore")

# 1) Regression diagnostics: advertising spend and sales in 7 stores
x = np.array([1, 2, 3, 4, 5, 6, 15.]); y = np.array([3.2, 4.8, 7.1, 9.0, 10.9, 13.2, 18])
m = sm.OLS(y, sm.add_constant(x)).fit(); infl = m.get_influence()
print("1) Regression: leverage, externally studentized residual and Cook's distance")
print(pd.DataFrame({"x": x, "y": y, "residual": m.resid.round(2), "leverage h": infl.hat_matrix_diag.round(3),
                    "studentized": infl.resid_studentized_external.round(2),
                    "Cook D": infl.cooks_distance[0].round(2)}).to_string(index=False))

# 2) Process monitoring with PCA: 10 sensors, 2 latent factors
rng = np.random.default_rng(0)
W = rng.normal(size=(2, 10))
def generate(n, shift=np.zeros(2), broken=None):
    Z = rng.normal(size=(n, 2)) + shift
    X = Z @ W + 0.3 * rng.normal(size=(n, 10))
    if broken is not None: X[:, broken] += 2.0        # drift in one sensor: the relation breaks
    return X
train = generate(500); sc = StandardScaler().fit(train); pca = PCA(2).fit(sc.transform(train))
def statistics(X):
    Xs = sc.transform(X); T = pca.transform(Xs)
    t2 = (T**2 / pca.explained_variance_).sum(1)
    spe = ((Xs - pca.inverse_transform(T))**2).sum(1)
    return t2, spe
t2_e, spe_e = statistics(train)
lim_t2, lim_spe = np.quantile(t2_e, 0.99), np.quantile(spe_e, 0.99)
rows = []
for name, X in [("normal operation", generate(2000)),
              ("drift in one sensor (relation broken)", generate(2000, broken=3)),
              ("operating point shift (relation kept)", generate(2000, shift=np.array([3.0, 0.0])))]:
    t2, spe = statistics(X)
    rows.append([name, f"{(t2 > lim_t2).mean():.3f}", f"{(spe > lim_spe).mean():.3f}", f"{((t2 > lim_t2) | (spe > lim_spe)).mean():.3f}"])
print("\n2) Alarm rate (99% control limit from training)")
print(pd.DataFrame(rows, columns=["situation", "T²", "SPE", "T² or SPE"]).to_string(index=False))

# 3) One-class SVM and ellipse (Mahalanobis) on curved data: new normal and outlying points
def banana(n, r):
    t = r.uniform(-2.2, 2.2, n); return np.c_[t, 0.45 * t**2 - 1.3 + 0.22 * r.normal(size=n)]
r = np.random.default_rng(1)
Xtr = banana(400, r); Xte = banana(2000, r)
Xout = np.c_[r.uniform(-2.5, 2.5, 4000), r.uniform(-2.5, 2.5, 4000)]
curve = np.c_[np.linspace(-2.2, 2.2, 400), 0.45 * np.linspace(-2.2, 2.2, 400)**2 - 1.3]
dist = np.sqrt(((Xout[:, None, :] - curve[None, :, :])**2).sum(-1)).min(1)  # shortest distance to the curve
Xout = Xout[dist > 0.8][:500]
rows = []
for name, mdl in [("ellipse (Mahalanobis)", EllipticEnvelope(contamination=0.05, random_state=0)),
                ("one-class SVM, γ=0.1", OneClassSVM(nu=0.05, gamma=0.1)),
                ("one-class SVM, γ=1", OneClassSVM(nu=0.05, gamma=1)),
                ("one-class SVM, γ=50", OneClassSVM(nu=0.05, gamma=50))]:
    mdl.fit(Xtr)
    rows.append([name, f"{(mdl.predict(Xte) == -1).mean():.3f}", f"{(mdl.predict(Xout) == -1).mean():.3f}"])
print(f"\n3) Banana-shaped data: false alarms on new normal points, catch rate on outlying points ({len(Xout)} points)")
print(pd.DataFrame(rows, columns=["method", "false alarm", "caught"]).to_string(index=False))

# 4) The ν property: share outside in training ≤ ν ≤ share of support vectors
rows = []
for nu in [0.01, 0.05, 0.1, 0.2, 0.4]:
    oc = OneClassSVM(nu=nu, gamma=1).fit(Xtr)
    rows.append([nu, f"{(oc.decision_function(Xtr) < 0).mean():.3f}", f"{len(oc.support_) / len(Xtr):.3f}"])
print("\n4) ν, share outside and share of support vectors")
print(pd.DataFrame(rows, columns=["ν", "outside", "support vectors"]).to_string(index=False))
```

Output:

```
1) Regression: leverage, externally studentized residual and Cook's distance
   x    y  residual  leverage h  studentized  Cook D
 1.0  3.2     -2.04       0.274        -1.27    0.27
 2.0  4.8     -1.45       0.218        -0.80    0.10
 3.0  7.1     -0.17       0.178        -0.09    0.00
 4.0  9.0      0.71       0.153         0.35    0.01
 5.0 10.9      1.59       0.143         0.84    0.06
 6.0 13.2      2.87       0.148         1.95    0.21
15.0 18.0     -1.50       0.885       -24.34   19.18

2) Alarm rate (99% control limit from training)
                            situation    T²   SPE T² or SPE
                     normal operation 0.015 0.008     0.024
drift in one sensor (relation broken) 0.035 1.000     1.000
operating point shift (relation kept) 0.587 0.020     0.597

3) Banana-shaped data: false alarms on new normal points, catch rate on outlying points (500 points)
               method false alarm caught
ellipse (Mahalanobis)       0.047  0.336
 one-class SVM, γ=0.1       0.046  0.682
   one-class SVM, γ=1       0.052  1.000
  one-class SVM, γ=50       0.586  1.000

4) ν, share outside and share of support vectors
   ν outside support vectors
0.01   0.020           0.037
0.05   0.050           0.062
0.10   0.100           0.120
0.20   0.193           0.215
0.40   0.400           0.410
```

What the results show:

- **Regression:** the last store's raw residual (−1.50) is smaller than the others', but its leverage is 0.885, its externally studentized residual −24.3 and its Cook's distance 19.2. The other stores' Cook's distances do not exceed 0.27.
- **Process monitoring:** in normal operation the alarm rates of the two statistics match the 99% limit (T² 1.5%, SPE 0.8%). A drift in one sensor breaks the relation between variables, so it gives 100% alarms in SPE and only 3.5% in T². An operating point shift keeps the relation, so it gives 58.7% alarms in T² and 2.0% in SPE. The two statistics catch different fault types; monitored together, neither is missed.
- **Curved data:** the first three methods flag about 5% of new normal points, because ν and the contamination rate are 0.05. But the ellipse catches only 33.6% of the outliers in and around the concave part of the banana. One-class SVM catches 68.2% at γ = 0.1 and 100% at γ = 1. At γ = 50 it also catches 100% but flags 58.6% of new normal points: the kernel is so narrow that it does not recognise the normal region between training points.
- **The ν property:** for ν = 0.05, 0.1 and 0.4 the share outside equals ν exactly, at ν = 0.2 it is slightly below (0.193), and the share of support vectors is always above ν. At ν = 0.01 the share outside comes out at 0.02; with a number as small as ν·n = 4 in 400 observations, the solver's tolerance can exceed this bound a little.

**In short:** leverage and Cook's distance show what the raw residual cannot; T² and SPE catch different fault types; on curved normal regions one-class SVM does far better than the ellipse, but a badly chosen kernel width either falls short or produces false alarms.

## Common problems and how to solve them

**An observation's residual is small, but the model is very different without it.** This is a high-leverage, influential observation. Look at leverage, the externally studentized residual and Cook's distance instead of the raw residual; use robust regression (Huber, LTS, RANSAC) if needed.

**PCA-based monitoring gives many false alarms.** The number of components may be too small, leaving part of the normal variation in the residual, or the training data may not cover all normal operating conditions. Choose the number of components by cross-validation, collect training data from different operating conditions, and build a separate model per operating regime if needed.

**A fault happens but SPE does not see it.** The number of components may be too large, so the fault direction is "explained" by the model; or the fault keeps the relation between variables and shows up only in T². Reduce the number of components and monitor both statistics together.

**The training data contains outliers.** PCA components and the one-class SVM boundary shift towards them. Use robust PCA, choose ν in one-class SVM slightly above the expected contamination rate, or first remove obvious outliers with a simple method.

**One-class SVM flags either everything or nothing.** Scaling was skipped or the kernel width is wrong. Standardise the features; start γ from the median of pairwise distances and tune it by looking at the false alarm rate on a small validation set.

**One-class SVM is very slow on large data.** The kernel matrix grows as $n^2$. Train on a sample, approximate the kernel with the Nyström method, or switch to methods that scale, such as [Isolation Forest](#anomali-yuksek-boyut).

**In short:** find influential observations with leverage and Cook's distance, set the number of components and the coverage of the training data right in PCA monitoring, use T² and SPE together, and take care with scaling, γ and ν in one-class SVM.

## Test yourself

<details><summary>1. A regression with 3 parameters (intercept included) has 30 observations. What is the $2p/n$ leverage threshold? What is the average leverage?</summary>

The average leverage is $p/n = 3/30 = 0.1$ and the threshold is $2p/n = 0.2$.
</details>

<details><summary>2. An observation has a small raw residual but a very large Cook's distance. How is this possible?</summary>

The observation has high leverage: it lies far from the others in the explanatory variables and has pulled the regression line towards itself. Because the line has moved close to it, its raw residual stays small; but removing it changes all fitted values a lot. Cook's distance captures this effect through the factor $h_{ii}/(1 - h_{ii})^2$.
</details>

<details><summary>3. In a PCA model, a sensor failed and its relation to the other sensors broke. Which statistic grows: T² or SPE?</summary>

SPE. The fault breaks the usual relation between variables, so the observation moves away from the subspace and the reconstruction error grows. If all variables had gone to extreme values together while keeping the relation, T² would grow.
</details>

<details><summary>4. ν = 0.02 was chosen for a one-class SVM on 1000 training observations. At most how many training observations lie outside the boundary? At least how many support vectors are there?</summary>

At most $\nu n = 20$ observations lie outside and there are at least 20 support vectors. Each observation outside has multiplier $1/(\nu n) = 1/20$, and since the multipliers sum to 1, there can be at most 20 of them.
</details>

<details><summary>5. Why do one-class SVM with an RBF kernel and SVDD give the same result?</summary>

With the RBF kernel $K(x, x) = 1$, so all points lie on the surface of a unit sphere in feature space. For points on this surface, finding the smallest enclosing sphere and finding the hyperplane that separates them from the origin with the largest margin become the same problem.
</details>

<details><summary>6. A one-class SVM makes almost no errors in training but gives a high false alarm rate on new normal data. What should change?</summary>

The kernel may be too narrow: the model has memorised the data by drawing small islands around the training points. Widen the kernel (lower γ), check that the features are standardised, and tune on a separate validation set by looking at the false alarm rate.
</details>

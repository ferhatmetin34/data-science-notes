## Why this topic?

A **mixture model** is a probability model that assumes the data comes from several different subgroups, each with its own probability distribution. Which subgroup each example comes from is not known; the model estimates the subgroups' distributions and which group each example may have come from at the same time.

A **Gaussian mixture model (GMM)** is a mixture model in which each subgroup is represented by a normal (Gaussian) distribution. Each **component** is defined by three things: a mean (the centre of the group), a covariance matrix (how much the group spreads and in which direction it stretches), and a weight (how much of the data comes from this group). When a GMM is used for clustering, it gives each example not a single cluster but its **probability** of belonging to each cluster; this is called **soft assignment**.

Compared with [K-Means](#kmeans), a GMM has two advantages. First, K-Means sees all clusters as circles of the same size; a GMM learns a separate covariance for each component, so it can also model tilted, elongated clusters of different sizes. Second, K-Means puts every example firmly in one cluster; for an example between two clusters a GMM can say "60% the first cluster, 40% the second". This information about uncertainty is often at least as valuable as the cluster itself when making decisions.

Besides clustering, a GMM is a **density estimation** method: because it learns the probability distribution of the data, it can say how ordinary each new example is. This is why it is used in [anomaly detection](#anomali-istatistik) tasks such as flagging unusual transactions at a bank, in speaker recognition in speech processing, and in separating a fixed background from moving objects in image processing.

**In short:** a GMM models the data as a mixture of several normal distributions; unlike K-Means, it captures tilted clusters of different sizes and gives each example probabilities of belonging to the clusters.

## The model: a sum of a few normal distributions

Let us start with a one-dimensional example. Looking at the histogram of delivery times in a courier app, we see two peaks: one around 25 minutes and the other around 50 minutes. The likely reason is a mix of two kinds of order: deliveries within the same district and deliveries between districts. No order records its kind, but the distribution of the data looks very much like the sum of two normal distributions. A GMM estimates exactly this sum:

$$p(x) = \sum_{k=1}^{K} \pi_k\,\mathcal{N}(x \mid \mu_k, \Sigma_k)$$

**Terms:**
- $p(x)$: the probability density the model gives for point $x$; the more ordinary the value of $x$, the larger it is.
- $K$: the number of components.
- $\pi_k$: the weight (mixing proportion) of component $k$; the share of the data that comes from this component. The weights are positive and add up to 1.
- $\mathcal{N}(x \mid \mu_k, \Sigma_k)$: the density at $x$ of the normal distribution with mean $\mu_k$ and covariance $\Sigma_k$.
- $\mu_k$: the mean, that is the centre, of component $k$.
- $\Sigma_k$: the covariance matrix of component $k$. In one dimension it is just the variance ($\sigma_k^2$); in two or more dimensions it defines an ellipse showing in which direction and how far the component stretches.

In one dimension the density of the normal distribution is:

$$\mathcal{N}(x \mid \mu, \sigma) = \frac{1}{\sigma\sqrt{2\pi}}\exp\!\left(-\frac{(x-\mu)^2}{2\sigma^2}\right)$$

**Terms:**
- $\mu$: the mean of the distribution; the density takes its largest value here.
- $\sigma$: the standard deviation, the width of the distribution. About 68% of the values lie within $\mu \pm \sigma$ and 95% within $\mu \pm 2\sigma$.
- $\exp(\cdot)$: the exponential function; it shrinks quickly as $x$ moves away from the mean.

**In short:** a GMM writes the density of the data as a sum of weighted normal distributions; each component has a centre, a spread and a weight.

## Responsibility: a point's probability of belonging to each component

Once the model is built, the component a point may have come from is computed with Bayes' rule. This probability is called the **responsibility**: it shows how "responsible" component $k$ is for explaining point $i$.

$$\gamma_{ik} = \frac{\pi_k\,\mathcal{N}(x_i \mid \mu_k, \Sigma_k)}{\sum_{j=1}^{K} \pi_j\,\mathcal{N}(x_i \mid \mu_j, \Sigma_j)}$$

**Terms:**
- $\gamma_{ik}$: the probability that point $i$ came from component $k$. For each point it sums to 1 over all components.
- Numerator: the product of component $k$'s weight and its density at the point; how well this component explains the point.
- Denominator: the same product summed over all components; the divisor that makes the probabilities add up to 1.

In the delivery time example, a 27-minute order is very close to the narrow component around 25 minutes, so it is most likely a same-district delivery; a 38-minute order lies between the two components and both get a meaningful probability. K-Means would put this second order firmly in one cluster too.

**In short:** the responsibility is a point's probability of belonging to each component; it is the product of the component's weight and its density at that point, divided by the sum of the same products.

## The EM algorithm: chicken or egg?

The difficulty in training a GMM is this: if we knew which component each point came from, we could easily compute each component's mean and variance; if we knew the components, we could compute the points' responsibilities. We know neither. The **EM (Expectation-Maximization) algorithm** is a general estimation method that breaks this loop in models with unobserved (latent) variables: it estimates one of the unknowns, updates the other accordingly, and repeats this in turn (Dempster, Laird and Rubin, 1977).

For a GMM, EM repeats two steps:

**E step (expectation):** with the current components, it computes each point's responsibilities $\gamma_{ik}$ with the formula above.

**M step (maximization):** it recomputes each component as the mean of the points weighted by their responsibilities:

$$N_k = \sum_{i=1}^{n}\gamma_{ik}, \qquad \pi_k = \frac{N_k}{n}, \qquad \mu_k = \frac{1}{N_k}\sum_{i=1}^{n}\gamma_{ik}\,x_i, \qquad \Sigma_k = \frac{1}{N_k}\sum_{i=1}^{n}\gamma_{ik}\,(x_i-\mu_k)(x_i-\mu_k)^{\top}$$

**Terms:**
- $N_k$: the "effective number of points" in component $k$; the sum of the responsibilities. It can be fractional.
- $n$: the total number of points.
- $\pi_k$: the new weight; the component's share.
- $\mu_k$: the new mean; each point contributes in proportion to its probability of belonging to this component.
- $\Sigma_k$: the new covariance; the mean of the points' deviations from the new mean, again weighted by responsibility. In one dimension $\sigma_k^2 = \frac{1}{N_k}\sum_i \gamma_{ik}(x_i-\mu_k)^2$.
- $(\cdot)^{\top}$: the transpose; it turns a column vector into a row vector. The product of a column and a row gives a matrix.

The similarity to the two steps of K-Means is clear. The assignment step of K-Means corresponds to the E step and the centre update to the M step. The difference is that K-Means gives each point entirely to a single cluster (with weight 1 or 0), while EM shares each point among the components according to its probabilities.

An important property of EM is that at no step does it lower the **log-likelihood** of the data ($\sum_i \log p(x_i)$, a measure of how well the model explains the data). The algorithm therefore always converges somewhere; but like K-Means, the point it finds is a local optimum and depends on the start.

**In short:** EM repeats computing the responsibilities (E) and updating the components as averages weighted by those responsibilities (M); the log-likelihood rises or stays the same at each step and the algorithm stops at a local optimum.

## Why does EM give these formulas? A derivation

This section shows step by step where the EM steps come from and why they never lower the log-likelihood. We gave the intuition above; here we reach the same result with mathematics.

### 1. The goal: maximum likelihood, and why it cannot be solved directly

We estimate the parameters of a GMM ($\theta = \{\pi_k, \mu_k, \Sigma_k\}$) by the principle of **maximum likelihood**: we look for the parameters that make the observed data most probable. Since the examples are assumed independent, the log-likelihood is the sum of the log-densities of the examples:

$$\ell(\theta) = \sum_{i=1}^{n} \log \sum_{k=1}^{K} \pi_k\,\mathcal{N}(x_i \mid \mu_k, \Sigma_k)$$

**Terms:**
- $\ell(\theta)$: the log-likelihood; the better the parameters explain the data, the larger it is.
- $\theta$: all the parameters of the model.
- The inner sum: the mixture density $p(x_i)$ of one example.

For a single normal distribution the logarithm cancels the exponential, and setting the derivative to zero gives closed formulas for the mean and the variance. Here, however, there is a **sum** inside the logarithm; the $\log$ cannot move inside the sum, and setting the derivative to zero gives complicated equations in which each parameter depends on all the others. There is no closed-form solution.

### 2. Adding a latent variable makes the problem easy

Imagine a **latent variable** $z_i$ showing which component each example comes from: $z_{ik} = 1$ if example $i$ comes from component $k$, and $z_{ij} = 0$ for the other components. If $z$ were known, the **complete-data log-likelihood** would be:

$$\ell_c(\theta) = \sum_{i=1}^{n}\sum_{k=1}^{K} z_{ik}\Big[\log \pi_k + \log \mathcal{N}(x_i \mid \mu_k, \Sigma_k)\Big]$$

**Terms:**
- $\ell_c(\theta)$: the log-likelihood when both $x$ and $z$ are known.
- $z_{ik}$: 1 if example $i$ comes from component $k$, 0 otherwise.

In this expression the logarithm is no longer outside a sum but inside each term. Each component deals only with its own examples, so each component's mean is the mean of its examples, its covariance the covariance of its examples, and its weight the share of its examples. The problem is that we do not know $z$.

### 3. A lower bound from Jensen's inequality

Instead of the unknown $z$, let us choose for each example any probability distribution $q_{ik}$ over the components ($q_{ik} \ge 0$, $\sum_k q_{ik} = 1$). If we multiply and divide the inside of the logarithm by $q_{ik}$ and apply **Jensen's inequality**, which follows from the logarithm being concave ($\log \sum_k q_k a_k \ge \sum_k q_k \log a_k$), we get:

$$\log \sum_{k} \pi_k\,\mathcal{N}(x_i \mid \mu_k, \Sigma_k) = \log \sum_{k} q_{ik}\,\frac{\pi_k\,\mathcal{N}(x_i \mid \mu_k, \Sigma_k)}{q_{ik}} \;\ge\; \sum_{k} q_{ik}\,\log \frac{\pi_k\,\mathcal{N}(x_i \mid \mu_k, \Sigma_k)}{q_{ik}}$$

**Terms:**
- $q_{ik}$: a probability we choose that example $i$ came from component $k$; for now it is free.
- Right-hand side: a **lower bound** on the log-likelihood; it holds for every choice of $q$. Call its sum over all examples $\mathcal{B}(q, \theta)$.

Jensen's inequality becomes an equality when the ratio inside the logarithm is the same for all $k$. That means $q_{ik}$ must be proportional to $\pi_k\,\mathcal{N}(x_i \mid \mu_k, \Sigma_k)$, that is, exactly equal to the **responsibility** $\gamma_{ik}$. So the E step is not an arbitrary intuition: it is the only choice of $q$ that makes the lower bound **touch** the log-likelihood at the current parameters.

### 4. The M step: maximising the lower bound over the parameters

With $q = \gamma$ fixed, the part of the lower bound that depends on the parameters is:

$$\mathcal{Q}(\theta) = \sum_{i=1}^{n}\sum_{k=1}^{K} \gamma_{ik}\Big[\log \pi_k + \log \mathcal{N}(x_i \mid \mu_k, \Sigma_k)\Big]$$

This is the complete-data log-likelihood with the unknown $z_{ik}$ replaced by its expected value $\gamma_{ik}$ (this is where the "expectation" in the name comes from). The logarithm is again inside the terms, and each parameter can be maximised separately:

- **Mean:** the derivative of $\log \mathcal{N}$ with respect to $\mu_k$ is $\Sigma_k^{-1}(x_i - \mu_k)$. The equation $\sum_i \gamma_{ik}\,\Sigma_k^{-1}(x_i - \mu_k) = 0$ gives $\mu_k = \sum_i \gamma_{ik} x_i / N_k$: the responsibility-weighted mean.
- **Covariance:** the same procedure with respect to $\Sigma_k$ gives $\Sigma_k = \frac{1}{N_k}\sum_i \gamma_{ik}(x_i-\mu_k)(x_i-\mu_k)^{\top}$: the weighted covariance.
- **Weights:** the $\pi_k$ are constrained to add up to 1. Setting to zero the derivative of $\sum_k N_k \log \pi_k + \lambda(1 - \sum_k \pi_k)$ with a [Lagrange multiplier](#kisitli-opt) gives $N_k / \pi_k = \lambda$; the constraint then gives $\lambda = n$ and $\pi_k = N_k / n$.

These are exactly the M-step formulas given above.

### 5. Why does the log-likelihood never fall?

Let the old parameters be $\theta^{\text{old}}$ and the new ones $\theta^{\text{new}}$. A chain of three steps follows:

$$\ell(\theta^{\text{new}}) \;\ge\; \mathcal{B}(\gamma, \theta^{\text{new}}) \;\ge\; \mathcal{B}(\gamma, \theta^{\text{old}}) \;=\; \ell(\theta^{\text{old}})$$

The first inequality comes from $\mathcal{B}$ being a lower bound for every $q$. The second comes from the M step maximising $\mathcal{B}$ over $\theta$. The final equality comes from the E step making the lower bound touch the log-likelihood at the old parameters. So EM raises the log-likelihood or leaves it unchanged in every round. But this chain only guarantees a local improvement; it does not say that EM will find the best (global) solution.

### 6. A trap of maximum likelihood: a component collapsing onto one point

For a GMM, the maximum likelihood problem actually has no finite maximum. If a component's mean lands exactly on a data point and its variance goes to zero, the density at that point, $1/(\sigma\sqrt{2\pi})$, goes to infinity and the log-likelihood grows without bound (Bishop, 2006, section 9.2.1). Such a solution does not explain the data; it only memorises a single point. In practice this is prevented by adding a small value to the diagonal of the covariance (`reg_covar` in scikit-learn) or by a Bayesian approach that puts prior distributions on the parameters.

Another theoretical detail is **label switching**: if the component numbers are swapped, the model is the same. So the "component 1" of two different runs on the same data can be different groups; components should be matched by their means, not their numbers.

**In short:** because of the sum inside the log, the maximum likelihood solution of a GMM cannot be found in closed form. EM builds a lower bound with Jensen's inequality; the E step makes this bound touch the log-likelihood (computes the responsibilities), and the M step maximises the bound over the parameters (weighted averages). This structure guarantees that the log-likelihood never falls, but it does not guarantee the global optimum.

## Worked example: six delivery times, one round of EM

The delivery times of six orders are 22, 25, 28, 45, 50 and 53 minutes. We start with two components and deliberately choose a poor start: $\mu_1 = 20$, $\mu_2 = 40$, a standard deviation of $\sigma = 10$ for both components, and weights $\pi_1 = \pi_2 = 0.5$.

**E step.** For each order we compute the weighted density of both components and the responsibilities. For 22 minutes, for example, the density of the first component is $\frac{1}{10\sqrt{2\pi}}\exp\!\left(-\frac{(22-20)^2}{200}\right) = 0.0399 \times 0.980 = 0.0391$; multiplied by the weight it becomes $0.0196$. The same calculation for the second component gives $0.0040$. The responsibility is $\gamma_{11} = 0.0196 / (0.0196 + 0.0040) = 0.83$.

| Time (min) | $\pi_1\,\mathcal{N}(x \mid 20, 10)$ | $\pi_2\,\mathcal{N}(x \mid 40, 10)$ | $\gamma_{i1}$ | $\gamma_{i2}$ |
|---|---|---|---|---|
| 22 | 0.01955 | 0.00395 | 0.832 | 0.168 |
| 25 | 0.01760 | 0.00648 | 0.731 | 0.269 |
| 28 | 0.01448 | 0.00971 | 0.599 | 0.401 |
| 45 | 0.00088 | 0.01760 | 0.047 | 0.953 |
| 50 | 0.00022 | 0.01210 | 0.018 | 0.982 |
| 53 | 0.00009 | 0.00857 | 0.010 | 0.990 |

The 28-minute order is still undecided: because the second component's centre is at 40, it also gets a probability of 40%.

**M step.** The effective number of points of the first component is $N_1 = 0.832 + 0.731 + 0.599 + 0.047 + 0.018 + 0.010 = 2.237$, and of the second $N_2 = 6 - 2.237 = 3.763$. The new weights are $\pi_1 = 2.237/6 = 0.373$ and $\pi_2 = 0.627$. The new mean is found by weighting the times by the responsibilities:

$$\mu_1 = \frac{0.832 \cdot 22 + 0.731 \cdot 25 + 0.599 \cdot 28 + 0.047 \cdot 45 + 0.018 \cdot 50 + 0.010 \cdot 53}{2.237} = \frac{56.9}{2.237} = 25.44$$

The same calculation gives $\mu_2 = 44.14$, $\sigma_1 = 4.75$ and $\sigma_2 = 10.28$. The first component moved left into the middle of the short deliveries and became narrower; the second moved right. The log-likelihood rose from $-24.34$ to $-22.03$.

**Later rounds.** In the second round the 28-minute order's probability of belonging to the first component rises to 0.79, and in the third to 0.93. When the algorithm converges the components are $\mu_1 = 25$, $\sigma_1 = 2.45$ and $\mu_2 = 49.33$, $\sigma_2 = 3.30$; the weights are 0.5 and 0.5 and the log-likelihood is $-18.94$. Because the two groups are far apart in this example, in the end all responsibilities are close to 0 or 1 and the result is the same as K-Means. Had the groups overlapped, the responsibilities would have stayed at intermediate values.

**In short:** in a single round of EM the poor starting points moved towards the two groups of the data; within a few rounds the components captured the two kinds of delivery separately.

## Covariance types

In two or more dimensions each component's covariance matrix defines an ellipse. How free the matrix is determines both the flexibility of the model and the number of parameters that must be estimated. scikit-learn offers four options:

| Type | Shape of the component | Covariance parameters per component ($d$ dimensions) | $d = 2$ | $d = 50$ |
|---|---|---|---|---|
| `full` | Each component its own tilted, elongated ellipse | $d(d+1)/2$ | 3 | 1275 |
| `tied` | All components share the same ellipse | $d(d+1)/2$ (once, in total) | 3 | 1275 |
| `diag` | Axis-aligned ellipse | $d$ | 2 | 50 |
| `spherical` | Circle (the same spread in every direction) | 1 | 1 | 1 |

`full` is the most flexible option, but as the dimension grows the number of parameters grows with the square of the dimension; on 50-dimensional data, 1275 covariance values must be estimated for a single component, and with little data this estimate becomes unreliable. In such cases `diag`, or first reducing the dimension with [PCA](#pca), is more robust. `tied` is both flexible and economical when the clusters share the same shape but sit in different places.

**The link between a GMM and K-Means.** Consider a GMM in which all components are `spherical` with the same small variance and the weights are equal. As the variance goes to zero, a point's probability of belonging to the nearest centre goes to 1 and to the others to 0; the responsibilities turn into hard assignments and EM becomes K-Means itself (Bishop, 2006, section 9.3.2). So K-Means can be seen as the most restricted, "hard" limiting case of a GMM.

**In short:** the covariance type sets the shape of the components; `full` is the most flexible but has the most parameters, and `spherical` is the most restricted option. A `spherical` GMM with equal variances going to zero turns into K-Means.

## How to choose the number of components

As the number of components grows, the log-likelihood almost always increases, because more components fit the data more closely. So $K$ cannot be chosen with the log-likelihood itself; a criterion that penalises the complexity of the model is needed. The two most common criteria are BIC and AIC:

$$\text{BIC} = -2\,\log \hat{L} + p\,\log n, \qquad \text{AIC} = -2\,\log \hat{L} + 2p$$

**Terms:**
- $\log \hat{L}$: the highest log-likelihood of the model on the training data.
- $p$: the number of free parameters in the model (means, covariance values and $K-1$ weights).
- $n$: the number of examples.
- $\log n$: BIC's penalty per parameter. When $n > 7$, $\log n > 2$, so BIC penalises more heavily than AIC and usually chooses fewer components.

For both criteria the $K$ giving the smallest value is chosen. If the true model is among the candidates, BIC tends towards the right $K$ as the number of examples grows; AIC favours predictive performance and tends to choose slightly more components.

A second route is the **Bayesian GMM**: by putting a prior distribution on the component weights, it starts with more components than needed and pushes the weights of components that do not help explain the data towards zero. In scikit-learn it is available as `BayesianGaussianMixture`. The smaller the strength of the prior (`weight_concentration_prior`), the fewer components stay active.

**In short:** choose $K$ not by the log-likelihood but by BIC or AIC, which penalise complexity; BIC tends to choose fewer components and AIC more. A Bayesian GMM switches off unneeded components by itself.

## Where do the sources differ?

| Topic | Difference | What to do |
|---|---|---|
| The sign of BIC | scikit-learn and most textbooks define BIC as $-2\log\hat{L} + p\log n$, where a **smaller** value is better. R's widely used `mclust` package uses $2\log\hat{L} - p\log n$, where a **larger** value is better | Check the direction according to the library; the ranking is the same, only the sign is reversed |
| Link to K-Means | Some presentations say "a spherical GMM is K-Means" | This is only true in the limit of equal weights and a shared variance going to zero; an ordinary spherical GMM makes soft assignments and each component learns its own variance |
| Initialisation | scikit-learn initialises the responsibilities with K-Means (`init_params="kmeans"`); many textbook presentations start with random means | A random start gets stuck in local optima more often; try several starts with `n_init` |
| Covariance regularisation | scikit-learn adds a small value to the diagonal of the covariance (`reg_covar = 1e-6`); the pure EM in textbooks does not | This addition stops a component from collapsing onto a single point; raise the value if collapse is a problem |

**In short:** the direction of BIC varies from library to library, and "spherical GMM = K-Means" is only true in a limiting case; scikit-learn also uses a K-Means start and a small covariance regularisation.

## Simulation: EM step by step

The simulation lets you run EM step by step on four different datasets. "1 EM step" performs one E and one M step; "Run to convergence" runs until the log-likelihood no longer rises; "New start" picks other starting centres on the same data. Changing the covariance type shows how the shape of the ellipses is restricted.

<!-- sim -->

A few things worth trying (the numbers are averages over 10 different datasets for each setting):

- **Tilted, elongated clusters, $k = 3$:** with a `full` covariance the mean ARI is 0.84, and BIC chooses $k = 3$ on all 10 datasets. With `diag` the ARI falls to 0.46 and with `spherical` to 0.50; because the ellipses cannot tilt, they cut the long clusters, and BIC asks for 4 or 5 components to make up for it. The worst result with `full` is 0.46: some starts stay in a local optimum, and "New start" usually fixes this.
- **Clusters of different sizes:** with `full` the ARI is 0.95; points on the edge of the large cluster are not given to the small clusters, because each component learns its own spread. The mean number of undecided points is below 1.
- **Two overlapping clusters, $k = 2$:** the ARI stays at 0.57, because the two groups genuinely overlap. On average 40 of the 200 points are undecided (their highest probability is below 0.8); the GMM says openly that it does not know which group these points came from.
- **Three round clusters, `spherical`:** the ARI is 1.00 and 5.5 EM steps on average are enough. In this case a GMM and K-Means give the same result.

**In short:** when the covariance type does not fit the shape of the data, both the clusters and the number of components chosen by BIC go wrong; with overlapping groups, the GMM's most valuable output is showing the undecided points.

## In Python

We ran three experiments. In the first, on 20 different synthetic datasets, we tilted and stretched the clusters with a linear transformation and compared K-Means with the four covariance types. In the second, on data truly made of 4 components, we checked which $k$ BIC and AIC choose, and ran a Bayesian GMM starting with 10 components on the same data. In the third, on two overlapping clusters, we measured how well the probabilities given by the GMM match the actual accuracy.

```python
import numpy as np, pandas as pd, warnings
from sklearn.datasets import make_blobs
from sklearn.cluster import KMeans
from sklearn.mixture import GaussianMixture, BayesianGaussianMixture
from sklearn.metrics import adjusted_rand_score as ari
warnings.filterwarnings("ignore")

# 1) Tilted, elongated clusters: K-Means vs four covariance types (20 different datasets)
results = {"K-Means": [], "GMM full": [], "GMM tied": [], "GMM diag": [], "GMM spherical": []}
for s in range(20):
    X, y = make_blobs(600, centers=3, random_state=s)
    X = X @ np.array([[0.6, -0.64], [-0.41, 0.85]])          # linear transformation that tilts and stretches the clusters
    results["K-Means"].append(ari(y, KMeans(3, n_init=10, random_state=0).fit_predict(X)))
    for cv in ["full", "tied", "diag", "spherical"]:
        g = GaussianMixture(3, covariance_type=cv, n_init=5, random_state=0).fit(X)
        results[f"GMM {cv}"].append(ari(y, g.predict(X)))
print("ARI on tilted clusters (mean / worst over 20 datasets):")
print(pd.DataFrame({k: [np.mean(v), np.min(v)] for k, v in results.items()}, index=["mean", "worst"]).round(2).to_string())

# 2) Choosing the number of components: there are truly 4; which k do BIC and AIC choose?
X, y = make_blobs([300, 300, 150, 80], centers=[[0, 0], [5, 1], [2, 5], [7, 6]], cluster_std=[1.2, 0.8, 1.0, 0.5], random_state=4)
table = []
for k in range(1, 9):
    g = GaussianMixture(k, covariance_type="full", n_init=5, random_state=0).fit(X)
    table.append({"k": k, "log-likelihood": round(g.score(X) * len(X), 1), "AIC": round(g.aic(X), 1), "BIC": round(g.bic(X), 1)})
table = pd.DataFrame(table).set_index("k")
print("\n", table.to_string(), sep="")
print("k chosen by BIC:", table["BIC"].idxmin(), "| k chosen by AIC:", table["AIC"].idxmin())

# 3) Bayesian GMM: starts with 10 components and pushes the weights of unneeded ones towards zero
bg = BayesianGaussianMixture(n_components=10, weight_concentration_prior=0.01, max_iter=1000, random_state=0).fit(X)
print("Bayesian GMM weights:", np.round(np.sort(bg.weights_)[::-1], 3), "| components with weight above 0.01:", int((bg.weights_ > 0.01).sum()))

# 4) How reliable are the probabilities? Two overlapping clusters
X, y = make_blobs(4000, centers=[[0, 0], [2.2, 0]], cluster_std=1.0, random_state=7)
g = GaussianMixture(2, n_init=5, random_state=0).fit(X)
p = g.predict_proba(X); pred = p.argmax(1)
if ari(y, pred) < 0 or np.mean(pred == y) < 0.5: pred = 1 - pred      # match component numbers to class numbers
conf = p.max(1)
bins = pd.cut(conf, [0.5, 0.6, 0.7, 0.8, 0.9, 0.99, 1.0])
print("\n", pd.DataFrame({"points": pd.Series(bins).value_counts().sort_index(),
                          "mean confidence": pd.Series(conf).groupby(bins, observed=False).mean().round(3),
                          "actual accuracy": pd.Series(pred == y).groupby(bins, observed=False).mean().round(3)}).to_string(), sep="")
```

Output:

```
ARI on tilted clusters (mean / worst over 20 datasets):
       K-Means  GMM full  GMM tied  GMM diag  GMM spherical
mean      0.77      0.86      0.94      0.72           0.75
worst     0.40      0.45      0.55      0.34           0.38

   log-likelihood     AIC     BIC
k                                
1         -3858.7  7727.3  7750.9
2         -3611.4  7244.7  7296.7
3         -3362.8  6759.7  6839.9
4         -3200.6  6447.3  6555.9
5         -3197.3  6452.6  6589.5
6         -3197.4  6464.8  6630.0
7         -3193.1  6468.2  6661.8
8         -3193.9  6481.8  6703.7
k chosen by BIC: 4 | k chosen by AIC: 4
Bayesian GMM weights: [0.366 0.357 0.179 0.096 0.001 0.    0.    0.    0.    0.   ] | components with weight above 0.01: 4

             points  mean confidence  actual accuracy
(0.5, 0.6]      281            0.551            0.562
(0.6, 0.7]      302            0.650            0.639
(0.7, 0.8]      330            0.751            0.736
(0.8, 0.9]      583            0.855            0.834
(0.9, 0.99]    1532            0.959            0.935
(0.99, 1.0]     972            0.996            0.990
```

We can read the results as follows:

1. **The best result comes when the covariance type fits the true structure of the data.** Because all three clusters in this data were tilted by the same transformation, the true model is `tied`: all clusters share the same ellipse. `tied` gave the best result with 0.94. `full` can also express this structure, but because it estimates a separate covariance for each component, its larger number of parameters got it stuck in local optima more often (mean 0.86, worst 0.45). `diag` with axis-aligned ellipses (0.72) and `spherical` with circles (0.75) did worse even than K-Means (0.77); tilted clusters cannot be expressed with these shapes.
2. **BIC and AIC found the true number of components on this data.** Both took their smallest value at $k = 4$. The log-likelihood barely rose after $k = 4$ (from $-3200.6$ to $-3193.1$); this small gain did not cover the penalty of the extra parameters. A notable detail: the log-likelihood at $k = 6$ is slightly lower than at $k = 5$. In theory more components can never be worse; this difference shows that EM stopped in a worse local optimum at $k = 6$.
3. **The Bayesian GMM switched off the unneeded components.** Starting with 10 components, the model gave meaningful weight to 4 (0.366, 0.357, 0.179 and 0.096); the weights of the other 6 components fell below 0.001. This is very close to the true weights (0.36, 0.36, 0.18 and 0.10 for 300, 300, 150 and 80 examples).
4. **The GMM's probabilities are reliable.** On two overlapping clusters, when the model gave a point a probability of 55% the prediction was correct 56% of the time, at 75% it was correct 74% of the time, and above 99% it was correct 99% of the time. This shows that the probabilities are [calibrated](#kalibrasyon). It is a consequence of this data truly being generated from two normal distributions; if the data is not normally distributed, the probabilities will not be this reliable.

**In short:** choose the covariance type to fit the shape of the data, set the number of components with BIC or with a Bayesian GMM, and use several starts. When the model's assumptions hold, the probabilities a GMM gives reflect the real uncertainty well.

## Common problems and how to fix them

**The log-likelihood comes out huge or infinite, and a component collapses onto a single point.** This is the singularity problem described above. Raise `reg_covar` (for example from `1e-6` to `1e-3`), scale the features, reduce the number of components, or use `BayesianGaussianMixture`. If the data has many repeated values (for example a column that is always 0), that column also causes collapse; remove such columns first.

**The results differ between runs.** EM gets stuck in local optima. Raise `n_init` (for example to 5–10); scikit-learn keeps the run with the highest log-likelihood. Component numbers changing between runs (label switching) is not an error; match the components by their means.

**The model is slow or unstable in high dimensions.** With a `full` covariance the number of parameters grows with the square of the dimension and cannot be estimated from little data. Use `diag`, reduce the dimension first with [PCA](#pca), or choose `tied` if the components share the same shape.

**The clusters are not normally distributed (crescents, rings, very skewed distributions).** A GMM tries to approximate these shapes with several normal components and uses more than one component for a single cluster. If the goal is clustering, [DBSCAN or spectral clustering](#hiyerarsik) is more suitable; if the goal is density estimation, using extra components is not a problem. Applying a log transform to skewed numeric features first also helps.

**BIC and AIC choose different $k$.** This is common, because AIC's penalty is lighter. If the goal is to find the true structure of the data, prefer BIC; if it is a good density estimate for new data, prefer AIC or the log-likelihood on a separate validation set. If neither has a clear minimum, the data may have no clear cluster structure.

**In short:** use regularisation for collapsing components, several starts for local optima, a more restricted covariance for high dimensions, and another clustering method for non-normal clusters.

## Test yourself

<details><summary>1. A point's weighted densities for two components are 0.03 and 0.01. What are the responsibilities?</summary>

$\gamma_1 = 0.03 / (0.03 + 0.01) = 0.75$ and $\gamma_2 = 0.25$. The point belongs to the first component with probability 75%.
</details>

<details><summary>2. The responsibilities of three points for a component are 1, 0.5 and 0; the points are 10, 20 and 30. What are this component's mean and weight in the M step?</summary>

$N_k = 1 + 0.5 + 0 = 1.5$. The mean is $\mu_k = (1 \times 10 + 0.5 \times 20 + 0 \times 30) / 1.5 = 20 / 1.5 = 13.33$. The weight is $\pi_k = 1.5 / 3 = 0.5$.
</details>

<details><summary>3. Why does EM never lower the log-likelihood at any step?</summary>

The E step makes the lower bound from Jensen's inequality equal to the log-likelihood at the current parameters. The M step raises this lower bound over the parameters. Because the lower bound always stays below the log-likelihood, the new log-likelihood is at least as large as the old value.
</details>

<details><summary>4. How many parameters does a 5-component GMM with full covariance have on 20-dimensional data?</summary>

Each component has 20 means and $20 \times 21 / 2 = 210$ covariance values, that is 230. For five components that is 1150, plus 4 independent weights: 1154 in total. With `diag` the number falls to $5 \times (20 + 20) + 4 = 204$.
</details>

<details><summary>5. During training a GMM's log-likelihood suddenly became very large and one component's variance became almost zero. What happened and what should you do?</summary>

A component collapsed onto a single data point (or several points with the same value). Because the density at that point goes to infinity, the log-likelihood grows meaninglessly. Raise `reg_covar`, examine repeated values, or reduce the number of components.
</details>

<details><summary>6. You applied a GMM to customers' spending data at a bank. One customer's density is very low under every component. What does this mean?</summary>

The customer resembles no segment; it is an unusual profile according to the distribution the model learned. This is why a GMM's density estimate is used in anomaly detection: examples whose $p(x)$ falls below a threshold are flagged for review.
</details>

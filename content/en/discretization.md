## Why this topic?

**Discretization (binning)** means splitting the range of a continuous variable into a limited number of consecutive intervals and replacing each value with the label of the interval it falls in. Each interval is called a **bin**, and the values that separate the intervals are called **cut points**. For example, when age is split into four bins such as "18–24", "25–39", "40–59" and "60 and over", the value of a 33-year-old is no longer 33 but the bin "25–39".

Binning a continuous variable looks like throwing information away at first sight, and that is exactly what it does: two people aged 26 and 38 in the same bin are now identical in the model's eyes. Binning is nevertheless used very widely, because it buys some things in return:

- **It brings nonlinear relationships into a linear model.** Logistic regression expresses the effect of age with a single slope, yet the accident risk of drivers is high among the young, low in middle age and high again in old age. Splitting age into bins and giving each bin its own coefficient captures this U shape.
- **It limits the influence of outliers.** A customer with an income of 900 thousand TL cannot drag the model alone once they fall into the "100 thousand TL and over" bin.
- **It gives missing values a natural place.** "Unknown" becomes a bin of its own and enters the model with its own risk.
- **It makes models interpretable and auditable.** In credit scoring each bin receives a number of points, and a customer can be told "you received 15 points because you have been employed for less than 12 months".
- **Some algorithms need categorical inputs.** Multinomial Naive Bayes and association rules (Apriori) cannot work with continuous variables directly. [Histogram-based boosting](#hist-boosting) also splits every variable into 255 bins first, for speed.

The price is just as clear: the information inside a bin is lost, artificial jumps appear at the bin edges (age 40 suddenly looking very different from age 39), and choosing the edges by looking at the data carries a risk of fitting the noise in the data (overfitting).

**In short:** discretization splits a continuous variable into intervals; it makes nonlinear relationships, outliers and missing values easier to handle and gives interpretable models, but it gives up the information inside each bin and the continuity at the edges.

## A map of the methods

Binning methods are classified along a few axes (Dougherty, Kohavi and Sahami, 1995; Liu et al., 2002; García et al., 2013):

- **Unsupervised and supervised:** unsupervised methods choose the edges by looking only at the variable's own distribution. Supervised methods also use the target and try to put the edges where the behaviour of the target changes.
- **Top-down (splitting) and bottom-up (merging):** splitting methods start with a single bin and cut it into pieces (decision tree, MDLP). Merging methods start with many fine bins and merge similar neighbours (ChiMerge, monotonic binning).
- **Univariate and multivariate:** all the methods here bin each variable separately. Methods that use interactions between variables during binning exist, but they are rare in practice.

Throughout this page we will work with a small example. A car insurance company knows the ages of 10 drivers and whether each of them filed a claim last year:

| Driver | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Age | 18 | 20 | 22 | 25 | 29 | 34 | 41 | 48 | 57 | 66 |
| Claim (1 = yes) | 1 | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 1 | 0 |

Four of the ten drivers filed a claim, so the overall claim rate is 0.40.

## Unsupervised methods

### Equal width

**Equal-width binning** is the method that splits the range between the smallest and the largest value of the variable into $k$ pieces of equal length. The bin width and the cut points are:

$$w = \frac{x_{\max} - x_{\min}}{k}, \qquad c_j = x_{\min} + j\,w \quad (j = 1, \dots, k-1)$$

**Terms:**
- $x_{\min}$, $x_{\max}$: the smallest and largest value of the variable in the training data.
- $k$: the number of bins, chosen by the user.
- $w$: the width of each bin, in the variable's own unit (here years).
- $c_j$: the $j$-th cut point. There are $k-1$ cut points for $k$ bins.

In the example, for $k = 3$ we get $w = (66 - 18)/3 = 16$ years and the cut points are 34 and 50. The bins are 18–34 (18, 20, 22, 25, 29: claim rate 3/5 = 0.60), 34–50 (34, 41, 48: 0/3 = 0) and 50–66 (57, 66: 1/2 = 0.50). The bins contain 5, 3 and 2 observations.

The weak spot of the method is skewed distributions. In a right-skewed variable such as income, a single customer with a very high income pulls $x_{\max}$ far up; most bins are almost empty and the bulk of the customers fall into the first bin. The method also depends on scale: binning the logarithm of income gives completely different edges.

### Equal frequency (quantile binning)

**Equal-frequency binning** is the method that puts the cut points at the variable's quantiles so that roughly the same number of observations falls into each bin:

$$c_j = \hat{F}^{-1}\!\left(\frac{j}{k}\right), \quad j = 1, \dots, k-1$$

**Terms:**
- $\hat{F}$: the empirical cumulative distribution function of the variable in the training data; the share of observations below a value.
- $\hat{F}^{-1}(j/k)$: the $j/k$ quantile, the value below which a share $j/k$ of the observations lies. For $k = 4$ these are the quartiles.

In the example, for $k = 3$ the 33.3% and 66.7% quantiles are 25 and 41. The bins are {18, 20, 22}, {25, 29, 34} and {41, 48, 57, 66}, with claim rates 0.67, 0.33 and 0.25. Because ten observations cannot be split into three equal groups, the bins hold 3, 3 and 4 observations.

Two theoretical properties of equal frequency matter. First, it is unaffected by any increasing transformation of the variable (logarithm, square root), because quantiles depend only on the ordering; equal width does not have this property. Second, it maximises the entropy of the binned variable: when every bin has probability $1/k$, $H(B) = \log k$, and no other binning can leave more variety than that. This is why equal frequency is the safest starting point among the methods that ignore the target. Its edges, however, know nothing about where the target changes: for a variable whose risk jumps at 30 minutes, the cut point may land at 27 or 33 minutes.

### k-means binning

**k-means binning** is the method that groups the one-dimensional values into $k$ clusters with [K-Means](#kmeans) and uses the midpoints between neighbouring cluster centres as cut points. The bins follow where the values are dense and put edges where there are natural gaps.

In the example the three cluster centres are 24.67 (18, 20, 22, 25, 29, 34), 44.5 (41, 48) and 61.5 (57, 66). The cut points are $(24.67 + 44.5)/2 = 34.58$ and $(44.5 + 61.5)/2 = 53$. In one dimension the cut points of k-means are always halfway between neighbouring centres, because a value is assigned to whichever centre is closer.

**In short:** unsupervised methods ignore the target. Equal width is sensitive to scale and skew; equal frequency is robust to skew and maximises entropy; k-means follows natural gaps. All three find the place where the risk changes only by luck.

## Supervised methods

Supervised methods ask: where should I put the edges so that the bin carries the most information about the target? The common language for measuring this is **entropy** and **information gain**.

For a binary target, the entropy of a set with event rate $p$ is $H(S) = -p\log_2 p - (1-p)\log_2(1-p)$. Entropy is 0 in a set where everyone filed a claim or nobody did; it is 1 bit in a half-and-half set. When a cut point $c$ splits the set into $S_1$ and $S_2$, the information gain is:

$$\text{Gain}(c) = H(S) - \left[\frac{|S_1|}{|S|} H(S_1) + \frac{|S_2|}{|S|} H(S_2)\right]$$

**Terms:**
- $H(S)$: the entropy before the cut; how uncertain the target is, in bits.
- $S_1$, $S_2$: the observations to the left and right of the cut; $|S_1|$ and $|S_2|$ are their counts.
- Square bracket: the weighted average entropy after the cut. The gain is how much the cut reduces uncertainty.

The statistical counterpart of information gain is **mutual information**: $\text{Gain}(c) = I(B; Y)$, the reduction in uncertainty about the target once the bin is known. This link ties the three methods below together.

In the example $H(S) = 0.971$ bits for $p = 0.4$. The best cut is at age 21 (between 20 and 22): on the left both drivers filed a claim ($H = 0$), on the right two of the eight did ($H(0.25) = 0.811$). The weighted entropy is $0.8 \times 0.811 = 0.649$ and the gain is $0.971 - 0.649 = 0.322$ bits. The other candidates gain less; the cut at 27 gains 0.256 bits and the cut at 44.5 only 0.006 bits.

Fayyad and Irani (1993) proved an important theorem: the cut point that minimises entropy always lies at a **boundary point**, that is, between two neighbouring values in the sorted data where the class changes. So it is enough to try only the places where the class changes, not every candidate, which speeds up the search considerably.

### Binning with a decision tree

**Tree-based binning** is the method that trains a [decision tree](#karar-agaci) on a single variable and uses the tree's cut points as bin edges. At each step the tree splits the leaf and the point that increase information gain (or reduce Gini impurity) the most. When to stop is decided by the user: the maximum number of leaves (`max_leaf_nodes`) and the minimum number of observations in a leaf (`min_samples_leaf`). The second parameter is critical: small leaves fit the noise and produce artificial bins with an event rate of 0.

### MDLP

**Binning with MDLP (the Minimum Description Length Principle)** is a method that splits top-down like a tree but decides when to stop with an information-theoretic criterion (Fayyad and Irani, 1993). The idea is this: imagine we want to send the claim labels to someone in a message. A cut lets us encode the labels more briefly; that is the gain. But we must first describe the cut itself to the receiver; that is the cost. A cut is accepted only if the gain exceeds the cost:

$$\text{Gain}(c) > \frac{\log_2(N-1)}{N} + \frac{\Delta(c)}{N}, \qquad \Delta(c) = \log_2(3^k - 2) - \left[k\,H(S) - k_1 H(S_1) - k_2 H(S_2)\right]$$

**Terms:**
- $N$: the number of observations in the set being cut.
- $\log_2(N-1)$: the cost in bits of saying which of the $N-1$ possible positions was chosen for the cut.
- $k$, $k_1$, $k_2$: the number of distinct classes in the set and in the left and right parts (1 or 2 for a binary target).
- $\log_2(3^k - 2)$: the cost of saying which classes appear in which part.
- The terms in the square bracket: the extra cost of describing the class distributions of the two parts separately.
- Dividing by $N$: converts every term to bits per observation, so it can be compared with the gain on the same scale.

The logic of the criterion is that, for the same pattern, the gain per observation stays fixed while the threshold shrinks like $1/N$. With little data only very strong cuts are accepted; with a lot of data weak but real cuts are accepted too. Once a cut is accepted, the same test is repeated within each part.

In the example, for the best cut (age 21) we have $N = 10$, $k = 2$, $k_1 = 1$ (only claimants on the left) and $k_2 = 2$. $\Delta = \log_2 7 - [2 \times 0.971 - 0 - 2 \times 0.811] = 2.807 - 0.319 = 2.488$. The threshold is $\log_2 9 / 10 + 2.488 / 10 = 0.317 + 0.249 = 0.566$. The gain of 0.322 stays below the threshold, so **the cut is rejected** and MDLP leaves the ten drivers in a single bin. If we raise the same pattern to 30 observations by counting every driver three times, the threshold drops to 0.245, and with 100 observations to 0.091, and the cut is accepted. The logic of MDLP can be summarised like this: something seen in 10 people may be chance, but if the same thing is seen in 100 people there is enough evidence to believe it.

### ChiMerge

**ChiMerge** is a bottom-up method that merges neighbouring bins whose target distributions cannot be told apart statistically (Kerber, 1992). Every distinct value starts as its own bin. At each step the chi-square statistic is computed for every pair of neighbouring bins, and the pair with the smallest value is merged:

$$\chi^2 = \sum_{i=1}^{2} \sum_{j=1}^{m} \frac{(A_{ij} - E_{ij})^2}{E_{ij}}, \qquad E_{ij} = \frac{R_i\,C_j}{N}$$

**Terms:**
- $i$: one of the two neighbouring bins; $j$: a class of the target ($m$ classes, $m = 2$ for a binary target).
- $A_{ij}$: the observed count of class $j$ in bin $i$.
- $E_{ij}$: the count expected if the two bins had the same class distribution. $R_i$ is the bin's total, $C_j$ the total of class $j$ in the two bins and $N$ the total of the two bins.
- $\chi^2$: a measure of the difference between observed and expected. If it is small, the two bins are similar and can be merged.

Merging continues until the smallest $\chi^2$ exceeds the threshold for the chosen significance level. The degrees of freedom are $m - 1$; for a binary target the threshold is 2.706 for $\alpha = 0.10$ and 3.841 for $\alpha = 0.05$. A maximum number of bins can also be imposed.

In the example, take the two drivers aged 20 and 22: one filed a claim, the other did not. The table is $A = \begin{pmatrix}0 & 1\\ 1 & 0\end{pmatrix}$ (rows are bins, columns are no claim and claim); every expected cell is $1 \times 1 / 2 = 0.5$ and $\chi^2 = 4 \times (0.5)^2 / 0.5 = 2$. For two drivers of the same class (18 and 20), $\chi^2 = 0$, so such pairs are merged first. (When a column total is 0 the expected value is 0 too; Kerber sets it to 0.1 so the division is possible, so such a pair comes out as 0.2 in the computation instead of exactly 0.) As the steps go on, neighbours of the same class merge first and then small differences are absorbed. With $\alpha = 0.10$ the process stops at two bins: ages 18–25 (3 claims among 4 drivers) and 29–66 (1 claim among 6). The $\chi^2$ of these two bins is 3.40, which exceeds the threshold. Had we chosen $\alpha = 0.05$, these two bins would also merge because 3.40 < 3.841, and a single bin would remain.

### The theory shared by the three methods

Tree, MDLP and ChiMerge look different but measure the same quantity. The mutual information $I(B; Y)$ of a binning with the target and the G statistic, a close relative of the chi-square test, are linked like this:

$$G = 2N \cdot I(B; Y) \;\approx\; \chi^2$$

**Terms:**
- $I(B; Y)$: the mutual information between the bin $B$ and the target $Y$; the information gain measured with the natural logarithm (in nats).
- $N$: the number of observations.
- $G$: the likelihood-ratio chi-square statistic; in large samples it is very close to Pearson's $\chi^2$, and both follow the same chi-square distribution.

So the tree searches for the cut with the largest information gain, MDLP compares that gain multiplied by $N$ with a coding cost, and ChiMerge judges the same quantity with a significance test. They differ in the direction of the search (splitting or merging) and in the stopping rule.

**In short:** supervised methods put the edges where the target changes. The tree picks the cuts with the largest gain and stops by leaf count; MDLP compares the gain with a coding cost and is cautious with little data; ChiMerge merges similar neighbours according to a chi-square test. All three measure the mutual information between the bin and the target.

## How many bins? Information loss and the bias–variance trade-off

### How much information does binning lose?

A binned variable represents each observation by the mean of its bin: $m(X) = E[X \mid B]$. The law of total variance gives:

$$\operatorname{Var}(X) = \underbrace{\operatorname{Var}(E[X \mid B])}_{\text{between bins}} + \underbrace{E[\operatorname{Var}(X \mid B)]}_{\text{within bins, lost}}$$

**Terms:**
- $B$: the bin the observation falls into.
- $E[X \mid B]$: the mean value in the observation's bin; the only thing the model can see after binning.
- Between-bin variance: the variability that binning keeps.
- Within-bin variance: the variability that binning throws away.

Two results follow. First, since $\operatorname{Cov}(X, m(X)) = \operatorname{Var}(m(X))$, the correlation between $X$ and the bin means is $\sqrt{\operatorname{Var}(m)/\operatorname{Var}(X)}$. Second, if the target depends linearly on $X$ ($Y = \beta X + \varepsilon$), the correlation with the target shrinks by exactly this factor: $\operatorname{corr}(Y, m) = \operatorname{corr}(Y, X)\cdot\operatorname{corr}(X, m)$. For splitting a normally distributed variable at its median, the factor is $E|Z| = \sqrt{2/\pi} = 0.798$ (Cohen, 1983). So a median split loses a fifth of the correlation and more than a third of the explained variance ($1 - 0.798^2 = 0.36$). With 3, 5, 10 and 20 equal-frequency bins the factor rises to 0.891, 0.947, 0.979 and 0.992; these values were verified with a million observations in the Python section.

### Bias and variance: why does the number of bins grow like $n^{1/3}$?

Let the true risk curve be $p(x)$ and the bin width $h$. A bin's estimate is the average risk inside the bin. The error at point $x$ comes from two sources:

$$\text{MSE}(x) \approx \underbrace{\frac{p'(x)^2\,h^2}{12}}_{\text{bias}^2} + \underbrace{\frac{p(x)(1 - p(x))}{n\,f(x)\,h}}_{\text{variance}}$$

**Terms:**
- $p'(x)$: the slope of the risk curve. The steeper the curve inside a bin, the more wrong it is to represent the bin with a single rate.
- $h^2/12$: the mean squared distance to the bin centre of a point spread uniformly over an interval of width $h$.
- $n\,f(x)\,h$: the expected number of observations in the bin ($f$ is the density of the variable).
- $p(1-p)/(\text{number of observations})$: the sampling variance of a proportion.

As the width grows the bias increases and the variance decreases. Setting the derivative of the sum with respect to $h$ to zero gives $h^* \propto n^{-1/3}$, so the best number of bins grows like the cube root of the sample size. This is the counterpart, derived with the same logic, of the Freedman–Diaconis rule for histograms ($h = 2\,\text{IQR}\,n^{-1/3}$). The practical consequence: 20 bins are too many for 400 observations, and in the simulation this setting gives a worse test score than not binning at all.

**In short:** binning throws away the within-bin variance; a median split costs 20% of the correlation, 10 bins only 2%. Few bins mean bias, many bins mean variance, and the balanced number of bins grows like the cube root of the sample size.

## Monotonic binning for WoE

In credit scoring the main purpose of binning is to encode each bin with its **WoE (Weight of Evidence)**. WoE was defined on the [Categorical encoding](#kodlama) page and turns into a points table on the [PD and scorecards](#pd-scorecard) page. For bin $i$, the WoE and the variable's IV are:

$$\text{WoE}_i = \ln\frac{g_i / G}{b_i / B}, \qquad \text{IV} = \sum_i \left(\frac{g_i}{G} - \frac{b_i}{B}\right)\text{WoE}_i$$

**Terms:**
- $g_i$, $b_i$: the number of good (paying) and bad (defaulting) customers in bin $i$.
- $G$, $B$: the total numbers of goods and bads. $g_i/G$ is the share of the goods that falls into this bin.
- $\text{WoE}_i$: the deviation of the bin's risk from the average on the log scale; positive means the bin is safer than average, negative means riskier.
- IV (Information Value): a summary measure of how well the variable separates goods from bads.

Sources differ in the sign here: Siddiqi's book and this site use $\ln(\%\text{good}/\%\text{bad})$; some libraries use the reverse, and then every WoE changes sign. IV comes out the same under both definitions.

### Why is WoE on the logit scale?

Writing Bayes' rule in odds form gives:

$$\ln\frac{P(\text{good} \mid B = i)}{P(\text{bad} \mid B = i)} = \ln\frac{G}{B} + \ln\frac{P(B = i \mid \text{good})}{P(B = i \mid \text{bad})} = \ln\frac{G}{B} + \text{WoE}_i$$

**Terms:**
- Left side: the log-odds that a customer in the bin is good, the quantity logistic regression models.
- $\ln(G/B)$: the prior log-odds; the logarithm of the good/bad ratio of the whole portfolio.
- $\text{WoE}_i$: the evidence the bin brings; the logarithm of a likelihood ratio.

So WoE is the evidence a bin adds to the log-odds. If the variables were conditionally independent of each other (the Naive Bayes assumption), the coefficients of WoE-coded variables in a logistic regression would be exactly 1. In reality the variables are related, so the coefficients deviate from 1; the deviation shows how much a variable repeats information the others already carry.

IV is the symmetric KL divergence (Jeffreys divergence) between how the goods and the bads are distributed over the bins: $\text{IV} = D_{KL}(g \,\|\, b) + D_{KL}(b \,\|\, g)$. The log-sum inequality ($a_1 \ln\frac{a_1}{b_1} + a_2 \ln\frac{a_2}{b_2} \ge (a_1 + a_2)\ln\frac{a_1 + a_2}{b_1 + b_2}$) gives the following result: **merging two bins can never increase IV**. Finer binning therefore always gives a higher in-sample IV, and adding bins to raise IV is really fitting noise. In the simulation, with 400 observations and 20 bins IV rises to 0.79, but the test score gets worse.

### The monotonicity constraint and PAV

In scoring, the bad rate of the bins is usually required to move in one direction with the variable (always increasing or always decreasing). The reasons are both business logic (a customer who has been with the bank longer cannot be explained as looking riskier) and stability: small ups and downs are mostly sampling noise and vanish on new data. The standard way to enforce monotonicity is the **Pool Adjacent Violators (PAV)** algorithm. It starts with fine bins; whenever two neighbouring bins violate the required direction they are merged, and this is repeated until no violation is left. PAV finds the best monotonic sequence in the weighted least-squares sense; the isotonic regression on the [calibration](#kalibrasyon) page is the same algorithm.

**Example.** In a bank's credit card applications, "time with the bank" has been split into six bins (5,000 good and 300 bad customers):

| Time (months) | Good | Bad | Bad rate | WoE |
|---|---|---|---|---|
| 0–6 | 400 | 60 | 13.0% | −0.916 |
| 6–12 | 520 | 55 | 9.6% | −0.567 |
| 12–24 | 900 | 70 | 7.2% | −0.260 |
| 24–48 | 1,300 | 60 | 4.4% | 0.262 |
| 48–96 | 1,100 | 30 | 2.7% | 0.788 |
| 96+ | 780 | 25 | 3.1% | 0.627 |

Let us compute the WoE of the first row: the share of the goods is $400/5000 = 0.08$, the share of the bads is $60/300 = 0.20$, and WoE $= \ln(0.08/0.20) = \ln 0.4 = -0.916$. The bad rate falls as time increases, but in the last bin it rises from 2.7% to 3.1%. PAV merges these two bins: 1,880 goods, 55 bads, a bad rate of 2.8% and a WoE of 0.718. IV falls from 0.3247 to 0.3229. Only 0.002 of IV is lost, and in return the points table follows the rule "the longer the time, the more points".

Monotonicity is not always the right constraint. For a truly U-shaped risk such as driver age, forcing monotonicity pushes the young and the old in the same direction and hides the risk in old age. The solutions then are to allow the U shape (a single-peaked constraint), to split the variable into two variables (for example ages 18–45 and over 45), or to use [GLMs and splines](#glm).

**In short:** WoE is the evidence a bin adds to the log-odds, and IV is the symmetric KL divergence between two distributions. Because merging never increases IV, chasing IV leads to over-binning. PAV enforces monotonicity by merging violating neighbours at a small cost in IV; for U-shaped risks monotonicity is the wrong constraint.

## Where do the sources disagree?

The statistical literature and credit-scoring practice look at binning very differently. Royston, Altman and Sauerbrei (2006) and Harrell (*Regression Modeling Strategies*) stress that binning continuous variables costs statistical power, creates unrealistic jumps at the bin edges, and that edges chosen by looking at the data make p-values optimistic; they recommend splines or fractional polynomials instead. Siddiqi (*Intelligent Credit Scoring*) and Thomas, Edelman and Crook (*Credit Scoring and Its Applications*) defend binning for interpretability, robustness to outliers, natural coding of missing values and explainability to regulators. Both sides are right for their own goal: if the goal is the highest accuracy, splines or boosting are usually better than binning (in the experiment below the spline gives the log-loss closest to the true risk); if the goal is a points table that everyone can read and audit, binning is a deliberate choice.

The second disagreement is in the tooling. scikit-learn's `KBinsDiscretizer` offers only unsupervised methods (uniform, quantile, kmeans); MDLP and ChiMerge need separate packages or your own code. Navas-Palencia's `optbinning` package solves binning as an optimisation problem (mixed-integer programming) with constraints such as monotonicity and a minimum bin size; unlike heuristic merging such as PAV, it guarantees the best binning under the constraints.

## Simulation

In the simulation you can compare seven methods on four different relationships. Each method chooses its edges on the training sample; the bins' event rates are also computed on the training data, and log-loss is measured on a separate test sample of 20,000 observations.

<!-- sim -->

Some things worth trying (the numbers are averages over 20 different samples):

- **Little data, many bins:** on the driver-age data, with 400 observations and 20 equal-frequency bins the test log-loss is 0.2527, worse even than using a single rate with no binning (0.2510). On the same data 5 bins give 0.2501. With this setting IV rises to 0.79: here a high IV shows that the noise is being fitted.
- **MDLP's caution:** with 2,000 observations MDLP makes 2.3 bins on average; with 6,000 it makes 3.3 and log-loss falls from 0.2459 to 0.2428. A tree with 6 leaves gives 0.2461 with 2,000 observations and 0.2426 with 6,000.
- **A jump in risk:** on the waiting-time data a two-leaf tree puts its edge near 30 minutes and, with just two bins (0.3322), scores as well as five equal-frequency bins (0.3326).
- **A skewed distribution:** on the income data the smallest of five equal-width bins holds 3 observations on average and log-loss is 0.4785; five equal-frequency bins give 0.4565.
- **Monotonicity:** for a falling risk (time with the bank) the monotonic method is slightly better than equal frequency (0.2401 against 0.2424). For the U-shaped risk, monotonicity erases the rise in old age.

## In Python

The code below repeats the hand-worked example with `KBinsDiscretizer`, measures with a million observations how much of the correlation binning removes, shows when MDLP accepts the same pattern, computes how the merge in the WoE table affects IV, and finally compares the methods on a U-shaped risk over 10 different samples. We wrote short implementations of ChiMerge, MDLP and monotonic binning, because scikit-learn does not include them.

```python
import numpy as np, pandas as pd, math, warnings
from scipy.stats import chi2
from sklearn.preprocessing import KBinsDiscretizer, SplineTransformer, OneHotEncoder
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.metrics import log_loss, roc_auc_score
warnings.filterwarnings("ignore")
rng = np.random.default_rng(0)

# --- 0) Hand-worked example: 10 drivers
age = np.array([18, 20, 22, 25, 29, 34, 41, 48, 57, 66]); cl = np.array([1, 1, 0, 1, 0, 0, 0, 0, 1, 0])
for s in ["uniform", "quantile", "kmeans"]:
    kb = KBinsDiscretizer(3, encode="ordinal", strategy=s, subsample=None).fit(age.reshape(-1, 1))
    b = kb.transform(age.reshape(-1, 1)).ravel().astype(int)
    print(f"{s:9s} edges {np.round(kb.bin_edges_[0], 2)} bins {b} claim rate {[float(round(cl[b == j].mean(), 2)) for j in range(3)]}")

# --- 1) Median split and k bins: how much of the correlation survives? (theory: corr(X, E[X|bin]))
x = rng.normal(size=1_000_000); y = 0.5 * x + np.sqrt(1 - 0.25) * rng.normal(size=x.size)
r0 = np.corrcoef(x, y)[0, 1]; out = []
for k in [2, 3, 5, 10, 20]:
    b = pd.qcut(x, k, labels=False); m = pd.Series(x).groupby(b).transform("mean").values
    out.append({"k": k, "corr(X, bin mean)": np.corrcoef(x, m)[0, 1], "corr(Y, bin mean) / corr(Y, X)": np.corrcoef(y, m)[0, 1] / r0})
print(pd.DataFrame(out).round(3).to_string(index=False)); print("sqrt(2/pi) =", round(math.sqrt(2 / math.pi), 3))

# --- 2) MDLP: same pattern, more data
def H(v):
    p = np.mean(v); return 0.0 if p in (0, 1) else -(p * math.log2(p) + (1 - p) * math.log2(1 - p))
def mdl_test(xs, ys):
    o = np.argsort(xs, kind="stable"); xs, ys = xs[o], ys[o]; N = len(ys); best = None
    for i in range(1, N):
        if xs[i] == xs[i - 1]: continue
        l, r = ys[:i], ys[i:]; g = H(ys) - (len(l) * H(l) + len(r) * H(r)) / N
        if best is None or g > best[0]: best = (g, i)
    g, i = best; l, r = ys[:i], ys[i:]
    k, k1, k2 = len(set(ys)), len(set(l)), len(set(r))
    d = math.log2(3 ** k - 2) - (k * H(ys) - k1 * H(l) - k2 * H(r))
    return (xs[i - 1] + xs[i]) / 2, g, math.log2(N - 1) / N + d / N
for rep in [1, 3, 10]:
    c, g, t = mdl_test(np.repeat(age, rep), np.repeat(cl, rep))
    print(f"N={10*rep}: best cut {c}, gain {g:.3f}, MDL threshold {t:.3f}, accepted: {g > t}")

# --- 3) WoE and IV: merging never increases IV
g = np.array([400, 520, 900, 1300, 1100, 780]); b = np.array([60, 55, 70, 60, 30, 25])
def woe_iv(g, b):
    pg, pb = g / g.sum(), b / b.sum(); w = np.log(pg / pb); return w, ((pg - pb) * w).sum()
w, iv = woe_iv(g, b); print("bad rate", np.round(b / (g + b), 4)); print("WoE", np.round(w, 3), "IV", round(iv, 4))
g2 = np.r_[g[:4], g[4:].sum()]; b2 = np.r_[b[:4], b[4:].sum()]; w2, iv2 = woe_iv(g2, b2)
print("merged bad rate", np.round(b2 / (g2 + b2), 4), "WoE", np.round(w2, 3), "IV", round(iv2, 4))

# --- 4) Comparing the methods: U-shaped risk (driver age and claims)
def gen(n, rng):
    a = 18 + rng.gamma(2.2, 11, n); a = np.clip(a, 18, 85)
    p = 0.04 + 0.22 * np.exp(-(a - 18) / 6) + 0.12 * np.clip((a - 62) / 20, 0, None) ** 2
    return a, (rng.random(n) < p).astype(int), p
def chimerge(x, y, kmax=10, alpha=0.05, pre=30):
    e = np.unique(np.quantile(x, np.linspace(0, 1, pre + 1)[1:-1])); b = np.digitize(x, e)
    cnt = [[np.sum((b == j) & (y == 0)), np.sum((b == j) & (y == 1))] for j in range(len(e) + 1)]; e = list(e)
    def chi(a, c):
        A = np.array([a, c], float); E = A.sum(1, keepdims=True) * A.sum(0, keepdims=True) / A.sum(); E[E == 0] = 0.1; return ((A - E) ** 2 / E).sum()
    th = chi2.ppf(1 - alpha, 1)
    while len(cnt) > 1:
        cs = [chi(cnt[j], cnt[j + 1]) for j in range(len(cnt) - 1)]; j = int(np.argmin(cs))
        if cs[j] > th and len(cnt) <= kmax: break
        cnt[j] = [cnt[j][0] + cnt[j + 1][0], cnt[j][1] + cnt[j + 1][1]]; del cnt[j + 1]; del e[j]
    return np.array(e)
def mdlp(x, y):
    o = np.argsort(x); x, y = x[o], y[o]; cuts = []
    def rec(lo, hi):
        xs, ys = x[lo:hi], y[lo:hi]; N = len(ys)
        if N < 4: return
        c1 = np.cumsum(ys); tot = c1[-1]; best = None
        idx = np.nonzero(xs[1:] != xs[:-1])[0] + 1
        for i in idx:
            nl, nr = i, N - i; pl, pr = c1[i - 1] / nl, (tot - c1[i - 1]) / nr
            h = lambda p: 0 if p in (0, 1) else -(p * math.log2(p) + (1 - p) * math.log2(1 - p))
            ent = (nl * h(pl) + nr * h(pr)) / N
            if best is None or ent < best[0]: best = (ent, i)
        if best is None: return
        ent, i = best; l, r = ys[:i], ys[i:]; g = H(ys) - ent
        k, k1, k2 = len(set(ys)), len(set(l)), len(set(r)); d = math.log2(3 ** k - 2) - (k * H(ys) - k1 * H(l) - k2 * H(r))
        if g > math.log2(N - 1) / N + d / N:
            cuts.append((xs[i - 1] + xs[i]) / 2); rec(lo, lo + i); rec(lo + i, hi)
    rec(0, len(x)); return np.sort(cuts)
def monotone(x, y, pre=20, kmax=10):
    e = list(np.unique(np.quantile(x, np.linspace(0, 1, pre + 1)[1:-1]))); b = np.digitize(x, e)
    n = [np.sum(b == j) for j in range(len(e) + 1)]; s = [np.sum(y[b == j]) for j in range(len(e) + 1)]
    sign = -1 if np.corrcoef(x, y)[0, 1] < 0 else 1
    changed = True
    while changed:
        changed = False
        for j in range(len(n) - 1):
            if sign * (s[j + 1] / n[j + 1] - s[j] / n[j]) < 0:
                n[j] += n[j + 1]; s[j] += s[j + 1]; del n[j + 1]; del s[j + 1]; del e[j]; changed = True; break
    while len(n) > kmax:
        d = [abs(s[j + 1] / n[j + 1] - s[j] / n[j]) for j in range(len(n) - 1)]; j = int(np.argmin(d))
        n[j] += n[j + 1]; s[j] += s[j + 1]; del n[j + 1]; del s[j + 1]; del e[j]
    return np.array(e)
def tree_cuts(x, y, k):
    t = DecisionTreeClassifier(max_leaf_nodes=k, min_samples_leaf=max(30, len(x) // 50), random_state=0).fit(x.reshape(-1, 1), y)
    return np.sort(t.tree_.threshold[t.tree_.feature == 0])
def bin_model(cuts, xtr, ytr, xte):
    btr, bte = np.digitize(xtr, cuts), np.digitize(xte, cuts); K = len(cuts) + 1
    rate = np.array([(ytr[btr == j].sum() + ytr.mean()) / ((btr == j).sum() + 1) for j in range(K)]); return rate[bte]
res = []
for seed in range(10):
    r = np.random.default_rng(100 + seed); xtr, ytr, _ = gen(5000, r); xte, yte, pte = gen(50000, r)
    meths = {}
    for s, k in [("uniform", 5), ("quantile", 5), ("quantile", 10), ("quantile", 40), ("kmeans", 5)]:
        kb = KBinsDiscretizer(k, encode="ordinal", strategy=s, subsample=None).fit(xtr.reshape(-1, 1)); meths[f"{s} {k}"] = kb.bin_edges_[0][1:-1]
    meths["tree 6 leaves"] = tree_cuts(xtr, ytr, 6); meths["ChiMerge"] = chimerge(xtr, ytr); meths["MDLP"] = mdlp(xtr, ytr); meths["monotonic (forced)"] = monotone(xtr, ytr)
    for name, c in meths.items():
        p = bin_model(c, xtr, ytr, xte); res.append({"method": name, "bins": len(c) + 1, "log-loss": log_loss(yte, p), "AUC": roc_auc_score(yte, p)})
    lr = LogisticRegression().fit(xtr.reshape(-1, 1), ytr); p = lr.predict_proba(xte.reshape(-1, 1))[:, 1]
    res.append({"method": "logistic (raw, linear)", "bins": 0, "log-loss": log_loss(yte, p), "AUC": roc_auc_score(yte, p)})
    sp = SplineTransformer(n_knots=5, degree=3).fit(xtr.reshape(-1, 1)); lr = LogisticRegression(C=10, max_iter=2000).fit(sp.transform(xtr.reshape(-1, 1)), ytr)
    p = lr.predict_proba(sp.transform(xte.reshape(-1, 1)))[:, 1]; res.append({"method": "logistic + spline", "bins": 0, "log-loss": log_loss(yte, p), "AUC": roc_auc_score(yte, p)})
    res.append({"method": "true probability (lower bound)", "bins": 0, "log-loss": log_loss(yte, pte), "AUC": roc_auc_score(yte, pte)})
R = pd.DataFrame(res).groupby("method", sort=False).mean().round(4); print(R.to_string())
```

Output:

```
uniform   edges [18. 34. 50. 66.] bins [0 0 0 0 0 1 1 1 2 2] claim rate [0.6, 0.0, 0.5]
quantile  edges [18. 25. 41. 66.] bins [0 0 0 1 1 1 2 2 2 2] claim rate [0.67, 0.33, 0.25]
kmeans    edges [18.   34.58 53.   66.  ] bins [0 0 0 0 0 0 1 1 2 2] claim rate [0.5, 0.0, 0.5]
 k  corr(X, bin mean)  corr(Y, bin mean) / corr(Y, X)
 2              0.798                           0.799
 3              0.891                           0.891
 5              0.947                           0.948
10              0.979                           0.979
20              0.992                           0.992
sqrt(2/pi) = 0.798
N=10: best cut 21.0, gain 0.322, MDL threshold 0.566, accepted: False
N=30: best cut 21.0, gain 0.322, MDL threshold 0.245, accepted: True
N=100: best cut 21.0, gain 0.322, MDL threshold 0.091, accepted: True
bad rate [0.1304 0.0957 0.0722 0.0441 0.0265 0.0311]
WoE [-0.916 -0.567 -0.26   0.262  0.788  0.627] IV 0.3247
merged bad rate [0.1304 0.0957 0.0722 0.0441 0.0284] WoE [-0.916 -0.567 -0.26   0.262  0.718] IV 0.3229
                                bins  log-loss     AUC
method                                                
uniform 5                        5.0    0.2443  0.6220
quantile 5                       5.0    0.2460  0.6089
quantile 10                     10.0    0.2443  0.6284
quantile 40                     40.0    0.2451  0.6277
kmeans 5                         5.0    0.2443  0.6237
tree 6 leaves                    6.0    0.2436  0.6251
ChiMerge                         6.5    0.2435  0.6254
MDLP                             3.2    0.2433  0.6109
monotonic (forced)               5.8    0.2462  0.5823
logistic (raw, linear)           0.0    0.2510  0.5551
logistic + spline                0.0    0.2413  0.6438
true probability (lower bound)   0.0    0.2407  0.6474
```

The results agree with the theory. The binned correlation ratios hit the values predicted by $\sqrt{2/\pi}$ and the variance decomposition. In the comparison every binning method does much better than the raw linear logistic regression (log-loss 0.2510, AUC 0.555), because it captures the U shape. But none of them reaches the spline (0.2413) or the true risk curve (0.2407), because a step function can follow a curve only coarsely. Forcing monotonicity on a U-shaped relationship drops AUC to 0.58 and gives the worst binning result. MDLP, with 3.2 bins on average, is among the best binnings in log-loss but has a lower AUC: few bins lose the ordering information inside each bin.

**In short:** supervised methods (tree, ChiMerge, MDLP) choose edges according to the target and do well with few bins; unsupervised methods need more bins. For pure accuracy splines beat binning; binning is chosen when interpretability and constraints are wanted.

## Common problems and how to fix them

- **Choosing the edges on all the data (leakage).** Supervised binning uses the target, so it is itself a model. If the edges are chosen while also seeing the test data, the score comes out optimistic. *Fix:* put the binning inside a `Pipeline` and learn the edges only on the training folds; also compute WoE values out of fold.
- **Empty or very small bins.** Equal width can produce empty bins on skewed data and a tree can produce bins with no events; the WoE of such a bin goes to infinity. *Fix:* require a minimum number of observations and events per bin (a common rule in scoring is at least 5% of the observations and a few bads in every bin), use a small correction in WoE (adding 0.5 to the counts), transform the data with a logarithm, or switch to equal frequency.
- **Too many bins.** IV and the training score rise while the test score falls. *Fix:* choose the number of bins according to the sample size (on the order of $n^{1/3}$), use a statistical stopping rule such as MDLP or ChiMerge, or tune the number of bins with cross-validation.
- **Artificial jumps at the edges.** Two people aged 39 and 40 can receive very different points. *Fix:* if the jump is real (such as a legal threshold) there is no problem; otherwise use splines or a GAM, or move the edges to round, meaningful values.
- **Bins that age over time.** Inflation ages income bins: last year's "high income" bin is this year's average income. *Fix:* build the bins on real values or relative measures (such as income divided by the regional average), and monitor the bin distribution with [PSI](#ifrs9-dogrulama).
- **Forcing monotonicity in the wrong place.** Information is lost when a U-shaped relationship is forced into one direction. *Fix:* plot the rates of fine bins first; if there is a real U shape, use a single-peaked constraint or split the variable in two.
- **Many levels in categorical variables.** Variables such as occupation or province can have dozens of levels. *Fix:* order the levels by event rate and merge them with the same methods (ChiMerge, tree); gather rare levels into an "other" group first.

## Test yourself

<details><summary>1. If you split a variable ranging from 0 to 200 into 4 equal-width bins, what are the cut points? If 90% of the values are between 0 and 20, is this a good binning?</summary>

The width is $200/4 = 50$ and the cut points are 50, 100 and 150. If 90% of the values are between 0 and 20, they all fall into the first bin and the other three bins hold very few observations. This is a bad binning; equal frequency, or equal width after a log transform, is more suitable.
</details>

<details><summary>2. In a set of 8 observations, 4 are events. A cut splits it into 4 observations with 4 events and 4 observations with 0 events. How many bits is the information gain?</summary>

The entropy before is $H(0.5) = 1$ bit. Both parts are pure, so the entropy after is 0. The gain is 1 bit: the cut removes the uncertainty completely.
</details>

<details><summary>3. Why does MDLP accept, with the same proportions, a cut at 100 observations that it rejected at 10?</summary>

The gain is measured per observation and does not change as long as the proportions stay the same. The threshold, $\log_2(N-1)/N + \Delta/N$, shrinks as $N$ grows. The fixed cost of describing the cut becomes negligible when it is spread over many observations: the same pattern repeated in many observations is evidence that it is not chance.
</details>

<details><summary>4. By what factor does splitting a normally distributed variable at its median reduce its correlation with the target? Where does the value come from?</summary>

By a factor of $\sqrt{2/\pi} \approx 0.798$. After a median split each observation is represented by the mean of its half; for a standard normal these means are $\pm E|Z| = \pm\sqrt{2/\pi}$. The correlation between $X$ and this coding is $\sqrt{2/\pi}$, and if the target depends linearly on $X$, its correlation shrinks by the same factor.
</details>

<details><summary>5. In a bin, the share of the goods is 10% and the share of the bads is 25%. What is the WoE, and is the bin riskier than average?</summary>

$\text{WoE} = \ln(0.10/0.25) = \ln 0.4 = -0.916$. A negative WoE shows that bads are over-represented in this bin compared with goods, so the bin is riskier than average.
</details>

<details><summary>6. An analyst says "to raise IV I increased the number of bins from 5 to 25, and IV went from 0.30 to 0.45". Did the variable really become stronger?</summary>

No. Since merging two bins never increases IV, splitting bins always increases IV in the sample or leaves it unchanged; part of the increase is fitting noise. The variable's strength must be measured on new data (a test or out-of-time sample), and minimum counts of observations and events per bin must be required.
</details>

<details><summary>7. There is a U-shaped relationship between driver age and claims. Is monotonic binning right for a points table?</summary>

No. A monotonicity constraint cannot represent the high risk of both the young and the old; it blends one of them into the average. It is better to use a constraint that allows the U shape (single-peaked), to split the variable into two variables, or to choose the bins without the constraint and justify them from a business perspective.
</details>

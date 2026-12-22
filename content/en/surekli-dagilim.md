## Why this topic?

Height, waiting time, income, a sensor's measurement error, an ad's true click-through rate: these are **continuous** variables. As with discrete distributions, each distribution here tells a **story**. In this topic we meet the most important families: **uniform**, **exponential**, **normal**, **lognormal**, **gamma**, **beta**, and the three great helpers of statistical tests, **t**, **χ²** and **F**.

> **In real life:** A clothing brand decides how many of each size to make by looking at the normal distribution of height and weight. A bank looks at the median rather than the "average income" because it knows customer income is lognormal. An e-commerce team expresses which of two page designs is better with a beta distribution: "B is better with probability 94%".

## Uniform: every value equally likely

**Story:** every value between $a$ and $b$ is equally likely.

$$f(x) = \frac{1}{b - a} \quad (a \le x \le b), \qquad E[X] = \frac{a+b}{2}, \qquad \operatorname{Var}(X) = \frac{(b-a)^2}{12}$$

A train comes every 10 minutes and you arrive at the station at a random moment. Your wait is Uniform(0, 10). The probability of waiting more than 7 minutes is $3/10 = 0.3$. The average wait is 5 minutes.

The uniform is the starting point of simulation: the random numbers a computer generates are Uniform(0, 1), and every other distribution is derived from them (**inverse transform sampling**: $X = F^{-1}(U)$).

> **In real life:** A kitchen scale rounds to 0.1 g. The rounding error is Uniform(−0.05, 0.05): mean 0, SD $0.1/\sqrt{12} \approx 0.029$ g. Uniform distributions also appear when a random number decides something: assigning users to A or B, random search over a hyperparameter range (e.g. dropout uniformly between 0.1 and 0.5), shuffling a dataset.

In the simulation gallery further down, choose **Uniform**: the PDF is a flat box and the CDF (the shaded area) grows in a straight line.

## Exponential: the time until the next event

**Story:** events happen at a constant rate, independently (a Poisson process). $X$ = the time until the next event. Mean time $\beta$ (rate $\lambda = 1/\beta$).

$$f(x) = \frac{1}{\beta} e^{-x/\beta}, \qquad P(X > t) = e^{-t/\beta}, \qquad E[X] = \beta, \qquad \operatorname{Var}(X) = \beta^2$$

A customer arrives at a shop every 10 minutes on average. The probability of waiting more than 15 minutes for the next one: $e^{-15/10} \approx 0.223$.

**Link to the Poisson:** if 6 customers arrive per hour on average, the hourly number of customers is Poisson(6), and the time between two customers is exponential with mean 10 minutes. Two questions about the same process.

**Memorylessness:** like the geometric, the exponential is memoryless: $P(X > s + t \mid X > s) = P(X > t)$. If no customer has come for 10 minutes, the distribution of the remaining wait is still the same. This is the assumption that light bulbs fail "without ageing". Real machines fail more often as they age; for them the **Weibull** distribution is used.

> **In real life:** Time between support tickets, between earthquakes in a region, between failures of a server, between two buses that run without a timetable. A bulb with an average life of 1,000 hours (and no ageing) lasts more than 2,000 hours with probability $e^{-2} \approx 0.135$, and fails within the first 100 hours with probability $1 - e^{-0.1} \approx 0.095$: early failures are common, which surprises people.

In the gallery, choose **Exponential**: the highest density is at 0, short waits are the most common.

## Normal: the bell curve

**Story:** the **sum** of many small, independent effects. Height (hundreds of genes + nutrition), measurement error (many small error sources), the total score of an exam. Thanks to the **central limit theorem**, whatever kind of variables you add up, the sum approaches a normal. That is why the normal is everywhere.

$$f(x) = \frac{1}{\sigma\sqrt{2\pi}} \exp\!\left(-\frac{(x - \mu)^2}{2\sigma^2}\right), \qquad E[X] = \mu, \qquad \operatorname{Var}(X) = \sigma^2$$

- $x$: the value we look at; $\mu$: the mean; $\sigma$: the standard deviation.
- $\pi \approx 3.14$; $\exp(\cdot)$: $e$ to the power of (the exponential function). The fraction in front makes the area under the curve equal 1.

Two parameters: $\mu$ sets the centre, $\sigma$ the width. It is symmetric: mean = median = mode.

### The 68-95-99.7 rule

- About **68%** of the data lies within $\mu \pm \sigma$,
- **95%** within $\mu \pm 2\sigma$,
- **99.7%** within $\mu \pm 3\sigma$.

In a population with heights $\mu = 170$, $\sigma = 8$ cm, 95% of people are between 154 and 186 cm.

### Z-score: turning any normal into the standard normal

Every normal distribution can be turned into the same **standard normal** ($\mu = 0$, $\sigma = 1$) with the **z-score**:

$$z = \frac{x - \mu}{\sigma}$$

The z-score answers "how many standard deviations is this value from the mean?". Then we read every probability from a single table (or the $\Phi$ function): $P(X \le x) = \Phi(z)$.

### Worked example: height

$\mu = 170$, $\sigma = 8$.

1. **Probability of being taller than 186 cm:** $z = (186 - 170)/8 = 2$. $P(X > 186) = 1 - \Phi(2) = 1 - 0.977 = 0.023$. About 1 in 44 people.
2. **Between 160 and 180 cm:** $z_1 = -1.25$, $z_2 = 1.25$. $\Phi(1.25) - \Phi(-1.25) = 0.894 - 0.106 = 0.789$.
3. **Height needed to be in the tallest 5%:** $\Phi(z) = 0.95 \Rightarrow z = 1.645$. $x = 170 + 1.645 \times 8 \approx 183.2$ cm.

> **In real life:** The z-score is used to compare results on different scales. Ali scored 80 in maths (class mean 70, SD 5) and 85 in physics (mean 80, SD 10). In maths $z = 2$, in physics $z = 0.5$. Even though the raw score is higher in physics, Ali did far better in maths relative to the class. In ML, **standardization** (StandardScaler) is exactly turning each feature into a z-score.

<!-- sim:contdist -->

Try this in the simulation:

- In **Normal**, move x and watch the z-score. Increase σ and the curve spreads and its peak drops (the area is always 1).
- In **Student t**, go from ν = 1 to 30: as the heavy tails thin out it approaches the orange normal curve.
- In **Lognormal**, raise σ: the mean moves away from the median and the skewness grows.
- In **Beta**, triple α and β together: the mean stays the same, the curve narrows.

### Normal approximation and continuity correction

When $n$ is large, a binomial looks like a normal with mean $np$ and variance $np(1-p)$ (rule of thumb: $np \ge 10$ and $n(1-p) \ge 10$).

But the binomial is discrete and the normal is continuous. When we compute $P(X \ge 60)$ with a normal, we shift the boundary by **half a unit** to include the whole bar at 60: $P(X \ge 59.5)$. This is the **continuity correction**.

Example: the probability of at least 60 heads in 100 tosses of a fair coin ($\mu = 50$, $\sigma = 5$):

| Method | Calculation | Result |
|---|---|---|
| Exact binomial | $\sum_{k=60}^{100} \binom{100}{k} 0.5^{100}$ | 0.0284 |
| Normal, no correction | $1 - \Phi((60 - 50)/5) = 1 - \Phi(2)$ | 0.0228 |
| Normal with continuity correction | $1 - \Phi((59.5 - 50)/5) = 1 - \Phi(1.9)$ | 0.0287 |

A small half-unit correction cuts the error from 20% to 1%.

## Lognormal: the distribution of products

**Story:** the **product** of many small effects. A salary rises by some percentage each year; a stock changes by some percentage each day; a city grows by percentages. Sums go to the normal, products go to the lognormal, because the logarithm of a product is a sum.

If $X$ is lognormal, $\log X$ is normal. It is always positive and **right-skewed**: mean > median.

In a population with median income 30 thousand TL and $\sigma = 0.6$ on the log scale, the mean income is $30 \cdot e^{0.6^2/2} \approx 35.9$ thousand TL. Most people earn less than the mean.

**ML tip:** when predicting a right-skewed target (price, income, duration), modelling $\log(y)$ often works much better. But when you transform the prediction back, $e^{\hat{y}}$ gives the median, not the mean.

> **In real life:** House prices, session lengths in an app, file sizes, the time to resolve a support ticket, the size of insurance claims: all positive, with a long right tail. If you take the log of such a variable and the histogram looks like a bell, a lognormal is a good model.

In the gallery, choose **Lognormal** and increase σ: the gap between the median and the mean grows.

## Gamma: the sum of k waits

**Story:** the sum of $k$ independent exponential waits. "When does the 3rd customer arrive?" Shape $k$, scale $\theta$:

$$E[X] = k\theta, \qquad \operatorname{Var}(X) = k\theta^2$$

With $k = 1$ it is the exponential; as $k$ grows it looks normal. It is a flexible model for anything positive and right-skewed (claim amounts, rainfall, service times). It is also used as a Bayesian **prior** for the Poisson's $\lambda$.

**Worked example.** Customers arrive on average every 2 minutes (exponential waits, θ = 2). The time until the **3rd** customer is Gamma(3, 2): mean 6 minutes. P(it takes more than 10 minutes) ≈ **0.125**.

> **In real life:** Total rainfall in a month, the total amount an insurer pays in a year, the time to finish a task made of several steps, the waiting time until the k-th event. Bayesian models use the gamma as the prior for a Poisson rate (customers per hour).

## Weibull: how long until it breaks?

**Story:** the lifetime of something that can wear out. Its shape parameter $k$ says how the failure risk changes with age:
- $k < 1$: risk **falls** over time (faulty units fail early, "infant mortality")
- $k = 1$: constant risk: this is the exponential
- $k > 1$: risk **rises** with age (wear-out: bearings, tyres, batteries)

$$F(x) = P(X \le x) = 1 - e^{-(x/\lambda)^k}, \qquad E[X] = \lambda\,\Gamma(1 + 1/k)$$

λ is the "characteristic life": by λ, 63.2% of units have failed, whatever k is.

**Worked example.** Bearings follow a Weibull with $k = 2$, $\lambda = 8$ years.
- P(fails within a 3-year warranty) $= 1 - e^{-(3/8)^2} \approx$ **0.131**: about 13% of bearings will cost warranty money.
- P(still working after 10 years) $= e^{-(10/8)^2} \approx$ **0.21**.

> **In real life:** Many products follow a "bathtub curve": early failures ($k < 1$), then a calm period of random failures ($k \approx 1$), then wear-out ($k > 1$). Engineers fit Weibulls to decide warranty periods and maintenance schedules (**predictive maintenance**). Wind speeds are also well described by a Weibull, which wind-farm planners use.

In the gallery, choose **Weibull** and move k across 1.

## Beta: uncertainty about a proportion

**Story:** our belief about an unknown **proportion** between 0 and 1. An ad's true click-through rate, a player's true shooting percentage.

$$f(p) \propto p^{\alpha - 1}(1 - p)^{\beta - 1}, \qquad E[p] = \frac{\alpha}{\alpha + \beta}$$

Intuitive reading: $\alpha - 1$ = successes seen, $\beta - 1$ = failures seen. After 2 clicks and 8 non-clicks, Beta(3, 9). After 20 clicks and 80 non-clicks, Beta(21, 81): the mean is still about 0.2 but the curve is much narrower. More data, less uncertainty.

The beta is the cornerstone of Bayesian statistics and **Bayesian A/B testing** (coming up in bayes-frekansci). It is also used in **multi-armed bandit** problems with Thompson sampling.

> **In real life:** A player has made 2 of 10 shots: Beta(3, 9), 95% credible interval about [0.06, 0.52]: we know very little. After 20 of 100: Beta(21, 81), interval [0.13, 0.29]: much sharper. Click-through rates, conversion rates, the share of defective items, a disease's prevalence: wherever the quantity is a proportion and we want to express how sure we are about it, the beta shows up.

## Pareto: the power law

**Story:** "the rich get richer". A few values are enormous and most are small, with no typical scale. Above a minimum $x_m$:

$$P(X > x) = \left(\frac{x_m}{x}\right)^{\alpha}, \qquad E[X] = \frac{\alpha x_m}{\alpha - 1}\ (\alpha > 1)$$

- $x_m$: the smallest value, where the distribution starts; $x$: the threshold we look at.
- $\alpha$: the tail exponent; when it is small the tail is heavy, so huge values show up more often.

The tail falls like a power of $x$, far more slowly than the normal's or exponential's. On a **log-log plot** the tail is a straight line with slope −α, which is how you spot it. For α ≤ 2 the variance is infinite; for α ≤ 1 even the mean doesn't exist.

**Worked example.** Incomes above 20 thousand TL follow a Pareto with α = 2.5.
- P(income > 40 thousand) $= (20/40)^{2.5} \approx$ **0.177**.
- The richest 20% earn a share $0.2^{1 - 1/\alpha} = 0.2^{0.6} \approx$ **38%** of the total. With α ≈ 1.16 this becomes the famous **80/20 rule**.

> **In real life:** Wealth, city populations, followers on social media, website traffic, book and app sales, the number of links per page or friends per person (degree distribution in networks, see the Graph part), word frequencies (Zipf's law). A few hubs or blockbusters dominate.

**Problems.** With a power-law variable the sample mean jumps whenever a giant value arrives, and the sample SD never settles. *Detect:* a log-log plot of the tail that is roughly straight; a mean far above the median; the maximum is a large share of the total. *Fix:* report medians and percentiles, model log(x), use robust or rank-based methods, and treat the top values separately.

In the gallery, choose **Pareto** and lower α.

## Test distributions: t, χ² and F

These three are rarely seen in nature; they are born from **statistical calculations**. We'll meet them constantly in the Hypothesis testing part.

| Distribution | Where it comes from | Where it is used |
|---|---|---|
| **Student t** (ν) | Standardizing the mean of a small sample with an **estimated** SD | t-test, tests of regression coefficients, confidence intervals for small samples |
| **χ²** (k) | The sum of the squares of $k$ independent standard normals | Chi-square test of independence, goodness of fit, confidence interval for a variance |
| **F** ($d_1$, $d_2$) | The ratio of two independent χ²s (each divided by its df) | ANOVA, the overall F test in regression, comparing two variances |

**Why does t exist?** We don't know the true $\sigma$; we estimate it from the sample. In small samples that estimate is uncertain too, and the extra uncertainty thickens the tails. The critical value for a 95% confidence interval:

| | ν = 4 (n = 5) | ν = 29 (n = 30) | Normal |
|---|---|---|---|
| Critical value | 2.776 | 2.045 | 1.960 |

Using the normal instead of t for a sample of 5 makes the confidence interval 30% too narrow and misleadingly confident.

**Worked examples.**
- **t:** a sample of n = 10 gives a t statistic of 2.5 (df = 9). The two-sided p-value is P(|T| > 2.5) ≈ **0.034**. With the normal it would be 0.012: using the normal makes small samples look more convincing than they are.
- **χ²:** a 3 × 3 table (df = 4) gives χ² = 9.49. That is exactly the 5% critical value: p ≈ **0.05**.
- **F:** ANOVA with 4 groups and 40 observations: df = (3, 36). The 5% critical value is about **2.87**; an F of 5 would be strong evidence that the group means differ.

> **In real life:** You rarely meet t, χ² and F in raw data, but you see them in every statistics output: the `t` and `P>|t|` columns of a regression summary, the χ² of a contingency table, the F-statistic at the top of an OLS report. The gallery lets you choose each of them and see how their shape depends on the degrees of freedom.

## Moments: skewness and kurtosis

We summarize a distribution with a few numbers called **moments**:

1. **Mean** (1st moment): the centre.
2. **Variance** (2nd central moment): the spread.
3. **Skewness** (3rd standardized moment): asymmetry. $E\left[\left(\frac{X - \mu}{\sigma}\right)^3\right]$
   - 0: symmetric (normal).
   - Positive: a long **right** tail (income, waiting time, house prices). Mean > median.
   - Negative: a long **left** tail (grades on an easy exam, lifespan). Mean < median.
4. **Kurtosis** (4th standardized moment): the heaviness of the tails. Usually **excess kurtosis** (kurtosis − 3) is reported, so that the normal = 0.
   - Positive: heavy tails, extremes more frequent than under a normal (financial returns, the t distribution).
   - Negative: light tails (uniform: −1.2).

> **In real life:** Stock market returns usually have excess kurtosis between 5 and 10. A risk model that assumes a normal says "a 5% drop happens once in 100 years"; in reality it happens every few years. That is why many banks' risk models failed in the 2008 crisis.

**Names for kurtosis.**
- **Platykurtic** (excess kurtosis < 0): flatter, thin tails. Uniform: −1.2.
- **Mesokurtic** (≈ 0): like the normal.
- **Leptokurtic** (> 0): sharper peak and heavy tails. Student t with few df, the Laplace distribution (+3), financial returns.

## Multivariate normal: several variables together

Think of height and weight together. Both are normal, but they are positively correlated. A **multivariate normal** is defined by a mean vector $\boldsymbol{\mu}$ and a covariance matrix $\Sigma$:

$$f(\mathbf{x}) = \frac{1}{(2\pi)^{d/2}|\Sigma|^{1/2}} \exp\!\left(-\tfrac{1}{2}(\mathbf{x} - \boldsymbol{\mu})^\top \Sigma^{-1} (\mathbf{x} - \boldsymbol{\mu})\right)$$

- $\mathbf{x}$: a point with $d$ variables (e.g. height and weight, $d = 2$); $\boldsymbol{\mu}$: the mean vector.
- $\Sigma$: the covariance matrix; $|\Sigma|$: its determinant; $\Sigma^{-1}$: its inverse. The expression in the exponent is the distance of the point from the mean, taking correlation into account (Mahalanobis distance).

Geometrically: the equal-density curves are **ellipses**. The ellipse's axes are the eigenvectors of $\Sigma$ (exactly what PCA finds), and their lengths are proportional to the square roots of the eigenvalues. The expression in the exponent is the squared **Mahalanobis distance**: a distance that takes correlation into account.

Useful properties:

- Every marginal is normal; every conditional is normal too.
- $E[Y \mid X = x]$ is a linear function: **linear regression** falls out of the multivariate normal naturally.
- In a multivariate normal (and only there), correlation 0 means independence.

Gaussian mixture models, LDA/QDA, Gaussian processes, the Kalman filter and anomaly detection (with Mahalanobis distance) all rest on the multivariate normal.

## Which distribution where?

| Distribution | Story | Where in ML / data science |
|---|---|---|
| Uniform | Every value equally likely | Random number generation, random search for hyperparameter tuning, weight initialization |
| Exponential | Time between constant-rate events | Survival analysis, queueing models, customer arrivals |
| Normal | Sum of many small effects | The error assumption of linear regression, standardization, CLT, Gaussian noise |
| Lognormal | Product of many effects | Prices, income; log transform |
| Gamma | Sum of k waits; positive skewed values | Gamma regression (GLM), prior for a Poisson |
| Weibull | Lifetime of something that wears out | Survival analysis, predictive maintenance, warranty planning |
| Pareto | Power law: a few huge values | Degree distributions in networks, long-tail recommendation, revenue concentration |
| Beta | Uncertainty about a proportion | Bayesian A/B testing, Thompson sampling, rate estimation |
| Student t | Mean of a small sample | t-test, robust regression (heavy-tailed errors) |
| χ² | Sum of squared normals | Chi-square tests, feature selection (`chi2`) |
| F | Ratio of two variances | ANOVA, the regression F test |
| Multivariate normal | Normals that move together | GMM, LDA/QDA, Gaussian processes, Mahalanobis anomaly detection |

## Problems: how to detect them, how to fix them

**1. Assuming everything is normal.**
- *Detect:* the histogram is skewed or heavy-tailed; mean and median differ a lot; on a **Q-Q plot** the points leave the straight line at the ends; skewness above |1|, excess kurtosis above 3.
- *Fix:* apply a log or Box-Cox / Yeo-Johnson transform; use nonparametric methods (Mann-Whitney, bootstrap); pick a suitable family (lognormal, gamma, t).
- *Mini example:* house prices have skewness 2.8. After taking $\log(\text{price})$ the skewness drops to 0.2 and the linear regression residuals look much better behaved.

**2. Underestimating heavy tails.**
- *Detect:* "3σ" events happen far more often than expected (for a normal, once in 370 observations).
- *Fix:* use a t distribution or extreme value theory; measure risk with quantiles (VaR, expected shortfall) and historical data (historical simulation).

**3. Using z instead of t with a small sample.**
- *Detect:* $n < 30$ and $\sigma$ was estimated from the sample.
- *Fix:* use the critical value of the t distribution (`stats.t.ppf(0.975, df=n-1)`).

**4. Bias when transforming a log-scale prediction back.**
- *Detect:* a model trained on $\log(y)$ systematically underestimates total sales.
- *Fix:* $e^{\hat{y}}$ gives the median. For the mean use $e^{\hat{y} + \hat{\sigma}^2/2}$ (the smearing correction).

## Python

```python
from scipy import stats
import numpy as np

# Normal: height
H = stats.norm(loc=170, scale=8)
print(H.sf(186))                    # P(X > 186) = 0.023
print(H.cdf(180) - H.cdf(160))      # 0.789
print(H.ppf(0.95))                  # 183.2 cm for the tallest 5%

# Exponential: mean 10 min (scale = mean)
print(stats.expon(scale=10).sf(15)) # 0.223

# Normal approximation and continuity correction
print(stats.binom(100, 0.5).sf(59))           # exact: 0.0284
print(stats.norm(50, 5).sf(59.5))             # corrected: 0.0287

# t critical values
print(stats.t.ppf(0.975, df=[4, 29]), stats.norm.ppf(0.975))   # 2.776, 2.045, 1.960

# Skewness and kurtosis
x = np.random.default_rng(0).lognormal(mean=np.log(30), sigma=0.6, size=100_000)
print(np.mean(x), np.median(x))               # ~35.9, ~30
print(stats.skew(x), stats.kurtosis(x))       # positive, positive (excess)
print(stats.skew(np.log(x)))                  # ~0: symmetric after the log

# Multivariate normal: height and weight
mu = [170, 70]; S = [[64, 40], [40, 100]]     # corr = 40 / (8*10) = 0.5
mvn = stats.multivariate_normal(mu, S)
sample = mvn.rvs(5, random_state=0)
print(sample)
```

## Common mistakes

- **Reading a PDF value as a probability.** $f(170) = 0.05$ does not mean "the probability of being exactly 170 is 5%". Probability is always computed for an interval, as an area.
- **Mixing up scale and rate in scipy.** `stats.expon(scale=10)` is the exponential with mean 10, not rate 10. Same for the gamma.
- **Mixing up kurtosis and excess kurtosis.** scipy's `kurtosis()` returns excess by default (normal = 0); some software returns raw kurtosis (normal = 3).
- **Using "68-95-99.7" on non-normal data.** In a skewed distribution, the mean ± 2 SD may not cover 95%. Chebyshev's inequality guarantees at least 75% for any distribution; the rest depends on the shape.
- **Hunting outliers with z-scores and forgetting that outliers inflate the SD.** Large outliers enlarge the SD and shrink their own z-scores. Use a robust z-score (with the median and MAD).

## Test yourself

<details><summary><b>1. Screws made in a factory have normally distributed length, μ = 50 mm, σ = 0.4 mm. The length must be between 49.2 and 50.8 mm. What percentage of screws are defective?</b></summary>

The z-scores of the limits: $(49.2 - 50)/0.4 = -2$ and $(50.8 - 50)/0.4 = 2$.

The range $\mu \pm 2\sigma$ covers about 95.4%, so the defect rate is $1 - 0.954 \approx 4.6\%$.

If σ is cut to 0.2 mm, the limits become $\pm 4\sigma$ and the defect rate drops to 63 per million. The "Six Sigma" quality approach is built on this idea.
</details>

<details><summary><b>2. Requests reach a web service every 2 seconds on average (a Poisson process). What is the probability of no request for 5 seconds? If there has already been no request for 3 seconds, what is the probability of at least 5 more seconds without one?</b></summary>

The time between requests is exponential with mean 2 s: $P(X > 5) = e^{-5/2} \approx 0.082$.

Memorylessness: $P(X > 8 \mid X > 3) = P(X > 5) = 0.082$. The 3 seconds that passed change nothing.

The same result follows from the Poisson: the number of requests in 5 seconds is Poisson(2.5), and the probability of none is $e^{-2.5}$.
</details>

<details><summary><b>3. In a dataset, order value has mean 420 TL and median 180 TL. What can you say about the distribution? Will a linear regression model work well for this target?</b></summary>

The mean is more than twice the median: the distribution is strongly **right-skewed** (positive skewness). A few very large orders pull the mean up. It probably looks lognormal.

Applying linear regression directly to this target is problematic: large orders dominate the loss and the residuals are skewed. Model $\log(\text{value})$; when transforming back, $e^{\hat{y}}$ gives the median, and a revenue total needs the smearing correction. Alternative: a GLM or gradient boosting with a Gamma or Tweedie loss.
</details>

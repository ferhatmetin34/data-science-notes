## Why this topic?

The earlier pages of the credit risk section explained how PD, LGD and EAD are estimated and how they enter Basel capital. This page answers the two remaining questions. The first is accounting: how much should a bank set aside today as a **provision** for future credit losses? Since 2018 this has been governed by **IFRS 9** (TFRS 9 in Turkey), and its answer is the **expected credit loss** (ECL) model. The second is validation: how do we know that a model, once built, still works well? This question applies to both capital and provisioning models.

The two topics share a page because they are linked. IFRS 9 models ask for PDs that reflect current and future economic conditions; this is the practical counterpart of the PIT versus TTC distinction on the [PD modelling](#pd-scorecard) page. Validation tests both the ranking power (discrimination) and the level (calibration) of those PDs, as well as their stability over time. The page first covers ECL and the stage structure, then scenario weighting, and finally derives the validation measures and tests. The examples are fictional.

**In short:** an IFRS 9 provision is a forward-looking, scenario-weighted expected loss. Validation measures whether a model's ranking, level and input distribution are still valid.

## IFRS 9 expected credit loss

### Why a new model?

IAS 39, the standard before IFRS 9, used an **incurred loss** model: a provision was set aside only when there was evidence that a loss event had occurred. The 2008 crisis showed that this approach provided "too little, too late"; losses reached the balance sheet after the crisis had deepened. IFRS 9 replaced it with an **expected loss** model: provisions are set from the moment a loan is made, according to the losses expected in the future.

### The ECL formula

A loan's expected credit loss is the discounted sum of the expected loss in each period over its remaining life:

$$\text{ECL} = \sum_{t=1}^{T} \text{PD}^{\text{marg}}_t \times \text{LGD}_t \times \text{EAD}_t \times (1 + \text{EIR})^{-t}$$

Terms:

- **$\text{PD}^{\text{marg}}_t$:** the **marginal PD**; seen from today, the probability that the borrower defaults exactly in period $t$. It includes not having defaulted in earlier periods.
- **$\text{LGD}_t$, $\text{EAD}_t$:** the loss rate and exposure if default happens in period $t$. For an amortising loan EAD falls over time.
- **EIR:** the loan's effective interest rate; IFRS 9 asks for discounting at this rate.
- **$T$:** the horizon; 12 months or the loan's remaining life, depending on the stage.

The marginal PD follows from each period's **conditional PD** (the probability of default in a period given no default before it, $h_t$):

$$\text{PD}^{\text{marg}}_t = h_t \prod_{s<t} (1 - h_s), \qquad \text{lifetime PD} = \sum_{t=1}^{T} \text{PD}^{\text{marg}}_t = 1 - \prod_{t=1}^{T}(1 - h_t)$$

This is the same relationship as between the hazard and the event probability in [survival analysis](#survival): $\prod_{s<t}(1-h_s)$ is the probability of surviving without default until period $t$.

### Worked example

Take a loan repaid in annual instalments with 3 years left. The conditional PDs are 2%, 3% and 4%; EAD is 300,000, 200,000 and 100,000 TL; LGD 40%; effective interest rate 20%.

| Year | Conditional PD | Marginal PD | EAD | Discount | ECL contribution |
|---|---|---|---|---|---|
| 1 | 0.02 | 0.02 | 300,000 | 1/1.20 = 0.833 | 0.02 × 0.40 × 300,000 × 0.833 = 2,000 |
| 2 | 0.03 | 0.98 × 0.03 = 0.0294 | 200,000 | 0.694 | 1,633 |
| 3 | 0.04 | 0.98 × 0.97 × 0.04 = 0.0380 | 100,000 | 0.579 | 880 |

The 12-month ECL is 2,000 TL and the lifetime ECL $2{,}000 + 1{,}633 + 880 = 4{,}514$ TL. The lifetime PD is 8.74%. If the loan moves from Stage 1 to Stage 2, the provision more than doubles even if nothing about the borrower changes. This jump in provisions when a loan changes stage is called the **cliff effect**.

### Three stages

IFRS 9 divides loans into three stages according to how their credit risk has changed since they were granted:

- **Stage 1:** loans whose credit risk has not increased significantly since origination; only a **12-month ECL** is set aside.
- **Stage 2:** loans with a **significant increase in credit risk** (SICR) that have not yet defaulted; a **lifetime ECL** is set aside.
- **Stage 3:** defaulted (credit-impaired) loans; a lifetime ECL is set aside and interest income is computed on the net amount after provisions, not on the gross amount.

### How is a significant increase (SICR) detected?

The standard gives no exact formula for SICR; it asks the bank to compare, at each reporting date, the loan's **current lifetime default risk with that at origination**. That this comparison is relative matters: a loan priced as risky at origination does not move to Stage 2 just because it is risky. In practice three criteria are used together:

- **Relative threshold:** the current lifetime PD exceeds a multiple of the original one (for example 2 or 3 times).
- **Absolute threshold:** to stop the relative threshold being over-sensitive at very low PDs, the PD increase may also be required to exceed a number of points.
- **Days-past-due backstop:** the standard treats more than 30 days past due as a rebuttable indicator of SICR (likewise, 90 days is a rebuttable presumption of default).

Example (5-year lifetime PD, relative threshold 3 times, 30-day backstop):

| Customer | Annual PD at origination | Annual PD today | Days past due | Lifetime PD ratio | Stage |
|---|---|---|---|---|---|
| A | 0.5% | 1.2% | 0 | 2.37 | 1 |
| B | 0.5% | 2.0% | 0 | 3.88 | 2 |
| C | 8.0% | 12.0% | 10 | 1.39 | 1 |
| D | 2.0% | 1.5% | 45 | 0.76 | 2 |

C's PD today is six times B's, but C stays in Stage 1 because it was granted at high risk to begin with and its risk has not risen much in relative terms. D's PD has fallen, but the 45-day backstop moves it to Stage 2. A weakness of the relative rule is visible here too: for high-risk loans like C, a 4-point PD increase can be a material deterioration; this is why relative and absolute thresholds are often used together.

**In short:** ECL is the sum of the products of marginal PD, LGD, EAD and the discount factor. Stage 1 gets a 12-month ECL, Stages 2 and 3 a lifetime ECL; the stage is set by the relative increase in risk since origination.

## Forward-looking information and scenario weighting

IFRS 9 requires ECL to reflect "reasonable and supportable" forward-looking information and to be **probability-weighted**. In practice banks define a few macroeconomic scenarios (upside, base, downside), compute PD, LGD and EAD under each, and weight the ECLs by the scenario probabilities. For this, TTC or historical PDs are linked to macro variables and converted into PIT PDs; the Vasicek link on the [PD modelling](#pd-scorecard) page is the simplest form of this.

There is an important mathematical point here: PD is a **non-linear** function of the macro variables. So weighting ECLs across scenarios is not the same as weighting the scenarios and computing ECL in a single "average scenario":

$$\sum_s w_s\, \text{PD}(z_s) \;\neq\; \text{PD}\Big(\sum_s w_s z_s\Big)$$

Terms: $w_s$ is the probability of scenario $s$, $z_s$ the state of the economy in that scenario, and $\text{PD}(z)$ the PD when the economy is at $z$. Because the PD function is convex in the bad direction (it rises very fast in the downside), Jensen's inequality makes the left-hand side larger. Example: for a portfolio with a TTC PD of 2% ($\rho = 0.12$), the PDs under upside ($z = 1$, weight 30%), base ($z = 0$, 50%) and downside ($z = -2$, 20%) are 0.53%, 1.43% and 7.34%. The weighted PD is 2.34%; the PD computed in the weighted-average scenario ($z = -0.1$) is 1.57%. Using a single scenario would understate the provision by a third. This is the technical reason the standard asks for several scenarios.

**In short:** ECL is computed under several macro scenarios and weighted by their probabilities. Because PD depends non-linearly on the economy, a single average scenario loses the weight of the bad scenarios and understates the provision.

## Model validation

Validation is the independent testing of whether a model works for its purpose. For credit risk models three questions are asked: does the model separate goods from bads (discrimination), do its predicted probabilities match outcomes (calibration), and has the customer population changed since the model was built (stability)?

### Discrimination: AUC, Gini and KS

**AUC** (the area under the ROC curve) is the probability that a randomly chosen bad customer gets a riskier score than a randomly chosen good customer. 0.5 means random ranking, 1 perfect ranking. Credit risk more often uses the **Gini** coefficient:

$$\text{Gini} = 2\,\text{AUC} - 1$$

Gini is the same number as the **accuracy ratio** (AR) computed from the cumulative accuracy profile (CAP) curve; the equality follows from a linear relationship between the areas of the CAP and ROC curves. Gini is read between 0 and 1: 0 random, 1 perfect.

The **KS** (Kolmogorov–Smirnov) statistic is the largest gap between the cumulative score distributions of goods and bads:

$$\text{KS} = \max_s \big| F_{\text{bad}}(s) - F_{\text{good}}(s) \big|$$

Terms: $F_{\text{bad}}(s)$ and $F_{\text{good}}(s)$ are the shares of bads and goods with scores riskier than $s$. KS measures the best separation at a single cut-off; Gini summarises all cut-offs.

These measures have their own sampling uncertainty, which is large when there are few bads. In the Python section's sample of 5,000 observations with 419 bads, Gini is 0.523 with a 95% bootstrap interval of 0.476–0.574: about ±5 points. A 3-point drop in Gini between two periods is therefore not, on its own, evidence of deterioration. *How to fix it:* always report Gini with a confidence interval; when comparing two models' Gini on the same sample, use a paired test (DeLong's test).

### Stability: PSI and CSI

The **PSI** (Population Stability Index) compares the score distribution in the period the model was developed with today's. The score is split into ranges and

$$\text{PSI} = \sum_{i} (b_i - a_i)\,\ln\frac{b_i}{a_i}$$

is computed. Terms: $a_i$ is the share of customers in range $i$ in the development period, $b_i$ the share in the same range today. The formula is exactly the same as [IV](#pd-scorecard); it is the symmetric KL divergence between the two distributions (Jeffreys divergence): $\text{PSI} = D_{KL}(b\,\|\,a) + D_{KL}(a\,\|\,b)$. Common thresholds: below 0.1 stable, 0.1–0.25 to be monitored, above 0.25 a significant shift. These thresholds are industry convention, not theory. In the Python experiment, for a score distribution with a standard deviation of 50, a 10-point shift gives a PSI of 0.046 and a 25-point shift 0.240; the "significant shift" threshold roughly corresponds to a shift of half a standard deviation.

The **CSI** (Characteristic Stability Index) does the same calculation for each variable separately and shows which variable a shift in the score distribution comes from. One limitation of PSI matters: it measures only the input distribution, not the model's accuracy. If the economy deteriorates while the customer population stays the same, PSI stays near zero but realised defaults rise. This is why PSI does not replace calibration tests.

### Calibration: the binomial test and the correlation problem

If a grade has a PD of 2% and 2,000 borrowers, the model expects 40 defaults a year on average. The **binomial test** checks, assuming defaults are independent, whether the observed number of defaults is consistent with this expectation: if it exceeds the upper 99% quantile of the $\text{Binom}(N, \text{PD})$ distribution (here 55), the PD is concluded to be too low.

The problem is that defaults are not independent. As we saw on the [Credit risk basics](#kredi-risk-temel) page, borrowers share a common economic factor; defaults rise together in bad years. The binomial test mistakes this common fluctuation for model error. In the Python experiment, testing a model whose PD is exactly right ($\rho = 0.12$) over 20,000 different years, the binomial test rejects it in 23.4% of years; the intended error rate is 1%. An upper bound that accounts for correlation (from the Vasicek distribution) is 183 defaults, with a false rejection rate of 1.1%.

But this correction has a price: the correlated test has very low **power**. When the true PD is 3% (the model underpredicts by a third), the correlated test rejects the model in a single year with only 3.4% probability. A bad year and a bad model are almost indistinguishable in a single year of data. *How to fix it:* assess calibration with several years of data (compare the long-run average of annual default rates with the PD); read the binomial test with correlation-adjusted bounds or with the traffic-light approach proposed by Tasche (2008) (green, yellow, red zones); do not treat a single year's rejection on its own as grounds for changing the model. In the European Central Bank's validation reporting, the Jeffreys test (a Bayesian interval for a binomial proportion) is used for PD calibration; it too treats defaults as independent and carries the same limitation.

### The Hosmer–Lemeshow test

The **Hosmer–Lemeshow test** checks calibration across the whole PD range at once. Borrowers are split into $g$ groups by predicted PD (usually deciles), and observed and expected defaults are compared in each group:

$$\text{HL} = \sum_{k=1}^{g} \frac{(O_k - E_k)^2}{E_k (1 - E_k / n_k)} \;\sim\; \chi^2_{g-2}$$

Terms: $O_k$ is the observed number of defaults in group $k$, $E_k$ the sum of PDs in that group (expected defaults), and $n_k$ the number of borrowers in the group. Each term is the square of the gap between observed and expected, standardised by the binomial variance. If the model is calibrated, the sum is approximately chi-squared with $g-2$ degrees of freedom.

The test has two weaknesses. The first is the same as the binomial test's: it treats defaults as independent. The second is its sensitivity to sample size: in large portfolios even trivial deviations come out statistically significant, while in small ones large deviations go unnoticed. In the Python experiment, a model that underpredicts PDs by 15% gives $p = 0.015$ with 2,000 borrowers and $p < 0.0001$ with 50,000; the same deviation looks "much more significant" as the sample grows. *How to fix it:* report the size of the deviation (observed / expected ratio, a group-level calibration chart) alongside the p-value; for large portfolios set a threshold that matters for the business instead of relying on statistical significance.

**In short:** discrimination is measured with Gini and KS, stability with PSI and CSI, calibration with the binomial and Hosmer–Lemeshow tests. Because of default correlation, tests that assume independence reject correct models in bad years; accounting for correlation fixes this but makes a single-year test very weak.

## Where do sources disagree?

Three points stand out. The first is SICR thresholds: the standard gives no number; some banks use the relative PD increase, some rating downgrades, some a combination, and thresholds vary across institutions. The second is PSI thresholds: 0.1 and 0.25 are a common industry convention without a firm basis, and they depend on the number of ranges and the sample size; Yurdakul (2018) derives the sampling distribution of PSI and suggests choosing thresholds by sample size. The third is calibration tests: the Basel Committee's validation study (BCBS 2005) and Tasche (2008) stress that tests assuming independence are overly strict under correlation; regulatory reporting nonetheless keeps using tests that assume independence (binomial, Jeffreys) because they are simple. In practice the two approaches are read together.

## Simulation

In the simulation you can generate a grade's annual number of defaults for thousands of years and see when the binomial test and the correlation-aware test decide correctly and when they do not.

<!-- sim -->

A few things worth trying (2,000 borrowers, PD 2%, 99% confidence):

- **With zero correlation** the two tests give the same bound (55) and reject the correct model in about 1% of years; in this world the binomial test is right.
- **With a correlation of 0.12** the binomial test rejects the correct model in 24% of years; the correlated bound rises to 190 and the error rate stays at 1%.
- **Set the true PD to 1.5 times the model PD:** with zero correlation both tests catch the error in about 75% of years. With a correlation of 0.12 the correlated test catches it in only 3% of years. Seeing a calibration error in a single year of data is very hard in a correlated world.

## In Python

The code computes the worked ECL example and the scenario weighting, decides the stage for four customers, computes Gini, KS and a bootstrap confidence interval and PSI under three shifts, and finally tests the binomial and Hosmer–Lemeshow tests by simulation.

```python
import numpy as np, pandas as pd
from scipy.stats import norm, binom, chi2
from sklearn.metrics import roc_auc_score
pd.set_option("display.width", 130)
rng = np.random.default_rng(5)

# 1) Worked example: a 3-year loan repaid in annual instalments
pd_cond = np.array([0.02, 0.03, 0.04])                 # probability of default in a year, given survival into it
survive = np.r_[1, np.cumprod(1 - pd_cond)[:-1]]
pd_marg = survive * pd_cond                            # probability, seen from today, of default in year t
ead, lgd, eir = np.array([300_000, 200_000, 100_000]), 0.40, 0.20
disc = (1 + eir) ** -np.arange(1, 4)
contrib = pd_marg * lgd * ead * disc
print(pd.DataFrame(dict(year=[1, 2, 3], conditional_PD=pd_cond, marginal_PD=pd_marg, EAD=ead, discount=disc, ECL_contribution=contrib)).round(5).to_string(index=False))
print(f"12-month ECL (Stage 1) = {contrib[0]:,.0f} TL | lifetime ECL (Stage 2) = {contrib.sum():,.0f} TL | lifetime PD = {pd_marg.sum():.4f}")

# 2) Scenario weighting: PD is a non-linear function of the macro factor
def pit(pd_ttc, z, rho=0.12): return norm.cdf((norm.ppf(pd_ttc) - np.sqrt(rho) * z) / np.sqrt(1 - rho))
sen = pd.DataFrame(dict(scenario=["upside", "base", "downside"], weight=[0.3, 0.5, 0.2], z=[1.0, 0.0, -2.0]))
sen["PD"] = pit(0.02, sen.z)
print("\n", sen.round(4).to_string(index=False))
print(f"Weighted PD = {np.sum(sen.weight * sen.PD):.4f} | PD in the weighted scenario (z = {np.sum(sen.weight*sen.z):.1f}) = {pit(0.02, np.sum(sen.weight*sen.z)):.4f}")

# 3) SICR: lifetime PD at origination and today
def lifetime_pd(p, years=5): return 1 - (1 - p) ** years
ex = pd.DataFrame(dict(customer=["A", "B", "C", "D"], pd_origination=[0.005, 0.005, 0.08, 0.02], pd_today=[0.012, 0.020, 0.12, 0.015], days_past_due=[0, 0, 10, 45]))
ex["life_orig"] = lifetime_pd(ex.pd_origination); ex["life_today"] = lifetime_pd(ex.pd_today)
ex["ratio"] = ex.life_today / ex.life_orig
ex["stage"] = np.where((ex.ratio >= 3) | (ex.days_past_due > 30), 2, 1)
print("\n", ex.round(4).to_string(index=False))

# 4) Discrimination: Gini, KS and a bootstrap confidence interval
n = 5_000; s = rng.standard_normal(n); y = (rng.random(n) < 1 / (1 + np.exp(-(-3 + 1.2 * s)))).astype(int)
auc = roc_auc_score(y, s); srt = np.argsort(-s); cb = np.cumsum(y[srt]) / y.sum(); cg = np.cumsum(1 - y[srt]) / (1 - y).sum()
print(f"\nAUC {auc:.4f}, Gini {2*auc-1:.4f}, KS {np.max(np.abs(cb - cg)):.4f}, number of bads {y.sum()}")
gb = [2 * roc_auc_score(y[i], s[i]) - 1 for i in (rng.integers(0, n, n) for _ in range(500))]
print(f"Gini 95% bootstrap interval: {np.percentile(gb, [2.5, 97.5]).round(4)}")

# 5) PSI: development vs current score distribution (10 equal-frequency bins)
def psi(a, b, edges):
    pa = np.histogram(a, edges)[0] / len(a); pb = np.histogram(b, edges)[0] / len(b)
    return np.sum((pb - pa) * np.log(pb / pa))
dev = rng.normal(600, 50, 20_000); edges = np.r_[-np.inf, np.quantile(dev, np.linspace(0.1, 0.9, 9)), np.inf]
for shift, name in [(0, "same distribution (new sample)"), (10, "mean shifted by 10 points"), (25, "mean shifted by 25 points")]:
    print(f"PSI, {name}: {psi(dev, rng.normal(600 - shift, 50, 20_000), edges):.4f}")

# 6) Backtesting: the binomial test ignores correlation
N, pd_true, rho, years = 2_000, 0.02, 0.12, 20_000
Z = rng.standard_normal(years); D = rng.binomial(N, pit(pd_true, Z, rho))   # 20,000 years of a model with the right PD
ub_binom = binom.ppf(0.99, N, pd_true)
ub_vas = N * pit(pd_true, norm.ppf(0.01), rho)                                # Vasicek 99% upper bound (large portfolio)
print(f"\nBinomial 99% upper bound {ub_binom:.0f} defaults; Vasicek 99% upper bound {ub_vas:.0f}")
print(f"Rejection rate of the correct model: binomial {np.mean(D > ub_binom):.3f} | Vasicek {np.mean(D > ub_vas):.3f} (target 0.01)")
D2 = rng.binomial(N, pit(0.03, Z, rho))                                       # true PD 3%, the model says 2%
print(f"Power when the model says 2% but the truth is 3%: binomial {np.mean(D2 > ub_binom):.3f} | Vasicek {np.mean(D2 > ub_vas):.3f}")

# Hosmer-Lemeshow: a calibrated model and one that underpredicts by 15%, small and large samples
def hl(p, y, g=10):
    q = pd.qcut(p, g, labels=False, duplicates="drop"); t = pd.DataFrame(dict(p=p, y=y, q=q)).groupby("q").agg(n=("y", "size"), O=("y", "sum"), E=("p", "sum"))
    st = np.sum((t.O - t.E) ** 2 / (t.E * (1 - t.E / t.n))); return st, 1 - chi2.cdf(st, len(t) - 2)
for nn in [2_000, 50_000]:
    x = rng.standard_normal(nn); p_true = 1 / (1 + np.exp(-(-3 + x))); yy = (rng.random(nn) < p_true).astype(int)
    print(f"n = {nn}: HL p-value calibrated model {hl(p_true, yy)[1]:.3f} | 15% underprediction p-value {hl(0.85 * p_true, yy)[1]:.4f}")
```

Output:

```text
 year  conditional_PD  marginal_PD    EAD  discount  ECL_contribution
    1            0.02      0.02000 300000   0.83333        2000.00000
    2            0.03      0.02940 200000   0.69444        1633.33333
    3            0.04      0.03802 100000   0.57870         880.18519
12-month ECL (Stage 1) = 2,000 TL | lifetime ECL (Stage 2) = 4,514 TL | lifetime PD = 0.0874

 scenario  weight    z     PD
  upside     0.3  1.0 0.0053
    base     0.5  0.0 0.0143
downside     0.2 -2.0 0.0734
Weighted PD = 0.0234 | PD in the weighted scenario (z = -0.1) = 0.0157

 customer  pd_origination  pd_today  days_past_due  life_orig  life_today  ratio  stage
       A           0.005     0.012              0     0.0248      0.0586 2.3666      1
       B           0.005     0.020              0     0.0248      0.0961 3.8818      2
       C           0.080     0.120             10     0.3409      0.4723 1.3853      1
       D           0.020     0.015             45     0.0961      0.0728 0.7575      2

AUC 0.7613, Gini 0.5226, KS 0.3856, number of bads 419
Gini 95% bootstrap interval: [0.4761 0.5737]
PSI, same distribution (new sample): 0.0005
PSI, mean shifted by 10 points: 0.0461
PSI, mean shifted by 25 points: 0.2395

Binomial 99% upper bound 55 defaults; Vasicek 99% upper bound 183
Rejection rate of the correct model: binomial 0.234 | Vasicek 0.011 (target 0.01)
Power when the model says 2% but the truth is 3%: binomial 0.405 | Vasicek 0.034
n = 2000: HL p-value calibrated model 0.280 | 15% underprediction p-value 0.0153
n = 50000: HL p-value calibrated model 0.353 | 15% underprediction p-value 0.0000
```

## Common problems and how to fix them

- **Using TTC PDs directly in ECL.** The provision does not reflect current and future conditions. *Fix:* link PDs to macro variables and convert them to PIT PDs under scenarios.
- **A single scenario.** Because PD is non-linear, the provision is understated. *Fix:* at least three scenarios and a probability-weighted average of the scenario ECLs (not of the PDs).
- **Setting SICR by absolute PD.** Loans that were risky at origination wrongly move to Stage 2. *Fix:* the relative increase since origination, alongside an absolute threshold and the 30-day backstop.
- **Comparing Gini without a confidence interval.** Small drops can be sampling noise. *Fix:* bootstrap intervals and paired tests.
- **Treating PSI as the only validation measure.** When the economy changes but the population does not, PSI shows no problem. *Fix:* calibration and discrimination tests alongside PSI.
- **Changing the model on a single year's binomial rejection.** Because of correlation, correct models are rejected in bad years. *Fix:* correlation-adjusted bounds, the traffic-light approach and multi-year assessment.
- **Fixating on Hosmer–Lemeshow's small p-value in a large portfolio.** *Fix:* report the size of the deviation and whether it matters for the business.

## Test yourself

<details><summary>1. What is the lifetime PD of a 2-year loan with a conditional PD of 5% each year?</summary>

$1 - (1 - 0.05)^2 = 1 - 0.9025 = 9.75\%$. The second year's marginal PD is $0.95 \times 0.05 = 0.0475$; the total is $0.05 + 0.0475 = 0.0975$.
</details>

<details><summary>2. One loan's annual PD has risen from 10% at origination to 14%; another's from 0.4% to 1.2%. With a relative threshold of 2 times, which moves to Stage 2?</summary>

Only the second: its PD has tripled. The first loan's PD has risen by 4 points but only 1.4 times in relative terms. An absolute threshold can also be used to decide whether the first loan's increase is significant.
</details>

<details><summary>3. An analyst takes the weighted average of the macro variables of three scenarios and computes a single ECL. Why is the result biased?</summary>

PD is a non-linear function of the macro variables that is convex in the bad direction. By Jensen's inequality, the weighted average of the PDs is larger than the PD in the average scenario. A single average scenario loses the weight of the downside and understates the provision.
</details>

<details><summary>4. A model has an AUC of 0.78. What is its Gini coefficient?</summary>

$\text{Gini} = 2 \times 0.78 - 1 = 0.56$.
</details>

<details><summary>5. A score distribution over four ranges was 25%, 25%, 25%, 25% at development and is 20%, 25%, 25%, 30% today. What is the PSI?</summary>

$(0.20 - 0.25)\ln(0.20/0.25) + 0 + 0 + (0.30 - 0.25)\ln(0.30/0.25) = (-0.05)(-0.223) + (0.05)(0.182) = 0.0112 + 0.0091 = 0.020$. It is considered stable.
</details>

<details><summary>6. A grade has a PD of 1% and 5,000 borrowers, and 120 defaults were observed in a crisis year (50 expected). The binomial test rejects the model decisively. Is the model wrong?</summary>

This cannot be said from one year. Defaults are correlated through the common economic factor; in a bad year, even a correct model's grade can see more than twice the expected number of defaults. The assessment needs a correlation-aware bound, several years of data and the through-the-cycle average.
</details>

<details><summary>7. PSI is 0.02, but last year's realised default rate was twice the model PD. How is this possible?</summary>

PSI measures only whether the score distribution has changed. If the economy deteriorated while the customer population stayed the same, scores keep the same distribution but the default probability at each score rises. This is a calibration problem, seen through calibration tests, not PSI.
</details>

## References

- IASB (2014), *IFRS 9 Financial Instruments*, especially Section 5.5 (Impairment) and Appendix B5.5.
- Basel Committee on Banking Supervision (2005), *Studies on the Validation of Internal Rating Systems*, Working Paper No. 14.
- Basel Committee on Banking Supervision (2015), *Guidance on credit risk and accounting for expected credit losses*.
- Tasche, D. (2008), "Validation of internal rating systems and PD estimates", in *The Analytics of Risk Model Validation*, Academic Press.
- Hosmer, D. W. and Lemeshow, S. (1980), "Goodness of fit tests for the multiple logistic regression model", *Communications in Statistics*.
- DeLong, E. R., DeLong, D. M. and Clarke-Pearson, D. L. (1988), "Comparing the areas under two or more correlated receiver operating characteristic curves", *Biometrics*.
- Engelmann, B., Hayden, E. and Tasche, D. (2003), "Testing rating accuracy", *Risk* (the link between the CAP accuracy ratio and AUC).
- Yurdakul, B. (2018), *Statistical Properties of Population Stability Index*, doctoral dissertation, Western Michigan University.
- ECB (2019), *Instructions for reporting the validation results of internal models* (Jeffreys test).
- Bellini, T. (2019), *IFRS 9 and CECL Credit Risk Modelling and Validation*, Academic Press.
- Baesens, B., Rösch, D. and Scheule, H. (2016), *Credit Risk Analytics*, Wiley.

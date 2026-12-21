## Why this topic?

On the [Credit risk basics](#kredi-risk-temel) page we wrote expected loss as $\text{EL} = \text{PD} \times \text{LGD} \times \text{EAD}$; the [PD modelling](#pd-scorecard) page covered the first factor. This page covers the other two. **LGD** (loss given default) is the share of the amount owed at default that is ultimately not recovered; **EAD** (exposure at default) is how much the bank will be owed at the moment of default.

Modelling these two parameters raises different difficulties from PD. PD is a probability and its target variable is 0 or 1. LGD is a ratio between 0 and 1 that often piles up at both ends, and it becomes final only months or even years after default. The difficulty with EAD appears in limit products: borrowers draw their unused limit as they get into trouble, and the ratio that measures this becomes unstable as its denominator shrinks. Moreover, both parameters move with the economy: in bad years defaults rise and LGD and EAD rise too. That is why capital calculations ask for bad-period values, not averages.

The page first explains how LGD is measured (workout LGD), then why its distribution is hard to model and the two-stage model, beta regression and fractional logit developed for it. It then derives downturn LGD and the Frye–Jacobs formula that links it to the Vasicek model. The last section covers EAD and CCF modelling. The examples are fictional.

**In short:** LGD is a ratio and EAD an amount to predict. Both have unusual distributions and both get worse in a bad economy; modelling is built around these two facts.

## How is LGD measured?

The **recovery rate** is the share of the amount owed at default that is recovered through collections, and LGD = 1 − recovery rate. There are three ways to measure it. **Market LGD** comes from the market price of a defaulted bond shortly (usually 30 days) after default and can only be used for traded debt. **Implied LGD** is backed out of credit spreads observed in the market. The most common in banking is **workout LGD**: all recoveries and costs after default are tracked and discounted to the date of default.

$$\text{LGD} = 1 - \frac{\sum_t \text{recovery}_t \,(1+i)^{-t} - \sum_t \text{cost}_t \,(1+i)^{-t}}{\text{EAD}}$$

Terms:

- **recovery$_t$:** a payment received $t$ years after default from the borrower, a guarantor or the sale of collateral.
- **cost$_t$:** legal, enforcement, appraisal, sale and collections team costs incurred in the same process.
- **$i$:** the discount rate. It reflects the time value of money and the uncertainty of recovery. The loan's contract rate, the funding cost or a risk-free rate plus a risk premium can be used; the choice varies across institutions and affects the result considerably.
- **EAD:** the amount owed at default.

### Worked example: an unsecured personal loan

A personal loan defaults with 50,000 TL owed. Recoveries are 8,000 TL in month 6, 12,000 TL in month 18 and 5,000 TL in month 30; costs are 2,000 TL in month 3 and 1,500 TL in month 18. With an annual discount rate of 30%, the present value of one lira received $t$ months later is $1.30^{-t/12}$: 0.937, 0.877, 0.675 and 0.519 for months 3, 6, 18 and 30.

- Present value of recoveries: $8{,}000 \times 0.877 + 12{,}000 \times 0.675 + 5{,}000 \times 0.519 = 17{,}707$ TL.
- Present value of costs: $2{,}000 \times 0.937 + 1{,}500 \times 0.675 = 2{,}885$ TL.
- LGD $= 1 - (17{,}707 - 2{,}885)/50{,}000 = 70.4\%$.

Without discounting, LGD would be $1 - (25{,}000 - 3{,}500)/50{,}000 = 57\%$. In a high-rate environment a long collection process is a much larger economic loss, even if it recovers the same nominal amount.

### A secured loan: cure and loss severity

In secured loans such as mortgages, a large share of defaulted borrowers return to paying before the collateral is sold. This is called a **cure**, and the LGD of these loans is close to zero. For those that do not cure, the collateral is sold and the loss depends on how much of the debt the sale proceeds cover. LGD therefore splits into two parts:

$$E[\text{LGD}] = (1 - P(\text{cure})) \times E[\text{severity} \mid \text{not cured}]$$

Terms: $P(\text{cure})$ is the probability that a defaulted loan returns to paying, and **severity** is the loss rate of loans that do not cure.

Example: a mortgage with 1,600,000 TL owed on a house worth 2,000,000 TL (loan-to-value, LTV, 80%). A forced sale fetches 25% below value, sale costs are 5% and the sale takes 18 months. The sale nets $2{,}000{,}000 \times 0.75 \times 0.95 = 1{,}425{,}000$ TL, with present value $1{,}425{,}000 \times 0.675 = 961{,}391$ TL, so severity is $1 - 961{,}391/1{,}600{,}000 = 39.9\%$. If 60% of defaulters cure, expected LGD is $0.40 \times 0.399 = 16.0\%$. The calculation shows how much three things drive LGD: LTV, the forced-sale discount and the time to sale. When house prices fall, all three worsen together.

### Incomplete workouts

Workout LGD becomes final only when the collection process ends. Loans that defaulted in recent years have not finished their workouts; dropping them from the data skews the sample towards quick and successful (usually low-LGD) recoveries. This is called **resolution bias**. *How to fix it:* estimate the remaining recoveries of open cases from the recovery curves of similar closed cases, or use [survival analysis](#survival) methods developed for right-censored data.

**In short:** workout LGD is the ratio of discounted recoveries and costs to the amount owed; the discount rate and the length of collection strongly affect the result. For secured loans, LGD is the product of the probability of not curing and the loss severity of those that do not cure.

## The LGD distribution and its models

### Why is it a hard target?

The LGD distribution is often **bimodal** (U-shaped): most loans either lose nothing (cure, full recovery) or are almost entirely lost, with little in between. In the fictional data in the Python section, 61% of defaulted loans have an LGD of exactly zero; the mean is 18% and the median zero. This distribution breaks three standard assumptions at once.

- **Boundedness:** LGD lies between 0 and 1. Ordinary linear regression (OLS) does not know these bounds and produces impossible predictions; in the experiment 8.5% of test predictions fall below 0 or above 1.
- **Non-normal errors:** OLS confidence intervals and tests assume normal, constant-variance errors; for a bounded, bimodal variable the error variance depends on the mean.
- **Mixture structure:** zero values and positive values come from different processes (returning to paying versus selling the collateral). A single equation tries to explain both processes at once.

### Fractional logit

The **fractional logit** model of Papke and Wooldridge (1996) models the expected value of a ratio with the logistic function: $E[\text{LGD} \mid x] = 1/(1 + e^{-x^\top\beta})$. Estimation uses the Bernoulli likelihood as if LGD were a 0–1 label, but the target is a continuous ratio. This is a **quasi-likelihood** method: we know LGD is not actually Bernoulli distributed, but the likelihood equation has the form $\sum_i (y_i - \mu_i)\, x_i = 0$ and relies only on the mean being correctly specified. If the mean model is right, the estimate is consistent; the shape of the distribution (two modes, a pile at zero) does not matter. Predictions always stay between 0 and 1. For standard errors, a robust (sandwich) estimator that does not rely on the distributional assumption should be used.

### Beta regression

The **beta distribution** is a flexible distribution for variables between 0 and 1; it can be unimodal, U-shaped or skewed. The **beta regression** of Ferrari and Cribari-Neto (2004) writes the distribution in terms of a mean $\mu$ and a precision $\phi$:

$$y \sim \text{Beta}(\mu\phi,\; (1-\mu)\phi), \qquad \text{logit}(\mu) = x^\top \beta, \qquad \text{Var}(y) = \frac{\mu(1-\mu)}{1+\phi}$$

Terms: $\mu$ is the expected LGD and $\phi$ the precision parameter; as $\phi$ grows the distribution narrows around the mean. The variance formula shows explicitly that for a bounded variable the variance depends on the mean: a variable with mean 0.5 can spread far more than one with mean 0.05.

The beta distribution does not allow values of exactly 0 or 1, yet LGD data has many of them. There are three fixes: pull the values slightly inside the bounds (Smithson and Verkuilen 2006: $y' = (y(n-1) + 0.5)/n$), use a zero–one inflated beta that models the piles at zero and one with separate probabilities, or use the two-stage model below.

### The two-stage model

The two-stage model models the mixture structure of LGD directly. In the first stage a logistic regression estimates $P(\text{LGD} > 0 \mid x)$, the probability of not curing or of having a loss; in the second stage a beta regression (or another severity model) fitted only on loans with a positive loss estimates $E[\text{LGD} \mid \text{LGD} > 0, x]$. The prediction is the product of the two:

$$E[\text{LGD} \mid x] = P(\text{LGD} > 0 \mid x) \times E[\text{LGD} \mid \text{LGD} > 0,\; x]$$

This follows directly from the law of total expectation: if LGD is zero, its contribution is zero. Another advantage of the model is interpretation: the variables that raise the chance of cure (such as the length of the customer's relationship with the bank) and those that reduce severity (collateral, low LTV) are seen separately. For example, LTV matters in both stages but for different reasons: a borrower with high LTV is less inclined to return to paying, and selling the collateral covers less of the debt.

### Which is best?

The result of the Python experiment is instructive: on test data the RMSE of the three models is almost the same (0.257, 0.256, 0.256). With a bimodal target, predicting the LGD of individual loans is hard and the variance any model explains is small. The difference shows up in calibration: splitting predictions into deciles and comparing each decile's mean prediction with its realised mean, the worst decile error is 5.4 points for OLS, 2.5 points for fractional logit and 1.2 points for the two-stage model. Where LGD is used (EL, capital), what matters is that group averages are right, not individual loans; LGD models should therefore be judged on group-level calibration, not on RMSE or R². Sources disagree here too: Bellotti and Crook (2012) found that simple OLS was not far behind complex models on many data sets, while Loterman et al. (2012) found non-linear methods clearly better on some; both agree that explained variance is usually low.

**In short:** LGD is a bounded, bimodal target. Fractional logit models only the mean and is consistent; beta regression also models the distribution but does not allow exact 0 and 1; the two-stage model separates cure and severity. The models differ in calibration, not in RMSE.

## Downturn LGD

On the [Credit risk basics](#kredi-risk-temel) page we saw that the Basel formula treats LGD as fixed, which is why a bad-period LGD, not an average one, must go into the formula. There are two separate reasons for this.

### How the average is taken matters

The simple average of the yearly average LGDs (**year-weighted average**) gives little weight to bad years with many defaults. The average over individual defaults (**default-weighted average**) gives bad years weight in proportion to their number of defaults. Because LGD is high in bad years, the default-weighted average is higher. In the Python experiment, over a fictional 30-year history, the year-weighted average is 34%, the default-weighted average 45% and the average of the worst three years 57%. Basel asks for the default-weighted average as the long-run average; the term $E[\text{LGD} \mid D = 1]$ in the [EL formula](#kredi-risk-temel) is exactly this.

### Frye–Jacobs: linking LGD to the Vasicek model

The second reason is that LGD rises in bad years. Frye and Jacobs (2012) proposed a simple way to add this consistently to the Vasicek model. The idea: if the loss rate has the same one-factor structure as the default rate and both depend on the same economic factor, LGD becomes a function of the default rate:

$$\text{LGD}(c) = \frac{\Phi\big(\Phi^{-1}(c) - k\big)}{c}, \qquad k = \frac{\Phi^{-1}(\text{PD}) - \Phi^{-1}(\text{PD} \cdot \text{ELGD})}{\sqrt{1-\rho}}$$

Terms:

- **$c$:** that year's (conditional) default rate; in the Vasicek model $c = p(Z)$.
- **ELGD:** the default-weighted long-run average LGD.
- **PD, $\rho$:** the borrower's PD and the asset correlation.
- **$k$:** the constant that links the default rate and the loss rate; it ensures the formula gives the right expected loss (PD × ELGD) in an average year.
- **$\Phi\big(\Phi^{-1}(c) - k\big)$:** that year's loss rate; LGD is this divided by the default rate.

The derivation: in the Vasicek model the default rate is $c = \Phi\big((\Phi^{-1}(\text{PD}) - \sqrt{\rho}Z)/\sqrt{1-\rho}\big)$. Assume the loss rate is written the same way but with mean PD × ELGD: $\ell = \Phi\big((\Phi^{-1}(\text{PD}\cdot\text{ELGD}) - \sqrt{\rho}Z)/\sqrt{1-\rho}\big)$. The difference between the $\Phi^{-1}$ of the two expressions does not depend on $Z$ and is exactly $k$: $\Phi^{-1}(\ell) = \Phi^{-1}(c) - k$. Since LGD $= \ell / c$, the formula follows. LGD has no separate parameter of its own; ELGD, PD and $\rho$ are enough.

By hand: PD 2%, ELGD 30%, $\rho = 0.15$. $\Phi^{-1}(0.02) = -2.054$, $\Phi^{-1}(0.006) = -2.512$; $k = (-2.054 + 2.512)/0.922 = 0.497$. In the 99.9% bad year the default rate is 17.63% and $\Phi^{-1}(0.1763) = -0.929$. That year's loss rate is $\Phi(-0.929 - 0.497) = \Phi(-1.426) = 0.0768$ and LGD is $0.0768/0.1763 = 43.6\%$. With an average LGD of 30%, the bad year's LGD rises to 43.6%.

An interesting consequence of the formula is that the increase is relatively larger for low-LGD portfolios: with ELGD 30% the bad year's LGD is 1.45 times the average, with ELGD 60% it is 1.18 times. You can see this in the simulation by raising the cure probability and lowering the average LGD. The LGD of secured, high-cure portfolios deteriorates most in bad years, because a bad year both reduces cures and lowers collateral values.

### Downturn LGD in practice

Regulators do not tie downturn LGD to a single formula. Common routes are: using the default-weighted LGD of the bad period(s) in historical data, building a model linking LGD to macro variables (house prices, unemployment) and running it under a bad scenario, or adding a margin to average LGD. In Europe the EBA's 2019 guidelines define these routes and the margins of conservatism to apply when data are insufficient. In the US, the regulatory formula proposed in 2006 was $\text{LGD}_{\text{downturn}} = 0.08 + 0.92 \times \text{ELGD}$. The Frye–Jacobs formula is used as a theoretical reference and a sanity check.

**In short:** downturn LGD has two sources: because defaults cluster in bad years, the average must be default-weighted, and LGD rises in bad years. The Frye–Jacobs formula ties this second effect to the Vasicek model without any extra parameter.

## EAD and CCF

### Defining the CCF

For amortising loans EAD is predicted well by the remaining principal and interest. For limit products such as credit cards, revolving credit and overdrafts, however, borrowers draw their unused limit as they approach default. The **CCF** (credit conversion factor) measures this behaviour:

$$\text{CCF} = \frac{\text{EAD} - \text{drawn}_r}{\text{limit}_r - \text{drawn}_r}, \qquad \widehat{\text{EAD}} = \text{drawn} + \text{CCF} \times (\text{limit} - \text{drawn})$$

Terms: $r$ is the **reference date**. To estimate the CCF, past defaulted accounts are taken and the utilisation and limit some time before default (usually 12 months) are compared with the amount owed at default; this is the fixed-horizon approach. The denominator is the unused limit at the reference date.

Example: a line with a limit of 100,000 TL has 40,000 TL drawn at the reference date and 85,000 TL owed at default. CCF $= (85 - 40)/(100 - 40) = 0.75$: three quarters of the unused limit was drawn by default.

### Why is the CCF unstable?

In a second account with the same limit, 98,000 TL is drawn at the reference date and the debt rises to 101,000 TL at default with interest and late fees. CCF $= (101 - 98)/(100 - 98) = 1.5$. When the unused limit in the denominator is very small, small balance changes blow the CCF up; if the unused limit is zero, the CCF is undefined. If payments were made, the CCF can even be negative. In the Python experiment the standard deviation of the CCF is 1.34 for accounts with less than 5% of their limit unused and 0.26 for the rest. The average CCF becomes very sensitive to the extreme values of these few accounts.

*How to fix it:* there are three common routes. The first is to clip the CCF to [0, 1]; it is simple but ignores overlimit balances. The second is to change the target: instead of the CCF, model $\text{EAD}/\text{limit}$ (the **limit factor**) or $\text{EAD}/\text{drawn}$; ratios whose denominator does not approach zero are stable. The third is to model accounts with very little unused limit as a separate segment.

There is an unexpected link between the second route and the first. Substituting a fixed CCF gives $\text{EAD}/\text{limit} = \text{CCF} + (1 - \text{CCF}) \times u$, where $u$ is utilisation at the reference date. So the fixed-CCF model is a linear regression of the limit factor on utilisation with the constraint "slope = 1 − intercept". In the Python experiment the unconstrained regression gives $0.444 + 0.557\, u$; the fixed CCF estimate is 0.45, and the EAD errors of the two models are almost identical (2,294 and 2,293 TL). The unconstrained regression is more flexible when the constraint really breaks (for example when highly utilised customers draw less) and its denominator never goes to zero. Treating today's balance as EAD, by contrast, multiplies the error by about two and a half (5,527 TL).

### What drives the CCF?

Empirical studies (Jacobs 2010; Tong et al. 2016) find that the CCF falls as utilisation rises (what is already drawn cannot be drawn again), rises as default approaches and in a bad economy, and falls as the bank tightens its policy of cutting or closing limits. This is why EAD also has a downturn concept and Basel requires EAD estimates to reflect bad periods. Under foundation IRB and the standardised approach, CCFs are not estimated by the bank but set by the regulator by product type.

**In short:** the CCF is the share of the unused limit drawn by default; it becomes unstable as its denominator shrinks. Modelling the limit factor solves this problem and is an unconstrained generalisation of the fixed-CCF model.

## Where do sources disagree?

Three points stand out. The first is the discount rate: some sources recommend the contract rate, some the funding cost, some a rate with a risk premium (Maclachlan 2005 summarises the debate); in a high-rate environment the choice can change LGD by tens of points. The second is model choice (above; Bellotti and Crook 2012; Loterman et al. 2012). The third is the definition of downturn LGD: Frye–Jacobs builds a theoretical link, while regulatory guidelines define practical routes based on historical bad periods and margins of conservatism. Altman, Resti and Sironi (2005) and Schuermann (2004) document a strong relationship between default rates and recovery rates, but its size varies by sector, collateral and period.

## Simulation

In the simulation you can change the shape of the LGD distribution with the cure probability and loss severity, see how wrong the normal assumption is, and see the same portfolio's LGD in a bad year.

<!-- sim -->

A few things worth trying:

- **Cure probability:** raising it from 0 to 70% turns the distribution from unimodal into U-shaped. With 70% cures and φ = 1, a normal distribution with the same mean and standard deviation puts about 31% of loans below zero; this is where OLS's out-of-bounds predictions come from.
- **Average LGD and the bad year:** with PD 2% and ρ 0.15, set the cure probability to zero; the average LGD becomes 55% and the bad year's LGD is 1.21 times the average. Raising cures to 70% and setting φ to 1 brings the average down to 15% and the ratio up to 1.74.
- **Correlation:** raising ρ raises the bad year's default rate, and LGD rises along the Frye–Jacobs curve too; both the PD and the LGD of the same portfolio deteriorate in a bad year.

## In Python

The code computes the worked workout, mortgage and CCF examples; compares OLS, fractional logit and the two-stage (logit + beta) model on test data for a fictional two-stage data set of 8,000 defaults; computes year- and default-weighted averages and Frye–Jacobs downturn LGDs over a 30-year history; and finally compares the instability of the CCF and EAD prediction methods on 6,000 limit accounts.

```python
import numpy as np, pandas as pd, warnings
import statsmodels.api as sm
from statsmodels.othermod.betareg import BetaModel
from scipy.stats import norm
warnings.filterwarnings("ignore")
pd.set_option("display.width", 130)
rng = np.random.default_rng(11)

# 1) Worked examples
r = 0.30; disc = lambda t: (1 + r) ** (-t / 12)                # 30% a year, t in months
recovered = 8_000 * disc(6) + 12_000 * disc(18) + 5_000 * disc(30)
costs = 2_000 * disc(3) + 1_500 * disc(18)
print(f"Personal loan: present value of recoveries {recovered:,.0f}, costs {costs:,.0f} -> LGD {1 - (recovered - costs) / 50_000:.4f} (undiscounted {1 - 21_500 / 50_000:.2f})")
net = 2_000_000 * (1 - 0.25) * (1 - 0.05); severity = max(0, 1 - net * disc(18) / 1_600_000)
print(f"Mortgage: net from sale {net:,.0f}, present value {net*disc(18):,.0f} -> severity {severity:.4f}; expected LGD with 60% cures {0.4*severity:.4f}")
print(f"CCF: account A {(85-40)/(100-40):.2f}, account B {(101-98)/(100-98):.2f}; EAD/limit for B {101/100:.2f}")

# 2) LGD distribution and models: 8,000 defaults, two-stage data generation
def lgd_data(n, rng):
    ltv = rng.uniform(0.3, 1.3, n); mob = rng.integers(3, 120, n); secured = rng.random(n) < 0.6
    p_cure = 1 / (1 + np.exp(-(1.2 - 1.8 * ltv + 0.006 * mob + 0.5 * secured)))     # cure probability
    cured = rng.random(n) < p_cure
    mu = 1 / (1 + np.exp(-(-1.6 + 2.2 * ltv - 0.9 * secured))); phi = 4
    sev = rng.beta(mu * phi, (1 - mu) * phi)                    # loss severity of non-cured loans
    lgd = np.where(cured, 0.0, sev)
    return pd.DataFrame(dict(ltv=ltv, months_on_book=mob, secured=secured.astype(float))), lgd
X, y = lgd_data(8_000, rng); Xt, yt = lgd_data(8_000, np.random.default_rng(12))
print(f"\nShare with LGD = 0 {np.mean(y == 0):.3f}, share with LGD > 0.9 {np.mean(y > 0.9):.3f}, mean {y.mean():.4f}, median {np.median(y):.4f}")
print("Histogram (10 equal intervals):", np.histogram(y, bins=10, range=(0, 1))[0])
A, At = sm.add_constant(X), sm.add_constant(Xt)
ols = sm.OLS(y, A).fit(); p_ols = ols.predict(At)
frac = sm.GLM(y, A, family=sm.families.Binomial()).fit(); p_frac = frac.predict(At)      # fractional logit
stage1 = sm.Logit((y > 0).astype(int), A).fit(disp=0)                                    # P(LGD > 0)
pos = y > 0; y_b = np.clip(y[pos], 1e-4, 1 - 1e-4)
stage2 = BetaModel(y_b, A[pos]).fit(disp=0)                                               # severity: beta regression
p_two = stage1.predict(At) * stage2.predict(At)
rows = []
for name, p in [("OLS", p_ols), ("fractional logit", p_frac), ("two-stage (logit + beta)", p_two)]:
    q = pd.qcut(p, 10, labels=False, duplicates="drop")
    cal = pd.DataFrame(dict(p=p, y=yt)).groupby(q).mean(); cal_err = np.abs(cal.p - cal.y).max()
    rows.append(dict(model=name, RMSE=np.sqrt(np.mean((p - yt) ** 2)), MAE=np.mean(np.abs(p - yt)), mean_pred=p.mean(),
                      out_of_bounds=np.mean((p < 0) | (p > 1)), worst_decile_error=cal_err))
print(pd.DataFrame(rows).round(4).to_string(index=False))
print(f"True test mean {yt.mean():.4f}; beta regression precision estimate phi = {np.exp(stage2.params.iloc[-1]):.2f} (true 4)")

# 3) Downturn: what do averages say if LGD worsens with the economy?
years = 30; Z = rng.standard_normal(years)
pd_t = norm.cdf((norm.ppf(0.03) - np.sqrt(0.15) * Z) / np.sqrt(0.85))       # annual default rate
lgd_t = norm.cdf(norm.ppf(0.35) - 0.35 * Z)                                  # the year's average LGD
n_t = rng.poisson(pd_t * 20_000)                                             # number of defaults per year
print(f"\nYear-weighted mean LGD {lgd_t.mean():.4f} | default-weighted mean {np.sum(n_t*lgd_t)/n_t.sum():.4f} | "
      f"mean of the worst 3 years {np.sort(lgd_t)[-3:].mean():.4f}")
def frye_jacobs(cdr, pd_, elgd, rho):
    k = (norm.ppf(pd_) - norm.ppf(pd_ * elgd)) / np.sqrt(1 - rho)
    return norm.cdf(norm.ppf(cdr) - k) / cdr
for pd_, elgd, rho in [(0.02, 0.30, 0.15), (0.02, 0.60, 0.15), (0.005, 0.30, 0.15), (0.03, 0.45, 0.04)]:
    cdr = norm.cdf((norm.ppf(pd_) + np.sqrt(rho) * norm.ppf(0.999)) / np.sqrt(1 - rho))
    print(f"Frye-Jacobs: PD {pd_}, mean LGD {elgd}, rho {rho}: 99.9% default rate {cdr:.4f} -> LGD {frye_jacobs(cdr, pd_, elgd, rho):.4f}")

# 4) EAD: how unstable is the CCF for limit products?
n = 6_000; limit = rng.choice([10_000, 25_000, 50_000], n); u0 = np.clip(rng.beta(2, 1.5, n), 0, 1)
ek = rng.beta(2, 2.5, n) * (1 - u0) + rng.normal(0, 0.03, n)              # extra share drawn by default
uD = np.clip(u0 + ek, 0, 1.08)                                            # overlimit is possible
drawn0, ead = u0 * limit, uD * limit
headroom = limit - drawn0; ccf = np.where(headroom > 0.01 * limit, (ead - drawn0) / np.maximum(headroom, 1e-9), np.nan)
print(f"\nCCF: mean {np.nanmean(ccf):.3f}, median {np.nanmedian(ccf):.3f}, 1% and 99% percentiles {np.nanpercentile(ccf, [1, 99]).round(2)}, undefined {np.isnan(ccf).mean():.3f}")
print(f"CCF std for headroom below 5% {np.nanstd(ccf[headroom < 0.05*limit]):.2f}; for the rest {np.nanstd(ccf[headroom >= 0.05*limit]):.2f}")
train = rng.random(n) < 0.5; te = ~train
ccf_avg = np.nanmean(np.clip(ccf[train], 0, 1))
pred_ccf = drawn0[te] + ccf_avg * headroom[te]
reg = sm.OLS(uD[train], sm.add_constant(u0[train])).fit()                 # predict EAD/limit from utilisation
pred_eadf = reg.predict(sm.add_constant(u0[te])) * limit[te]
print(f"Test EAD error (MAE, TL): balance only {np.mean(np.abs(drawn0[te]-ead[te])):,.0f} | fixed CCF {ccf_avg:.2f} {np.mean(np.abs(pred_ccf-ead[te])):,.0f} | "
      f"EAD/limit regression {np.mean(np.abs(pred_eadf-ead[te])):,.0f}; regression: EAD/limit = {reg.params[0]:.3f} + {reg.params[1]:.3f} x utilisation")
```

Output:

```text
Personal loan: present value of recoveries 17,707, costs 2,885 -> LGD 0.7036 (undiscounted 0.57)
Mortgage: net from sale 1,425,000, present value 961,391 -> severity 0.3991; expected LGD with 60% cures 0.1597
CCF: account A 0.75, account B 1.50; EAD/limit for B 1.01

Share with LGD = 0 0.610, share with LGD > 0.9 0.022, mean 0.1827, median 0.0000
Histogram (10 equal intervals): [5182  350  325  366  383  334  308  278  296  178]
                   model   RMSE    MAE  mean_pred  out_of_bounds  worst_decile_error
                     OLS 0.2570 0.2050     0.1862         0.0848              0.0539
        fractional logit 0.2557 0.1999     0.1860         0.0000              0.0251
two-stage (logit + beta) 0.2555 0.2003     0.1867         0.0000              0.0121
True test mean 0.1897; beta regression precision estimate phi = 3.88 (true 4)

Year-weighted mean LGD 0.3428 | default-weighted mean 0.4507 | mean of the worst 3 years 0.5661
Frye-Jacobs: PD 0.02, mean LGD 0.3, rho 0.15: 99.9% default rate 0.1763 -> LGD 0.4358
Frye-Jacobs: PD 0.02, mean LGD 0.6, rho 0.15: 99.9% default rate 0.1763 -> LGD 0.7093
Frye-Jacobs: PD 0.005, mean LGD 0.3, rho 0.15: 99.9% default rate 0.0674 -> LGD 0.4064
Frye-Jacobs: PD 0.03, mean LGD 0.45, rho 0.04: 99.9% default rate 0.0987 -> LGD 0.5260

CCF: mean 0.441, median 0.436, 1% and 99% percentiles [-0.31  1.17], undefined 0.002
CCF std for headroom below 5% 1.34; for the rest 0.26
Test EAD error (MAE, TL): balance only 5,527 | fixed CCF 0.45 2,294 | EAD/limit regression 2,293; regression: EAD/limit = 0.444 + 0.557 x utilisation
```

The beta regression's precision estimate (3.88) is close to the value used to generate the data (4), so the second stage has also learned the shape of the severity distribution. The Frye–Jacobs lines show that at the same PD and correlation, raising average LGD from 30% to 60% lowers the bad-year multiplier from 1.45 to 1.18.

## Common problems and how to fix them

- **Undiscounted LGD.** Long workouts look successful in nominal terms. *Fix:* discount recoveries and costs to the default date; document the discount rate and run a sensitivity analysis.
- **Dropping open cases.** The sample shifts towards quick, low-LGD recoveries. *Fix:* estimate the remaining recoveries of open cases from the curves of similar closed cases, or use survival methods.
- **Modelling LGD with OLS and getting out-of-bounds predictions.** *Fix:* fractional logit, beta regression or a two-stage model; at least clip predictions to [0, 1] and check calibration.
- **Choosing the model by RMSE.** With a bimodal target, all models have similar RMSE. *Fix:* compare mean prediction with realised mean in deciles.
- **Using a year-weighted average LGD.** Bad years are under-represented. *Fix:* a default-weighted average; a downturn LGD for capital.
- **Ignoring the downturn.** Capital computed with average LGD understates the bad year. *Fix:* a historical bad period, a macro-linked model, or a check with Frye–Jacobs.
- **Unstable CCF.** Accounts with little unused limit distort the average. *Fix:* model the limit factor (EAD/limit), treat highly utilised accounts as a separate segment, or bound the CCF and document it.
- **Treating the balance as EAD for limit products.** *Fix:* always use a CCF or limit factor for the unused limit.

## Test yourself

<details><summary>1. A loan defaults with 200,000 TL owed; one year later 120,000 TL is recovered and 10,000 TL of costs are incurred (at the same time). The discount rate is 25%. What is the LGD?</summary>

The present value of net recoveries is $(120{,}000 - 10{,}000)/1.25 = 88{,}000$ TL. LGD $= 1 - 88{,}000/200{,}000 = 56\%$. Undiscounted, LGD would be 45%.
</details>

<details><summary>2. 70% of defaulted mortgages cure; the average loss severity of those that do not is 35%. What is the expected LGD?</summary>

$E[\text{LGD}] = 0.30 \times 0.35 = 10.5\%$.
</details>

<details><summary>3. An analyst who models LGD with OLS says "R² is only 0.12, the model is bad". Are they right?</summary>

Not on that basis alone. With bimodal LGD, explaining the LGD of individual loans is hard and the variance any model explains is usually low. What matters is predicting group averages correctly, so calibration across deciles should be checked. It should also be checked whether OLS produces out-of-bounds predictions.
</details>

<details><summary>4. Fractional logit uses the Bernoulli likelihood even though we know LGD is not Bernoulli distributed. Why is this acceptable?</summary>

The score equation of the Bernoulli likelihood is $\sum_i (y_i - \mu_i) x_i = 0$ and depends only on the mean model. If the mean is correctly specified, the estimate is consistent (quasi-likelihood). The shape of the distribution only affects the standard errors, for which robust (sandwich) standard errors are used.
</details>

<details><summary>5. Over 20 years of data, the year-weighted average LGD is 32% and the default-weighted average 41%. Which should be used, and what does the gap say?</summary>

The default-weighted 41% should be used as the long-run average. The gap shows that LGD is high in years with many defaults, i.e. PD and LGD move together; capital additionally needs a downturn LGD.
</details>

<details><summary>6. A card with a limit of 50,000 TL had 49,500 TL owed at the reference date and 51,000 TL at default. What is the CCF and why is this value problematic?</summary>

CCF $= (51{,}000 - 49{,}500)/(50{,}000 - 49{,}500) = 3.0$. Because the unused limit is very small, a small balance increase (interest, late fees, overlimit) blows up the CCF. For this account EAD/limit $= 1.02$ is a much more stable target.
</details>

<details><summary>7. By the Frye–Jacobs formula, why does the bad-year LGD of a portfolio with a low average LGD rise relatively more?</summary>

The loss rate and the default rate depend on the same economic factor, and the constant $k$ grows as ELGD shrinks. In low-LGD portfolios (secured, high cure), a bad year both reduces cures and lowers collateral values; from a low starting level the relative rise is large. In the example the multiplier is 1.45 with ELGD 30% and 1.18 with ELGD 60%.
</details>

## References

- Basel Committee on Banking Supervision, Basel Framework CRE32 (IRB risk components: LGD and EAD) and CRE36 (requirements for estimating LGD and EAD).
- EBA (2019), *Guidelines for the estimation of LGD appropriate for an economic downturn* (EBA/GL/2019/03).
- Frye, J. and Jacobs, M. (2012), "Credit loss and systematic loss given default", *Journal of Credit Risk*.
- Frye, J. (2000), "Depressing recoveries", *Risk*.
- Papke, L. E. and Wooldridge, J. M. (1996), "Econometric methods for fractional response variables with an application to 401(k) plan participation rates", *Journal of Applied Econometrics*.
- Ferrari, S. and Cribari-Neto, F. (2004), "Beta regression for modelling rates and proportions", *Journal of Applied Statistics*.
- Smithson, M. and Verkuilen, J. (2006), "A better lemon squeezer? Maximum-likelihood regression with beta-distributed dependent variables", *Psychological Methods*.
- Bellotti, T. and Crook, J. (2012), "Loss given default models incorporating macroeconomic variables for credit cards", *International Journal of Forecasting*.
- Loterman, G., Brown, I., Martens, D., Mues, C. and Baesens, B. (2012), "Benchmarking regression algorithms for loss given default modeling", *International Journal of Forecasting*.
- Jacobs, M. (2010), "An empirical study of exposure at default", *Journal of Advanced Studies in Finance*.
- Tong, E. N. C., Mues, C., Brown, I. and Thomas, L. C. (2016), "Exposure at default models with and without the credit conversion factor", *European Journal of Operational Research*.
- Schuermann, T. (2004), "What do we know about loss given default?", Wharton Financial Institutions Center.
- Altman, E., Resti, A. and Sironi, A. (2005), *Recovery Risk*, Risk Books.
- Maclachlan, I. (2005), "Choosing the discount factor for estimating economic LGD", in *Recovery Risk*, Risk Books.
- Baesens, B., Rösch, D. and Scheule, H. (2016), *Credit Risk Analytics*, Wiley.

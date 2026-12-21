## Why this topic?

A **PD model** estimates the probability that a borrower defaults within a given period (usually 12 months). On the [Credit risk basics](#kredi-risk-temel) page we used PD as the first ingredient of expected loss and capital; this page explains how PD is estimated.

For retail and SME lending, the most common form of PD model is the **scorecard**. A scorecard is a table that gives points to each range of each customer characteristic: the customer's score is the sum of the points of their characteristics, and the higher the score, the lower the risk. Behind it there is usually a logistic regression fitted on WoE-coded variables. The reasons scorecards remain the standard while more powerful algorithms exist lie less in the model itself than in the setting where it is used: the source of every point is visible, a declined customer can be told why, an auditor can inspect the model line by line, and it stays stable for years.

The page follows the construction of a scorecard from start to finish: the design of the target and the sample, binning and WoE, the theoretical link between WoE and logistic regression, variable selection, turning coefficients into points with the PDO and the base score, the selection problem created by building a model only on accepted customers (reject inference), and finally the calibration of PDs: the master scale and the distinction between TTC and PIT. Binning itself is covered on the [Discretization](#discretization) page, and discrimination and calibration tests on the [IFRS 9 and model validation](#ifrs9-dogrulama) page.

The examples belong to a fictional finance company offering digital consumer loans; the numbers do not belong to any real institution.

**In short:** a scorecard is a logistic regression written as a points table. Its strength comes from interpretability; its difficulty comes from how the data were generated (who was accepted, when they were observed).

## Designing the target and the sample

Before a model is built, three design decisions are made, and they determine what the model will learn.

**Observation point and performance window.** The observation point is the moment the customer's characteristics are measured (the application date for an application model, a month end for a behavioural model). The performance window is how long default is tracked after that point; since the PD definition is 12 months, it is usually 12 months. If the window is too short, customers who will default later are labelled "good". Whether the window is long enough is decided with a **vintage analysis**: the cumulative bad rate of loans opened in the same month is plotted by months on book, and the point where the curve flattens shows how long it takes for most bads to appear.

**Good, bad and indeterminate.** The bad definition is usually the default definition (90 days past due or signs of unlikeliness to pay within the performance window). Some customers are neither clearly good nor clearly bad, for example those who were 30–60 days late and then resumed paying. They are called **indeterminate** and are often excluded from the development sample. This helps separate goods from bads more clearly, but in use the model also scores indeterminate customers, so the size of the excluded group should be reported.

**Sample.** A model can only be built on customers accepted in the past, because whether a rejected applicant would have paid is never observed. Yet the model will score all applicants (through-the-door). This gap is discussed under reject inference below. In addition, the model's performance should be measured on data from a period after development (out-of-time); a randomly split test set does not reveal conditions that change over time.

## Binning, WoE and IV

In a scorecard, continuous variables are binned and each bin is coded with its **WoE** (Weight of Evidence). On this site good = a customer who repays, bad = a customer who defaults, and

$$\text{WoE}_i = \ln\frac{g_i / G}{b_i / B}, \qquad \text{IV} = \sum_i \left(\frac{g_i}{G} - \frac{b_i}{B}\right)\text{WoE}_i$$

Terms:

- **$g_i$, $b_i$:** the number of good and bad customers in bin $i$.
- **$G$, $B$:** the total numbers of goods and bads; $g_i/G$ is the share of goods and $b_i/B$ the share of bads falling in this bin.
- **$\text{WoE}_i$:** the bin's deviation from the average on the log-odds scale. Positive means the bin is safer than average, negative riskier.
- **IV** (Information Value): a summary of how well the variable separates goods from bads; it is the symmetric KL divergence between the distributions of goods and bads over the bins.

Binning methods, the monotonicity constraint and the theory of the number of bins are on the [Discretization](#discretization) page. Three rules are enough here: bins should be large enough (usually at least 5% of the sample per bin), the bad rate across bins should agree with business logic (often monotone), and missing values should get their own bin. Because a bin with no bads would have an infinite WoE, a small constant (for example 0.5) is added to the counts.

### Worked example

Suppose 9,000 of the company's 10,000 past customers are good and 1,000 bad. The bins of three variables:

| Variable | Bin | Good | Bad | Good share | Bad share | WoE |
|---|---|---|---|---|---|---|
| Delinquency in last 12 months | none | 7,200 | 450 | 0.80 | 0.45 | ln(0.80/0.45) = 0.575 |
| | 1–29 days | 1,350 | 300 | 0.15 | 0.30 | ln(0.15/0.30) = −0.693 |
| | 30+ days | 450 | 250 | 0.05 | 0.25 | ln(0.05/0.25) = −1.609 |
| Card limit utilisation | below 30% | 4,500 | 200 | 0.50 | 0.20 | 0.916 |
| | 30–80% | 3,150 | 350 | 0.35 | 0.35 | 0.000 |
| | above 80% | 1,350 | 450 | 0.15 | 0.45 | −1.099 |
| Age | under 25 | 900 | 200 | 0.10 | 0.20 | −0.693 |
| | 25–45 | 5,400 | 550 | 0.60 | 0.55 | 0.087 |
| | 45 and over | 2,700 | 250 | 0.30 | 0.25 | 0.182 |

The IV of delinquency is $(0.80 - 0.45)(0.575) + (0.15 - 0.30)(-0.693) + (0.05 - 0.25)(-1.609) = 0.201 + 0.104 + 0.322 = 0.627$. The same calculation gives 0.604 for limit utilisation and 0.083 for age. By Siddiqi's (2017) widely used thresholds, below 0.02 is useless, 0.02–0.1 weak, 0.1–0.3 medium and above 0.3 strong; above 0.5 is considered "too good" and may point to a variable entangled with the target (leakage). Delinquency and utilisation really are very strong variables here, but whenever such an IV appears it must be checked that the variable was measured before the observation point.

## WoE and logistic regression: the theoretical link

### What does logistic regression model?

[Logistic regression](#lojistik) writes the log-odds of being good as a linear function of the variables:

$$\ln\frac{P(\text{good} \mid x)}{P(\text{bad} \mid x)} = \alpha + \sum_{j=1}^{k} \beta_j x_j$$

Terms: $x_j$ is the customer's $j$-th variable (in a scorecard, the WoE of the bin it falls in), $\beta_j$ its coefficient, $\alpha$ the intercept and $k$ the number of variables. The left-hand side is the **log-odds**: the log of the ratio of the probability of being good to the probability of being bad. The coefficients are estimated by maximum likelihood, i.e. as the values that maximise the probability of the observed labels.

### WoE is evidence added to the log-odds

By Bayes' rule, once we know a customer falls in bin $i$, the log-odds splits as follows:

$$\ln\frac{P(\text{good} \mid i)}{P(\text{bad} \mid i)} = \underbrace{\ln\frac{G}{B}}_{\text{prior log-odds}} + \underbrace{\ln\frac{g_i/G}{b_i/B}}_{\text{WoE}_i}$$

The first term is the log-odds before anything is known, the second the evidence the bin brings (the log of the likelihood ratio). Two results follow.

**In a single-variable model, $\beta = 1$ and $\alpha = \ln(G/B)$.** A logistic regression on a single WoE-coded variable is flexible enough to estimate a separate log-odds for each bin, and the maximum likelihood estimate reproduces the observed log-odds exactly. Since the observed log-odds is $\ln(G/B) + \text{WoE}_i$ by the decomposition above, the coefficient is 1 and the intercept $\ln(G/B)$. In the example, $\ln(9{,}000/1{,}000) = \ln 9 = 2.197$; the Python section confirms this exactly.

**In a multivariable model, the coefficients measure the departure from Naive Bayes.** If the variables were independent of each other within goods and within bads (the Naive Bayes assumption), the evidence would add up and all coefficients would be 1. In reality two effects move coefficients away from 1:

- **Correlated variables count the same evidence twice.** A customer with delinquencies usually also has high limit utilisation. The model splits this shared evidence and both coefficients fall below 1. In the Python section, delinquency and utilisation, whose WoEs have a correlation of 0.46, get coefficients of 0.79 and 0.62.
- **The coefficient of an independent variable can rise above 1.** This comes from a known property of logistic regression, the **non-collapsibility** of the odds ratio: the effect of a variable measured on its own (marginal) is smaller than its effect measured with other risk factors in the model (conditional), because the heterogeneity created by the other factors dilutes the marginal effect towards zero. Since WoE is a marginal measure, age, which is independent of the other variables, gets a coefficient of 1.24.

A negative coefficient, however, is a warning: the variable's effect inside the model has turned against its own WoE. This usually signals strong multicollinearity or a suppressor effect, and produces indefensible results in the points table such as "more delinquency, more points". *How to fix it:* drop one of the correlated variables, revisit the binning, or use sign-constrained estimation.

### Why WoE? Compared with dummies and raw variables

WoE coding has three advantages: it captures the non-linear relationship between a variable and the log-odds through the bins, it makes outliers and missing values harmless in their own bins, and it estimates a single parameter per variable. The same binning can also be coded with dummy variables, in which case each bin gets its own coefficient. WoE coding is the dummy model constrained so that "the bin coefficients are proportional to the WoE values": fewer parameters, less variance, but slightly less flexibility. It also has costs: information within a bin is lost, and because the WoEs are computed with the target, binning is part of the model; degrees of freedom are hidden and standard errors come out optimistic.

Sources disagree on this choice. Siddiqi (2017) recommends WoE for interpretability and stability; Thomas, Edelman and Crook (2017) treat dummy coding as equally legitimate; many comparisons find the predictive power of the two very close. In the out-of-time sample in the Python section, the WoE model gives a Gini of 0.682 with 5 parameters and the dummy model 0.684 with 22 parameters. Because the true relationship is smooth (not stepwise), a model on the raw variables does slightly better at 0.692: binning costs about one Gini point here. That loss is a conscious price paid for interpretability and stability; it grows as relationships get more complex.

**In short:** WoE is the evidence added to the log-odds in Bayes' rule. With a single variable the coefficient is exactly 1; with several, correlated variables get coefficients below 1, while independent ones can get coefficients above 1 because of non-collapsibility. A negative coefficient signals a problem.

## Variable selection

Variable selection is a process in which statistics and business logic work together. A typical flow: variables with very low IV (below 0.02) are dropped; those with suspiciously high IV are examined for leakage; of variables that are very similar (WoE correlation above 0.7–0.8, or high VIF), one is kept; a stepwise or penalised logistic regression is fitted on the rest; and finally the sign and size of each coefficient are compared with business logic. Usually 8–15 variables remain. Stability is also a criterion: a variable whose distribution changes a lot from period to period (high CSI) shortens the model's life even if its IV is good ([IFRS 9 and model validation](#ifrs9-dogrulama)).

## Turning the model into points: PDO and base score

The output of logistic regression is the log-odds. A scorecard turns it linearly into a whole-number scale people can read:

$$\text{Score} = \text{Offset} + \text{Factor} \cdot \ln(\text{odds})$$

The scale is fixed by two choices: which score is given at a certain odds (base score $S_0$ at base odds $O_0$), and how many points it takes for the odds to double (**PDO**, points to double the odds). When the odds double, the score must rise by PDO:

$$\text{Score}(2O) - \text{Score}(O) = \text{Factor} \cdot \ln 2 = \text{PDO} \quad\Longrightarrow\quad \text{Factor} = \frac{\text{PDO}}{\ln 2}, \qquad \text{Offset} = S_0 - \text{Factor} \cdot \ln O_0$$

Terms:

- **odds:** the ratio of the probability of being good to that of being bad; $\text{odds} = (1-\text{PD})/\text{PD}$.
- **$S_0$, $O_0$:** the point that anchors the scale; for example "600 points at 50:1 odds".
- **PDO:** the score difference that doubles the odds; for example 20.
- **Factor:** the points per unit of log-odds; **Offset:** the score at log-odds zero (odds 1:1, PD 50%).

Since $\ln(\text{odds}) = \alpha + \sum_j \beta_j \text{WoE}_{j}$ in the logistic model, the score can be split across variables. If the intercept and the Offset are spread equally over the $k$ variables, the points for bin $i$ of variable $j$ are

$$\text{points}_{ji} = \text{Factor} \cdot \beta_j \cdot \text{WoE}_{ji} + \frac{\text{Offset} + \text{Factor} \cdot \alpha}{k}$$

and a customer's score is the sum of the points of the bins they fall in. In the other direction, the PD of a score is $\text{PD} = 1/(1 + e^{(\text{Score} - \text{Offset})/\text{Factor}})$.

### By hand

Let PDO = 20 with 600 points at 50:1. $\text{Factor} = 20/\ln 2 = 28.854$; $\text{Offset} = 600 - 28.854 \times \ln 50 = 600 - 28.854 \times 3.912 = 487.12$. Suppose the logistic regression gives $\alpha = 2.20$, $\beta_{\text{delinquency}} = 0.9$, $\beta_{\text{utilisation}} = 0.8$, $\beta_{\text{age}} = 1.0$. The share added to every bin is $(487.12 + 28.854 \times 2.20)/3 = 183.53$.

| Variable | Bin | Factor × β × WoE | Points |
|---|---|---|---|
| Delinquency | none | 28.854 × 0.9 × 0.575 = 14.9 | 198.5 |
| | 1–29 days | 28.854 × 0.9 × (−0.693) = −18.0 | 165.5 |
| | 30+ days | 28.854 × 0.9 × (−1.609) = −41.8 | 141.8 |
| Limit utilisation | <30% | 21.1 | 204.7 |
| | 30–80% | 0.0 | 183.5 |
| | >80% | −25.4 | 158.2 |
| Age | <25 | −20.0 | 163.5 |
| | 25–45 | 2.5 | 186.0 |
| | 45+ | 5.3 | 188.8 |

A 32-year-old customer with no delinquency who uses 50% of their limit scores $198.5 + 183.5 + 186.0 = 568.0$. Directly from the model: $\ln(\text{odds}) = 2.20 + 0.9 \times 0.575 + 0 + 1.0 \times 0.087 = 2.805$, odds 16.5:1, PD 5.7% and score $487.12 + 28.854 \times 2.805 = 568.0$. Both routes give the same result. The score is 32 points below 600, so the odds are worse than 50:1 by a factor of $2^{32/20} = 3.0$: $50/3.0 \approx 16.5$.

It is worth stressing that scaling changes nothing about the model: when the PDO or the base score changes, all scores shift and stretch by the same linear transformation, and the ranking of customers stays the same. The choice of scale is an internal convention; what matters is keeping it fixed across models once chosen, because cut-offs and reports speak in terms of scores. In practice points are rounded to whole numbers, which creates an error of a few points in the total and groups of customers with the same score.

**In short:** the score is a linear transformation of the log-odds; Factor = PDO / ln 2 and the Offset comes from the anchor point. Thanks to the additive structure of the logistic model the score splits into bins and can be read as a table.

## Reject inference

A scorecard is built on customers approved in the past, because only their repayment behaviour is observed. But the model will be applied to all applicants. Rejected applicants are usually riskier, and this region of the data is not represented in the model at all. This is called **selection bias**, and **reject inference** is the name for methods that try to reduce it by estimating how the rejects would have behaved.

### Theoretical frame: when is there really a problem?

Looking at the problem in the language of [missing data](#eksik-veri) theory clarifies much of the debate in the sources (Hand and Henley 1993; Banasik and Crook 2007). The rejects' labels are missing, and the reason they are missing is the acceptance decision.

- **If acceptance depends only on variables in the model (MAR):** if the information the old scorecard used is also in the new model, being accepted is unrelated to being bad once $x$ is given. Then $P(\text{bad} \mid x)$ is the same among accepts and rejects, and a **correctly specified** model is estimated consistently even from accepts only. The problem arises when the model is misspecified: a linear model that works well in the region of the accepts extrapolates badly into the risky region where it has seen no data.
- **If acceptance also depends on information not in the model (MNAR):** for example, if credit officers rejected some applicants based on an impression from an interview, accepted applicants with the same $x$ are better than the rejected ones. In this case no method that uses only $x$ can correct the bias; outside information is needed.

### Methods and their limits

- **Hard cutoff:** rejects are scored with the model built on accepts; those below a threshold are labelled "bad", those above "good", and the model is refitted on the combined data. The threshold is arbitrary, and because the labels come from the model's own predictions, the separation is artificially sharpened.
- **Parceling:** rejects are divided into score bands and, within each band, randomly labelled good or bad according to the accepts' bad rate (often inflated by a prudence factor). The inflation factor is again an assumption.
- **Fuzzy augmentation:** each reject is added to the data twice: once labelled "bad" with weight equal to its estimated PD, once labelled "good" with weight $1 - \text{PD}$. The method looks elegant, but if the model is refitted with the same form it **changes nothing**. The maximum likelihood equation of logistic regression is $\sum (y - \hat p)\,x = 0$; the rejects contribute $(\text{PD} - \hat p)\,x$, which is zero at the old coefficients because $\hat p = \text{PD}$ there. The old solution also solves the new equation. In the Python section, fuzzy augmentation gives exactly the same coefficients as the accepts-only model in all three scenarios.
- **Reweighting (inverse probability weighting, IPW):** each accepted applicant is weighted by the inverse of their probability of being accepted, so accepts that resemble rejects are represented more. Under MAR it approaches the model that fits the whole applicant population, even if the model is misspecified. It does not help under MNAR.
- **Heckman-type selection models:** estimate the acceptance and default equations together (a bivariate probit). They can model MNAR, but need strong distributional assumptions and a variable that affects acceptance but not default.
- **Outside information and experiments:** the rejects' repayment behaviour at other lenders can be obtained from the credit bureau, or a small random share of applicants below the cut-off can be approved on purpose. These are the only routes that work even under MNAR; their price is the cost of the data and the losses of the experiment.

In the Python experiment, 60% of 200,000 applicants are accepted by an old score. When acceptance depends only on the observed variables and the model has the right form, the accepts-only model estimates the rejects' bad rate at 24.9% (actual 25.7%). When the true relationship is not linear, the same approach says 19.7% (actual 36.5%); IPW brings this to 32.4%. When acceptance also depends on hidden information, every method fails: the accepts-only model says 12.9% and IPW 12.4%, while the actual rate is 30.7%. Hard cutoff nearly triples the coefficients in every scenario.

*How to fix it:* first ask the right question: what information determined the old acceptance decisions? If all of it is in the data, a flexible model form (good binning, interactions) and, if needed, IPW are enough. If judgement not in the data was also used, bureau data or a controlled approval experiment is needed. Methods that turn the model's own predictions into labels, such as hard cutoff and fuzzy augmentation, add no information.

**In short:** reject inference is a missing-data problem. If selection depends only on observed variables, the problem lies in the model form and reweighting helps; if it depends on unobserved information, only outside data or an experiment can solve it. Fuzzy augmentation with the same model changes nothing.

## Calibration: master scale, TTC and PIT

A scorecard must do two separate things well. **Discrimination** is the ability to separate goods from bads, i.e. ranking power, measured with statistics like Gini and KS. **Calibration** means that predicted PDs equal realised default rates. A model that ranks perfectly but predicts every PD at twice its true level is useless for provisions and capital. The general theory of this distinction is on the [Calibration](#kalibrasyon) page.

### Calibrating to the central tendency

A model learns the bad rate of the development period. If that period coincided with an economically bad year, the PDs come out above the long-run average. The way to correct the level without disturbing the ranking is to add a constant shift to the log-odds. The case-control result on the [Undersampling](#undersampling) page is the theoretical justification: when the class ratio in the sample changes, only the intercept of a correctly specified logistic model changes. A rough shift can be computed as $\ln\frac{\bar p_{\text{target}}}{1 - \bar p_{\text{target}}} - \ln\frac{\bar p}{1 - \bar p}$; but adding a constant to the log-odds does not move the average PD exactly to the target (the logit transformation is not linear). In the Python section, with a development bad rate of 8.6% and a long-run target of 4%, the rough shift ($-0.816$) brings the average to 4.6%; the shift that makes the average exactly 4% is found numerically as $-0.985$. In both cases the Gini does not change.

### Master scale

A **master scale** is a bank-wide table that maps PDs to a limited number of rating grades. All of the bank's models (retail, SME, corporate) are tied to the same scale, so "grade 4" means the same risk in different portfolios. Grade boundaries are usually chosen **geometrically**: each boundary is a fixed multiple (for example twice) of the previous one. The reason is that risk is perceived in relative terms: the difference between 0.1% and 0.2% matters far more than that between 10% and 10.1%, and equal intervals on a log scale represent these relative differences equally. Under the Basel IRB rules, corporate borrowers must have at least seven grades for non-defaulted borrowers and at least one for defaulted ones. In the 8-grade master scale in the Python section, the average prediction and the observed rate are close in every grade (for example 2.85% and 2.92% in grade 4).

### TTC and PIT

A **PIT** (point-in-time) PD is the borrower's probability of defaulting over the next 12 months under current conditions; it rises as the economy worsens. A **TTC** (through-the-cycle) PD is the probability expected on average over the economic cycle and stays nearly constant through the cycle. The Vasicek model from the [Credit risk basics](#kredi-risk-temel) page links the two:

$$\text{PD}_{\text{PIT}}(z) = \Phi\!\left(\frac{\Phi^{-1}(\text{PD}_{\text{TTC}}) - \sqrt{\rho}\, z}{\sqrt{1-\rho}}\right)$$

Terms: $z$ is the state of the economy that year (standard normal; negative values are bad years), $\rho$ the asset correlation and $\Phi$ the standard normal distribution function. For a borrower with a TTC PD of 2% and $\rho = 0.12$, the PIT PD is 1.4% in a middle year ($z = 0$), 7.3% in a bad year ($z = -2$) and 0.17% in a good year ($z = 2$).

Rating systems sit somewhere between these two extremes and behave differently:

- **In a PIT system**, customers migrate to worse grades when the economy deteriorates; the realised default rate of each grade stays roughly constant. Provisioning (IFRS 9) wants this, but capital requirements then fluctuate with the cycle and shrink credit supply in bad years (procyclicality).
- **In a TTC system**, customers' grades are stable over the cycle; but the realised default rate of each grade rises in bad years and falls in good ones. Basel capital asks for a long-run average PD precisely to dampen capital fluctuations.

In practice most bank models are hybrids: application scorecards often rely on current information and are close to PIT; they are then calibrated to the long-run average for capital, and converted to PIT with economic scenarios for IFRS 9. So before judging a PD, one needs to know which philosophy produced it: a TTC model "underpredicting" defaults in a crisis year is not an error but a consequence of its design.

**In short:** discrimination and calibration are separate properties; the level is corrected by shifting the intercept without disturbing the ranking. A master scale maps PDs to grades with geometric boundaries. A PIT PD moves with the economy, a TTC PD stays constant; the Vasicek formula converts one into the other.

## Where do sources disagree?

Four points stand out. The first is the sign of WoE: Siddiqi and this site use $\ln(\%\text{good}/\%\text{bad})$; some libraries and papers use the reverse. The signs of WoEs and coefficients then flip, while IV stays the same. The second is the choice between WoE and dummy coding (above). The third is the value of reject inference: practitioner books (Siddiqi 2017) present methods such as parceling and augmentation as standard steps; academic studies (Hand and Henley 1993; Crook and Banasik 2004; Banasik and Crook 2007) show that most of these methods help only under strong assumptions and that some add no information at all. The fourth is the definition of TTC and PIT: some sources define them as properties of the rating system, others of the PD estimate; Basel documents use the phrase "long-run average PD" and do not define the word TTC.

## Simulation

In the simulation you can build a scorecard from scratch, see how discrimination changes as you add or remove variables, how the scale changes with the PDO and the base score, and how the approval cut-off sets the balance between approval rate and bad rate.

<!-- sim -->

A few things worth trying (numbers are averages over 10 samples; the lowest 35% of applicants are declined):

- **Adding variables:** with delinquency alone the Gini is 0.617 and the bad rate among approved applicants 3.4%. Adding limit utilisation raises the Gini to 0.687, applications to 0.695, age to 0.700. The first correlated variable added contributes most; later ones contribute less and less. In the single-variable model the coefficient is exactly 1.
- **Changing the scale:** raising the PDO from 20 to 40 spreads the scores twice as wide, and changing the base score shifts the whole distribution; the Gini, the KS and the fit of the points to the line in the right chart stay the same.
- **Cut-off:** with delinquency alone, many customers share the same score, so the cut-off cannot split these groups; the approval rate rises to 77% instead of the intended 65%. More variables mean a finer ranking.

## In Python

The code computes the worked WoE and points tables and confirms that the coefficient is 1 in the single-variable model; compares monotone binning with a WoE model, a dummy model and a raw-variable model on an out-of-time sample of fictional data with 60,000 applications; tests reject inference methods under three selection scenarios; and shows the calibration shift, the master scale and the TTC–PIT conversion.

```python
import numpy as np, pandas as pd, warnings
import statsmodels.api as sm
from scipy.stats import norm
from sklearn.metrics import roc_auc_score
warnings.filterwarnings("ignore")
pd.set_option("display.width", 130)
rng = np.random.default_rng(7)

# 1) Worked example: WoE and IV (good = repays, bad = 90+ days past due within 12 months)
def woe_table(g, b):
    g, b = np.asarray(g, float), np.asarray(b, float)
    w = np.log((g / g.sum()) / (b / b.sum()))
    return w, ((g / g.sum() - b / b.sum()) * w).sum()
for name, g, b in [("delinquency", [7200, 1350, 450], [450, 300, 250]),
                 ("limit utilisation", [4500, 3150, 1350], [200, 350, 450]),
                 ("age", [900, 5400, 2700], [200, 550, 250])]:
    w, iv = woe_table(g, b); print(f"{name:18s} WoE {np.round(w, 3)}  IV {iv:.3f}")

# A single-variable logistic regression on WoE gives beta = 1, intercept = ln(G/B)
y1 = np.r_[np.zeros(9000), np.ones(1000)]                     # 1 = bad
x1 = np.r_[np.repeat(np.log([0.8 / 0.45, 0.15 / 0.30, 0.05 / 0.25]), [7200, 1350, 450]),
           np.repeat(np.log([0.8 / 0.45, 0.15 / 0.30, 0.05 / 0.25]), [450, 300, 250])]
m1 = sm.Logit(1 - y1, sm.add_constant(x1)).fit(disp=0)       # target: being good, log-odds(good)
print("single variable: intercept = %.4f (ln 9 = %.4f), beta = %.4f" % (m1.params[0], np.log(9), m1.params[1]))

# 2) Score scaling: 600 points at 50:1 good/bad odds, +20 points each time the odds double
PDO, S0, O0 = 20, 600, 50
factor = PDO / np.log(2); offset = S0 - factor * np.log(O0)
print(f"\nFactor = {factor:.3f}, Offset = {offset:.3f}")
alpha, beta = 2.20, {"delinquency": 0.9, "limit utilisation": 0.8, "age": 1.0}
woe = {"delinquency": [0.575, -0.693, -1.609], "limit utilisation": [0.916, 0.0, -1.099], "age": [-0.693, 0.087, 0.182]}
k = len(beta); share = (offset + factor * alpha) / k
for v in beta:
    print(f"{v:18s} points:", [round(float(factor * beta[v] * w + share), 1) for w in woe[v]])
lo = alpha + 0.9 * 0.575 + 0.8 * 0.0 + 1.0 * 0.087
print(f"Example customer: ln(odds) = {lo:.4f}, odds = {np.exp(lo):.2f}, PD = {1/(1+np.exp(lo)):.4f}, score = {offset + factor*lo:.1f}")

# 3) Larger fictional data: 60,000 applications, four variables, the true model is not linear
def make_data(n, rng):
    f = rng.standard_normal(n)                                   # common financial stress
    dlq = np.clip(np.round(np.exp(0.9 * f + rng.normal(0, 1, n) - 0.6)), 0, 6)   # months in arrears over the last 12 months
    utl = np.clip(norm.cdf(0.8 * f + 0.6 * rng.standard_normal(n)) * 1.1, 0, 1.1)  # limit utilisation
    age = np.clip(rng.normal(38, 11, n), 19, 75)
    app = rng.poisson(np.exp(0.4 * f))                           # applications in the last 6 months
    lo = -4.7 + 0.55 * dlq + 1.8 * utl ** 2 + 0.025 * (40 - age) + 0.35 * np.log1p(app)
    return pd.DataFrame(dict(delinquency=dlq, utilisation=utl, age=age, applications=app)), (rng.random(n) < 1 / (1 + np.exp(-lo))).astype(int)

def monotone_bins(x, y, q=10, min_share=0.05):
    edges = np.unique(np.quantile(x, np.linspace(0, 1, q + 1)[1:-1])); edges = edges[edges > x.min()]
    while True:
        k_ = np.searchsorted(edges, x, side="right"); t = pd.DataFrame(dict(k=k_, y=y)).groupby("k").y.agg(["mean", "size"])
        rate, size = t["mean"].values, t["size"].values / len(x)
        if len(rate) < 2: return edges
        sign = np.sign(np.corrcoef(np.arange(len(rate)), rate)[0, 1]) or 1
        bad_pairs = [i for i in range(len(rate) - 1) if (rate[i + 1] - rate[i]) * sign <= 0 or min(size[i], size[i + 1]) < min_share]
        if not bad_pairs: return edges
        i = min(bad_pairs, key=lambda i: abs(rate[i + 1] - rate[i]))      # merge the two closest bins
        edges = np.delete(edges, i)

X, y = make_data(60_000, rng); Xo, yo = make_data(30_000, np.random.default_rng(99))   # development and out-of-time samples
edges_, W, IV = {}, {}, {}
for c in X:
    edges_[c] = monotone_bins(X[c].values, y)
    kb = np.searchsorted(edges_[c], X[c].values, side="right")
    g = pd.Series(1 - y).groupby(kb).sum() + 0.5; b = pd.Series(y).groupby(kb).sum() + 0.5
    W[c], IV[c] = np.log((g / g.sum()) / (b / b.sum())).values, (((g / g.sum()) - (b / b.sum())) * np.log((g / g.sum()) / (b / b.sum()))).sum()
print("\nBin edges and IV:"); [print(f"  {c:9s} {np.round(edges_[c], 2)}  IV {IV[c]:.3f}") for c in X]
def woe_code(D): return pd.DataFrame({c: W[c][np.searchsorted(edges_[c], D[c].values, side="right")] for c in D})
Zw, Zwo = woe_code(X), woe_code(Xo)
mw = sm.Logit(1 - y, sm.add_constant(Zw)).fit(disp=0)
print("WoE model coefficients:", mw.params.round(3).to_dict())
print("Correlation between WoE variables (delinquency-utilisation):", round(np.corrcoef(Zw.delinquency, Zw.utilisation)[0, 1], 3))
def dummies(D): return pd.get_dummies(pd.DataFrame({c: np.searchsorted(edges_[c], D[c].values, side="right") for c in D}).astype(str), drop_first=True).astype(float)
Dk, Dko = dummies(X), dummies(Xo).reindex(columns=dummies(X).columns, fill_value=0)
md = sm.Logit(1 - y, sm.add_constant(Dk)).fit(disp=0)
mr = sm.Logit(1 - y, sm.add_constant(X)).fit(disp=0)
gini = lambda yy, p: 2 * roc_auc_score(yy, p) - 1
print(f"Out-of-time Gini: WoE {gini(yo, -mw.predict(sm.add_constant(Zwo))):.4f} ({len(mw.params)} parameters) | "
      f"dummy {gini(yo, -md.predict(sm.add_constant(Dko))):.4f} ({len(md.params)} parameters) | raw variables {gini(yo, -mr.predict(sm.add_constant(Xo))):.4f}")

# 4) Reject inference: building a model on applicants accepted by an old score
def reject_experiment(scenario, rng, n=200_000):
    x1, x2, u = rng.standard_normal(n), rng.standard_normal(n), rng.standard_normal(n)
    lo = -2.2 + 1.0 * x1 + 0.6 * x2 + (0.8 * u if scenario == "MNAR" else 0) + (0.5 * x1 ** 2 if scenario == "MAR, wrong model" else 0)
    bad = (rng.random(n) < 1 / (1 + np.exp(-lo))).astype(int)
    old = 0.9 * x1 + 0.5 * x2 + (0.9 * u if scenario == "MNAR" else 0) + 0.5 * rng.standard_normal(n)   # old score (high = risky)
    acc = old < np.quantile(old, 0.6)                              # 60% of applications accepted
    Xa = sm.add_constant(np.c_[x1, x2]); res = {}
    full = sm.Logit(bad, Xa).fit(disp=0); res["all applicants (unreachable ideal)"] = full.params
    ka = sm.Logit(bad[acc], Xa[acc]).fit(disp=0); res["accepted only"] = ka.params
    p_r = ka.predict(Xa[~acc])
    Xf = np.r_[Xa[acc], Xa[~acc], Xa[~acc]]; yf = np.r_[bad[acc], np.zeros((~acc).sum()), np.ones((~acc).sum())]
    wf = np.r_[np.ones(acc.sum()), 1 - p_r, p_r]
    res["fuzzy augmentation"] = sm.GLM(yf, Xf, family=sm.families.Binomial(), freq_weights=wf).fit().params
    hard = (p_r > np.quantile(p_r, 0.5)).astype(int)            # the riskier half of rejects is labelled 'bad'
    res["hard cutoff"] = sm.Logit(np.r_[bad[acc], hard], np.r_[Xa[acc], Xa[~acc]]).fit(disp=0).params
    pk = sm.Logit(acc.astype(int), sm.add_constant(np.c_[x1, x2])).fit(disp=0).predict()   # acceptance probability
    res["inverse probability weighting (IPW)"] = sm.GLM(bad[acc], Xa[acc], family=sm.families.Binomial(), freq_weights=1 / pk[acc]).fit().params
    true_rej = bad[~acc].mean()
    out = []
    for name, b in res.items():
        pr = 1 / (1 + np.exp(-(Xa[~acc] @ b)))
        out.append(dict(method=name, intercept=b[0], b_x1=b[1], b_x2=b[2], predicted_on_rejects=pr.mean(), actual=true_rej))
    return pd.DataFrame(out)
for s in ["MAR, correct model", "MAR, wrong model", "MNAR"]:
    print(f"\nScenario: {s}"); print(reject_experiment(s, np.random.default_rng(3)).round(3).to_string(index=False))

# 5) Calibration: the development bad rate differs from the long-run average (4%) -> shift the intercept
pd_dev = 1 - mw.predict(sm.add_constant(Zw)); avg = pd_dev.mean()
shift = np.log(0.04 / 0.96) - np.log(avg / (1 - avg))
pd_cal = 1 / (1 + np.exp(-(np.log(pd_dev / (1 - pd_dev)) + shift)))
print(f"\nDevelopment bad rate {y.mean():.4f}, mean PD {avg:.4f}; log-odds shift {shift:.4f}; mean PD after calibration {pd_cal.mean():.4f}")
print("Does the ranking change? Gini before/after:", round(gini(y, pd_dev), 4), round(gini(y, pd_cal), 4))
from scipy.optimize import brentq
lo_dev = np.log(pd_dev / (1 - pd_dev))
k_exact = brentq(lambda d: (1 / (1 + np.exp(-(lo_dev + d)))).mean() - 0.04, -5, 5)
print(f"Shift that brings the mean exactly to 4%: {k_exact:.4f} -> mean PD {(1/(1+np.exp(-(lo_dev + k_exact)))).mean():.4f}")
# Master scale: 8 grades, each boundary twice the previous one (development PD vs observed rate)
bound = np.geomspace(0.005, 0.32, 7)
grade = np.searchsorted(bound, pd_dev) + 1
ms = pd.DataFrame(dict(grade=grade, pd=pd_dev, bad=y)).groupby("grade").agg(count=("pd", "size"), mean_PD=("pd", "mean"), observed=("bad", "mean"))
ms["upper_bound"] = np.r_[bound, 1.0][ms.index - 1]
print(ms.round(4).to_string())

# 6) TTC and PIT: the same borrowers in different years of the economy (Vasicek, rho = 0.12)
rho, ttc = 0.12, np.array([0.005, 0.02, 0.08])
for z in [-2, -1, 0, 1, 2]:
    pit = norm.cdf((norm.ppf(ttc) - np.sqrt(rho) * z) / np.sqrt(1 - rho))
    print(f"z = {z:+d}: TTC {ttc} -> PIT {np.round(pit, 4)}")
```

Output:

```text
delinquency        WoE [ 0.575 -0.693 -1.609]  IV 0.627
limit utilisation  WoE [ 0.916  0.    -1.099]  IV 0.604
age                WoE [-0.693  0.087  0.182]  IV 0.083
single variable: intercept = 2.1972 (ln 9 = 2.1972), beta = 1.0000

Factor = 28.854, Offset = 487.123
delinquency        points: [198.5, 165.5, 141.8]
limit utilisation  points: [204.7, 183.5, 158.2]
age                points: [163.5, 186.0, 188.8]
Example customer: ln(odds) = 2.8045, odds = 16.52, PD = 0.0571, score = 568.0

Bin edges and IV:
  delinquency [1. 2. 3.]  IV 1.494
  utilisation [0.22 0.33 0.44 0.55 0.66 0.77 0.88 0.99]  IV 1.160
  age       [23.99 32.21 35.19 38.03 43.77 47.3  52.18]  IV 0.047
  applications [1. 2. 3.]  IV 0.301
WoE model coefficients: {'const': 2.378, 'delinquency': 0.786, 'utilisation': 0.616, 'age': 1.237, 'applications': 0.355}
Correlation between WoE variables (delinquency-utilisation): 0.457
Out-of-time Gini: WoE 0.6823 (5 parameters) | dummy 0.6843 (22 parameters) | raw variables 0.6924

Scenario: MAR, correct model
                             method  intercept  b_x1  b_x2  predicted_on_rejects  actual
 all applicants (unreachable ideal)     -2.207 0.996 0.614                 0.257   0.257
                      accepted only     -2.212 0.961 0.592                 0.249   0.257
                 fuzzy augmentation     -2.212 0.961 0.592                 0.249   0.257
                        hard cutoff     -2.622 2.784 1.731                 0.518   0.257
inverse probability weighting (IPW)     -2.215 0.961 0.588                 0.248   0.257

Scenario: MAR, wrong model
                             method  intercept  b_x1  b_x2  predicted_on_rejects  actual
 all applicants (unreachable ideal)     -1.796 1.205 0.553                 0.362   0.365
                      accepted only     -1.997 0.428 0.483                 0.197   0.365
                 fuzzy augmentation     -1.997 0.428 0.483                 0.197   0.365
                        hard cutoff     -1.993 1.656 1.858                 0.501   0.365
inverse probability weighting (IPW)     -1.796 1.015 0.491                 0.324   0.365

Scenario: MNAR
                             method  intercept  b_x1  b_x2  predicted_on_rejects  actual
 all applicants (unreachable ideal)     -1.989 0.911 0.544                 0.250   0.307
                      accepted only     -2.523 0.601 0.392                 0.129   0.307
                 fuzzy augmentation     -2.523 0.601 0.392                 0.129   0.307
                        hard cutoff     -2.464 2.502 1.589                 0.437   0.307
inverse probability weighting (IPW)     -2.525 0.560 0.369                 0.124   0.307

Development bad rate 0.0861, mean PD 0.0861; log-odds shift -0.8156; mean PD after calibration 0.0460
Does the ranking change? Gini before/after: 0.701 0.701
Shift that brings the mean exactly to 4%: -0.9853 -> mean PD 0.0400
       count  mean_PD  observed  upper_bound
grade                                       
1        492   0.0050    0.0041        0.005
2       9272   0.0078    0.0095        0.010
3      12780   0.0144    0.0171        0.020
4      12087   0.0285    0.0292        0.040
5       9418   0.0571    0.0534        0.080
6       6223   0.1128    0.1014        0.160
7       4997   0.2243    0.2203        0.320
8       4731   0.4653    0.4796        1.000
z = -2: TTC [0.005 0.02  0.08 ] -> PIT [0.0224 0.0734 0.2238]
z = -1: TTC [0.005 0.02  0.08 ] -> PIT [0.0087 0.0344 0.1295]
z = +0: TTC [0.005 0.02  0.08 ] -> PIT [0.003  0.0143 0.0671]
z = +1: TTC [0.005 0.02  0.08 ] -> PIT [0.0009 0.0053 0.0309]
z = +2: TTC [0.005 0.02  0.08 ] -> PIT [0.0002 0.0017 0.0127]
```

The first part of the output confirms the hand calculations: the WoEs, IVs, points table and the example customer's 568 points are the same; in the single-variable model the intercept is $\ln 9 = 2.1972$ and the coefficient exactly 1. In the large data set the IVs of delinquency and utilisation are above 1; this fictional data was generated with deliberately strong variables, and in a real portfolio such high IVs should be examined for leakage. In the reject inference tables, the fuzzy augmentation row being identical to the "accepted only" row in every scenario is the numerical proof of the theoretical result above.

## Common problems and how to fix them

- **The performance window is too short.** Some bads have not appeared yet and are labelled "good". *Fix:* use a vintage analysis to find where the cumulative bad rate flattens and choose the window accordingly.
- **Leakage.** Information created after the observation point (for example a collections note) enters the model and the IV comes out extraordinarily high. *Fix:* check when each variable becomes known; examine any variable with IV above 0.5 closely.
- **Coefficients with the wrong sign.** Because of correlated variables, a coefficient turns negative and the points table becomes indefensible. *Fix:* drop one of the correlated variables, revisit the binning, or use sign-constrained estimation.
- **Over-binning and optimistic performance.** Because WoE is computed with the target, very fine bins do well in training and poorly on new data. *Fix:* bin on training data only, require a minimum number of observations per bin and measure performance out of time.
- **Selection bias.** A model built only on accepts underestimates the risk of rejects. *Fix:* first understand what the selection was based on; a flexible model form and IPW (MAR), bureau data or a controlled approval experiment (MNAR).
- **PDs at the wrong level.** The development period's bad rate differs from the long-run average. *Fix:* shift the log-odds numerically so that the average PD equals the target; check that the shift does not change the ranking.
- **Mixing up TTC and PIT.** Using a PD produced for capital as is for IFRS 9 provisions, or the other way round. *Fix:* document the purpose and philosophy behind every PD; use economic scenarios and the Vasicek link for conversion.
- **The model decays over time.** As the customer profile and the economy change, the score distribution shifts. *Fix:* monitor the distribution with PSI and CSI, discrimination with Gini and calibration with the binomial test regularly ([IFRS 9 and model validation](#ifrs9-dogrulama)).

## Test yourself

<details><summary>1. A bin has 600 goods and 150 bads; the portfolio has 12,000 goods and 1,000 bads in total. What is the WoE?</summary>

Good share $600/12{,}000 = 0.05$, bad share $150/1{,}000 = 0.15$. $\text{WoE} = \ln(0.05/0.15) = \ln(1/3) = -1.099$. The bin is riskier than average; the odds of customers in this bin are one third of the portfolio average.
</details>

<details><summary>2. You fit a logistic regression on a single WoE-coded variable; the portfolio has 19,000 goods and 1,000 bads. What are the coefficient and the intercept?</summary>

The coefficient is exactly 1 and the intercept $\ln(19{,}000/1{,}000) = \ln 19 = 2.944$. The model reproduces each bin's observed log-odds exactly, and the observed log-odds is $\ln(G/B) + \text{WoE}_i$.
</details>

<details><summary>3. In a multivariable WoE model, delinquency gets a coefficient of 0.55 and region, an independent variable, gets 1.15. Are these problems?</summary>

No, both are expected behaviour. Delinquency is correlated with other variables, so the shared evidence is split and the coefficient falls below 1. If region is independent of the others, non-collapsibility makes its conditional effect larger than its marginal effect (the WoE) and the coefficient can exceed 1. A negative coefficient is what would be a problem.
</details>

<details><summary>4. PDO = 40, 500 points at 20:1 odds. What are the Factor, the Offset and the odds at 580 points?</summary>

$\text{Factor} = 40/\ln 2 = 57.71$; $\text{Offset} = 500 - 57.71 \times \ln 20 = 500 - 57.71 \times 2.996 = 327.1$. 580 points is 80 points, i.e. two PDOs, above 500; the odds are $20 \times 2^2 = 80{:}1$ and the PD is $1/81 \approx 1.2\%$.
</details>

<details><summary>5. An analyst says they ran reject inference with fuzzy augmentation, but the coefficients did not change at all. Is there a bug?</summary>

Most likely not. If the rejects' weights come from the same model's predictions and the model is refitted with the same form, the old coefficients still satisfy the maximum likelihood equation; the rejects contribute $(\text{PD} - \hat p)x = 0$. The method adds no new information.
</details>

<details><summary>6. Past acceptance decisions also used credit officers' interview impressions, but this information is not in the data. Which reject inference approach works?</summary>

This is MNAR: accepts with the same observed characteristics are better than rejects. Methods that use only variables in the data (hard cutoff, parceling, IPW) cannot correct the bias. One needs the rejects' repayment behaviour at other lenders from the credit bureau, or to approve a small random share of applicants below the cut-off.
</details>

<details><summary>7. In a TTC system, the grade of a customer with a TTC PD of 2% did not change during a crisis year, but the realised default rate of that grade was 6%. Is the model wrong?</summary>

Not necessarily. In a TTC system the realised default rates of grades fluctuate with the cycle; by the Vasicek formula, with $\rho = 0.12$ and a bad year ($z \approx -1.7$), a TTC PD of 2% corresponds to a PIT default rate of about 6%. The assessment should be made against the long-run average and over the whole cycle.
</details>

## References

- Siddiqi, N. (2017), *Intelligent Credit Scoring*, 2nd edition, Wiley.
- Thomas, L. C., Crook, J. N. and Edelman, D. B. (2017), *Credit Scoring and Its Applications*, 2nd edition, SIAM.
- Anderson, R. (2007), *The Credit Scoring Toolkit*, Oxford University Press.
- Baesens, B., Rösch, D. and Scheule, H. (2016), *Credit Risk Analytics*, Wiley.
- Hand, D. J. and Henley, W. E. (1993), "Can reject inference ever work?", *IMA Journal of Mathematics Applied in Business and Industry*.
- Crook, J. and Banasik, J. (2004), "Does reject inference really improve the performance of application scoring models?", *Journal of Banking & Finance*.
- Banasik, J. and Crook, J. (2007), "Reject inference, augmentation, and sample selection", *European Journal of Operational Research*.
- Gail, M. H., Wieand, S. and Piantadosi, S. (1984), "Biased estimates of treatment effect in randomized experiments with nonlinear regressions and omitted covariates", *Biometrika* (non-collapsibility in logistic regression).
- Basel Committee on Banking Supervision, Basel Framework CRE36 (IRB minimum requirements: number of grades, PD estimation).
- Aguais, S. et al. (2004), "Point-in-time versus through-the-cycle ratings", *The Basel Handbook*, Risk Books.

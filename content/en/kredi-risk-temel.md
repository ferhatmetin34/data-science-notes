## Why this topic?

**Credit risk** is the risk that money lent is not paid back as the contract says. When a bank, a leasing company or a shop selling in instalments extends credit, it is really entering a probability calculation: most customers repay, some do not, and part of what is not repaid is recovered through collateral or collection. Credit risk modelling turns this uncertainty into numbers.

These numbers answer three different questions. The first is **pricing**: what interest rate should a loan carry so that average losses are covered? The second is **provisioning**: how much should be set aside in the accounts today for losses expected in the future? The third is **capital**: how much of its own money must the bank hold as a buffer to survive losses far above the average in a bad year? The first two concern *expected loss*, the third *unexpected loss*; this distinction is the main idea of the page.

This page lays the foundation of the credit risk section. It first defines PD, EAD and LGD, the concepts that split a loss into three parts, derives the expected loss formula and computes it by hand for a portfolio. It then asks why losses can deviate so much from the average in some years, which is a question about correlation; it puts this into mathematics with Vasicek's one-factor model and explains, piece by piece, how the capital formula of the Basel rules follows from that model. How PD is estimated is covered in [PD modelling and scorecards](#pd-scorecard), LGD and EAD in [LGD and EAD modelling](#lgd-ead), and accounting provisions and model validation in [IFRS 9 and model validation](#ifrs9-dogrulama).

All examples on this page are fictional; names, rates and amounts do not belong to any real institution.

**In short:** credit risk is the question "how much could we lose?". The average loss goes into prices and provisions; the bad-scenario loss above the average goes into capital.

## Basic concepts: default, PD, EAD and LGD

Splitting a loan's loss into three separate questions makes both estimation and interpretation easier: will the borrower stop paying, how much will they owe at that moment, and how much of that debt will not be recovered?

### What is default?

**Default** is the event in which the borrower is deemed unable to meet their obligation. The definition comes first because it fixes the target variable of every model. Under the Basel framework a borrower is in default when either of two things happens: a material obligation is more than 90 days past due, or the bank considers it unlikely that the debt will be paid in full without recourse to collateral (signs of "unlikeliness to pay" such as a bankruptcy filing or a distressed restructuring). In Europe, the EBA's 2016 guidelines added detail to this definition with amount thresholds for when a delay counts as "material".

If the definition changes, every number changes. A definition that treats 60 days past due as default catches more defaults and therefore raises PD; but because some of those borrowers later resume paying, LGD falls. This is why PD, LGD and EAD must always be estimated with the same definition of default.

### PD: probability of default

**PD** (probability of default) is the probability that a borrower defaults within a given period, usually the next 12 months. Because it is a probability, it cannot be observed for a single borrower: the borrower either defaults or does not. PD can only be measured indirectly, through the default rate of a group of similar borrowers. Saying "customers in this grade have a PD of 2%" means expecting, on average, 20 out of 1,000 similar customers to default within a year.

What information a PD rests on also matters. A PD that reflects today's economic conditions is called *point-in-time* (PIT); a PD averaged over a whole economic cycle is called *through-the-cycle* (TTC). The Basel capital formula asks for a long-run average PD, while IFRS 9 provisioning asks for a point-in-time, forward-looking PD. The distinction is covered in detail on the [PD modelling](#pd-scorecard) page.

### EAD: exposure at default

**EAD** (exposure at default) is the amount the bank will be owed by the borrower at the moment of default. For an amortising loan this is roughly the remaining principal plus accrued interest and can be predicted quite well today. For *limit-based* products such as credit cards or the revolving credit lines companies use, borrowers tend to draw the unused part of their limit as they get into trouble. EAD is therefore larger than today's balance and is estimated as:

$$\text{EAD} = \text{drawn} + \text{CCF} \times (\text{limit} - \text{drawn})$$

Terms:

- **drawn:** the amount used today (the card's current balance, the drawn part of the line).
- **limit − drawn:** the amount not yet drawn but available to the borrower at any time.
- **CCF** (credit conversion factor): the share of the unused limit that will be drawn by the time of default; a number between 0 and 1. CCF = 0.5 means half of the unused limit will be used before default.

For example, for a credit card with a limit of 50,000 TL and a current balance of 20,000 TL, a CCF of 50% gives EAD = 20,000 + 0.5 × 30,000 = 35,000 TL. Taking today's balance as the EAD would understate the risk of this card by 43%. Estimating the CCF is covered on the [LGD and EAD](#lgd-ead) page.

### LGD: loss given default

**LGD** (loss given default) is the share of the amount owed at default that is not recovered once all collections and costs are taken into account. The recovered share is the **recovery rate** (RR), and LGD = 1 − RR. Because collection can take months or even years, recovered amounts are discounted to the date of default and legal, enforcement and sale costs are deducted:

$$\text{LGD} = 1 - \frac{\sum_t \text{recovery}_t/(1+i)^{t} - \sum_t \text{cost}_t/(1+i)^{t}}{\text{EAD}}$$

Terms:

- **recovery$_t$:** a payment received $t$ periods after default, from the borrower or from selling collateral.
- **cost$_t$:** legal, enforcement, appraisal and sale costs incurred in the same process.
- **$i$:** the discount rate; it reflects the time value of money and the risk of the collection process.
- **EAD:** the amount owed at default.

Collateral is the single strongest driver of LGD. In a car loan, the car is repossessed after default and sold on the second-hand market, and most of the debt comes back; in an unsecured personal loan, recovery depends only on the borrower's future payments. This is why mortgages have low LGDs (around 10–20%) and credit cards high ones (around 70–90%).

**In short:** PD answers "will they stop paying?", EAD "how much will they owe when they do?", and LGD "how much of that will we lose?". All three must be estimated with the same definition of default.

## Expected loss: EL = PD × LGD × EAD

**Expected loss** (EL) is the loss a loan or a portfolio produces on average over a given period. "Average" here means the mean loss over many possible futures for the same loan.

### Where does the formula come from?

Write the one-year loss of a single loan as a random variable:

$$L = D \times \text{LGD} \times \text{EAD}$$

Terms:

- **$L$:** the loan's loss during the year (TL); a random variable.
- **$D$:** the default indicator; 1 if the borrower defaults, 0 otherwise. Since $P(D = 1) = \text{PD}$, $D$ is a Bernoulli variable with expected value $E[D] = \text{PD}$.
- **LGD, EAD:** the loss rate and exposure defined above; in general these are random too.

Taking expectations gives $E[L] = E[D \cdot \text{LGD} \cdot \text{EAD}]$. The expected value of a product of three random variables equals the product of their expected values only if the variables are independent. Under that assumption:

$$\text{EL} = E[L] = \text{PD} \times E[\text{LGD}] \times E[\text{EAD}]$$

Simple as it looks, the formula hides an important assumption: **default is taken to be independent of LGD and EAD**. In practice this assumption often fails. In years when the economy deteriorates, defaults rise and the value of collateral (houses, cars, machinery) falls at the same time; LGD is high precisely in the years with many defaults. Likewise, a borrower in trouble draws down their limit, so EAD rises together with default. With dependence the correct formula has the form $E[L] = \text{PD} \times E[\text{LGD} \mid D = 1] \times \dots$: the LGD to use is the average LGD of loans *that default*. In the experiment in the Python section, ignoring this difference understates expected loss by about 28%.

*How to fix it:* LGD and CCF are estimated from data on defaulted loans, not on all loans (this is what the definition requires anyway); a default-weighted average is used; and for capital a **downturn LGD** that reflects bad years is used ([LGD and EAD](#lgd-ead)).

The expected loss of a portfolio is the sum of the expected losses of its loans. No independence is needed for this, because expectations always add:

$$\text{EL}_{\text{portfolio}} = \sum_{i=1}^{n} \text{PD}_i \times \text{LGD}_i \times \text{EAD}_i$$

Terms: $i$ indexes the loans in the portfolio and $n$ is their number; the other symbols are the parameters of loan $i$. Expected loss divided by total EAD is the **EL rate**, the average loss cost of the portfolio in percent.

### Worked example

Take four loans of a fictional bank. The credit card's EAD is the 35,000 TL computed above.

| Product | PD | LGD | EAD (TL) | EL = PD × LGD × EAD (TL) | EL rate |
|---|---|---|---|---|---|
| Personal loan | 4.0% | 60% | 100,000 | 0.04 × 0.60 × 100,000 = 2,400 | 2.40% |
| Credit card | 6.0% | 80% | 35,000 | 0.06 × 0.80 × 35,000 = 1,680 | 4.80% |
| SME loan | 2.5% | 40% | 1,500,000 | 0.025 × 0.40 × 1,500,000 = 15,000 | 1.00% |
| Mortgage | 0.8% | 15% | 2,000,000 | 0.008 × 0.15 × 2,000,000 = 2,400 | 0.12% |
| **Total** | | | **3,635,000** | **21,480** | **0.59%** |

The table shows three things. First, the credit card, which has the highest PD, accounts for only 8% of the portfolio's expected loss; 70% comes from the SME loan, whose PD is lower but whose amount is very large. Ranking risk by PD is misleading. Second, the mortgage is the largest exposure, but because its collateral is strong (LGD 15%) its expected loss equals that of the personal loan. Third, the EL rate varies 40-fold across products (0.12% to 4.80%); it is the minimum risk premium that must be added to the product's interest rate.

### How does expected loss enter the price?

Expected loss is a *cost*: the loss the bank will bear on average every year as long as it does this business, and like funding cost it must be reflected in the interest rate. The simplest version is a break-even calculation.

Suppose the bank lends 1 TL for one year and expects $1+r$ back at the end. If the borrower does not default (probability $1-\text{PD}$), the bank receives $1+r$; if they do (probability PD), it recovers $1-\text{LGD}$ of what is owed, i.e. $(1-\text{LGD})(1+r)$. The expected repayment is

$$(1-\text{PD})(1+r) + \text{PD}(1-\text{LGD})(1+r) = (1+r)(1 - \text{PD} \cdot \text{LGD})$$

Since the bank could put the money somewhere risk-free at rate $r_f$, the loan must return at least that much on average. Setting the expected repayment equal to $1+r_f$ and solving for $r$:

$$r = \frac{1 + r_f}{1 - \text{PD} \cdot \text{LGD}} - 1 \;\approx\; r_f + \text{PD} \cdot \text{LGD} \cdot (1 + r_f)$$

Terms:

- **$r$:** the break-even interest rate of the loan; at this rate the bank neither gains nor loses on average.
- **$r_f$:** the risk-free return on the same money, or the bank's funding cost.
- **PD · LGD:** the one-year expected loss rate (EL rate).

Example: with a funding cost of 40%, and a personal loan with PD 4% and LGD 60%, $r = 1.40/(1 - 0.024) - 1 = 1.40/0.976 - 1 = 43.44\%$. The risk premium is 3.44 points; the approximate formula gives $0.024 \times 1.40 = 3.36$ points. In a high-rate environment the premium comes out clearly above the EL rate (2.4 points), because the loss includes the interest that would have been earned.

This calculation leaves out two things: operating costs and the cost of the capital the bank must hold. In practice pricing also asks for a return on the capital held against unexpected loss; this is called risk-adjusted return on capital (RAROC). How much capital that is, is the subject of the next section.

**In short:** expected loss comes from the expected value of the default indicator and is the sum of the loans' expected losses. The independence assumption often fails for LGD, which is why the LGD of defaulted loans is used. EL is a cost and is added to the interest rate.

## Expected and unexpected loss

Expected loss is an average, but no year ever has exactly the average loss. Some years losses stay below it, in others they are several times higher. **Unexpected loss** (UL) is how far losses can rise above expected loss. Expected loss can be built into prices and provisions; unexpected loss cannot. Covering it requires the bank's own resources, that is, **capital**.

### An insurance analogy: why are some losses linked?

Consider two portfolios of an insurance company. The first has 100,000 car insurance policies spread across the country. One car's accident hardly changes the probability of another's, so the company pays roughly the same number of claims every year and total payouts are very close to the average. The second has 100,000 earthquake policies in a single city. Either no house is damaged, or an earthquake strikes and thousands of houses are damaged at once. The average claim can be the same in both portfolios, but the bad year of the second is many times worse than the bad year of the first.

Credit portfolios sit between the two. Part of what drives defaults is personal (losing a job, illness, a badly managed company); this part behaves like car insurance and balances out across many borrowers. Part comes from common causes that hit everyone at once: rising interest rates, rising unemployment, a shrinking sector. Think of a cooperative bank lending to 1,000 farmers in one region: in a drought year most farmers struggle at the same time. The common component is called **systematic risk** and the personal component **idiosyncratic risk**. It is systematic risk that determines the size of unexpected loss.

### Independent defaults: the law of large numbers

First, let us see what would happen without systematic risk. Take a portfolio of $n$ loans of equal size (EAD = 1), the same PD and a fixed LGD. The portfolio's **loss rate** is total loss divided by total EAD:

$$\ell = \frac{\text{LGD}}{n} \sum_{i=1}^{n} D_i$$

Terms: $\ell$ is the portfolio loss rate, $D_i$ the default indicator of loan $i$ (0 or 1), $n$ the number of loans. $\frac{1}{n}\sum D_i$ is the share of loans that default.

If defaults are independent, each $D_i$ has variance $\text{PD}(1-\text{PD})$, and the variance of a sum of independent variables is the sum of their variances. This gives

$$\text{Var}(\ell) = \frac{\text{LGD}^2}{n^2} \cdot n \cdot \text{PD}(1-\text{PD}) = \frac{\text{LGD}^2\, \text{PD}(1-\text{PD})}{n}$$

As the number of loans grows the variance goes to zero at rate $1/n$, and the loss rate becomes almost surely equal to the EL rate. This is the [law of large numbers](#merkezi-limit). With PD = 2%, LGD = 45% and $n = 1{,}000$ the standard deviation of the loss rate is $0.45 \times \sqrt{0.02 \times 0.98/1{,}000} = 0.20\%$; at $n = 10{,}000$ it falls to $0.06\%$. In this world capital would hardly be needed.

### Correlation: the limit of diversification

If defaults are linked, cross terms enter the variance of the sum. Call the correlation between the default indicators of two different loans the **default correlation** $\rho_D$. Then $\text{Cov}(D_i, D_j) = \rho_D\, \text{PD}(1-\text{PD})$, and there are $n(n-1)$ distinct pairs:

$$\text{Var}(\ell) = \frac{\text{LGD}^2}{n^2}\Big[n\, \text{PD}(1-\text{PD}) + n(n-1)\, \rho_D\, \text{PD}(1-\text{PD})\Big] = \text{LGD}^2\, \text{PD}(1-\text{PD}) \left[\rho_D + \frac{1-\rho_D}{n}\right]$$

Terms:

- **$\rho_D$:** the correlation between the default indicators of two different loans; a measure of the tendency to default together.
- **$\text{PD}(1-\text{PD})$:** the variance of a single default indicator.
- **$(1-\rho_D)/n$:** the part that diversification removes, shrinking as the number of loans grows.
- **$\rho_D$ (the first term inside the brackets):** the part that remains whatever the number of loans.

The message is clear: even as $n$ goes to infinity, the variance does not fall below $\text{LGD}^2\, \text{PD}(1-\text{PD})\, \rho_D$. Diversification removes only idiosyncratic risk; systematic risk remains. Moreover, even a very small default correlation makes a big difference. In the Python section a value as small as $\rho_D = 0.024$ raises the standard deviation of a 1,000-loan portfolio from 0.20% to 1.00%, five times as much.

### How is unexpected loss measured?

Sources use two definitions of unexpected loss. Older risk management books and some portfolio models define UL as the **standard deviation** of the loss distribution. The Basel framework and economic capital practice define it with a **quantile**: the difference between the loss at a high confidence level and the expected loss.

$$\text{UL}_q = \text{VaR}_q(L) - \text{EL}$$

Terms:

- **$\text{VaR}_q(L)$:** the $q$ quantile of the loss distribution (value at risk); the value losses do not exceed with probability $q$. For $q = 0.999$ it is the loss of a "once-in-a-thousand-years bad year".
- **EL:** expected loss; it is deducted from capital because it is already reflected in prices and provisions.
- **$\text{UL}_q$:** the capital the bank must hold to survive with probability $q$.

Because credit losses have a right-skewed distribution, the two definitions can give very different numbers: there is still considerable probability several standard deviations away. Computing capital as "three standard deviations" under a normal assumption therefore understates the tail. Computing the quantile, on the other hand, requires knowing the whole loss distribution, and for that we need a model.

**In short:** expected loss is a cost, unexpected loss is capital. With independent defaults, unexpected loss disappears through diversification; correlation from common economic factors leaves a floor that diversification cannot remove. Unexpected loss is measured as a high quantile of the loss distribution minus expected loss.

## The Vasicek one-factor model

Computing the quantile needs a model of how defaults are linked. The model Oldrich Vasicek wrote in 1987 and published in 2002 is the foundation of the Basel capital formula. It is used so widely because a single parameter (the correlation) gives the whole loss distribution in closed form.

### Merton's idea: when does a borrower default?

The model builds on Robert Merton's 1974 idea for valuing companies: a company defaults when the value of its assets falls below its debt. For a retail customer we can think of "ability to pay" instead of "asset value": the capacity to service debt made up of income, savings and expenses. If this capacity falls below a threshold, default occurs.

In the model, the one-year change in each borrower's ability to pay is represented by a standardised (mean 0, variance 1) normal variable $A_i$. The borrower defaults if $A_i$ falls below a threshold $c$. For the default probability to equal PD, the threshold must satisfy

$$P(A_i < c) = \Phi(c) = \text{PD} \quad \Longrightarrow \quad c = \Phi^{-1}(\text{PD})$$

Terms: $\Phi$ is the cumulative distribution function of the standard normal and $\Phi^{-1}$ its inverse (the normal quantile function). For PD = 2%, $c = \Phi^{-1}(0.02) = -2.054$: default happens if the borrower's ability to pay falls 2.05 standard deviations below average.

### One factor: the common economy and personal luck

We split the change in ability to pay into two parts: the economy everyone shares and the borrower's own luck.

$$A_i = \sqrt{\rho}\; Z + \sqrt{1-\rho}\; \varepsilon_i$$

Terms:

- **$Z$:** the systematic factor; the state of the economy that year. It is the same for all borrowers and is standard normal. A low $Z$ means a bad year.
- **$\varepsilon_i$:** the borrower-specific (idiosyncratic) shock; standard normal, independent of $Z$ and of other borrowers' shocks.
- **$\rho$:** the **asset correlation**, between 0 and 1. It measures how much of the change in ability to pay comes from the common economy.
- **The coefficients $\sqrt{\rho}$ and $\sqrt{1-\rho}$:** chosen so that the variance of $A_i$ is $\rho + (1-\rho) = 1$.

The correlation between the ability to pay of two borrowers is $\text{Cov}(A_i, A_j) = \rho\, \text{Var}(Z) = \rho$; all of it comes from the common $Z$. This is the "one factor" in the model's name: all dependence comes from a single common variable.

### Default probability when the economy is known

The model's most powerful result comes from answering this question: if this year's economy were known to be $Z = z$, what would a borrower's default probability be? Once $Z$ is fixed, the only uncertainty left is in $\varepsilon_i$:

$$p(z) = P(A_i < c \mid Z = z) = P\!\left(\varepsilon_i < \frac{c - \sqrt{\rho}\, z}{\sqrt{1-\rho}}\right) = \Phi\!\left(\frac{\Phi^{-1}(\text{PD}) - \sqrt{\rho}\, z}{\sqrt{1-\rho}}\right)$$

Terms: $p(z)$ is the **conditional PD**, the default probability when the economy is at $z$. The term $-\sqrt{\rho}\, z$ in the numerator raises the threshold in a bad year ($z < 0$) and makes default easier; the $\sqrt{1-\rho}$ in the denominator is the standard deviation of the remaining uncertainty, the idiosyncratic shock.

The conditional PD averages to $E[p(Z)] = \text{PD}$; it falls below PD in good years and rises above it in bad ones. For example, with PD = 2% and $\rho = 0.15$, the conditional PD in a middle year ($z = 0$) is $\Phi(-2.054/0.922) = 1.3\%$, even below the average, because the high default rates of bad years pull the average up.

### An infinitely large portfolio and its loss distribution

Given $Z$, borrowers are independent of each other, because only the independent $\varepsilon_i$ remain. So the law of large numbers works conditionally: in a portfolio of many small loans, that year's default rate is almost surely equal to $p(Z)$. All of the portfolio's uncertainty is reduced to a single variable, $Z$. The loss rate becomes

$$\ell = \text{LGD} \cdot p(Z)$$

$p(z)$ increases as $z$ decreases, so the $q$ quantile of losses corresponds to the $1-q$ quantile of the economy, $Z = \Phi^{-1}(1-q) = -\Phi^{-1}(q)$. Substituting into $p(z)$ gives the **Vasicek quantile formula**:

$$\text{VaR}_q(\ell) = \text{LGD} \cdot \Phi\!\left(\frac{\Phi^{-1}(\text{PD}) + \sqrt{\rho}\; \Phi^{-1}(q)}{\sqrt{1-\rho}}\right)$$

Terms: $q$ is the confidence level (for example 0.999); $\Phi^{-1}(q)$ is the $q$ quantile of the standard normal ($\Phi^{-1}(0.999) = 3.090$). The expression inside the brackets is the conditional PD in "a once-in-a-thousand-years bad economy".

The same logic gives the whole distribution of the default rate. If the default rate is $X = p(Z)$, the event $X \le x$ is equivalent to $Z \ge (\Phi^{-1}(\text{PD}) - \sqrt{1-\rho}\,\Phi^{-1}(x))/\sqrt{\rho}$, which yields

$$P(X \le x) = \Phi\!\left(\frac{\sqrt{1-\rho}\; \Phi^{-1}(x) - \Phi^{-1}(\text{PD})}{\sqrt{\rho}}\right)$$

This is the **Vasicek distribution**. The purple curve in the simulation is its density.

### By hand

The 99.9% loss for many loans with PD = 2%, LGD = 45% and $\rho = 0.15$:

1. $\Phi^{-1}(0.02) = -2.054$ and $\Phi^{-1}(0.999) = 3.090$.
2. Numerator: $-2.054 + \sqrt{0.15} \times 3.090 = -2.054 + 0.387 \times 3.090 = -2.054 + 1.197 = -0.857$.
3. Denominator: $\sqrt{1 - 0.15} = 0.922$; ratio $-0.857 / 0.922 = -0.929$.
4. Conditional PD: $\Phi(-0.929) = 0.176$. In a once-in-a-thousand-years bad year 17.6% of borrowers default; in an average year it is 2%.
5. Loss rate: $0.45 \times 0.176 = 7.93\%$. Expected loss is $0.02 \times 0.45 = 0.90\%$, so unexpected loss is $7.93\% - 0.90\% = 7.03\%$.

A bank holding this portfolio must therefore be prepared for almost eight times the average loss.

### Asset correlation and default correlation

The model's $\rho$ is not the same as the correlation $\rho_D$ between default indicators, and it is much larger. The probability that two borrowers default together is the average, over all states of the economy, of the probability that both default: $P(D_i = 1, D_j = 1) = E[p(Z)^2]$. This gives

$$\rho_D = \frac{E[p(Z)^2] - \text{PD}^2}{\text{PD}(1-\text{PD})}$$

Terms: $E[p(Z)^2]$ is the joint default probability and $\text{PD}^2$ the joint default probability under independence; the numerator, their difference, is the covariance. For PD = 2% and $\rho = 0.15$ the joint default probability is 0.000877 (it would be 0.0004 under independence) and $\rho_D = 0.024$. With an asset correlation of 15%, the default correlation is 2.4%. This gap has two practical consequences: estimating correlation from historical default data is very noisy (we are trying to estimate a small number), and calling a default correlation "low and negligible" is wrong; as we just saw, even 2.4% multiplies the standard deviation by five.

**In short:** the Vasicek model gives all borrowers a single common economic factor. Given the economy, borrowers are independent; the loss of a very large portfolio depends only on the state of the economy, and loss quantiles follow from a closed-form formula. The 99.9% quantile is the conditional PD in "a once-in-a-thousand-years bad economy".

## The Basel IRB capital formula

The capital rules the Basel Committee sets for banks offer two routes for credit risk. Under the **standardised approach**, each loan gets a risk weight from the regulator's table (according to the borrower's external rating or the product type). Under the **internal ratings-based approach** (IRB), the risk weight is computed by a formula from risk parameters the bank estimates itself. Under foundation IRB (F-IRB) the bank estimates only PD and uses the regulator's values for LGD and EAD; under advanced IRB (A-IRB) it estimates all three. For retail exposures there is a single IRB route in which the bank estimates all three parameters. Using IRB requires supervisory approval; in Turkey, the BDDK published its communiqué on IRB approaches in 2014.

### The formula

For corporate exposures, the capital requirement per unit of EAD is:

$$K = \left[\text{LGD} \cdot \Phi\!\left(\frac{\Phi^{-1}(\text{PD}) + \sqrt{R}\; \Phi^{-1}(0.999)}{\sqrt{1-R}}\right) - \text{PD} \cdot \text{LGD}\right] \times \frac{1 + (M - 2.5)\, b}{1 - 1.5\, b}$$

$$\text{RWA} = 12.5 \times K \times \text{EAD}, \qquad \text{Capital} = 8\% \times \text{RWA} = K \times \text{EAD}$$

Terms:

- **$K$:** the capital requirement as a share of EAD.
- **PD, LGD, EAD:** the risk parameters estimated by the bank; PD is a long-run average, LGD a downturn LGD that reflects bad times.
- **$R$:** the asset correlation set by the regulator; it is the $\rho$ of the Vasicek model.
- **$\Phi^{-1}(0.999)$:** the 99.9% confidence level.
- **$M$:** the effective maturity of the loan (years); $b$ is the slope of the maturity adjustment.
- **RWA:** risk-weighted assets. Since $12.5 = 1/0.08$, applying the minimum 8% capital ratio gives exactly $K \times \text{EAD}$ of capital. $12.5 \times K$ is called the **risk weight**.

The part inside the square brackets is exactly what we computed by hand: the Vasicek 99.9% loss quantile minus expected loss. For PD = 2%, LGD = 45% and $R = 0.15$ we found $K = 7.03\%$; without the maturity adjustment the risk weight would be $12.5 \times 7.03 = 87.9\%$.

### The logic of each piece

**Why 99.9% and one year?** This is not a result of theory but a regulatory choice: the bank should hold enough capital to survive a once-in-a-thousand-years bad outcome over one year. According to the Committee's explanatory note, the high level also includes a margin for estimation and model errors that the model does not capture.

**Why is expected loss subtracted?** With the Basel II framework of 2004, capital was designed to cover unexpected loss only; expected loss is assumed to be covered by prices and provisions. If the provisions a bank holds fall short of expected loss, the shortfall is deducted from capital, so EL is always covered somewhere.

**Correlation functions.** $R$ is not estimated by the bank; it is set by the regulator by product type:

- **Corporate:** $R = 0.12\, w + 0.24\, (1-w)$, $w = (1 - e^{-50\, \text{PD}})/(1 - e^{-50})$. For very low PD, $R \approx 0.24$; as PD rises it falls to $0.12$.
- **SME:** $0.04 \times (1 - (S-5)/45)$ is subtracted from the corporate formula, where $S$ is annual sales in million euros (bounded between 5 and 50). Smaller firms get a lower correlation.
- **Residential mortgages:** $R = 0.15$, fixed.
- **Qualifying revolving retail exposures (QRRE) such as credit cards:** $R = 0.04$, fixed.
- **Other retail:** $R = 0.03\, w + 0.16\, (1-w)$, $w = (1 - e^{-35\, \text{PD}})/(1 - e^{-35})$.

The reason correlation falls as PD rises is empirical: risky firms default mostly because of their own problems, while sound firms default only when a shock hits the whole economy. Lopez (2004) also found that correlation decreases with PD and increases with firm size. Retail exposures get lower correlations because personal events (job loss, health, divorce) matter more in individuals' defaults. Mortgages are kept relatively high at 0.15 because of house price cycles that affect all borrowers at once.

**Maturity adjustment.** $b = (0.11852 - 0.05478 \ln \text{PD})^2$. The core expression corresponds to a one-year loan: for $M = 1$ the adjustment factor is exactly 1. As maturity lengthens, the loan carries not only default risk but also the risk that the borrower is downgraded and the loan loses market value; the factor therefore increases with $M$. $b$ falls as PD rises, because most of the risk of a high-PD loan already materialises as default in the first year. For PD = 2%, $b = 0.111$; the factor is 1.20 at $M = 2.5$ and 1.53 at $M = 5$. Retail exposures have no maturity adjustment.

**The 1.06 factor.** Basel II multiplied IRB risk weights by 1.06 to keep the overall level of capital in line with the previous regime. The Basel III package the Committee finalised in 2017 removed this factor. This is why risk weights in older textbooks are 6% higher than the ones on this page.

**The final Basel III reforms.** The 2017 reform added further limits on models: a PD floor of 0.05% (0.10% for credit card customers who revolve their balance), LGD floors such as 25% for unsecured corporate loans and 50% for credit cards, a ban on A-IRB for banks and for large companies above a revenue threshold, and an output floor requiring that total RWA computed with IRB not fall below 72.5% of RWA computed with the standardised approach.

### What does the formula assume, and how are its limits overcome?

The Basel formula rests on a generalisation of the Vasicek model, Gordy's (2003) **asymptotic single risk factor** (ASRF) model. Gordy showed that for a loan's capital contribution not to depend on the other loans in the portfolio, so that each loan's capital can be computed with its own formula, two conditions are needed: the portfolio must consist of infinitely many small loans, and there must be a single systematic factor. This simplicity is the formula's strength, but its limits come from the same place:

- **Concentration risk is ignored.** In a portfolio with few large loans, idiosyncratic risk cannot be diversified either. In the simulation, a portfolio of 20 equal loans has a 99.9% loss of 11.9%, while the formula says 7.9%. *How to fix it:* additional capital for name concentration under Basel's second pillar (Pillar 2; the granularity adjustment of Gordy and Lütkebohmert 2013), large exposure limits, and simulation with the portfolio's own loans.
- **There is a single factor.** The formula treats a portfolio piled into one sector or region the same as one spread everywhere. *How to fix it:* economic capital from multi-factor portfolio models with sector and region factors (CreditMetrics, KMV-type models); Pillar 2 capital for sector concentration.
- **Normality and tail dependence.** In the Gaussian model, dependence between borrowers does not strengthen in extremely bad years; in real crises it does. *How to fix it:* t-copula models and stress tests.
- **LGD is fixed and independent of default.** In the formula only the conditional PD rises in a bad year; LGD does not change. *How to fix it:* a downturn LGD, not an average one, goes into the formula. In the Python experiment, letting LGD worsen with the economy makes the 99.9% loss more than twice that of the fixed-LGD formula.
- **Correlation is not estimated from the bank's portfolio.** The regulator's $R$ is an average calibrated on data from many countries. *How to fix it:* correlations estimated from the bank's own data and scenario analysis within the internal capital adequacy assessment (ICAAP).

**In short:** the Basel IRB formula is the Vasicek 99.9% quantile minus expected loss; the regulator sets the correlation and the maturity adjustment adds downgrade risk. Its simplicity comes from the assumptions of infinitely small loans and a single factor; concentration, sector risk and PD–LGD dependence are handled with extra capital, multi-factor models and downturn LGD.

## Where do sources disagree?

Three points stand out. The first is the definition of unexpected loss: older risk management books such as Ong (1999) and KMV's portfolio approach give UL as the standard deviation of the loss distribution; the Basel framework, Bluhm, Overbeck and Wagner (2010) and Baesens, Rösch and Scheule (2016) use the difference between a high quantile and expected loss. For right-skewed credit losses the two definitions give very different capital; when reading a source, check which one is meant.

The second is the LGD in the expected loss formula. Many introductory sources write EL = PD × LGD × EAD without stating the independence assumption. Schuermann (2004) and Altman, Resti and Sironi (2005) found a strong negative relationship between default rates and recovery rates; this is why Basel requires LGD to be a default-weighted average and a downturn value.

The third is the risk weights themselves. Tables and textbooks from the Basel II era include the 1.06 factor; the post-2017 Basel III rules do not. The Basel Committee's illustrative risk weight table (CRE99) is without the factor: in the Python section we check that our formula reproduces the table's values exactly (82.06% for PD 1%, LGD 40% and 2.5-year maturity; 64.35% for an SME with 5 million euros of turnover).

## Simulation

In the simulation you can change PD, LGD, the number of loans and the correlation to see the shape of the loss distribution, expected and unexpected loss, and when the Vasicek formula is right or wrong.

<!-- sim -->

A few things worth trying (numbers are averages over 10 simulations; PD 2%, LGD 45%, $\rho = 0.15$, confidence level 99.9%):

- **Number of loans:** the 99.9% loss averages 11.9% with 20 loans, 9.5% with 50, 8.0% with 1,000 and 7.9% with 5,000. The Vasicek formula gives 7.9%. As the number of loans grows, the simulation approaches the formula and stops there; the gap is concentration risk.
- **Correlation:** with 5,000 loans and zero correlation the 99.9% loss is 1.2% and the distribution is a narrow peak around EL. Raising the correlation to just 0.05 lifts the 99.9% loss to 3.6%, three times as much. EL does not change at all.
- **Product type:** choose "Basel credit cards (QRRE)" and set PD to 5% and LGD to 80%. EL is 4.0%, but because the correlation is 0.04, unexpected loss (7.9%) is less than twice EL. In a corporate portfolio unexpected loss is about eight times EL. The cost of a card portfolio goes mostly into price, that of a corporate portfolio mostly into capital.
- **The standard deviation from the formula and from the simulation** are very close in every setting; this checks our variance formula. The 99.9% quantile, on the other hand, rests on only the 10 worst scenarios, so it moves by a few tenths of a point from one simulation to the next.

## In Python

The code computes the four-loan worked example and the break-even rate; generates 200,000 scenarios with the one-factor model to compare loss distributions under independent and correlated defaults for three portfolio sizes and checks the variance formula; writes the Basel IRB function and verifies it against the Basel Committee's illustrative table; and finally measures how wrong the EL formula is in a portfolio where LGD worsens with the economy.

```python
import numpy as np, pandas as pd
from scipy.stats import norm
from scipy import integrate
pd.set_option("display.width", 120)
rng = np.random.default_rng(42)

# 1) Worked example: expected loss in a fictional four-loan portfolio
limit, drawn, ccf = 50_000, 20_000, 0.50
port = pd.DataFrame({
    "product": ["Personal loan", "Credit card", "SME loan", "Mortgage"],
    "PD":   [0.040, 0.060, 0.025, 0.008],
    "LGD":  [0.60, 0.80, 0.40, 0.15],
    "EAD":  [100_000, drawn + ccf * (limit - drawn), 1_500_000, 2_000_000]})
port["EL"] = port.PD * port.LGD * port.EAD
port["EL_rate"] = port.EL / port.EAD
print(port.round(4).to_string(index=False))
print(f"Portfolio EL = {port.EL.sum():,.0f} TL | total EAD = {port.EAD.sum():,.0f} TL | EL rate = {port.EL.sum()/port.EAD.sum():.4%}")

# 2) Break-even rate: risk-free return rf, expected loss rate PD x LGD
rf, PD, LGD = 0.40, 0.04, 0.60
r = (1 + rf) / (1 - PD * LGD) - 1
print(f"\nBreak-even rate = {r:.4f} | risk premium = {r - rf:.4f} | approx. PD*LGD*(1+rf) = {PD*LGD*(1+rf):.4f}")

# 3) Loss distribution: one-factor model, homogeneous portfolio (each loan EAD = 1, LGD = 45%, PD = 2%)
def sim_loss(n, pd_, rho, lgd=0.45, S=200_000):
    Z = rng.standard_normal(S)
    p = norm.cdf((norm.ppf(pd_) - np.sqrt(rho) * Z) / np.sqrt(1 - rho))
    return lgd * rng.binomial(n, p) / n          # loss rate per scenario

def vasicek_q(pd_, rho, q, lgd=0.45):
    return lgd * norm.cdf((norm.ppf(pd_) + np.sqrt(rho) * norm.ppf(q)) / np.sqrt(1 - rho))

def default_correlation(pd_, rho):
    f = lambda z: norm.cdf((norm.ppf(pd_) - np.sqrt(rho) * z) / np.sqrt(1 - rho))**2 * norm.pdf(z)
    joint = integrate.quad(f, -12, 12)[0]          # P(two loans default together)
    return joint, (joint - pd_**2) / (pd_ * (1 - pd_))

rows = []
for n in [50, 1000, 10_000]:
    for rho in [0.0, 0.15]:
        L = sim_loss(n, 0.02, rho)
        _, rD = default_correlation(0.02, rho) if rho > 0 else (0, 0.0)
        sd_formula = 0.45 * np.sqrt(0.02 * 0.98 * (rD + (1 - rD) / n))
        rows.append(dict(n=n, rho=rho, EL=L.mean(), std_sim=L.std(), std_formula=sd_formula,
                        VaR999=np.quantile(L, 0.999), UL999=np.quantile(L, 0.999) - L.mean(),
                        vasicek_VaR999=vasicek_q(0.02, rho, 0.999)))
print("\n", pd.DataFrame(rows).round(5).to_string(index=False))
joint, rD = default_correlation(0.02, 0.15)
print(f"Asset correlation 0.15 -> joint default probability {joint:.6f} (independent: {0.02**2:.6f}), default correlation {rD:.4f}")

# 4) Basel IRB capital function (CRE31, without the 1.06 factor)
def R_corporate(pd_, S=None):
    w = (1 - np.exp(-50 * pd_)) / (1 - np.exp(-50))
    R = 0.12 * w + 0.24 * (1 - w)
    if S is not None:                                 # SME firm-size adjustment, S in million euros
        R -= 0.04 * (1 - (min(max(S, 5), 50) - 5) / 45)
    return R
def R_other_retail(pd_):
    w = (1 - np.exp(-35 * pd_)) / (1 - np.exp(-35))
    return 0.03 * w + 0.16 * (1 - w)
def K(pd_, lgd, R, M=None):
    k = lgd * (norm.cdf((norm.ppf(pd_) + np.sqrt(R) * norm.ppf(0.999)) / np.sqrt(1 - R)) - pd_)
    if M is not None:
        b = (0.11852 - 0.05478 * np.log(pd_))**2
        k *= (1 + (M - 2.5) * b) / (1 - 1.5 * b)
    return k

print(f"\nCheck, corporate PD 1%, LGD 40%, M 2.5: RW = {12.5*K(0.01,0.40,R_corporate(0.01),2.5):.2%} (BCBS CRE99 table: 82.06%)")
print(f"Check, SME (turnover 5 million euros), same parameters: RW = {12.5*K(0.01,0.40,R_corporate(0.01,5),2.5):.2%} (table: 64.35%)")
tab = []
for p in [0.0005, 0.002, 0.01, 0.03, 0.10, 0.20]:
    kk = K(p, 0.45, R_corporate(p), 2.5); kk2 = K(p, 0.45, 0.15); kk3 = K(p, 0.45, 0.04); kk4 = K(p, 0.45, R_other_retail(p))
    tab.append(dict(PD=p, R_corp=R_corporate(p), K_corp=kk, RW_corp=12.5*kk, K_mortg=kk2, K_QRRE=kk3, K_other=kk4,
                    EL=p*0.45, K_over_EL=kk/(p*0.45)))
print(pd.DataFrame(tab).round(4).to_string(index=False))

# 5) If default and LGD move together, how wrong is EL = PD x LGD x EAD?
S, n = 20_000, 2_000
Z = rng.standard_normal(S)
p_z = norm.cdf((norm.ppf(0.03) - np.sqrt(0.15) * Z) / np.sqrt(1 - 0.15))
lgd_z = norm.cdf(norm.ppf(0.40) - 0.5 * Z)         # LGD rises in a bad economy (low Z)
loss = rng.binomial(n, p_z) / n * lgd_z
print(f"\nPD = {p_z.mean():.4f}, mean LGD (per loan) = {lgd_z.mean():.4f}, PD x mean LGD = {p_z.mean()*lgd_z.mean():.5f}")
print(f"True EL = {loss.mean():.5f} | mean LGD of defaulted loans = {(p_z*lgd_z).mean()/p_z.mean():.4f}")
print(f"99.9% loss ignoring the correlation = {vasicek_q(0.03,0.15,0.999,lgd_z.mean()):.4f} | simulated 99.9% = {np.quantile(loss,0.999):.4f}")
```

Output:

```text
      product    PD  LGD       EAD      EL  EL_rate
Personal loan 0.040 0.60  100000.0  2400.0   0.0240
  Credit card 0.060 0.80   35000.0  1680.0   0.0480
     SME loan 0.025 0.40 1500000.0 15000.0   0.0100
     Mortgage 0.008 0.15 2000000.0  2400.0   0.0012
Portfolio EL = 21,480 TL | total EAD = 3,635,000 TL | EL rate = 0.5909%

Break-even rate = 0.4344 | risk premium = 0.0344 | approx. PD*LGD*(1+rf) = 0.0336

     n  rho      EL  std_sim  std_formula  VaR999   UL999  vasicek_VaR999
   50 0.00 0.00899  0.00888      0.00891 0.04500 0.03601         0.00900
   50 0.15 0.00906  0.01321      0.01319 0.09900 0.08994         0.07935
 1000 0.00 0.00900  0.00199      0.00199 0.01575 0.00675         0.00900
 1000 0.15 0.00896  0.00998      0.01002 0.07875 0.06979         0.07935
10000 0.00 0.00900  0.00063      0.00063 0.01098 0.00198         0.00900
10000 0.15 0.00900  0.00979      0.00985 0.07803 0.06903         0.07935
Asset correlation 0.15 -> joint default probability 0.000877 (independent: 0.000400), default correlation 0.0243

Check, corporate PD 1%, LGD 40%, M 2.5: RW = 82.06% (BCBS CRE99 table: 82.06%)
Check, SME (turnover 5 million euros), same parameters: RW = 64.35% (table: 64.35%)
    PD  R_corp  K_corp  RW_corp  K_mortg  K_QRRE  K_other     EL  K_over_EL
0.0005  0.2370  0.0157   0.1965   0.0050  0.0012   0.0053 0.0002    69.8708
0.0020  0.2286  0.0351   0.4389   0.0144  0.0038   0.0146 0.0009    39.0173
0.0100  0.1928  0.0739   0.9232   0.0451  0.0138   0.0366 0.0045    16.4119
0.0300  0.1468  0.1028   1.2844   0.0896  0.0309   0.0502 0.0135     7.6111
0.1000  0.1208  0.1545   1.9309   0.1635  0.0671   0.0604 0.0450     3.4327
0.2000  0.1200  0.1906   2.3823   0.2025  0.0944   0.0802 0.0900     2.1176

PD = 0.0301, mean LGD (per loan) = 0.4109, PD x mean LGD = 0.01236
True EL = 0.01706 | mean LGD of defaulted loans = 0.5672
99.9% loss ignoring the correlation = 0.0941 | simulated 99.9% = 0.2133
```

The tables show the following. Without correlation, raising the number of loans from 50 to 10,000 lowers the 99.9% loss from 4.5% to 1.1%; diversification works. With $\rho = 0.15$ the same increase lowers it only from 9.9% to 7.8%, and it cannot go below the Vasicek value of 7.9%. The simulated standard deviations match the formula to the third decimal.

Two patterns stand out in the Basel table. Capital increases with PD, but more and more slowly: while PD rises 400-fold (from 0.05% to 20%), corporate $K$ rises only 12-fold. The ratio of capital to expected loss is 70 at PD 0.05% and 2 at PD 20%. The cost of a low-risk loan is almost entirely the cost of capital; that of a high-risk loan is expected loss. Looking only at EL in pricing makes low-risk loans look expensive and high-risk loans cheap.

In the last experiment LGD rises in bad years. The average LGD per loan is 41%, but the average LGD of defaulted loans is 57%, because defaults cluster precisely in the years when LGD is high. PD × average LGD gives 1.24%, while the true expected loss is 1.71%; the formula understates EL by 28%. The gap is larger for the 99.9% loss: Vasicek with fixed LGD gives 9.4%, the simulation 21.3%. This shows why downturn LGD is mandatory.

**In short:** correlation sets the limit of diversification, the Basel formula reproduces the regulator's illustrative table exactly, and when PD and LGD move together both expected and unexpected loss are larger than the formula says.

## Common problems and how to fix them

- **Ranking risk by PD.** The product with the highest PD is often not the largest source of loss; amount and collateral change the ranking. *Fix:* compare products and customers by EL amount and capital consumption.
- **Treating today's balance as EAD for limit products.** A customer in trouble draws down the limit; EAD is larger than the balance. *Fix:* add the unused limit to EAD through the CCF; estimate the CCF from data on defaulted accounts.
- **Estimating PD, LGD and EAD with different definitions of default.** Multiplying a PD estimated with 60 days by an LGD estimated with 90 days gives an inconsistent EL. *Fix:* set one definition of default and use it in all models.
- **Using the average LGD of all loans.** Because default and LGD move together, EL and tail losses come out too low. *Fix:* a default-weighted LGD estimated from defaulted loans; a downturn LGD for capital.
- **Measuring unexpected loss with a normal distribution.** Credit losses are right-skewed; "mean + 3 standard deviations" underestimates the tail. *Fix:* the Vasicek quantile, or a quantile of the loss distribution obtained by simulation.
- **Trusting the Basel formula for small portfolios.** The formula assumes infinitely small loans; for a portfolio with a few large loans it understates capital. *Fix:* Monte Carlo simulation with the portfolio's own loans, a granularity adjustment and large exposure limits.
- **Taking risk weights from old sources as current.** Basel II tables include the 1.06 factor and a PD floor of 0.03%. *Fix:* the current Basel III (CRE31) formulas and the local regulator's rules.
- **Ignoring default correlation because it is small.** Even a default correlation of 2–3% stretches the tail of the loss distribution several times. *Fix:* model correlation through asset correlation and check the result with scenarios and stress tests.

## Test yourself

<details><summary>1. A company credit line has a limit of 200,000 TL, of which 120,000 TL is drawn. CCF is 60%, PD 3%, LGD 50%. What are the EAD and the expected loss?</summary>

EAD = 120,000 + 0.60 × (200,000 − 120,000) = 120,000 + 48,000 = 168,000 TL. EL = 0.03 × 0.50 × 168,000 = 2,520 TL. Computed with today's balance, EL would have been 1,800 TL.
</details>

<details><summary>2. Two portfolios have the same expected loss: one is 10 large loans, the other 10,000 small loans of the same total amount. Which needs more capital?</summary>

The portfolio of 10 large loans. Expected loss is the same, but with few loans idiosyncratic risk cannot be diversified; a single large default makes losses jump and the tail of the loss distribution gets longer. The Basel formula does not see this difference because it assumes infinitely small loans; the gap is covered by concentration capital under Pillar 2.
</details>

<details><summary>3. Why is PD × LGD subtracted from the Vasicek quantile in the Basel formula?</summary>

PD × LGD is expected loss, which is assumed to be reflected in prices and provisions. Capital is meant only for unexpected loss, the part of a bad year's loss above expected loss. If provisions fall short of EL, the shortfall is deducted from capital.
</details>

<details><summary>4. What capital would the Basel formula give if the asset correlation were zero? Is that right?</summary>

With $\rho = 0$ the conditional PD is $\Phi(\Phi^{-1}(\text{PD})) = \text{PD}$, so $K = \text{LGD} \cdot \text{PD} - \text{PD} \cdot \text{LGD} = 0$. This is right for an infinitely large portfolio with independent defaults, because the loss is then exactly EL. Real portfolios are neither infinitely large nor independent, which is why zero correlation is not used for any product class.
</details>

<details><summary>5. With PD = 1% and ρ = 0.12, what is the conditional PD at the 99.9% confidence level, approximately?</summary>

$\Phi^{-1}(0.01) = -2.326$; $\sqrt{0.12} \times 3.090 = 1.070$; numerator $-1.256$; denominator $\sqrt{0.88} = 0.938$; ratio $-1.339$; $\Phi(-1.339) \approx 0.090$. In a once-in-a-thousand-years bad year about 9% of borrowers default, nine times a normal year.
</details>

<details><summary>6. A bank's model uses the average LGD of all loans. If collateral values fall in crisis years, in which direction is its expected loss estimate biased?</summary>

Downwards. Defaults cluster in the bad years when collateral values fall, so the LGD of defaulted loans is higher than the average over all loans. The correct EL uses the LGD of defaulted loans; capital uses a downturn LGD.
</details>

<details><summary>7. With a 40% funding cost, a bank lends personal loans with PD 4% and LGD 60% at 41% interest. Does it make a profit on average?</summary>

No. The break-even rate is $1.40/(1 - 0.04 \times 0.60) - 1 = 43.4\%$. A rate of 41% does not cover expected loss, and operating costs and the cost of capital have not even been added yet.
</details>

<details><summary>8. Why does the maturity adjustment increase with maturity, and why is it stronger for low-PD loans?</summary>

In a long-term loan, even without default within a year, the borrower can be downgraded and the loan loses value; this risk grows with maturity. For a low-PD loan most of the risk comes from such downgrades, because the probability of default within a year is very small; for a high-PD loan most of the risk already materialises as default in the first year. This is why $b$ shrinks as PD rises.
</details>

## References

- Basel Committee on Banking Supervision (2005), *An Explanatory Note on the Basel II IRB Risk Weight Functions*; Basel Framework CRE31 (risk weight functions) and CRE99 (illustrative risk weights).
- Basel Committee on Banking Supervision (2017), *Basel III: Finalising post-crisis reforms*.
- Vasicek, O. (2002), "The distribution of loan portfolio value", *Risk*, 15(12).
- Merton, R. C. (1974), "On the pricing of corporate debt: the risk structure of interest rates", *Journal of Finance*.
- Gordy, M. B. (2003), "A risk-factor model foundation for ratings-based bank capital rules", *Journal of Financial Intermediation*.
- Gordy, M. B. and Lütkebohmert, E. (2013), "Granularity adjustment for regulatory capital assessment", *International Journal of Central Banking*.
- Lopez, J. A. (2004), "The empirical relationship between average asset correlation, firm probability of default, and asset size", *Journal of Financial Intermediation*.
- Schuermann, T. (2004), "What do we know about loss given default?", Wharton Financial Institutions Center.
- Altman, E., Resti, A. and Sironi, A. (2005), *Recovery Risk*, Risk Books.
- Bluhm, C., Overbeck, L. and Wagner, C. (2010), *Introduction to Credit Risk Modeling*, 2nd edition, CRC Press.
- Baesens, B., Rösch, D. and Scheule, H. (2016), *Credit Risk Analytics*, Wiley.
- Ong, M. K. (1999), *Internal Credit Risk Models*, Risk Books.
- EBA (2016), *Guidelines on the application of the definition of default* (EBA/GL/2016/07).

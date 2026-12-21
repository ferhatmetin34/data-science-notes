## Why does this topic exist?

A gym owner spends an average of 800 TL on Instagram ads for every new member. Is that a lot or a little? The answer depends on how much profit a member will leave at the gym over their whole membership. If a member leaves 150 TL of profit a month and stays for 3 months on average before leaving, the 800 TL ad loses money; if they stay 2 years on average, it's a good investment. This is the question **customer lifetime value (CLV)** answers: the **present value of the future profit** a customer will leave over their relationship with the company.

CLV is used for three kinds of decisions. First, the **acquisition budget**: the CLV of customers coming from a channel is the ceiling on what can be spent per customer in that channel (customer acquisition cost, CAC). Second, **retention priority**: when deciding which of two customers about to leave gets a campaign, the one who would take away more value if lost comes first. Third, **the value of the customer base**: the total CLV of a company's customers is a large part of the company's value; this calculation is done when subscription businesses are bought.

[RFM](#rfm) summarises a customer's **past**; CLV predicts their **future**. This page moves in three steps: first the simple formula for businesses where we see when a customer leaves, then the BG/NBD model for businesses where leaving is invisible, and finally the Gamma-Gamma model, which predicts basket size.

> **In real life:** an online bookshop compares two channels for a new-customer campaign. Customers from search ads cost more (180 TL per customer), those from a coupon site are cheap (60 TL). But a year later most of the coupon-site customers never bought again; their predicted 12-month CLV is 45 TL, against 260 TL for the search-ad customers. The cheap channel is actually losing money.

**In short:** CLV is the present value of the profit a customer will leave in the future; it's used to set the acquisition budget, retention priorities and the value of the customer base.

## Two different worlds: contractual and non-contractual relationships

How we compute CLV depends on whether we can see the customer leave. Fader and Hardie's widely used classification looks at two questions.

**Contractual or non-contractual?** On a streaming platform or a mobile line, a leaving customer cancels their subscription; leaving is **visible**. In a café, an e-commerce site or a bookshop, the customer doesn't say "I won't come any more", they just stop coming. Has someone who hasn't come for three months left, or are they on a long holiday? Leaving is **invisible**; we can only predict it.

**Is the purchase opportunity continuous or at set moments?** You can buy from an e-commerce site at any moment (continuous); you can register for an annual conference only once a year (discrete).

| | Continuous purchase opportunity | Purchases at set moments |
|---|---|---|
| **Contractual** (leaving visible) | Credit card, mobile add-on packs | Streaming subscription, annual insurance policy |
| **Non-contractual** (leaving invisible) | E-commerce, café, grocery | Annual festival, back-to-school stationery |

Contractual businesses use the simple formula and its refinements. Non-contractual businesses need models such as BG/NBD and Pareto/NBD, which answer "is the customer still active?" with a probability.

**In short:** if we can see the customer leave (subscriptions), simple retention formulas are used; if we can't (retail), we need probability models that predict leaving.

## The simple formula: margin, retention and discounting

Take the simplest case: a music streaming platform. Every subscriber leaves $m$ TL of profit a month, and at the end of each month a share $r$ of subscribers stays while a share $1 - r$ cancels. The probability that a customer is still subscribed in month $t$ is $r^t$: $r$ at the end of the first month, $r \cdot r$ at the end of the second, and so on. To account for 1 TL today being worth more than 1 TL in the future, we bring each month's profit back to today with a discount rate ($d$). Adding up the expected profit of all months:

$$\text{CLV} = \sum_{t=1}^{\infty} \frac{m \, r^t}{(1+d)^t} = \frac{m \, r}{1 + d - r}$$

**Terms:**
- $m$: the **profit margin** one customer leaves in one period (here one month), in TL. It's profit, not revenue: like the 60 TL left from a 100 TL subscription after content and payment costs. In the example $m = 60$.
- $r$: the **retention rate**, the probability that someone who is a customer at the start of a period is still a customer at its end; between 0 and 1. In the example $r = 0.90$, so 10% of subscribers leave each month.
- $d$: the per-period **discount rate**; it reflects the time value of money and risk, usually derived from the company's cost of capital. In the example a monthly $d = 0.01$ (about 12.7% a year).
- $t$: the period number (month). $r^t$ is the probability the customer is still here in month $t$; dividing by $(1+d)^t$ turns money $t$ months from now into today's money.
- The closed form on the right is the sum of a geometric series whose terms shrink by a factor $r/(1+d)$.

**Hand example.** For $m = 60$, $r = 0.90$, $d = 0.01$:

$$\text{CLV} = \frac{60 \times 0.90}{1.01 - 0.90} = \frac{54}{0.11} \approx 490.9 \text{ TL}$$

Over their expected lifetime this subscriber leaves about 491 TL of profit in today's money. If acquiring a subscriber costs 550 TL, this channel loses money. The **expected customer lifetime** is $1/(1-r) = 1/0.10 = 10$ months; and about 75% of CLV is earned in the first 12 months, because $1 - (0.90/1.01)^{12} \approx 0.75$.

**The power of retention.** Keep $m$ and $d$ and change $r$: with $r = 0.80$ CLV is $48/0.21 \approx 229$ TL, with $r = 0.90$ it's 491 TL, with $r = 0.95$ it's $57/0.06 = 950$ TL. Raising retention by 5 points nearly doubles the value. This is why retention campaigns get so much attention.

**A small difference between sources.** Gupta and Lehmann's widely used formula is the one above and assumes the first margin is earned at the **end** of the first month, if the customer stays. Some sources instead assume the first margin is collected the moment the customer is acquired; the series then gets a $t = 0$ term and the formula becomes $m(1+d)/(1+d-r)$. In our example that gives 551 TL instead of 491. Both are correct; what matters is choosing the one that fits the company's payment pattern and comparing it with CAC under the same definition. For a subscription paid upfront, the second form is more realistic.

**In short:** the simple CLV formula is the discounted sum of the margin earned from the customers who stay each month; small gains in retention increase the value a lot.

## The "average customer" trap

The simple formula assumes everyone leaves with the same $r$. In reality customers differ: some are very loyal, some leave after the first month. Ignoring this difference makes CLV systematically **too low**.

Let's see it with an example: half the subscribers stay each month with 95% probability (the loyal ones), half with 60% (the undecided ones). The retention rate observed at the end of the first month is $0.5 \times 0.95 + 0.5 \times 0.60 = 0.775$. Putting this average into the simple formula gives a CLV of $60 \times 0.775 / (1.01 - 0.775) \approx 198$ TL. But if we compute the two groups' CLVs separately and average them: loyal $60 \times 0.95/0.06 = 950$ TL, undecided $60 \times 0.60/0.41 \approx 88$ TL, average **519 TL**. The true value is two and a half times what the average-customer assumption gives.

You can see the trace of this in the data too: **observed retention rises over time**. In the mix above, the month-1 rate is 0.775, month 2 0.815, month 3 0.85, month 4 0.88, month 6 0.918. That doesn't mean customers become more loyal over time; the ones who leave easily go early, and those left are the ones who were loyal all along. This is called **survivorship** or the **sorting effect**. It's also one reason curves flatten over time in [cohort analysis](#cohort).

**How to solve it?** There are three ways. First, compute CLV **by segment or cohort** and add up, rather than with one average (for example by channel, plan type or first-month usage intensity). Second, use the **shifted Beta-Geometric (sBG)** model, which models differences between customers directly: in this model proposed by Fader and Hardie, each customer has their own probability of leaving, and these probabilities follow a Beta distribution across customers; it produces much better long-term forecasts from a few months of retention data. Third, build a [churn model](#churn) or a [survival analysis](#survival) that predicts the probability of leaving from customer features, and give each customer their own $r$.

**In short:** ignoring differences between customers and using a single average retention rate seriously underestimates CLV; computing by segment, the sBG model or churn models solve this problem.

## The problem in non-contractual businesses: leaving is invisible

Look at two customers of a bookshop. Both made their first purchase 40 weeks ago and have come back 6 more times since. Ayşe's last purchase was 2 weeks ago; Burak's was 28 weeks ago. Which one is still our customer? Our intuition says Ayşe. But has Burak definitely left? What if he's someone who comes twice a year rather than once a month?

A common practice is to set a fixed rule such as "a customer who hasn't bought for 90 days has left". This rule is arbitrary and treats everyone the same: a 90-day silence is very worrying for a customer who comes every week, and ordinary for one who comes twice a year. What we need is a model that **reads frequency and last purchase time together** and gives each customer a "probability of still being active". BG/NBD does exactly this and needs only three numbers:

- $x$: the number of **repeat purchases**; the first purchase isn't counted. For Ayşe and Burak, $x = 6$.
- $t_x$: the **time of the last purchase**, measured from the first purchase. 38 weeks for Ayşe, 12 weeks for Burak.
- $T$: the customer's **age**, the time from the first purchase to today. 40 weeks for both.

**A notation warning.** These three look a lot like RFM's R and F but aren't exactly the same. RFM recency is "days since the last purchase", that is $T - t_x$; in the BG/NBD literature and the `lifetimes` library, the word "recency" is used for $t_x$, the time from the first purchase to the last. Ayşe's RFM recency is 2 weeks, her `lifetimes` recency 38 weeks. Frequency, too, is the total number of purchases in RFM but the number of repeat purchases here (6, not 7). This difference is a common mistake when writing code.

**In short:** in non-contractual businesses leaving is invisible; fixed "X days" rules are arbitrary, whereas BG/NBD computes the probability of being active from the number of repeat purchases, the last purchase time and the customer's age.

## The BG/NBD model: a story in four assumptions

The BG/NBD (Beta-Geometric / Negative Binomial Distribution) model proposed by Fader, Hardie and Lee in 2005 describes customer behaviour with four simple assumptions. First the story in plain sentences, then the mathematical counterpart of each piece.

1. **While active, they buy at random.** An active customer buys at their own pace; Ayşe about 0.15 times a week, Burak 0.5 times, say. The times between purchases are random. Mathematically, the number of purchases follows a [Poisson distribution](#kesikli-dagilim) with mean $\lambda t$; $\lambda$ is the customer's weekly purchase rate.
2. **Everyone's pace is different.** $\lambda$ varies from customer to customer, and this variation follows a [Gamma distribution](#surekli-dagilim). Gamma's two parameters are $r$ and $\alpha$; the average rate is $r/\alpha$.
3. **After every purchase, there's a chance they never come back.** Right after each purchase the customer "leaves for good" with probability $p$ and never comes again. It's like rolling a die once after every purchase. The number of purchases before leaving follows a geometric distribution.
4. **Everyone's tendency to leave is different.** $p$ also varies between customers and follows a Beta distribution with parameters $a$ and $b$; the average probability of leaving is $a/(a+b)$.

Finally, the rate $\lambda$ and the probability of leaving $p$ are assumed to be **independent**. The model estimates the four parameters ($r, \alpha, a, b$) by maximum likelihood from all customers' $(x, t_x, T)$ values.

**Terms:**
- $\lambda$: an active customer's expected number of purchases per unit of time (here per week); greater than 0. Could be 0.15 a week for someone like Ayşe.
- $r$ and $\alpha$: the Gamma parameters setting how rates are spread across customers. Average rate $r/\alpha$; in our example $r = 0.5$, $\alpha = 8$ weeks, so the average active customer buys $0.0625$ times a week (about once every 16 weeks). A small $r$ means large differences in pace between customers.
- $p$: the probability of leaving for good right after a purchase; between 0 and 1.
- $a$ and $b$: the Beta parameters setting how leaving probabilities are spread across customers. Average probability of leaving $a/(a+b)$; in our example $a = 0.6$, $b = 2.5$, so the average customer leaves with about 19% probability after each purchase.
- $x$, $t_x$, $T$: the three numbers per customer defined above, coming from the data.

### Still active? P(alive)

The model's most used output is the probability that a customer is still active today:

$$P(\text{active} \mid x, t_x, T) = \frac{1}{1 + \dfrac{a}{b + x - 1}\left(\dfrac{\alpha + T}{\alpha + t_x}\right)^{r + x}} \qquad (x > 0)$$

**Terms:**
- $\dfrac{a}{b+x-1}$: the prior weight towards "having left after the last purchase". It shrinks as $x$ grows: a customer who has come back many times has a low tendency to leave.
- $\dfrac{\alpha+T}{\alpha+t_x}$: measures how long the silent period since the last purchase is. It's 1 if $t_x = T$ (the customer came today) and grows as the silence lengthens.
- The exponent $r + x$: sets how "suspicious" the silence is. For a customer with many purchases (large $x$) the exponent is large, and the same silence raises the alarm much faster.
- As the whole denominator grows, the probability falls. For $x = 0$ the model gives 1; we discuss below why this is a problem.

**Hand example.** Parameters $r = 0.5$, $\alpha = 8$, $a = 0.6$, $b = 2.5$. For both customers the prior weight is $0.6/(2.5 + 6 - 1) = 0.6/7.5 = 0.08$ and the exponent is $0.5 + 6 = 6.5$.

- **Ayşe** ($t_x = 38$, $T = 40$): ratio $(8+40)/(8+38) = 48/46 \approx 1.0435$; $1.0435^{6.5} \approx 1.319$. Denominator $1 + 0.08 \times 1.319 \approx 1.106$; $P(\text{active}) \approx 0.905$.
- **Burak** ($t_x = 12$, $T = 40$): ratio $48/20 = 2.4$; $2.4^{6.5} \approx 296$. Denominator $1 + 0.08 \times 296 \approx 24.7$; $P(\text{active}) \approx 0.041$.

Of two customers with the same number of purchases, Ayşe is still active with 90.5% probability, Burak with only 4%. Burak's pace was about once every 2 weeks (6 repeats in 12 weeks), so his 28-week silence is very suspicious.

### How many purchases in the future?

The model's second output is the expected number of purchases in the next $t$ periods. Its formula contains a hypergeometric function, so it isn't computed by hand; libraries such as `lifetimes` or PyMC-Marketing compute it. The logic is simple: **expected purchases if the customer is active × probability of being active**, updated to the customer's own pace. The table below shows the values for five customers; all were computed separately with our own formula and with `lifetimes`, and compared.

| Customer | $x$ | $t_x$ (weeks) | $T$ (weeks) | Silent period | $P(\text{active})$ | Expected purchases in the next 12 weeks |
|---|---|---|---|---|---|---|
| Ayşe | 6 | 38 | 40 | 2 | 0.905 | 1.39 |
| Burak | 6 | 12 | 40 | 28 | 0.041 | 0.06 |
| Cem | 0 | 0 | 40 | 40 | 1.000 | 0.12 |
| Deniz | 1 | 30 | 40 | 10 | 0.746 | 0.27 |
| Elif | 1 | 2 | 40 | 38 | 0.284 | 0.10 |

Notice Cem: he hasn't come back once in 40 weeks, yet the model counts him as 100% active and expects more purchases from him than from Elif. This is a known weakness of BG/NBD; we'll return to it in the "problems and solutions" section.

**In short:** BG/NBD assumes that while active a customer buys at a Poisson pace and that after each purchase they leave for good with some probability; pace and tendency to leave vary between customers. Its outputs are the probability of still being active and the expected number of future purchases.

## The Gamma-Gamma model: how big will the basket be?

BG/NBD tells us **how many times** a customer will buy, but not **how much** they'll spend. For that, Fader, Hardie and Lee's Gamma-Gamma model is used. The story: every customer has their own "typical basket" size, and their individual orders fluctuate around it. Typical baskets also vary between customers. The model predicts a customer's future average basket somewhere **between their own observed average and the average of all customers**:

$$E[M \mid x, \bar m] = w \cdot \bar m + (1 - w)\cdot \frac{p\,\gamma}{q - 1}, \qquad w = \frac{p\,x}{p\,x + q - 1}$$

**Terms:**
- $\bar m$: the average of the customer's observed repeat orders (TL). Gamma-Gamma usually leaves out the first order, because the first order is often discounted or different.
- $x$: the number of repeat purchases; how many orders the average rests on.
- $p$: sets how much a customer's orders fluctuate around their own typical value; a large $p$ means consistent orders.
- $q$ and $\gamma$: set how typical baskets are spread across customers. $p\gamma/(q-1)$ is **the average basket of all customers**. In our example $p = 6$, $q = 4$, $\gamma = 125$, average $6 \times 125/3 = 250$ TL.
- $w$: the **weight** on the customer's own average, between 0 and 1. It's small for a customer with few orders (their own average isn't very trustworthy) and approaches 1 as the number of orders grows.

This structure is the same idea as **shrinkage** in [Bayesian inference](#bayes-cikarim). Saying "their typical basket is 600 TL" about a customer with a single 600 TL order would be hasty; maybe that one order was a gift purchase. The model pulls this customer towards the overall average.

**Hand example.** $p = 6$, $q = 4$, $\gamma = 125$:

- A customer with one repeat order averaging 600 TL: $w = 6/(6 + 3) = 0.667$; $E[M] = 0.667 \times 600 + 0.333 \times 250 \approx 483$ TL.
- A customer with ten repeat orders, again averaging 600 TL: $w = 60/63 = 0.952$; $E[M] \approx 583$ TL. Their own average is now trusted much more.
- A customer with three repeat orders averaging 150 TL: $w = 18/21 = 0.857$; $E[M] \approx 164$ TL; pulled up a little towards the overall average.

An important assumption of the model is that **basket size is independent of purchase frequency**. If frequent customers systematically come with small baskets (say a grocery customer who buys milk every day), this assumption breaks. So before building the model you check the correlation between the number of repeat purchases and the average basket; it should be close to zero.

**In short:** Gamma-Gamma predicts a customer's future average basket as a weighted average of their own average and the overall average; predictions for customers with few orders are pulled towards the overall average.

## Putting the pieces together: CLV per customer

In a non-contractual business, CLV is the discounted sum, over future periods, of expected purchases times the expected basket times the profit margin:

$$\text{CLV}_i = \sum_{k=1}^{K} \frac{\text{margin rate} \times E[\text{purchases}_{i,k}] \times E[M_i]}{(1+d)^k}$$

**Terms:**
- $E[\text{purchases}_{i,k}]$: customer $i$'s expected number of purchases in period $k$ (say month $k$); from BG/NBD.
- $E[M_i]$: the customer's expected average basket; from Gamma-Gamma.
- Margin rate: the share of revenue left as profit; 30% for the bookshop, say.
- $K$: the forecast horizon (12 months, 36 months, etc.). In non-contractual businesses the horizon is usually kept limited, because distant forecasts are uncertain.
- $d$: the per-period discount rate.

**Hand example.** Let Ayşe's repeat orders average 300 TL. With Gamma-Gamma, $w = 36/39 \approx 0.923$ and $E[M] = 6(125 + 6 \times 300)/39 \approx 296$ TL. BG/NBD expects 1.39 purchases in the next 12 weeks. Expected revenue $1.39 \times 296 \approx 411$ TL; at a 30% margin the expected profit is about **123 TL**. Over such a short horizon discounting has an effect of around 1.5%, so we ignored it in the hand calculation. The same calculation for Burak gives $0.06 \times 296 \times 0.30 \approx 5$ TL: two customers with the same number of purchases differ about 22-fold in future value.

**In short:** CLV per customer is found by multiplying BG/NBD's expected purchases, Gamma-Gamma's expected basket and the profit margin, and discounting to today.

## Simulation: try the three pieces yourself

<!-- sim -->

**How to read the charts.** Pick one of the three pieces from the view menu.

*In the simple-formula view*, the horizontal axis is the month and the vertical axis is that month's expected contribution in today's money (TL). The sum of the blue bars is the CLV. When the $s$ slider is above zero, half the customers stay at rate $r + s$ and half at $r - s$; the dashed red line shows the contributions you would compute if everyone were given the average $r$. For the "average customer" example on this page, set $r = 0.775$, $s = 0.175$: the boxes show 519 TL against 198 TL, and observed retention rising from 0.775 to 0.948.

*In the BG/NBD view*, the strip at the top is the customer's history: the grey dot is the first purchase, the blue dots are repeat purchases, and the orange area is the silent period from the last purchase to today. In the chart below, the horizontal axis is the length of the silent period (weeks) and the vertical axis is the probability of still being active. The blue curve is for the chosen $x$, the dashed purple curve for a frequent customer ($x = 15$), the dashed grey curve for a rare customer ($x = 1$); the red dot is today's customer. The default settings are Ayşe; raise the silent period to 28 weeks to see Burak.

*In the Gamma-Gamma view*, the horizontal axis is the number of repeat purchases and the vertical axis is the expected average basket. The dashed green line is the average of all customers (250 TL), the dashed orange line the customer's own average, the blue curve the model's prediction; the prediction slides from green towards orange as the number of orders grows.

## Is the model good? The holdout check

Because CLV models predict the future, their accuracy can only be measured by looking at the future. The standard method is the **calibration/holdout split**: the model is built on the first part of the data (say the first 52 weeks), and its predictions are compared with what actually happened in the next part (26 weeks). This is the same logic as [time series backtesting](#ts-backtest); no random split is made, because information from the future would leak into the past.

In the Python example below, BG/NBD was built in the calibration period for a synthetic online bookshop with 3,000 customers, and the repeat purchases in the 26-week holdout were predicted. Grouping customers by their number of repeat purchases in calibration:

| $x$ in calibration | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7+ |
|---|---|---|---|---|---|---|---|---|
| Predicted (mean) | 0.20 | 0.39 | 0.64 | 0.89 | 1.27 | 1.60 | 2.15 | 3.24 |
| Actual (mean) | 0.11 | 0.34 | 0.68 | 0.86 | 1.30 | 1.68 | 2.22 | 3.71 |

In total 1,842 purchases were predicted and 1,779 happened (3.5% over). Prediction is very good in the middle groups; but for customers who never came back ($x = 0$) the model predicts almost twice as much, and for the most frequent ones it's a little low. A table like this shows that a small total error doesn't mean the model is good everywhere.

**In short:** CLV models should be tested on a holdout period split by time, broken down into customer groups; the total prediction being right isn't enough on its own.

## Using CLV in decisions

**Acquisition budget.** The average CLV of customers from a channel is the ceiling on the amount that can be spent per customer in that channel. For this comparison CLV and CAC must be computed with the same definition (profit or revenue, discounted or not).

**Who gets priority?** In the Python example, the 10% of customers with the highest predicted CLV make up **62%** of the total predicted 12-month value. Customers in this group have on average 9.4 repeat purchases, a 79% probability of being active and an expected basket of 341 TL. In retention campaigns, high-value customers whose probability of being active has started to fall are the top-priority group: they would take a lot of value with them, and they can still be won back.

**Together with RFM.** [RFM segments](#rfm) split customers into understandable groups, and CLV gives each customer's monetary importance. The two can be used together: for example, sorting the "Can't lose" segment by CLV and starting the campaign budget with the most valuable.

**Measuring the effect.** CLV tells you who is valuable, but not whose behaviour a campaign will change. The real effect of campaigns is measured with a control group ([A/B test](#ab-testi)), and who will be influenced is predicted with [uplift modelling](#uplift).

**In short:** CLV sets the ceiling for channel budgets and retention priorities; it can be used together with RFM segments, but campaign effects must be measured separately.

## Common problems and how to solve them

**A customer who never came back looks 100% active.** Because in BG/NBD a customer can only leave right after a purchase, someone who bought once and vanished has, according to the model, never been able to leave. That's why Cem in the table and the $x = 0$ group in the holdout are overpredicted. *Solution:* **MBG/NBD** (the modified model of Batislam and colleagues) also allows leaving right after the first purchase; **Pareto/NBD** (Schmittlein, Morrison and Colombo, 1987) assumes leaving can happen at any moment. In the holdout of the Python example, the three models' mean absolute error per customer was 0.632 for BG/NBD, 0.598 for MBG/NBD and 0.583 for Pareto/NBD; for the $x = 0$ group the predictions were 0.197, 0.114 and 0.099 respectively, against an actual 0.11. Since the synthetic data was generated assuming leaving happens at any moment, it's no surprise that Pareto/NBD wins; on real data the holdout decides which one is good.

**The penalty parameter can silently distort results.** The `lifetimes` documentation suggests adding a small penalty (`penalizer_coef`) to help convergence. But because this penalty penalises the squares of the parameters, it pulls large-scale parameters towards zero. In the Python example, with a penalty of 0.001 BG/NBD's total holdout prediction rose to 2,035 instead of 1,842 (14% over); and the average basket implied by Gamma-Gamma became 842 TL instead of the observed 256 TL. *Solution:* fit without a penalty first; add a small one only if it doesn't converge; always check the holdout prediction and whether the model's implied average basket ($p\gamma/(q-1)$) is close to the observed average.

**Frequency and basket are related.** If Gamma-Gamma's independence assumption breaks, basket predictions are biased. *Solution:* look at the correlation; if the relationship is strong, split customers into segments and build a separate model in each, or move to approaches that model the two together (hierarchical Bayesian models).

**Seasonality and changing behaviour.** BG/NBD assumes the purchase pace doesn't change over time; November sales or holiday shopping break this assumption. *Solution:* keep the calibration period to at least a full year, refit the model at regular intervals, and if needed use models that can add seasonal variables (such as the hierarchical models in PyMC-Marketing) or feature-based machine learning models.

**Profit, not revenue, should be used.** If CLV predicts revenue and is compared with CAC, every channel looks profitable. *Solution:* apply the profit margin (by the customer's basket mix if it differs by product group); reflect returns and cancellations in net amounts.

**Probability model or machine learning?** An alternative route is to build a [gradient boosting](#boosting) model that directly predicts "spend in the next 12 months" from RFM and other customer features. This route easily uses information such as demographics, channel and product preference; but it needs a training set with a long enough observed future, and it doesn't give interpretable intermediate outputs such as "still active?". BG/NBD works with just the transaction table, produces reasonable forecasts even with little data, and is interpretable. In practice the two are often used together: BG/NBD outputs are fed to the machine learning model as features.

**In short:** BG/NBD's weakness with customers who never came back is fixed with MBG/NBD or Pareto/NBD, the bias from the penalty parameter by fitting without a penalty and checking, and assumption violations by segmenting and regular refitting; machine learning models are a complementary alternative.

## In Python

The code below generates a synthetic online bookshop dataset with 3,000 customers, computes the customer summary table ($x$, $t_x$, $T$, $\bar m$) itself, builds BG/NBD on a 52-week calibration period and tests it on a 26-week holdout, then fits BG/NBD and Gamma-Gamma on all the data and computes 12-month CLV.

```python
import warnings; warnings.filterwarnings("ignore")
import numpy as np
import pandas as pd
from lifetimes import BetaGeoFitter, GammaGammaFitter

# 1) Synthetic online bookshop: 3,000 customers, 78 weeks of orders
rng = np.random.default_rng(7)
start = pd.Timestamp("2025-01-06")
end = start + pd.Timedelta(weeks=78)
rows = []
for i in range(3000):
    first = rng.integers(0, 26 * 7)                      # first purchase within the first 26 weeks (day)
    rate = rng.gamma(0.8, 1 / 12)                          # weekly purchase rate while active
    life = rng.exponential(rng.choice([20, 120])) * 7      # how long the customer stays (days)
    nu = rng.gamma(4, 1 / 94)                              # spending "rate": typical basket = 8 / nu TL
    t = first
    while t < min(first + life, 78 * 7):
        rows.append((f"C{i:04d}", start + pd.Timedelta(days=int(t)), round(rng.gamma(8, 1 / nu), 2)))
        t += rng.exponential(1 / rate) * 7
tx = pd.DataFrame(rows, columns=["customer", "date", "amount"])
tx = tx.groupby(["customer", "date"], as_index=False).amount.sum()   # one purchase per customer per day

# 2) Summary table: x = repeat purchases, t_x = last purchase time, age = T (weeks since first purchase)
def summarise(tx, end):
    g = tx[tx.date < end].sort_values("date").groupby("customer")
    first, last = g.date.min(), g.date.max()
    s = pd.DataFrame({"x": g.size() - 1,
                      "t_x": (last - first).dt.days / 7,
                      "age": (end - first).dt.days / 7})
    s["m"] = g.amount.apply(lambda a: a.iloc[1:].mean() if len(a) > 1 else 0.0)  # mean of repeat orders
    return s

# 3) Calibration (first 52 weeks) and holdout (next 26 weeks)
cal_end = start + pd.Timedelta(weeks=52)
cal = summarise(tx, cal_end)
hold = tx[(tx.date >= cal_end) & (tx.date < end)].groupby("customer").size()
cal["actual"] = hold.reindex(cal.index, fill_value=0)

bgf = BetaGeoFitter().fit(cal.x, cal.t_x, cal.age)
print(bgf.params_.round(3))
cal["pred"] = bgf.conditional_expected_number_of_purchases_up_to_time(26, cal.x, cal.t_x, cal.age)
check = cal.groupby(cal.x.clip(upper=7))[["pred", "actual"]].mean().round(2)
print(check)
print("total predicted:", round(cal.pred.sum()), " actual:", int(cal.actual.sum()))

# 4) Refit on all 78 weeks; Gamma-Gamma on customers with repeat purchases
s = summarise(tx, end)
bgf.fit(s.x, s.t_x, s.age)
rep = s[s.x > 0]
print("corr(x, m):", round(rep.x.corr(rep.m), 3))
ggf = GammaGammaFitter().fit(rep.x, rep.m)
print(ggf.params_.round(3))
p_, q_, v_ = ggf.params_
print("model mean basket:", round(p_ * v_ / (q_ - 1), 1), " observed mean:", round(rep.m.mean(), 1))

# 5) 12-month CLV: monthly discount 1%, gross margin 30%
s["p_alive"] = bgf.conditional_probability_alive(s.x, s.t_x, s.age)
s["exp_order"] = ggf.conditional_expected_average_profit(s.x, s.m)
s["clv_12m"] = ggf.customer_lifetime_value(bgf, s.x, s.t_x, s.age, s.m,
                                           time=12, discount_rate=0.01, freq="W") * 0.30
s["decile"] = pd.qcut(s.clv_12m.rank(method="first"), 10, labels=range(1, 11))   # 10 = highest CLV
print(s.groupby("decile", observed=True)[["x", "p_alive", "exp_order", "clv_12m"]].mean().round(2).sort_index(ascending=False).head(3))
print("predicted CLV share of the top 10%:", round(s.clv_12m.nlargest(len(s) // 10).sum() / s.clv_12m.sum(), 3))
```

The parameters estimated in calibration are $r = 0.346$, $\alpha = 5.21$, $a = 1.394$, $b = 6.388$; so the average active customer buys about 0.066 times a week and, after each purchase, leaves with about 18% probability on average. The holdout comparison is in the table above. The correlation between the number of repeat purchases and the average basket is 0.00, so Gamma-Gamma's independence assumption holds in this data. The Gamma-Gamma parameters are $p = 8.53$, $q = 3.76$, $\gamma = 83.1$; the model's implied average basket is 257.1 TL against an observed 255.8 TL, consistent. In the top 10% CLV band the average predicted 12-month profit is 392 TL, and this band makes up 61.6% of the total predicted value.

## Test yourself

<details><summary>1. A subscription has a monthly margin of 40 TL, monthly retention of 0.85 and a monthly discount rate of 0.01. What are the CLV from the simple formula and the expected customer lifetime?</summary>

$\text{CLV} = 40 \times 0.85 / (1.01 - 0.85) = 34 / 0.16 = 212.5$ TL. Expected lifetime $1/(1 - 0.85) \approx 6.7$ months.
</details>

<details><summary>2. A company observes month-1 retention of 0.70 and month-6 retention of 0.92 among its subscribers. Does this show customers become more loyal over time?</summary>

Not necessarily. If customers differ, those who leave easily go early and the loyal ones remain; so the observed rate rises even if individuals don't change. In that case a CLV computed with a single average $r$ comes out too low; compute by cohort or segment, or use the sBG model.
</details>

<details><summary>3. On an e-commerce site, two customers have both not bought for the last 10 weeks. One came 20 times last year, the other twice. According to BG/NBD, whose probability of being active is lower, and why?</summary>

The one who came 20 times. For a frequent customer a 10-week silence is very long relative to their normal pace and strengthens the chance they've left; for a rare customer the same silence is ordinary. In the formula this shows up as the exponent of the ratio $(\alpha + T)/(\alpha + t_x)$ growing with $x$.
</details>

<details><summary>4. What happens if you put the number of days since the last purchase into the "recency" column in the lifetimes library?</summary>

The model works wrongly. In lifetimes, recency is the time from the first purchase to the last ($t_x$); RFM's "time since the last purchase" is $T - t_x$. With the wrong column, a customer who came today looks like they've been silent for a long time, and a long-silent customer looks like they just came.
</details>

<details><summary>5. In Gamma-Gamma, why does a customer whose single repeat order was 1,000 TL get an expected basket below 1,000 TL?</summary>

An average based on a single order is very uncertain; that order may have been exceptional. The model gives weight $w = p/(p + q - 1)$ to the customer's own average and the rest to the overall average (shrinkage). As the number of orders grows, the weight approaches 1.
</details>

<details><summary>6. BG/NBD's total holdout prediction came out very close to reality. Does that mean the model is good for every customer group?</summary>

No. Errors in different groups can cancel out; in our example there was overprediction for customers who never came back and underprediction for the most frequent ones, yet the total error was 3.5%. Predictions should be compared broken down into groups such as the number of repeat purchases, channel or cohort, and if needed compared on the holdout with alternatives such as MBG/NBD or Pareto/NBD.
</details>

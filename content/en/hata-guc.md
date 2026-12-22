## First, a story: the smoke alarm

There is a smoke alarm in your home. Its only job is to make one decision: **ring or stay silent**. You can see right away that this decision can go wrong in two ways:

- Some smoke while cooking, no fire, but the alarm rings. **A false alarm.**
- There really is a fire, but the alarm stays silent. **A missed fire.**

A hypothesis test is exactly such an alarm. The assumption "nothing is going on" is called the **null hypothesis ($H_0$)**. The test either **rejects** it (the alarm rings) or fails to reject it (the alarm stays silent).

<!-- fig:smoke -->

Two of the four boxes are correct decisions, two are errors. Their names:

- **Type I error (false positive):** rejecting $H_0$ when it is true. Its probability is **α (the significance level)**. **We choose** α before the test, usually 5%.
- **Type II error (false negative):** failing to reject $H_0$ when it is false. Its probability is **β**.
- **Power = 1 − β:** the probability of catching something that is really there. A good alarm has high power.

> Which error is worse? It depends. In cancer screening, missing the disease (Type II) is very costly, so the test is kept sensitive. In a spam filter, sending an important email to spam (Type I) is more annoying, so the filter is kept cautious.

## Why can't we make both zero?

Make the alarm very sensitive and it rings every time you make toast (α grows). Make it very insensitive and it misses a real fire (β grows). There is one dial, and it trades one error against the other.

In statistics that dial is the **critical value**. Take an example: a factory says its bulbs last 1200 hours on average ($H_0: \mu = 1200$). We take 100 bulbs from a new batch and look at their average ($\bar{x}$). If $\bar{x}$ passes the critical value, we will say "the new bulbs last longer".

The three charts below show the same situation with only α changed. The **blue curve** shows where $\bar{x}$ can land if $H_0$ is true; the **pink curve** shows where it can land if the true average is 1265 hours.

<!-- fig:mult-alpha -->

Shrinking α (making the alarm less sensitive) shrinks the blue area but grows the pink one, the chance of missing. Try it yourself now: move the sliders and watch the areas change.

<!-- sim -->

## Shrinking both: more data

The only clean way to keep α fixed and shrink β is to **pull the two curves apart**. Their width is set by the **standard error**:

$$SE = \frac{\sigma}{\sqrt{n}}$$

- $\sigma$: the standard deviation of single measurements (e.g. bulb life); $n$: the number of bulbs measured.

Measure more bulbs ($n$ grows) and the curves get narrower, so they overlap less:

<!-- fig:mult-n -->

Everything that increases power either pulls the curves apart or moves the critical value:

| What changes | Power | Intuition |
|---|---|---|
| Sample size $n$ grows | ↑ | Curves narrow and overlap less |
| Noise ($\sigma$) drops | ↑ | Same reason |
| True difference (effect size) grows | ↑ | The curve centres move apart |
| α grows | ↑ | The alarm gets more sensitive, but false alarms rise too |
| One-tailed test in the right direction | ↑ | All attention goes to one side |

## A little math

The critical value leaves an area of α in the right tail of the $H_0$ curve ($z_{1-\alpha}$ is that point of the standard normal distribution; 1.645 for α = 0.05):

$$c = \mu_0 + z_{1-\alpha}\cdot SE$$

- $c$: the critical value; above it $H_0$ is rejected; $\mu_0$: the mean claimed by $H_0$; $SE$: the standard error.

β is the area of the pink curve to the left of $c$ ($\Phi$ is the standard normal CDF):

$$\beta = \Phi\!\left(\frac{c-\mu_A}{SE}\right) \qquad \text{power} = 1-\beta$$

- $\mu_A$: the true mean (under $H_1$); $\beta$: the Type II error, the probability of missing a real difference; power: the probability of catching it.

The **sample size** needed for a chosen power (one-tailed z-test):

$$n = \left(\frac{(z_{1-\alpha}+z_{1-\beta})\,\sigma}{\mu_A-\mu_0}\right)^2$$

- $z_{1-\alpha}$, $z_{1-\beta}$: the standard normal values for α and β (1.645 for α = 0.05; 1.282 for 90% power).
- $\mu_A - \mu_0$: the difference we want to catch; $\sigma$: the standard deviation of the measurements.

**Worked example.** $\mu_0 = 1200$, $\sigma = 300$, $n = 100$, true average $\mu_A = 1265$, α = 0.05.

1. $SE = 300/\sqrt{100} = 30$
2. $c = 1200 + 1.645 \cdot 30 = 1249.3$
3. $\beta = \Phi\big((1249.3-1265)/30\big) = \Phi(-0.52) \approx 0.30$, power $\approx 0.70$

So even if the new bulbs really are better, this test misses it in 3 out of every 10 tries. To raise power to 90%:

$$n = \left(\frac{(1.645+1.282)\cdot 300}{65}\right)^2 \approx 183 \text{ bulbs}$$

```python
from scipy.stats import norm

mu0, muA, sigma, n, alpha = 1200, 1265, 300, 100, 0.05
se = sigma / n**0.5
c = mu0 + norm.ppf(1 - alpha) * se        # critical value ≈ 1249.3
power = 1 - norm.cdf((c - muA) / se)      # ≈ 0.70

# n needed for 90% power
z_a, z_b = norm.ppf(1 - alpha), norm.ppf(0.90)
n_req = ((z_a + z_b) * sigma / (muA - mu0)) ** 2   # ≈ 182.4 → 183
```

## How many people do I need?

The formula above was for a single mean. All the ways to work out how many people you need before a test, with hand-solved examples for the t-test comparing two groups, ANOVA comparing three groups and chi-square comparing proportions, are on a separate page: [Power analysis and sample size](#power-analizi).

## Common mistakes

- **"We couldn't reject, so there is no difference."** No. A low-power test misses real differences too. A silent alarm does not prove there is no fire.
- **Changing α after looking at the data.** α is chosen before seeing the data. Moving it later breaks the false alarm rate.
- **Computing power after the test (post-hoc power).** It adds nothing new. Power analysis is done before the test, for the smallest difference you want to catch.
- **Treating everything as important with a huge $n$.** With millions of observations even tiny differences become significant. Look at the size of the difference (the effect size) too.

## Test yourself

<details><summary><b>1. What happens to β if you lower α from 5% to 1%?</b></summary>

β rises and power falls. The alarm is less sensitive, so it misses real differences more often. Try it with the α slider.
</details>

<details><summary><b>2. If the difference you want to catch halves, how many times more data do you need for the same power?</b></summary>

Four times. The difference sits in the denominator and is squared: halving it quadruples $n$.
</details>

<details><summary><b>3. What happens if the true average is 1180 and you run a one-tailed test for "μ > 1200"?</b></summary>

Power stays even below α. The test only looks to the right and cannot see a difference in the other direction.
</details>

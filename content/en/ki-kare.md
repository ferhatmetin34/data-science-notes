## Why this topic?

The t-test and its relatives compare **averages** of numbers. Much real data isn't numbers but **categories**: which coffee someone ordered, which ad channel brought them, whether the app crashed, which digit an invoice starts with. For categories you can only **count**. The **chi-square** ($\chi^2$) tests answer one question about counts: *are the counts I see close to the counts I'd expect if nothing interesting were going on?*

$$\chi^2 = \sum_{\text{cells}} \frac{(O - E)^2}{E}$$

$O$ is the observed count and $E$ the expected count under $H_0$. Each cell adds "squared surprise, scaled by what was expected". A gap of 10 means a lot when 5 were expected and very little when 1,000 were expected.

The family on this page, each with its own worked example: **goodness of fit** (does one categorical variable follow a given distribution?), the **test of independence** (are two categorical variables related?), the **test of homogeneity** (do several groups have the same proportions?), **Fisher's exact test** (small samples), and **McNemar's test** (paired yes/no data, e.g. two classifiers on the same test set). Effect sizes and "where is the difference?" (residuals) come with them.

> **In real life:** A bakery expects to sell bread, croissants and cakes in the ratio 50 : 30 : 20. Today it sold 120, 40 and 40 (200 items). Expected: 100, 60, 40. Bread is 20 above, croissants 20 below, cakes spot on. Chi-square turns "is this a normal day or did something change?" into one number.

## Where does the chi-square distribution come from?

If $Z_1, \dots, Z_k$ are independent standard normals, then $Z_1^2 + \dots + Z_k^2$ follows a chi-square distribution with $k$ **degrees of freedom** (df). With enough data, each $(O - E)/\sqrt{E}$ behaves roughly like a standard normal, so the sum of their squares is roughly chi-square.

Why "degrees of freedom" and not simply "number of cells"? Because the totals are fixed: once you know 5 of the 6 dice counts and the total, the 6th is determined. Only 5 numbers are free. The chi-square distribution's mean equals its df, so a $\chi^2$ much larger than df is suspicious.

| Test | df |
|---|---|
| Goodness of fit with k categories | k − 1 (minus 1 more for every parameter you estimate from the data) |
| Independence / homogeneity, r × c table | (r − 1)(c − 1) |
| McNemar | 1 |

## Worked example 1: goodness of fit, is the die fair?

A die is rolled 600 times: 111, 90, 81, 102, 124, 92 for faces 1 to 6.

- $H_0$: the die is fair, each face has probability 1/6. $H_1$: at least one face has a different probability.
- **Expected:** 600 / 6 = 100 per face.
- **Test statistic:** the contributions $(O-E)^2/E$ are 1.21, 1.00, 3.61, 0.04, 5.76 and 0.64, so $\chi^2$ = **12.26**, with df = 6 − 1 = 5.
- **p-value:** **0.031**.
- **Decision:** reject $H_0$ at 5%.
- **Conclusion:** "The die is probably not fair. Most of the evidence comes from face 5 (124 rolls, 24 too many) and face 3 (81, 19 too few)."

> **In real life:** A casino checking its dice and roulette wheels, a game studio checking that a "1% legendary drop rate" really is 1%, and a quality engineer checking that defects are spread evenly over 5 shifts are all doing goodness-of-fit tests.

## Worked example 2: goodness of fit, Benford's law and fake invoices

In many real-world collections of amounts, the first digit isn't uniform: about 30.1% start with 1, 17.6% with 2, … and only 4.6% with 9 (**Benford's law**, $P(d) = \log_{10}(1 + 1/d)$). People who invent numbers tend to spread the digits evenly.

An auditor takes 300 invoices from an employee's expense claims.

- $H_0$: the first digits follow Benford's law. $H_1$: they don't.
- **Expected counts:** 300 × (0.301, 0.176, 0.125, …, 0.046) = 90.3, 52.8, 37.5, 29.1, 23.8, 20.1, 17.4, 15.3, 13.7.
- **Real ledger** (95, 49, 41, 26, 26, 18, 19, 13, 13): $\chi^2$ = 2.15, df = 8, p = 0.98. Nothing unusual.
- **Suspicious ledger** (31, 36, 33, 35, 34, 32, 33, 34, 32): $\chi^2$ = **118.5**, df = 8, p ≈ 7 × 10⁻²². Digit 1 alone adds 39.0 (31 seen vs 90 expected), digit 9 adds 24.3.
- **Decision:** reject $H_0$ for the second ledger.
- **Conclusion:** "These amounts don't behave like naturally occurring numbers. This is a reason to examine the invoices by hand, not proof of fraud."

<!-- fig:benford -->

> **In real life:** Tax authorities, auditors and election analysts screen data with Benford tests. It doesn't work for numbers with a narrow fixed range (ages, phone numbers, prices that all lie between 10 and 20), so check first that Benford should apply at all.

## Worked example 3: test of independence, gender and coffee

A café records 880 orders:

| | Latte | Espresso | Cappuccino | Total |
|---|---|---|---|---|
| Men | 80 (105) | 80 (75) | 60 (40) | 220 |
| Women | 340 (315) | 220 (225) | 100 (120) | 660 |
| Total | 420 | 300 | 160 | 880 |

The numbers in brackets are the **expected** counts if gender and coffee choice were unrelated: $E = \dfrac{\text{row total} \times \text{column total}}{N}$. For example, men and latte: 220 × 420 / 880 = 105. The logic: 25% of customers are men and 420 lattes were sold, so with no relationship 25% of those lattes would go to men.

- $H_0$: gender and coffee choice are independent. $H_1$: they are related.
- **Test statistic:** $\chi^2$ = **21.71**, df = (2 − 1)(3 − 1) = 2.
- **p-value:** **0.00002**. **Decision:** reject $H_0$.
- **Where is the difference?** The **standardized residuals** $(O - E)/\sqrt{E}$ tell you: men and cappuccino **+3.16** (60 seen vs 40 expected), men and latte **−2.44**. Values beyond about ±2 stand out. The **adjusted residuals**, which follow N(0, 1) more exactly, are ±4.0 for cappuccino and ±3.9 for latte.
- **How strong?** **Cramér's V** $= \sqrt{\chi^2 / (N \cdot (\min(r, c) - 1))} = \sqrt{21.71 / 880} = $ **0.16**: a weak relationship.
- **Conclusion:** "Coffee choice differs by gender, mainly because men order cappuccino more and latte less than the overall pattern. The relationship is real but weak: gender alone predicts little about an order."

**Same proportions, smaller sample:** divide every count by 10 (8, 8, 6 / 34, 22, 10). The proportions are identical and so is V = 0.16, but now $\chi^2$ = 2.17 and p = 0.34. A p-value mixes effect size and sample size. Report V (or the proportions) alongside it. Try it with the "sample size" slider below.

<!-- sim:chilab -->

> **In real life:** "Is churn related to the subscription plan?", "Is the type of support ticket related to the region?", "Are product returns related to the delivery company?" Cross-tables of two categorical variables are everywhere in business reporting, and the test of independence plus residuals tells you which cells matter.

## Worked example 4: test of homogeneity, three ad channels

The arithmetic is the same as the test of independence. What differs is the **design**: here we fixed the group sizes in advance (500 visitors from each channel) and compare proportions across groups.

| Channel | Bought | Didn't buy | Conversion |
|---|---|---|---|
| Instagram | 48 | 452 | 9.6% |
| Google | 30 | 470 | 6.0% |
| E-mail | 62 | 438 | 12.4% |

- $H_0$: the three channels have the same conversion rate, $p_1 = p_2 = p_3$. $H_1$: at least one differs.
- **Test statistic:** $\chi^2$ = **12.16**, df = (3 − 1)(2 − 1) = 2.
- **p-value:** **0.0023**. **Decision:** reject $H_0$.
- **Where?** The residuals for "bought" are Google **−2.44** and e-mail **+2.24**; Instagram is close to the overall rate (+0.20).
- **Effect size:** Cramér's V = 0.09, small. But in marketing, 6% vs 12.4% conversion is a big business difference. "Small" depends on the context.
- **Conclusion:** "Conversion is not the same across channels: e-mail converts about twice as well as Google. To say which pairs differ, follow up with pairwise tests and a multiple-comparison correction (see the ANOVA topic)."

> **In real life:** Comparing click-through rates of 4 banner designs, defect rates of 3 suppliers, or approval rates of a loan model across age groups (a **fairness** check) are all homogeneity tests.

## Worked example 5: Fisher's exact test, small samples

A QA team tests two app versions: version A crashed for 1 of 12 testers, version B for 7 of 11.

| | Crashed | No crash |
|---|---|---|
| Version A | 1 | 11 |
| Version B | 7 | 4 |

The expected counts in the "crashed" column are 4.2 and 3.8, **below 5**. The chi-square approximation is unreliable with expected counts that small. **Fisher's exact test** instead computes the exact probability of every table with the same row and column totals (a **hypergeometric** calculation: "if 8 crashes were spread randomly over these 23 testers, how likely is a split this lopsided?").

- $H_0$: crash probability is the same for both versions. $H_1$: it differs.
- **p-value:** Fisher exact p = **0.0094**. (Chi-square with Yates correction would give 0.019. That's not wildly off here, but it shouldn't be trusted with such small expected counts.)
- **Decision:** reject $H_0$.
- **Conclusion:** "Version B crashes far more often (64% vs 8%). Even with only 23 testers this is unlikely to be chance. Block the release of B."

**Rule of thumb:** use chi-square when all expected counts are at least 5 (some allow 80% of cells ≥ 5 and none below 1). Otherwise use Fisher for 2 × 2 tables, and for bigger tables merge categories or use an exact or Monte Carlo test.

> **In real life:** Rare events in small groups: side effects in an early drug trial, a bug in a beta test with 20 users, fraud in a small branch. Fisher's test is the default whenever the counts are small.

## Worked example 6: McNemar's test, two classifiers on the same test set

Two image classifiers are evaluated on the **same** 200 test images. Model A's accuracy is 87.5% and model B's is 82.5%. Is A really better? The two accuracies aren't independent (same images), so a chi-square on the two accuracies would be wrong. McNemar looks only at the images where the models **disagree**:

| | B right | B wrong |
|---|---|---|
| **A right** | 160 | **15** |
| **A wrong** | **5** | 20 |

The 180 images where both agree say nothing about which model is better. Only the 15 + 5 = 20 disagreements count.

- $H_0$: when the models disagree, each is equally likely to be the one that's right ($b = c$ in expectation). $H_1$: one model wins the disagreements more often.
- **Test statistic:** $\chi^2 = \dfrac{(|b - c| - 1)^2}{b + c} = \dfrac{(15 - 5 - 1)^2}{20} = $ **4.05**, df = 1 (with continuity correction).
- **p-value:** **0.044**. The exact version (binomial test of 5 out of 20 against 0.5) gives 0.041.
- **Decision:** reject $H_0$ at 5%.
- **Conclusion:** "Model A is better: of the 20 images where the models disagree, A is right on 15. But the evidence is modest, and with a slightly different test set the result could change."

> **In real life:** Any "before vs after" yes/no data on the same subjects: the same customers' opinion before and after a campaign, the same patients' test result with two diagnostic methods, the same emails classified by an old and a new spam filter.

## The chi-square family at a glance

Each with an example of when to use it:

| Test | Question | Data | Example |
|---|---|---|---|
| Goodness of fit | Does one categorical variable follow a given distribution? | One variable, counts per category | Fair die; Benford; "are support calls spread evenly over weekdays?" |
| Independence | Are two categorical variables related? | One sample, two variables | Gender × coffee choice |
| Homogeneity | Do several groups have the same distribution? | Several samples of fixed size, one variable | Conversion of 3 ad channels |
| Fisher's exact | Same as independence, for small counts | 2 × 2 table, expected counts < 5 | Crashes in a 23-person beta test |
| McNemar | Did paired yes/no outcomes change? | The same subjects measured twice | Two classifiers on one test set |
| Cochran-Armitage trend | Does a proportion rise across **ordered** groups? | Ordered groups × yes/no | Default rate across 5 credit-score bands |
| Chi-square test of a variance | Is a variance equal to a given value? | One numeric sample (assumes normality) | Is the fill-volume SD within the spec of 2 ml? |

## Where it shows up in ML

| Place | Use |
|---|---|
| **Feature selection** | `SelectKBest(chi2)` ranks non-negative features (word counts, one-hot categories) by their chi-square statistic with the class. Common in text classification. |
| **Categorical EDA** | Cross-tabs of each categorical feature with the target, ranked by Cramér's V |
| **Comparing classifiers** | McNemar on the same test set |
| **Calibration** | The Hosmer-Lemeshow test bins predicted probabilities and compares observed vs expected positives per bin (a goodness-of-fit test) |
| **Fairness** | Homogeneity of approval or error rates across groups |
| **Drift** | Chi-square or PSI comparing a categorical feature's distribution in training vs production |
| **Decision trees** | The CHAID algorithm chooses splits with chi-square tests |

## Problems and how to fix them

**1. Using percentages or means instead of counts.**
- *Detect:* the table contains 9.6%, 6.0%, … or averages.
- *Fix:* chi-square needs raw **counts**. Rebuild the table from the number of people in each cell.
- *Example:* "9.6% vs 6.0%" from 500 people each is very different evidence from the same percentages out of 50 people each.

**2. Small expected counts.**
- *Detect:* any expected count < 5 (the sim above warns you).
- *Fix:* Fisher's exact test (2 × 2), merge rare categories, or use a Monte Carlo / exact test.

**3. Non-independent observations.**
- *Detect:* the same person appears several times (several orders per customer, several sessions per user).
- *Fix:* one row per person (e.g. their most frequent choice), McNemar for paired data, or a model with random effects.

**4. Stopping at "significant" without saying where or how much.**
- *Detect:* the report says "χ² = 21.7, p < 0.001, there is a relationship" and nothing more.
- *Fix:* add Cramér's V (or proportions with CIs) and point to the cells with large residuals.

**5. A tiny p with a huge N treated as an important finding.**
- *Detect:* N in the hundreds of thousands, V around 0.02.
- *Fix:* judge by the effect size and the business impact, not p.

**6. Treating ordered categories as unordered.**
- *Detect:* categories like "low, medium, high" or income bands; the plain chi-square ignores the order.
- *Fix:* a trend test (Cochran-Armitage), Spearman / Kendall correlation, or ordinal logistic regression. These are more powerful because they use the order.

## Python

```python
import numpy as np
from scipy import stats

# 1) Goodness of fit: fair die
print(stats.chisquare([111, 90, 81, 102, 124, 92]))          # chi2 = 12.26, p = 0.031

# 2) Goodness of fit: Benford
benf = np.log10(1 + 1 / np.arange(1, 10))
fake = np.array([31, 36, 33, 35, 34, 32, 33, 34, 32])
print(stats.chisquare(fake, f_exp=benf * fake.sum()))        # chi2 = 118.5

# 3) Independence + residuals + Cramér's V
T = np.array([[80, 80, 60], [340, 220, 100]])
res = stats.chi2_contingency(T)                              # Yates is only applied to 2x2
print(res.statistic, res.pvalue, res.dof)                    # 21.71, 0.00002, 2
print((T - res.expected_freq) / np.sqrt(res.expected_freq))  # standardized residuals
print(stats.contingency.association(T, method='cramer'))     # 0.157

# 5) Fisher's exact test
print(stats.fisher_exact([[1, 11], [7, 4]]))                 # p = 0.0094

# 6) McNemar (two classifiers, same test set)
from statsmodels.stats.contingency_tables import mcnemar
print(mcnemar([[160, 15], [5, 20]], exact=False, correction=True))   # chi2 = 4.05, p = 0.044
print(mcnemar([[160, 15], [5, 20]], exact=True))                     # p = 0.041

# Feature selection with chi2 (non-negative features only)
from sklearn.feature_selection import SelectKBest, chi2
# X_counts: e.g. a bag-of-words matrix, y: labels
# SelectKBest(chi2, k=1000).fit_transform(X_counts, y)
```

## Common mistakes

- **Running chi-square on percentages** instead of counts.
- **Ignoring expected counts below 5.**
- **Counting the same person several times.**
- **Reporting only p**, without Cramér's V or the residuals.
- **Comparing two models' accuracies with an unpaired chi-square** instead of McNemar.
- **Forgetting that df drops** when you estimate parameters for a goodness-of-fit test (e.g. fitting a Poisson mean first: df = k − 1 − 1).

## Test yourself

<details><summary><b>1. A churn analysis gives χ² = 85, p < 0.0001 for "plan type × churned" with N = 400,000 customers, and Cramér's V = 0.015. What do you tell the product manager?</b></summary>

The relationship is statistically certain but practically negligible. With 400,000 customers even tiny differences are detected. V = 0.015 means plan type explains almost nothing about churn. Show the churn rate per plan (probably within a fraction of a percentage point) and look for stronger drivers.
</details>

<details><summary><b>2. You want to check whether the number of daily support tickets follows a Poisson distribution. You estimate λ from the data and group the counts into 7 bins. What is the df?</b></summary>

7 − 1 − 1 = 5. One df is lost because the counts must add up to the total, and one more because λ was estimated from the same data.
</details>

<details><summary><b>3. Model A has 91% accuracy and model B 90% on the same 1,000 test cases. In the disagreement table, b = 40 (only A right) and c = 30 (only B right). Is A significantly better?</b></summary>

McNemar: (|40 − 30| − 1)² / 70 = 81 / 70 = 1.16, df = 1, p ≈ 0.28. No. The 1-point accuracy gap comes from 70 disagreements split 40 : 30, which is quite plausible by chance. You'd need more test data, or a bigger difference, to claim A is better.
</details>

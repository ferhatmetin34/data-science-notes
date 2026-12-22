## Why this topic?

The t-test compares **two** groups. Real questions often have more: three teaching methods, four ad designs, five suppliers, six hyperparameter settings. **ANOVA** (analysis of variance) answers "is there **any** difference among these group means?" with **one** test. Then **post-hoc tests** tell you which groups differ, and **multiple comparison corrections** keep you from fooling yourself when you run many tests.

> **In real life:** A restaurant chain tries three new menu layouts in 15 branches (5 each) and measures average spend per customer. Comparing A–B, A–C and B–C with three t-tests is tempting. ANOVA asks the question once, and Tukey's test then compares the pairs without inflating the error rate.

## Why not just run many t-tests?

Each test at α = 0.05 has a 5% chance of a false alarm. With several tests, the chances add up. The **family-wise error rate** (FWER), the probability of **at least one** false positive among m independent tests where nothing is going on, is

$$\text{FWER} = 1 - (1 - 0.05)^m$$

- $m$: the number of tests; 0.05: each test's significance level (α); FWER: the probability of at least one false alarm.

| Groups | Pairwise tests | FWER without correction |
|---|---|---|
| 3 | 3 | 14% |
| 5 | 10 | 40% |
| 10 | 45 | 90% |

With 10 groups and no real differences at all, you'd almost certainly "find" something. ANOVA tests all groups at once at 5%.

## The idea: signal divided by noise

ANOVA splits the total variation of the data into two parts:

$$\underbrace{\sum (x - \bar x)^2}_{SS_{\text{total}}} = \underbrace{\sum_g n_g (\bar x_g - \bar x)^2}_{SS_{\text{between}}\ (\text{signal})} + \underbrace{\sum_g \sum_i (x_{gi} - \bar x_g)^2}_{SS_{\text{within}}\ (\text{noise})}$$

- $x_{gi}$: the $i$-th value in group $g$; $\bar x_g$: the mean of group $g$; $n_g$: the group size; $\bar x$: the mean of all the data.

- **Between groups:** how far the group means are from the grand mean. If the methods differ, this is big.
- **Within groups:** how far individual points are from their own group mean. This is noise that has nothing to do with the method.

Dividing each by its degrees of freedom gives **mean squares**, and their ratio is the **F statistic**:

$$F = \frac{MS_{\text{between}}}{MS_{\text{within}}} = \frac{SS_{\text{between}}/(k-1)}{SS_{\text{within}}/(N-k)}$$

- $k$: the number of groups; $N$: the total number of observations; $k - 1$ and $N - k$: the degrees of freedom of the two parts.

If $H_0$ is true (all true means are equal), both mean squares estimate the same noise variance and F is around 1. A large F means the group means are spread out more than noise alone would explain.

<!-- sim:anovalab -->

> **In real life:** Think of a noisy room with three radios playing. You want to know whether they play different songs. "Between" is how different the songs sound from each other; "within" is the crackle and chatter in the room. Only if the songs differ clearly **more** than the crackle can you say "different songs". That ratio is F.

## Worked example 1: one-way ANOVA by hand

Exam scores of students taught with three methods (5 students each):

| Method | Scores | Mean | $\sum (x - \bar x_g)^2$ |
|---|---|---|---|
| A (lecture) | 82, 85, 88, 75, 80 | 82 | 98 |
| B (video) | 70, 72, 68, 75, 65 | 70 | 58 |
| C (project) | 85, 90, 88, 92, 95 | 90 | 58 |

Grand mean: 80.67.

- $H_0$: $\mu_A = \mu_B = \mu_C$ (the method makes no difference to the average score). $H_1$: at least one method's mean is different.
- $SS_{\text{between}} = 5(82 - 80.67)^2 + 5(70 - 80.67)^2 + 5(90 - 80.67)^2 = $ **1,013.3**, df = 3 − 1 = 2, so $MS_{\text{between}}$ = 506.7.
- $SS_{\text{within}} = 98 + 58 + 58 = $ **214**, df = 15 − 3 = 12, so $MS_{\text{within}}$ = 17.83.
- **Test statistic:** $F = 506.7 / 17.83 = $ **28.4**, with df (2, 12).
- **p-value:** **0.00003**.
- **Decision:** reject $H_0$.
- **Effect size:** $\eta^2 = SS_{\text{between}} / SS_{\text{total}} = 1013.3 / 1227.3 = $ **0.83**: 83% of the variation in scores is explained by the method. $\omega^2$ = 0.79 is a less biased version for small samples.
- **Conclusion:** "The teaching method matters a lot for these students. ANOVA doesn't say which method is best; for that we need a post-hoc test."

The ANOVA table, as software prints it:

| Source | SS | df | MS | F | p |
|---|---|---|---|---|---|
| Between (method) | 1,013.3 | 2 | 506.7 | 28.4 | 0.00003 |
| Within (residual) | 214.0 | 12 | 17.8 | | |
| Total | 1,227.3 | 14 | | | |

## Post-hoc tests: which groups differ?

Each with an example of when you'd pick it:

| Test | Compares | Use when | Example |
|---|---|---|---|
| **Tukey HSD** | All pairs, controlling FWER | Equal variances, you care about every pair | The three teaching methods |
| **Games-Howell** | All pairs | Unequal variances or unequal sizes (goes with Welch's ANOVA) | Branches with very different spreads |
| **Dunnett** | Each group vs **one control** only | You only care "is each new version better than the current one?"; fewer comparisons, so more power | 4 new recommendation algorithms vs the production one |
| **Bonferroni / Holm on t-tests** | Any chosen set of comparisons | A small number of pre-planned comparisons | "Only C vs A and C vs B matter to us" |
| **Dunn** | Pairs after Kruskal-Wallis | Non-parametric version | Satisfaction ratings in stores (non-parametric topic) |

**Tukey HSD for example 1:**

| Pair | Difference | 95% CI | p (adjusted) |
|---|---|---|---|
| A − B | 12 | 4.9 to 19.1 | 0.002 |
| C − A | 8 | 0.9 to 15.1 | 0.028 |
| C − B | 20 | 12.9 to 27.1 | < 0.001 |

All three pairs differ. **Conclusion:** "Project-based teaching (C) scored highest, about 8 points above lectures and 20 above video. Lectures beat video by about 12 points."

> **In real life:** A product team tests 4 new onboarding flows against the current one. They only need to know whether each new flow beats the current flow, not how the new flows compare with each other. Dunnett makes 4 comparisons instead of Tukey's 10, so it has more power for the question they actually have.

## Worked example 2: Welch's ANOVA (unequal variances)

In the assumption-checks topic, three branches had very different spreads in waiting time (SD 2.2, 8.6 and 1.2 minutes, Brown-Forsythe p = 0.0003). Classic ANOVA assumes equal variances. **Welch's ANOVA** doesn't: it weights each group by $n_g / s_g^2$, so noisy groups count less, and it adjusts the df.

- $H_0$: the three branches have the same mean waiting time. $H_1$: at least one differs.
- Means: 12.0, 13.3 and 11.9 minutes.
- **Test statistic:** Welch $F$ = **0.09** with df (2, 9.8). Classic ANOVA gives F = 0.17, p = 0.84.
- **p-value:** **0.91**.
- **Decision:** not rejected.
- **Conclusion:** "The branches have about the same **average** wait. What differs is the **unpredictability**: branch 2 sometimes makes people wait 25 minutes. Work on consistency there, not on the average."

As with Welch's t-test, many statisticians recommend Welch's ANOVA as the **default**: when variances are equal it loses very little.

## Worked example 3: two-way ANOVA and interaction

Often two factors act at once. Two checkout page designs (A, B) are shown on two devices (mobile, desktop), 6 users per combination. y is each user's rating of the page (1 to 5, averaged over several questions).

| | Mobile | Desktop |
|---|---|---|
| Design A | 3.08 | 3.85 |
| Design B | 4.30 | 3.85 |

Two-way ANOVA tests three hypotheses at once:

| Effect | $H_0$ | F (df 1, 20) | p | Meaning |
|---|---|---|---|---|
| **Main effect of design** | Averaged over devices, A and B have the same mean | 49.4 | < 0.0001 | On average B scores higher |
| **Main effect of device** | Averaged over designs, mobile and desktop have the same mean | 3.35 | 0.082 | No clear device difference on average |
| **Interaction design × device** | The design's effect is the same on both devices | 49.4 | < 0.0001 | **The design's effect depends on the device** |

- **Conclusion:** "Design B raises the rating by 1.2 points on mobile and changes nothing on desktop. Roll out B on mobile. On desktop it doesn't matter."
- **Lesson:** when the interaction is significant, **interpret the main effects with care**. "B is better on average" is true but misleading. Look at the interaction plot.

<!-- fig:interact -->

> **In real life:** A drug works for young patients but not for older ones; a discount boosts sales on weekdays but not on weekends; a model's accuracy gain shows up only for one language. Interactions are where "it depends" lives, and they are often the most useful finding.

## Multiple comparisons: Bonferroni, Holm and FDR

Post-hoc tests are one case of a general problem: whenever you run many tests, some will be "significant" by chance. There are two kinds of promise you can make:

| Promise | Meaning | Methods | Use when | Example |
|---|---|---|---|---|
| **FWER control** | P(at least one false positive) ≤ 5% | **Bonferroni**: reject if $p \le \alpha / m$. **Holm**: step-down version, always at least as powerful | A single false claim is costly; few tests | Clinical trial endpoints; a launch decision based on 3 key metrics |
| **FDR control** | On average, at most 5% of the findings are false | **Benjamini-Hochberg (BH)** | Many tests, exploratory, a few false leads are acceptable | Screening 20,000 genes; 50 metrics on an A/B dashboard; feature screening |

**How each works:**

- **Bonferroni:** compare each p with α/m. Simple and safe, but conservative when m is large.
- **Holm:** sort the p-values from smallest. Compare the smallest with α/m, the next with α/(m − 1), and so on. Stop at the first one that fails.
- **Benjamini-Hochberg:** sort the p-values. Find the largest $i$ with $p_{(i)} \le \dfrac{i}{m}\alpha$. Reject that one and every smaller p.

## Worked example 4: an A/B test dashboard with 10 metrics

A new app version is compared with the old one on 10 metrics. Sorted p-values: 0.001, 0.0053, 0.012, 0.021, 0.030, 0.041, 0.090, 0.20, 0.45, 0.70.

- $H_0$ for each metric: no difference between versions. Six of the ten raw p-values are below 0.05.
- **Bonferroni:** threshold 0.05 / 10 = 0.005. Only **0.001** passes: **1** finding.
- **Holm:** 0.001 ≤ 0.05/10 ✓, 0.0053 ≤ 0.05/9 = 0.0056 ✓, 0.012 ≤ 0.05/8 = 0.0063 ✗, stop. **2** findings.
- **BH:** thresholds $i \times 0.005$: 0.005, 0.010, 0.015, 0.020, 0.025, … 0.001 ✓, 0.0053 ✓, 0.012 ≤ 0.015 ✓, 0.021 > 0.020 ✗, and no later p-value passes its threshold either. **3** findings.
- **Conclusion:** "Without correction we'd report 6 'significant' metrics. Controlling the false discovery rate at 5%, 3 metrics changed; to be sure that not even one is a false alarm (FWER), only 2."

<!-- fig:multcomp -->

> **In real life:** The famous "dead salmon" brain scan study found "brain activity" in a dead fish because thousands of voxels were tested without correction. The same thing happens in business dashboards with dozens of metrics and segments: some will light up green by pure chance every week.

## More designs in the ANOVA family

Each with an example:

| Design | Use when | Example |
|---|---|---|
| **Repeated-measures ANOVA** | The same subjects are measured under every condition | The same 20 users rate 3 app themes; needs **sphericity** (check with Mauchly's test, correct with Greenhouse-Geisser) |
| **Mixed models** | Repeated measures with missing values, unequal timing, or nested groups (students in classes in schools) | Monthly sales per store, stores within regions |
| **ANCOVA** | Compare group means while adjusting for a numeric covariate | Compare teaching methods adjusting for each student's pre-test score |
| **MANOVA** | Several outcome variables at once | A diet's effect on weight, blood pressure and cholesterol together |
| **Kruskal-Wallis / Friedman** | Non-parametric versions (see the non-parametric topic) | Ordinal ratings |

## ANOVA is a regression

One-way ANOVA is the same as a linear regression with **dummy variables** for the groups: $y = \beta_0 + \beta_1 \cdot [\text{B}] + \beta_2 \cdot [\text{C}] + \varepsilon$. Here $\beta_0$ is group A's mean, $\beta_1$ the difference B − A, and $\beta_2$ the difference C − A. The ANOVA F test is the regression's overall F test. This is why ANOVA, t-tests and regression share their assumptions and why software like `statsmodels` runs ANOVA through a regression formula. It also shows how to extend ANOVA: add numeric covariates (ANCOVA), interactions, or switch to logistic regression for yes/no outcomes.

## Where it shows up in ML

| Place | Use |
|---|---|
| **Feature selection** | `f_classif` in scikit-learn computes the one-way ANOVA F of each numeric feature across the classes: a large F means the feature's mean differs between classes |
| **Hyperparameter studies** | Two-way ANOVA on CV scores: does the learning rate matter, does the batch size matter, do they interact? |
| **Experiment analysis** | A/B/n tests with several variants: ANOVA or a chi-square test, then Dunnett against the control |
| **Model comparison over datasets** | Friedman + Nemenyi (the non-parametric cousin) |
| **Feature screening, many metrics** | BH (FDR) correction whenever hundreds of tests run at once |
| **Explaining variance** | Variance decomposition ideas reappear in R², in decision tree splits (reduction in within-node variance), and in random effects models |

## Problems and how to fix them

**1. Running all pairwise t-tests without correction.**
- *Detect:* k ≥ 3 groups and a table of uncorrected p-values.
- *Fix:* ANOVA + Tukey / Games-Howell, or Dunnett vs a control.
- *Example:* 5 ad designs, 10 t-tests: about a 40% chance of at least one false "winner".

**2. Unequal variances, especially with unequal group sizes.**
- *Detect:* SDs differ by more than about 2× (Brown-Forsythe test, boxplots).
- *Fix:* Welch's ANOVA + Games-Howell.

**3. Interpreting main effects when the interaction is strong.**
- *Detect:* a significant interaction term; lines that aren't parallel, or cross, in the interaction plot.
- *Fix:* report the **simple effects** (the effect of design within each device), not "design is better on average".

**4. Repeated measurements analysed as independent groups.**
- *Detect:* the same subject appears in every group.
- *Fix:* repeated-measures ANOVA or a mixed model (or Friedman).

**5. Reporting only "p < 0.05" from ANOVA.**
- *Detect:* no effect size, no group means, no post-hoc test.
- *Fix:* report η² or ω², the means with CIs, and the post-hoc differences with CIs.

**6. Testing dozens of metrics or segments and reporting the winners.**
- *Detect:* many tests, only the significant ones reported.
- *Fix:* decide the primary metric in advance; apply Holm (confirmatory) or BH (exploratory) to the rest; report how many tests were run.

## Python

```python
import numpy as np, pandas as pd
from scipy import stats
import statsmodels.api as sm
import statsmodels.formula.api as smf
from statsmodels.stats.multitest import multipletests

A = [82, 85, 88, 75, 80]; B = [70, 72, 68, 75, 65]; C = [85, 90, 88, 92, 95]

# One-way ANOVA
print(stats.f_oneway(A, B, C))                 # F = 28.4, p = 0.00003

# Tukey HSD
print(stats.tukey_hsd(A, B, C))

# Same thing as a regression, with an ANOVA table
df = pd.DataFrame({'score': A + B + C, 'method': ['A'] * 5 + ['B'] * 5 + ['C'] * 5})
fit = smf.ols('score ~ C(method)', data=df).fit()
print(sm.stats.anova_lm(fit, typ=2))

# Welch's ANOVA and Games-Howell: pip install pingouin
# import pingouin as pg
# pg.welch_anova(data=df, dv='score', between='method')
# pg.pairwise_gameshowell(data=df, dv='score', between='method')

# Dunnett: each group vs a control
print(stats.dunnett(B, C, control=A))

# Two-way ANOVA with interaction
# fit2 = smf.ols('rating ~ C(design) * C(device)', data=ab).fit()
# print(sm.stats.anova_lm(fit2, typ=2))

# Multiple comparison corrections
p = [0.001, 0.0053, 0.012, 0.021, 0.030, 0.041, 0.090, 0.20, 0.45, 0.70]
for m in ['bonferroni', 'holm', 'fdr_bh']:
    reject, p_adj, _, _ = multipletests(p, alpha=0.05, method=m)
    print(m, reject.sum(), np.round(p_adj, 4))     # 1, 2, 3 findings

# ANOVA F for feature selection
from sklearn.feature_selection import f_classif
# F, pvals = f_classif(X, y)
```

## Common mistakes

- **Many t-tests instead of ANOVA + post-hoc.**
- **Stopping at "ANOVA is significant"** without saying which groups differ and by how much.
- **Classic ANOVA with very unequal variances and group sizes.** Use Welch.
- **Ignoring a significant interaction.**
- **Treating repeated measures as independent groups.**
- **Using Bonferroni for hundreds of exploratory tests** (power collapses), or **no correction at all** (false findings everywhere). Match the correction to the goal.

## Test yourself

<details><summary><b>1. ANOVA on 4 groups gives F = 3.1, p = 0.03, but none of the Tukey pairwise comparisons is significant. Is that a contradiction?</b></summary>

No. ANOVA tests whether **any** combination of means differs (for example, groups 1 and 2 together vs 3 and 4 together). Tukey only tests single pairs, with a correction. The evidence can be enough for "something differs" but not enough to pin it to one pair. Report it that way, and consider a planned contrast if you had a specific hypothesis.
</details>

<details><summary><b>2. You test 200 features for a link with churn and get 30 with p < 0.05. Roughly how many of them could be pure chance, and what do you do?</b></summary>

If no feature mattered at all, you'd expect about 200 × 0.05 = 10 false positives. So a third of your 30 "findings" could be noise. Apply Benjamini-Hochberg to control the FDR (suitable for exploratory screening), then confirm the survivors on new data or a hold-out period.
</details>

<details><summary><b>3. In a two-way ANOVA (discount yes/no × weekday/weekend), the discount's main effect isn't significant, but the interaction is. What does that mean for the business?</b></summary>

The discount's effect depends on the day. It probably helps on one kind of day and does nothing, or even hurts, on the other, and the two cancel out on average. Look at the simple effects: you might want to run the discount only on weekdays (or only on weekends) instead of dropping it.
</details>

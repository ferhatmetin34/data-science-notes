## Why this topic?

[ANOVA](#anova) compares the means of three or more groups at once and answers a single question: "Are all these groups the same?" When the answer is "no", the question people actually care about is left open: **which groups differ from each other?** The tests run after ANOVA to find this out are called **post-hoc tests** (tests done "after the fact").

The first idea is to compare every pair separately with a t-test. The problem: each test raises a false alarm 5% of the time, and as the number of tests grows these chances add up.

| Groups | Pairs | Chance of at least one false alarm (each test α = 0.05) |
|---|---|---|
| 3 | 3 | $1 - 0.95^3 = $ 14% |
| 5 | 10 | $1 - 0.95^{10} = $ 40% |
| 10 | 45 | $1 - 0.95^{45} = $ 90% |

(This treats the tests as independent; in reality pairs share groups, so the rates are a little lower, but still far above 5%.)

The chance of at least one false alarm across all comparisons taken together is called the **family-wise error rate (FWER)**. Post-hoc tests are ways of keeping the FWER at 5% while comparing all the pairs.

> **In real life:** In a class of 20, if you ask "is it anyone's birthday today?", most likely nobody's is. But if you ask "do two people share a birthday this year?", most likely they do (41%). Looking at one pair and looking at all pairs are very different questions. Post-hoc tests keep you from mistaking chance matches for findings when you look at all the pairs.

## Which test should I choose?

| Test | What it compares | When | Example |
|---|---|---|---|
| **Tukey HSD** | All pairs | Variances roughly equal, every pair matters | Three teaching methods |
| **Bonferroni / Holm** | Any set of comparisons you choose | A few comparisons planned in advance; or any list of tests | "Only C vs A and C vs B matter to us" |
| **Dunnett** | Each group against **one control group** only | Only "is each new version different from the current one?" matters | 4 new algorithms against the current one |
| **Games-Howell** | All pairs | Variances or group sizes very different (follows Welch's ANOVA) | Couriers with very different spreads |
| **Dunn** | All pairs, using ranks | After Kruskal-Wallis (non-parametric) | 1-5 satisfaction scores |

Each test gets its own worked example below. The first three tests use the same data so you can compare the results.

## Shared data: three teaching methods

The example from the ANOVA page (5 students each):

| Method | Scores | Mean |
|---|---|---|
| A (lecture) | 82, 85, 88, 75, 80 | 82 |
| B (video) | 70, 72, 68, 75, 65 | 70 |
| C (project) | 85, 90, 88, 92, 95 | 90 |

ANOVA result: $F = 28.4$, $p = 0.00003$, so at least one method differs. The shared noise within groups is $MS_{\text{within}} = 17.83$, with $df = 12$ degrees of freedom. All the post-hoc tests use these two numbers.

## Worked example 1: Tukey HSD

**Tukey HSD (Honestly Significant Difference)** compares all pairs and gives a single "honest" threshold: if the difference between two means is larger than this threshold, the difference is significant. The threshold comes from the question "with no real differences, how far apart can the largest and smallest of $k$ group means end up?" The distribution that answers this is called the **studentized range** distribution.

Hypotheses for each pair:

- $H_0$: the two methods have equal mean scores ($\mu_i = \mu_j$).
- $H_1$: the two methods have different mean scores ($\mu_i \neq \mu_j$).

$$HSD = q_{\alpha;\,k,\,df} \cdot \sqrt{\frac{MS_{\text{within}}}{n}}$$

- $q_{\alpha;\,k,\,df}$: the critical value of the studentized range distribution (read from a table or from code).
- $k$: the number of groups; $df$: the within-group degrees of freedom; $n$: the number of people in each group.
- $MS_{\text{within}}$: the shared variance within groups (from the ANOVA table).

**By hand:**

1. Standard error of a mean: $\sqrt{17.83 / 5} = \sqrt{3.567} = 1.889$.
2. Critical value: for $k = 3$, $df = 12$, $\alpha = 0.05$, $q = 3.77$.
3. Threshold: $HSD = 3.77 \times 1.889 = $ **7.13 points**.
4. Compare each difference with the threshold:

| Pair | Difference | Above 7.13? | 95% CI (difference ± 7.13) | p (adjusted) | Decision |
|---|---|---|---|---|---|
| A − B | 12 | Yes | 4.9 to 19.1 | 0.002 | Reject $H_0$ |
| C − A | 8 | Yes | 0.9 to 15.1 | 0.028 | Reject $H_0$ |
| C − B | 20 | Yes | 12.9 to 27.1 | < 0.001 | Reject $H_0$ |

**Conclusion:** "All three methods differ. Project-based teaching (C) scored highest: about 8 points above lectures and 20 above video. Lectures beat video by about 12 points."

The confidence interval for C − A starts at 0.9: the difference is real, but it could be as small as 1 point. That is why giving the interval matters more than just saying "significant".

## Worked example 2: Bonferroni and Holm

The simplest way: compare each pair with its own t-test, then adjust the p-values for the number of tests.

- **Bonferroni:** multiply each p-value by the number of tests $m$ (or divide α by $m$). Simple and always valid, but very conservative when $m$ is large.
- **Holm:** sort the p-values from smallest to largest. Multiply the smallest by $m$, the second by $m - 1$, the third by $m - 2$, and so on. Stop as soon as a pair cannot be rejected; none after it is rejected either. It gives the same protection as Bonferroni but is always at least as powerful.

The hypotheses are the same as for Tukey. The test statistic is a t computed with the ANOVA's shared variance:

$$t = \frac{\bar x_i - \bar x_j}{\sqrt{MS_{\text{within}} \left(\frac{1}{n_i} + \frac{1}{n_j}\right)}}$$

- $\bar x_i$, $\bar x_j$: the two group means; $n_i$, $n_j$: the group sizes; $MS_{\text{within}}$: the shared variance.

**By hand:** denominator $\sqrt{17.83 \times (1/5 + 1/5)} = \sqrt{7.13} = 2.671$; 12 degrees of freedom; $m = 3$.

| Pair | Difference | $t$ | p (raw) | Bonferroni (× 3) | Holm rank | Holm multiplier | Holm p | Decision |
|---|---|---|---|---|---|---|---|---|
| C − B | 20 | 7.49 | 0.00001 | 0.00002 | 1 | × 3 | 0.00002 | Different |
| A − B | 12 | 4.49 | 0.0007 | 0.002 | 2 | × 2 | 0.0015 | Different |
| C − A | 8 | 2.99 | 0.011 | 0.033 | 3 | × 1 | 0.011 | Different |

**Conclusion:** "Same as Tukey: all three pairs differ." Here all three methods agree. The difference shows up in borderline pairs: the p-value for C − A is 0.028 with Tukey, 0.033 with Bonferroni and 0.011 with Holm. Holm always gives a p-value smaller than or equal to Bonferroni's.

Bonferroni and Holm can be used not only after ANOVA but on **any** list of tests: an A/B test report with ten metrics, tests on hundreds of features one by one. With very many tests an FDR correction may fit better; that is covered on the [ANOVA and multiple comparisons](#anova) page.

## Worked example 3: Dunnett

Sometimes not every pair matters. Say the school currently uses lectures (A). Management only asks: "Is video (B) or project work (C) different from the current method?" Nobody cares how B compares with C.

**Dunnett's test** compares each group only with the control group. Making 2 comparisons instead of 3 means a lighter correction and a more powerful test.

- $H_0$: the new method's mean equals the control's ($\mu_{\text{new}} = \mu_A$).
- $H_1$: the new method's mean is different ($\mu_{\text{new}} \neq \mu_A$).

The test statistic is the same $t$ as in the Bonferroni example; only the critical value changes. For 2 comparisons and $df = 12$ Dunnett's critical value is **2.50**; with Bonferroni it would be 2.78, with an uncorrected t-test 2.18.

| Comparison | Difference | $t$ | $|t| > 2.50$? | p (Dunnett) | Decision |
|---|---|---|---|---|---|
| B − A | −12 | −4.49 | Yes | 0.001 | Reject $H_0$ |
| C − A | +8 | 2.99 | Yes | 0.021 | Reject $H_0$ |

**Conclusion:** "Video is about 12 points below the current method, project work 8 points above. The school could consider switching to project-based teaching."

The p-value for C − A is 0.028 with Tukey and 0.021 with Dunnett: fewer comparisons mean more power. In A/B/n tests (one control and several new versions) Dunnett is the natural choice.

## Worked example 4: Games-Howell (unequal variances)

Tukey assumes all groups have the same noise. When that assumption breaks, it can give wrong results. Let's see this with an example: delivery times of three couriers (minutes, 6 deliveries each).

| Courier | Times | Mean | Standard deviation |
|---|---|---|---|
| A | 30, 32, 29, 31, 33, 30 | 30.8 | 1.5 |
| B | 25, 45, 35, 20, 50, 40 | 35.8 | 11.6 |
| C | 38, 40, 37, 41, 39, 40 | 39.2 | 1.5 |

A and C are very consistent, B is very variable. Classic ANOVA pools the three groups' noise into one shared variance. B's large noise drowns the comparison of A and C too: classic ANOVA gives $F = 2.29$, $p = 0.14$ and finds no difference. **Welch's ANOVA** judges each group by its own variance: $F = 44.8$, $p = 0.00002$.

**Games-Howell** is the post-hoc follow-up to Welch's ANOVA. For each pair it uses only those two groups' variances and adjusts the degrees of freedom with the Welch formula.

- $H_0$: the two couriers have equal mean delivery times. $H_1$: they differ.

$$t = \frac{\bar x_i - \bar x_j}{\sqrt{\dfrac{s_i^2}{n_i} + \dfrac{s_j^2}{n_j}}}$$

- $s_i^2$, $s_j^2$: each group's own variance; $n_i$, $n_j$: the group sizes.

**By hand (A vs C):** $s_A^2 = s_C^2 = 2.17$. Denominator $\sqrt{2.17/6 + 2.17/6} = \sqrt{0.722} = 0.850$. $t = (39.2 - 30.8) / 0.850 = 8.33 / 0.850 = $ **9.81**, $df = 10$. The critical value for this df and 3 groups is 2.74; 9.81 is far above it.

**A vs B:** denominator $\sqrt{2.17/6 + 134.2/6} = \sqrt{22.7} = 4.77$, $t = 5.0 / 4.77 = 1.05$, $df \approx 5.2$. Critical value 3.22; the difference is not significant.

| Pair | Difference | Games-Howell p | Tukey p (wrong choice) | Decision (Games-Howell) |
|---|---|---|---|---|
| C − A | 8.3 | < 0.001 | 0.118 | Different |
| B − A | 5.0 | 0.58 | 0.43 | No evidence |
| C − B | 3.3 | 0.77 | 0.68 | No evidence |

**Conclusion:** "Courier C is on average 8 minutes slower than courier A, and the difference is very clear. Courier B's mean is in between, but the times vary so much that we cannot say B differs from either. B's real problem is not the average but the inconsistency." Tukey, because of B's noise, misses the clear difference between A and C (p = 0.118).

If the groups' standard deviations differ by more than a factor of 2, or the group sizes are very different, use Games-Howell instead of Tukey. To check equal variances, see the [Assumption tests](#varsayim-testleri) page.

## Worked example 5: Dunn (non-parametric)

If the data are ordinal (e.g. 1-5 satisfaction) or very skewed, Kruskal-Wallis is used instead of ANOVA. The post-hoc test after it is **Dunn's test**: it compares **mean ranks** instead of means.

Three stores, 7 customers each, satisfaction from 1 to 5:

- Store 1: 4, 5, 4, 3, 5, 4, 5
- Store 2: 3, 2, 3, 4, 2, 3, 3
- Store 3: 4, 3, 5, 4, 4, 3, 4

Kruskal-Wallis $H = 9.00$, $p = 0.011$: at least one store differs. Ranking all 21 scores together gives mean ranks of 15.0, 5.8 and 12.2.

- $H_0$: the two stores have the same satisfaction distribution. $H_1$: one tends to get higher scores.

$$z = \frac{\bar R_i - \bar R_j}{\sqrt{\dfrac{N(N+1)}{12}\left(\dfrac{1}{n_i} + \dfrac{1}{n_j}\right)}}$$

- $\bar R_i$, $\bar R_j$: the two groups' mean ranks; $N$: the total number of observations (21); $n_i$, $n_j$: the group sizes. (With ties, a small correction is added to the variance in the denominator.)

| Pair | z | p (raw) | p (Bonferroni, × 3) | Decision |
|---|---|---|---|---|
| Store 1 − 2 | 2.93 | 0.003 | **0.010** | Different |
| Store 1 − 3 | 0.88 | 0.38 | 1.00 | No evidence |
| Store 2 − 3 | −2.04 | 0.041 | 0.12 | No evidence after correction |

**Conclusion:** "Store 2's satisfaction is clearly lower than store 1's. Store 3 is in between; with this data we cannot tell it apart from either." The detailed calculation is on the [Non-parametric tests](#nonparametrik) page.

## Simulation: how false findings multiply

<!-- sim -->

## How to report the results

- **Give differences with confidence intervals.** "C − A = 8 points, 95% CI 0.9 to 15.1" says much more than "p = 0.028".
- **Compact letter display.** With many groups, groups with no significant difference between them get the same letter. In the courier example: A "a", B "ab", C "b". Groups sharing a letter cannot be told apart.
- **Say which correction you chose and why.** One sentence such as "Games-Howell was used because the variances differ" is enough.

## Problems: how to spot them, how to fix them

| Problem | How to spot it | How to fix it |
|---|---|---|
| **Many uncorrected t-tests** | The report compares 10 pairs, each at α = 0.05 | Use Tukey, Holm or Dunnett |
| **Tukey with unequal variances** | The groups' standard deviations differ by more than 2× | Welch's ANOVA + Games-Howell |
| **ANOVA not significant, hunting for pairs anyway** | ANOVA p = 0.20, but "we found a difference between A and C" | Unless it was a planned comparison, report it as exploratory |
| **Tukey when only comparisons with a control matter** | 1 control + 4 new versions, but all 10 pairs tested | Dunnett: 4 comparisons, more power |
| **Power lost with Bonferroni** | 50 tests, threshold 0.001; even real effects are missed | Holm (always at least as powerful), FDR with many tests |
| **Reporting only "significant / not significant"** | No sizes or confidence intervals for the differences | Give the difference and 95% CI for each pair |

## In Python

```python
import numpy as np
from scipy import stats
from statsmodels.stats.multitest import multipletests

A = [82, 85, 88, 75, 80]; B = [70, 72, 68, 75, 65]; C = [85, 90, 88, 92, 95]

# 1) Tukey HSD
print(stats.tukey_hsd(A, B, C))                       # p: A-B 0.002, A-C 0.028, B-C <0.001
q = stats.studentized_range.ppf(0.95, 3, 12)          # 3.77
print(q * np.sqrt(214 / 12 / 5))                      # HSD ≈ 7.13

# 2) Pooled-variance t-tests + Bonferroni / Holm
ms_w, se = 214 / 12, np.sqrt(214 / 12 * 2 / 5)
t = np.array([20, 12, 8]) / se                        # C-B, A-B, C-A
p = 2 * stats.t.sf(t, 12)
print(multipletests(p, method='bonferroni')[1])       # 0.00002, 0.002, 0.033
print(multipletests(p, method='holm')[1])             # 0.00002, 0.0015, 0.011

# 3) Dunnett: A is the control group
print(stats.dunnett(B, C, control=A).pvalue)          # 0.001, 0.021

# 4) Games-Howell (pip install pingouin)
# import pingouin as pg, pandas as pd
# df = pd.DataFrame({'courier': list('AAAAAABBBBBBCCCCCC'),
#                    'time': [30,32,29,31,33,30, 25,45,35,20,50,40, 38,40,37,41,39,40]})
# pg.welch_anova(data=df, dv='time', between='courier')       # F ≈ 44.8
# pg.pairwise_gameshowell(data=df, dv='time', between='courier')

# 5) Dunn (pip install scikit-posthocs)
# import scikit_posthocs as sp
# sp.posthoc_dunn([s1, s2, s3], p_adjust='bonferroni')
```

## Common mistakes

- **Skipping ANOVA and running all the t-tests directly.** *How to spot it:* no correction, many "significant" pairs. *Fix:* either ANOVA + post-hoc, or adjust the t-tests' p-values with Holm.
- **Using Tukey in every case.** With unequal variances Tukey can miss real differences or find false ones. *Fix:* look at the groups' standard deviations first; if they differ a lot, use Games-Howell.
- **Testing all pairs when there is a control group.** Unneeded comparisons cost power. *Fix:* if the question is "is the new one better than the old?", use Dunnett.
- **Making Bonferroni the default.** Holm gives the same protection with more power. *Fix:* use Holm instead of Bonferroni.
- **Saying "there is no difference between A and B".** Not being significant does not show the difference is zero; the confidence interval may be wide. *Fix:* say "we cannot tell them apart with this data" and give the interval.

## Test yourself

<details><summary><b>1. There are 6 groups and you compare every pair with an uncorrected t-test. How many tests, and roughly what is the chance of at least one false alarm?</b></summary>

The number of pairs is $6 \times 5 / 2 = 15$. If the tests were independent, $1 - 0.95^{15} \approx$ **54%**. So even with no differences at all, about every other study finds at least one "significant" difference.
</details>

<details><summary><b>2. An e-commerce site compares its current checkout page with 3 new designs. Which post-hoc test fits best?</b></summary>

**Dunnett.** The only question is "is each new design different from the current one?". Instead of Tukey testing all pairs (6 pairs), only 3 comparisons are made and the test is more powerful.
</details>

<details><summary><b>3. Holm-adjusted p-values are 0.004, 0.030 and 0.060. If the raw p-values are 0.0013, 0.015 and 0.060, how was Holm computed?</b></summary>

The sorted raw p-values are multiplied by 3, 2 and 1: $0.0013 \times 3 = 0.004$; $0.015 \times 2 = 0.030$; $0.060 \times 1 = 0.060$. The first two comparisons are significant at α = 0.05, the third is not. With Bonferroni (all × 3) they would be 0.004, 0.045 and 0.18; Holm is more generous to the second pair.
</details>

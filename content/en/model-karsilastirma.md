## Why does this topic exist?

An agritech company has built two models that recognise plant diseases from leaf photos. On the same test set of 300 photos, model A scores 91% accuracy and model B scores 93%. Should we deploy B? Is a two-point gap a real advantage, or the luck of these 300 photos? Could the ranking flip on another 300?

This question should be asked in every model comparison, because a test set is a small sample drawn from an endless population. [Hypothesis tests](#hipotez-mantigi) are the general answer to it. But when two models are evaluated on the same test set, the measurements are **paired** (every photo appears for both models), and tests that use this structure are both more correct and more powerful. This page first covers the **McNemar test** for a single test set, then the right and wrong tests for comparisons made with cross-validation.

> **In real life:** before approving a new credit scoring model to replace the old one, a bank's model risk unit compares both on the same 12-month backtest data. The report doesn't just say "the new model is 0.012 better in AUC"; it also gives the confidence interval of the difference and the p-value of a paired test. If the difference can be explained by chance, the extra complexity of the new model is not accepted.

**In short:** a small difference between two models on the same test set can come from luck; since they were measured on the same examples, they must be compared with paired tests.

## The McNemar test

The definition: the McNemar test looks only at the examples in the same test set that **just one** model gets right. We write each example's result for the two models in a 2×2 table:

| | B right | B wrong |
|---|---|---|
| **A right** | both right | $b$ (only A right) |
| **A wrong** | $c$ (only B right) | both wrong |

Examples that both models get right, or both get wrong, say nothing about the difference between them: on those, the models are "tied". The difference comes only from the examples where they **disagree**. If the two models are equally good ($H_0$), we expect A to be right on half of the disagreements and B on the other half, so $b$ and $c$ should be close.

$$\chi^2 = \frac{(|b-c|-1)^2}{b+c}$$

**Terms:**
- $b$: the number of examples only the first model (A) gets right; $c$: the number only the second model (B) gets right.
- $b + c$: the number of examples where the two models disagree; this is the test's real "sample size".
- $-1$: the continuity correction (Edwards), so that the continuous chi-square distribution fits discrete counts better when numbers are small. The uncorrected version is $(b-c)^2/(b+c)$.
- $\chi^2$: under $H_0$ it is approximately chi-square distributed with 1 degree of freedom; values above 3.84 are significant at the 5% level.

**The exact version.** When $b + c$ is small (roughly below 25), a binomial test is used instead of the chi-square approximation: under $H_0$, $b$ follows a binomial distribution with $n = b + c$ trials and success probability 0.5. This asks: "if they were flipping a coin on the examples where they disagree, how likely is a split this lopsided?" Sources differ here: some give the continuity-corrected formula, while many recent sources recommend the exact binomial test in every case, since a computer calculates it easily.

**Hand example.** On 200 leaf photos: both right 150, only A right 25, only B right 10, both wrong 15. A's accuracy is $175/200 = 0.875$, B's is $160/200 = 0.80$.

- Uncorrected: $\chi^2 = (25 - 10)^2/35 = 6.43$, $p = 0.011$.
- With continuity correction: $\chi^2 = (15 - 1)^2/35 = 5.60$, $p = 0.018$.
- Exact binomial test: the two-sided probability of 25 or a more extreme result in 35 trials, $p = 0.017$.

All three say A is better at the 5% level. Had we compared the same two accuracies (0.875 and 0.80) with a two-proportion test that ignores the pairing, we would get $p = 0.042$: still significant, but much more borderline. The unpaired test also counts the variance of the 165 "tied" examples and finds it harder to see the difference through the noise.

**In short:** the McNemar test looks only at the examples where the two models disagree and tests whether each is right equally often on them; for small counts the exact binomial version is used.

## Simulation: the power of pairing

<!-- sim -->

**How to read the chart:** the horizontal axis is the number of examples in the test set, and the vertical axis is the probability that the test detects an accuracy difference that really exists at the 5% level (the test's **power**). The blue curve is the McNemar test, the yellow dashed curve is the unpaired two-proportion test, the grey dashed line is the conventional 80% power target, and the orange vertical line is the test set size you chose. The table shows the expected 2×2 table at that size. The tiles give the power of both tests, the number of examples needed for 80% power, and the expected $b$ and $c$.

With the default settings (accuracies 85% and 87%, error correlation on the same examples 0.6), with 1,000 examples McNemar has 53% power and the unpaired test 25%. For 80% power McNemar needs 1,900 examples and the unpaired test 4,750. Raising the correlation to 0.9 brings McNemar's need down to 500 examples: when the models mostly fail on the same examples, the few examples where they disagree say a lot. Lowering the correlation to 0 makes the two tests equal. Making the two accuracies equal drops the power to 5%: when there is no difference, the test still says "significant" 5% of the time by chance, which is exactly the level we chose.

## More than two models: Cochran's Q test

McNemar compares two models. If there are three or more models on the same test set, first use **Cochran's Q test**, which tests them all together. The logic is the same as McNemar's: only the examples where the models give **different** results carry information.

- $H_0$: all models have the same accuracy ($p_A = p_B = p_C$).
- $H_1$: at least one model's accuracy differs from the others.

The test statistic, with $k$ models and $R_i$ = "how many models got example $i$ right":

$$Q = (k-1)\,\frac{k\sum_j C_j^2 - N^2}{kN - \sum_i R_i^2}$$

- $C_j$: the number of examples model $j$ got right.
- $N$: the total of all correct answers ($\sum_j C_j$).
- $R_i$: the number of models that got example $i$ right (0 to $k$).

If $H_0$ is true, $Q$ approximately follows a chi-square distribution with $k - 1$ degrees of freedom.

**Worked example:** 12 test examples, 3 models (1 = correct).

| Example type | A | B | C | How many | $R_i$ |
|---|---|---|---|---|---|
| All correct | 1 | 1 | 1 | 5 | 3 |
| All wrong | 0 | 0 | 0 | 1 | 0 |
| A and B correct | 1 | 1 | 0 | 2 | 2 |
| Only A correct | 1 | 0 | 0 | 2 | 1 |
| A and C correct | 1 | 0 | 1 | 1 | 2 |
| Only B correct | 0 | 1 | 0 | 1 | 1 |

- Correct counts: $C_A = 10$, $C_B = 8$, $C_C = 6$ (accuracy 83%, 67%, 50%). $N = 24$.
- $\sum C_j^2 = 100 + 64 + 36 = 200$.
- $\sum R_i^2 = 5 \cdot 9 + 1 \cdot 0 + 2 \cdot 4 + 2 \cdot 1 + 1 \cdot 4 + 1 \cdot 1 = 60$.
- $Q = 2 \cdot \dfrac{3 \cdot 200 - 576}{3 \cdot 24 - 60} = 2 \cdot \dfrac{24}{12} = 4.0$.
- For a chi-square with 2 degrees of freedom, the p-value $= e^{-4/2} \approx 0.135$.

**Decision:** $0.135 > 0.05$, so $H_0$ can't be rejected. **Conclusion:** although accuracies of 83%, 67% and 50% look very different, 12 examples aren't enough to show the difference isn't chance. If the same table were 5 times larger (60 examples), $Q = 20$ and the p-value 0.00005: the difference would be real.

**What if $H_0$ is rejected?** Cochran's Q only says "at least one differs", not which. Next, compare the models in pairs with McNemar and correct for multiple comparisons (Bonferroni: with 3 comparisons the threshold for each is $0.05/3 = 0.017$).

**The F-test alternative:** there is also an F-test that asks the same question with the F distribution instead of chi-square; on small samples it is a little more accurate. In Python, the `mlxtend.evaluate` module computes both with `cochrans_q` and `ftest`.

**How it differs from the Friedman test:** Cochran's Q looks at example-by-example right/wrong results on **one test set**. The Friedman test compares models by the ranks of their scores on **several data sets**.

## When one test set isn't enough: comparing with cross-validation

The McNemar test assumes a single training set and a single test set. Since each model is trained once, it ignores the randomness in training (which examples landed in training, the random seed). When data are small, comparing the two models on every fold of a cross-validation looks attractive. But there is a common and dangerous mistake here.

**The wrong way: a plain t-test on fold differences.** Ten repetitions of 10-fold cross-validation give 100 accuracy differences, and running a paired t-test on them is tempting. But these 100 differences are not independent: each fold's training set overlaps 89% with the other folds' training sets, and the same examples are tested again and again. The t-test underestimates the variance of the differences and finds almost every difference "significant". Dietterich (1998) showed this pushes the false alarm rate far above 5%.

**The corrected t-test (Nadeau and Bengio, 2003).** It inflates the variance to account for the overlap:

$$t = \frac{\bar d}{\sqrt{\left(\dfrac{1}{k} + \dfrac{n_{\text{test}}}{n_{\text{train}}}\right)\hat\sigma^2_d}}$$

**Terms:**
- $\bar d$: the mean of the accuracy differences over the $k$ folds; $\hat\sigma^2_d$: the sample variance of the differences.
- $k$: the total number of folds (10 repeats × 10 folds = 100).
- $n_{\text{test}}/n_{\text{train}}$: the ratio of test to training set size, $1/9$ in 10-fold CV. This term stands for the extra uncertainty created by the correlation between folds. The naive t-test does not have it; it only has $1/k$.
- $t$: compared with a t distribution with $k - 1$ degrees of freedom.

**The 5×2 CV paired t-test (Dietterich, 1998).** The data are split into two halves at random 5 times; in each split, both models are first trained on one half and tested on the other, then the other way round. Because the two halves don't overlap, the variance is estimated more honestly; the statistic follows a t distribution with 5 degrees of freedom. The false alarm rate is low, but power is limited because each model is trained on only half the data.

**The paired bootstrap.** On a single test set, resampling the examples with replacement and computing the difference of the two models each time gives a confidence interval for the difference. It works for any metric besides accuracy (AUC, F1, NDCG). For a difference in AUC the DeLong test is also common ([ROC page](#roc-pr)).

**Comparing across many datasets.** If the question is whether a method is better in general (in a paper, for example), Demšar (2006) recommends the Wilcoxon signed-rank test over datasets ([non-parametric tests](#nonparametrik)), and for more than two methods the Friedman test followed by the Nemenyi comparison.

**In short:** running a plain t-test on cross-validation fold differences is wrong because the folds overlap; use the corrected t-test, the 5×2 CV test or the paired bootstrap instead.

## Experiment: the same two models, six methods

The code in the Python section compares a random forest (A) with a histogram gradient boosting model (B) on synthetic features of 1,200 leaf photos (30% diseased). The results:

| Method | Difference (B − A) | p-value |
|---|---|---|
| Single test set (300 photos): exact McNemar | 0.020 (0.91 vs 0.93) | 0.180 |
| Same test set: unpaired two-proportion test (wrong) | 0.020 | 0.367 |
| Same test set: paired bootstrap 95% interval | −0.003 to 0.047 | (interval contains 0) |
| 10×10 CV: naive paired t-test (wrong) | 0.0145 | 1.7 × 10⁻⁹ |
| 10×10 CV: corrected t-test | 0.0145 | 0.059 |
| 5×2 CV paired t-test | | 0.270 |

How to read the table: each row asks the same question ("is B really better?") with a different method. In the test set, the models gave the same result on 286 of 300 photos; of the 14 photos where they disagreed, B was right on 10 and A on 4. McNemar says this can be explained by chance (p = 0.18). The naive CV t-test, however, finds the difference nearly certain (p = 1.7 × 10⁻⁹): that is false certainty created by overlapping folds. The corrected t-test gives p = 0.059: the difference is probably real but not proven at the 5% level. The honest conclusion here is: B looks slightly better, but with the data we have we cannot say so with confidence; more test data should be collected, or the decision should weigh the size of the difference against what B costs.

**Statistical significance is not the same as practical importance.** On a very large test set even a difference of 0.001 can come out "significant", yet it may not be worth the cost of switching models. Next to a p-value, always report the size of the difference and its confidence interval.

## In Python

```python
import numpy as np, pandas as pd
from scipy import stats
from statsmodels.stats.contingency_tables import mcnemar
from sklearn.datasets import make_classification
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier

# plant disease photos reduced to 30 image features; 1,200 leaves, 3 in 10 diseased
X, y = make_classification(n_samples=1200, n_features=30, n_informative=10, n_redundant=5, weights=[0.7],
                           class_sep=0.8, random_state=6)
A = RandomForestClassifier(n_estimators=300, random_state=0, n_jobs=-1)
B = HistGradientBoostingClassifier(random_state=0)

# 1) McNemar on a single test set
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.25, stratify=y, random_state=0)
ra = A.fit(X_tr, y_tr).predict(X_te) == y_te
rb = B.fit(X_tr, y_tr).predict(X_te) == y_te
table = [[np.sum(ra & rb), np.sum(ra & ~rb)], [np.sum(~ra & rb), np.sum(~ra & ~rb)]]
print("accuracy A", ra.mean().round(4), "| B", rb.mean().round(4), "| table [[both right, only A], [only B, both wrong]]:", [[int(v) for v in row] for row in table])
print("McNemar exact p:", round(mcnemar(table, exact=True).pvalue, 4),
      "| chi2 with continuity:", round(mcnemar(table, exact=False, correction=True).statistic, 3),
      "p:", round(mcnemar(table, exact=False, correction=True).pvalue, 4))
n = len(y_te); pa, pb = ra.mean(), rb.mean(); pp = (pa + pb) / 2
z = (pb - pa) / np.sqrt(pp * (1 - pp) * 2 / n)
print("unpaired two-proportion z test p (wrong here):", round(2 * stats.norm.sf(abs(z)), 4))

# 2) paired bootstrap for the accuracy difference on the same test set
r = np.random.default_rng(0)
d = [(rb[i].mean() - ra[i].mean()) for i in (r.integers(0, n, n) for _ in range(5000))]
print("bootstrap 95% CI for accuracy(B) - accuracy(A):", np.percentile(d, [2.5, 97.5]).round(4))

# 3) cross-validation: naive paired t-test and corrected t-test (Nadeau and Bengio)
diffs = []
for rep in range(10):                                                    # 10 x 10-fold CV
    cv = StratifiedKFold(10, shuffle=True, random_state=rep)
    diffs.extend(cross_val_score(B, X, y, cv=cv) - cross_val_score(A, X, y, cv=cv))
diffs = np.array(diffs); k = len(diffs); n_te, n_tr = len(y) / 10, len(y) * 9 / 10
t_naive = diffs.mean() / (diffs.std(ddof=1) / np.sqrt(k))
t_corr = diffs.mean() / np.sqrt((1 / k + n_te / n_tr) * diffs.var(ddof=1))
print(f"mean CV accuracy difference {diffs.mean():.4f} over {k} folds")
print(f"naive t = {t_naive:.2f}, p = {2 * stats.t.sf(abs(t_naive), k - 1):.2e} | "
      f"corrected t = {t_corr:.2f}, p = {2 * stats.t.sf(abs(t_corr), k - 1):.4f}")

# 4) Dietterich's 5x2 CV paired t-test
p_diff, s2 = [], []
for rep in range(5):
    X1, X2, y1, y2 = train_test_split(X, y, test_size=0.5, stratify=y, random_state=100 + rep)
    pd_ = []
    for (Xa, ya, Xb, yb) in [(X1, y1, X2, y2), (X2, y2, X1, y1)]:
        pd_.append(B.fit(Xa, ya).score(Xb, yb) - A.fit(Xa, ya).score(Xb, yb))
    m = np.mean(pd_); s2.append((pd_[0] - m) ** 2 + (pd_[1] - m) ** 2); p_diff.append(pd_[0])
t52 = p_diff[0] / np.sqrt(np.mean(s2))
print(f"5x2cv t = {t52:.2f}, p = {2 * stats.t.sf(abs(t52), 5):.4f}")
```

Output:

```
accuracy A 0.91 | B 0.93 | table [[both right, only A], [only B, both wrong]]: [[269, 4], [10, 17]]
McNemar exact p: 0.1796 | chi2 with continuity: 1.786 p: 0.1814
unpaired two-proportion z test p (wrong here): 0.3666
bootstrap 95% CI for accuracy(B) - accuracy(A): [-0.0033  0.0467]
mean CV accuracy difference 0.0145 over 100 folds
naive t = 6.64, p = 1.68e-09 | corrected t = 1.91, p = 0.0592
5x2cv t = 1.24, p = 0.2700
```

The key points of the code: `statsmodels`' `mcnemar` function takes the 2×2 table and computes the exact or chi-square version. In this table only 14 examples disagree ($b + c$), so the exact test fits better; the chi-square version gives a close result too. In the 5×2 CV test, following Dietterich's definition, only the first difference of the first repetition is used in the numerator; the denominator is the mean of all repetitions' variances.

## Common problems and how to fix them

**Comparing two models on different test sets.** Accuracies measured on different sets can differ just because of how hard the examples are. *Fix:* always use the same test set and the same folds; keep the predictions and compare them with paired tests.

**A naive t-test on cross-validation folds.** In the experiment it gave p = 1.7 × 10⁻⁹ against 0.059 for the corrected test. *Fix:* Nadeau and Bengio's corrected t-test, the 5×2 CV test, or a bootstrap over folds in repeated CV.

**Picking a model by looking at the test set, then testing on the same set.** If many models are tried and the best one is found "significant" on the same test set, you have a multiple comparison problem. *Fix:* select on validation data and use the test set only for the final comparison; with many comparisons, apply a [multiple testing correction](#coklu-test).

**Reporting only a p-value.** Significance doesn't tell you the size of the difference. *Fix:* report the difference, its confidence interval and its practical importance (for example, how many fewer wrong decisions per year) together.

**The chi-square approximation with few disagreements.** When $b + c$ is below 25 the approximation is rough. *Fix:* the exact binomial version.

**McNemar for metrics other than accuracy.** McNemar is designed for right/wrong outcomes. *Fix:* for AUC, the DeLong test or a bootstrap; for metrics like F1 or NDCG, a paired bootstrap or a permutation test.

**In short:** the common mistakes in model comparison are different test sets, a naive t-test on folds, selecting on the test set, reporting only a p-value, the chi-square approximation with small counts, and using McNemar on metrics it wasn't built for.

## Test yourself

<details><summary>1. Only A right: 30, only B right: 18. What is the continuity-corrected McNemar statistic? Is it significant at the 5% level?</summary>

$\chi^2 = (|30 - 18| - 1)^2/48 = 121/48 = 2.52$. It is below 3.84, so it is not significant at the 5% level.
</details>

<details><summary>2. Two models have the same accuracy (90%) on 1,000 examples. What can you say about b and c in the McNemar table?</summary>

If the accuracies are equal, then $b = c$ (the number of examples A gets right and B gets wrong equals the reverse). The statistic is 0. But $b$ and $c$ themselves can be large: if the two models fail on very different examples, combining them ([stacking](#stacking)) may help.
</details>

<details><summary>3. On a test set, both right 900, both wrong 80, only A right 12, only B right 8. A friend says "we tested on 1,000 examples, the result is reliable". What do you say?</summary>

The difference is decided not by the 1,000 examples but by the 20 disagreements. A 12 to 8 split is easily explained by chance (exact binomial p ≈ 0.50). What matters is the number of disagreements, not the size of the test set.
</details>

<details><summary>4. You ran a naive t-test on the 10 differences of a 10-fold CV and found p = 0.003. How does the denominator change in the corrected t-test?</summary>

In the naive test the variance factor is $1/k = 0.1$; in the corrected test it is $1/k + 1/9 = 0.211$. The denominator grows by about $\sqrt{2.11} \approx 1.45$ times, the t statistic shrinks by the same factor and the p-value grows.
</details>

<details><summary>5. A new model is 0.3 points more accurate than the old one, and on a 200,000-example test set McNemar gives p = 0.001. Should you switch right away?</summary>

Not necessarily. The difference is statistically significant but small. Weigh the cost of switching (retraining, monitoring, explainability, latency) against the value of the 0.3-point gain (for example, how many fewer wrong decisions per year and what that is worth).
</details>

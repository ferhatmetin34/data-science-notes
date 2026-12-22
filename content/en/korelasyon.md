## Why this topic?

"Do people who study more get higher scores?", "Does the price go down as the flat gets older?", "Do customers who call support more often leave?" All of these ask whether two variables **move together**. **Covariance** and **correlation** turn that question into a number.

Correlation is probably the most used and most misused number in data science. It's used for feature selection, for spotting redundant features, for finding leakage, and in every EDA report. It's also behind countless wrong headlines, because a correlation says nothing about **why** two things move together.

> **In real life:** A streaming platform finds that users who rate more films watch more hours per month (r = 0.6). Good to know for engagement dashboards. But "let's force users to rate films so they watch more" doesn't follow: heavy watchers simply have more films to rate.

## Covariance: "moving together"

Take each observation and ask two questions: is x above or below its mean? Is y above or below its mean?

- Both above, or both below → the product $(x_i - \bar{x})(y_i - \bar{y})$ is **positive**: this point "votes" for moving together.
- One above, one below → the product is **negative**: this point votes for moving in opposite directions.

**Covariance** is the average of those votes:

$$\text{Cov}(X,Y) = \frac{1}{n-1}\sum_{i=1}^{n} (x_i - \bar{x})(y_i - \bar{y})$$

- $x_i, y_i$: the values of the $i$-th observation on the two variables; $\bar{x}, \bar{y}$: the means; $n$: the number of observations.

Picture it: draw a **rectangle** from the point to where the two mean lines cross. Its area is the size of the product. The area counts as plus for points that move together and as minus for points that move apart. You'll see these rectangles in the simulation below.

**Worked example.** 5 students, hours studied and exam score:

| Student | Hours $x$ | Score $y$ | $x - \bar{x}$ | $y - \bar{y}$ | Product |
|---|---|---|---|---|---|
| 1 | 1 | 50 | −2 | −14 | 28 |
| 2 | 2 | 55 | −1 | −9 | 9 |
| 3 | 3 | 65 | 0 | 1 | 0 |
| 4 | 4 | 70 | 1 | 6 | 6 |
| 5 | 5 | 80 | 2 | 16 | 32 |

$\bar{x} = 3$, $\bar{y} = 64$. Sum of products = 75. Cov = 75 / 4 = **18.75** (hours × points).

**The problem with covariance:** its size depends on the units. Measure the study time in minutes instead of hours and the covariance becomes 1,125, although nothing about the relationship changed. So you can read the **sign** of a covariance, but not its **size**.

Note: the covariance of a variable with itself is its variance: $\text{Cov}(X,X) = s_X^2$.

## Pearson correlation: covariance without units

Divide the covariance by both standard deviations, and the units cancel:

$$r = \frac{\text{Cov}(X,Y)}{s_X \, s_Y}, \qquad -1 \le r \le 1$$

For the students: $s_X = 1.58$, $s_Y = 11.94$, so $r = 18.75 / (1.58 \times 11.94) = $ **0.99**. In minutes it's still 0.99.

How to read $r$:
- **+1:** all points on a rising straight line. **−1:** all on a falling straight line. **0:** no **linear** relationship.
- A rough guide for |r|: < 0.1 negligible, 0.1–0.3 weak, 0.3–0.7 moderate, > 0.7 strong. (It depends a lot on the field: in social sciences 0.3 is notable, in physics 0.9 may be disappointing.)
- $r^2$ is the share of the variance of y "explained" by a straight line in x. r = 0.5 → only 25%.
- **r is not the slope.** A steep line with noisy points can have a lower r than a flat line with tight points.

<!-- sim:corrlab -->

Things to try:
- "Positive linear": drag one point far to the bottom-right. Watch a single pink rectangle drag r down.
- "No relation + 1 outlier": Pearson says there's a relationship, Spearman and Kendall barely move. Drag the top-right point into the cloud and Pearson collapses.
- "Monotonic but curved": Spearman ≈ 1, Pearson smaller.
- "U shape": all three are near 0, yet y is almost a function of x.

## Spearman and Kendall: correlation of ranks

**Spearman's ρ** replaces each value with its **rank** (1st, 2nd, 3rd, ...) and computes Pearson on the ranks. So it measures whether the relationship is **monotonic** (always going up, or always going down), not whether it's a straight line.

$$\rho = 1 - \frac{6 \sum d_i^2}{n(n^2 - 1)} \quad (d_i = \text{rank difference, no ties})$$

- $\rho$: the Spearman correlation; $d_i$: the difference between the two ranks of observation $i$; $n$: the number of observations.

**By hand.** Two judges rank 5 wines. The first ranks them 1, 2, 3, 4, 5; the second 2, 1, 3, 5, 4. The squared rank differences are 1, 1, 0, 1, 1, with a sum of 4. $\rho = 1 - \frac{6 \times 4}{5 \times 24} = 0.8$: the judges largely agree.

Advantages: robust to outliers (the most extreme point is just "rank n", however far it is), works for **ordinal** data (satisfaction 1–5, education level), and catches curved but monotonic relations (e.g. salary vs years of experience, which flattens out).

**Kendall's τ** looks at **pairs** of observations. A pair is **concordant** if the one with the larger x also has the larger y, and **discordant** otherwise.

$$\tau = \frac{(\#\text{concordant}) - (\#\text{discordant})}{n(n-1)/2}$$

**By hand.** The same 5 wines give $5 \times 4 / 2 = 10$ pairs. The judges disagree on only two: 1 vs 2 and 4 vs 5. Concordant 8, discordant 2: $\tau = (8 - 2)/10 = 0.6$.

It reads directly as a probability: τ = 0.4 means a randomly chosen pair is 40 percentage points more likely to be concordant than discordant. It's usually smaller in size than Spearman, and better behaved for small samples and many ties.

> **In real life:** Two judges rank 10 wines. Pearson on their scores isn't the right tool: one judge scores between 60 and 70, the other between 20 and 95. What matters is whether they put the wines in the same **order**. Spearman or Kendall answers that. Search engines use Kendall's τ in the same way to compare two rankings of results.

| | Pearson | Spearman | Kendall |
|---|---|---|---|
| Measures | Linear relation | Monotonic relation | Monotonic relation (pairs) |
| Data | Numeric | Numeric or ordinal | Numeric or ordinal |
| Outliers | Very sensitive | Robust | Robust |
| Interpretation | $r^2$ = variance explained | Pearson of ranks | P(concordant) − P(discordant) |

## Correlation for categorical variables

| Variables | Measure | Idea |
|---|---|---|
| Numeric – binary (0/1) | **Point-biserial** | Pearson with the 0/1 variable. Large when the two groups' means differ a lot relative to the spread |
| Binary – binary | **Phi (φ)** | Pearson on two 0/1 variables. For a confusion matrix it's called **MCC** |
| Categorical – categorical (any number of levels) | **Cramér's V** | Based on the χ² test: how far the crosstab is from "independent". 0 to 1, no direction |
| Numeric – categorical (many levels) | **Correlation ratio η** | Its square (η²) is the share of the variance of the numeric variable explained by the groups |

**Worked example (phi and Cramér's V).** The churn table from the previous topic:

| | Stayed | Left | Total |
|---|---|---|---|
| Monthly | 420 | 180 | 600 |
| Yearly | 380 | 20 | 400 |
| Total | 800 | 200 | 1000 |

$$\varphi = \frac{ad - bc}{\sqrt{(a+b)(c+d)(a+c)(b+d)}} = \frac{420 \cdot 20 - 180 \cdot 380}{\sqrt{600 \cdot 400 \cdot 800 \cdot 200}} = \frac{-60{,}000}{195{,}959} = -0.31$$

- $a, b, c, d$: the four cells of the 2×2 table (top row $a, b$; bottom row $c, d$). The sums in the denominator are the row and column totals.

The sign depends on how you code the categories (here: yearly and leaving are negatively associated). For a 2×2 table, Cramér's V = |φ| = **0.31**, a moderate association. Also $\chi^2 = N \varphi^2 = 1000 \times 0.094 = 94$.

> **In real life:** A bank wants to know which categorical fields relate to loan default: city (81 levels), occupation (40 levels), marital status (4 levels). A Cramér's V for each field against "default yes/no" ranks them in a single table, even though the fields have different numbers of levels.

## Correlation matrix and heatmap

With many numeric columns, compute the correlation of **every pair** and put them in a matrix. It's symmetric, with 1s on the diagonal. A **heatmap** colours the cells so patterns jump out.

<!-- fig:corrheat -->

What to look for:
- **Which features relate most to the target?** (A first, rough feature ranking.)
- **Which features relate strongly to each other?** (|r| > 0.8 → they carry the same information: **multicollinearity**.)
- **Suspiciously high correlation with the target** (r = 0.98)? Often **leakage**: the feature was computed from the target or recorded after it.

## Anscombe's quartet: always plot first

<!-- fig:anscombe -->

Four datasets with the same means, variances, correlation (0.816) and regression line. Only one of them is described well by "r = 0.82". **A correlation coefficient never replaces a scatter plot.**

## Is the correlation real? (a test)

A sample correlation is never exactly 0, even for independent variables. To check whether an observed r could be just chance, test it.

The ideas H0, α and p used here are explained from scratch later, in the hypothesis testing part. For now this is enough: H0 is the assumption "there is no relation". p is the probability of a result this strong appearing by chance when there really is no relation. If p is below the limit α (here 5%), we give up H0.

**Example.** For 30 customers, the correlation between number of support calls and months as a customer is r = −0.40. Is that real?

- **H0:** there is no linear relationship in the population. $\rho = 0$.
- **H1:** there is a linear relationship. $\rho \neq 0$.
- **Test statistic:** $t = \dfrac{r\sqrt{n-2}}{\sqrt{1-r^2}} = \dfrac{-0.40 \times \sqrt{28}}{\sqrt{1 - 0.16}} = \dfrac{-2.117}{0.917} = -2.31$, with $n - 2 = 28$ degrees of freedom.
- **Decision:** the critical value at α = 0.05 (two-sided, df = 28) is ±2.048. |−2.31| > 2.048, so p ≈ 0.029 < 0.05: **reject H0**.
- **Conclusion:** customers with more support calls tend to have been customers for fewer months. With n = 30 this is unlikely to be pure chance. (It still doesn't say which causes which.)

The other side: with n = 10,000, even r = 0.03 is "significant" (p < 0.01), but it explains 0.09% of the variance. **Significant does not mean important.** Always report r (the effect size) and a confidence interval, not just p.

## Beyond linear: mutual information

Pearson, Spearman and Kendall all miss a U shape, a circle or a sine wave. **Mutual information (MI)** from information theory measures **any** kind of dependence: how much knowing X reduces the uncertainty about Y. MI = 0 only if the variables are truly independent.

- `sklearn.feature_selection.mutual_info_regression` / `mutual_info_classif` estimate it from data (with k-nearest neighbours).
- Downsides: no sign (no "positive/negative"), no fixed upper bound for continuous variables, and it needs more data.
- Other options: **distance correlation** (0 only under independence), or simply plotting.

> **In real life:** A model for energy demand: temperature vs electricity use has r ≈ 0.05. But use is high on cold days (heating) **and** hot days (air conditioning): a U shape. Pearson says "useless feature", MI says "one of the most important". A tree model, or the feature |temperature − 18°C|, captures it.

## Correlation is not causation

Ice cream sales and drowning deaths are strongly correlated. Ice cream doesn't cause drowning: **hot weather** drives both.

```mermaid
graph TD
  T[Hot weather] --> I[Ice cream sales]
  T --> D[Swimming → drownings]
  I -. correlation, no arrow .- D
```

When A and B are correlated, possible explanations are:
1. **A causes B.**
2. **B causes A** (reverse causation): cities with more police have more crime. More likely: more crime → more police.
3. **A third variable C causes both** (**confounder**): ice cream, drownings and summer.
4. **Selection:** the data only contains a filtered group (e.g. only admitted students, only customers who complained). We look at this in "Data traps".
5. **Chance:** test 1,000 pairs of unrelated variables and some will correlate strongly. Two time series with trends (e.g. two quantities that both grow every year) almost always correlate (**spurious correlation**).

To claim causation you need an experiment (A/B test, randomization) or causal inference methods. They have their own part later on.

## Where it shows up in ML

This table is a bridge to later topics. If you don't know these model names yet, you can skip it for now.

| Place | How correlation is used |
|---|---|
| Feature selection (filter) | Rank features by \|r\|, Spearman or MI with the target; a quick first pass |
| Multicollinearity | Highly correlated features make linear model coefficients unstable; check with the heatmap or **VIF** |
| Redundancy | Drop one of two features with \|r\| > 0.95 to make the model simpler and faster |
| Leakage hunt | A feature with r ≈ 1 with the target is suspicious |
| PCA | PCA is an eigen-decomposition of the covariance (or correlation) matrix |
| Model evaluation | Spearman between predicted and true values for ranking tasks; MCC (phi) for classification |
| Time series | Autocorrelation: the correlation of a series with its own past |

## Problems and how to fix them

**1. One outlier creates (or hides) a correlation.**
- *Detect:* scatter plot; Pearson and Spearman differ a lot; recompute r without the most extreme point.
- *Fix:* investigate the point (error or real?); report Spearman/Kendall; use robust methods.
- *Example:* 29 random points (r ≈ 0) plus one point far in the corner → r ≈ 0.4. Spearman stays near 0.1. Removing the point gives r ≈ 0.

**2. A strong but nonlinear relation looks like "no relation".**
- *Detect:* r ≈ 0 but the scatter plot shows a pattern; MI is high.
- *Fix:* use MI or distance correlation for screening; transform the feature (e.g. square, |x − c|); use models that capture nonlinearity (trees, splines).

**3. Restricted range hides a correlation.**
- *Detect:* the data only covers a narrow part of the possible range (e.g. only admitted students, only approved loans).
- *Fix:* be aware that r inside the group underestimates r in the whole population; collect data across the full range if possible.
- *Example:* entrance exam score vs university GPA has r ≈ 0.5 among all applicants, but among admitted students (all high scorers) it's only ≈ 0.2.

**4. Multicollinearity.**
- *Detect:* |r| > 0.8 between features; VIF > 5–10; linear model coefficients flip sign or change a lot when you drop a feature.
- *Fix:* drop or combine one of the features (e.g. m² per room), use Ridge regularization, or PCA.

**5. Spurious correlation between trending time series.**
- *Detect:* both series have a trend; r is high on the raw values but small on the changes.
- *Fix:* correlate the **differences** (month-over-month changes) or detrended series.

**6. Many comparisons.**
- *Detect:* you computed correlations for hundreds of pairs and report the highest.
- *Fix:* expect some large r by chance; validate on new data or correct for multiple testing (in the hypothesis testing part).

## Python

```python
import numpy as np
import pandas as pd
from scipy import stats
import seaborn as sns

hours = np.array([1, 2, 3, 4, 5])
score = np.array([50, 55, 65, 70, 80])
print(np.cov(hours, score)[0, 1])             # 18.75
print(np.corrcoef(hours, score)[0, 1])        # 0.993

r, p = stats.pearsonr(hours, score)
rho, p_s = stats.spearmanr(hours, score)
tau, p_k = stats.kendalltau(hours, score)

# Correlation matrix and heatmap
df = pd.DataFrame(np.random.default_rng(0).normal(size=(200, 4)), columns=list("abcd"))
df["e"] = df.a * 0.9 + np.random.default_rng(1).normal(0, 0.3, 200)
corr = df.corr(method="pearson")              # or "spearman", "kendall"
mask = np.triu(np.ones_like(corr, dtype=bool), k=1)
sns.heatmap(corr, mask=mask, annot=True, fmt=".2f", cmap="RdBu_r", vmin=-1, vmax=1)

# Point-biserial (numeric vs 0/1)
discount = np.array([0, 0, 1, 1, 0, 1, 1, 0])
basket = np.array([120, 90, 210, 180, 100, 240, 160, 130])
print(stats.pointbiserialr(discount, basket))

# Cramér's V from a crosstab
table = np.array([[420, 180], [380, 20]])
chi2 = stats.chi2_contingency(table, correction=False)[0]
V = np.sqrt(chi2 / (table.sum() * (min(table.shape) - 1)))
print(round(V, 2))                            # 0.31

# Mutual information catches a U shape
from sklearn.feature_selection import mutual_info_regression
x = np.linspace(-3, 3, 500); y = x**2 + np.random.default_rng(2).normal(0, 0.5, 500)
print(np.corrcoef(x, y)[0, 1], mutual_info_regression(x.reshape(-1, 1), y))

# VIF for multicollinearity
from statsmodels.stats.outliers_influence import variance_inflation_factor
X = df.assign(const=1)
print([variance_inflation_factor(X.values, i) for i in range(X.shape[1] - 1)])
```

## Common mistakes

- **Reading r = 0 as "no relationship".** It means no **linear** relationship. Plot it.
- **Reading r as the slope.** r = 0.9 doesn't mean "y increases 0.9 per unit of x".
- **Comparing covariances across variable pairs.** Their sizes depend on units; compare correlations.
- **Averaging correlations** from different groups directly, or computing r on aggregated data (city averages) and applying it to individuals (the **ecological fallacy**).
- **Pearson on ordinal codes** with few levels (1–5): use Spearman or Kendall.
- **Concluding causation from correlation**, especially with a plausible-sounding story.

## Test yourself

<details><summary><b>1. A dataset of house prices has r = 0.85 between price and m². You change m² to square feet (1 m² = 10.76 ft²). What happens to the covariance and to r?</b></summary>

The covariance is multiplied by 10.76 (it carries the units of m²). r stays at 0.85: a linear change of units (multiply by a positive constant, add a constant) never changes the correlation. If you multiplied by a **negative** constant, r would flip its sign.
</details>

<details><summary><b>2. In a dataset, Pearson r = 0.65 and Spearman ρ = 0.12. What does the scatter plot probably look like?</b></summary>

Pearson is much larger than Spearman: the ranks barely agree, but the raw values do. The typical cause is **a few extreme points** in the corner (e.g. one or two very large customers that are large on both variables) while the bulk of the data has almost no relation. Check by plotting and by recomputing r without those points. The opposite pattern (Spearman much larger than Pearson) would point to a curved but monotonic relation.
</details>

<details><summary><b>3. In a city, the number of hospitals per district correlates positively with the number of deaths per district (r = 0.7). A councillor proposes closing hospitals. What's wrong, and which variables would you look at?</b></summary>

Several explanations other than "hospitals cause deaths":
- **Confounder:** population. Big districts have more hospitals **and** more deaths. Compare rates (deaths per 1,000 people), not counts.
- **Reverse causation / selection:** sick people go to districts with hospitals, so deaths are recorded where the hospitals are.
- Look at: population, age structure, deaths per 1,000 by place of **residence** (not place of death), and ideally deaths per patient for comparable cases.
</details>

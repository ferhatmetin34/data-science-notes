## Why this topic exists

A customer table easily grows to 500 features: 50 raw variables, 3 time windows each, ratios, differences, category shares. It is tempting to give them all to the model, but there are several problems:

- **Overfitting:** the more features, the more chances the model has to find patterns in noise. Among 1,000 random columns there are always a few that happen to correlate with the target.
- **Cost:** every feature has to be computed in production, monitored, and fixed when it breaks. If a feature's data source changes, the model breaks.
- **Interpretability:** you can explain a 15-feature model to a business unit; not a 500-feature one.
- **Distance-based models:** in high dimensions all points end up at similar distances from each other (the curse of dimensionality, see [k-NN](#knn)).

Feature selection is the set of methods for picking the features that matter. There are three main families: **filter**, **wrapper** and **embedded**.

> **In real life:** In 2002 several papers on cancer classification from gene expression data reported near-perfect accuracy by selecting a few dozen genes out of thousands. When Ambroise and McLachlan re-examined the same methods, they showed that the gene selection had been done **outside** cross-validation, on all the data: done properly, the error rates were much higher. This "selection bias" is the subject of the simulation below.

## Three approaches

| | Filter | Wrapper | Embedded |
|---|---|---|---|
| Logic | A model-independent statistical score for each feature | Train the model on different feature subsets and pick the best | The model selects while it trains |
| Speed | Very fast | Slow | Medium |
| Overfitting risk | Low | High | Medium |
| Captures interactions? | No | Yes | Partly |
| Examples | Variance threshold, correlation, ANOVA F, chi-square, mutual information | Forward, backward, RFE | Lasso, tree importance |

Filter methods are model-independent. So the selected set may not be the best set for the algorithm you will use.

## Filter methods

### Variance threshold

Features that hardly change carry no information. A column that is 0 for 99.8% of customers says something about at most 2 in 1,000 customers. A first cleaning step: drop those whose variance (or the share of their most frequent value) is below a threshold.

### Relationship with the target

| Feature type | Target type | Statistic |
|---|---|---|
| Numeric | Numeric | Pearson / Spearman correlation, F-test |
| Numeric | Categorical | ANOVA F-test |
| Categorical | Categorical | Chi-square test |
| Any | Any | **Mutual information** |

Correlation only measures a **linear** relationship. If $y = x^2$ and $x$ is symmetric between $-1$ and $1$, the correlation is **0**, yet $y$ is entirely determined by $x$. A correlation filter drops this feature.

### Mutual information

$$I(X; Y) = \sum_{x, y} p(x, y)\, \log_2 \frac{p(x, y)}{p(x)\,p(y)}$$

- $X$: a feature, $Y$: the target; $x$, $y$: the values they take.
- $p(x, y)$: the probability of seeing both together; $p(x)$, $p(y)$: the probability of each on its own.
- $I(X; Y)$: the mutual information, in bits. 0 means $X$ says nothing about $Y$.

"How many bits does knowing $X$ remove from the uncertainty about $Y$?" If X and Y are independent, $p(x,y) = p(x)p(y)$ and every term is zero. It captures non-linear relationships too.

**Worked example:** 200 customers; X = "complained in the last 3 months", Y = churn.

| | No churn | Churn | Total |
|---|---|---|---|
| No complaint | 90 | 10 | 100 |
| Complaint | 50 | 50 | 100 |
| Total | 140 | 60 | 200 |

Probabilities: $p(\text{no}, \text{stay}) = 0.45$, $p(\text{no}, \text{churn}) = 0.05$, $p(\text{yes}, \text{stay}) = 0.25$, $p(\text{yes}, \text{churn}) = 0.25$. Marginals: $p(X) = 0.5 / 0.5$, $p(Y) = 0.7 / 0.3$.

- $0.45 \log_2 \frac{0.45}{0.5 \cdot 0.7} = 0.45 \log_2 1.286 = 0.163$
- $0.05 \log_2 \frac{0.05}{0.5 \cdot 0.3} = 0.05 \log_2 0.333 = -0.079$
- $0.25 \log_2 \frac{0.25}{0.5 \cdot 0.7} = 0.25 \log_2 0.714 = -0.121$
- $0.25 \log_2 \frac{0.25}{0.5 \cdot 0.3} = 0.25 \log_2 1.667 = 0.184$

Total $I = $ **0.147 bits**. Churn's own uncertainty (entropy) is $H(Y) = 0.881$ bits; the complaint information removes about 17% of it.

### Redundant features

Two features can each be strongly related to the target and still be copies of each other: "end-of-month balance" and "average balance" with a correlation of 0.98. Filter methods select both; the second adds almost no new information. A simple fix: from pairs with very high mutual correlation (or VIF, see [Model selection](#model-secimi)), drop the one more weakly related to the target. mRMR (minimum redundancy maximum relevance) does this systematically.

## Wrapper methods

### Forward selection

Start with an empty set; at each step add the feature that raises the CV score the most; stop when the gain stops.

**Worked example:** three candidates: A (income), B (age), C (number of products). CV AUC:

| Step | Sets tried | CV AUC | Chosen |
|---|---|---|---|
| 1 | {A}, {B}, {C} | 0.70, 0.65, 0.60 | **A** |
| 2 | {A, B}, {A, C} | 0.74, 0.78 | **C** |
| 3 | {A, C, B} | 0.77 | Stop: adding B lowered the score |

Note: in step 1 C was the weakest feature, yet together with A it contributed more than B. Probably B's information overlaps with A's (age and income are correlated) while C brings something new. Filter methods cannot see this; wrappers evaluate features **together**.

**Backward elimination** does the reverse: start with everything and at each step remove the feature whose removal lowers the score least. **RFE** (recursive feature elimination) trains the model each round and drops the features with the smallest coefficients or importances; **RFECV** picks where to stop with CV.

**The price:** with $p$ features, forward selection needs about $p^2/2$ model fits (~125,000 for $p = 500$), and with this many comparisons the risk of picking sets that score high on CV by chance (overfitting to the validation set) grows.

## Embedded methods

### Lasso (L1)

Lasso penalizes the sum of the absolute values of the coefficients: $\text{loss} + \lambda \sum |\beta_j|$. Because of the corner-shaped L1 penalty, some coefficients become **exactly zero**: those features drop out of the model. The larger $\lambda$, the more features are zeroed. (Why exactly zero: [Regularization](#regularization).)

Things to watch: the features must be scaled (otherwise the penalty works by units, see [Scaling](#olcekleme)); of two highly correlated features Lasso usually keeps one arbitrarily and zeroes the other (Elastic Net tends to keep them together).

### Tree importances and their trap

Random forests and gradient boosting give an **impurity importance** for each feature: the total gain of the splits made on it. Fast but **biased**: features with many distinct values (customer ID, continuous variables) offer many split opportunities, so they can get high importance even when they carry no information.

**Permutation importance** corrects this bias: train the model, then shuffle one feature's values **on the test set** and measure the drop in score.

**Example:** the model's test AUC is 0.80.
- Shuffling "income" gives AUC 0.72: importance **0.08**.
- Shuffling "customer ID" gives AUC 0.80: importance **0**. Even if it ranks high in impurity importance, it adds nothing to test performance.

With correlated features permutation importance can mislead too: when one is shuffled the model gets the same information from the other, and both look unimportant. SHAP values are an alternative (see [SHAP and LIME](#shap-lime)).

## Selection must happen inside CV

Feature selection is also a **learning** step: it decides by looking at the target. So, like imputation and scaling, it must happen on training data only. If you select features on all the data and then cross-validate, the test folds have already influenced the selection.

<!-- sim -->

In the simulation, with no signal in any feature, the analyst who selects outside CV reports 85-95% accuracy. Done properly (selection inside each fold) the accuracy is 50%: a coin flip. The gap is largest when the number of features is much larger than the number of examples (genomics, text, wide customer tables).

## Stability

If running the same method on slightly different data (bootstrap samples) picks different features, the selected set is not reliable. A practical check: repeat the selection on 50 bootstrap samples and count how often each feature is picked. Those picked over 80% of the time are solid; those picked 30% of the time are probably noise. (Stability selection and Boruta make this idea systematic.)

## Problems and fixes

| Problem | Symptom | Fix |
|---|---|---|
| Selection on all the data, then CV | Suspiciously high CV score, poor in production | Put selection in the pipeline, redo it in each fold |
| Correlation filter misses a non-linear relationship | An important feature got dropped | Mutual information, or model-based selection |
| Features that copy each other | Unstable model, importances split between them | Remove with correlation / VIF, mRMR |
| ID-like features at the top of impurity importance | Meaningless features selected | Permutation importance (on the test set) |
| Wrapper with hundreds of candidates | Very slow, overfits validation | Narrow down with a filter first, then wrapper |
| A different set on every run | Unstable selection | Bootstrap stability analysis |

## Where it shows up in ML

- **Wide customer tables:** picking the 20-50 features, out of hundreds derived, that go to production.
- **Credit scoring:** pre-screening with IV, then stepwise logistic regression (see [Encoding](#kodlama), WoE and IV).
- **Genomics and text:** far more features than examples; selection is almost mandatory and the risk of selection bias is highest.
- **Model monitoring:** a model with few features makes it easier to see which data broke in production.

## Python

```python
import numpy as np
from sklearn.feature_selection import (VarianceThreshold, SelectKBest, f_classif, mutual_info_classif,
                                       SequentialFeatureSelector, RFECV, SelectFromModel)
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.inspection import permutation_importance
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import cross_val_score, StratifiedKFold

cv = StratifiedKFold(5, shuffle=True, random_state=0)

# Filter: selection inside the pipeline, redone in each fold
pipe = Pipeline([("var", VarianceThreshold(0.0)),
                 ("sel", SelectKBest(mutual_info_classif, k=20)),
                 ("sc", StandardScaler()),
                 ("clf", LogisticRegression(max_iter=1000))])
cross_val_score(pipe, X, y, cv=cv, scoring="roc_auc").mean()   # honest

# WRONG: select on all the data first, then CV (selection bias)
X_sel = SelectKBest(f_classif, k=20).fit_transform(X, y)
cross_val_score(LogisticRegression(max_iter=1000), X_sel, y, cv=cv).mean()   # optimistic

# Wrapper: forward selection, RFECV
sfs = SequentialFeatureSelector(LogisticRegression(max_iter=1000), n_features_to_select="auto",
                                tol=0.002, direction="forward", scoring="roc_auc", cv=cv)
rfecv = RFECV(RandomForestClassifier(n_estimators=200, random_state=0), step=5, cv=cv, scoring="roc_auc")

# Embedded: selection with Lasso (scaling required)
lasso_sel = Pipeline([("sc", StandardScaler()),
                      ("sel", SelectFromModel(LogisticRegression(penalty="l1", C=0.1, solver="liblinear"))),
                      ("clf", LogisticRegression(max_iter=1000))])

# Permutation importance: on the test set
rf = RandomForestClassifier(n_estimators=300, random_state=0).fit(X_train, y_train)
pi = permutation_importance(rf, X_test, y_test, scoring="roc_auc", n_repeats=10, random_state=0)
sorted(zip(pi.importances_mean, feature_names), reverse=True)[:15]

# Stability: how often each feature is picked across bootstraps
rng = np.random.default_rng(0); counts = np.zeros(X.shape[1])
for _ in range(50):
    idx = rng.integers(0, len(y), len(y))
    counts += SelectKBest(mutual_info_classif, k=20).fit(X[idx], y[idx]).get_support()
stable = np.where(counts / 50 > 0.8)[0]
```

## Common mistakes

- **Selecting outside CV:** the most common and most expensive mistake.
- **Looking only at correlation:** non-linear relationships slip through.
- **Trusting impurity importance:** it favours high-cardinality features.
- **Not scaling before Lasso:** the selection follows the units.
- **Selecting on the test set and reporting on the test set:** the test set is no longer independent.
- **Thinking a feature that comes out "unimportant" has no causal effect:** another feature may carry the same information.

## Test yourself

<details><summary><b>1. There are 100 samples and 5,000 genes, and the target is random. An analyst selects the 50 most correlated genes on all the data and reports 92% accuracy with 10-fold CV. What do you say?</b></summary>

Selection bias. Among 5,000 noise features there are always 50 that happen to correlate with the labels of 100 samples; since selection used all the data, the CV test folds took part in the selection. Redo the selection inside each fold (with a pipeline); the true accuracy is most likely around 50%.
</details>

<details><summary><b>2. $x$ is symmetric between −2 and 2, and $y = x^2 + \text{small noise}$. What do a correlation filter and mutual information say about this feature?</b></summary>

Correlation ≈ **0** (positive and negative $x$ cancel out), so the correlation filter drops the feature. Mutual information comes out **high**, because knowing $x$ almost fully determines $y$. Non-linear relationships need MI or model-based selection.
</details>

<details><summary><b>3. Forward selection: {A} 0.72, {B} 0.71, {C} 0.65. In step two {A, B} 0.73, {A, C} 0.76. In step three {A, C, B} 0.76. Which set is chosen, and why is B left out?</b></summary>

Step 1 picks A, step 2 picks C ({A, C} = 0.76). In step 3 adding B doesn't raise the score (0.76): stop. The chosen set is **{A, C}**. B was strong on its own (0.71), but its information probably overlaps with A's; with A present it adds nothing new.
</details>

<details><summary><b>4. In a random forest the top feature is "customer_no" (impurity importance). Its permutation importance on the test set is 0.000. Which do you trust, and why?</b></summary>

**Permutation importance.** The customer number is a different value for every customer; the tree can make many "profitable" splits on it in the training set (memorization), hence the high impurity importance. But shuffling it on the test set changes nothing: it adds nothing to what the model generalizes. Drop the column.
</details>

<details><summary><b>5. In a table, Y is 50% / 50% when X = 0 and also 50% / 50% when X = 1. What is the mutual information?</b></summary>

The distribution of $Y$ does not depend on $X$: $p(x, y) = p(x)p(y)$, and every log term is $\log_2 1 = 0$. **I = 0 bits.** Knowing $X$ tells you nothing about $Y$.
</details>

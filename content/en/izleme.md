# Testing, monitoring and drift

Bad software usually throws errors or crashes; at least you know something is wrong. A degrading ML model **throws no errors at all**. It keeps returning a number in the right format, on time, for every request; those numbers just get more and more wrong. That is why classic tests and server monitoring aren't enough in ML: the data and the predictions themselves must be tested and monitored too.

> **In real life:** Think of a car's dashboard. The engine is running (the server is up), but if oil level, tyre pressure and temperature aren't watched, the car will one day break down on the road. ML monitoring is the model's dashboard: separate gauges for inputs, predictions and real outcomes.

## 1. Before going live: tests

| test | what it checks | example |
|---|---|---|
| **config test** | the file of feature lists, thresholds, settings | was `5` written instead of `threshold: 0.5`? Is there a feature not in the list? |
| **unit test** | feature code | does `debt_to_income(10_000, 2_000)` return 5? |
| **data test** | input schema, ranges, missing share | is age between 18 and 110, is income negative? ([Data quality](#data-quality)) |
| **model quality threshold** | minimum performance on the test set | AUC ≥ 0.80 and no worse than the live model |
| **behaviour tests** | the model's logic | a higher income shouldn't lower the credit score (directional); changing the name shouldn't change the result (invariance) |
| **integration test** | the pipeline end to end | does a sample request pass through the API and return the right format? |

**The config file is code too.** Which features the model uses and in what order, decision thresholds and file paths usually live in a YAML file. A typo in this file does as much damage as a bug in the code, but most teams don't test it. A simple test: "is every feature in the config in the list of features used in training, and are the thresholds between 0 and 1?"

## 2. In production: what do we monitor?

There are five layers, each answering a different question:

| layer | question | example metric | when it shows |
|---|---|---|---|
| system | Is the service up and fast? | latency (p99), error rate | instantly |
| data | Do the inputs look like training? | missing share, out-of-range values, PSI, KS | instantly |
| predictions | Do the scores look as expected? | score distribution, predicted positive rate | instantly |
| performance | Are the predictions right? | AUC, precision, recall | **when labels arrive** (days, months) |
| business | Is the model useful? | loans approved, losses, revenue | weeks |

**Late labels:** whether a credit model's prediction was right only becomes clear 12 months later, when the customer pays or doesn't. Until then we can't measure performance directly. So:
- The data and prediction layers are used as early warnings (if there is drift, something has changed).
- An early proxy label is used: "was any instalment late in the first 3 months?"
- As labels arrive, performance is **reviewed retrospectively on a regular schedule** (e.g. every quarter).

## 3. Kinds of drift

<!-- fig:driftkinds -->

### The real causes of drift

Not all drift means "the world changed". Much of it is something in the system itself changing silently:

1. **A feature's definition changes silently.** Another team started using annual instead of monthly income when computing `debt_to_income` (debt / income). The feature's value dropped to a twelfth overnight; the model thought everyone had very little debt and started approving loans. No bug in the code, only the definition changed.
2. **Outside (third-party) data changes.** The credit bureau started sending its score on a 0–100 scale instead of 0–1000, or a data provider started sending missing values as 0 instead of empty.
3. **The world really changes.** In a car insurance model the share of electric cars grows every year; the training data had almost none. Or a company ran a TV ad at 16:00 and site traffic at that hour jumped 5-fold: an anomaly model may take it for an attack, but it is a real, expected event. That is why the marketing calendar should be shared with the monitoring team.

For all three, the first line of defence is the same: monitor the distribution of the inputs.

## 4. Missing and non-zero shares: the chi-square test

For categorical or share-type indicators (missing value share, non-zero value share, a category's share) the **chi-square test** is used (see [Chi-square](#ki-kare)).

**Worked example:** in the `income` feature, 200 of 10,000 rows were missing during training (2%). This week 175 of 5,000 rows are missing (3.5%). Is the difference real?

- H0: the missing share is the same in both periods. H1: the missing share differs.
- Total missing 375 / 15,000 = 2.5%. Expected missing: in training 10,000 × 0.025 = 250, this week 5,000 × 0.025 = 125.

| | missing (observed / expected) | present (observed / expected) |
|---|---|---|
| training | 200 / 250 | 9,800 / 9,750 |
| this week | 175 / 125 | 4,825 / 4,875 |

$$\chi^2 = \frac{(200-250)^2}{250} + \frac{(9800-9750)^2}{9750} + \frac{(175-125)^2}{125} + \frac{(4825-4875)^2}{4875} = 10 + 0.26 + 20 + 0.51 \approx 30.8$$

The critical value at 5% for 1 degree of freedom is 3.84. 30.8 is much larger: H0 is rejected, the missing share really went up. The cause is investigated; most often it is a change in a source system.

The same test works for the "non-zero share": for example, if the share of non-zero values in `num_late_payments` rose from 8% to 15%, either the customer profile changed or the calculation broke.

## 5. Continuous features: PSI, CSI, KS and Jensen-Shannon

### PSI (Population Stability Index)

PSI summarizes in one number how much a variable's distribution has changed relative to a reference period. It is the most common drift measure in banking.

**Steps:**
1. **Binning:** split the reference data (the training period) into bins. Usually 10 bins built from the reference quantiles, so each bin holds 10% of the reference.
2. For each bin compute the reference share ($e_i$) and the live share ($a_i$).
3. Sum:

$$PSI = \sum_i (a_i - e_i)\,\ln\frac{a_i}{e_i}$$

- $i$: the bin number; $e_i$: the share of the reference (training) data in that bin; $a_i$: the share of live data in that bin.

Each term is always zero or positive: if the live share is larger than the reference, both factors are positive; if smaller, both are negative. If a bin is empty, $\ln 0$ is undefined; so empty bins get a small share such as 0.0001.

**Thresholds:** PSI < 0.10 stable; 0.10–0.25 watch; > 0.25 major shift.

**Worked example:** 5 bins, 20% in each bin in the reference. Live shares are 10%, 15%, 20%, 25%, 30%.

| bin | e | a | a − e | ln(a / e) | contribution |
|---|---|---|---|---|---|
| 1 | 0.20 | 0.10 | −0.10 | −0.693 | 0.0693 |
| 2 | 0.20 | 0.15 | −0.05 | −0.288 | 0.0144 |
| 3 | 0.20 | 0.20 | 0 | 0 | 0 |
| 4 | 0.20 | 0.25 | +0.05 | +0.223 | 0.0112 |
| 5 | 0.20 | 0.30 | +0.10 | +0.405 | 0.0405 |
| | | | | **PSI** | **0.135** |

0.135 is in the 0.10–0.25 range: "watch". Customers have moved towards the higher bins; not an alarm yet, but it should be followed.

### CSI (Characteristic Stability Index)

**CSI** is the same formula applied to each feature separately. PSI is usually applied to the model's **score** and CSI to the **inputs**. When the score's PSI rises, the CSI table answers "which feature changed?".

| feature | CSI |
|---|---|
| age | 0.03 |
| income | 0.04 |
| debt_to_income | **0.61** |
| num_accounts | 0.02 |

In this table the problem is clearly in `debt_to_income`: the "feature whose definition changed silently" example above looks exactly like this.

### The KS (Kolmogorov-Smirnov) statistic

**KS** is the **largest vertical distance** between the cumulative distribution functions (CDFs) of two distributions: $D = \max_x |F_{ref}(x) - F_{live}(x)|$. No binning is needed.

**Example:** 40% of reference customers have a credit score below 580; among live customers the share is 55%. If the gap is no larger anywhere else, D = 0.15.

- H0: both samples come from the same distribution. H1: they come from different distributions.
- Careful: with very large samples the KS test finds even the tiniest difference "significant". With 50,000 rows even D = 0.01 can give p < 0.05. So in practice people look at the size of D, not the p-value (e.g. investigate if D > 0.1).

### Jensen-Shannon divergence

**JS divergence** measures the difference between two distributions; it is **symmetric** and bounded between 0 and 1 (with log base 2):

$$JS(P, Q) = \tfrac{1}{2}KL(P\,\|\,M) + \tfrac{1}{2}KL(Q\,\|\,M), \qquad M = \tfrac{1}{2}(P+Q)$$

- $P$, $Q$: the two distributions being compared (e.g. training and live data); $M$: their average.
- $KL(P\,\|\,M)$: the Kullback-Leibler divergence, how much $P$ differs from $M$.

It is similar to PSI, but doesn't blow up to infinity when a bin is empty, and it is symmetric in both directions. 0 means the same distribution, 1 means distributions that don't overlap at all. See [Information theory](#bilgi-teorisi).

| measure | for | pro | careful |
|---|---|---|---|
| PSI / CSI | score and features, banking standard | thresholds that are easy to read | depends on the binning |
| KS | continuous features | no binning | p-value misleads with large samples |
| JS | any distribution | symmetric, bounded | no standard thresholds |
| chi-square | categorical, missing / non-zero shares | a classic test | finds every difference significant with large samples |

<!-- sim:psilab -->

## 6. Retraining

Drift doesn't always mean retraining. First find the cause:

| cause | right response |
|---|---|
| a data bug (definition change, broken source) | **don't retrain**, fix the data; training on wrong data makes the bug permanent |
| real data drift, performance fine | keep monitoring |
| real drift, performance dropping | retrain |
| a temporary event (TV ad, holiday) | note it, adjust thresholds for that period |

**When:** on a schedule (e.g. monthly), triggered (PSI > 0.25 or performance below the threshold), or both. See the maturity levels on the [MLOps](#mlops) page.

**On which data:** a sliding window (the last 12 months: adapts quickly to the new world) or an expanding window (all history: more stable but also learns the old world).

**How it goes live:** the new model (challenger) is compared with the live model (champion) on the same recent test data; if it is better it goes out through shadow or canary (see [Deployment](#deployment)).

## 7. Problems: how to detect and fix them

**1. A feature's definition changed silently.**
- *Detect:* that feature's CSI jumps; its mean changed several-fold overnight.
- *Fix:* data contracts for features, a notification process for source changes, a daily CSI alert.
- *Example:* `debt_to_income` CSI came out at 0.61; it turned out annual income had started being used, and the definition was reverted.

**2. Third-party data changed.**
- *Detect:* the range of a feature from an outside source changed (0–100 instead of 0–1000) or its missing share went up.
- *Fix:* range and schema tests for outside data; a versioning agreement with the provider.
- *Example:* when the bureau score changed scale, every customer started to look "risky"; a range test caught it on day one.

**3. The world changed (concept drift).**
- *Detect:* inputs barely changed, but performance drops as labels arrive.
- *Fix:* regular retrospective performance reviews, retraining on data from the new period.
- *Example:* when interest rates rose, the default rate for the same profile went up; the model was retrained on the last 12 months.

**4. A flood of false alarms.**
- *Detect:* dozens of drift alerts every day, and nobody looks.
- *Fix:* thresholds on effect size (PSI, D) rather than p-values; alerts only for important features; put expected events (campaigns, holidays) on the calendar.
- *Example:* KS p-value alerts kept firing because of the large sample; after switching to a PSI > 0.25 threshold, weekly alerts fell from 40 to 2.

**5. Labels arrive very late.**
- *Detect:* the performance chart ends months ago.
- *Fix:* an early proxy label (late payment in the first 3 months), data and score drift as early warnings, a quarterly retrospective review.
- *Example:* for a credit model, instead of 12-month default, the proxy label "30+ days late in the first 90 days" was monitored.

## 8. In Python

```python
import numpy as np
from scipy.stats import ks_2samp, chi2_contingency
from scipy.spatial.distance import jensenshannon

def psi(reference, live, bins=10, eps=1e-4):
    """Bin by the reference quantiles, then PSI."""
    cuts = np.quantile(reference, np.linspace(0, 1, bins + 1)[1:-1])
    e = np.bincount(np.searchsorted(cuts, reference, side="right"), minlength=bins) / len(reference)
    a = np.bincount(np.searchsorted(cuts, live, side="right"), minlength=bins) / len(live)
    e, a = np.clip(e, eps, None), np.clip(a, eps, None)
    return float(np.sum((a - e) * np.log(a / e))), e, a

rng = np.random.default_rng(0)
ref = rng.normal(600, 50, 5000)
live = rng.normal(615, 55, 2000)

value, e, a = psi(ref, live)
print(f"PSI = {value:.3f}")                          # between 0.10 and 0.25: watch
print(ks_2samp(ref, live))                           # D and the p-value
print("JS =", jensenshannon(e, a, base=2) ** 2)      # scipy returns the square root

# chi-square for the missing share (numbers from the worked example)
table = [[200, 9800], [175, 4825]]
chi2, p, dof, _ = chi2_contingency(table, correction=False)
print(f"chi2 = {chi2:.1f}, p = {p:.2g}")             # chi2 = 30.8

# config test
def test_config(cfg, trained_features):
    assert set(cfg["features"]) <= set(trained_features), "unknown feature in config"
    assert 0 < cfg["threshold"] < 1, "threshold must be between 0 and 1"
```

Libraries such as Evidently compute these measures for every feature and produce a ready-made report.

## 9. Common mistakes

- **Monitoring only system metrics.** The service can be up and fast while the model predicts wrongly.
- **Retraining at every drift.** Retraining on drift caused by a data bug bakes the bug into the model.
- **Trusting p-values with large samples.** With millions of rows every difference is "significant"; look at effect size.
- **Using many bins with little data.** Splitting 200 rows into 20 bins inflates PSI even without any shift.
- **Not testing the config file.** A typo in a threshold or a feature name does as much damage as a bug in the code.
- **Judging performance before the labels arrive.** Data drift doesn't mean a performance drop.

## Test yourself

<details><summary>1. In the reference, 4 bins hold 25% each; live, 20%, 20%, 25%, 35%. What is PSI, and how do you read it?</summary>

Contributions: (0.20 − 0.25) × ln(0.8) = 0.0112; the second bin also 0.0112; the third 0; the fourth (0.35 − 0.25) × ln(1.4) = 0.1 × 0.336 = 0.0336. Total ≈ 0.056. Below 0.10: stable.
</details>

<details><summary>2. The score's PSI came out at 0.31. What do you do first: retrain the model right away?</summary>

No. First the CSI table shows which feature changed, then the cause is found. If it is a data bug (a definition change, an outside source change), the data is fixed; retraining would bake the bug into the model. If it is a real change and performance is dropping too, the model is retrained.
</details>

<details><summary>3. Between two samples of 2 million rows each, the KS test gave p = 0.001 and D = 0.006. Should an alert go out?</summary>

Most likely not. The sample is so large that even a tiny difference comes out significant; D = 0.006 is a practically negligible shift. The decision rests on effect sizes such as D or PSI and on business impact, not on the p-value.
</details>

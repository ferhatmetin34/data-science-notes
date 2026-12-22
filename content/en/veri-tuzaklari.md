## Why this topic?

Some of the worst mistakes in data analysis come from data that is perfectly **correct**: no typos, no missing values, no bugs. The numbers are right, but the conclusion is wrong, because of **how** the data came to be: who was included, who was left out, which groups were mixed together, and what we compared with what.

These traps have names. Once you know them, you start seeing them everywhere: in news headlines, in dashboards, and in your own models. Each one below comes with how to detect it and how to fix it.

> **In real life:** A bank trains a credit-risk model on its past loans. The model performs beautifully in testing but approves too many bad applicants in production. The reason: the training data only had customers the bank had **approved** in the past. Applicants the old process rejected never got a loan, so their outcome is unknown. The model never saw what risky applicants look like.

## Simpson's paradox

A relationship that holds **inside every group** can reverse when the groups are **combined**. It happens when a third variable (a **confounder**) affects both the "cause" and the "outcome", and the groups have very different sizes across the categories you compare.

<!-- sim:simpson -->

**Worked example.** Two treatments for a disease. Doctors tend to give treatment A to severe cases:

| | Treatment A | Treatment B |
|---|---|---|
| Mild patients | 93 / 100 = **93%** | 261 / 300 = **87%** |
| Severe patients | 219 / 300 = **73%** | 69 / 100 = **69%** |
| **Total** | 312 / 400 = **78%** | 330 / 400 = **82.5%** |

A is better for mild patients **and** for severe patients, yet B looks better overall. A's total is dragged down because 75% of its patients are severe; B's total is pushed up because 75% of its patients are mild. The right answer depends on the question: **for a given patient** (whose severity we know), A is better, so compare within the severity groups.

The same thing happens with continuous data: across all people, exercise and cholesterol are positively related, but within each age group the relationship is negative. Age drives both.

Real cases: admission rates by gender at universities (overall one gender seemed disadvantaged; within each department, not), batting averages of two baseball players across two seasons, death rates of two hospitals (the better hospital gets the harder cases).

**How to detect it:**
- Ask "what else differs between the groups I'm comparing?" List candidate confounders (age, severity, region, time, segment).
- Repeat the comparison **within** each level of the candidate confounder (a groupby with two keys, or a pivot).
- Check the group sizes: are they very unbalanced across the categories you compare?

**How to fix it:**
- Compare within groups (**stratify**), and report the stratified result.
- Recompute A and B as if both had the **same** share of mild and severe patients. With half and half, A: (93 + 73)/2 = 83%, B: (87 + 69)/2 = 78%. This is called **standardization** (the same name as turning values into z-scores, but a different operation), or a regression that includes the confounder.
- Best: design it away with **randomization** (A/B tests), so the confounder is balanced by chance.
- Decide with a causal diagram which variables to adjust for. (Not every third variable should be adjusted for; that's in the causal inference part.)

## Survivorship bias

Looking only at the cases that "survived" a selection process, and drawing conclusions about **all** cases.

<!-- fig:survivor -->

Everyday versions:
- "Old buildings were built to last": the badly built ones were demolished long ago.
- "These 10 successful startups all had founders who dropped out of college": thousands of failed startups with dropout founders aren't in the article.
- "Our customers are very satisfied (4.7/5)": the unhappy ones already left and don't answer surveys.
- Investment funds with great 10-year track records: the funds that did badly were closed and dropped from the database.

**In ML:**
- **Credit models** trained only on approved loans (the opening example). The fix has a name: **reject inference**, estimating from what you know how the rejected applicants would have done and adding them to the model.
- **Churn models** trained only on customers who are still active at the snapshot date.
- **Predictive maintenance** with sensor data only from machines that are still running.

**How to detect it:** ask "how did a row get into this dataset? Who **couldn't** get in?" Compare the dataset to the full population (e.g. all applicants vs approved ones).

**How to fix it:** collect data on the missing group (all applicants, including rejected; all customers who ever existed, including churned); run small randomized experiments (approve a small random sample of borderline applicants); or, if impossible, state the limitation clearly and don't generalize beyond the surviving population.

## Berkson's paradox

When the data includes only cases that passed a filter based on **two** variables, those two variables can look negatively related even if they are independent in the whole population.

<!-- fig:berkson -->

**By hand.** There are 100 restaurants. Good or bad food is unrelated to a good or bad location, so there are 25 of each combination. The 25 with both bad food and a bad location close. Of the 50 left with a good location, 25 have good food: 50%. All 25 left with a bad location have good food: 100%. A bad location looks like a sign of good food, but the closed restaurants created that.

Everyday versions:
- "The restaurants with the best food have the worst locations": a bad location **and** bad food → it closed. Among the survivors, a bad location must be compensated by good food.
- Hospital data: two diseases look negatively related among hospital patients, because either one alone is enough to be admitted.
- "Attractive people I date are less kind": you'd only date someone who is attractive **or** kind enough.

**In ML:** training data collected **after** a selection step (approved applications, users who clicked, patients who were referred) can contain such fake relations between features. A model learns them, and they don't hold for the general population.

**How to detect it:** if a dataset was filtered on a combination of variables, look at the relationship among those variables before and after the filter (if you have the unfiltered data), or reason about it on paper.

**How to fix it:** analyse the unfiltered population when possible; otherwise model the selection step explicitly and don't interpret relations among the selection variables causally.

## Regression to the mean

When a measurement has a random component, extreme values are usually followed by values closer to the average, **without anything changing**.

<!-- fig:regmean -->

Why: an extreme score is usually extreme partly because of luck (noise). On the next measurement the true part stays, but the luck is redrawn and is usually average.

Everyday versions:
- The "Sports Illustrated cover jinx": athletes appear on the cover after an exceptional season, and the next season is usually weaker.
- A manager praises after a great day and scolds after a bad day, and "learns" that praise makes people worse and scolding makes them better. Both are regression to the mean.
- A city installs speed cameras at the junctions with the most accidents last year. Accidents drop next year, partly whatever the cameras did.

**In ML and analytics:**
- Picking the **worst-performing** stores, ads or branches and applying an intervention: they will improve anyway.
- Model selection: the model with the best validation score out of 200 configurations is partly lucky; its test score is usually lower.
- Retesting the **top** customers by last month's spend: their spend drops next month.

**How to detect it:** the group was selected **because** of an extreme value on the same (noisy) measure you're now tracking.

**How to fix it:** use a **control group** selected the same way that receives no intervention (e.g. randomly split the worst 100 stores into treated and untreated). Compare treated vs control, not before vs after. For model selection, keep a final untouched test set.

## Ecological fallacy

Drawing conclusions about **individuals** from data about **groups** (averages of regions, countries, schools).

- Countries with higher chocolate consumption have more Nobel laureates per capita. That says nothing about whether **a person** who eats chocolate is more likely to win a Nobel prize.
- Districts with more immigrants voted more for party X. That doesn't mean immigrants voted for party X (it could be the opposite: non-immigrants in those districts voted for X).
- Correlations on aggregated data are often much **stronger** than on individual data, because averaging removes individual noise.

**In ML:** training on aggregated features (city averages) and using the model to make individual decisions; evaluating fairness only at group level.

**How to detect it:** the unit of analysis (region, store, school) differs from the unit of the conclusion (person, customer, student).

**How to fix it:** use individual-level data for individual-level conclusions; if only aggregates exist, state conclusions at the aggregate level ("districts with...", not "people who...").

## Base rate neglect

Ignoring how common something is (the **base rate**, or **prior**) when interpreting a test or a prediction.

<!-- fig:baserate -->

The same calculation as a formula. The disease affects 1% (0.01), the test catches 90% of the sick (0.90) and wrongly flags 5% (0.05) of the healthy (0.99). $P(\text{sick} \mid +)$ is the probability that someone who tests positive is really sick:

$$P(\text{sick} \mid +) = \frac{P(+ \mid \text{sick})\,P(\text{sick})}{P(+)} = \frac{0.90 \times 0.01}{0.90 \times 0.01 + 0.05 \times 0.99} = \frac{0.009}{0.0585} \approx 15\%$$

**In ML:** this is why **precision** collapses for rare classes. A fraud model with 95% recall and a 2% false positive rate, applied to transactions where 0.1% are fraud, flags about 21 legitimate transactions for every real fraud (precision ≈ 4.5%). The model is good; the base rate is low.

**How to detect it:** someone quotes a test's "accuracy" or "sensitivity" without the base rate; a new population has a different prevalence than the validation data.

**How to fix it:** always compute the result with **natural frequencies** ("out of 1,000 people…"); report precision at the real prevalence; adjust thresholds per population; for rare events use precision-recall curves rather than ROC alone.

## More biases to know

| Bias | What it is | Quick example | Fix |
|---|---|---|---|
| **Sampling / selection bias** | The sample isn't representative of the population | An online survey about internet use | Random sampling, weighting, compare with known population stats |
| **Measurement bias** | The measuring process is systematically off | A scale that always adds 1 kg; questions that push answers | Calibrate, validate against a gold standard |
| **Label bias** | The target labels reflect past decisions, not the truth | "Good employee" labels from biased past reviews | Audit labels, use more objective outcomes |
| **Look-ahead bias** | Using information that wasn't available at the time | Backtesting with revised economic data | Use only the values known on that date in each row (point-in-time data), time-based splits |
| **Confirmation bias** | Looking for and keeping only results that confirm the hypothesis | Stopping the analysis once the expected effect appears | Pre-register the analysis plan, let others review |
| **Omitted variable bias** | A missing confounder distorts the effect of an included variable | Ice cream "causes" drowning | Include the confounder, or randomize |

## Python

```python
import numpy as np
import pandas as pd

# Simpson's paradox: overall vs within groups
df = pd.DataFrame({
    "treatment": ["A"] * 400 + ["B"] * 400,
    "severity":  ["mild"] * 100 + ["severe"] * 300 + ["mild"] * 300 + ["severe"] * 100,
    "recovered": [1] * 93 + [0] * 7 + [1] * 219 + [0] * 81 + [1] * 261 + [0] * 39 + [1] * 69 + [0] * 31,
})
print(df.groupby("treatment").recovered.mean())                  # B looks better
print(df.pivot_table(index="severity", columns="treatment", values="recovered"))  # A better in both

# Standardization: same severity mix for both treatments
w = df.severity.value_counts(normalize=True)
rates = df.groupby(["treatment", "severity"]).recovered.mean().unstack()
print((rates * w).sum(axis=1))                                   # A > B

# Regression to the mean
rng = np.random.default_rng(0)
skill = rng.normal(60, 10, 10_000)
t1, t2 = skill + rng.normal(0, 8, 10_000), skill + rng.normal(0, 8, 10_000)
top = t1 >= np.quantile(t1, 0.9)
print(t1[top].mean(), t2[top].mean())                            # e.g. 82 -> 74

# Base rate with natural frequencies
prev, sens, fpr, n = 0.001, 0.95, 0.02, 1_000_000
tp, fp = n * prev * sens, n * (1 - prev) * fpr
print(f"precision = {tp / (tp + fp):.3f}")                       # ~0.045
```

## Common mistakes

- **Trusting the overall number** when groups of very different sizes are mixed. Always ask "within which groups?"
- **Learning only from the survivors:** successful customers, approved loans, machines still running.
- **Crediting an intervention** for an improvement in a group selected for being extreme.
- **Applying group averages to individuals.**
- **Quoting sensitivity or accuracy without the base rate.**
- **Adjusting for every available variable** "to be safe": adjusting for the wrong variable (e.g. a consequence of the treatment, or a selection variable) can create bias instead of removing it.

## Test yourself

<details><summary><b>1. Company-wide, women's average salary is 8% lower than men's. In every department, women earn the same or slightly more than men. How is that possible, and which number answers which question?</b></summary>

Simpson's paradox: women are concentrated in lower-paid departments (or men in higher-paid ones). The within-department comparison answers "are people paid differently for the same kind of job?" (here: no). The company-wide gap answers "do women end up earning less in this company?" (yes), and points to a different question: why are women under-represented in the higher-paid departments (hiring, promotion, job assignment)? Both numbers are true; they answer different questions.
</details>

<details><summary><b>2. A retail chain sends its 20 lowest-selling stores of last quarter a new training program. Next quarter, their sales go up 12%. Is the program working? What would you have done differently?</b></summary>

Not necessarily: the stores were chosen **because** they had an unusually bad quarter, and part of that was bad luck (weather, local events, a road closure). They would likely improve anyway (**regression to the mean**). Better design: take the 40 lowest-selling stores, randomly assign 20 to the program and 20 to no program, and compare the two groups' change next quarter. The difference between the groups is the program's effect.
</details>

<details><summary><b>3. A churn model is trained on customers who are active today, with features from their history and a label "churned within the next 3 months" computed going forward. A colleague proposes adding customers who churned last year to the training set "to have more positive examples", using their current (final) feature values. What traps do you see?</b></summary>

Two traps. First, the original setup has **survivorship bias** if it only ever includes customers who were active at one snapshot date; including past churners is the right idea, **but** their features must be taken **as of a past snapshot date** (e.g. 3 months before they left), not their final values. Final values include what happened right before and after leaving (lower usage, cancellation calls): that's **look-ahead bias / leakage**. Build training rows as (snapshot date, features as of that date, label for the next 3 months), for many snapshot dates, for all customers who were active at each date.
</details>

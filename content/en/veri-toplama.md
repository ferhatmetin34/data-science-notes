## Why this topic?

A model cannot be smarter than the data it is fed. **Where** data comes from and **how** decides which questions it can answer and which errors it carries. "Garbage in, garbage out" says this, but the real danger is that garbage does not look like garbage: biased data can arrive in perfectly clean, tidy tables.

## Where does data come from?

| Source | Example | What to watch for |
|---|---|---|
| **Transactional databases** | Orders, invoices, bank transactions | Designed for bookkeeping, not analysis; definitions change over time |
| **Logs and event data** | Clicks and page views in an app | Huge and noisy; bot traffic; events can change with an app update |
| **APIs** | Weather, exchange rates, social media | Rate limits, version changes, terms of use |
| **Surveys and forms** | Customer satisfaction, NPS | Who answers? How are questions worded? |
| **Sensors and IoT** | Factory machines, smartwatches, GPS | Calibration drift, missing signal, over-frequent sampling |
| **Web data** (scraping) | Competitor prices, listings | Legal and ethical limits, breaks when the page layout changes |
| **Third-party and open data** | Population statistics, purchased datasets | You do not know how it was collected; licensing |
| **Experiments** | A/B tests, clinical trials | Expensive, but the only source that can show causation |

**Primary vs secondary data:** data **you collect** to answer your question is primary (a survey, an experiment). Data collected for another purpose that you reuse is secondary (billing records). Most data in data science is secondary: it was collected for some other job and may have flaws for your question.

**Observational vs experimental:** with observational data you only watch the world. With experimental data you change something yourself (you show the new page to a randomly chosen group). A reliable answer to "why?" usually needs an experiment.

> **In real life:** A supermarket chain notices "stores that play music have higher sales" (observational). But the stores that play music might be the ones in big shopping malls anyway. To see music's effect, you need to switch music on and off on random days in some stores (experimental).

## Sampling: estimating the whole without seeing it

Usually you cannot reach the whole **population**. You study a part of it, a **sample**. How the sample is chosen decides whether the results generalise.

| Method | How | Good when |
|---|---|---|
| Simple random | Everyone has an equal chance | You have a list of the population; the default choice |
| Stratified | Split the population into groups (strata), sample each in proportion | Every group must be represented |
| Cluster | Pick random groups (schools, neighbourhoods), take everyone inside | Reaching individuals is expensive |
| Systematic | Take every k-th person from a list | Simple, but dangerous if the list has a pattern |
| Convenience | Whoever you can reach | Quick exploration; **not** for generalising |

**By hand (stratified sampling):** of 10,000 customers, 7,000 are individuals and 3,000 corporate. You will survey 500. With simple random sampling you might, by chance, get few corporate customers. With stratified sampling: pick $500 \times 0.7 = 350$ individuals and $500 \times 0.3 = 150$ corporate customers. If corporate customers are few but very important, you can deliberately pick more of them (say 250) and weight the results (oversampling).

## Bias: the hidden lean inside data

In the simulation below, 60% of customers are really satisfied. A survey done with a biased method heads to the wrong answer however large n is.

<!-- sim:sampling -->

This is the most important lesson of the topic: **sample size reduces random error (variance), not systematic error (bias).** A biased survey of 1 million people can be worse than a random survey of 1,000.

### Kinds of bias

**Selection bias:** the sample does not represent the population.
> **In real life:** A bank trains its credit score model only on repayment data from customers it **approved**. It never saw what rejected applicants would have done. The model knows nothing about people with the rejected profile (the reject inference problem).

**Survivorship bias:** you only see the "survivors".
> **In real life:** On planes returning from war, bullet holes were concentrated on the wings, and the first idea was to armour the wings. But the returning planes were the ones that could be hit in the wings and still come back. Those hit in the engine never returned. The place to armour was where there were **no** holes. The same mistake shows up today in lists of "what successful founders have in common": the ones who failed are not on the list.

**Non-response bias:** those who do not answer differ from those who do. (The "voluntary response" in the simulation.)

**Measurement bias:** the measuring tool is systematically wrong. A scale that has drifted out of calibration, a leading survey question ("How satisfied were you with our excellent service?").

**Recall bias:** people misremember the past. Answers to "how many times did you eat fast food last month?" come out lower than reality.

**Historical bias:** the data was measured correctly but reflects past unfairness. A CV screening model trained on data from a company that mostly hired men in the past learns that preference.

## Data quality: six dimensions

| Dimension | Question | Simple check |
|---|---|---|
| **Accuracy** | Do values reflect reality? | Verify a sample by hand; implausible values (age = 230) |
| **Completeness** | Is anything missing? | Missing share per column; does missingness have a pattern? |
| **Consistency** | Do different sources agree? | Does the customer count in the CRM match billing? |
| **Timeliness** | Is the data fresh enough? | Date of the latest record; delay |
| **Validity** | Are values in the expected format and range? | E-mail format, date format, list of categories |
| **Uniqueness** | Are there duplicate records? | Number of duplicates by ID |

## Problems: how to detect them, how to fix them

**1. The sample does not represent the population (selection / non-response bias).**
- *Detect:* compare distributions in the sample (age, city, customer type) with known population distributions; a low response rate (say 10%) is an alarm.
- *Fix:* random or stratified sampling; raise the response rate with reminders and incentives; **weighting** (post-stratification): give more weight to answers from under-represented groups.

**2. Seeing only one side of the outcome (survivorship, reject inference).**
- *Detect:* ask "who is missing from this data?"; does a filter or decision determine which records enter the data?
- *Fix:* record the ones that disappear too (churned customers, rejected applications); a small random control group (for example approving a random few below the score cut-off); report results together with this limitation.

**3. Definitions change over time.**
One month "active user" means logged in within 30 days, the next month within 7 days.
- *Detect:* unexplained jumps in a time series; the code's change history.
- *Fix:* document definitions (a data catalog), version changes, mark change dates on charts.

**4. The measuring tool drifts.**
- *Detect:* a sensor's average slowly rises with no other sign that the process changed; two sensors measuring the same thing diverge.
- *Fix:* regular calibration, reference measurements, automatic data quality checks (expected range, expected distribution).

## Python

```python
import pandas as pd
import numpy as np

rng = np.random.default_rng(0)
df = pd.DataFrame({
    "type": rng.choice(["individual", "corporate"], size=10_000, p=[.7, .3]),
    "satisfied": rng.random(10_000) < .6,
})

# Simple random sample
srs = df.sample(n=500, random_state=0)

# Stratified sample: each group in proportion
strat = df.groupby("type", group_keys=False).sample(frac=0.05, random_state=0)
print(strat["type"].value_counts())        # individual ~350, corporate ~150

# A quick data quality report
def quality(d):
    return pd.DataFrame({
        "missing_%": d.isna().mean() * 100,
        "n_unique": d.nunique(),
        "dtype": d.dtypes.astype(str),
    })
print(quality(df))
print("duplicate rows:", df.duplicated().sum())
```

## Common mistakes

- **Saying "we have lots of data, bias doesn't matter".** Look at the simulation: bias does not shrink with n.
- **Drawing general conclusions from a convenience sample.** "Everyone on Twitter says X" ≠ "society says X".
- **Starting a model without asking how the data was collected.** The first question is always: "where do these rows come from, and which rows are missing?"
- **Collecting personal data without consent or using it beyond its purpose.** Both an ethical and a legal problem (the Data ethics topic).

## Test yourself

<details><summary><b>1. A restaurant looks at its ratings on a review site and says "40% of our customers are unhappy". What is wrong with this inference?</b></summary>

Voluntary response / non-response bias: people who write reviews are usually very happy or very unhappy. The silent majority is not in the data. A better way: a short survey for randomly chosen customers when they pay the bill.
</details>

<details><summary><b>2. A school has 3 classes with 30, 30 and 140 students. In a sample of 40, how many should be chosen from each class to represent them proportionally?</b></summary>

200 in total. Shares 15%, 15%, 70%. Stratified: 6, 6 and 28 students.
</details>

<details><summary><b>3. A health app concludes from its users' step data that "people who walk 10,000 steps a day are healthier". Which biases might be at play?</b></summary>

Selection bias (app users are people who already care about their health), measurement bias (steps are undercounted for people who do not carry their phone), and above all this is observational data: healthier people may simply walk more (reverse causation). A causal claim needs an experiment or causal inference methods.
</details>

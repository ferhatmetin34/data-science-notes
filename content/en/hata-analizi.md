## Why this topic exists

A model's dev error is 10% and the target is 5%. There are dozens of things you could do: collect more data, a bigger model, regularization, new features, cleaning labels, a different algorithm... Each takes days or weeks. Picking the wrong one can cost months.

This page covers ways to **predict in advance which work will really make a difference**:

1. Making the metrics clear (deciding with a single number).
2. Taking human level as a reference and splitting the error into parts (**avoidable bias**, variance, data mismatch).
3. Inspecting errors by hand and sorting them into categories (the **error analysis table**), then computing the most each category could gain.

ML development is a loop: **idea → code → experiment → analysis → new idea**. Turning this loop quickly and choosing the most valuable step each time is far more efficient than trying to design the perfect model in one go.

> **In real life:** a customer service team plans to spend two months switching to a bigger language model to cut the errors of the model that sorts incoming emails into categories. First they look at 100 wrong predictions one by one: they find that 38 actually come from **mislabeled** training examples and 25 are emails covering several topics at once. Two days of label cleaning and adding a "multiple topics" label gain more than the expected payoff of the model switch.

## Metrics first: a single number

When comparing two models, if one has higher precision and the other higher recall, which is better? Choosing a single **evaluation metric** lets you decide fast: F1, AUC, or a cost that means something to the business.

If there are several concerns, split them in two:
- **Optimizing metric:** as good as possible (e.g. accuracy).
- **Satisficing metrics:** pass a threshold, that's enough (e.g. prediction time ≤ 100 ms, model size ≤ 50 MB).

| Model | Accuracy | Prediction time |
|---|---|---|
| A | 90% | 80 ms |
| B | 92% | 95 ms |
| C | 95% | 1,500 ms |

With the condition time ≤ 100 ms: C is out, B is chosen. If the metric or the dev set doesn't reflect the real goal (e.g. the model does badly on important customers), don't hesitate to change the metric.

## Human level and avoidable bias

A model's error is never zero: some examples are genuinely ambiguous (a blurry photo, an email that fits two topics). The lowest achievable error is called the **Bayes error**. It is unknown, but for tasks people are good at (images, audio, text), **human-level error** is a good approximation of it. Take the best "human level" available: for medical images, not an average person but a team of expert physicians.

With this reference, the error splits into parts:

- **Avoidable bias** = train error − human error: the model can't learn even the training data well enough.
- **Variance** = dev error − train error: the model does well on data it has seen, badly on data it hasn't.

**Worked example:** the same train and dev errors, different human levels.

| | Scenario 1 | Scenario 2 |
|---|---|---|
| Human error | 1% | 7.5% |
| Train error | 8% | 8% |
| Dev error | 10% | 10% |
| **Avoidable bias** | **7%** | 0.5% |
| **Variance** | 2% | **2%** |
| Focus | Bias: a bigger model, longer training | Variance: more data, regularization |

The same numbers (train 8%, dev 10%) call for two different treatments. In scenario 2, pushing the training error lower means memorizing noise that even people can't tell apart.

## Data mismatch: the train-dev set

Training data and real-use data may come from different distributions ([Cross-validation](#capraz-dogrulama)): like training on sharp photos gathered from the web and testing on users' blurry phone photos. If the dev error is high, is the cause variance or the distribution gap? To tell them apart, set aside a small **train-dev** set from the training distribution (never seen by the model, but from the same distribution as the training data):

| Human | Train | Train-dev | Dev | Diagnosis |
|---|---|---|---|---|
| 1% | 1.5% | 2% | 9% | Train-dev good, dev bad: **data mismatch** (7%) |
| 1% | 1.5% | 8% | 9% | Train-dev already bad: **variance** (6.5%) |

The remedy for data mismatch isn't model tuning but **data**: inspect dev errors by hand to understand the difference, and collect or synthesize data that look like real use (adding blur to clean photos, audio with synthetic car noise mixed in).

The last step: if the **dev − test** gap is large, you have overfit the dev set (too many attempts). A bigger dev set is needed.

<!-- sim -->

## The error analysis table

Diagnosis answers "where should I look?"; error analysis answers "what should I do?". The method is simple and surprisingly effective:

1. Pick **about 100 wrong predictions** at random from the dev set.
2. Look at each one; write down in a table what caused the error. One example can fall into several categories.
3. Compute each category's share.

**Example:** an email classifier with a dev error of 10%. 100 wrong predictions were inspected:

| Error category | Count | Share of errors | Most it can affect the dev error |
|---|---|---|---|
| Very short message (fewer than 5 words) | 42 | 42% | 10 × 0.42 = **4.2 points** |
| Covers several topics | 25 | 25% | 2.5 points |
| Irony, sarcasm | 12 | 12% | 1.2 points |
| Mislabeled (the model is actually right) | 8 | 8% | 0.8 points |
| Another language | 4 | 4% | 0.4 points |

The last column is a **ceiling**: even if you fixed every error in that category, the dev error would drop by at most this much. If "a translation module for foreign-language emails" takes a week and gains at most 0.4 points, focusing on short messages first makes far more sense. This table takes half a day to build and can prevent weeks of wasted work.

**Wrong labels:**
- If label errors contribute little to the dev error (here 0.8 of 10) and are random, fixing them in the training set isn't a priority; deep models are fairly robust to random label noise.
- If you fix wrong labels in the **dev and test** sets, apply the same process to both (keep them in the same distribution), and look not only at examples the model got wrong but also at ones it got right.
- To find label errors systematically: [Confident learning](#confident-learning).

## Start fast, then iterate

- **Build the first system quickly:** a simple model, basic features, a working end-to-end pipeline. Then use diagnosis and error analysis to decide what to invest in. Building a very complex system from the start makes it hard to see where the problem is.
- **Orthogonal knobs:** each knob should fix one thing. Model size for bias, regularization and data for variance, data distribution for mismatch, dev set size for dev overfitting. Knobs that affect two things at once, such as early stopping, make it harder to find the source of a problem.
- **After passing human level:** progress slows. The reference that tells you which way to go disappears, collecting labels for examples people can't answer becomes hard, and in error analysis you can no longer ask "why did the human get it right?".

## Python

```python
import pandas as pd

# 1. Diagnosis
levels = {'human': 1.0, 'train': 1.5, 'train_dev': 2.0, 'dev': 9.0, 'test': 9.5}
gaps = pd.Series({
    'avoidable bias': levels['train'] - levels['human'],
    'variance': levels['train_dev'] - levels['train'],
    'data mismatch': levels['dev'] - levels['train_dev'],
    'dev overfit': levels['test'] - levels['dev']})
gaps.sort_values(ascending=False)          # largest: data mismatch (7.0)

# 2. Error analysis table: the categories you marked while looking at 100 wrong predictions
errors = pd.DataFrame({
    'short':      [1, 1, 0, 1, 0],          # ... 100 rows
    'multi_topic':[0, 1, 0, 0, 1],
    'sarcasm':    [0, 0, 1, 0, 0],
    'bad_label':  [0, 0, 0, 0, 0]})
dev_error = 10.0
summary = pd.DataFrame({'count': errors.sum(), 'share': errors.mean()})
summary['max_gain_pts'] = summary['share'] * dev_error
summary.sort_values('max_gain_pts', ascending=False)

# Draw 100 random examples from the dev errors
# sample = dev_df[dev_df.pred != dev_df.label].sample(100, random_state=0)
```

## Common mistakes

- **Changing the model without ever looking at the errors:** the most expensive and most common mistake.
- **Taking "an average person" as human level:** the best approximation of the Bayes error is the best result experts can reach.
- **Mistaking a distribution gap for variance without a train-dev set:** more of the same kind of training data won't fix a mismatch.
- **Debating models without agreeing on a single metric:** every meeting starts over.
- **Fixing labels only in the dev set:** dev and test drift into different distributions.
- **Planning work without computing each category's ceiling:** time goes into work that looks big but gains little.

## Test yourself

<details><summary><b>1. Human error 2%, train 3%, dev 12%. What is the priority?</b></summary>

Avoidable bias $3 - 2 = 1$, variance $12 - 3 = 9$. The priority is **variance**: more data, regularization, augmentation. (If you have a train-dev set, check whether part of the gap is data mismatch.)
</details>

<details><summary><b>2. Human 0.5%, train 6%, train-dev 6.5%, dev 7%. What is the priority?</b></summary>

Avoidable bias $6 - 0.5 = 5.5$, variance 0.5, mismatch 0.5. The priority is **avoidable bias**: a bigger model, longer training, better features.
</details>

<details><summary><b>3. The dev error is 15%. Of 100 wrong predictions, 20 are photos taken at night and 6 are wrong labels. If you fully solved night photos, what is the lowest the dev error could go?</b></summary>

Night photos are 20% of the errors: $15 \times 0.2 = 3$ points. At best the dev error drops to **12%**.
</details>

<details><summary><b>4. Train 2%, train-dev 2.5%, dev 2.8%, test 8%. What happened?</b></summary>

A 5.2-point gap between dev and test: the dev set has been **overfit** (too much tuning done by looking at it), or dev and test come from different distributions. Get a bigger dev set and check that dev and test are drawn from the same distribution.
</details>

<details><summary><b>5. Model A has 94% accuracy and 40 MB, model B 96% accuracy and 300 MB. The app runs on a phone and allows at most 50 MB. Which one?</b></summary>

Model size is a **satisficing** metric (≤ 50 MB), accuracy the **optimizing** metric. B can't pass the threshold; **A** is chosen. To keep B's accuracy, shrinking it with distillation or quantization could be considered as a separate piece of work.
</details>

## Why this topic?

We almost never see the whole **population** (all customers, all voters, all transactions that will ever happen). We see a **sample** and use it to say something about the population. That's what inferential statistics is: going from the part to the whole.

How the sample was chosen decides whether that step is allowed. A huge but badly chosen sample can be worse than a small, well-chosen one. This topic is about the ways to choose a sample, what each one costs, and how precise each one is.

Some vocabulary first:

| Term | Meaning | Example |
|---|---|---|
| **Population** | Everyone/everything you want to talk about | All 2 million customers of a bank |
| **Sample** | The part you actually observe | 1,000 customers who answered a survey |
| **Parameter** | A number describing the population (usually unknown) | The true mean satisfaction μ |
| **Statistic / estimate** | The same number computed on the sample | The sample mean $\bar{x}$ |
| **Sampling frame** | The list you actually draw from | The bank's customer database (missing people without a phone number?) |

> **In real life:** A soup cook tastes one spoonful to judge the whole pot. That works only because they **stirred** first. Without stirring, the spoon from the top says nothing about the salt that sank to the bottom. Random sampling is the statistician's stirring.

## Probability sampling methods

In **probability sampling**, every member of the population has a known, non-zero chance of being chosen. That's what makes standard errors and confidence intervals valid.

### Simple random sampling (SRS)

Every member has the same chance, and every possible sample of size n is equally likely. Like drawing names from a well-mixed hat.

- **Pros:** simple, unbiased, the basis of all formulas.
- **Cons:** needs a full list of the population; can, by bad luck, under-represent a small group; can be expensive in the field (people are scattered everywhere).

> **In real life:** A quality team picks 200 random order numbers from last month's 50,000 orders and checks each one for packing errors.

### Systematic sampling

Pick a random start, then every k-th member of the list ($k = N/n$).

- **Pros:** very easy in practice (every 10th customer at the door, every 100th item on the production line).
- **Trap:** **periodicity**. If the list has a cycle that matches k, the sample is biased. Every 7th day of a daily list is always the same weekday; every 10th unit from a machine with 10 heads always comes from the same head.

### Stratified sampling

Split the population into **strata** (groups that differ from each other, like regions, age bands, customer segments), then draw a random sample **inside each stratum**.

- **Proportional allocation:** each stratum gets a share of the sample equal to its share of the population.
- **Optimal (Neyman) allocation:** strata that are larger or more variable get more of the sample: $n_h \propto N_h \sigma_h$.
- **Pros:** more precise than SRS when strata differ (the between-strata difference is no longer left to chance); guarantees that small groups are represented; gives separate estimates per stratum.
- **Cons:** needs to know each member's stratum in advance.

The estimate combines the stratum means with the **population** weights:

$$\bar{x}_{st} = \sum_h W_h \, \bar{x}_h, \qquad W_h = \frac{N_h}{N}$$

- $h$: the stratum (layer) number; $\bar{x}_h$: the sample mean in that stratum.
- $N_h$: the stratum's size in the population; $N$: the total population; $W_h$: the stratum's share of the population.

**Worked example.** A city: west 40% of households, middle 35%, east 25%. Sample means of income: 20, 33 and 61 thousand TL. Stratified estimate: $0.40 \times 20 + 0.35 \times 33 + 0.25 \times 61 = 8 + 11.55 + 15.25 = $ **34.8** thousand TL. If the sample had accidentally contained half its households from the east, the plain sample mean would have been far too high; the weights fix that.

> **In real life:** A polling company wants to estimate election results. It samples within each of the 81 provinces in proportion to the number of voters, so a random draw can't accidentally leave out a whole region.

### Cluster sampling

The population comes in natural groups (**clusters**): schools, villages, city blocks, stores. Randomly pick **some clusters**, then survey **everyone** in them (one-stage) or a random subset (two-stage).

- **Pros:** cheap and practical. The interviewer goes to 20 villages instead of 1,000 scattered addresses. No need for a list of all individuals, only of clusters.
- **Cons:** less precise. Members of the same cluster are similar (same neighbourhood, same teacher), so 25 people from one block carry less information than 25 independent people.

The loss is measured by the **design effect**:

$$\text{DEFF} = 1 + (m - 1)\,\rho$$

where $m$ is the cluster size and $\rho$ the **intraclass correlation** (how alike members of a cluster are). With $m = 25$ and $\rho = 0.1$: DEFF = 3.4. A cluster sample of 100 people is as precise as a simple random sample of only 100 / 3.4 ≈ **29**.

| | Stratified | Cluster |
|---|---|---|
| Groups are… | different from each other, similar inside | similar to each other, mixed inside (ideally) |
| You sample… | from **every** group | only **some** groups |
| Main goal | precision | cost |

## Try it: four methods, one city

<!-- sim:sampdesign -->

Things to notice:
- All four histograms are centred on μ: all four methods are **unbiased** here.
- Stratified is the narrowest. Cluster is the widest.
- Doubling n from 100 to 200 doesn't halve the spread: it shrinks it by about $\sqrt{2}$ (the standard error, next topics).

## Non-probability sampling

Sometimes there's no list and no randomness: **convenience** samples (whoever is easy to reach), **voluntary response** (online polls, reviews), **snowball** (participants recruit friends), **quota** (fill fixed numbers per group, but non-randomly).

They're cheap and sometimes the only option (e.g. hard-to-reach groups), but there's no valid standard error: you can't know how far off the result is. Treat results as exploratory, and compare them with known population numbers.

> **In real life:** Online product reviews are a voluntary response sample: people with very good or very bad experiences write reviews, the satisfied-but-indifferent majority doesn't. That's why review distributions are often "U-shaped" (many 5s and many 1s).

## How big should the sample be?

The precision of a mean depends on the **sample size** n, much more than on the population size N:

$$SE(\bar{x}) = \frac{\sigma}{\sqrt{n}}\sqrt{\frac{N - n}{N - 1}}$$

- $\sigma$: the standard deviation in the population; $n$: the sample size; $N$: the population size.

The second factor (the **finite population correction**) is close to 1 unless the sample is a large part of the population (more than ~5%). So a well-chosen sample of 1,000 is about as precise for a country of 85 million as for a city of 1 million.

Because of the $\sqrt{n}$, precision is expensive: to halve the error you need **4 times** as many observations.

## Sampling bias: when the sample isn't the population

| Bias | What happens | Example |
|---|---|---|
| **Undercoverage** | Part of the population isn't in the sampling frame | A phone survey misses people without a phone |
| **Non-response** | Selected people don't answer, and they differ from those who do | Busy, high-income people ignore surveys |
| **Voluntary response** | People choose themselves | Online polls, customer reviews |
| **Survivorship** | Only those who "survived" a process are visible | Churn analysis of current customers only |
| **Convenience** | The easiest people are chosen | Surveying students in your own class |

**More data doesn't fix bias.** A biased sample of 1 million is precisely wrong: the confidence interval gets narrow around the wrong value.

**How to detect it:** compare the sample with known population figures (age, gender, region from official statistics or from your full customer database); look at response rates per group.

**How to fix it:** fix the design (better frame, follow-ups for non-responders, random selection); after the fact, **weight** the sample so it matches the population (**post-stratification**, **raking**). Weighting fixes only the variables you weight on.

- *Example:* a survey has 60% women, the population has 50%. Weight each woman by 0.50 / 0.60 = 0.83 and each man by 0.50 / 0.40 = 1.25. If satisfaction is 80% for women and 60% for men, the raw estimate is 72%, the weighted one is 70%.

## Where it shows up in ML

| Place | Sampling idea |
|---|---|
| Train/test split | A random split is SRS. For imbalanced classes use a **stratified** split so both sides keep the same class ratio (`stratify=y`) |
| Grouped data | Rows from the same customer/patient are a cluster: split by group (`GroupKFold`) or the test score is too optimistic |
| Time series | Never random-split; split by time (the future isn't a random sample of the past) |
| Big data | Train or explore on a random sample; stratify to keep rare segments |
| Class imbalance | Undersampling the majority class is stratified sampling with unequal rates; predicted probabilities must be corrected afterwards |
| Negative sampling | Word2vec and recommenders sample a few "negative" items instead of using all |
| Production data | Training data from one channel/period is a convenience sample of future traffic: watch for drift |

## Python

```python
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split, GroupKFold, StratifiedKFold

df = pd.DataFrame({"district": np.repeat(["west", "middle", "east"], [800, 700, 500]),
                   "income": np.r_[np.random.default_rng(0).lognormal(np.log(18), .3, 800),
                                   np.random.default_rng(1).lognormal(np.log(32), .3, 700),
                                   np.random.default_rng(2).lognormal(np.log(60), .3, 500)]})

# Simple random sample
srs = df.sample(n=100, random_state=42)

# Systematic: random start, every k-th
k = len(df) // 100; start = np.random.default_rng(1).integers(k)
sys_sample = df.iloc[start::k]

# Stratified, proportional allocation
strat = df.groupby("district", group_keys=False).sample(frac=100 / len(df), random_state=42)
W = df.district.value_counts(normalize=True)
est = (strat.groupby("district").income.mean() * W).sum()
print(srs.income.mean(), est, df.income.mean())

# ML: stratified split and group-aware CV
X, y = np.random.rand(1000, 3), (np.random.rand(1000) < 0.05).astype(int)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=0)
print(y_tr.mean(), y_te.mean())               # both ~5%
groups = np.random.randint(0, 200, 1000)      # e.g. customer id
for tr, te in GroupKFold(n_splits=5).split(X, y, groups):
    assert set(groups[tr]).isdisjoint(groups[te])

# Post-stratification weights
sample_share = pd.Series({"F": 0.6, "M": 0.4}); pop_share = pd.Series({"F": 0.5, "M": 0.5})
print(pop_share / sample_share)                # F 0.83, M 1.25
```

## Common mistakes

- **Thinking a bigger sample removes bias.** It only reduces random error.
- **Ignoring clustering:** treating 30 students from each of 10 classes as 300 independent observations makes standard errors too small.
- **Random splits for grouped or time-ordered data** in ML.
- **Unweighted means from a stratified sample with unequal sampling rates.**
- **Systematic sampling on a list with a cycle** (weekdays, machine heads, shifts).
- **Generalizing from a convenience sample** as if it were random.

## Test yourself

<details><summary><b>1. A university wants to estimate average weekly study hours. It has 40 departments that differ a lot. Option A: randomly choose 5 departments and survey all their students. Option B: survey a random sample of the same total size from every department. Which is which design, and which is more precise?</b></summary>

A is **cluster** sampling (departments are clusters). B is **stratified** sampling (departments are strata). Since departments differ a lot from each other (and students within a department are alike), B is much more precise: A's result depends heavily on which 5 departments happened to be picked. A may be cheaper to organise.
</details>

<details><summary><b>2. A survey of 400 people gives a margin of error of ±5 points. The client wants ±2.5. How many people are needed? And would the answer change if the country had 10 times more people?</b></summary>

The margin of error is proportional to $1/\sqrt{n}$. Halving it requires 4 times the sample: **1,600** people. The population size barely matters as long as the sample is a small fraction of it (finite population correction ≈ 1), so a 10 times larger country needs about the same 1,600.
</details>

<details><summary><b>3. A fraud dataset has 0.2% fraud. You randomly split 80/20 without stratifying, and the test set ends up with 0.13% fraud. Why does it matter, and what should you do? What if the same card appears many times?</b></summary>

With so few positives, a random split can easily give the test set noticeably fewer (or more) frauds, making recall and precision estimates unstable and not comparable to training. Use a **stratified** split (`stratify=y`) so both sides keep 0.2%. If the same card has many transactions, those rows are a cluster: split by card (`GroupShuffleSplit`/`StratifiedGroupKFold`) so the model isn't tested on cards it saw during training; otherwise the test score is too optimistic.
</details>

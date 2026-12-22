## Why does this matter?

A hospital, a bank or an app wants to publish statistics from its data: "What share of our patients have diabetes?", "What is our customers' average income?" These numbers are very useful. But they must not leak information about individual people.

The first idea is to delete the names. Sadly, that is not enough. A few ordinary facts, such as date of birth, gender and postcode, identify most people on their own. A table without names can be matched against another table, and people can be found again.

**Differential privacy (DP)** makes a different promise: "Whether you are in this dataset or not, the published result will be almost the same." If your data does not noticeably change the result, nobody looking at the result can learn anything about you. To achieve this, a deliberate, measured amount of **noise** is added to the answer.

> **In real life:** Phone makers want to know which emojis users type most, or which new words they use. They do it by having each phone scramble its data with noise before sending it. The company sees an accurate total over millions of phones, but cannot know what any single phone really typed. Some countries also publish their census results protected this way.

## Why isn't "delete the names" or "publish only totals" enough?

**Worked example: a differencing attack.** A company publishes "the average salary of our employees" every month.

- January: 100 employees, average salary **50,000**.
- February: one new person joins. 101 employees, average **50,300**.

Total salaries:

- January: 100 × 50,000 = 5,000,000
- February: 101 × 50,300 = 5,080,300

The difference is 5,080,300 − 5,000,000 = **80,300**. That is the new employee's salary. Only an average was published and no names were given, yet one person's salary came out.

Differential privacy exists to stop exactly this kind of attack: if noise is added to February's number, the difference between the two averages no longer gives away one person's salary.

## The first idea: a survey with a coin (randomized response)

The simplest form of the noise idea shows up in a survey. People are reluctant to answer a question like "Have you ever evaded tax?" honestly. The fix:

1. Everyone secretly flips a coin.
2. On **heads**, they answer honestly.
3. On **tails**, they flip again and say "yes" for heads, "no" for tails.

One person saying "yes" no longer proves anything: the answer might have come from the coin. But the true rate can still be worked out from thousands of answers.

**Worked example.** We ask 1000 people and get 300 "yes" answers, so the observed rate is 0.30.

- Half the people answer honestly. If the true rate is $p$, this group contributes a share of $0.5 \times p$ "yes" answers.
- The other half follow the coin. Half of that group say "yes", which is $0.5 \times 0.5 = 0.25$ of the total.
- So observed rate = $0.5p + 0.25$.
- $0.30 = 0.5p + 0.25$ → $p = (0.30 - 0.25) / 0.5 =$ **0.10**.

Result: about 10% of people evaded tax. Yet no single "yes" on the list shows that the person really did.

<!-- fig:randresp -->

## What does differential privacy promise?

Imagine two datasets that differ by one person: one includes you, one doesn't. When a DP method runs on these two datasets, the chances of producing any given result must be very close. How close is set by **ε (epsilon)**:

$$\frac{P(\text{result} \mid \text{with you})}{P(\text{result} \mid \text{without you})} \le e^{\varepsilon}$$

In plain words: any result can be at most $e^{\varepsilon}$ times more likely (or less likely) when you are in the data.

| ε | $e^{\varepsilon}$ | Meaning |
|---|---|---|
| 0.1 | 1.11 | Very strong privacy: your presence changes the result by at most 11% |
| 0.5 | 1.65 | Strong privacy |
| 1 | 2.72 | Moderate; many applications sit around here |
| ln 3 ≈ 1.1 | 3 | The coin survey above |
| 10 | 22,026 | Weak: in theory very little guarantee is left |

**Small ε = more noise = stronger privacy = less accuracy.** It is a trade-off; the data owner and the purpose decide the right ε.

## Laplace mechanism: adding noise to a numeric answer

The most common method: compute the true answer, add noise drawn from a **Laplace distribution**, publish the result. The size of the noise depends on two things:

- **Sensitivity Δ:** the most one person can change the answer. For "how many people have diabetes?", one person changes the count by at most 1, so Δ = 1.
- **ε:** the desired level of privacy.

The noise scale is $b = \Delta / \varepsilon$. The standard deviation of Laplace noise is $\sqrt{2}\, b$.

**Worked example.** True answer: 120 diabetic patients. Δ = 1, we choose ε = 0.5.

- Scale: $b = 1 / 0.5 = 2$.
- Typical error: $\sqrt{2} \times 2 \approx 2.8$ people.
- The published number usually lands somewhere between 117 and 123; for example **121.7**.

The difference between 120 and 121 (that is, your presence) disappears inside this ±2.8 noise. But the thing the hospital really wants to know, "about 120 people", is preserved.

**Clipping for averages.** For "average salary", one person with a huge salary can change the result a lot, so Δ is unbounded. The fix is to clip values to an upper limit first: for example, treat every salary as at most 200,000. Then the sensitivity of the total salary is 200,000 and the noise is set accordingly.

<!-- sim:privlab -->

## Privacy budget: every question spends a piece of privacy

If the same question is asked again and again, the noise can be averaged away. In the simulation you can see the two curves separate when the question is asked 25 times. That's why DP has an important rule:

- **Composition:** if you ask questions with $\varepsilon_1, \varepsilon_2, \dots$, the total privacy loss is at most $\varepsilon_1 + \varepsilon_2 + \dots$
- So the data owner sets a **privacy budget** up front, for example total ε = 1.

**Example:** the budget is ε = 1. An analyst wants to ask 10 questions.

- Each question gets ε = 0.1.
- For a counting question the noise scale is $1 / 0.1 = 10$, a typical error of about ±14.
- With the same budget spent on a single question, the typical error would be ±1.4.

Asking many questions means each answer is noisier. When the budget is used up, no more questions are answered.

Two more useful properties:

- **Post-processing:** whatever you compute from a DP result afterwards (rounding, plotting, training a model), privacy does not get weaker.
- **Group privacy:** for a group of k people (a family, say) the guarantee drops to $k\varepsilon$. DP protects individuals best.

## Local and central DP

| | Central DP | Local DP |
|---|---|---|
| Where is noise added? | A trusted server collects real data and adds noise to the answer | Each user adds noise on their own device before sending |
| Who must be trusted? | The organization collecting the data | Nobody |
| Accuracy | High (little noise is enough) | Low (needs many users) |
| Example | Census statistics, counts a hospital gives to researchers | The coin survey, phone emoji and word statistics |

## DP in machine learning: DP-SGD

A model can memorize its training data. For example, a language model may repeat a credit card number that appeared in its training data word for word. **DP-SGD** makes training differentially private. Two things change at each step:

1. **Each example's gradient is clipped:** no single example's influence can exceed a limit (C).
2. **Gaussian noise is added to the summed gradient.**

**Worked example (C = 1).** A mini-batch has 3 examples. Their gradients and lengths:

| Example | Gradient | Length | Clipped |
|---|---|---|---|
| 1 | (0.6, 0.8) | 1.0 | (0.6, 0.8): already at the limit |
| 2 | (3.0, 4.0) | 5.0 | (0.6, 0.8): divided by 5, brought down to 1 |
| 3 | (0.3, −0.4) | 0.5 | (0.3, −0.4): unchanged |

- Clipped sum: (1.5, 1.2).
- Noise is added on top, for example Gaussian noise with standard deviation σ·C = 1.1.
- Then it is divided by the number of examples and a normal SGD step is taken.

Example 2 produced an unusually large gradient; maybe it belongs to a rare person. Clipping stopped it from dragging the model on its own. The noise covered the remaining traces.

The price: the model usually has somewhat lower accuracy, especially on **subgroups with few examples**. More data and larger batches shrink this loss.

## In Python

```python
import numpy as np

# A counting query with the Laplace mechanism
def dp_count(true_count, epsilon, sensitivity=1.0):
    b = sensitivity / epsilon
    return true_count + np.random.laplace(0, b)

print(dp_count(120, epsilon=0.5))         # e.g. 121.7

# Clipped mean: salaries treated as at most 200,000
def dp_mean(values, epsilon, upper=200_000):
    x = np.clip(values, 0, upper)
    eps_sum, eps_cnt = epsilon / 2, epsilon / 2           # budget split over two queries
    noisy_sum = x.sum() + np.random.laplace(0, upper / eps_sum)
    noisy_cnt = len(x) + np.random.laplace(0, 1 / eps_cnt)
    return noisy_sum / max(noisy_cnt, 1)

# Randomized response estimate
answers = np.random.rand(1000) < 0.30     # observed "yes" answers (example)
p_hat = (answers.mean() - 0.25) / 0.5

# Ready-made libraries:
# diffprivlib (IBM): DP statistics and sklearn-like models
#   from diffprivlib.models import LogisticRegression; LogisticRegression(epsilon=1.0)
# Opacus (PyTorch): DP-SGD
#   from opacus import PrivacyEngine
#   model, optimizer, loader = PrivacyEngine().make_private(module=model, optimizer=optimizer,
#        data_loader=loader, noise_multiplier=1.1, max_grad_norm=1.0)
```

## Where you meet it in ML

| Where | DP idea |
|---|---|
| **Training on health and finance data** | DP-SGD stops the model from memorizing individuals |
| **Federated learning** | Add noise to updates coming from phones; the two methods are often used together |
| **Analytics dashboards** | Publish usage statistics with noise |
| **Synthetic data** | Fake but statistically similar datasets generated with DP |
| **Language models** | Prevent personal information in the training data from being pulled out of the model |

## Problems and fixes

**1. ε chosen too large.**
- *Detect:* values like ε = 20; in theory almost no guarantee is left.
- *Fix:* report ε openly and keep it in a sensible range (usually 0.1 to 10). If accuracy is not enough, collect more data or ask fewer questions.
- *Example:* with ε = 20, $e^{20}$ is about 485 million; "with you" and "without you" results can differ almost without limit.

**2. The budget is not tracked.**
- *Detect:* unlimited DP queries can be run on the same dataset.
- *Fix:* use a "privacy accountant" that records the ε spent per query; stop when the budget is full.
- *Example:* 40 queries of ε = 0.5 each add up to ε = 20.

**3. Unbounded sensitivity (no clipping).**
- *Detect:* queries like sums or means with no upper limit on values.
- *Fix:* clip to a sensible range first, then add noise.
- *Example:* without clipping, one billionaire's income makes the noise added to average income useless.

**4. Small groups get lost in the noise.**
- *Detect:* statistics for a 15-person subgroup jump around meaninglessly.
- *Fix:* merge small groups, give that group a larger share of the budget, or show the result with a confidence interval.
- *Example:* ±3 people of noise is negligible in a group of 1000, not in a group of 15.

**5. Implementing DP with your own code.**
- *Detect:* noise generated with simple functions like `random.random()`.
- *Fix:* use tested libraries (diffprivlib, Opacus, OpenDP). Even the tiny errors of floating-point arithmetic can break the DP guarantee.

## Common mistakes

- **Confusing DP with "anonymization".** Anonymization changes the data; DP controls how the data is answered.
- **Thinking DP also blocks conclusions about groups.** "Cancer is more common among smokers" can still be published with DP. DP makes sure one person's participation doesn't change the result.
- **Thinking one ε value is enough everywhere.** The right value depends on how sensitive the data is and how many questions will be asked.
- **Treating the noisy result as "wrong".** The size of the noise is known. The result can be interpreted correctly together with a confidence interval.

## Test yourself

<details><summary><b>1. A counting query uses ε = 0.25. What are the noise scale and its typical error?</b></summary>

Since sensitivity is 1, the scale is $b = 1 / 0.25 = 4$. The typical error (standard deviation) is $\sqrt{2} \times 4 \approx 5.7$ people.
</details>

<details><summary><b>2. In the coin survey, 350 of 1000 people said "yes". What is the true rate, roughly?</b></summary>

The observed rate is 0.35. True rate ≈ (0.35 − 0.25) / 0.5 = **0.20**, about 20%.
</details>

<details><summary><b>3. The total budget is ε = 2. Someone wants to ask 5 questions. How much does each get, and what is the noise scale of a counting query?</b></summary>

Each question gets ε = 2 / 5 = 0.4. A counting query's noise scale is 1 / 0.4 = 2.5; typical error about ±3.5.
</details>

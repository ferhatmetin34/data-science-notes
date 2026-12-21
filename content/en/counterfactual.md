## Why does this topic exist?

Telling someone whose loan was rejected "your income's SHAP value is −2.1 and your card usage's −1.4" is a technically correct explanation, but it doesn't answer the person's real question. They want to know: **"What would I have had to change to be approved?"** A **counterfactual explanation** answers exactly that: "If your monthly income had been 30.5 thousand TL instead of 18 thousand, your application would have been approved."

The word means "contrary to the facts": it describes a situation that didn't happen but could have. We think like this all the time in daily life: "If I'd left five minutes earlier, I wouldn't have missed the train." That sentence names the smallest difference that would have changed the outcome. As we saw on the [interpretability](#yorumlanabilirlik) page, people think about explanations **contrastively**, asking "why did this happen rather than that?"; that's why counterfactual explanations are intuitively among the easiest kinds of explanation to understand. They also give the person a road map: what they can change and by how much.

> **In real life:** a job-application screening system rejects a candidate. The useful explanation for the candidate isn't "your years of experience had a low weight in the model", but "with at least 2 more years of relevant experience, or this certificate, you would have reached the next stage". The same explanation also gives the company a chance to question whether the model puts too much weight on one certificate.

**In short:** a counterfactual explanation states the smallest change to the input that would change a decision: "if X had been like this, the decision would have been that."

## Example: a credit model

A bank's credit model looks at two features: monthly income $g$ (thousand TL) and the share of the credit card limit in use $u$ (between 0 and 1). The model is a logistic regression:

$$z = -4 + 0.2\,g - 3\,u, \qquad P(\text{approve}) = \frac{1}{1 + e^{-z}}$$

**Terms:**
- $z$: the model's score (log-odds). If it's positive, the approval probability is above 50%.
- $0.2$: the coefficient of income; each extra thousand TL of income raises the score by 0.2.
- $-3$: the coefficient of usage; when usage rises by 10 points (0.1), the score falls by 0.3.
- $P(\text{approve})$: the approval probability; the bank approves when $P \ge 0.5$, that is, when $z \ge 0$.

The applicant, Ayşe, has an income of 18 thousand TL and card usage of 70%. Her score is $-4 + 3.6 - 2.1 = -2.5$, and her approval probability about 7.6%; the application is rejected. For approval the score needs to rise by 2.5. Which counterfactual can we offer Ayşe?

**If only income changes:** $0.2\,\Delta g = 2.5$, so $\Delta g = 12.5$. "If your income had been 30.5 thousand TL, you would have been approved."

**If only usage changes:** $-3\,\Delta u = 2.5$, so $\Delta u = -0.83$. Usage would have to fall from 70% to minus 13%; that's impossible, because the share can't go below zero. This information is valuable too: "Even if you paid your card off completely, you couldn't be approved with this income." An honest explanation system shouldn't suggest impossible or insufficient changes.

**If both change:** there are infinitely many options; for instance, if income rises to 25 thousand TL and usage falls to 33%, the score becomes $-4 + 5 - 1 = 0$. Which one do we suggest? For that we need to define what "the smallest change" means.

## What does "nearest" mean? Distance and scaling

Finding a counterfactual is an optimisation problem: among the points that change the decision, we look for the one **nearest** to the original. But income is measured in thousands of TL and usage between 0 and 1; we can't add a thousand TL and a point of usage directly. So we scale each feature by its typical variability in the data. Because it's barely affected by outliers, the **MAD** (median absolute deviation, the median of absolute deviations from the median) is usually used.

$$d_1(x, x') = \sum_j \frac{|x_j - x'_j|}{\text{MAD}_j} \qquad d_2(x, x') = \sqrt{\sum_j \left(\frac{x_j - x'_j}{\text{MAD}_j}\right)^2}$$

**Terms:**
- $x$: the original application; $x'$: a candidate counterfactual.
- $\text{MAD}_j$: the typical deviation of feature $j$ in the data. In our example, take 6 thousand TL for income and 0.2 (20 points) for usage.
- $d_1$: L1 (Manhattan) distance; the sum of the absolute values of the scaled changes.
- $d_2$: L2 (Euclidean) distance; the square root of the sum of squares of the scaled changes.

The two distances pick different counterfactuals, and the difference matters. First ask: how much does one scaled unit of change raise the score? One MAD of income (6 thousand TL) raises the score by $0.2 \times 6 = 1.2$; one MAD of usage (a 20-point drop) raises it by $3 \times 0.2 = 0.6$. Income is twice as efficient "per unit of distance".

**With L1:** L1 distance prefers to concentrate the change in the single most efficient feature. The nearest counterfactual is to raise income by 12.5 thousand TL only; the distance is $12.5 / 6 = 2.08$. Changing usage a little as well only increases the distance. That's why L1 produces **sparse** (changing few features) and short explanations.

**With L2:** L2 distance spreads the change across features. In the scaled space the shortest path runs perpendicular to the approval boundary: the change in score has the form $1.2\,a - 0.6\,b$ (where $a$ and $b$ are the scaled changes in income and usage), and the shortest path moves in the ratio of these two coefficients. Result: income rises by 10 thousand TL, usage drops by about 17 points, and the distance is $2.5 / \sqrt{1.2^2 + 0.6^2} = 1.86$. The total change is smaller, but Ayşe has to change two things at once.

Which is better depends on the situation. "Change this one thing" is usually easier to understand and act on; that's why in practice L1, or L1 with a sparsity penalty, is preferred more often.

**In short:** a counterfactual is the nearest point that changes the decision; features are scaled by MAD, L1 distance gives sparse explanations with few features, and L2 distance gives explanations that spread the change across features.

## The general recipe: the Wachter method

In a linear model we could find the nearest point by hand. In a complex model we need to solve an optimisation problem. The first general method, proposed by Wachter and colleagues in 2017, looks for the point $x'$ that minimises this loss:

$$L(x, x', y', \lambda) = \lambda\,\big(\hat f(x') - y'\big)^2 + d(x, x')$$

**Terms:**
- $\hat f(x')$: the model's prediction for the candidate point (for example, the approval probability).
- $y'$: the outcome we want to reach; for example, just above 50%.
- $\big(\hat f(x') - y'\big)^2$: how far the candidate is from the target; large if the model doesn't give the decision we want.
- $d(x, x')$: the candidate's distance from the original point (such as the scaled L1 above).
- $\lambda$ (lambda): the weight balancing the two wishes. When large, "reach the target no matter what" dominates; when small, "don't move far from the original". In practice $\lambda$ is raised step by step until the target is reached.

This loss is minimised with gradient descent or with search methods that need no gradients. The model can be of any kind; it only has to make predictions, so the method is model-agnostic.

**In short:** in general a counterfactual is found by optimising a loss that balances "reach the target decision" against "move little from the original point" using $\lambda$.

## Properties of a good counterfactual

The mathematically nearest point isn't always the best explanation. A good counterfactual should have the following properties.

**Validity:** the suggested change should really change the decision. This is easy to check on the model.

**Proximity:** the change should be as small as possible; the distance measures above take care of this.

**Sparsity:** as few features as possible should change. An explanation suggesting changes to seven features at once is useless in practice, even if it's technically the nearest.

**Actionability:** features the person can't change should be held fixed. An explanation saying "if you were 10 years older" or "if you had been born somewhere else" is both useless and can feel insulting. Some features can only change in one direction: education level can rise but not fall.

**Plausibility:** the suggested point should describe a person who could exist in the real world. Because our model's boundary is linear, telling someone with 90% usage "raise your income to 32 thousand TL" is mathematically valid; but none of the approved applications in the data has usage that high. The model has seen no data in that region, and its prediction there may be unreliable. A plausibility requirement pulls the counterfactual into a region where similar real examples exist.

**Diversity:** offering several different options instead of a single counterfactual gives the person a choice: "either raise your income by this much, or lower your card usage by this much and raise your income a little". Methods such as DiCE aim to produce several counterfactuals that are as different from each other as possible.

**In short:** a good counterfactual should be valid, close, sparse, actionable and plausible, and where possible it should offer several different options.

## Simulation: follow the arrow

<!-- sim -->

**How to read the chart.** The horizontal axis is monthly income (thousand TL), the vertical axis is the share of the card limit in use. The small dots are past applications: green approved, red rejected. The dashed line is the model's approval boundary (approval probability 50%); every point in the light green region at the lower right is approved. The large circle is the applicant you chose; it's red if rejected and green if approved. The blue arrow goes to the counterfactual the simulation found, the nearest point in the approval region. The boxes below show the current approval probability, the change needed and the scaled distance.

The default settings are the Ayşe example above. With L1 distance, see that the arrow is completely horizontal, so only income changes; then switch to L2 and watch the arrow take a diagonal path perpendicular to the boundary. With "usage only", see that no feasible counterfactual is found. Then raise usage to 90% and turn on the plausibility requirement: the arrow heads to a point with real approved applications nearby, and to get there it suggests changing both income and usage.

## Limits and pitfalls

**The Rashomon effect.** There are usually many different counterfactuals that change the same decision, and all are equally "correct". Which one is shown depends on design choices such as the distance measure and the constraints. So presenting a single counterfactual as "the reason for the decision" can mislead.

**Model or world?** A counterfactual states the change that would alter the **model's** decision. In the real world a rise in income usually affects card usage too; features can't be changed independently of each other. There are counterfactual methods that take causal relationships into account, but they need a causal model, that is, [causal inference](#nedensellik) knowledge.

**Gaming the model.** After learning the explanation, a person may change a feature just enough to pass the model without changing their real credit risk (for example by paying off their card for a short while). So it matters that suggested changes correspond to real improvement, encouraging people to actually become better applicants rather than "gaming the system".

**Privacy.** Counterfactuals reveal information about the model's decision boundary; someone collecting many counterfactuals can partly rebuild the model.

**In short:** counterfactuals explain the model's decision, not the causality of the world; there can be more than one valid counterfactual, and suggestions should be designed to correspond to real improvement.

## In Python

The code below builds the logistic model from the Ayşe example and finds the counterfactual with a grid search: it tries every point in the approval region and returns the nearest one according to the chosen distance. Features that can't change and unrealistic values (such as usage below zero) are kept out of the search.

```python
import numpy as np
import pandas as pd

def approval_probability(income, usage):
    z = -4 + 0.2 * income - 3 * usage
    return 1 / (1 + np.exp(-z))

MAD = {"income": 6.0, "usage": 0.2}

def counterfactual(income, usage, distance="l1", changeable=("income", "usage")):
    G = np.arange(5, 60.01, 0.25) if "income" in changeable else np.array([income])
    U = np.arange(0, 1.0001, 0.005) if "usage" in changeable else np.array([usage])
    gg, uu = np.meshgrid(G, U)
    approved = approval_probability(gg, uu) >= 0.5
    a, b = np.abs(gg - income) / MAD["income"], np.abs(uu - usage) / MAD["usage"]
    d = a + b if distance == "l1" else np.sqrt(a ** 2 + b ** 2)
    d[~approved] = np.inf                                 # approved points only
    if np.isinf(d.min()):
        return None
    k = np.unravel_index(d.argmin(), d.shape)
    return {"income": round(float(gg[k]), 2), "usage": round(float(uu[k]), 3), "distance": round(float(d[k]), 2)}

print("Ayşe's approval probability:", round(approval_probability(18, 0.70), 3))
print("L1:", counterfactual(18, 0.70, "l1"))
print("L2:", counterfactual(18, 0.70, "l2"))
print("Usage only:", counterfactual(18, 0.70, changeable=("usage",)))
```

In the output Ayşe's approval probability is 0.076. The L1 counterfactual raises income to 30.5 thousand TL and leaves usage alone (distance 2.08). The L2 counterfactual raises income to 28.25 thousand TL and lowers usage to 55% (distance 1.87). The exact solution we found by hand was 28 thousand TL and 53%; the small gap comes from the grid's step size. When only usage can change, the function returns `None`, because the score doesn't reach the threshold even with usage at zero. In real projects, libraries such as DiCE, which work on models with many features, replace this grid search; but the logic is the same.

## Test yourself

<details><summary>1. If Ayşe's income were 22 thousand TL instead of 18, what would the income-only counterfactual be?</summary>

The score becomes $-4 + 4.4 - 2.1 = -1.7$. For approval it needs to rise by 1.7: $0.2\,\Delta g = 1.7$, so $\Delta g = 8.5$. Counterfactual: "If your income had been 30.5 thousand TL, you would have been approved." The required increase changed because income changed, but the target income (with usage at 70%) is still 30.5 thousand TL.
</details>

<details><summary>2. Why are changes in income and usage added after dividing by MAD rather than directly?</summary>

The two features are measured in different units: one in thousands of TL, the other as a share between 0 and 1. Adding them directly penalises the feature whose unit is expressed in larger numbers. Dividing by MAD expresses each change as "how many typical deviations of that feature", making the two comparable.
</details>

<details><summary>3. A counterfactual says "if you were 45, you would have been approved". What is wrong with this explanation?</summary>

Age is a feature that can't be changed, so the suggestion isn't actionable. Also, a decision depending so much on age may point to a fairness problem. A counterfactual search should hold unchangeable features fixed; if such an explanation comes out, the model should be examined too.
</details>

<details><summary>4. Which of L1 and L2 distance gives sparser explanations, and why?</summary>

L1. L1 adds up the absolute values of the scaled changes, and to reach a fixed rise in score with the least total change it concentrates the change in the single feature that raises the score most per unit of distance. L2 adds squares, so it finds it cheaper to spread the change across several features.
</details>

<details><summary>5. Why might a mathematically valid counterfactual be "implausible"?</summary>

The suggested point may not resemble any real person in the data; for example, there may be no approved application with very high card usage. Because the model saw no training data in that region, its prediction there is unreliable, and the suggested change may not give the same result in real life.
</details>

<details><summary>6. A customer followed a counterfactual, paid off their card for two weeks and got the loan approved. Why can this be a problem?</summary>

The customer changed only the value the model looks at, without changing their real credit risk. The model reads the change as lower risk, but the risk is actually the same. Counterfactuals and models should be designed to rely on features that change through real improvement, not through short-term manipulation.
</details>

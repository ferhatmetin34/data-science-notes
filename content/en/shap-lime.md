## Why does this topic exist?

[Permutation importance and PDP](#feature-importance) describe a model's overall behaviour: "the model relies heavily on floor area overall", "as area grows, the predicted rent rises on average". But often the question is about a single prediction. When a loan application is rejected, the customer asks "why me?"; when a patient gets a high risk score, the doctor wonders "what is pushing the score up for this patient?"; when a flat's predicted rent comes out lower than expected, the estate agent asks "why did the model find this flat cheap?". Questions like these call for a **local explanation**.

This page covers two local explanation methods. **SHAP** uses Shapley values from game theory to split a prediction fairly among the features: "The average rent is 18.9 thousand TL; this flat's prediction is 20.6. Of the 1.7 thousand gap, +5.4 comes from being central, −5.4 from being small, and +2.1 from the building being new." **LIME**, on the other hand, imitates the model with a simple linear model around the prediction and presents that local model's coefficients as the explanation. Both work without looking inside the model, only by feeding it inputs and watching the output.

> **In real life:** in some countries, the United States for example, a person whose credit application is rejected must by law be told the main reasons behind the decision. A bank computes SHAP values for every rejection made by its gradient boosting model and writes the two or three features with the most negative effect ("3 late payments in the last 6 months", "95% of the card limit used") into the rejection letter.

**In short:** SHAP and LIME are local methods that explain which features made a single prediction differ from the average.

## The Shapley value: sharing a reward fairly

The Shapley value comes from game theory, a branch of economics. In 1953 Lloyd Shapley asked: if several players work together and earn something, how do we split it fairly among them? The difficulty is that the players' contributions aren't independent. In a company, a developer and a designer may each produce small things alone but a big product together; whom do we credit with the extra value?

Shapley's answer is: think of the **order** in which the players join the team. However much a player raises the payoff at the moment they join is their **marginal contribution** in that ordering. Try every possible ordering and average each player's marginal contributions. That average is the player's Shapley value.

In machine learning the "players" are the features and the "payoff" is how far a prediction is from the average prediction. A feature "joining" the team means the model knows that feature's real value in this row; features that haven't joined are treated as unknown.

**Hand example: the rent of a flat.** We have a rent model, and the average prediction over all flats is 15 thousand TL a month. The flat we're looking at is 120 m², in the city centre and has a sea view; the model predicts 26 thousand TL for it. We want to split the 11 thousand TL gap among three features: **area** (A), **location** (K) and **view** (M). For this we need to know what the model predicts when each subset of features is known; this is called the **value function** $v(S)$:

| Known features $S$ | none | A | K | M | A, K | A, M | K, M | A, K, M |
|---|---|---|---|---|---|---|---|---|
| Prediction $v(S)$ (thousand TL) | 15 | 18 | 19 | 16 | 25 | 19 | 20 | 26 |

Let's read the table. If the model knew only that the area is 120 m², it would predict 18; knowing only that it's central, 19. Knowing both, it predicts 25; that's 3 thousand TL more than the sum of the separate effects ($15 + 3 + 4 = 22$). So a large flat being central is extra valuable: there is an **interaction** between area and location. The view adds exactly 1 thousand TL in every case and interacts with nothing.

Three players have $3! = 6$ different joining orders. Let's compute each feature's marginal contribution in each order:

| Joining order | Area | Location | View |
|---|---|---|---|
| A → K → M | 3 | 7 | 1 |
| A → M → K | 3 | 7 | 1 |
| K → A → M | 6 | 4 | 1 |
| K → M → A | 6 | 4 | 1 |
| M → A → K | 3 | 7 | 1 |
| M → K → A | 6 | 4 | 1 |
| **Average (Shapley)** | **4.5** | **5.5** | **1** |

Let's read the first row step by step: with nothing known the prediction is 15; when area joins it becomes 18 (area's contribution 3), then when location joins it becomes 25 (location's contribution 7), and finally when view joins it becomes 26 (view's contribution 1). In the third row location joins first, so it adds 4 going from 15 to 19; then area adds 6 going from 19 to 25. The 3 thousand TL from the interaction is credited to whichever of area and location joins **second**. Averaging over the six orderings removes this unfairness: area gets 4.5, location 5.5 and view 1. The total is $4.5 + 5.5 + 1 = 11$; the whole gap between the prediction and the average has been shared out. The 3 thousand TL from the interaction is split half and half between the two features: area's own contribution was 3 and it gets 1.5 more, making 4.5; location's own contribution was 4 and it gets 1.5 more, making 5.5.

The same calculation can be done with a formula, without writing out the orderings:

$$\phi_j = \sum_{S \subseteq F \setminus \{j\}} \frac{|S|!\,(M - |S| - 1)!}{M!}\,\big[v(S \cup \{j\}) - v(S)\big]$$

**Terms:**
- $\phi_j$ (phi): the Shapley value of feature $j$, its share of this prediction. In the example, for area $\phi_A = 4.5$ thousand TL.
- $F$: the set of all features; $M$ is how many there are (3 in the example).
- $S$: any subset of the features other than $j$; "those already on the team before $j$ joins".
- $v(S \cup \{j\}) - v(S)$: how much the prediction changes when $j$ joins team $S$, the marginal contribution.
- $\frac{|S|!\,(M - |S| - 1)!}{M!}$: the weight of that subset; the share of all orderings in which exactly the features in $S$ come before $j$. $|S|$ is the number of elements of $S$.

Let's check area. $S = \emptyset$ (area comes first): weight $\frac{0!\,2!}{3!} = \frac{1}{3}$, contribution $18 - 15 = 3$. $S = \{K\}$: weight $\frac{1!\,1!}{3!} = \frac{1}{6}$, contribution $25 - 19 = 6$. $S = \{M\}$: weight $\frac{1}{6}$, contribution $19 - 16 = 3$. $S = \{K, M\}$ (area comes last): weight $\frac{2!\,0!}{3!} = \frac{1}{3}$, contribution $26 - 20 = 6$. Total: $\frac{3}{3} + \frac{6}{6} + \frac{3}{6} + \frac{6}{3} = 1 + 1 + 0.5 + 2 = 4.5$. The same as the ordering table.

**In short:** the Shapley value is a feature's marginal contribution averaged over all possible joining orders; it splits interactions equally between the features involved, and the shares always add up to the gap between the prediction and the average.

## Why "fair"? Four properties

What makes the Shapley value special is that it's the **only** way of sharing that satisfies the following four natural fairness conditions at the same time. This is a mathematically proven result.

1. **Efficiency:** the shares add up exactly to the payoff being shared. In SHAP language this is called **local accuracy**: $\phi_0 + \sum_j \phi_j = f(x)$, where $\phi_0$ is the average prediction. In the example $15 + 4.5 + 5.5 + 1 = 26$.
2. **Symmetry:** two features that make the same contribution to every coalition get the same share.
3. **Dummy:** a feature that contributes nothing to any coalition gets zero. If the model never uses a feature, its SHAP value is always zero.
4. **Additivity:** when explaining the sum of two models, each feature's share is the sum of its shares in the two models. Thanks to this, the SHAP values of a model made of hundreds of trees can be computed as the sum of the trees' SHAP values.

**In short:** the Shapley value is the only method that satisfies all at once: shares adding up to the prediction, equal contributions being rewarded equally, non-contributors getting zero, and additivity.

## SHAP: applying the Shapley value to a model

In the hand example we read the $v(S)$ values from a table. But in a real model, what does "area unknown" mean? The model always needs all four features as input. **SHAP** (SHapley Additive exPlanations) solves this as follows: it puts values from a **background dataset** (usually the training data) in place of the unknown features and averages the predictions. For example, $v(\{\text{area}\})$ is the average prediction over artificial rows in which this flat's area is kept and the other features are taken from all flats in the background. This is the same logic as the [PDP](#feature-importance) calculation, so the same warning applies here: if features are strongly correlated, these artificial rows may contain combinations never seen in reality.

With $M$ features there are $2^M$ subsets; 16 for 4 features, more than a billion for 30. So in practice three approaches are used. The **exact** calculation tries every subset, for a small number of features. **KernelSHAP** takes a random sample of subsets and finds the values approximately by fitting a linear regression weighted with the Shapley weights; it works with any model but is slow. **TreeSHAP** uses the structure of tree-based models (decision trees, random forests, gradient boosting) to compute exact Shapley values very fast; it's the most commonly used method for tabular data.

For a linear model the result is very simple. If the model is $f(x) = \beta_0 + \sum_j \beta_j x_j$ and the features are treated as independent:

$$\phi_j = \beta_j\,\big(x_j - \mathbb{E}[x_j]\big)$$

**Terms:**
- $\beta_j$: the coefficient of feature $j$; how much the prediction changes when the feature rises by one unit.
- $x_j$: the feature's value in the row we're explaining.
- $\mathbb{E}[x_j]$: the feature's average in the background data.
- The result: a feature's share is "how different it is from the average" times "how much a one-unit difference matters". For example, if building age has a coefficient of −0.12 (a drop of 120 TL per year) and the average building age is 20.2 years, a 3-year-old building's SHAP value is $-0.12 \times (3 - 20.2) = +2.07$ thousand TL: because the building is 17 years newer than average, it pushes the prediction up by 2,070 TL.

This formula makes one important thing clear: the SHAP value isn't the coefficient itself. The coefficient answers "what does a one-unit increase do?", while the SHAP value answers "how much did this row's value change the prediction compared with an average row?". However large a feature's coefficient, its SHAP value is zero for a row where the feature has the average value.

**In short:** SHAP computes Shapley values by putting values from a background dataset in place of unknown features; for tree models it's exact and fast with TreeSHAP, for other models approximate with KernelSHAP.

## Simulation: game, waterfall, beeswarm and dependence

<!-- sim -->

The simulation has four views. All of them use the same 300-flat dataset and the same model: rent (thousand TL) $= 6 + 0.1 \cdot \text{area} + 5 \cdot \text{central} + b \cdot \text{area} \cdot \text{central} - 0.12 \cdot \text{building age} + 2 \cdot \text{sea view}$. Here $b$ is the "interaction strength" slider (default 4, meaning 4 thousand TL extra per 100 m² in the centre). Because the model is a known formula, the SHAP values are computed exactly by trying all 16 subsets; we compared these values with the exact explainer of Python's `shap` library and confirmed that they match.

**How to read the Shapley game view.** The six orderings of the hand example above are each drawn as a row of horizontal bars. The length of a coloured segment is how much that feature adds to the prediction when it joins in that ordering. The bold row at the bottom is the average of the six orderings, that is, the Shapley values. When you change the interaction slider you'll see the area and location segments grow and shrink depending on which comes second, while staying equally shared on average.

**How to read a waterfall.** It explains a single flat and reads from the bottom up. The grey dashed line at the bottom is $\mathbb{E}[f(X)]$, the average prediction over all flats (18.92 thousand TL). Each horizontal bar is a feature's contribution: a red bar pushes the prediction up, a blue bar pushes it down. The bars are stacked upward from smallest to largest, each starting where the previous one ended. The black line at the top is $f(x)$, this flat's prediction. Flat number 18, selected by default, is a 71 m² flat in the centre, 3 years old, with no view. The chart says: being central raises the prediction by 5.42 thousand TL, being small lowers it by 5.38, the building being new raises it by 2.07, having no view lowers it by 0.44; in the end the prediction is 1.66 thousand TL above average, at 20.58 thousand TL.

**How to read a beeswarm.** It shows the SHAP values of all flats in one chart. Each row is a feature, each dot a flat. A dot's horizontal position is its SHAP value: for dots right of the zero line the feature raised the prediction, for those on the left it lowered it. A dot's colour is the feature's value for that flat: blue low, red high. Rows are sorted from top to bottom by mean absolute SHAP value; that's a SHAP-based global importance ranking. In the area row, red dots gathering on the right and blue on the left means "large flats raise the rent". Building age shows the opposite: red (old buildings) on the left. Central and sea view take two values, so they form two separate clusters. Raise the interaction and watch the area row spread: flats of the same size get different contributions depending on whether they're central.

**How to read a dependence plot.** It focuses on a single feature. The horizontal axis is the area itself, the vertical axis is area's SHAP value; each dot is a flat, coloured by whether it's central. With no interaction all dots line up on a single line. With an interaction the two colours follow two different slopes: in central flats every extra square metre contributes more. With the default settings the contribution is 12.75 thousand TL per 100 m² in the centre and 10.75 outside. The 2 thousand TL gap is exactly half of the 4 thousand TL interaction; the other half is credited to the central feature's SHAP value.

## LIME: imitating the model locally

**LIME** (Local Interpretable Model-agnostic Explanations) takes a different route. An analogy: the Earth is round, but when you walk around your own neighbourhood you use a flat map and it works perfectly well. LIME likewise assumes that a black-box model may be very complex overall but can be imitated well by a simple linear model **close to** the point we want to explain. The steps are:

1. Generate many artificial rows around the row to explain by changing its features a little.
2. Get the black-box model's predictions for these artificial rows.
3. Give each artificial row a weight that is larger the closer it is to the original row.
4. Fit a simple, interpretable model (usually a sparse linear model) to this weighted data.
5. Present the simple model's coefficients as the explanation.

$$\xi(x) = \arg\min_{g \in G}\ \mathcal{L}\big(f, g, \pi_x\big) + \Omega(g)$$

**Terms:**
- $\xi(x)$ (xi): the explanation produced for row $x$, that is, the simple model chosen.
- $f$: the black-box model we want to explain.
- $g$: the simple imitation model (surrogate); $G$ is the set of allowed simple models, for example linear models using at most 5 features.
- $\pi_x$: the proximity weight; it gives large weight to artificial rows close to $x$ and small weight to distant ones. Usually it's a **kernel** of the form $\exp(-d^2 / \sigma^2)$, where $d$ is the distance and $\sigma$ the **kernel width**.
- $\mathcal{L}$: the weighted error; how badly $g$ imitates $f$ around $x$.
- $\Omega(g)$: the simplicity penalty; it keeps $g$ from becoming too complex.

**Hand example, and why the kernel width matters.** Consider a model with a single feature: $f(x) = 0.1\,x^3$, and we want to explain the point $x = 2$. The true slope (derivative) of the curve at this point is $0.3 \cdot 2^2 = 1.2$. Suppose LIME samples the points 1.5, 2 and 2.5. The predictions are 0.3375, 0.8 and 1.5625, and the line fitted to these three points has a slope of 1.225; very close to the truth. Now take the samples from a wider area, the points 0, 2 and 4: the predictions are 0, 0.8 and 6.4, and the slope of the line rises to 1.6. For the same point we got a different explanation, depending only on how wide we defined the "neighbourhood". This is LIME's best-known weakness: the result is sensitive to the kernel width and to random sampling, and two runs for the same row can give different explanations.

**In short:** LIME generates artificial samples around the point to explain, weights them by proximity, and imitates the black box there with a simple linear model; the explanation is that local model's coefficients, and it is sensitive to the kernel width.

## SHAP or LIME?

The two methods answer different questions. SHAP answers: "How much did this row's feature values change the prediction compared with an average row?" LIME answers: "Around this row, if a feature rises a little, how much does the prediction change?" In the Python example below, for a non-central 130 m² flat, SHAP gives the central feature −4 thousand TL: "not being central lowers the rent". LIME gives the central feature a positive coefficient for the same flat: "moving towards the centre would raise the rent". Both answers are right, but they answer different questions.

| | SHAP | LIME |
|---|---|---|
| What does it explain? | The value's contribution relative to the average | The local slope (effect of a small change) |
| Theoretical guarantee | Yes: four fairness properties, contributions add up to the prediction | None; the result depends on settings |
| Consistency | With exact computation, the same on every run | Depends on sampling, can vary between runs |
| Speed | Very fast for trees (TreeSHAP), slow otherwise | Medium; a new model is fitted for every row |
| Global view | Natural, via beeswarm and dependence plots | Not natural |

In practice SHAP is the more common choice for tabular data and tree-based models. LIME is still often used for data where individual features aren't directly meaningful, such as text and images (which words, which image regions drove the decision?).

**Two important warnings.** First, SHAP and LIME explain the **model**, not the world. The sentence "being central raises the rent by 5 thousand TL" describes what the model does for this flat; it doesn't mean that moving a house to the centre would raise its rent. Causal questions need [causal inference](#nedensellik) methods. Second, with strongly correlated features (such as monthly and yearly income) SHAP can split the contribution between them in arbitrary ways; in such cases grouping the related features or removing one of them from the model gives more understandable explanations.

**In short:** SHAP explains the value's contribution relative to the average, LIME the local slope; SHAP's theoretical guarantees and consistency make it the front-runner for tabular data, but both explain the model, not causality.

## In Python

The code below generates synthetic data for 2,000 flats, trains a gradient boosting model, computes SHAP values for every flat with TreeSHAP and draws the three basic plots. It then produces a local linear explanation for the same flat with a short function that shows LIME's logic.

```python
import numpy as np
import pandas as pd
import shap
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.linear_model import Ridge

rng = np.random.default_rng(0)
n = 2000
X = pd.DataFrame({
    "area": 50 + 150 * rng.random(n) ** 1.4,            # m²
    "central": (rng.random(n) < 0.4).astype(int),
    "building_age": 40 * rng.random(n),                 # years
    "sea_view": (rng.random(n) < 0.25).astype(int),
})
rent = (6 + 0.1 * X.area + 5 * X.central + 0.04 * X.area * X.central
        - 0.12 * X.building_age + 2 * X.sea_view + rng.normal(0, 1, n))   # thousand TL
model = GradientBoostingRegressor(n_estimators=400, max_depth=3, learning_rate=0.05,
                                  random_state=0).fit(X, rent)

# 1) TreeSHAP: exact SHAP values for every flat
explainer = shap.TreeExplainer(model)
sv = explainer(X)
i = 0
print("average prediction:", round(sv.base_values[i], 2), " this flat:", round(model.predict(X.iloc[[i]])[0], 2))
print(pd.Series(sv.values[i], index=X.columns).round(2))
print("sum check:", np.abs(sv.values.sum(1) + sv.base_values - model.predict(X)).max())
print(pd.Series(np.abs(sv.values).mean(0), index=X.columns).sort_values(ascending=False).round(2))

# 2) The three basic plots
shap.plots.waterfall(sv[i])
shap.plots.beeswarm(sv)
shap.plots.scatter(sv[:, "area"], color=sv[:, "central"])

# 3) LIME's logic: sample nearby, weight by proximity, fit a linear model
def lime_explanation(model, X, x, n_samples=5000, width=0.75, seed=0):
    r = np.random.default_rng(seed)
    Z = X.sample(n_samples, replace=True, random_state=seed).to_numpy().copy()
    for j in range(X.shape[1]):
        keep = r.random(n_samples) < 0.5                 # keep half of the features at x's value
        Z[keep, j] = x[j]
    s = X.std().to_numpy()
    d = np.sqrt((((Z - x) / s) ** 2).sum(1))             # distance in standard units
    w = np.exp(-(d ** 2) / width ** 2)                   # proximity weight (kernel)
    g = Ridge(alpha=1.0).fit((Z - x) / s, model.predict(pd.DataFrame(Z, columns=X.columns)),
                             sample_weight=w)
    return pd.Series(g.coef_, index=X.columns)           # local effect per standard deviation

print(lime_explanation(model, X, X.iloc[i].to_numpy()).round(2))
```

The first flat is 130 m², not central, 24 years old and without a view. The average prediction is 19.21 and this flat's prediction 16.00 thousand TL. The SHAP values come out as +1.74 for area, −4.00 for central, −0.46 for building age and −0.49 for sea view; they add up to $-3.21$, which is exactly $16.00 - 19.21$ (the sum check gives a rounding difference of the order of $10^{-13}$). By mean absolute SHAP value, central (4.57) and area (4.55) are almost tied, followed by building age (1.16) and sea view (0.77). LIME gives the same flat coefficients of +4.35 for area, +2.56 for central, −1.08 for building age and +0.09 for sea view; these coefficients read as "local effect per standard deviation" and, as explained above, answer a different question from SHAP.

## Test yourself

<details><summary>1. If the interaction between location and area in the hand example were 5 thousand TL instead of 3 (A, K together 27, all together 28), what would the Shapley values be?</summary>

The separate effects stay the same: area 3, location 4, view 1. The 5 thousand TL from the interaction is split half and half between the two features. Area gets $3 + 2.5 = 5.5$, location $4 + 2.5 = 6.5$, view 1. The total is $5.5 + 6.5 + 1 = 13 = 28 - 15$.
</details>

<details><summary>2. Can a feature's SHAP value be zero for a row even though its coefficient is large?</summary>

Yes. In a linear model $\phi_j = \beta_j (x_j - \mathbb{E}[x_j])$, so if the row's value equals the average, the SHAP value is zero. SHAP measures not the feature's overall strength but the effect of this row's value being different from the average.
</details>

<details><summary>3. In a waterfall chart the average prediction is 18.9 and the flat's prediction 20.6. If three features have SHAP values of +5.4, −5.4 and +2.1, what is the fourth one's value?</summary>

By local accuracy, all SHAP values must add up to $20.6 - 18.9 = 1.7$. The three add up to $5.4 - 5.4 + 2.1 = 2.1$, so the fourth is $1.7 - 2.1 = -0.4$.
</details>

<details><summary>4. In a beeswarm chart, a feature's row has red and blue dots mixed on both sides of zero. What could that mean?</summary>

A high or low value of the feature doesn't move the prediction in a consistent direction. There are two possible reasons: the feature's effect is nonlinear (for example, middle values raise the prediction and extreme values lower it), or its effect depends on another feature (an interaction). To tell them apart, look at that feature's dependence plot coloured by another feature.
</details>

<details><summary>5. LIME gave different explanations for the same row in two runs. Why, and what can be done?</summary>

LIME generates its artificial samples at random, and the result depends both on that randomness and on the kernel width. Increasing the number of samples, fixing the random seed, and checking how much the result changes with different kernel widths shows how reliable the explanation is. If consistency matters, SHAP can be preferred where possible.
</details>

<details><summary>6. In a credit model, the "postcode" feature has very large SHAP values for some applications. What should that make you think about?</summary>

The model uses postcode as a strong signal. Postcode can be an indirect stand-in (proxy) for sensitive attributes such as income or ethnicity; in that case the model may be making unfair decisions. SHAP makes a possible problem visible here; but deciding whether the problem is real needs a [fairness](#fairness) analysis.
</details>

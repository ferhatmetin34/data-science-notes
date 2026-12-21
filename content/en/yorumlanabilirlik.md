## Why does this topic exist?

When a model says "reject this application" or "this patient is high risk", the **reason** matters as much as the decision itself. **Interpretability** is the degree to which a person can understand why a model made a decision. The more easily we can understand and anticipate a model's decisions, the more interpretable it is.

A famous example shows why this matters. In the 1990s, while a model was being built to predict the death risk of pneumonia patients, the researchers noticed that it saw **patients with asthma as lower risk**. Medically the opposite is true: asthma makes pneumonia dangerous. The problem was in the data: asthmatic patients were taken straight to intensive care when they arrived at the hospital, so they died less often. The model had learned this relationship as "asthma protects". Had this model been a black box and used to send asthmatic patients home for treatment, the result could have been fatal. What caught the error was that the rule the model learned could be read.

The main uses of interpretability are:

1. **Debugging:** is the model giving the right answer for the wrong reason? As in the asthma example, data leaks and spurious relationships are often only visible when you look at explanations.
2. **Trust and adoption:** a doctor or credit officer doesn't want to use a recommendation whose reasoning they don't understand.
3. **Legal requirements:** in areas such as credit, insurance and hiring, explaining the reason for a decision is required in many countries.
4. **Fairness:** does the model discriminate by sex, age or indirect stand-ins for them (such as postcode)? This question is asked by looking at explanations together with a [fairness](#fairness) analysis.
5. **Producing knowledge:** in science the goal is often not prediction but understanding the phenomenon itself; we want to see whatever the model learned.

Not every model needs interpretability. Explaining why a film recommender suggested a particular film to a user is usually not vital, and for very well-understood problems with harmless outcomes, such as reading postcodes, there's little demand for explanations. The need for interpretability grows as decisions become more consequential and as the problem becomes newer.

> **In real life:** an insurer uses a model that ranks claims by suspicion of fraud. As investigators look at the claims the model finds most suspicious, they also see the answer to "why is this suspicious?" next to each one: "policy changed in the last 30 days", "same repair shop, 4 claims in the last 6 months". These explanations both speed up the investigator's work and show whether the model is hooked on a meaningless signal (say, the format of the claim number).

**In short:** interpretability is a person's ability to understand why a model made its decision; it's needed to catch errors, build trust and meet legal and ethical requirements, and it matters more as decisions become more consequential.

## Three axes for classifying methods

Interpretability methods are grouped by three questions.

**Does the interpretability come from the model itself, or is it added afterwards?** **Intrinsically interpretable** models are readable by their structure: linear regression, logistic regression, a short decision tree or a rule list of a few rules. **Post-hoc** methods are applied after the model is trained and explain the black box from the outside: permutation importance, PDP, SHAP, LIME and so on.

**Is the method tied to a particular kind of model?** **Model-specific** methods work only for certain models: a linear model's coefficients, a tree's rules, gradient-based heat maps for neural networks. **Model-agnostic** methods only feed the model inputs and watch its outputs, so they work with any model.

**Does the explanation describe the whole model or a single prediction?** A **global** explanation describes the model's overall behaviour: "the model looks mostly at past payment behaviour". A **local** explanation describes a single decision: "this application was rejected because of 3 late payments in the last 6 months".

| Method | Intrinsic / post-hoc | Model-specific / agnostic | Global / local |
|---|---|---|---|
| Linear and logistic regression coefficients | Intrinsic | Model-specific | Global (and local) |
| [Decision tree](#karar-agaci) rules | Intrinsic | Model-specific | Global and local |
| [Permutation importance](#feature-importance) | Post-hoc | Agnostic | Global |
| [PDP, ALE](#feature-importance) | Post-hoc | Agnostic | Global |
| [ICE](#feature-importance) | Post-hoc | Agnostic | Local |
| [SHAP](#shap-lime) | Post-hoc | Agnostic (TreeSHAP is tree-specific) | Local, global when aggregated |
| [LIME](#shap-lime) | Post-hoc | Agnostic | Local |
| Global surrogate | Post-hoc | Agnostic | Global |
| [Counterfactual](#counterfactual) | Post-hoc | Agnostic | Local |

**In short:** methods are classified by whether interpretability comes from the model itself, whether they are tied to a particular kind of model, and whether they explain the whole model or a single decision.

## Intrinsically interpretable models

Instead of trying to explain a black box afterwards, using a readable model from the start is often the more reliable route, because then the explanation is the model itself, not an approximate imitation of it. On tabular data, well-built interpretable models often lose far less accuracy than expected compared with black boxes.

**Linear and logistic regression.** In [linear regression](#dogrusal-regresyon), each coefficient says how much a one-unit rise in that feature changes the prediction, holding the other features fixed. In [logistic regression](#lojistik) the coefficients are on the log-odds scale and are easiest to read after exponentiating, as an **odds ratio**:

$$\text{odds ratio} = e^{\beta_j}$$

**Terms:**
- $\beta_j$: the logistic regression coefficient of feature $j$.
- **Odds**: the probability of an event happening divided by the probability of it not happening, $p / (1 - p)$. If the probability is 0.2, the odds are $0.2 / 0.8 = 0.25$, that is, "one to four".
- $e^{\beta_j}$: by what factor the odds are multiplied when the feature rises by one unit. Above 1 it makes the event more likely, below 1 less likely.

For example, if in a gym's cancellation model the coefficient of "weekly visits" is $-0.7$, the odds ratio is $e^{-0.7} = 0.50$: one more visit a week roughly halves the odds of cancelling. If a member's cancellation probability is 20% (odds 0.25), a similar member who comes once more a week has odds of 0.124 and a probability of about 11%.

**Decision trees and rule lists.** A short [decision tree](#karar-agaci) reads as a flowchart. Rule lists are ordered rules of the form "if ... then ...; else if ... then ...". The simplest rule-learning algorithm is **OneR** (one rule): for each feature separately it builds the rule "predict the majority class for each value of this feature", counts each rule's errors, and picks the feature with the fewest errors.

**Hand example: OneR.** For 10 members of a gym we have three features and whether they cancelled:

| Member | Weekly visits | Membership type | Age group | Cancelled |
|---|---|---|---|---|
| 1 | few | monthly | young | Yes |
| 2 | few | monthly | middle | Yes |
| 3 | few | yearly | young | Yes |
| 4 | few | monthly | young | No |
| 5 | few | yearly | middle | Yes |
| 6 | many | monthly | young | No |
| 7 | many | yearly | middle | No |
| 8 | many | monthly | middle | Yes |
| 9 | many | yearly | young | No |
| 10 | many | yearly | middle | No |

For visits the rule becomes "members who come rarely cancel, those who come often don't". Of the 5 who come rarely, 4 cancelled (1 error: member 4); of the 5 who come often, 4 didn't (1 error: member 8); 2 errors in total. For membership type: 3 of the monthly members cancelled and 2 didn't; the majority is "Yes", so 2 errors. 3 of the yearly members didn't cancel and 2 did; 2 more errors, 4 in total. Age group likewise makes 4 errors. OneR picks visits, with the fewest errors, and its single rule is "a member who comes rarely cancels"; its accuracy is 80%. This rule can be told to a gym manager in one sentence and turned straight into an action (reaching out to members who come rarely).

**GAMs and scorecards.** **Generalized additive models** (GAMs) are linear models that learn a flexible curve for each feature instead of a straight line: the prediction is the sum of each feature's own curve, and each curve can be drawn and read on its own. **Scorecards**, common in banking, are logistic regression presented by giving whole-number points to each feature range: "age 25–35: 20 points, no late payment in the last 6 months: 45 points" and so on. If the total score passes a threshold, the application is approved.

**In short:** linear and logistic regression, short trees, rule lists, GAMs and scorecards are readable by their structure; with them, the explanation is the model itself.

## Global surrogate: imitating the black box with a readable model

If we have to use a black-box model, one way to explain it overall is a **global surrogate** model. The idea: treat the black box's predictions as the target variable and train an interpretable model (usually a short decision tree) that imitates those predictions. The surrogate's rules are an approximate summary of the black box's behaviour. But we must measure how reliable this summary is; this is called **fidelity**:

$$R^2_{\text{fidelity}} = 1 - \frac{\sum_i \big(\hat y_i^{\,\text{surrogate}} - \hat y_i^{\,\text{black box}}\big)^2}{\sum_i \big(\hat y_i^{\,\text{black box}} - \bar{\hat y}^{\,\text{black box}}\big)^2}$$

**Terms:**
- $\hat y_i^{\,\text{black box}}$: the black box's prediction for row $i$; for the surrogate this is the "true" value.
- $\hat y_i^{\,\text{surrogate}}$: the surrogate's prediction for the same row.
- $\bar{\hat y}^{\,\text{black box}}$: the average of the black box's predictions.
- $R^2_{\text{fidelity}}$: how much of the variation in the black box's predictions the surrogate explains. Close to 1 means the surrogate's rules summarise the black box well. Careful: this measures how well the surrogate imitates the **black box**, not how well it predicts **reality**.

The core dilemma of a global surrogate is the balance between fidelity and readability. As the surrogate tree gets deeper it imitates the black box better, but its rules get longer; at depth 6, nearly 50 rules can no longer be read at a glance. And if fidelity is low, the surrogate's story is not the black box's story, and conclusions drawn from it can mislead.

<!-- sim -->

**How to read the charts.** In both heat maps the horizontal axis is membership length (months) and the vertical axis is the monthly fee (TL). Colours show the cancellation probability: blue low, red high (the scale is above the charts). The left map is the black box's prediction at each point. The right map is the surrogate tree's prediction: each rectangle is a rule (leaf), and the percentage inside is the cancellation probability that rule predicts. The text box below writes out the tree's rules question by question. The boxes at the bottom show the fidelity $R^2$, how often the two models make the same decision at the 50% threshold, and the number of rules. First, on the "with interaction" black box, raise the depth from 1 to 4 and watch fidelity rise from 0.54 to 0.97 while the number of rules goes from 2 to 16. Then, with "with interaction and wiggles", see how much deeper you need to go to reach the same fidelity.

**In short:** a global surrogate trains a readable model to imitate the black box's predictions; the reliability of the explanation is measured by fidelity, and as fidelity rises readability falls.

## What does a good explanation look like?

When people explain something to each other they use certain patterns, and machine learning explanations are easier to understand the more they follow those patterns. The main observations from research in the social sciences are these.

Good explanations are **contrastive**. People usually ask not "why was this decision made?" but "why was this decision made rather than another one?". Someone whose loan was rejected wants to know how their application differs from an approved one. [Counterfactual explanations](#counterfactual) answer exactly this question.

Good explanations are **selective**. Hundreds of small factors may affect a decision, but people want to hear the two or three main reasons. Saying the three largest SHAP values is a better explanation than listing all 40.

Good explanations are **truthful** and **consistent**. The explanation should reflect what the model really does (high fidelity), and two very similar applications shouldn't get very different explanations.

Good explanations are **shaped for the audience**. For a data scientist a table of SHAP values fits; for a customer, the sentence "because you paid late 3 times in the last 6 months".

**In short:** a good explanation is contrastive, selective, truthful, consistent and suited to its listener.

## Pitfalls

**Explanations describe the model, not the world.** A model having learned a relationship like "smoking shortens hospital stays" doesn't show that smoking really has that effect; as in the asthma example, it may reflect a selection effect in the data. Causal questions need [causal inference](#nedensellik) methods.

**The Rashomon effect.** Many different models with almost the same accuracy can be trained on the same data, and they can give very different explanations. One model saying "the most important feature is income" doesn't mean that's the only true story in the data; how importance is spread across correlated features can even depend on the random seed.

**Explanations can be manipulated.** Post-hoc explanation methods can be deliberately fooled: research has shown that a model making discriminatory decisions can be built to produce innocent-looking explanations by behaving differently on the artificial samples LIME and SHAP generate. That's why, in high-stakes areas, intrinsically interpretable models should be preferred where possible, and explanations should be backed by independent tests.

**In short:** explanations describe the model's behaviour, not causality; different models with the same accuracy can tell different stories, and post-hoc explanations can be fooled.

## In Python

The code below does three things: it runs the OneR algorithm on the gym table, converts a logistic regression coefficient into an odds ratio, and imitates a gradient boosting model with a shallow decision tree to measure fidelity.

```python
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.tree import DecisionTreeRegressor, export_text
from sklearn.metrics import r2_score

# 1) OneR: one rule per feature, pick the one with fewest errors
members = pd.DataFrame({
    "visits": ["few"] * 5 + ["many"] * 5,
    "type": ["monthly", "monthly", "yearly", "monthly", "yearly", "monthly", "yearly", "monthly", "yearly", "yearly"],
    "age": ["young", "middle", "young", "young", "middle", "young", "middle", "middle", "young", "middle"],
    "cancelled": list("YYYNYNNYNN"),
})
for feature in ["visits", "type", "age"]:
    table = pd.crosstab(members[feature], members["cancelled"])
    rule = table.idxmax(axis=1).to_dict()
    errors = int((table.sum(axis=1) - table.max(axis=1)).sum())
    print(f"{feature:7s} rule={rule}  errors={errors}")

# 2) From a logistic coefficient to an odds ratio
beta = -0.7
print("odds ratio:", round(np.exp(beta), 3))

# 3) Global surrogate: imitate the black box with a tree of depth 1-4
rng = np.random.default_rng(1)
n = 3000
X = pd.DataFrame({"months": rng.uniform(0, 60, n), "fee": rng.uniform(100, 600, n)})
z = -0.6 - 1.1 * (X.months - 24) / 12 + 0.55 * (X.fee - 300) / 100
y = rng.random(n) < 1 / (1 + np.exp(-z))
black_box = GradientBoostingClassifier(random_state=0).fit(X, y)
p_bb = black_box.predict_proba(X)[:, 1]                      # the surrogate's target: the black box's prediction
for depth in [1, 2, 3, 4]:
    surrogate = DecisionTreeRegressor(max_depth=depth, random_state=0).fit(X, p_bb)
    print(depth, "fidelity R2:", round(r2_score(p_bb, surrogate.predict(X)), 3),
          "rules:", surrogate.get_n_leaves())
surrogate = DecisionTreeRegressor(max_depth=2, random_state=0).fit(X, p_bb)
print(export_text(surrogate, feature_names=list(X.columns), decimals=2))
```

In the OneR output you'll see visits making 2 errors, and membership type and age group 4 each. The odds ratio comes out at 0.497. In the surrogate tree, fidelity goes 0.63, 0.78, 0.91 and 0.95 as depth rises from 1 to 4, while the number of rules doubles at each level (2, 4, 8, 16). The four rules at depth 2 summarise that the group with the highest cancellation probability (about 74%) is members of less than 26 months paying more than 293 TL, and the group with the lowest (about 11%) is members of more than 35 months.

## Test yourself

<details><summary>1. A model's explanation is classified as "local and post-hoc". What does that mean? Give an example.</summary>

The explanation describes a single prediction (local) and is produced after the model is trained, independently of the model's structure (post-hoc). A SHAP waterfall chart or a LIME explanation for a single application are examples.
</details>

<details><summary>2. In logistic regression a feature's coefficient is 0.4. How do the odds change if the feature rises by two units?</summary>

Each unit multiplies the odds by $e^{0.4} = 1.49$. Two units multiply them by $e^{0.8} = 2.23$; effects on the odds are multiplicative.
</details>

<details><summary>3. In the OneR example, why does the "membership type" rule make 4 errors?</summary>

Of the 5 monthly members, 3 cancelled and 2 didn't; the rule follows the majority, "a monthly member cancels", and is wrong for 2 members. Of the 5 yearly members, 3 didn't cancel and 2 did; the rule says "a yearly member doesn't cancel" and is wrong for 2 more. 4 errors in total.
</details>

<details><summary>4. A surrogate tree has a fidelity R² of 0.45. Is it right to present its rules to management as "this is how our model works"?</summary>

No. A fidelity of 0.45 means the tree explains less than half of the variation in the black box's predictions. The rules reflect only a rough part of the black box's behaviour; presenting them creates false confidence. Either the tree should be made deeper or other methods (SHAP, ALE) should be used.
</details>

<details><summary>5. Is the pneumonia model saying "asthma lowers risk" a model error or a data problem?</summary>

The model learned the relationship in the data correctly: in the data, asthmatic patients really did die less. The problem is that the cause of this relationship is not asthma itself but the intensive treatment given to asthmatic patients. The model learned an associational pattern, not a causal one; the explanation made the pattern visible, and domain knowledge revealed it was wrong.
</details>

<details><summary>6. Two models have the same test accuracy, but one says "the most important feature is income" and the other "the most important feature is spending". How is that possible?</summary>

Income and spending are probably strongly correlated and carry the same information. The two models chose to take that information from different features; this is an example of the Rashomon effect. Assessing importance as the sum of the two features (as a group) gives a more consistent picture.
</details>

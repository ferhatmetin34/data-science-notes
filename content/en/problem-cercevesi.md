## Why this topic?

The most expensive mistake in a data project is not picking the wrong model but **solving the wrong question**. You spend three months building a perfect model, and then it turns out nobody knows what to do with its output. Problem framing is the craft of turning a vague business request into a data question that is measurable, answerable and **actionable**.

> **In real life:** A doctor does not prescribe medicine straight away. First they ask: "what is the complaint, since when, what do you want to change?" "I don't feel well" is not a diagnosis; "a 38.5 °C fever for three days" is a measurable starting point. Data projects are the same: "let's raise customer satisfaction" is not a problem, it is a wish.

## From a vague request to a measurable target

Example request: *"We're losing customers, let's do something."*

To turn this sentence into a data question, ask:

| Question | Answer in this example |
|---|---|
| **Which decision** will change? | Which customers get a discount offer |
| **Who** decides, and **when**? | The CRM team, at the start of each month |
| **What information** do we have at decision time? | Usage and billing data up to the end of last month |
| **What** are we predicting? | "Will this customer cancel within the next 30 days?" (yes/no) |
| **How** will we measure success? | The campaign's net profit: value of saved customers minus offer cost |
| What does an **error** cost? | A needless offer (FP): 100 TL. A missed customer (FN): 2,000 TL of lost revenue |
| What is done **today**, without a model? | Everyone whose contract is ending gets an offer |

Now we have a **binary classification** problem, a clear **target variable** (cancels within 30 days), a **decision moment** and a **business metric** (net profit).

## Choosing the problem type

The same business question can be framed in different ways. The choice depends on how the decision will be made.

| Business question | Framing | Output |
|---|---|---|
| Who will leave? | Classification | Yes/no or a probability |
| When will the customer leave? | Survival analysis | Risk over time |
| How much will they spend next month? | Regression | A number |
| Whom should we contact first? | Ranking | An ordered list |
| What groups do our customers form? | Clustering | Segments |
| Does the discount offer work? | Causal inference / A/B test | Effect size |
| If I make an offer, will this person stay? | Uplift modeling | Per-person effect |

The last row matters: "who will leave?" and "whom should we make an offer to?" are **not the same question**. Making an offer to someone who would stay anyway, or who will leave whatever you do, is waste. The real value is in those whose minds the offer changes.

## Metric first, model second

Before building a model, write down three kinds of metric:

1. **Business metric (north star):** what we really care about. Net profit, revenue saved.
2. **Model metric:** for training and comparing models. Precision, recall, AUC, log loss.
3. **Guardrail metrics:** things that must not get worse. Complaint rate, offers per customer, fairness across groups.

The model metric must serve the business metric. The most common trap is treating a model metric (especially accuracy) as the goal itself.

You can see this in the simulation below. 95% of customers stay anyway, so even the rule "offer to no one" gets 95% accuracy. But profit peaks at a different threshold.

<!-- sim:framing -->

**By hand: getting the threshold from money.** Customer value $V = 2{,}000$ TL, offer cost $C = 100$ TL, the offer keeps a leaving customer with probability $s = 0.3$.

- Expected gain from making an offer to one customer: $P(\text{leaving}) \cdot s \cdot V - C = P \cdot 600 - 100$.
- Make the offer if this is above zero: $P > 100 / 600 \approx 0.17$.

So the offer pays off when a customer's leaving probability is **above 17%**, not 50%. The right threshold comes from the cost of errors. (This needs well-calibrated model probabilities; see the Model evaluation part.)

## Baseline: a dumb but honest solution first

Start every project with the simplest solution and measure it:

- **Do nothing** (today's situation).
- **A simple rule:** "offer to those whose contract ends this month", "offer to those with more than 2 complaints in the last 30 days".
- **A single-feature model** or logistic regression.

A complex model is valuable only if it clearly beats the baseline. In the simulation, "offer to everyone" loses a lot of money. The simple rule makes a small profit. A good model makes much more. Showing that gap is the clearest way to prove a project's value.

> **In real life:** When evaluating a weather app's "will it rain tomorrow?" forecast, the first baseline is "tomorrow will be like today". In many cities this simple rule works surprisingly well. A forecasting model that cannot beat it is worthless, however complex it is.

## When not to use ML

ML is not the answer to every problem. Stop and think when:

- **The rule is already known and fixed.** "No credit for under-18s" is a law; there is nothing to learn.
- **The decision will not change.** If the same thing happens whatever the prediction says, the prediction is useless.
- **There is not enough representative data.** You do not build a 200-feature model from 40 examples.
- **Errors are unacceptable and must be explained.** Some decisions need an explainable, auditable rule.
- **A simple analysis is enough.** "In which city did sales drop?" is answered with a SQL query and a chart, not a model.

## Problems: how to detect them, how to fix them

**1. Predicting with information not available at decision time (leakage from the framing).**
Putting "number of cancellation calls" into a "will they leave?" model: that information is created while the customer is already leaving.
- *Detect:* validation results are unbelievably good (AUC 0.99); the top feature is almost the target itself; performance collapses in production.
- *Fix:* for every feature ask "was this value known at decision time?"; cut the data on a timeline (features before the cut-off date, target after it); time-based validation.

**2. The wrong unit of analysis.**
The target is "will the customer leave?" but each row is an "invoice". The same customer appears in both train and test.
- *Detect:* customer IDs repeat across train and test; the test score is much better than production.
- *Fix:* one row = the unit the decision is made about (the customer); split by customer (group split).

**3. The proxy target drifts from the real target.**
Because "satisfaction" cannot be measured, "time spent in the app" is optimized. Later it turns out users spend more time because they cannot find what they are looking for.
- *Detect:* the proxy metric goes up while the business metric (revenue, repeat purchases, complaints) stalls or gets worse.
- *Fix:* regularly compare the proxy with the real target; add guardrail metrics; measure the real target with an A/B test where possible.

**4. A prediction, but no action.**
A perfect "who will leave" list is produced, but the CRM team has no budget or process for it.
- *Detect:* the model's output goes into a report and stays there; nobody can answer "what did you do with this list?"
- *Fix:* before starting, name the owner of the action and the process; test with a small pilot whether the action works.

**5. Feedback loops.**
The model makes offers to customers it calls "risky", and they stay. In the new data these customers look like "stayers", and the model learns "these were not risky".
- *Detect:* with each retraining the groups the model calls high risk shrink; treated and untreated customers are mixed in the same data.
- *Fix:* record the intervention in the data; keep a random control group (a small group that never gets offers); use uplift modeling.

## Common mistakes

- **Starting from the data with "what can we find here?"** Decision and question first, data second.
- **Choosing the success criterion after the project is done.** A metric chosen afterwards always makes the project look successful.
- **Chasing "the most accurate model".** The goal is not the most accurate model but the best decision.
- **Talking to stakeholders once and disappearing.** The framing should be checked several times during the project.

## Test yourself

<details><summary><b>1. An e-commerce company wants to "reduce return rates". Turn this into a measurable data question.</b></summary>

For example: "At the moment an order is placed, what is the probability it will be returned within 30 days?" (classification). Decision: show a size guide on the product page or a warning before payment for high-risk orders. Business metric: the drop in return costs minus lost sales. Guardrail: the conversion rate must not fall.
</details>

<details><summary><b>2. In a fraud model, a needlessly blocked transaction (FP) costs 5 TL of customer annoyance, and a missed fraud (FN) costs 1,000 TL on average. Above which probability should a transaction be blocked?</b></summary>

Blocking saves $P \cdot 1{,}000$ in expectation and costs $(1 - P) \cdot 5$. Block if $P \cdot 1{,}000 > (1-P) \cdot 5$: $P > 5 / 1{,}005 \approx 0.005$. So even a 0.5% risk is worth blocking: the threshold is far from 50%.
</details>

<details><summary><b>3. A model predicting "which patients will be readmitted within 30 days" gets 99% AUC. Its top feature is "follow-up appointment cancelled after discharge". What do you think?</b></summary>

Suspected leakage. The appointment is often cancelled because the patient has already been readmitted; the information does not exist at decision time (discharge). Drop this feature, cut the data at the discharge date and re-evaluate the model.
</details>

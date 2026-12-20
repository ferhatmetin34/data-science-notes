## One morning in a coffee shop

You own a chain of coffee shops. You have thousands of receipts, loyalty card records and app logins. And you have questions: *How many croissants should I bake tomorrow? Which customers are about to leave me? Where should the next shop open?*

**Data science** is the work of answering questions like these with data. It takes raw records, cleans them, finds the patterns inside and ends with a **decision** or a **prediction**. If no decision comes out of it, however impressive the work looks, it is just a fancy calculation.

Three different skills meet to make this possible:

<!-- fig:venn -->

- **Math & statistics:** measuring uncertainty, answering "is this difference just chance?".
- **Programming:** processing millions of rows, building models, automating results.
- **Domain knowledge:** knowing which question matters and which result is nonsense. Someone who does not know the coffee business may think "hot drink sales rise on rainy days" is a discovery.

Programming plus domain knowledge without statistics creates the **danger zone**: the code runs, the charts look great, but the results may rest on pure chance.

## Roles that work with data

| Role | Main question | Typical output |
|---|---|---|
| Data analyst | What happened, and why? | Dashboard, report |
| Data scientist | What will happen, what should we do? | Model, experiment result, recommendation |
| Data engineer | Is data flowing correctly and on time? | Data pipeline, data warehouse |
| ML engineer | Does the model run reliably in production? | API, deployment, monitoring |

In real life the lines are blurry; in small companies one person wears all of these hats.

## Reasoning in two directions: probability and statistics

You can never see all your customers (the **population**); you see only part of them (a **sample**). Two different questions can be asked:

<!-- fig:infer -->

- **Probability (deduction):** I know the population; what should I expect in a sample? *"If 30% of customers drink lattes, what is the chance that nobody in a group of 10 does?"*
- **Statistics / inference (induction):** I have seen a sample; what can I say about the population? *"64 of today's 200 customers bought a latte. What share of all my customers like lattes?"*

Daily data science work is mostly the second: looking through a small window and talking about the big picture. That is why statistics never gives 100% certainty; it **measures uncertainty**. Saying "supports" or "suggests" is more honest than "proves".

## How does a project run?

Data science projects move in a loop, not a straight line. The most common framework is **CRISP-DM**. Click each step using the coffee chain example:

<!-- sim -->

Three golden rules come out of this loop:

1. **Choose the success metric before collecting data.** Not "a good model" but "a model that catches 60% of churners without going over budget". If the metric is picked afterwards, people unknowingly pick the one that flatters them.
2. **Always start with a baseline.** Even a simple rule like "no visit in 30 days means gone" is the bar a complex model must clear. A model that cannot beat the baseline is useless.
3. **Garbage in, garbage out.** Most of the time goes into preparing data, and it should. Even the most advanced model cannot get correct results from wrong, missing or biased data.

## Test yourself

<details><summary><b>1. Whose job is "Why did sales drop last month?" mostly?</b></summary>

A data analyst's. It is about explaining the past. "Which customers will leave next month?" is a data scientist's question.
</details>

<details><summary><b>2. Drawing conclusions about all customers from a survey of 500: probability or statistics?</b></summary>

Statistics (inference). We go from the sample to the population.
</details>

<details><summary><b>3. The model has 95% accuracy but the business is unhappy. Which step was probably done poorly?</b></summary>

Business understanding. The success metric may not match the real goal. For example, if 95% of customers do not churn anyway, a model that says "everyone stays" also gets 95% accuracy.
</details>

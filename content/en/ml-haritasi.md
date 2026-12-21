## Why this topic?

This site has more than 200 topics. Without a map that ties them together, you get lost. This topic is that map: where AI, machine learning, deep learning and statistics sit relative to each other, the main families of ML, and **which family to look at when you meet a problem**.

<!-- fig:aimap -->

## What does "learning" mean?

In classic programming, a person writes the rules: "if an e-mail contains 'free' and 'click', it is spam." In machine learning you give the computer **examples** and it finds the rules itself.

| | Classic programming | Machine learning |
|---|---|---|
| Input | Data + rules | Data + correct answers (or just data) |
| Output | Answers | Rules (a model) |
| Strength | Transparent, exact | Works where rules are hard to write |
| Weakness | You must think of every case | Only as good as the data |

> **In real life:** Try writing rules to describe a cat to a child: "four legs, furry, whiskers…" A dog also has four legs and fur. A fox has whiskers too. The rules never end. But show the child 20 cats and 20 dogs and they learn to tell them apart on their own. Machine learning is that second way.

## The main families of ML

### Supervised learning: learning with an answer key

Every example's correct answer (**label**) is known. The model learns the relation between input and answer, then predicts the answer for new examples where it is unknown.

- **Regression:** the answer is a number. House price, delivery time.
- **Classification:** the answer is a category. Spam or not, which disease.

> **In real life:** A student preparing for an exam solves old questions that come with an answer key. They correct themselves when they get one wrong. In the exam they meet questions they have never seen and apply what they learned. If they memorised the old questions (overfitting), they fail on new ones.

### Unsupervised learning: no answers, but structure

There are no labels. The model finds patterns in the data on its own.

- **Clustering:** group similar things.
- **Dimensionality reduction:** squeeze many columns into few.
- **Anomaly detection:** find what is unusual.
- **Association rules:** find what appears together.

> **In real life:** Think of grandma's button box: hundreds of mixed buttons. Nobody told you "these are the categories", but you can sort them by colour, size or number of holes. While you do it, an odd button (a badge!) catches your eye: that is anomaly detection.

### Reinforcement learning: trial, error and reward

An **agent** takes actions in an environment and receives a **reward** (or penalty) after each one. Its goal is to learn the behaviour that maximises total reward in the long run. Nobody tells it "the right move was this".

> **In real life:** Learning to ride a bike. Nobody tells you which muscle to tense how much at each moment. You fall (penalty), you stay balanced (reward), and over time your body learns the right behaviour.

### Self-supervised and generative: answers made from the data itself

No person provides the label; it is created automatically from the data. Predicting the next word of a sentence is an example: the answer is already in the text. Large language models (LLMs) are trained this way. Once trained, they can **generate** new text, images or sound: this is called **generative AI**.

### In between

- **Semi-supervised:** a little labelled data, lots of unlabelled data.
- **Active learning:** the model itself chooses which examples should be labelled.
- **Transfer learning:** carrying what was learned on one problem to another.

## Problem → family: an interactive chooser

Answer the questions below with your own problem in mind.

<!-- sim:mlmap -->

## Statistics and ML: the same tools, different questions

Linear regression is both a statistics method and an ML method. The difference is in the question asked:

| | Statistics (inference) | Machine learning (prediction) |
|---|---|---|
| Main question | Is this relation real, how big is it, how sure are we? | What will the answer be for a new example? |
| Key output | Coefficients, confidence intervals, p-values | Error on test data |
| Model | Usually simple and interpretable | As complex as needed |
| Typical use | A drug's effect, a policy's outcome | Recommendation, classification, forecasting |

A good data scientist knows both: proving the link between smoking and cancer is an inference question; predicting a patient's risk over the next 5 years is a prediction question.

## Other important distinctions

- **Parametric vs nonparametric:** Linear regression summarises the world with a fixed number of parameters (the slope and intercept). k-NN keeps all the data; its "model" grows as data grows.
- **Batch vs online learning:** Is the model trained once on all the data, or updated as each new data point arrives? (A credit card fraud model is usually closer to online learning.)
- **Discriminative vs generative models:** A discriminative model answers "is this e-mail spam?" directly. A generative model learns "what do spam e-mails look like?" and can use that to classify too (like Naive Bayes).

## Problems: how to detect them, how to fix them

**1. Answering a causal question with a prediction model.**
"Heavy app users churn less, so let's send everyone notifications to get them using the app." The model learned a correlation, not the effect of the notification.
- *Detect:* the question contains "what happens if we do X?"; the decision is an intervention.
- *Fix:* an A/B test or causal inference methods (the Causal inference part).

**2. Looking for a supervised solution without labels.**
"Let's predict fraud", but nobody knows who committed fraud in the past.
- *Detect:* there is no target column, or it is tiny and unreliable.
- *Fix:* start with anomaly detection, have experts review the suspicious cases to collect labels (active learning), then move to a supervised model.

**3. Deep learning for everything.**
Building a large neural network for a 5,000-row table.
- *Detect:* gradient boosting or logistic regression scores the same or better; training takes very long; the model cannot be explained.
- *Fix:* for tabular data, strong baselines such as gradient boosting first. Deep learning shines on unstructured data such as images, sound and text, and on very large datasets.

**4. Treating clustering output as "real" groups.**
K-Means always finds k groups, even when the data has none.
- *Detect:* changing the number of clusters changes everything; low silhouette score; the groups make no business sense.
- *Fix:* cluster validation methods, different algorithms and, above all, interpretation with domain experts (the Unsupervised part).

## Common mistakes

- **Using AI, ML and deep learning as synonyms.** They are nested sets; look at the map.
- **Confusing "unsupervised" with "no need for labels at all".** You still need some kind of validation to judge the results.
- **Choosing the method before the problem.** Instead of "let's do an LLM project", start with "let's solve this problem".

## Test yourself

<details><summary><b>1. A bank wants to predict whether loan applications will be repaid, from past applications. Which family and subtype?</b></summary>

Supervised learning, classification (repaid / not repaid). The answer is known for past applications.
</details>

<details><summary><b>2. A music app wants to group songs by listening data, but has no ready "genre" labels. Which family?</b></summary>

Unsupervised learning, clustering. Dimensionality reduction can also be used to squeeze songs into a few dimensions for visualisation.
</details>

<details><summary><b>3. An online shop wants to keep learning which version of a home page banner gets more clicks and shift traffic to the best one. Which family?</b></summary>

The simplest form of reinforcement learning: a **multi-armed bandit**. Each banner is an "arm", a click is the reward. The system both tries (exploration) and uses the best (exploitation).
</details>

## Why this topic exists

A language model computes the probability distribution of the next token conditioned on the given text; on the [How an LLM works](#llm) page we saw how this distribution is built and how it is sampled with parameters such as temperature, top-p and max tokens. A **prompt** is the whole text we condition the model's answer on: instructions, examples, context documents and the user's question. The same model gives very different answers to the same question depending on the prompt, because what changes is not the model's weights but the text the output distribution is conditioned on. **Prompt engineering** is the work of systematically designing, measuring and improving the conditioning text so that the desired output becomes likely and unwanted output unlikely.

This definition has two consequences. First, a prompt does not teach a model anything new; it only selects which of the behaviours learned during pre-training and alignment comes out. Second, prompts behave like a model's hyperparameters: small changes in format can change results a lot, so they should be chosen by measuring on a test set, not by intuition. This page first explains how a prompt reaches the model, then the theory of zero-shot and few-shot learning, the biases few-shot examples bring and how to correct them, chain-of-thought and self-consistency, structured output, the cost of multi-turn chat and systematic prompt development.

**In short:** a prompt is the whole text that conditions the model's output distribution; prompt engineering is designing and measuring that condition to bring out the desired behaviour without changing the weights.

## How does a prompt reach the model?

Chat APIs take messages with roles. A **system message** is the message at the start of a conversation that defines the model's general behaviour, role, rules and output format. A **user message** is the user's input, and an **assistant message** is one of the model's earlier answers. The model does not see this structure as separate pieces: the API turns the messages into a single token sequence with a **chat template**, placing special tokens before and after each role, and the model produces the continuation of that sequence. The effect of the system message is not magic; during alignment training the model learned to follow instructions between those special tokens more closely. Many providers train their models with an **instruction hierarchy**: a rule in the system message should win over a conflicting request in a user message, and a user message should win over text in a tool output or a document.

A good prompt usually has these parts: a clear definition of the task, context the model does not know (audience, constraints, terms), the output format, examples if needed, and what to do in ambiguous cases. Documents or user data are separated from instructions with delimiters (for example XML tags or triple quotes), so the model can tell which text is instruction and which is data. This separation is not full protection against prompt injection; defences are covered on the [Function calling, agents and MCP](#ajanlar) page.

**Role prompting** ("You are an experienced data engineer") is a common technique, but its effect is disputed: some studies find benefits in tone and level of detail, but no consistent gain in factual accuracy. Rather than assigning a role, it is more reliable to state plainly what information and level of detail the task needs.

**In short:** messages and their roles are turned into a single token sequence through a chat template; the system message is a condition the model has learned to follow. A good prompt clearly defines the task, context, format and ambiguous cases, and separates data from instructions.

## Zero-shot, few-shot and in-context learning

**Zero-shot prompting** means describing the task to the model with instructions only, without any examples. **Few-shot prompting** means adding a few input-output examples (demonstrations) next to the instruction. Brown et al. (2020) showed that GPT-3 could perform new tasks from examples in the prompt alone, without any weight update, and called this **in-context learning**.

If the weights do not change, what does the model "learn"? In the Bayesian reading of Xie et al. (2022), pre-training data was generated from many hidden "tasks" or "concepts" $\theta$, and the model learns to model the mixture of these tasks. The examples in the prompt, $D$, are evidence about which task is at hand:

$$
p(y \mid x, D) = \sum_{\theta} p(y \mid x, \theta)\, p(\theta \mid D), \qquad p(\theta \mid D) \propto p(\theta) \prod_{i=1}^{k} p(x_i, y_i \mid \theta)
$$

Terms:
- $x$, $y$: the new input and the output the model will produce.
- $D = \{(x_1, y_1), \dots, (x_k, y_k)\}$: the $k$ examples in the prompt.
- $\theta$: the hidden task, for example "sentiment classification" or "topic classification".
- $p(\theta)$: the model's prior belief about tasks, coming from pre-training.
- $p(x_i, y_i \mid \theta)$: the probability of seeing an example under that task.
- $p(\theta \mid D)$: the posterior belief about the task after the examples.

In this reading examples do not teach the model the task, they identify it: as the number of examples grows, the posterior concentrates on the right task and the model uses that task's output format and label space.

**Worked example.** Consider a prompt that classifies product reviews. Two tasks are plausible for the model: $\theta_1$ sentiment classification (positive/negative) and $\theta_2$ topic classification (shipping/product). The priors are equal. Each example such as "The headphones broke in two days → negative" has probability 0.60 under $\theta_1$ and 0.15 under $\theta_2$, so each example shifts the likelihood ratio 4-fold towards $\theta_1$. If the task is understood correctly the model produces the right label in the right format with probability 0.9, otherwise 0.1.

| Number of examples, $k$ | Posterior odds, $4^k$ | $p(\theta_1 \mid D) = 4^k/(4^k + 1)$ | Probability of the right label, $0.9\,p + 0.1\,(1-p)$ |
|---|---|---|---|
| 0 | 1 | 0.5000 | 0.5000 |
| 1 | 4 | 0.8000 | 0.7400 |
| 2 | 16 | 0.9412 | 0.8529 |
| 3 | 64 | 0.9846 | 0.8877 |
| 4 | 256 | 0.9961 | 0.8969 |

The first two examples bring a large gain, while the fourth adds almost nothing; accuracy approaches the task's own limit of 0.9. Practice shows the same pattern: a few examples help a lot, after which returns diminish. If examples identify the task, then when an instruction already identifies the task clearly, examples contribute little; this is one explanation of why zero-shot is enough for most tasks with strong instruction-tuned models.

**In short:** few-shot examples do not change the model's weights; in the Bayesian reading they update its belief about which task to perform. A few examples make the task clear, after which returns diminish.

### Biases of few-shot examples and contextual calibration

Zhao et al. (2021) showed that few-shot prompts create three systematic biases. **Majority label bias**: the label that appears often in the examples is predicted more often. **Recency bias**: the label of the last example is predicted more often. **Common token bias**: label words that are frequent in pre-training are preferred. Lu et al. (2022) also found that merely reordering the same examples can move accuracy from random-guess level to the best result.

**Contextual calibration** is a method for measuring and correcting this bias. A content-free input ("N/A" or empty text) is put in the prompt in place of a real input. An ideal model should give equal probability to all labels for this input; the probabilities it gives, $p_{\text{cf}}$, show the bias directly. Each real input's probabilities are divided by this bias and renormalised:

$$
q_j = \frac{p_j / p_{\text{cf},j}}{\sum_{l} p_l / p_{\text{cf},l}}
$$

Terms:
- $p_j$: the probability the model gives to label $j$ for the real input.
- $p_{\text{cf},j}$: the probability the model gives to label $j$ for the content-free input (cf, content-free).
- $q_j$: the calibrated probability; the sum in the denominator makes the probabilities add up to 1.

**Worked example.** Three of the four examples in the prompt are positive. For the content-free input the model gives 0.70 to positive and 0.30 to negative. For a review the raw probabilities are 0.62 and 0.38; the raw prediction is positive.

| Step | Positive | Negative |
|---|---|---|
| Raw probability, $p$ | 0.62 | 0.38 |
| Bias, $p_{\text{cf}}$ | 0.70 | 0.30 |
| Ratio, $p/p_{\text{cf}}$ | 0.886 | 1.267 |
| Normalised, $q$ | 0.412 | 0.588 |

The calibrated prediction is negative: for this review the model gave positive less probability than it gave the content-free input. In a code simulation with 2,000 reviews, a model biased 0.7/0.3 towards positive had a raw accuracy of 0.8005, which rose to 0.8835 with calibration, and the share of positive predictions fell from 66.5% to 49.3% (the true share is about 50%).

**In short:** the label distribution and order of few-shot examples shift predictions systematically; measuring the bias with a content-free input and dividing the probabilities by it corrects the shift. Choosing balanced examples in mixed order reduces the bias from the start.

## Chain-of-thought and self-consistency

**Chain-of-thought (CoT) prompting** means asking the model to write out its intermediate steps before giving the answer. Wei et al. (2022) with worked examples, and Kojima et al. (2022) with just the sentence "Let's think step by step", found large gains on arithmetic and logic tasks.

Why it works can be explained by computing capacity. A transformer passes each token through a fixed number of layers, so the computation spent on producing one token is limited. Giving the answer to a multi-step problem in a single token requires fitting all intermediate computation into this fixed budget. Having the model write intermediate steps provides separate tokens, and therefore extra computation, for each step; the intermediate results written down also act as a scratchpad that later steps can read through attention. The price is more output tokens, meaning higher cost and latency. The latest "reasoning" models produce these intermediate steps on their own in an internal thinking phase learned through training; for these models an explicit CoT instruction contributes little and is sometimes harmful.

**Self-consistency** (Wang et al., 2023) means sampling $m$ different reasoning paths for the same question with temperature above zero and choosing the most frequent final answer. The idea is that there are many paths to the right answer while wrong paths scatter over different wrong answers. If there are two possible answers and each path is correct independently with probability $p$, the probability that the majority of $m$ (odd) paths is correct comes from the binomial distribution:

$$
P(\text{majority correct}) = \sum_{j = \lceil m/2 \rceil}^{m} \binom{m}{j} p^{j} (1-p)^{m-j}
$$

Terms:
- $m$: the number of sampled reasoning paths.
- $p$: the probability that a single path reaches the correct answer.
- $j$: the number of paths that reach the correct answer; a majority needs $j > m/2$.
- $\binom{m}{j}$: the number of ways $j$ of the $m$ paths can be correct.

| $m$ | $p = 0.6$ | $p = 0.4$ |
|---|---|---|
| 1 | 0.6000 | 0.4000 |
| 5 | 0.6826 | 0.3174 |
| 11 | 0.7535 | 0.2465 |
| 21 | 0.8256 | 0.1744 |

The table shows Condorcet's jury theorem: if $p > 0.5$ voting raises accuracy, if $p < 0.5$ it lowers it. In real tasks, however, wrong answers do not gather on a single wrong value. Even if a single path is correct with probability 0.4, if the wrong answers spread evenly over five values each wrong answer has probability 0.12, and the correct answer remains the most frequent one. In a code simulation of this case, accuracy rose to 0.5756 at $m = 5$ and 0.7568 at $m = 11$. This is why self-consistency helps even on hard questions with $p < 0.5$.

The independence assumption is optimistic: the same model often makes the same mistake on the same question. Let us build a model in which, with probability $\rho$, all paths share exactly the same answer. As $m$ goes to infinity, the majority in the independent part is always right, while in the shared part accuracy stays equal to a single path's; the ceiling on accuracy is $\rho\, p + (1-\rho)$. In a simulation with $p = 0.6$ and five wrong answers, accuracy at $m = 11$ was 0.9739 with $\rho = 0$ but only 0.7856 with $\rho = 0.5$ (the ceiling is $0.5 \cdot 0.6 + 0.5 = 0.8$). The cost is $m$ times higher in every case.

**In short:** chain-of-thought gives the model extra computation and a scratchpad for its intermediate steps. Self-consistency lets many paths vote; if wrong answers are scattered it raises accuracy even on hard questions, but similarity between paths caps the gain at $\rho p + (1-\rho)$ and the cost rises $m$-fold.

## Structured output: JSON and validation

When a program will use an LLM's output, **structured output** is requested, meaning JSON that follows a given schema, instead of free text. There are three levels. The weakest is writing "return only JSON" in the prompt; the model usually complies but sometimes adds an explanation, forgets a field or cuts the text off. The middle is the provider's JSON mode, which guarantees valid JSON but not that it follows the schema. The strongest is schema-bound generation (strict structured outputs, constrained decoding): at each step the model can only choose tokens that do not break the schema. This mechanism is explained on the [Function calling, agents and MCP](#ajanlar) page.

Whatever level is used, the output must be validated in the program: the JSON is parsed and the presence, types and value ranges of the fields are checked (in Python with Pydantic or jsonschema). If validation fails, the request is repeated together with the error message. Assuming each attempt is valid independently with probability $s$, the probability of success with $r$ attempts is $1 - (1-s)^r$.

| Attempts, $r$ | Theoretical success, $1 - 0.1^r$ | Measured with code (10,000 requests) |
|---|---|---|
| 1 | 0.900 | 0.8958 |
| 2 | 0.990 | 0.9884 |
| 3 | 0.999 | 0.9981 |

The independence assumption can be optimistic here too: if an input keeps pushing the model into the same error, retrying does not help. So a retry should add the error itself to the prompt ("the `rating` field must be an integer between 1 and 5"), and after a limited number of attempts the request should be routed to a human or a fallback flow. The schema should also be designed to help the model: field names should be descriptive, categories should be given as a list (enum), and if the model needs to reason, a `rationale` field should come before the answer field, because the model produces tokens left to right.

**In short:** the most reliable route to structured output is schema-bound generation; in every case the output is validated in the program, retried a limited number of times with the error message, and the schema is designed to make the model's job easier.

## Multi-turn conversations and context management

Chat APIs are **stateless**: the server does not remember earlier turns, and each request resends the system message and the whole conversation history. Let the system message be $S$ tokens and each turn (a user message and the model's answer together) be $u$ tokens on average. At turn $t$ the input sent is $S + t\,u$ tokens, and over a $T$-turn conversation the total is:

$$
\sum_{t=1}^{T} (S + t\,u) = T\,S + u\,\frac{T(T+1)}{2}
$$

Terms:
- $S$: the number of tokens in the system message.
- $u$: the average number of tokens in one turn (question and answer).
- $T$: the number of turns.
- $T(T+1)/2$: the sum $1 + 2 + \dots + T$; the source of the cost growing quadratically with the number of turns.

**Worked example.** In a support assistant $S = 500$, $u = 300$ and the conversation lasts 20 turns.

| Strategy | Calculation | Total input tokens |
|---|---|---|
| Whole history every turn | $20 \cdot 500 + 300 \cdot 210$ | 73,000 |
| Only the last 4 turns (sliding window) | $4 \cdot 500 + 300 \cdot 10 + 16 \cdot (500 + 4 \cdot 300)$ | 32,200 |
| No history (each turn independent) | $20 \cdot (500 + 300)$ | 16,000 |

Sending the whole history is 4.56 times more expensive than sending none, and the gap grows with the number of turns. Three techniques are used in long conversations. A **sliding window** keeps only the last few turns but loses old information entirely. **Summarisation** replaces old turns with a short summary; information is partly kept, but summarising is itself a model call and can lose detail. **Prompt caching** caches the unchanging beginning (system message, fixed documents, old turns) on the provider's side; tokens read from the cache are much cheaper and the time to first token shortens. For the cache to work, the fixed part must be at the start of the prompt and the changing part at the end; the cost calculation is on the [LLMOps](#llmops) page. The model's tendency to miss information in the middle of a long context (lost in the middle) is another reason to write important instructions and questions near the end of the context.

**In short:** because chat APIs are stateless, the history is resent every turn and cost grows quadratically with the number of turns; sliding windows, summarisation and prompt caching bring this cost down.

## Developing prompts systematically

Prompts are surprisingly sensitive to small changes. Sclar et al. (2024) showed that formatting differences that do not change meaning (separator characters, spaces, capitalisation) can create differences of tens of accuracy points in some models. This sensitivity makes declaring a prompt "good" after looking at a few examples unreliable. Prompt development should be treated like a model development loop:

1. Prepare a test set that represents real use, including hard and edge cases.
2. Define success with a measurable metric: accuracy, schema compliance, length, a human or LLM-as-a-judge score.
3. Compare prompt changes on this set; since two versions are compared on the same questions, use a paired test (McNemar). Sample size and tests are covered on the [LLMOps](#llmops) page.
4. To avoid overfitting the prompt to the test set, do the final check on a separate validation set.
5. Version prompts like code; rerun the tests at every model change, because a prompt that works well on one model may not give the same result on another.

This loop can be automated: tools such as DSPy search for instructions and few-shot examples that maximise a metric. This means optimising the prompt with training data and a metric rather than by hand, and the risk of overfitting applies just the same.

**In short:** prompts are hyperparameters sensitive to small format changes; they should be developed with a test set, a clear metric, paired comparison, a separate validation set and versioning.

## One API, many providers

Different providers' chat APIs are similar but not identical. In the OpenAI format the system message sits inside the message list as `role: "system"`; in Anthropic's Messages API it is a separate `system` parameter. Parameter ranges also differ: for example temperature is between 0 and 2 at OpenAI and between 0 and 1 at Anthropic. Because every model has a different tokenizer, the token count of the same text, and therefore its price, changes from model to model; supported features (JSON schemas, tool-calling format, caching) also differ.

Libraries such as **LiteLLM** hide these differences behind a single interface: code is written in the OpenAI format, the library translates the request into the chosen provider's format and converts the response back to the common format. This makes it easy to compare models and to fall back to another provider when one is down. But a common interface does not remove semantic differences: the same prompt behaves differently on different models, and the same temperature value does not produce the same diversity on different models. So changing models always requires rerunning the test set.

**In short:** providers differ in where the system message goes, parameter ranges, tokenizers and features; a layer such as LiteLLM removes format differences, but behavioural differences need retesting on every model.

## Which technique when? Benefits, costs and use cases

The table below sums up the techniques on this page by what they are for, their price and where they are used most. The "cost or risk" column shows what a technique loses when used in the wrong place.

| Technique | What it gives | Cost or risk | Where it is used |
|---|---|---|---|
| Clear instruction (zero-shot) | The cheapest start; enough for most tasks with instruction-tuned models. | Format and label space can stay ambiguous. | Summarising, translation, rewriting, simple classification. |
| Few-shot examples | Clarifies format and label space; identifies unusual tasks. | Extra tokens on every request; label distribution and order bias. | A special output format, company-specific categories, imitating a style. |
| Contextual calibration | Corrects few-shot bias with a single extra call. | Needs access to token probabilities (logprobs). | Classification with APIs that return probabilities. |
| Chain-of-thought | Raises accuracy in multi-step computation and logic; makes errors easier to trace. | More output tokens and latency; no gain on simple tasks. | Maths, logic, multi-step decisions; non-reasoning models. |
| Self-consistency | Raises accuracy on questions with a definite answer; agreement between answers gives a confidence measure. | Cost $m$ times higher; voting is undefined for free-text answers. | Numeric answers, multiple-choice questions, labelling. |
| Schema-bound structured output | Output a program can use, always parseable. | Overly strict schemas can lower answer quality; not available everywhere. | Information extraction, tool calling, any output entering a data pipeline. |
| History management and prompt caching | Lowers cost and latency in long conversations. | Windows and summaries lose information; the cache needs a fixed prefix. | Support assistants, Q&A over long documents. |
| Systematic development with a test set | Shows whether changes really improve things. | Building a test set takes effort; risk of overfitting. | Every prompt that goes into production. |

The path to follow in practice is: start with a clear zero-shot instruction, measure it on a test set, and if the result is not enough, add examples, chain-of-thought or structured output while measuring. If a gap remains that prompt changes cannot close, consider [RAG](#rag) when the model errs from missing information, and fine-tuning when it needs to learn a task behaviour.

**In short:** each technique solves a problem at a price; starting with the cheapest technique, measuring every addition on a test set and leaving problems that prompts cannot solve to RAG or fine-tuning is the right order.

## Where do sources disagree?

| Topic | Difference | What to do |
|---|---|---|
| How much labels in examples matter | Min et al. (2022) found that randomly changing the labels in examples lowers accuracy only a little and that format and label space matter most; Yoo et al. (2022) and studies on larger models showed that correct labels do matter. | Keep both the format and the labels of examples correct; measure the effect on your own task. |
| Chain-of-thought | Wei et al. (2022) report large gains; later work shows the gain is mostly on maths and logic tasks and that an explicit CoT instruction adds little for reasoning models. | Do not make CoT the default for every task; measure its cost and gain. |
| Role prompting | Some guides treat assigning a role as a core technique; Zheng et al. (2024) found no consistent gain on factual questions. | Instead of a role, state the task's needs and the audience plainly. |
| Few-shot versus zero-shot | Early work says few-shot always beats zero-shot; with instruction-tuned models the difference is small on many tasks and examples can also bring bias. | Start with a clear zero-shot instruction and add examples while measuring. |
| Is "prompt engineering" here to stay? | One view says prompt engineering will become unnecessary as models improve; another argues the work is turning into context design (context engineering), deciding which information to give the model and in what order. | Invest less in wording instructions and more in designing the context, the test set and the evaluation. |

**In short:** sources disagree on how much example labels, chain-of-thought and role prompting matter and whether few-shot beats zero-shot; the safe route is to measure every technique on your own test set.

Sources: Brown et al., "Language Models are Few-Shot Learners" (2020); Xie et al., "An Explanation of In-context Learning as Implicit Bayesian Inference" (ICLR 2022); Zhao et al., "Calibrate Before Use" (ICML 2021); Lu et al., "Fantastically Ordered Prompts" (ACL 2022); Min et al., "Rethinking the Role of Demonstrations" (EMNLP 2022); Wei et al., "Chain-of-Thought Prompting" (NeurIPS 2022); Kojima et al., "Large Language Models are Zero-Shot Reasoners" (2022); Wang et al., "Self-Consistency" (ICLR 2023); Sclar et al., "Quantifying Language Models' Sensitivity to Spurious Features in Prompt Design" (ICLR 2024); Anthropic and OpenAI prompt engineering guides; LiteLLM documentation.

## Simulation: when does self-consistency help?

In the simulation you can change the accuracy of a single reasoning path, how many distinct values the wrong answers spread over, the similarity between paths and the number of sampled paths, and see the accuracy and cost of the vote.

<!-- sim -->

A few things worth trying:

- With the default settings ($p = 0.6$, five wrong answers, independent paths) accuracy rises to 0.855 with 5 paths and 0.977 with 11. Most of the gain comes in the first few paths, while the cost grows linearly with the number of paths.
- With $p = 0.4$ and a single wrong answer, a vote of 11 paths lowers accuracy to 0.271. With the same $p$ and wrong answers spread over five values, accuracy rises to 0.767: for voting to help, it is enough that the correct answer is the most frequent single answer.
- Setting the similarity to $\rho = 0.5$, accuracy stays at 0.792 with 11 paths and around 0.807 with 41; the ceiling is $0.5 \cdot 0.6 + 0.5 = 0.8$, and the small difference comes from the randomness of the simulation.
- With $p = 0.3$ and two wrong answers, each wrong answer has probability 0.35, higher than the correct one's; voting lowers accuracy to 0.254.

**In short:** self-consistency pays off when the correct answer is more likely than each wrong answer on its own; as paths become more similar the gain stops at the ceiling $\rho p + (1-\rho)$, and the cost grows with the number of paths in every case.

## With Python

The code below is only for verifying the numbers on the page and makes no API calls. It produces the Bayesian in-context learning table, the contextual calibration example and the 2,000-review simulation, the binomial calculation and simulations of self-consistency, JSON validation with retries and the token count of a multi-turn chat.

```python
import json, math, random
import numpy as np, pandas as pd

rng = np.random.default_rng(3)

# 1) A Bayesian reading of in-context learning: examples update the belief about the hidden task
# θ1 = sentiment classification, θ2 = topic classification; each example has probability 0.60 under θ1, 0.15 under θ2
prior, l1, l2 = 0.5, 0.60, 0.15
rows = []
for k in range(5):
    post = prior * l1**k / (prior * l1**k + (1 - prior) * l2**k)
    rows.append({"n_examples": k, "P(task=sentiment | examples)": round(post, 4),
                 "P(correct label)": round(0.9 * post + 0.1 * (1 - post), 4)})
print(pd.DataFrame(rows).to_string(index=False))

# 2) Contextual calibration: measure the model's label bias with a content-free input and correct it
p_free = np.array([0.70, 0.30])                      # positive/negative probabilities for the input "N/A"
p_input = np.array([0.62, 0.38])
q = (p_input / p_free) / (p_input / p_free).sum()
print("raw:", p_input, "-> calibrated:", q.round(3))
# simulation with 2000 reviews: the bias weights positive 0.7/0.3
n = 2000
y = rng.integers(0, 2, n)                            # 1 = positive
z = np.where(y == 1, 1.2, -1.2) + rng.normal(0, 1, n)
u = 1 / (1 + np.exp(-z))                             # unbiased probability
p = np.c_[u * 0.7, (1 - u) * 0.3]; p /= p.sum(1, keepdims=True)
p_cf = np.array([0.7, 0.3])
q = p / p_cf; q /= q.sum(1, keepdims=True)
print(pd.DataFrame({"method": ["raw", "calibrated"],
                    "accuracy": [round(((p[:, 0] > 0.5) == y).mean(), 4), round(((q[:, 0] > 0.5) == y).mean(), 4)],
                    "share_predicted_positive": [round((p[:, 0] > 0.5).mean(), 4), round((q[:, 0] > 0.5).mean(), 4)]}).to_string(index=False))

# 3) Self-consistency: sample m reasoning paths, pick the most frequent answer
def majority_binary(p, m):                           # two possible answers, m odd
    return sum(math.comb(m, j) * p**j * (1 - p)**(m - j) for j in range(m // 2 + 1, m + 1))
print(pd.DataFrame([{"m": m, "p=0.6": round(majority_binary(0.6, m), 4), "p=0.4": round(majority_binary(0.4, m), 4)}
                    for m in [1, 5, 11, 21]]).to_string(index=False))
def simulate(p, m, K, rho, trials=20_000, seed=0):
    r = np.random.default_rng(seed); correct = 0
    for _ in range(trials):
        if r.random() < rho:                         # all paths share the same right or wrong answer
            answers = [0 if r.random() < p else 1 + r.integers(K)] * m
        else:
            answers = [0 if r.random() < p else 1 + r.integers(K) for _ in range(m)]
        counts = np.bincount(answers, minlength=K + 1)
        top = np.flatnonzero(counts == counts.max())
        correct += r.choice(top) == 0
    return round(correct / trials, 4)
print(pd.DataFrame([{"m": m, "p0.4_K1": simulate(0.4, m, 1, 0), "p0.4_K5": simulate(0.4, m, 5, 0),
                     "p0.6_K5_rho0": simulate(0.6, m, 5, 0), "p0.6_K5_rho0.5": simulate(0.6, m, 5, 0.5)}
                    for m in [1, 5, 11]]).to_string(index=False))

# 4) Structured output: validate and retry
random.seed(1)
def fake_model():                                    # returns broken JSON with probability 10%
    if random.random() < 0.10:
        return '{"item": "headphones", "rating": 4,'  # not closed
    return json.dumps({"item": "headphones", "rating": random.randint(1, 5), "sentiment": "positive"})
def valid(text):
    try:
        d = json.loads(text)
    except json.JSONDecodeError:
        return False
    return set(d) == {"item", "rating", "sentiment"} and isinstance(d["rating"], int) and 1 <= d["rating"] <= 5
result = []
for r in [1, 2, 3]:
    success = sum(any(valid(fake_model()) for _ in range(r)) for _ in range(10_000)) / 10_000
    result.append({"attempts": r, "measured": success, "theoretical": round(1 - 0.10**r, 4)})
print(pd.DataFrame(result).to_string(index=False))

# 5) Multi-turn chat: the API is stateless, so the history is resent every turn
S, u, T = 500, 300, 20
total = sum(S + t * u for t in range(1, T + 1))
print("input tokens sent over 20 turns:", total, "| if only the last turn were sent:", T * (S + u),
      "| ratio:", round(total / (T * (S + u)), 2))
# sliding window: keep only the last w turns
w = 4
window = sum(S + min(t, w) * u for t in range(1, T + 1))
print("keeping the last 4 turns:", window)
```

Output:

```
 n_examples  P(task=sentiment | examples)  P(correct label)
          0                        0.5000            0.5000
          1                        0.8000            0.7400
          2                        0.9412            0.8529
          3                        0.9846            0.8877
          4                        0.9961            0.8969
raw: [0.62 0.38] -> calibrated: [0.412 0.588]
    method  accuracy  share_predicted_positive
       raw    0.8005                    0.6645
calibrated    0.8835                    0.4925
 m  p=0.6  p=0.4
 1 0.6000 0.4000
 5 0.6826 0.3174
11 0.7535 0.2465
21 0.8256 0.1744
 m  p0.4_K1  p0.4_K5  p0.6_K5_rho0  p0.6_K5_rho0.5
 1   0.3924   0.3948        0.5964          0.5964
 5   0.3180   0.5756        0.8493          0.7255
11   0.2468   0.7568        0.9739          0.7856
 attempts  measured  theoretical
        1    0.8958        0.900
        2    0.9884        0.990
        3    0.9981        0.999
input tokens sent over 20 turns: 73000 | if only the last turn were sent: 16000 | ratio: 4.56
keeping the last 4 turns: 32200
```

The output confirms the tables on the page: after four examples the probability of the right task reaches 0.9961, calibration raises accuracy from 0.8005 to 0.8835, and the binomial table and retry results match the theoretical values. The most instructive result of the self-consistency simulation is that with a single-path accuracy of 0.4, a vote of 11 paths raises accuracy to 0.7568 if the wrong answers are scattered, while when paths are half similar a single-path accuracy of 0.6 can only rise to 0.7856.

**In short:** the code verifies with numbers, without a running model, how few-shot bias is corrected, when voting pays off and what resending the history costs.

## Common problems and how to fix them

- **The model ignores the instruction or follows it halfway.** The instruction is ambiguous, buried in the middle of a long context, or conflicts with another instruction. Write the task short and unambiguous, put the important instruction and the question near the end of the context, weed out conflicting rules, and say what to do rather than what not to do.
- **Few-shot classification always picks the same label.** The label distribution of the examples is unbalanced or the last example dominates. Balance the examples across classes, shuffle their order, and apply contextual calibration if you have logprob access.
- **The output is sometimes not valid JSON.** Only the prompt is being relied on. Use schema-bound structured output; if that is not available, validate the output and request it again with the error message a limited number of times.
- **The same question gets a different answer every time.** Temperature is high or the task is ambiguous. Lower temperature for tasks that need a definite answer; if consistency matters, have several answers vote with self-consistency and use the agreement rate as a confidence measure.
- **Chain-of-thought raised the cost but not the accuracy.** The task does not need multi-step reasoning, or the model is already a reasoning model that thinks internally. Remove CoT and compare on the test set.
- **In long conversations the cost climbs quickly and the model mixes up old information.** The whole history is sent every turn. Use a sliding window or summarisation, and put the fixed part at the start of the prompt and enable prompt caching.
- **A prompt that looks perfect on a few examples gives poor results in real use.** The prompt was tuned to a small number of examples. Build a test set that represents real use, compare changes with a paired test and do the final check on a separate set.
- **The prompt broke after changing models.** Prompts rely on model-specific behaviour. Rerun the test set at every model change and adapt the prompt following the model family's own guide.

**In short:** clear and short instructions, balanced examples, schema-bound output, low temperature or voting, CoT only when measured, history management and development with a test set fix the common problems with prompts.

## Test yourself

<details><summary>1. If few-shot examples do not change the model's weights, how does the model give better results?</summary>

In the Bayesian reading the examples update the model's belief about which task to perform: each example is more likely under the right task, and the posterior concentrates on that task. The model does not learn a new ability; it uses the right one of the abilities it already has, with the right format and label space.
</details>

<details><summary>2. Each example shifts the likelihood ratio 3-fold towards the right task and the prior probability is 0.25. What is the probability of the right task after two examples?</summary>

The prior odds are $0.25/0.75 = 1/3$. After two examples the odds are $1/3 \cdot 3^2 = 3$ and the probability is $3/(3+1) = 0.75$.
</details>

<details><summary>3. For the content-free input the model gives three classes (0.5, 0.3, 0.2). For an input the raw probabilities are (0.45, 0.30, 0.25). Which class is chosen after calibration?</summary>

The ratios are $0.45/0.5 = 0.9$, $0.30/0.3 = 1.0$ and $0.25/0.2 = 1.25$, summing to 3.15. The calibrated probabilities are about 0.286, 0.317 and 0.397. The raw prediction is the first class, the calibrated prediction the third.
</details>

<details><summary>4. A single path is correct with probability 0.45 and there are two possible answers. Should you use self-consistency? What would change if the wrong answers spread over six different values?</summary>

With two answers $p < 0.5$, so voting lowers accuracy; it should not be used. If the wrong answers spread over six values, each has probability $0.55/6 \approx 0.092$ and the correct answer is the most frequent single answer; in that case voting raises accuracy.
</details>

<details><summary>5. Paths share the same answer with probability 0.3 and a single path is correct with probability 0.7. If the number of paths grows without limit, what is the highest accuracy possible?</summary>

$\rho p + (1-\rho) = 0.3 \cdot 0.7 + 0.7 = 0.91$. In the independent part the vote is always right; in the shared part accuracy stays at the single path's 0.7.
</details>

<details><summary>6. The system message is 800 tokens, each turn 200 tokens and the conversation lasts 30 turns. How many input tokens are sent in total if the whole history is sent every turn?</summary>

$30 \cdot 800 + 200 \cdot 30 \cdot 31/2 = 24{,}000 + 93{,}000 = 117{,}000$ tokens. Without history it would be $30 \cdot (800 + 200) = 30{,}000$ tokens; sending the whole history is 3.9 times more expensive.
</details>

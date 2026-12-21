## Why does this topic exist?

Running an LLM application as a demo is easy; serving it to thousands of users every day reliably, measurably and at an acceptable cost is a separate engineering job. **LLMOps** is the set of practices for evaluating, versioning, releasing and monitoring LLM-based applications and for managing them in terms of cost, latency and safety. It serves the same purpose as classic [MLOps](#mlops) but differs fundamentally in a few ways:

- **The output is open-ended.** A classifier's prediction is right or wrong; an LLM's answer can be right, partly right, right but needlessly long, or right without being faithful to the source. A single accuracy number is not enough.
- **Behaviour is set more by text than by code.** One sentence in a prompt can change behaviour as much as a code change; that is why prompts must be versioned and tested like code.
- **The model may not be under your control.** A provider can update a model used through an API, and its behaviour can change without you changing anything.
- **The output is random.** The same input can give different answers on different runs; evaluation must be statistical.
- **Cost is paid on every request.** Even with no training cost, paying per token becomes the main expense as usage grows.

This page answers four questions arising from these differences: How good is my system, and is the new version really better? When there is a problem, how do I find its cause? Where do cost and latency come from? When and how do I notice that something has broken in the live system?

**In short:** LLMOps is the evaluation, versioning, monitoring and cost management of systems that produce open-ended, random outputs, whose behaviour is set by prompts and whose cost is paid on every request.

## Evaluation: test set and statistics

An **evaluation set (eval set, golden set)** is a dataset kept fixed across versions that contains the questions the system is expected to face and, for each, the correct answer or the criteria an answer must meet to count as good. A good evaluation set is fed from three sources: typical questions written by domain experts, real questions taken from the live system's logs (especially those that drew complaints or failed), and edge cases written to be hard on purpose (questions whose answer is not in the documents, ambiguous questions, malicious inputs). When every failure of the system is added to the set as a new test, the set gradually becomes the system's "regression test".

How an answer is scored depends on the task. For tasks with a single correct answer, **exact match** or word-overlap **F1** is enough. For outputs with a fixed format (JSON, SQL) a schema check and an execution test are used. For open-ended answers a **rubric** is written: items such as "does the answer address the question, does it rely only on the given documents, does it contain unnecessary information?". These items are scored by a person or by an LLM judge. In [RAG](#rag) systems retrieval metrics are computed separately.

### How many questions are enough?

An evaluation set is a sample, and the measured success rate is an estimate. If a success rate $\hat{p}$ is measured on $n$ questions, an approximate 95% [confidence interval](#guven-araligi) for the true success rate is:

$$\hat{p} \pm 1.96\,\sqrt{\frac{\hat{p}(1-\hat{p})}{n}}$$

**Terms:**
- $\hat{p}$: the success rate observed on the test set.
- $n$: the number of questions.
- $1.96$: the 97.5th percentile of the standard normal distribution, for two-sided 95% confidence.
- The term under the root is the binomial variance of a proportion; it is largest at $\hat{p} = 0.5$.

**Worked example.** For a system measured at 80% success, 100 questions give a half-width of $1.96\sqrt{0.16/100} = 0.078$, that is, ±7.8 points. With 400 questions it drops to ±3.9 points. To bring the half-width below ±3 points even in the worst case $p = 0.5$ takes $n = 1.96^2 \times 0.25 / 0.03^2 \approx 1068$ questions. The practical lesson: saying "the new prompt is 4% better" on a 50-question set is statistically meaningless.

### Comparing two versions: a paired test

When comparing two prompt versions or two models, both are run on the same questions. In this case a **paired** test is far more powerful than comparing two separate proportions, because the variation coming from question difficulty cancels out. The right test for binary outcomes is **McNemar's test**: it looks only at the questions where the two versions disagree.

$$\chi^2 = \frac{(|b - c| - 1)^2}{b + c}$$

**Terms:**
- $b$: the number of questions version A got right and version B got wrong.
- $c$: the number A got wrong and B got right.
- Questions both versions got right, or both got wrong, carry no information about the difference and do not enter the formula.
- $-1$: the continuity correction. If the two versions are equal, the statistic follows a chi-square distribution with 1 degree of freedom.

The logic of the test: if the two versions are truly equally good, on each question where they disagree the winner being A or B is like a coin toss, so $b$ follows a binomial distribution with $b + c$ trials and probability 0.5. The chi-square formula is the normal approximation of this binomial test; when $b + c$ is small, the exact binomial test is used.

**Worked example.** On a 200-question set, A is right and B wrong on 12 questions, and the reverse on 25. $\chi^2 = (13 - 1)^2 / 37 = 3.89$ and $p = 0.049$; the exact binomial test gives $p = 0.047$. Version B is significantly better at the 5% level. The same 37 disagreements on a 2000-question set would give the same result, because the test looks only at disagreements. Remember that the system is random: running each question several times and taking the majority outcome also reduces measurement noise.

**In short:** the evaluation set is a regression test made of real and hard questions and kept fixed across versions; the measured success is an estimate and should be reported with a confidence interval, and two versions should be compared on the same questions with a paired test (McNemar).

## LLM-as-a-judge: evaluating with a model

**LLM-as-a-judge** is the use of another LLM to score open-ended answers against a rubric. It is a practical solution where human evaluation cannot scale to thousands of answers, and when well designed it can agree closely with human raters (Zheng and colleagues, 2023). But a judge is also a measuring instrument with its own errors:

- **Position bias** is the judge preferring the answer in the first (or second) position regardless of content when comparing two answers. The fix is to run each comparison in both orders and count only consistent verdicts.
- **Verbosity bias** is finding longer answers better. The fix is to write the length criterion into the rubric explicitly and to analyse while controlling for length.
- **Self-preference** is a model favouring answers it produced or that resemble its own. The fix is to choose the judge from a different model family than the one being evaluated.

The judge's reliability is measured on a small **calibration set** that people have also labelled. The measure that corrects for chance agreement is **Cohen's kappa**:

$$\kappa = \frac{p_o - p_e}{1 - p_e}$$

**Terms:**
- $p_o$: the share of examples where the judge and the person made the same decision (observed agreement).
- $p_e$: the agreement expected if the two decisions were independent; the sum over classes of the products of each side's rate of choosing that class.
- $\kappa = 1$ means perfect agreement and $\kappa = 0$ chance-level agreement; above 0.6 is usually considered good.

**Worked example.** On 100 answers the judge and the person both said "good" on 60 and both "bad" on 20; the judge said "good" against the person on 15 and "bad" against the person on 5. Observed agreement is $p_o = 0.80$. The judge called 75% of answers "good", the person 65%; chance agreement is $p_e = 0.75 \times 0.65 + 0.25 \times 0.35 = 0.575$. Kappa is $(0.80 - 0.575)/(1 - 0.575) = 0.53$: 80% raw agreement corresponds, after correcting for chance, to moderate agreement.

Even if the judge is biased, the success rate it measures can be corrected. If the judge's probability of calling a good answer "good" (sensitivity) is $se$ and of calling a bad answer "bad" (specificity) is $sp$, the rate at which it says "good" is $q = p\,se + (1 - p)(1 - sp)$. Solving this for the true rate $p$ gives the Rogan-Gladen correction from epidemiology:

$$\hat{p} = \frac{q + sp - 1}{se + sp - 1}$$

**Terms:**
- $q$: the share of answers the judge calls "good".
- $se$, $sp$: the judge's sensitivity and specificity measured on the calibration set.
- The denominator $se + sp - 1$ measures how much better than chance the judge is (Youden's index); as it approaches zero the correction becomes unstable.

**Worked example.** The judge calls 80% of answers "good"; on calibration its sensitivity was 0.95 and its specificity 0.70. The estimate of the true rate is $(0.80 + 0.70 - 1)/(0.95 + 0.70 - 1) = 0.50 / 0.65 = 0.769$. Because the judge wrongly calls 30% of bad answers "good", it makes the system look better than it is. The correction itself is uncertain, because $se$ and $sp$ are estimated from a small calibration set; we will see this uncertainty in the Python section.

**In short:** an LLM judge scores open-ended answers at scale but carries position, verbosity and self-preference biases; its reliability is measured with kappa on a human-labelled calibration set, and the success rate it measures can be corrected using its sensitivity and specificity.

## Observability: logging every request

**Observability** means being able to reconstruct, after the fact, with which input, which version, through which intermediate steps, in how much time and at what cost each request in the live system was answered. Because an LLM request has several steps (retrieval, a few tool calls, the model call, guardrail filters), the record is kept as a **trace**; each step of a trace is a **span**. A trace record should contain at least:

- the prompt version, model name and version, and parameters such as temperature and max tokens;
- the ids and scores of the retrieved document chunks;
- the name, arguments, result, duration and error status of each tool call;
- input and output token counts, time to first token and total time;
- the decisions of the guardrail filters and the stop reason (`stop` or `length`);
- user feedback (like, complaint, correction) and the request id.

These records serve two purposes. The first is debugging: when a user complains about a wrong answer, the trace shows whether the problem came from a wrongly retrieved chunk, a tool error or the model's reasoning. The second is growing the evaluation set: failed requests are labelled and added to the set. Because records may contain personal data, they should be masked before storage, access should be restricted and a retention period set.

**In short:** each request is recorded as a trace with prompt version, model, retrieved chunks, tool calls, tokens, timings and guardrail decisions; the trace enables both debugging and growing the evaluation set, and personal data is masked.

## Versioning and release

In an LLM application a **version** is the shared identity of all the parts that together determine behaviour: the prompt text, the model name and dated version, sampling parameters, tool definitions, the embedding model and the date the index was built. Behaviour can change when any one of these changes, so they are all versioned together and the version id is written into every trace record.

Prompts are treated like code: kept in version control, changes reviewed, and no change released without passing the evaluation set. This is the LLM counterpart of **continuous integration (CI)** in software: a gate is set (for example "the success rate is not significantly lower than the current version and all safety tests pass") and a version that does not pass the gate is not released.

However good the evaluation set, it does not fully represent live traffic. So a new version is first given to a small share of traffic (a **canary release**), or the old and new versions are compared on randomly split users in an [A/B test](#ab-testi). The measures are user feedback, complaint rate, not-found rate, task completion rate, cost and latency. With models used through an API, using a dated model version instead of an alias also protects against the provider's silent updates.

**In short:** prompt, model version, parameters, tools and index are versioned together; every change first passes the evaluation set and is then validated on real traffic with a canary or A/B test, and models are pinned by their dated versions.

## Cost and latency

As we saw on the [LLM](#llm) page, the cost of a request is linear in token counts; input and output tokens are priced differently, and output tokens are usually several times more expensive. Many providers charge much less for the part of the input that does not change between requests (the system instruction, tool definitions, fixed documents) and is read from a cache:

$$\text{cost} = \frac{(n_{\text{input}} - n_{\text{cached}})\, f_{\text{input}} + n_{\text{cached}}\, f_{\text{cached}} + n_{\text{output}}\, f_{\text{output}}}{10^6}$$

**Terms:**
- $n_{\text{input}}$, $n_{\text{output}}$: the input and output tokens of the request.
- $n_{\text{cached}}$: the part of the input read from the cache.
- $f$: prices per million tokens; the cached price is usually a small fraction of the normal input price.

**Worked example.** Take example prices of 3 units for input, 0.3 for cached input and 15 for output (per million tokens). A request with 2000 input and 400 output tokens costs $(2000 \times 3 + 400 \times 15)/10^6 = 0.012$ units; at 50 000 requests a day the daily cost is 600 units. If 1500 of the input tokens are the system instruction and tool definitions that are the same on every request and are read from the cache, the cost per request falls to $(500 \times 3 + 1500 \times 0.3 + 400 \times 15)/10^6 = 0.00795$ and the daily cost to 397.5 units. The same example also shows that half the cost comes from the output: not making answers needlessly long is a direct saving.

Latency has two components. **Time to first token (TTFT)** is the time spent processing the input and waiting in the queue, and it grows with input length. After that the model produces tokens one by one; each token takes roughly constant time:

$$t_{\text{total}} \approx t_{\text{first token}} + n_{\text{output}} \times t_{\text{token}}$$

**Terms:**
- $t_{\text{first token}}$: the time until the input is processed and the first token is produced.
- $t_{\text{token}}$: the time to produce one output token; it depends on model size and hardware.

**Worked example.** If the first token arrives in 0.4 seconds and each token takes 30 ms, a 300-token answer takes $0.4 + 300 \times 0.03 = 9.4$ seconds. If the answer is shown as a stream, the user starts reading after 0.4 seconds; so TTFT is watched for user experience and total time for total workload. The thing that cuts latency most is shortening the output, because total time is linear in the number of output tokens.

The latency distribution is right-skewed: most requests finish quickly and a few take very long (long answers, tool calls, load at the provider). The mean is therefore misleading and **percentiles** are watched. p95 is the time within which 95% of requests finish; it represents the users with the worst experience. In the simulation in the Python section the mean is 9.46 seconds, the median 7.95 seconds and p95 21.04 seconds; lowering the mean does not guarantee lowering p95.

**In short:** cost is the weighted sum of input, cached input and output tokens, and caching and short answers give the biggest savings; latency is time to first token plus output length, and because of its skewed distribution it is watched with p95 rather than the mean.

## Watching the live system: control charts and drift

A live LLM system can break even if its code never changes: the provider may update the model, a group of documents may be dropped from the index by mistake, a new campaign may make users ask questions the system was never prepared for. Most such changes produce no error message; the system keeps running but answers worse. The goal of monitoring is to notice this silent degradation early. Classic model monitoring is covered on the [monitoring](#izleme) page; the LLM-specific metrics are:

- The **not-found rate** is the share of requests where the system answers "this information is not in the documents" or similar; it is the fastest sign of a retrieval failure.
- The **guardrail trigger rate** is the share of requests where input or output filters step in; a sudden rise points to an attack or a broken filter.
- **User feedback** means the rates of dislikes, complaints and asking the same question again shortly afterwards.
- **Cost and latency** mean tokens per request, TTFT and p95 latency; model updates often change answer length.
- The **distribution of question topics** is the distribution of incoming questions over topics (via a classifier or embedding clustering); a shift in it shows that the evaluation set no longer represents real traffic.

The daily value of a rate moves a little every day, and not every movement is a reason for an alarm. To tell a change from noise, the **p-chart** of statistical process control is used: the mean rate $\bar{p}$ is computed from a baseline period and control limits are drawn using the daily sample size $n$.

$$\text{UCL} = \bar{p} + k\sqrt{\frac{\bar{p}(1 - \bar{p})}{n}}, \qquad \text{LCL} = \bar{p} - k\sqrt{\frac{\bar{p}(1 - \bar{p})}{n}}$$

**Terms:**
- $\bar{p}$: the mean rate observed in the baseline period (days known to have no change).
- $n$: the number of requests in a day; as it grows the daily rate moves less and the limits narrow.
- $k$: how many standard deviations away the limit is drawn; usually 3. With $k = 3$, when the process has not changed, a single day exceeds the upper limit with probability of about 1.3 in a thousand under the normal approximation.
- UCL and LCL: the upper and lower control limits. An alarm is raised if a day falls outside them.

**Worked example.** If the not-found rate in the baseline is 8% with 500 requests a day, the limits are $0.08 \pm 3\sqrt{0.08 \times 0.92 / 500} = 0.08 \pm 0.036$, that is, between 4.4% and 11.6%. A day with 13% is a deviation very hard to explain by noise, and the index or the retrieval pipeline should be checked. The same 13% would stay within the limits in a system with only 100 requests a day (upper limit 16.1%); low-traffic systems need weekly instead of daily windows.

To measure the shift of a categorical distribution, such as question topics, the **PSI (population stability index)** known from credit risk is used:

$$\text{PSI} = \sum_{i} (a_i - b_i)\,\ln\frac{a_i}{b_i}$$

**Terms:**
- $b_i$: the share of topic $i$ in the baseline period.
- $a_i$: the share of the same topic in the period being watched.
- No term is negative; PSI equals the sum of the two directed KL divergences. The common rule: below 0.1 stable, 0.1–0.25 worth watching, above 0.25 a clear shift.

**Worked example.** In the baseline, 40% of questions are about shipping, 30% returns, 20% payment and 10% other topics. In the week of a new campaign these shares become 30%, 25%, 20% and 25%. PSI $= (-0.10)\ln 0.75 + (-0.05)\ln 0.833 + 0 + 0.15 \ln 2.5 = 0.029 + 0.009 + 0 + 0.137 = 0.175$: a shift worth watching. Almost all of it comes from "other" topics; samples of these questions should be examined and added to the evaluation set and, if needed, the index.

**In short:** LLM systems can break without errors; the not-found rate, filter triggers, feedback, cost, latency and topic distribution are watched, rates are separated from noise with a p-chart and topic shift is measured with PSI.

## Guardrails

A **guardrail** is a control layer that checks a model's input or output against given rules and, if needed, rejects, modifies or routes the request to a person. Guardrails run outside the model, in the application, instead of relying on the model's instruction:

- **Input guardrails** catch off-topic requests, personal data (ID numbers, card numbers) and known attack patterns before the model is called; personal data can be masked.
- **Output guardrails** check whether the answer fits the schema, whether it is based on the retrieved sources, whether it contains forbidden content or personal data, and whether the citations given are real.
- **Action guardrails** are the permission limits, provenance checks and human approval described on the [agents](#ajanlar) page.

Every guardrail is a classifier and makes two kinds of error: letting a harmful request through (false negative) or blocking a harmless one (false positive). A guardrail that is too strict wears users out with needless refusals; one that is too loose lets risk through. The right threshold is chosen by the cost of the two errors, and both rates are measured separately on evaluation sets: the catch rate on a set of harmful examples and the needless-block rate on a set of normal user questions.

**In short:** guardrails are layers that check input, output and actions outside the model; each makes both misses and needless blocks, and its threshold is chosen by the cost of the two errors, measured on separate test sets.

## Where do sources disagree?

| Topic | Difference | What to do |
|---|---|---|
| Reliability of LLM judges | Some studies report that strong judges agree with people about as well as people agree with each other; others find clear errors on tasks needing domain knowledge | Measure the judge for every task on a human-labelled calibration set; report kappa and sensitivity-specificity |
| Scoring format | Some sources recommend 1–10 scores, some binary pass/fail, some comparing two answers | Absolute scores drift; binary rubric items or pairwise comparison are more consistent |
| Size of the evaluation set | Practical guides suggest starting with 50–100 examples; statistics needs about a thousand questions for ±3 points | Start small but report differences with confidence intervals; decide with paired tests |
| PSI thresholds | The 0.1 and 0.25 thresholds are traditional values from credit risk with no theoretical basis | Measure the natural PSI variation between past weeks on your data and set the threshold from it |
| Control limit | Classic SPC recommends $k = 3$; a single limit catches slow, small shifts late | Add cumulative sum (CUSUM) or exponentially weighted (EWMA) charts for small shifts |

**In short:** sources say different things about judge reliability, scoring format, set size, PSI thresholds and alarm rules; the common principle is that every measuring instrument must be validated on your own data.

## Simulation: when do we notice a change?

The simulation shows a customer assistant's 60-day monitoring dashboard. On day 30 the event you choose happens; switch between the not-found rate, p95 latency and topic shift (PSI) to see which problem shows up in which metric and how late.

<!-- sim -->

A few things worth trying:

- With the default settings (500 requests a day, documents dropped, size 1, $k = 3$) the baseline mean is 7.8% and the upper limit 11.4%. Across 20 data seeds the change was caught on the same day 7 times and within two days 13 times, at the latest after 10 days; the median delay is 1.5 days.
- Lowering the daily requests to 200 widens the limit and raises the median delay to 3.5 days; in some seeds the change is noticed only after 18–26 days.
- Set the event to "nothing" and the limit to 2 standard deviations and count the false alarms produced by noise: across 20 seeds there are on average 1.05 false alarms in the 30 days before the change. At $k = 3$ false alarms are much rarer.
- A model update does not show in the not-found rate but raises an alarm in p95 latency immediately. New kinds of questions show up in PSI at once with size 1, and stay below the 0.1 threshold with size 0.5.

**In short:** each problem shows up in a different metric; as traffic grows the control limits narrow and changes are caught earlier; tightening the limit speeds up detection but raises false alarms.

## With Python

The code below needs no internet connection and no API key; it uses `numpy`, `scipy` and `scikit-learn`. It shows the effect of test-set size on the confidence interval, a McNemar comparison of two prompt versions, the calibration and bias correction of an LLM judge, latency percentiles, cached cost, monitoring with a p-chart, PSI and the structure of a trace record.

```python
import json, math
import numpy as np
from scipy import stats
from sklearn.metrics import cohen_kappa_score

rng = np.random.default_rng(3)

# 1) How large should the test set be? Half-width of the 95% confidence interval for accuracy
for n in [100, 400, 1068]:
    print(f"n={n:5d}: if accuracy is 80%, ± {1.96*math.sqrt(0.8*0.2/n)*100:.1f} points")

# 2) Two prompt versions on the same 200 questions: paired comparison (McNemar)
b, c = 12, 25          # b: A right B wrong, c: A wrong B right
chi2 = (abs(b - c) - 1) ** 2 / (b + c)
print(f"McNemar chi-square {chi2:.2f}, p = {stats.chi2.sf(chi2, 1):.3f}, "
      f"exact binomial p = {stats.binomtest(b, b + c, 0.5).pvalue:.3f}")

# 3) LLM-as-a-judge: human label and judge model decision on 400 answers
truth = rng.random(400) < 0.70                      # 70% of answers are truly good
judge = np.where(truth, rng.random(400) < 0.95,     # calls a good answer "good" 95% of the time
                         rng.random(400) < 0.30)     # wrongly calls a bad answer "good" 30% of the time
cal = slice(0, 100)                                  # 100 answers also labelled by people (calibration)
se = judge[cal][truth[cal]].mean(); sp = 1 - judge[cal][~truth[cal]].mean()
q = judge[100:].mean()                               # the other 300 answers have only the judge
print(f"calibration: kappa {cohen_kappa_score(truth[cal], judge[cal]):.3f}, sensitivity {se:.3f}, specificity {sp:.3f}")
print(f"on 300 answers the judge's 'good' rate {q:.3f}, corrected estimate {(q + sp - 1) / (se + sp - 1):.3f}, "
      f"true rate {truth[100:].mean():.3f}")

# Position bias: if the verdict flips when the two answers swap places, the judge is looking at the order
first_order = rng.random(300) < 0.62    # picks A when A is shown first
swapped = rng.random(300) < 0.55        # picks B when B is shown first
consistent = np.mean(first_order != swapped)
print(f"share of consistent verdicts after swapping {consistent:.3f}")

# 4) Latency: mean, median and p95 do not say the same thing
first_token = rng.lognormal(math.log(0.4), 0.3, 5000)        # seconds
output_tokens = rng.lognormal(math.log(250), 0.6, 5000)
latency = first_token + output_tokens * 0.03                 # 30 ms per token
print(f"latency mean {latency.mean():.2f} s, median {np.median(latency):.2f} s, p95 {np.percentile(latency, 95):.2f} s")

# 5) Cost: example prices per million tokens (input 3, cached input 0.3, output 15 units)
def cost(inp, out, cached=0):
    return ((inp - cached) * 3 + cached * 0.3 + out * 15) / 1e6
print(f"per request {cost(2000, 400):.4f}, with caching {cost(2000, 400, 1500):.4f}; "
      f"50 000 requests a day: {50_000*cost(2000, 400):.0f} and {50_000*cost(2000, 400, 1500):.0f}")

# 6) Monitoring: p-chart for the daily "not found" rate; documents were dropped from the index on day 30
days, n_day = 50, 500
rate = np.where(np.arange(days) < 30, 0.08, 0.12)
not_found = rng.binomial(n_day, rate) / n_day
p_bar = not_found[:14].mean()                                # first two weeks are the baseline
upper = p_bar + 3 * math.sqrt(p_bar * (1 - p_bar) / n_day)
alarm = np.where(not_found > upper)[0]
print(f"baseline {p_bar:.3f}, upper limit {upper:.3f}, alarm days {alarm.tolist()}")

# 7) Shift in question topics: PSI (population stability index)
base = np.array([0.40, 0.30, 0.20, 0.10])     # shipping, returns, payment, other
this_week = np.array([0.30, 0.25, 0.20, 0.25])
psi = np.sum((this_week - base) * np.log(this_week / base))
print(f"PSI {psi:.3f}")

# 8) Trace record of one request: the fields needed to find an error later
record = {"request_id": "r-7f3a", "prompt_version": "support-v14", "model": "example-model-2026-10",
          "params": {"temperature": 0.2, "max_tokens": 400},
          "retrieved_chunks": ["returns-policy#3", "shipping-faq#7"],
          "tool_calls": [{"name": "order_status", "ms": 180, "status": "ok"}],
          "tokens": {"input": 2140, "output": 312}, "latency_ms": {"first_token": 420, "total": 9800},
          "guardrails": {"input": "passed", "output": "passed"}, "user_feedback": None}
print(json.dumps(record)[:120] + " ...")
```

Output:

```
n=  100: if accuracy is 80%, ± 7.8 points
n=  400: if accuracy is 80%, ± 3.9 points
n= 1068: if accuracy is 80%, ± 2.4 points
McNemar chi-square 3.89, p = 0.049, exact binomial p = 0.047
calibration: kappa 0.719, sensitivity 0.971, specificity 0.700
on 300 answers the judge's 'good' rate 0.757, corrected estimate 0.680, true rate 0.707
share of consistent verdicts after swapping 0.487
latency mean 9.46 s, median 7.95 s, p95 21.04 s
per request 0.0120, with caching 0.0080; 50 000 requests a day: 600 and 398
baseline 0.078, upper limit 0.114, alarm days [0, 31, 32, 34, 35, 36, 38, 39, 40, 41, 43, 44, 45, 46, 47, 48, 49]
PSI 0.175
{"request_id": "r-7f3a", "prompt_version": "support-v14", "model": "example-model-2026-10", "params": {"temperature": 0. ...
```

The numbers in the output match the hand calculations in the text, but two points stand out. The first is the judge correction: the judge alone measures success at 75.7% while the true rate is 70.7%; correcting with the sensitivity and specificity estimated from the 100-answer calibration set gives 68.0%. The correction has removed most of the bias but carries uncertainty from the small calibration set; that is why the corrected estimate should also be reported with a confidence interval. In the position-bias trial, the judge kept choosing the same answer after the two answers were swapped only 48.7% of the time; in the other verdicts it was the order, not the content, that decided, and those inconsistent verdicts should not be counted. The second point is the monitoring result: after documents are dropped on day 30 the first alarm comes on day 31, but the first day of the baseline (day 0) also exceeded the limit. This is a false alarm and shows why extra rules such as "two days in a row" are used instead of single-day breaches.

**In short:** the code checks the evaluation statistics, the judge correction, the cost and latency calculations and the monitoring rules; in practice the uncertainty of the judge correction and single-day false alarms must be taken into account.

## Common problems and how to fix them

- **The new prompt version looks better in testing but complaints rise in production.** The evaluation set may not represent real traffic. Grow the set with real questions from live logs, especially failures, judge the difference with a confidence interval and a paired test, and release the version first through a canary or A/B test.
- **The LLM judge's scores do not match human evaluation.** Measure the judge on a human-labelled calibration set, break the rubric into binary, concrete items, run comparisons in both orders, choose the judge from a different model family and correct the measured rate with sensitivity and specificity.
- **Behaviour changed although the code did not.** The provider may have updated the model. Use a dated model version, write the model version into every trace record and run the evaluation set automatically against the live version at regular intervals.
- **Cost is growing faster than expected.** Examine the token distribution in the trace records: long conversation histories, unnecessarily large retrieved chunks or long answers are the most common causes. Use caching, summarise the history, limit output with max tokens and length instructions, and route simple requests to a smaller model.
- **Mean latency is fine but users complain about slowness.** Watch p95 and p99 instead of the mean, stream the answers, parallelise tool calls and find slow request types in the trace records.
- **A problem is noticed only days later through user complaints.** Set up control charts for the not-found rate, filter triggers, feedback and topic distribution, set alarm limits according to traffic volume and add CUSUM or EWMA for small shifts.
- **Personal data accumulates in the logs.** Mask personal data before logging, restrict access by role and set a retention period.

**In short:** a representative evaluation set, a calibrated judge, pinned model versions, cost analysis from trace records, percentile-based latency tracking, statistical alarm rules and masked logs solve most LLMOps problems.

## Test yourself

<details><summary>1. Success was measured at 72% on a 250-question evaluation set. What is the approximate 95% confidence interval?</summary>

$1.96\sqrt{0.72 \times 0.28 / 250} = 0.056$; the interval is roughly 66.4% to 77.6%.
</details>

<details><summary>2. Two versions were compared on 300 questions: A right and B wrong on 20, the reverse on 30. What is the McNemar statistic? Can we say B is better?</summary>

$\chi^2 = (|20 - 30| - 1)^2 / 50 = 81/50 = 1.62$; under the chi-square distribution with 1 degree of freedom $p \approx 0.20$. B cannot be called better at the 5% level.
</details>

<details><summary>3. A judge and a person made the same decision on 170 of 200 answers; both called 80% of the answers "good". What is kappa?</summary>

$p_o = 0.85$, $p_e = 0.8 \times 0.8 + 0.2 \times 0.2 = 0.68$; $\kappa = (0.85 - 0.68)/(1 - 0.68) = 0.53$.
</details>

<details><summary>4. A judge has sensitivity 0.90 and specificity 0.80 and calls 70% of answers "good". What is the corrected estimate of the true success rate?</summary>

$(0.70 + 0.80 - 1)/(0.90 + 0.80 - 1) = 0.50 / 0.70 = 0.714$.
</details>

<details><summary>5. With the example prices (input 3, cached 0.3, output 15 units per million tokens), what does a request cost that has 3000 input tokens, 2500 of them cached, and 200 output tokens?</summary>

$(500 \times 3 + 2500 \times 0.3 + 200 \times 15)/10^6 = (1500 + 750 + 3000)/10^6 = 0.00525$ units.
</details>

<details><summary>6. With a baseline not-found rate of 5% and 2000 requests a day, what is the upper control limit at $k = 3$? What do you do if one day shows 6.5%?</summary>

$0.05 + 3\sqrt{0.05 \times 0.95 / 2000} = 0.05 + 0.0146 = 0.0646$. 6.5% exceeds the limit, if only slightly; an alarm is raised and that day's logs are examined for the retrieval pipeline, the index and the topic distribution; if the limit is exceeded again the next day, the problem is very likely real.
</details>

<details><summary>7. After a model update the mean answer length rose from 250 to 330 tokens. At 30 ms per token, how do total latency and output cost change?</summary>

Latency rises by about $80 \times 0.03 = 2.4$ seconds; output cost rises by 32%, because both are linear in the number of output tokens.
</details>

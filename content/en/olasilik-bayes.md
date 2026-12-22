## Why this topic?

Probabilities change as new information arrives. When a customer adds a product to the basket, the chance they buy goes up; when a test comes back positive, the chance of being sick goes up. **Conditional probability** is the language of that update, and **Bayes' theorem** is its most powerful tool: knowing "the probability of B when A holds", it lets us find "the probability of A when B holds".

This topic underpins many parts of the site, from the confusion matrix and Naive Bayes to the low precision of fraud models and A/B tests.

## Conditional probability: shrinking the universe

$$P(A \mid B) = \frac{P(A \cap B)}{P(B)}$$

- $P(A \mid B)$: "the probability of A given that B happened" (the vertical bar reads "given").
- $A \cap B$: A and B happening together; $P(B)$: the probability of B, the size of the new universe.

"The probability of A, given that we know B happened." The intuition: delete every outcome outside B; the universe is now just B. What share of this new universe is A?

**By hand:** two dice were rolled, and someone says "the sum is 8 or more" (B). What is the probability the first die is 6 (A)? B has 15 outcomes. In 5 of them the first die is 6: (6,2), (6,3), (6,4), (6,5), (6,6). $P(A \mid B) = 5/15 = 1/3$. Before the information it was 1/6; "the sum is large" doubled it.

> **In real life:** Say 3% of everyone who visits a shopping site buys something. But among those who add a product to the basket, 25% buy. "Added to basket" shrank the universe: we now only look at basket-adders, and among them buyers make up a much larger share.

The **multiplication rule** is the same formula turned around:

$$P(A \cap B) = P(A \mid B)\,P(B) = P(B \mid A)\,P(A)$$

## The law of total probability: split into pieces and add up

We can compute an event's probability by going through different "routes" and adding them:

$$P(B) = \sum_i P(B \mid A_i)\,P(A_i)$$

- $A_1, A_2, \dots$: the routes through which the event can happen, mutually exclusive and together covering every case (e.g. the machines).
- $P(A_i)$: each route's share; $P(B \mid A_i)$: the probability of B along that route; $\sum_i$: add over all routes.

**By hand (a factory):** a factory has three machines. A makes 50% of the output and 1% of it is defective. B makes 30% with 2% defective. C makes 20% with 3% defective.

$$P(\text{defective}) = 0.5 \cdot 0.01 + 0.3 \cdot 0.02 + 0.2 \cdot 0.03 = 0.005 + 0.006 + 0.006 = 0.017$$

1.7% of products are defective.

## Bayes' theorem: flipping the question

Back to the factory. A customer brings back a defective product. Which machine most likely made it?

$$P(C \mid \text{defective}) = \frac{P(\text{defective} \mid C)\,P(C)}{P(\text{defective})} = \frac{0.006}{0.017} \approx 35.3\%$$

Likewise 29.4% for A and 35.3% for B. Although C makes only 20% of the output, more than a third of the defective products come from C.

The general formula:

$$\underbrace{P(A \mid B)}_{\text{posterior}} = \frac{\overbrace{P(B \mid A)}^{\text{likelihood}}\;\overbrace{P(A)}^{\text{prior}}}{\underbrace{P(B)}_{\text{evidence}}}$$

- **Prior** $P(A)$: the belief before seeing the evidence (the machine's share of output).
- **Likelihood** $P(B \mid A)$: the probability of seeing this evidence if A is true (the machine's defect rate).
- **Evidence** $P(B)$: the overall probability of the evidence (via the law of total probability).
- **Posterior** $P(A \mid B)$: the updated belief after the evidence.

## Bayes with natural frequencies: count instead of using the formula

The formula feels abstract. Doing the same calculation by picturing actual people is much easier. A rare disease affects 1 in 1,000 people. The test catches 99% of patients and wrongly says positive for 1% of healthy people. Your test came back positive.

Picture 100,000 people:

- 100 sick → 99 positive (**TP**), 1 negative (**FN**).
- 99,900 healthy → 999 positive (**FP**), 98,901 negative (**TN**).
- Positives: 99 + 999 = 1,098. Really sick among them: 99.

$$P(\text{sick} \mid +) = \frac{99}{1{,}098} \approx \mathbf{9\%}$$

A 99% accurate test, yet only 9% of positive results are real! The reason: there are so many healthy people that even a 1% error produces 10 times more false alarms than real cases. This mistake is called the **base rate fallacy**: ignoring the prior (the base rate).

What if a second, independent test is also positive? Now the prior is 9% (we only look at people who were positive the first time). The same calculation pushes the posterior to about **91%**. That is Bayes' power: **today's posterior becomes tomorrow's prior.**

Try your own numbers below. Press "second test" and watch the false alarms melt away.

<!-- sim:bayesgrid -->

> **In real life:** A bank's fraud model works in a setting where 0.1% of transactions are fraud. With 95% sensitivity and 99% specificity it looks "very good". But of every 100 transactions it flags, only about 9 are real fraud. That is why fraud teams put alerts through a second "test": first automatic rules, then human review.

### Worked example: a noisy channel and a repetition code

A sender transmits bits; 40% are 1s. The channel flips each bit with probability 0.1.
- **Total probability:** $P(\text{receive } 1) = 0.4 \times 0.9 + 0.6 \times 0.1 = 0.42$.
- **Bayes:** $P(\text{sent } 1 \mid \text{received } 1) = \dfrac{0.36}{0.42} \approx$ **0.857**. Even after seeing a 1, there's a 14% chance a 0 was sent.
- **Repetition code:** send every bit 3 times (1 → 111) and decode by majority vote. A decoding error needs at least 2 of 3 flips: $3(0.1)^2(0.9) + (0.1)^3 = $ **0.028** instead of 0.1. The price: 3 times the bandwidth.

> **In real life:** The same math explains why **ensembles** work: three independent classifiers that are each wrong 10% of the time, voting by majority, are wrong only 2.8% of the time. The catch is "independent": models trained on the same data make correlated mistakes, so the real gain is smaller. Noisy labels in a dataset are a "noisy channel" too, and confident learning uses this kind of reasoning to find them.

## Where does Bayes show up in ML?

| Where | Bayes' role |
|---|---|
| Naive Bayes classifier | $P(\text{class} \mid \text{words}) \propto P(\text{words} \mid \text{class}) P(\text{class})$ |
| Spam filter | Update the spam probability on seeing the word "free" |
| Precision and base rate | Why precision comes out low on imbalanced data |
| Bayesian A/B testing | "The probability that B is better" |
| Bayesian ML | Priors and posteriors over parameters |

**By hand (spam):** 40% of e-mails are spam. The word "free" appears in 30% of spam and 1% of normal e-mails. The probability that an e-mail containing "free" is spam:

$$P(\text{spam} \mid \text{free}) = \frac{0.3 \cdot 0.4}{0.3 \cdot 0.4 + 0.01 \cdot 0.6} = \frac{0.12}{0.126} \approx 95\%$$

## Problems: how to detect them, how to fix them

**1. The base rate fallacy.**
- *Detect:* the event is rare (below 1%) and a test's or model's "accuracy" is presented on its own.
- *Fix:* always ask for the prevalence (base rate); build a table of 1,000 or 100,000 people and count; report precision (positive predictive value) separately.

**2. Confusing $P(A \mid B)$ with $P(B \mid A)$ (the prosecutor's fallacy).**
"If they were guilty, the chance of finding this evidence is 99%, so the chance they are guilty is 99%." These are different questions.
- *Detect:* a sentence mentions "probability" but it is unclear which thing is conditioned on which.
- *Fix:* always write out "the probability of what, knowing what?"; convert with Bayes.

**3. Treating dependent tests as independent.**
A test repeated in the same lab with the same sample can repeat the first test's error.
- *Detect:* the "second test" uses the same method, the same sample or the same source of systematic error.
- *Fix:* confirm with a different method; if independence cannot be assumed, read the posterior more cautiously.

**4. Estimating the prior from the wrong data.**
Disease prevalence measured in a hospital (where people with symptoms go anyway) is far higher than in the general population.
- *Detect:* it is unclear which population the prior comes from.
- *Fix:* use the prevalence of the population where the model will be used; recalibrate thresholds and probabilities for it if needed.

## Python

```python
def bayes(prior, sens, spec):
    tp = prior * sens
    fp = (1 - prior) * (1 - spec)
    return tp / (tp + fp)

p1 = bayes(0.001, 0.99, 0.99)
p2 = bayes(p1, 0.99, 0.99)           # the posterior becomes the new prior
print(round(p1, 3), round(p2, 3))    # 0.09 0.908

# Law of total probability and Bayes: the factory
share = {"A": .5, "B": .3, "C": .2}
defect = {"A": .01, "B": .02, "C": .03}
p_def = sum(share[m] * defect[m] for m in share)
post = {m: share[m] * defect[m] / p_def for m in share}
print(p_def, post)                   # 0.017 {'A': 0.294, 'B': 0.353, 'C': 0.353}
```

## Common mistakes

- **Saying "the test is 99% accurate, I tested positive, so I'm 99% sick".** Do not forget the prior.
- **Mistaking conditional probability for causation.** $P(\text{umbrella} \mid \text{rain})$ is high, but umbrellas do not cause rain.
- **Getting the evidence (the denominator) wrong.** Remember to add up every route (sick and healthy; machines A, B and C).

## Test yourself

<details><summary><b>1. 30% of students in a class wear glasses. 60% of glasses-wearers and 20% of the others sit in the front rows. What is the probability that a student in the front rows wears glasses?</b></summary>

$P(\text{front}) = 0.3 \cdot 0.6 + 0.7 \cdot 0.2 = 0.18 + 0.14 = 0.32$. $P(\text{glasses} \mid \text{front}) = 0.18 / 0.32 \approx 0.56$.
</details>

<details><summary><b>2. An airport security system catches 99% of real threats and raises an alarm for 0.1% of innocent passengers. One passenger in a million is a real threat. Roughly what is the probability that an alarm is a real threat?</b></summary>

Out of 1 million passengers: 1 threat (about 1 TP) and about 1,000 FP among the 999,999 innocent. $P \approx 1 / 1{,}001 \approx 0.1\%$. Almost all alarms are false; that is why a second check follows an alarm.
</details>

<details><summary><b>3. When a model says "this transaction is fraud", it is right 80% of the time (precision = 0.8). The same model will be used in another country, in a market where fraud is 10 times rarer. What happens to precision?</b></summary>

It drops. Even if sensitivity and specificity stay the same, the smaller prior makes the ratio of FP to TP about 10 times larger. Precision falls from about 80% to around 30% (the TP:FP ratio goes from 4:1 to 0.4:1). The model's threshold should be re-tuned for the new market.
</details>

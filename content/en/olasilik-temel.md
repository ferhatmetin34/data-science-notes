## Why this topic?

Almost every part of machine learning speaks the language of probability: a model saying "this e-mail is 92% spam", an A/B test's p-value, an LLM picking the next word. This topic is that language's alphabet: the **sample space**, **events**, the three rules of probability, counting and **independence**.

> **In real life:** When a weather app says "30% chance of rain tomorrow", when an insurer sets a premium, when a game designer tunes the drop rate of a rare item, they all use the same few rules. The rules are few; the hard part is applying them correctly.

## Sample space and events

A **random experiment** is a process whose outcome is not known for sure in advance: rolling a die, whether a customer will click an ad.

- **Sample space ($\Omega$):** the set of all possible outcomes. For one die, $\Omega = \{1, 2, 3, 4, 5, 6\}$.
- **Event:** a subset of the sample space. "Rolling an even number" = $\{2, 4, 6\}$.

Because events are sets, set operations turn into sentences:

| Set operation | Notation | Sentence |
|---|---|---|
| Intersection | $A \cap B$ | "A **and** B" |
| Union | $A \cup B$ | "A **or** B (or both)" |
| Complement | $A^c$ | "**not** A" |
| Disjoint | $A \cap B = \emptyset$ | "They cannot happen together" |

If all outcomes are equally likely:

$$P(A) = \frac{\text{number of outcomes in } A}{\text{total number of outcomes}}$$

Rolling two dice has 36 equally likely outcomes. Pick two events below and see the set operations.

<!-- sim:dicegrid -->

## The three axioms of probability

All of probability theory rests on three simple rules:

1. $P(A) \ge 0$ for every event.
2. $P(\Omega) = 1$: something always happens.
3. For disjoint events, $P(A \cup B) = P(A) + P(B)$.

Every other rule follows from these three:

- **Complement rule:** $P(A^c) = 1 - P(A)$. A lifesaver for "at least one" questions.
- **Addition rule:** $P(A \cup B) = P(A) + P(B) - P(A \cap B)$. We subtract the intersection once so it is not counted twice.
- **Union bound:** $P(A \cup B) \le P(A) + P(B)$. An upper limit when the exact calculation is hard.

**By hand:** with two dice, A = "sum is 7", B = "first die even". $P(A) = 6/36$, $P(B) = 18/36$, $P(A \cap B) = 3/36$ ((2,5), (4,3), (6,1)). Addition rule: $P(A \cup B) = 6/36 + 18/36 - 3/36 = 21/36$.

> **In real life:** On an online shop, 30% of visitors come from the mobile app, 40% from a campaign link, and 10% from both. Visitors "from the app **or** the campaign" are not 30% + 40% = 70%, but 30% + 40% − 10% = **60%**. The 10% who came through both must not be counted twice.

### The probability space: three ingredients

Formally, a probability model is a triple $(\Omega, \mathcal{F}, P)$:
1. **Sample space $\Omega$:** all possible outcomes.
2. **Event space $\mathcal{F}$:** the collection of events (subsets of Ω) we are allowed to ask about. For finite Ω it's simply all subsets.
3. **Probability law $P$:** a rule that gives each event a number and obeys the three axioms.

### More consequences of the axioms

| Rule | Formula | Why |
|---|---|---|
| Empty set | $P(\emptyset) = 0$ | Ω and ∅ are disjoint and their union is Ω |
| Boundedness | $0 \le P(A) \le 1$ | From the complement rule |
| Monotonicity | $A \subseteq B \Rightarrow P(A) \le P(B)$ | B = A plus the disjoint piece $B \setminus A$ |
| Difference | $P(B \setminus A) = P(B) - P(A \cap B)$ | "B but not A" |
| Inclusion-exclusion (3 events) | $P(A \cup B \cup C) = P(A) + P(B) + P(C) - P(A \cap B) - P(A \cap C) - P(B \cap C) + P(A \cap B \cap C)$ | Add, remove what was counted twice, put back what was removed three times |

**Worked example (inclusion-exclusion with 3 events).** In a survey, 50% use app I, 40% use Y, 30% use T; 20% use I and Y, 15% I and T, 12% Y and T, and 8% use all three.
$P(\text{at least one}) = 0.50 + 0.40 + 0.30 - 0.20 - 0.15 - 0.12 + 0.08 = $ **0.81**. So **19%** use none of them. Simply adding 50 + 40 + 30 = 120% is obviously wrong: a probability can't exceed 1.

**Partition.** Events $A_1, \dots, A_k$ form a **partition** of Ω if they don't overlap ($A_i \cap A_j = \emptyset$) and together cover everything ($\bigcup A_i = \Omega$). Example: customers split into "new", "returning", "lapsed". Then $P(A_1) + \dots + P(A_k) = 1$, and any event B can be cut into pieces along the partition: this is the **law of total probability** of the next topic.

**Probability zero is not "impossible".** For a continuous variable, every single exact value has probability 0: the chance that a delivery takes **exactly** 3.000000... days is 0, yet some delivery takes some exact time. Such events are called **measure zero**. Only intervals ("between 2.9 and 3.1 days") have positive probability. That's why for continuous variables $P(X < x) = P(X \le x)$.

> **In real life:** A data-quality check reports: 6% of rows miss the email, 4% miss the phone, 2% miss both. Rows with at least one missing contact: $6 + 4 - 2 = 8\%$. Rows usable for an SMS **and** email campaign: $100 - 8 = 92\%$.

## Counting: how many possible outcomes?

With equally likely outcomes, probability is a counting problem.

- **Multiplication rule:** 3 shirts and 4 pairs of trousers make $3 \times 4 = 12$ outfits.
- **Permutation (order matters):** choosing 1st, 2nd and 3rd place from 10 people: $10 \times 9 \times 8 = 720$.
- **Combination (order does not matter):** a 3-person team from 10 people: $\binom{10}{3} = \frac{10!}{3!\,7!} = 120$.

> **In real life:** In a 6-from-90 lottery you choose 6 numbers out of 90 and order does not matter: there are $\binom{90}{6} = 622{,}614{,}630$ different tickets. The chance of winning the jackpot with a single ticket is about 1 in 622 million.

### The complement trick: the birthday problem

Counting "at least two people share a birthday" directly is hard. Its opposite, "everyone has a different birthday", is easy:

$$P(\text{all different}) = \frac{365}{365} \cdot \frac{364}{365} \cdots \frac{365-n+1}{365}$$

- $n$: the number of people in the room; 365: the number of days in a year.
- Each fraction is the probability that the next person is born on a day not yet taken: all 365 days are free for the first person, 364 for the second, ...

With 23 people this is about 0.493, so the probability that at least two share a birthday is **50.7%**.

<!-- fig:birthday -->

## Independence

Two events are **independent** if one happening does not change the probability of the other:

$$P(A \cap B) = P(A) \cdot P(B)$$

- $A \cap B$: "A **and** B both happen"; $P(A)$, $P(B)$: their separate probabilities.

A coin flip and a die roll are independent. But "it's raining today" and "umbrella sales are high" are not.

**The most common confusion:** **disjoint** events are **not** independent! If A and B are disjoint, when A happens we know B certainly did not; that is the strongest kind of information. (In the simulation, pick "sum = 7" and "doubles": disjoint and dependent.)

> **In real life:** In a factory, two independent alarm systems each miss a fault 1% of the time. The probability that both miss it is $0.01 \times 0.01 = 0.0001$. But if both systems are on the same power line, they are not independent: when the power goes, both go silent together. The real risk is much higher than the independence assumption says.

## Problems: how to detect them, how to fix them

**1. The gambler's fallacy.**
"Red came up 6 times in a row at roulette, black is due." In independent trials the past does not change the future.
- *Detect:* phrases like "it's due", "it will even out now"; attributing memory to an independent process.
- *Fix:* ask whether the process really is independent. If it is, every trial starts fresh. If not (a machine makes more errors as it heats up), model that dependence.

**2. Assuming independence by mistake.**
Multiplying probabilities is only valid under independence. A common cause (the same power line, the same economic crisis) ties events together.
- *Detect:* measure $P(A \cap B)$ directly in the data and compare it with $P(A) \cdot P(B)$; think about common causes.
- *Fix:* model the dependence with conditional probability; test "common cause" scenarios separately in risk calculations.

**3. Assuming outcomes are equally likely.**
"Either I win or I lose, so it's 50%." Having two outcomes does not make them equally likely.
- *Detect:* a probability was derived from the number of outcomes, with no reason to believe they are equally likely.
- *Fix:* split the sample space into equally likely pieces (for two dice, 36 ordered pairs, not 11 sums), or estimate probabilities from data.

**4. Double counting in unions.**
- *Detect:* an "or" probability comes out above 1, or implausibly high.
- *Fix:* use the addition rule: subtract the intersection. With many events, go through the complement: $P(\text{at least one}) = 1 - P(\text{none})$.

## Python

```python
from itertools import product
from math import comb, perm, prod
import numpy as np

# Sample space of two dice
omega = list(product(range(1, 7), repeat=2))
A = {w for w in omega if sum(w) == 7}
B = {w for w in omega if w[0] % 2 == 0}
P = lambda E: len(E) / len(omega)
print(P(A), P(B), P(A & B), P(A | B))       # 0.167 0.5 0.083 0.583
print(np.isclose(P(A & B), P(A) * P(B)))    # True: independent

# Counting
print(perm(10, 3), comb(10, 3), comb(90, 6))  # 720 120 622614630

# Birthday: formula and simulation
n = 23
exact = 1 - prod((365 - i) / 365 for i in range(n))
rng = np.random.default_rng(0)
sim = np.mean([len(set(rng.integers(0, 365, n))) < n for _ in range(100_000)])
print(exact, sim)                            # 0.507 ~0.507
```

## Common mistakes

- **Confusing disjoint with independent.** Disjoint events (when both have probability above zero) are always dependent.
- **Adding "or" probabilities directly.** Do not forget to subtract the intersection.
- **Trying to count "at least one" questions directly.** The complement is always easier.
- **Thinking small probabilities are "impossible".** Over millions of trials (millions of transactions, millions of users) rare events happen every day.

## Test yourself

<details><summary><b>1. You roll a die 4 times. What is the probability of at least one 6?</b></summary>

Complement: the probability of no 6 at all is $(5/6)^4 \approx 0.482$. At least one 6: $1 - 0.482 = 0.518$.
</details>

<details><summary><b>2. In a class, 60% passed maths, 50% passed physics and 35% passed both. What is the probability that a random student passed at least one? Are passing maths and physics independent?</b></summary>

$P(M \cup F) = 0.60 + 0.50 - 0.35 = 0.75$. If independent, $P(M \cap F)$ would be $0.60 \times 0.50 = 0.30$; it is actually 0.35. They are dependent: students who passed maths are more likely to pass physics.
</details>

<details><summary><b>3. A 5-person board is chosen from 12 candidates. How many different boards are possible? What if the roles were chair, vice-chair and 3 members?</b></summary>

With no roles, order does not matter: $\binom{12}{5} = 792$. With a chair and vice-chair: first the chair (12), then the vice-chair (11), then 3 members from the remaining 10 ($\binom{10}{3} = 120$): $12 \times 11 \times 120 = 15{,}840$.
</details>

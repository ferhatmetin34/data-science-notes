## Why this topic exists

A message lands in your inbox: "Congratulations, you've won a free holiday, click now". It takes you a second to see that it's spam. But how? You're probably weighing each word separately: "free" is suspicious, "won" more so, "click" very much so. You combine these small signals and say "most likely spam". Naive Bayes is a classification method, based on probability theory, that does exactly this.

Three strengths keep Naive Bayes important today. It's very fast: training is nothing more than counting a few numbers. It gives reasonable results even with very little data. And it works surprisingly well, especially in text classification (spam filters, review sentiment, routing support requests by topic). That's why it's often used as the first "benchmark model" (baseline) when starting on a classification problem.

> **In real life:** a bank wants to sort the 20,000 messages arriving at customer service each day into topics such as "card transactions", "loans", "complaints" and "change of address", and route them to the right team. It has a few thousand labelled old messages. Multinomial Naive Bayes trains in a few seconds and sends most messages to the right team. The decision whether to move to a more complex model is made by looking at how well this quick benchmark does.

**In short:** Naive Bayes is a fast and simple classifier that combines the small clues each feature gives about the class using the rules of probability.

## First, Bayes' theorem: updating a belief with evidence

Naive Bayes takes its name from [Bayes' theorem](#olasilik-bayes). This theorem says how to update a belief we hold when new evidence arrives. Think of the spam example. Even before opening the message we have a guess: about 40% of incoming messages are spam. This is called the **prior probability**. Then we see the word "free" in the message. If this word appears much more often in spam than in normal messages, our belief is updated towards spam. The updated belief is called the **posterior probability**.

$$P(\text{class} \mid \text{data}) = \frac{P(\text{data} \mid \text{class}) \cdot P(\text{class})}{P(\text{data})}$$

**Terms:**
- $P(\text{class})$: the prior probability. How common this class is before looking at the data (40% of incoming messages are spam).
- $P(\text{data} \mid \text{class})$: the likelihood. "If the message were spam, how likely would we be to see these words?"
- $P(\text{class} \mid \text{data})$: the posterior probability. What we actually want: "given that we've seen these words, how likely is the message to be spam?"
- $P(\text{data})$: the overall probability of the data. It's the same for every class, so it can be dropped when comparing classes; at the end it's enough to divide so the probabilities add up to 1.

**In short:** Bayes' theorem multiplies "what I thought beforehand" by "in which class this evidence is more likely" to produce an updated probability.

## The "naive" assumption: why it's needed, and how naive it is

The problem is this: the data part of a message isn't a single word but dozens of words. To estimate $P(\text{all these words} \mid \text{spam})$ directly, we'd need to have seen enough messages in training with **exactly the same combination of words**. Even 20 yes/no features mean $2^{20}$, about a million, different combinations; no dataset is big enough to estimate a reliable probability for each one.

Naive Bayes solves this problem with a bold simplification: the assumption that **given the class, the features are independent of each other**. That is, we say "if we know the message is spam, the presence of 'free' doesn't change the probability that 'won' appears". In reality this isn't true; in spam the two words tend to appear together. That's why the method is called "naive". But thanks to this assumption, instead of a million combinations we only need to estimate a probability for each feature separately: 40 probabilities for 20 features and 2 classes.

$$P(c \mid x_1,\dots,x_n) \propto P(c)\prod_{i=1}^{n}P(x_i \mid c)$$

**Terms:**
- $c$: the class (for example spam or normal; mammal or not).
- $x_1, \dots, x_n$: the features (the words in the message, the animal's traits).
- $P(x_i \mid c)$: the probability that feature $i$ takes this value in class $c$, found by counting in the training data.
- $\prod$: capital pi, meaning "multiply them all". Thanks to the independence assumption, the joint probability becomes the product of the individual probabilities.
- $\propto$: "is proportional to". Because we dropped $P(\text{data})$ from the denominator, we write a proportion instead of an equality; we compute this product for each class and pick the largest, and if we want probabilities we divide by their sum.

**Worked example 1: is it a mammal?** Let's classify an animal by four traits: gives birth, doesn't fly, lives in water, has no legs. The training data has 7 mammals and 13 non-mammals. For the mammals, let's first count each trait's probability: of 7 mammals, 6 give birth ($6/7$), 6 don't fly ($6/7$), 2 live in water ($2/7$), 2 have no legs ($2/7$). The prior is $7/20$. Multiplying them all:

$$P(A \mid M)\,P(M) = \tfrac{6}{7}\cdot\tfrac{6}{7}\cdot\tfrac{2}{7}\cdot\tfrac{2}{7}\cdot\tfrac{7}{20} = 0.021$$

- $A$: the animal's four observed features together; $M$: the "mammal" class, $N$: the "not a mammal" class.
- $P(A \mid M)$: the probability of these features among mammals (the product of the four fractions); $P(M)$: the prior probability of mammals (7/20).

Let's do the same for the 13 non-mammals: only 1 gives birth, 10 don't fly, 3 live in water, 4 have no legs, and the prior is $13/20$:

$$P(A \mid N)\,P(N) = \tfrac{1}{13}\cdot\tfrac{10}{13}\cdot\tfrac{3}{13}\cdot\tfrac{4}{13}\cdot\tfrac{13}{20} = 0.0027$$

Since $0.021 > 0.0027$, the decision is **mammal**. To turn these two numbers into a probability we can divide by their sum: $0.021 / (0.021 + 0.0027) = 0.885$, so a mammal with about 89% probability. Notice that the strongest clue behind the decision is "gives birth": for mammals this probability is $6/7$, for the others only $1/13$.

**In short:** the assumption "given the class, the features are independent" isn't realistic, but it makes counting a few simple probabilities enough instead of millions of combinations.

## Worked example 2: a spam filter and the zero-probability trap

The kind most used for text is **Multinomial Naive Bayes**: for each class, it counts how often words appear. Our training data has 100 messages; 40 spam and 60 normal. The words in spam messages were counted 50 times in total, and those in normal messages 80 times (the words are Turkish, as in the simulation below):

| Word | Count in spam | $P(\text{word} \mid \text{spam})$ | Count in normal | $P(\text{word} \mid \text{normal})$ |
|---|---|---|---|---|
| bedava (free) | 20 | 20/50 = 0.40 | 2 | 2/80 = 0.025 |
| kazandınız (you won) | 15 | 0.30 | 1 | 0.0125 |
| tıkla (click) | 10 | 0.20 | 7 | 0.0875 |
| toplantı (meeting) | 2 | 0.04 | 30 | 0.375 |
| rapor (report) | 3 | 0.06 | 25 | 0.3125 |
| fatura (invoice) | 0 | 0 | 15 | 0.1875 |

Incoming message: **"free meeting"**. For spam: $0.4 \times 0.40 \times 0.04 = 0.0064$. For normal: $0.6 \times 0.025 \times 0.375 = 0.0056$. The spam probability is $0.0064 / (0.0064 + 0.0056) = $ **53%**. "Free" is a strong spam signal and "meeting" a strong normal-mail signal; they almost cancel each other out and the result comes out spam by a hair.

Now look at the message **"invoice free"**. The word "invoice" was never seen in a spam message in training, so $P(\text{invoice} \mid \text{spam}) = 0/50 = 0$. Because there's a single zero in the product, the spam probability comes out **exactly zero**; however strong a signal "free" is, it can't change anything. This means a real spammer could bypass the filter completely by adding a single "innocent" word to their message. Never having seen something in training doesn't mean it's impossible; it only shows our data is limited.

The solution is **Laplace smoothing**: a small $\alpha$ (usually 1) is added to every word's count, as if it had been seen once more.

$$P(w \mid c) = \frac{\text{count}(w, c) + \alpha}{\text{total}(c) + \alpha\,|V|}$$

**Terms:**
- $\text{count}(w, c)$: how many times word $w$ appears in class $c$ messages.
- $\text{total}(c)$: the total count of all words in class $c$ (50 for spam).
- $\alpha$: the virtual count added. $\alpha = 1$ is classic Laplace smoothing; smaller values are used too.
- $|V|$: the size of the vocabulary (6 here). Adding $\alpha |V|$ to the denominator keeps the probabilities summing to 1.

With $\alpha = 1$, in spam "invoice" becomes $(0 + 1)/(50 + 6) = 0.018$ and "free" $(20 + 1)/56 = 0.375$; in normal mail "invoice" $(15 + 1)/(80 + 6) = 0.186$ and "free" $(2 + 1)/86 = 0.035$. The spam probability is now **41%**: the evidence of the two words is genuinely being weighed.

**Logarithms in practice.** In a message of hundreds of words, multiplying hundreds of small probabilities goes below the smallest number the computer can represent (underflow). So instead of multiplying we add logarithms; since the logarithm doesn't change the order, the decision stays the same. On top of that, it makes it easy to see each word's contribution as a "vote": $\ln\frac{P(\text{free} \mid \text{spam})}{P(\text{free} \mid \text{normal})} = \ln\frac{0.40}{0.025} = +2.77$ (a strong spam vote), for "meeting" $\ln\frac{0.04}{0.375} = -2.24$ (a strong normal vote), and for the prior $\ln\frac{0.4}{0.6} = -0.41$. The total is $+0.12$, a very small difference in favour of spam: that's what the 53% above means.

<!-- sim -->

**In short:** a spam filter has each word vote for spam or normal and adds up the votes; Laplace smoothing is essential so that a word never seen in training doesn't wipe out the result.

## Continuous features: Gaussian Naive Bayes

If a feature isn't something countable like a word but a continuous number like a transaction amount, an age or a temperature, $P(x \mid c)$ can't be counted. **Gaussian Naive Bayes** assumes that within each class each feature is [normally distributed](#surekli-dagilim), and estimates the mean and standard deviation of that distribution from the training data. The density of the normal distribution is then used in place of a probability.

**Worked example: fraud.** Normal transactions average 200 TL with a standard deviation of 100 TL; fraudulent ones average 800 TL with a standard deviation of 300 TL. Only 1% of transactions are fraud. A 600 TL transaction arrives. Computing the normal density, 600 TL is 4 standard deviations from the mean for normal transactions, and the density is tiny ($1.3 \times 10^{-6}$); for fraud it's only 0.67 standard deviations away, with a density of $1.06 \times 10^{-3}$, about 800 times larger. But fraud is very rare. Bringing in the priors as well, the fraud probability comes out at $\frac{0.01 \times 1.06 \times 10^{-3}}{0.01 \times 1.06 \times 10^{-3} + 0.99 \times 1.3 \times 10^{-6}} \approx$ **89%**. The amount is strong enough evidence to beat the scepticism that comes from rarity.

**Which kind when?**

| Kind | Data | Example |
|---|---|---|
| GaussianNB | Continuous numbers | Amount, age, sensor reading |
| BernoulliNB | Binary (present/absent) | Does the word appear in the message, does the trait exist |
| MultinomialNB | Counts | Word frequencies, click counts |
| CategoricalNB | Categorical | City, card type, device |

The difference between BernoulliNB and MultinomialNB looks small at first but matters: Bernoulli also uses a word's **absence** from the message as information (if a word that always appears in spam is missing from this message, that's a clue too), while Multinomial looks only at the words that appear and how many times. For short texts Bernoulli usually works better, for long texts Multinomial.

**In short:** for continuous features Naive Bayes assumes a normal distribution for each class; the Gaussian, Bernoulli, Multinomial or Categorical kind is chosen according to the data type.

## What happens when independence breaks?

Naive Bayes's best-known weakness is that it **counts related features twice**. In the spam example above, if the message were "free free free meeting", the model would count the three repetitions of the same word as three separate, independent pieces of evidence, and the spam probability would shoot from 53% to above 99%. The same happens with two features that largely repeat each other: a customer's "monthly income" and "monthly spending", for example, often move together, and since Naive Bayes adds them up as separate evidence it becomes overconfident.

There's an interesting distinction here. Naive Bayes's **classification decision** is surprisingly robust to this violation, because for the decision only which class has the larger score matters. But the **probabilities** it produces usually come out too extreme (too close to 0 or 1). So when it says "99% spam", it may not really deserve to be that sure. If the probability itself matters, for example when you compute the expected gain from a campaign, Naive Bayes's outputs need to be [calibrated](#kalibrasyon). When the relationship is very strong, the decisions break down too, and a model that accounts for relationships between features, such as [logistic regression](#lojistik), gives clearly better results. You can see this in the simulation below by increasing the correlation.

<!-- sim:nbgauss -->

**In short:** because it counts related features as separate evidence, Naive Bayes's probabilities come out overconfident; if the relationship is strong, its decisions get worse too.

## Strengths and weaknesses

Naive Bayes's strengths are these: training is very fast because it only counts; it works even with very little data because it has few parameters to estimate; it handles text data with tens of thousands of columns comfortably; and it's easy to interpret, since each feature's contribution can be read directly as a log probability ratio. Its weaknesses are that it counts related features twice, its probabilities aren't well calibrated, and it can't learn interactions between features at all (for example, "free" being suspicious only when it appears together with "holiday").

## Python

```python
from sklearn.naive_bayes import MultinomialNB, BernoulliNB, GaussianNB
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.pipeline import make_pipeline

# Text: word counts + Multinomial NB, alpha = Laplace smoothing
spam_clf = make_pipeline(CountVectorizer(), MultinomialNB(alpha=1.0))
spam_clf.fit(messages_train, labels_train)
spam_clf.predict_proba(["free meeting"])

# Each word's "vote" towards spam: log P(w|spam) - log P(w|normal)
nb = spam_clf.named_steps["multinomialnb"]
vote = nb.feature_log_prob_[1] - nb.feature_log_prob_[0]

# Continuous features
gnb = GaussianNB().fit(X_train, y_train)     # mean and variance per class and feature
gnb.theta_, gnb.var_                          # estimated means and variances

# Calibrating the probabilities
from sklearn.calibration import CalibratedClassifierCV
cal = CalibratedClassifierCV(GaussianNB(), method="isotonic", cv=5).fit(X_train, y_train)
```

## Common mistakes

- **Turning off Laplace smoothing.** A single word or category never seen in a class during training sets that class's probability to zero. Use a positive value, however small, instead of `alpha=0`.
- **Using Naive Bayes's probabilities as they are.** They may be fine for the decision but are usually too extreme; calibrate them before using them in an expected-value calculation.
- **Giving the model features that are copies of each other.** Two columns carrying the same information (for example the same amount in TL and in dollars) make Naive Bayes count that information twice. Remove duplicates when choosing features.
- **Feeding a continuous and very skewed variable straight into GaussianNB.** Right-skewed variables like amounts don't fit a normal distribution; a log transform, or binning the variable and using CategoricalNB, usually works better.
- **Forgetting the prior with imbalanced classes.** For rare classes such as fraud, the prior strongly affects the result; if you balanced the training data, keep the real-world proportion in mind ([Imbalanced data](#dengesiz-veri)).

## Test yourself

<details><summary><b>1. With the word table above (no smoothing, P(spam) = 0.4), what is the spam probability of the message "free you-won click"?</b></summary>

Spam: $0.4 \times 0.40 \times 0.30 \times 0.20 = 0.0096$. Normal: $0.6 \times 0.025 \times 0.0125 \times 0.0875 = 0.0000164$. The spam probability is $0.0096/(0.0096 + 0.0000164) \approx$ **99.8%**.
</details>

<details><summary><b>2. For 20 yes/no features and 2 classes, how many probabilities must be estimated without and with the independence assumption?</b></summary>

Without the assumption, $2^{20} \approx$ **1 million** combinations per class. With it, one probability per class and feature: $20 \times 2 = $ **40**.
</details>

<details><summary><b>3. A word appeared 0 times in spam; the total word count in spam is 200 and the vocabulary has 1,000 words. With α = 1, what is P(word | spam)?</b></summary>

$(0 + 1)/(200 + 1 \cdot 1000) = 1/1200 \approx$ **0.00083**. Small, but not zero.
</details>

<details><summary><b>4. A customer's income and spending are two separate features in the model, with a correlation of 0.9 between them. What do you expect of Naive Bayes's probabilities?</b></summary>

Because the model counts the same information twice, the probabilities come out **overconfident** (too close to 0 or 1). The decision may often still be reasonable, but if the probabilities will be used, calibration is needed; if the relationship is strong, a model like logistic regression may do better.
</details>

<details><summary><b>5. You're classifying short text messages and think a word's absence from a message also carries information. Which kind of Naive Bayes do you choose?</b></summary>

**BernoulliNB**: it models each word as present or absent, so it takes absence into account. MultinomialNB looks only at the words that appear.
</details>

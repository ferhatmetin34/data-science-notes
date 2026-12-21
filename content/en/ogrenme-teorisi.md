## Why this topic exists

You trained a model on 1,000 examples and it made 3% errors on the test set. Why do we believe it will also make roughly 3% errors on the new customers who arrive tomorrow? This is actually not obvious at all. We have a finite number of examples, and from them we pass judgement on a world we haven't seen yet. This topic covers the basic ideas of the field that tries to understand **when and how far** that judgement can be trusted: **statistical learning theory**.

To understand these ideas, think of a student. The student has taken 20 practice exams and scored highly on all of them. Will they also do well in the real exam? The answer depends on three things. First, on how many practice exams they took: success in 2 exams could be luck, success in 200 hardly can be. Second, on whether the practice exams resemble the real one. Third, and most interesting, on whether the student studied by **understanding or by memorising**: a student who memorised the answers looks perfect on the same practice exams but fails on new questions. Learning theory turns these three intuitions into numbers: the amount of data, training and test data coming from the same source, and the model's "capacity to memorise".

Most results on this page are rough upper bounds and aren't used in practice as numbers to type into a calculator. But the intuitions they give are useful every day: by the end of this page you'll see clearly why trying 1,000 models on the same validation set is dangerous, why complex models need more data, and why the test set should be used only once.

> **In real life:** in Kaggle competitions, participants make hundreds of attempts while watching the public leaderboard. When the competition ends and the results are computed on the hidden test set, the ranking very often changes a lot and those at the top of the table fall back; this is called a "leaderboard shake-up". The reason is the main subject of this page: trying many models on the same data means choosing the model that happens to look good on that data by luck.

**In short:** learning theory looks for an answer to "will the success I see in training or testing hold on new data?" in terms of the amount of data and the flexibility of the model.

## First, two ideas: true error and observed error

On this page we'll keep separating two notions of error. The **true error** ($R$) is the error rate the model would make on every possible example in the world, that is, on all the customers it will meet today and in the future. We can never know it exactly, because we can't see the whole world. The **observed error** ($\hat R$, "R hat") is the error rate we count on the $n$ examples we have: if it got 30 of 1,000 test examples wrong, $\hat R = 0.03$. The observed error is an estimate of the true error, just as a poll of 1,000 people is an estimate of the opinion of the whole country.

The difference between the two is called the **generalization gap**. Every result on this page is about how large this gap can be.

**In short:** the true error is what we want to know, the observed error is what we can measure; the difference is the generalization gap.

## For a single model: Hoeffding's inequality

Let's start with the easiest case. We have **a single model chosen in advance**, and we measure it on $n$ test examples that were never used in training. How far can the observed error be from the true error?

You can think of it like a poll. If 40% of voters really support a party, finding 20% or 60% when you ask 10 random people wouldn't be very surprising. If you ask 1,000 people, though, it's very hard to land below 35% or above 45%. As the sample grows, the observed share approaches the truth. Hoeffding's inequality says **how fast**: the probability of seeing a large deviation shrinks exponentially, that is, very quickly, as the number of examples grows.

$$P\big(|R - \hat R| > \varepsilon\big) \le 2\, e^{-2 n \varepsilon^2}$$

**Terms:**
- $R$: the model's true error rate (unknown).
- $\hat R$: the error rate observed on $n$ test examples.
- $|R - \hat R|$: the difference between them, that is, how wrong our measurement is.
- $\varepsilon$ (epsilon): the deviation we can accept, for example 0.05, i.e. 5 points.
- $P(\ldots)$: the probability that the deviation exceeds this margin. The inequality gives an **upper bound** on this probability: "at most this much".
- $n$: the number of test examples. The exponent $-2n\varepsilon^2$ shows that the bound shrinks fast as $n$ grows.
- $e$: the base of the natural logarithm (about 2.718). $e^{-x}$ is a number that approaches 0 quickly as $x$ grows.

**Worked example.** Take $n = 1{,}000$ test examples and $\varepsilon = 0.05$. The exponent: $2 \cdot 1000 \cdot 0.05^2 = 5$. The bound: $2 e^{-5} = 2 \cdot 0.0067 = 0.013$. So the probability that the observed error deviates from the true error by more than 5 points is at most 1.3%; in other words, with probability at least 98.7% we're closer than 5 points.

We can also use the formula the other way round: "how many test examples do I need for $\pm\varepsilon$ precision with $1 - \delta$ confidence?" Setting the bound equal to $\delta$ and solving for $n$:

$$n \ge \frac{\ln(2/\delta)}{2\varepsilon^2}$$

Here $\delta$ (delta) is the risk of bad luck we accept; $\delta = 0.05$ means "with 5% probability I may get an unlucky test set, and I accept that". $\ln$ is the natural logarithm. For example, for $\pm 2$ points of precision ($\varepsilon = 0.02$) and 95% confidence ($\delta = 0.05$): $\ln 40 = 3.69$, $2 \cdot 0.02^2 = 0.0008$, $n \ge 3.69 / 0.0008 \approx$ **4,612** test examples. Doubling the precision (halving $\varepsilon$) quadruples the number of examples needed, because $\varepsilon$ appears squared in the formula.

This bound has one very important condition: the model must be **chosen in advance**, without looking at the test data. The trouble starts the moment we choose the model by looking at the same data.

**In short:** for a single model chosen in advance, the observed error approaches the true error quickly as test examples accumulate; a precision of $\pm 2$ points needs a few thousand examples.

## Many models: the lucky-model trap and the union bound

Now back to real life. Usually we don't try a single model but dozens of hyperparameter combinations, and choose the one that looks best on the validation set. A coin-flipping experiment shows why this is dangerous. Gather 1,000 people in a hall and have each of them flip a coin 10 times. Even though nobody has any special skill, since the probability of getting heads on all 10 flips is $1/1024$, you'd expect someone in the hall to manage it. If you crown that person "heads champion" and have them flip again, you'll most likely get an ordinary result. When you try many models, the best-looking model is often that lucky person too.

In numbers: if you measure 200 models whose true accuracy is 50% (no better than coin flips) on the same validation set of 1,000 examples, the best of them shows about 54–55% accuracy by luck. The validation score overstates the chosen model's true performance by 4–5 points, and on top of that, this model has no real skill at all.

To compute how large this can get, we use a very simple rule called the **union bound**: the probability that **at least one** of several bad events happens can't exceed the sum of their individual probabilities. If you buy 1,000 lottery tickets, the probability that at least one wins can't exceed 1,000 times that of a single ticket. Here the "bad event" is a model's validation score deviating from its truth by more than $\varepsilon$. Since this probability is at most $2e^{-2n\varepsilon^2}$ for each of $|\mathcal H|$ models:

$$P\big(\text{some model has } |R(h) - \hat R(h)| > \varepsilon\big) \le 2|\mathcal H|\, e^{-2n\varepsilon^2} \quad\Rightarrow\quad \varepsilon = \sqrt{\frac{\ln|\mathcal H| + \ln(2/\delta)}{2n}}$$

**Terms:**
- $\mathcal H$: the set of all the models we try (the hypothesis class, the "family of candidate models"); $h$ is one model from this set.
- $|\mathcal H|$: the number of models in the set, for example 1,000 hyperparameter combinations.
- $R(h)$, $\hat R(h)$: the true and observed error of model $h$.
- $2|\mathcal H| e^{-2n\varepsilon^2}$: the single-model bound multiplied by the number of models (the union bound).
- The $\varepsilon$ on the right: the precision that holds **for all the models at once**, obtained by setting this probability equal to $\delta$ and solving.

The guaranteed precision for $n = 1{,}000$ and $\delta = 0.05$:

| Number of models tried $\lvert\mathcal H\rvert$ | 1 | 1,000 | 1,000,000 |
|---|---|---|---|
| $\varepsilon$ | ±4.3 points | ±7.3 points | ±9.4 points |

Let's compute the first column: $\ln 1 = 0$, $\ln 40 = 3.69$; $\sqrt{3.69 / 2000} = 0.043$. In the second column $\ln 1000 = 6.91$ is added: $\sqrt{10.60/2000} = 0.073$.

The table holds two lessons. The bad news: if you tried 1,000 combinations on the same validation set, the best one's score may overstate its true performance by up to 7.3 points rather than 4.3. This is the same thing as the [multiple testing](#coklu-test) problem in statistics. The good news: the number of models enters the formula through its logarithm. Multiplying the number of models by 1,000 doesn't make the precision 1,000 times worse, only somewhat worse. The practical conclusion: choose the hyperparameters on the validation set, and measure the final performance only once, on a test set that has **never been touched** ([Cross-validation](#capraz-dogrulama)).

You can try this yourself in the simulation below. Make all the models no better than coin flips, increase the number of models and watch the best-looking one rise. Then pick the setting where one model is genuinely a little better, and see how often it gets lost in the crowd.

<!-- sim:luckylab -->

**In short:** when you try many models, the best-looking one is partly the lucky one; the union bound says how large this luck can be at most, and the effect of the number of models is logarithmic.

## PAC learning: "probably approximately correct"

So far we've been concerned with measuring the success of a model we already have. PAC learning steps back and asks a more basic question: **how many examples must I give a learning method to be sure it will find a good model?**

The name describes the shape of the answer: **Probably Approximately Correct**. Each word explains why we can't say "definitely correct". The "approximately correct" part says that the error of the model we find doesn't have to be zero; it's enough for it to be at most $\varepsilon$. With finite data we can't expect to find the perfect model, because we may never have seen very rare situations in our examples. The "probably" part says we guarantee this not always but with probability at least $1 - \delta$. With a very small probability we may get a completely misleading sample; for example, all the examples might happen to come from the same type of customer. We limit this risk with $\delta$.

If a method, given enough examples, can find a model that meets these two conditions, we say it can **PAC-learn**. You can compare it to a restaurant inspector. The inspector can't taste every dish in the kitchen, but by tasting enough plates they can reach the judgement "at most 5% of this kitchen's dishes are bad" with a small chance of being wrong. The PAC bound says how many plates they need to taste.

**Why does it work? Weeding out bad rules.** Think of the simplest case: among the candidate rules there is one that makes no errors, and we pick any rule that gets all the training examples right. What's the chance that a "bad" rule, whose true error exceeds $\varepsilon$, gets all the examples right by luck? A bad rule is wrong on each example with probability at least $\varepsilon$, so the probability of getting one example right is at most $1 - \varepsilon$. The probability of getting **all** $n$ examples right is then at most $(1 - \varepsilon)^n$. For example, the probability that a rule with 10% error gets all 30 examples right by luck is $0.9^{30} = 0.042$; so 30 examples weed out this rule with 96% probability. Since we want all the bad rules weeded out, we use the union bound again and arrive at:

$$n \ge \frac{1}{\varepsilon}\left(\ln|\mathcal H| + \ln\frac{1}{\delta}\right)$$

**Terms:**
- $n$: the number of training examples needed (the sample complexity).
- $\varepsilon$: the largest error we accept. The formula has $1/\varepsilon$: halving the error margin needs twice as many examples, because to catch rare errors you need enough examples to see them.
- $|\mathcal H|$: the number of candidate rules. It enters through its logarithm: doubling the number of candidates needs only $\ln 2 \approx 0.7$ more units, i.e. $0.7/\varepsilon$ extra examples. It's like the "20 questions" game: since each yes/no question halves the possibilities, you can find even one object in a million with 20 questions.
- $\delta$: the risk of bad luck we accept; $\ln(1/\delta)$ shows the extra examples needed as we lower the risk.

**Worked example 1.** 1,000 candidate rules, $\varepsilon = 0.1$, $\delta = 0.05$: $\ln 1000 = 6.91$, $\ln 20 = 3.00$; $n \ge (6.91 + 3.00) / 0.1 = 99.1$, so about **100** examples. Let's check it too: the probability that a bad rule survives all 100 examples is at most $e^{-0.1 \cdot 100} = 0.000045$; even with 1,000 bad rules, the total is $0.045 < 0.05$.

**Worked example 2.** Consider rules joining 10 yes/no features with "AND": for each feature the rule can say "must be 1", "must be 0" or "doesn't matter", giving $3^{10} = 59{,}049$ candidate rules in total. $\varepsilon = 0.05$, $\delta = 0.05$: $n \ge (\ln 59049 + \ln 20)/0.05 = (10.99 + 3.00)/0.05 \approx$ **280** examples. We can confidently find a good rule among 59 thousand candidates with only 280 examples; what makes this possible is that the number of candidates enters the formula through its logarithm.

**In short:** PAC learning answers "with how many examples will I find a good model with high probability and a small error margin?"; the number of examples needed is inversely proportional to the error margin and grows only with the logarithm of the number of candidates.

## Infinite families: the VC dimension

So far we could count the candidate models: 1,000 rules, 59,049 rules. But for most real models the number of candidates is infinite. To draw a line in the plane you choose two numbers (slope and intercept), and they have infinitely many possible values. Since $\ln|\mathcal H|$ would be infinite, the formulas above are useless. We need another way to measure flexibility.

**Intuition: something that explains everything explains nothing.** Picture a fortune teller who can explain any event. If it rains tomorrow, they say "I told you so"; if it doesn't, "that was a sign too". This fortune teller seems never to have been wrong in the past, but is worthless at predicting the future. Likewise, if a model family can explain any labelling you give it without error, its success in training teaches us nothing, because it would have shown the same success if the data were completely random. The **VC dimension** (after Vapnik and Chervonenkis) measures the limit of a family's power to "explain everything".

**Shattering.** There are $2^m$ different ways to label $m$ points as + and −; for 3 points, 8 ways. If a model family can find a model that separates **all** of these labellings without error, we say it **shatters** these points. The size of the largest set of points the family can shatter is its **VC dimension**. Roughly speaking, the VC dimension is the largest number of points the family can "memorise".

**Checking by hand: lines in the plane and 3 points.** Take 3 points at the corners of a triangle. For the two labellings that are all + or all −, it's enough to draw the line to one side of all the points. In the remaining six labellings, one point has a different label from the other two, and a line separating that point from the other two can always be drawn. Since all 8 of the 8 labellings can be separated, lines shatter these 3 points. Now consider 4 points at the corners of a square, and give diagonal corners the same label: top left and bottom right +, the other two −. It's impossible to put the + points on one side and the − points on the other with a single line; this is the famous XOR problem from the [MLP](#mlp) page. In fact no 4 points in the plane can be shattered by lines, which is why the VC dimension of lines in the plane is 3.

| Model family | VC dimension | Why? |
|---|---|---|
| Threshold on the number line (+ if $x \ge t$) | 1 | "+ on the left, − on the right" is impossible with two points |
| Interval on the number line | 2 | "+ − +" is impossible with three points |
| Lines in the plane | 3 | Shatters 3 points in a triangle; XOR is impossible with 4 points |
| Linear classifier with $d$ features | $d + 1$ | Roughly the number of parameters |
| Axis-aligned rectangles | 4 | Shatters 4 points in a diamond, can't shatter 5 points |

In the simulation below you can choose a model family and a point layout and see all the labellings one by one.

<!-- sim -->

**The VC generalization bound.** For every model chosen from a family with VC dimension $d$, with probability $1 - \delta$:

$$R(h) \le \hat R(h) + \sqrt{\frac{d\left(\ln\frac{2n}{d} + 1\right) + \ln\frac{4}{\delta}}{n}}$$

**Terms:**
- $R(h)$: the model's true error; $\hat R(h)$: its error on the training data.
- The term under the square root: the "safety margin" that must be added on top of the training error, i.e. the upper bound on the generalization gap.
- $d$: the family's VC dimension, its flexibility. As this term in the numerator grows, the margin grows: a more flexible family, a bigger gap.
- $n$: the number of training examples. Because it's in the denominator, the margin shrinks as it grows: more data, a smaller gap.
- $\ln\frac{2n}{d}$: a correction that grows very slowly with $n$; it doesn't change the result much.
- $\delta$: the risk margin that sets the confidence level.

**Example.** A linear classifier with 10 features ($d = 11$), $\delta = 0.05$:

| Training examples $n$ | 1,000 | 10,000 | 100,000 |
|---|---|---|---|
| Safety margin | 0.27 | 0.10 | 0.035 |

Even with a training error of 5% on 1,000 examples, this bound says the true error could go up to 32%; a very rough guarantee. With 100,000 examples the margin drops to 3.5 points. The intuition to remember is that the gap shrinks roughly like $\sqrt{d/n}$. A rough practical rule that follows is that the number of examples should be **at least 10 times** the VC dimension.

**In short:** the VC dimension is the largest number of points a model family can explain without error; the more flexible the family, the less you can trust its training success, and the more data you need for the same confidence.

## The limits of the theory

These bounds are mathematically correct but often **very rough**: the real generalization gap usually stays far below what the bound says. So it's better to read the bounds not as "this is the error you'll make" but as "which things widen the gap and which narrow it".

A famous case the theory still can't fully explain is deep neural networks. The VC dimension of a network with millions of parameters is far larger than the number of training examples; indeed, these networks can memorise even completely random labels. According to the VC bound, the training success of such a model should mean nothing, yet the same networks generalise very well on real data. Newer ideas that try to explain this include margin-based bounds, Rademacher complexity, the PAC-Bayes approach, SGD performing a kind of regularization by itself, and the [double descent](#bias-varyans) phenomenon.

Finally, the **no free lunch** theorem says that, averaged over all possible problems, no learning algorithm is better than any other. This doesn't mean "choosing an algorithm is pointless". Real-world problems aren't random; they have regularities such as smoothness, nearby things resembling each other, and hierarchical structure. An algorithm's success comes from its assumptions (called its **inductive bias**) matching the problem's real structure. That's why there is no "always best model"; there is the model that fits the problem.

**In short:** the bounds are rough but point the way; deep networks are a case classical theory can't fully explain, and no algorithm is best on every problem.

## What remains in practice?

Four lessons from this page carry over to everyday work. First, **the test set is sacred**: for a single model chosen in advance, the test score is a reliable estimate, but the moment you make a decision by looking at the test set, this guarantee is lost. Second, **many attempts mean much optimism**: the more models you compare on the same data, the more exaggerated the best one's score. Third, **flexibility needs data**: a more flexible model family needs more data for the same reliability, and regularization reduces this need by lowering the model's effective flexibility ([Regularization](#regularization)). Fourth, **precision needs data too**: knowing the test error to ±1 point takes thousands of examples; on a test set of 500 examples, a 0.5-point difference between two models is most likely noise.

## Python

```python
import numpy as np

# Hoeffding: test examples needed for a single model
eps, delta = 0.02, 0.05
np.ceil(np.log(2 / delta) / (2 * eps ** 2))           # 4612

# Many models: guaranteed precision at n = 1000
n = 1000
for H in [1, 1_000, 1_000_000]:
    print(H, np.sqrt((np.log(H) + np.log(2 / delta)) / (2 * n)).round(3))   # 0.043, 0.073, 0.094

# PAC: 1000 candidate rules, eps = 0.1, delta = 0.05
(np.log(1000) + np.log(1 / 0.05)) / 0.1                # 99.04

# The safety margin of the VC bound
def vc_term(d, n, delta=0.05):
    return np.sqrt((d * (np.log(2 * n / d) + 1) + np.log(4 / delta)) / n)
[round(vc_term(11, n), 3) for n in [1_000, 10_000, 100_000]]      # 0.269, 0.099, 0.035

# The lucky model: 200 models, all truly 50% accurate, 1000 validation examples
rng = np.random.default_rng(0)
val_acc = rng.binomial(1000, 0.5, size=200) / 1000
val_acc.max()          # ≈ 0.54–0.55: 4–5 points "good" by luck
```

## Common mistakes

- **Doing hyperparameter selection and the final report on the same data.** The model that was lucky during selection comes out on top and the reported score is optimistic. Choose on the validation set and measure the final score once on the untouched test set.
- **Trusting small differences on a small test set.** On 500 examples, the difference between 85% and 86% is most likely noise, given Hoeffding's margin of ±6 points.
- **Saying "theory says a network with a million parameters can't generalise".** The classical bounds are rough and other tools are needed to explain modern networks; the bound saying nothing doesn't mean the model is bad.
- **Training a flexible model on little data and trusting it without looking at validation.** The VC intuition says exactly that this is dangerous: a flexible model easily memorises a small dataset.

## Test yourself

<details><summary><b>1. On a test set of 400 examples, the error is 10%. By Hoeffding, what is the minimum probability that the true error is between 5% and 15%?</b></summary>

$\varepsilon = 0.05$, $n = 400$: exponent $2 \cdot 400 \cdot 0.0025 = 2$, bound $2 e^{-2} = 0.27$. The probability is at least **73%**. (A confidence interval computed with the binomial distribution is much narrower; Hoeffding is rough because it holds for every distribution.)
</details>

<details><summary><b>2. What is the maximum probability that a rule with 20% error gets all 20 training examples right by luck?</b></summary>

$0.8^{20} = $ **0.012**. 20 examples weed out this bad rule with about 99% probability.
</details>

<details><summary><b>3. The VC dimension of lines in the plane is 3. Does that mean every set of 3 points can be shattered?</b></summary>

**No.** 3 points lying on a line can't be shattered ("+ − +" is impossible). A VC dimension of 3 says there is **at least one** set of 3 points that can be shattered, and that **no** set of 4 points can be.
</details>

<details><summary><b>4. You decide to try 10,000 models instead of 10 on the same validation set (n = 2,000, δ = 0.05). How does the guaranteed precision change?</b></summary>

$\varepsilon = \sqrt{(\ln|\mathcal H| + \ln 40)/4000}$. For 10 models, $\sqrt{(2.30 + 3.69)/4000} = $ **0.039**; for 10,000 models, $\sqrt{(9.21 + 3.69)/4000} = $ **0.057**. A thousand times more models makes the precision only about 1.5 times worse, but the risk of overstating the best-looking model's score still grows.
</details>

<details><summary><b>5. By the rough rule, how many training examples does a linear classifier with 50 features need at least?</b></summary>

The VC dimension is $d + 1 = 51$; by the rough rule, at least **about 510** examples. More flexible models, such as interactions, polynomial terms or deep trees, need more.
</details>

<details><summary><b>6. Does the no free lunch theorem mean "choosing an algorithm is pointless"?</b></summary>

**No.** The theorem says that, averaged over all possible problems, no algorithm is superior. But real-world problems aren't random and have particular structures; an algorithm whose assumptions match these structures works better on that problem. So the algorithm should be chosen **according to the problem**.
</details>

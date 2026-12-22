# Quick review questions

Thinking you understood a topic after reading it and being able to use that knowledge when you need it are different things. This page helps you review, with short questions, the points from different parts of the site that get mixed up most often. After each answer there is a short explanation and a link to the topic's full page.

> **In real life:** Like studying a language with flashcards. Seeing the front of the card and trying to recall the answer yourself sticks far better than reading the same word ten times.

## How to use it

- **Answer first, then look.** Trying to recall the answer yourself (active recall) fixes knowledge far better than reading.
- **Spaced repetition.** Redo the questions you got wrong after 1 day, 3 days and 1 week. Lengthen the gap with each right answer.
- **Tie mistakes to the topic.** If you got a question wrong, don't just memorize the right answer; follow the link to the topic page and play with its simulation again.

<!-- sim:quizlab -->

## Ten points that get mixed up often

<details><summary>1. Accuracy is 97%. Is the model good?</summary>

You can't tell. If the positive rate is 3%, a model that says "negative" to everyone also gets 97%. Look at precision, recall and PR-AUC. See [Confusion matrix](#confusion).
</details>

<details><summary>2. If p = 0.03, is the probability that H0 is true 3%?</summary>

No. If H0 were true, the probability of seeing a result this extreme is 3%. See [The logic of hypothesis testing](#hipotez-mantigi).
</details>

<details><summary>3. Training error 2%, validation error 15%. What do you do?</summary>

Overfitting. More data, regularization, a simpler model, early stopping; also check for leakage. See [Bias-variance](#bias-varyans).
</details>

<details><summary>4. Does a random forest need feature scaling?</summary>

No. A split only looks at the order of values; scaling doesn't change the order. See [Decision trees](#karar-agaci).
</details>

<details><summary>5. What does the central limit theorem say is normally distributed?</summary>

Not the data, but sample means. See [Central limit theorem](#merkezi-limit).
</details>

<details><summary>6. What is the difference between standard deviation and standard error?</summary>

Standard deviation is the spread of the data; standard error is the spread of an estimate (e.g. the mean). SE = s / √n: with s = 20 and n = 100, SE = 2. See [Standard error](#standart-hata).
</details>

<details><summary>7. ROC or PR?</summary>

PR if the data is imbalanced and the positive class matters. ROC if the classes are balanced and both kinds of error matter. See [ROC and PR](#roc-pr).
</details>

<details><summary>8. What is the difference between bagging and boosting?</summary>

Bagging is built in parallel and reduces variance (random forest). Boosting is built sequentially and corrects the errors of earlier models (XGBoost). See [Boosting](#boosting).
</details>

<details><summary>9. A variable has a VIF of 15. What do you do?</summary>

If the goal is only prediction, it may not be a problem. If the coefficients must be interpreted, drop or combine one of the correlated variables, or use Ridge. See [Model selection](#model-secimi).
</details>

<details><summary>10. RAG or fine-tuning?</summary>

RAG if the knowledge changes; fine-tuning if the behaviour or style should change. See [RAG](#rag) and [LLM adaptation](#llm-uyarlama).
</details>

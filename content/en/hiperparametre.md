## Why does this topic exist?

Imagine baking bread. How the flour, water and yeast combine inside the dough is up to the oven; we don't interfere. But we choose the oven's temperature and the baking time before the bread goes in. Choose badly, and even the best dough comes out raw or burnt. In machine learning, the numbers a model learns on its own during training are like the changes inside the dough, and the settings we choose before training are like the oven's temperature. These settings are called **hyperparameters**.

The parameter guide on the [XGBoost, LightGBM and CatBoost](#xgboost) page explained what each setting does and which range to try. This page answers the next question: within those ranges, **how, and with how much effort,** do we find the best setting? Every trial means training a model from scratch; on a large dataset a single trial can take minutes. So the goal is to reach a good setting with as few trials as possible, and to be sure the setting we found is really good.

> **In real life:** an e-commerce company uses a demand forecasting model retrained every night. Once a month, the data scientist re-tunes all hyperparameters with a 100-trial Optuna search; in the daily runs the tuned settings stay fixed and only the number of trees is chosen by early stopping. A report records how many minutes the search took, how many trials were stopped early, and the final model's error on an untouched test week.

**In short:** hyperparameters are the settings we choose before training; this page covers ways to find them with few trials (grid, random and Bayesian search, and Optuna) and how to measure the result honestly.

## Parameters and hyperparameters

A **parameter** is a value the model learns from the data by itself. The coefficients of a linear regression, a decision tree's split points ("is the distance below 6.75 km?") and leaf values, and a neural network's weights are parameters. The training algorithm sets them itself to make the loss function small.

A **hyperparameter** is a value given from outside, before training, that controls the learning process. The penalty λ in Ridge regression, a tree's maximum depth, the learning rate and number of trees in boosting, and the number of clusters k in k-means are hyperparameters. The model can't learn them from the data, because training itself is carried out according to these values.

A simple example: on a synthetic dataset of 200 houses, I fitted a Ridge regression that predicts price from floor area, building age and number of rooms (with standardized features). With λ = 1, training found a floor-area coefficient of 11,781 TL per square metre; with λ = 100 the same coefficient shrank to 6,422 TL. The coefficient (parameter) was found by training each time, but λ (the hyperparameter) decided which value it reached.

We can't choose hyperparameters by looking at the training error: training error always favours the more complex model (deeper tree, smaller penalty). So the choice is made on **validation** data the model hasn't seen, or with [cross-validation](#capraz-dogrulama).

**In short:** the model learns parameters during training, we choose hyperparameters before training; we choose them by the error on validation data, not on training data.

## The four parts of a search

Whatever method we use, every hyperparameter search has the same four parts.

1. **Search space:** the range of values each hyperparameter may take. For example 0.01 to 0.3 for the learning rate, 4 to 256 for the number of leaves.
2. **Objective function:** given a setting, it trains the model and returns the validation error. The search tries to make this number small.
3. **Budget:** how many trials to run, or how many minutes the search may take.
4. **Validation scheme:** whether the error is measured on one validation set or with k-fold cross-validation.

**Why does a log scale matter?** If we search the learning rate between 0.01 and 0.3 on a flat (evenly spaced) scale, 97% of the trials land above 0.019, because 0.01 to 0.019 is only 3% of the whole range. Yet for the learning rate, the difference between 0.01 and 0.02 matters far more than between 0.28 and 0.29: the first doubles the learning speed, the second barely changes it. On a log scale, 0.01 to 0.03, 0.03 to 0.09 and 0.09 to 0.27 get roughly equal numbers of trials. The rule: any setting we think of in **multiples** (learning rate, regularization penalties, number of leaves, minimum leaf size) is searched on a log scale; settings we think of in **differences**, like a ratio (subsample between 0.5 and 1), are searched on a flat scale.

**In short:** every search consists of a search space, an objective function, a budget and a validation scheme; settings that change in multiples should be searched on a log scale.

## Grid search and random search

**Grid search** picks a few values for each hyperparameter and tries every combination. If we choose {0.03, 0.1, 0.3} for the learning rate and {8, 31, 127} for the number of leaves, that is 3 × 3 = 9 trials. It is easy to understand and to run in parallel, but it has two big problems. First, the number of trials grows exponentially with the number of parameters: 5 values for each of 6 parameters means 5⁶ = 15,625 trials. Second, many of the trials are wasted.

**Random search** draws every hyperparameter at random from its range (or distribution) in each trial. Bergstra and Bengio (2012) explained why this works: in most problems only a few hyperparameters really matter, but we don't know in advance which ones. In a 9-trial 3 × 3 grid, the important parameter sees only 3 distinct values, because the same 3 values are repeated for each value of the other parameter. In 9 random trials, the important parameter sees 9 distinct values. Even if the values tried for the unimportant parameter are wasted, three times as much information is gathered about the important one.

The comparison table in the course notes sums up the three methods, Bayesian search included:

| | Grid | Random | Bayesian |
|---|---|---|---|
| Values | By hand | From a distribution | Based on earlier results |
| Many dimensions | Weak | Good | Good |
| Continuous parameters | Weak | Good | Good |
| Parallelization | Easy | Easy | Partial |

Parallelization is "partial" for Bayesian search because each new trial is chosen based on the results of earlier ones: if we start 8 trials at once, all 8 are chosen without knowing how the unfinished ones will turn out. Optuna partly solves this by temporarily counting unfinished trials as if they had turned out badly (constant liar).

Chollet's *Deep Learning with Python* paints the same picture from the deep learning side: the hyperparameter space is mostly made of discrete decisions (how many layers, which activation) and isn't differentiable, so it is searched with gradient-free methods rather than gradients; and in practice random search, the most naive method, is surprisingly often good enough. The book also notes that the tool it found reliably better than random search is the Hyperopt library, which uses TPE; Optuna uses the same method by default.

**In short:** grid search is fine for small searches, but as dimensions grow it both explodes and tries few values of the important parameter; random search tries many more distinct values of the important parameter on the same budget and is usually better with four or more parameters.

## Bayesian optimization and TPE

Random search picks each trial independently of the earlier ones; at trial 30 it is as "blind" as at trial 1. Yet the first trials have told us something: if a learning rate above 0.25 always did badly, looking there again makes little sense. **Bayesian optimization** builds a model from earlier results and chooses the next trial according to it. Think of an oil exploration team: they drill their first few wells spread across the map, then drill more near the wells that struck oil and fewer near the dry ones; but now and then they still drill in a region nobody has looked at.

The definition in the course notes puts this in the language of probability: a **prior** belief about the objective function is formed, it is updated with Bayes' rule as each trial result arrives, and the next point is chosen as the most promising place under the updated belief. The sources describe two different routes here. The classic method in the literature (Bayesian optimization with a **Gaussian process**; Snoek et al., 2012; Shahriari et al., 2016) models the question "what will the error be at this setting?", that is $p(y \mid x)$, and picks the next point with an **acquisition function** (for example expected improvement). **TPE** (Tree-structured Parzen Estimator, Bergstra et al., 2011), Optuna's default, turns the question around: "at which settings did the good trials gather, and at which the bad ones?", that is, it models $p(x \mid y)$. A Gaussian process works very well with a few dozen continuous parameters but slows down as trials pile up and struggles with categorical or conditional parameters; TPE stays fast in such mixed search spaces.

Each TPE step works like this:

1. Sort the trials so far by result and split them into a small **good** part (for example the best 25%) and the **bad** rest.
2. Build a density $l(x)$ from the settings of the good trials and a density $g(x)$ from those of the bad ones. Placing a small bell curve on each trial and averaging them is enough.
3. Draw many candidates around the good trials and pick the one with the largest ratio $l(x)/g(x)$ as the next trial.

$$x_{\text{next}} = \arg\max_{x} \frac{l(x)}{g(x)}, \qquad l(x) = \frac{1}{|\mathcal{I}|}\sum_{i \in \mathcal{I}} \mathcal{N}\big(x;\, x_i,\, \sigma^2\big), \qquad g(x) = \frac{1}{|\mathcal{K}|}\sum_{k \in \mathcal{K}} \mathcal{N}\big(x;\, x_k,\, \sigma^2\big)$$

**Terms:**
- $x$: a candidate setting. The example has one hyperparameter: the learning rate, on a log scale (its $\log_{10}$ value; −1.301 for 0.05).
- $\mathcal{I}$: the set of good trials, $|\mathcal{I}|$ the number of trials in it; $\mathcal{K}$ and $|\mathcal{K}|$ the same for the bad trials. In the example $|\mathcal{I}| = 2$, $|\mathcal{K}| = 6$.
- $x_i$, $x_k$: the settings of past trials.
- $\mathcal{N}(x;\, x_i,\, \sigma^2)$: the height at $x$ of a normal distribution (bell curve) centred at $x_i$ with width $\sigma$. In the example $\sigma = 0.3$ (on the log scale, roughly a factor of two). Optuna sets this width itself from the distance between neighbouring trials.
- $l(x)$: the answer to "how close are the good trials to this setting?"; $g(x)$ the same question for the bad trials.
- $l(x)/g(x)$: large when the candidate resembles the good trials and not the bad ones. Bergstra et al. showed that maximizing this ratio is the same as maximizing expected improvement. A ratio above 1 means the candidate is closer to the good trials, below 1 closer to the bad ones.

**Hand example: the next learning rate.** In a model that forecasts a website's daily visitors, eight learning rates have been tried; validation RMSEs (in thousands of visitors) are: 0.01 → 1.20; 0.02 → 1.10; 0.04 → 1.06; 0.06 → 1.055; 0.1 → 1.08; 0.15 → 1.12; 0.25 → 1.19; 0.3 → 1.24. The best two trials (25%) form the good set: 0.06 and 0.04. The other six are the bad set.

Let's compare three candidates. The candidate 0.05 sits right between the two good trials: their bell curves are about 1.28 and 1.26 high here, averaging $l = 1.273$. The closest bad trials are 0.02 and 0.1, both roughly a factor of two away; the average is $g = 0.326$. The ratio is 3.91. For candidate 0.03, $l = 1.012$, $g = 0.315$, ratio 3.21, because it is a bit further from the good trials and closer to the bad 0.02. For candidate 0.2, $l = 0.19$, $g = 0.735$, ratio 0.26, because it sits between the bad 0.15 and 0.25. TPE runs the next trial at 0.05. Notice this is the midpoint of the two good points: TPE neither repeats the single best point (0.06) exactly nor jumps to a random place.

**Details in Optuna.** Optuna's `TPESampler` makes its first 10 trials at random (`n_startup_trials=10`), because separating good from bad needs some data first. By default it takes the best 10% of trials as the good set, but at most 25 trials. At each step it draws 24 candidates (`n_ei_candidates=24`). The sources differ on this fraction: the original TPE paper suggests a fraction like 15%, and the hyperopt library uses $\lceil 0.25\sqrt{n}\rceil$. In the hand example I used 25% to keep it readable; Optuna's default would count only the single best of eight trials as good. Optuna also models each hyperparameter **separately** by default; if parameters interact (a smaller learning rate needing more trees, for instance), `multivariate=True` asks it to model them jointly.

**In short:** Bayesian optimization learns from earlier trials to pick the next one; TPE does this by comparing the setting densities of good and bad trials and trying the setting that resembles the good ones and not the bad ones.

## Simulation: three methods on the same budget

<!-- sim -->

**How to read the chart:** on the left map, the horizontal axis is the learning rate and the vertical axis the number of leaves, both on log scales. The background colours are each setting's validation error: dark blue is low error, light is high. In a real search this map is unknown; it is drawn here only to see where each method looks. The dots are the settings tried by the chosen method; the colour darkens from yellow to orange the later the trial was made; the pink ring is the best setting found. On the right, the horizontal axis is the number of trials and the vertical axis the best validation error found so far: the dashed grey line is grid, orange is random search, blue is TPE, and the dashed green line is the true optimum. The first tile gives each method's distance from the true optimum multiplied by 1,000; because of small noise this number can dip slightly below zero.

With the default settings (36 trials), grid tries only 6 distinct learning rates and its dots form a regular lattice. Random search tries 36 distinct learning rates. In TPE, the first 10 yellow dots are spread across the map, while the orange dots gather in the dark blue region. Changing the random seed from 1 to 5, TPE found the result closest to the true optimum in all five seeds, but with seed 1 random search and grid reached almost the same place. Lower the budget to 16 and TPE has only 6 "smart" trials left, and with some seeds random search beats it: TPE's advantage shows up in the budget left after the initial random trials.

## Optuna's vocabulary: study, trial, sampler, pruner

In Optuna a search is called a **study** and each attempt in it a **trial**. The objective function receives a `trial` object and asks it for settings:

```python
lr = trial.suggest_float("learning_rate", 0.01, 0.3, log=True)
leaves = trial.suggest_int("num_leaves", 4, 256, log=True)
booster = trial.suggest_categorical("boosting_type", ["gbdt", "dart"])
```

This style is called **define-by-run**: the search space isn't declared in a table up front, it is built while the code runs. Its biggest benefit is **conditional** search spaces. For example, you can choose the model first and ask only for the chosen model's parameters: if the model is "svm", ask for `C` and `gamma`; if it is "rf", ask for `max_depth`. Expressing such a space in grid search is awkward.

A study uses two helpers. The **sampler** picks the next setting: `TPESampler` (default), `RandomSampler`, `GridSampler`, `NSGAIISampler` for multi-objective searches, `CmaEsSampler`, a strong evolutionary method for continuous parameters, and the Gaussian-process-based `GPSampler`. The **pruner** stops trials that are going badly; that is the topic of the next section.

**In short:** in Optuna a search is a study and each attempt a trial; settings are requested with `suggest_*` while the code runs, which makes conditional search spaces easy; the sampler picks the next setting and the pruner stops bad trials.

## Pruning: stopping a bad trial halfway

In models trained step by step, like boosting, it is often clear early on that a trial won't end well. A runner who is last after the first lap has little chance of winning; if the coach pulls them after the first lap, the remaining time can go to another runner. **Pruning** does this: every 25 trees the model reports its validation error to the study (`trial.report`), the pruner compares this intermediate result with earlier trials' results at the same step, and stops the trial if it is bad (`trial.should_prune()`).

Optuna's default pruner is the **MedianPruner**: a trial is stopped if its best intermediate result up to step $t$ is worse than the median of earlier trials' results at the same step. It has two settings. `n_startup_trials` sets how many trials run to completion, unpruned, as a baseline; `n_warmup_steps` sets how many initial steps of each trial can't be pruned. There are other options: `SuccessiveHalvingPruner` and `HyperbandPruner` carry only the best share of trials (a quarter by default) to the next budget rung; `PercentilePruner` uses a chosen percentile instead of the median.

**Experiment: what does pruning gain, and what does it cost?** On a 20,000-row regression dataset I tuned LightGBM over 6 hyperparameters with a 40-trial TPE search; every trial used early stopping (the experiment table and code at the end of the page show the numbers). Without pruning the search took 37 seconds and the best validation RMSE was 1.0535. Adding `MedianPruner(n_warmup_steps=100)` cut the search to 10 seconds and pruned 30 of the 40 trials, but the best validation RMSE worsened to 1.0895, and the test RMSE rose from 1.0492 to 1.0854.

Why? On this data the best settings use a small learning rate and few leaves: these models **start slowly**. At tree 100 their error is still high because they move in small steps; by tree 1,000 they have passed everyone. The median pruner saw them last after the first lap and pulled them from the race. With `n_warmup_steps` raised to 600, 17 trials were pruned, the search took 13.5 seconds, and the validation RMSE came back to 1.0702 and the test RMSE to 1.0564: closer to the unpruned result, but still a little behind.

The fixes from this lesson are: keep the learning rate fixed during the search (then all trials run at the same speed and early comparison is fair); choose `n_warmup_steps` to be at least a third of a trial's typical early-stopping point; try a pruner that raises the budget in rungs, like `SuccessiveHalvingPruner`, which protects slow starters; and always compare a pruned search's result once against a small unpruned search.

**In short:** pruning speeds up the search several times by stopping bad trials halfway, but it can also stop settings that start slowly and finish well; a long warm-up and a fixed learning rate during the search reduce this risk.

## Overfitting the validation set and nested CV

The course notes sum this up in one sentence: the set on which you picked the best score is no longer unbiased; final performance needs an untouched test set. An exam analogy shows why. Suppose 20 students in a class know exactly the same amount, each able to answer 80% of the questions on a 200-question test. What is the top student's score? Not 80. By luck some get a few more questions right and some a few fewer; the top score reflects someone's luckiest day.

I simulated this 20,000 times. On 200 questions a student's score averages 80% with a standard deviation of about 2.8 points. A single student's average score is 80.0%; the best of 5 students averages 83.2%; the best of 20, 85.1%; the best of 100, 86.8%. The best of 100 equal students scores above 85% almost always (98.7%). Replace students with hyperparameter settings and the exam with the validation set: when we run 100 trials and pick the best, its validation score is optimistic about its true performance, and the optimism grows with the number of trials.

Chollet makes the same warning: because we update hyperparameters based on a signal computed on validation data, we are in effect "training" them on the validation data, and at scale they quickly overfit to it.

The effect shows in the experiment too. In the 40-trial searches TPE found the best validation RMSE (1.0535; random search 1.0561), but on the untouched test set the setting chosen by random search was better (1.0472 versus 1.0492). The differences are at noise level; "best on validation" isn't the same as "best on test".

**What to do?** There are two fixes. First, if the data is large enough, a three-way split: training, validation (the search runs on it), and a test set that never takes part in the search. The reported result is only the test score. Second, if the data is small, **nested cross-validation**: an outer k-fold cross-validation, with a separate hyperparameter search inside the training part of each outer fold. The outer fold's test part never takes part in that fold's search. The average of the outer fold scores is an unbiased answer to "how well does this search procedure do on new data?".

```mermaid
flowchart TB
  D[All data] --> O1[Outer fold 1: train 4/5]
  D --> T1[Outer fold 1: test 1/5]
  O1 --> I[Hyperparameter search with inner cross-validation]
  I --> M[Model with the best setting, on outer training data]
  M --> S1[Score on outer test 1/5]
  T1 --> S1
  S1 --> A[Average of 5 outer scores = unbiased estimate]
```

Nested CV is a **measurement** method, not a model selection method: each outer fold may end up with a different best setting. For the final model, the search is run once more on all the data; nested CV tells you the expected performance of that procedure. In the code at the end of the page I ran a 40-trial random search on a small 600-row dataset: the inner search's best CV RMSE was 1.493 and the nested CV RMSE 1.493 ± 0.075. Here the optimism is practically zero, because the search space is small and most of the 40 settings give similar results. That is useful information too: nested CV's job is to measure the gap, not necessarily to find a big one. The gap grows as the search space grows, trials multiply and data shrinks.

**In short:** picking the best of many settings makes its validation score optimistic; final performance should be measured on a test set that never took part in the search, or with nested cross-validation.

## Experiment: grid, random, TPE and pruning side by side

On the same data (20,000 rows, 10 features; the Friedman 1 synthetic regression data with noise standard deviation 1, so no model can get RMSE below 1) and the same 40-trial budget, I compared four searches. Every trial used at most 3,000 trees and 100-tree early stopping. The grid was the first 40 points of a 54-point lattice of 3 learning rates × 3 leaf counts × 3 minimum leaf sizes × 2 λ values.

| Search | Best validation RMSE | Test RMSE | Time | Pruned trials |
|---|---|---|---|---|
| No tuning (LightGBM defaults) | | 1.1228 | | |
| Grid | 1.0626 | 1.0499 | 19.7 s | |
| Random search | 1.0561 | 1.0472 | 31.6 s | |
| TPE | 1.0535 | 1.0492 | 37.0 s | |
| TPE + MedianPruner (warm-up 100) | 1.0895 | 1.0854 | 10.0 s | 30 / 40 |
| TPE + MedianPruner (warm-up 600) | 1.0702 | 1.0564 | 13.5 s | 17 / 40 |

How to read the table: each row is a search method. "Best validation RMSE" is the best value the search itself measured (the one it tried to minimize); "Test RMSE" is the error, on 5,000 rows never used in the search, of a model trained with the setting found; "Time" is the total search time and varies from machine to machine.

Three lessons follow. First, tuning cut the error on this data from 1.1228 to about 1.05; with a noise floor of 1, that is more than half of the reducible error. Second, the differences between grid, random and TPE are small and the ranking changes on the test set; with 40 trials and 6 parameters all three reached a good region. TPE's best value was 1.0561 at trial 10 and 1.0535 at trial 20, and the next 20 trials didn't improve it. Third, pruning made the search 3 to 4 times faster but, with the wrong warm-up, made the result clearly worse.

The best setting TPE found: learning rate 0.025, 6 leaves, leaves of at least 38 observations, subsample 0.875, colsample 0.641, λ 0.007. Optuna's parameter importance estimate (`get_param_importances`, which measures which parameter explains the variance of the result) gave λ 0.42, number of leaves 0.28 and learning rate 0.20 in this search; subsample, colsample and minimum leaf size together stayed at 0.10. That is a good guide for narrowing the search space after a first search: fix the unimportant parameters at a sensible value and focus the search on the important ones.

**In short:** in this experiment tuning lowered the error clearly, the three search methods gave similar results, and pruning was fast but very sensitive to the warm-up length.

## In Python: Optuna in the guide's tuning order

The [parameter guide on the XGBoost page](#xgboost) suggested this order: first fix the learning rate between 0.05 and 0.1 and leave the number of trees to early stopping; then search the tree structure (number of leaves, minimum leaf size), then sampling (subsample, colsample), then regularization; finally lower the learning rate and raise the number of trees accordingly. The code below applies this order in a single Optuna search: the learning rate is fixed at 0.05, the other five parameters are searched, every trial uses early stopping and pruning, and the final model is trained on training and validation data together.

```python
import warnings, numpy as np, optuna, lightgbm as lgb
from sklearn.datasets import make_friedman1
from sklearn.model_selection import train_test_split, KFold, cross_val_score, RandomizedSearchCV
from sklearn.metrics import mean_squared_error
warnings.filterwarnings("ignore"); optuna.logging.set_verbosity(optuna.logging.WARNING)

# Data: 20,000 rows; train / validation / test that never takes part in the search
X, y = make_friedman1(n_samples=20000, n_features=10, noise=1.0, random_state=0)
X_tmp, X_te, y_tmp, y_te = train_test_split(X, y, test_size=0.25, random_state=0)
X_tr, X_va, y_tr, y_va = train_test_split(X_tmp, y_tmp, test_size=0.2, random_state=0)
rmse = lambda a, b: mean_squared_error(a, b) ** 0.5

base = lgb.LGBMRegressor(verbose=-1, random_state=0).fit(X_tr, y_tr)
print("defaults, no tuning   test RMSE", round(rmse(y_te, base.predict(X_te)), 4))

def objective(trial):
    params = dict(
        learning_rate=0.05,                                   # fixed during the search
        num_leaves=trial.suggest_int("num_leaves", 4, 256, log=True),
        min_child_samples=trial.suggest_int("min_child_samples", 5, 200, log=True),
        subsample=trial.suggest_float("subsample", 0.5, 1.0), subsample_freq=1,
        colsample_bytree=trial.suggest_float("colsample_bytree", 0.5, 1.0),
        reg_lambda=trial.suggest_float("reg_lambda", 1e-3, 100, log=True))
    m = lgb.LGBMRegressor(n_estimators=5000, verbose=-1, random_state=0, **params)
    def prune(env):                                           # report the intermediate result every 25 trees
        if env.iteration % 25 == 0:
            trial.report(env.evaluation_result_list[0][2] ** 0.5, env.iteration)
            if trial.should_prune():
                raise optuna.TrialPruned()
    m.fit(X_tr, y_tr, eval_set=[(X_va, y_va)], eval_metric="l2",
          callbacks=[lgb.early_stopping(100, verbose=False), prune])
    trial.set_user_attr("n_trees", m.best_iteration_)         # number of trees chosen by early stopping
    return rmse(y_va, m.predict(X_va))

study = optuna.create_study(direction="minimize",
                            sampler=optuna.samplers.TPESampler(seed=0),
                            pruner=optuna.pruners.MedianPruner(n_startup_trials=10, n_warmup_steps=300))
study.optimize(objective, n_trials=60)
pr = sum(t.state == optuna.trial.TrialState.PRUNED for t in study.trials)
print("best validation RMSE", round(study.best_value, 4), "| pruned", pr, "of", len(study.trials))
print("best params", {k: round(v, 3) if isinstance(v, float) else v for k, v in study.best_params.items()},
      "| trees", study.best_trial.user_attrs["n_trees"])

# Final model: train + validation together; 25% more data, so 25% more trees
n = int(study.best_trial.user_attrs["n_trees"] * 1.25)
final = lgb.LGBMRegressor(n_estimators=n, learning_rate=0.05, subsample_freq=1, verbose=-1, random_state=0,
                          **study.best_params).fit(np.vstack([X_tr, X_va]), np.r_[y_tr, y_va])
print("final model           test RMSE", round(rmse(y_te, final.predict(X_te)), 4))
print("importance", {k: round(v, 2) for k, v in optuna.importance.get_param_importances(study).items()})

# Nested CV: measuring the search itself on a small 600-row dataset
Xs, ys = make_friedman1(n_samples=600, n_features=10, noise=1.0, random_state=1)
dist = {"num_leaves": [4, 8, 16, 31, 63], "min_child_samples": [5, 10, 20, 40, 80],
        "learning_rate": [0.02, 0.05, 0.1, 0.2], "n_estimators": [100, 200, 400, 800],
        "reg_lambda": [0, 0.1, 1, 10]}
search = RandomizedSearchCV(lgb.LGBMRegressor(verbose=-1, random_state=0), dist, n_iter=40,
                            cv=KFold(5, shuffle=True, random_state=0),
                            scoring="neg_root_mean_squared_error", random_state=0)
search.fit(Xs, ys)                                            # inner search: may be optimistic
outer = cross_val_score(search, Xs, ys, cv=KFold(5, shuffle=True, random_state=1),
                        scoring="neg_root_mean_squared_error")  # outer CV: search rerun in every fold
print("inner best CV RMSE", round(-search.best_score_, 3),
      "| nested CV RMSE", round(-outer.mean(), 3), "+/-", round(outer.std(), 3))
```

Output:

```
defaults, no tuning   test RMSE 1.1228
best validation RMSE 1.0605 | pruned 43 of 60
best params {'num_leaves': 5, 'min_child_samples': 5, 'subsample': 0.916, 'colsample_bytree': 0.889, 'reg_lambda': 22.39} | trees 2085
final model           test RMSE 1.0508
importance {'num_leaves': 0.39, 'min_child_samples': 0.31, 'reg_lambda': 0.15, 'subsample': 0.14, 'colsample_bytree': 0.02}
inner best CV RMSE 1.493 | nested CV RMSE 1.493 +/- 0.075
```

This time the learning rate was fixed, so all trials progressed at the same speed and pruning worked more safely: 43 of 60 trials were pruned, yet the final model's test RMSE was 1.0508, very close to the unpruned 40-trial TPE search (1.0492). The setting found uses very small trees (5 leaves) and a strong L2 penalty (λ ≈ 22); early stopping halted at 2,085 trees. Because the signal on this data comes from a smooth function, many small, cautious trees work best. Don't be surprised that the importance estimate differs from the earlier search (number of leaves leads this time): importance depends on the search space and on which parameters were held fixed.

The key points of the code: `log=True` searches parameters that change in multiples on a log scale. `trial.set_user_attr` stores the number of trees found by early stopping with the trial; the final model needs this number. In the final model the training data grew by 25%, so the number of trees was raised by about 25%; this is a common, rough rule, and a more cautious route is to keep the same number of trees or find the average tree count with k-fold CV. For XGBoost and CatBoost the code is the same; only the model class, parameter names and where the intermediate result is read change. Optuna's `optuna-integration` package also offers ready pruning callbacks for these libraries.

## Common problems and how to fix them

**The best setting ends at the edge of the search space.** If the best learning rate came out exactly 0.01 or the best number of leaves exactly 256, the true best is probably outside the range. *Fix:* widen the range in that direction and repeat the search; plot the values tried with `study.trials_dataframe()` and look for piling up at the edge.

**A noisy objective.** If two settings differ by 0.002 on a single validation set, the difference may be luck, and the search chases noise. *Fix:* enlarge the validation set or use k-fold cross-validation (the objective returns the mean over k folds); repeat results with a few different seeds; among very close settings pick the simpler one.

**Overfitting the validation set.** The best of many trials is optimistic. *Fix:* a test set that never takes part in the search, or nested cross-validation; don't raise the number of trials more than needed (in this experiment TPE didn't improve after trial 20).

**Pruning that kills slow starters.** Models with a small learning rate or small trees look bad in their first steps. *Fix:* keep the learning rate fixed during the search, choose a long `n_warmup_steps`, try `SuccessiveHalvingPruner` or `HyperbandPruner`, and compare the result once against an unpruned search.

**Wrong validation for time series and grouped data.** A search with random splits rewards models that know the future; if one customer's rows sit in both training and validation, memorizing models win. *Fix:* use a time-based split (`TimeSeriesSplit`) or a group-based split (`GroupKFold`) inside the objective ([cross-validation](#capraz-dogrulama), [leakage](#leakage)).

**Preprocessing done outside the search.** If scaling, missing-value imputation or target encoding is computed on all the data and then fed to the search, the validation score improves through leakage. *Fix:* put preprocessing and the model together in a `Pipeline`, so it is computed in each fold from that fold's training data only. Preprocessing choices (the imputation method, for instance) can be added to the search as parameters too.

**A search that can't be reproduced.** Running the same code twice can give different best settings. *Fix:* give the sampler a `seed` and fix the model's `random_state`; for long searches store the study in a database (`storage="sqlite:///search.db"`), so that if the search is interrupted it continues where it stopped and past trials aren't lost.

**In short:** the common problems of a search are best values ending at the edge, noise, overfitting the validation set, wrong pruning, wrong splitting and leakage; widening the range, cross-validation, an untouched test set, a long warm-up, the right split method and a Pipeline fix them.

## Test yourself

<details><summary>1. How many trials does a grid need for 4 hyperparameters with 5 values each? On the same budget, how many distinct values does random search try for each parameter?</summary>

$5^4 = 625$ trials. In the grid each parameter sees only 5 distinct values. In 625 random trials each (continuous) parameter sees 625 distinct values.
</details>

<details><summary>2. If we search the learning rate between 0.001 and 1 on a flat scale, roughly what share of trials lands above 0.1? On a log scale?</summary>

Flat: $(1 - 0.1)/(1 - 0.001) \approx 90\%$. On a log scale the range from $10^{-3}$ to $10^{0}$ spans three factors of ten; 0.1 to 1 is one of them, so about 33%.
</details>

<details><summary>3. In TPE one candidate has l(x) = 0.8 and g(x) = 0.2; another has l(x) = 1.5 and g(x) = 1.0. Which does TPE pick?</summary>

The first: its ratio is $0.8/0.2 = 4$, the second's $1.5/1.0 = 1.5$. The second candidate is closer to the good trials but also very close to the bad ones; TPE prefers the candidate that resembles the good trials and not the bad ones.
</details>

<details><summary>4. A search ran 200 trials and the best validation accuracy was 91%. Can this number be reported as the model's accuracy on new data?</summary>

No. It was picked as the best of 200 settings, so it is optimistic. The number to report is the score on a test set that never took part in the search, or the average of the outer folds of nested cross-validation.
</details>

<details><summary>5. In a pruned search the best settings all have a high learning rate, but a small unpruned search found a low learning rate best. What may have happened, and what should you do?</summary>

The low-learning-rate trials started slowly and may have been pruned in their first steps. Fix the learning rate during the search, lengthen `n_warmup_steps` or try another pruner.
</details>

<details><summary>6. On a churn dataset with several rows per customer, Optuna's objective uses random KFold. What is the problem?</summary>

One customer's rows fall into both training and validation folds; the model looks good by memorizing customers, and the search picks settings prone to memorizing (deep trees, little regularization). The objective should split by customer with `GroupKFold`.
</details>

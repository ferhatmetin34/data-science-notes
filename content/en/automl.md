## Why does this topic exist?

Think of a camera's automatic mode. The camera measures the light, sets the focus and picks the shutter speed and aperture itself; most of the time the photo is as good as one taken by someone fiddling with manual settings. But the camera doesn't decide what to photograph, where the frame starts and ends, or what the picture should say. A camera pointed correctly at the wrong thing takes a perfectly exposed but useless photo.

**AutoML** (automated machine learning) is that automatic mode for tabular data. You hand over a ready table and a target column; the tool fills missing values, encodes categorical variables, tries dozens of model types, tunes their hyperparameters, combines the best of them into an ensemble, and gives you a **leaderboard** and a best model. The topics of the previous two pages, [hyperparameter optimization](#hiperparametre) and [stacking](#stacking), are the two main parts inside AutoML.

The sources agree on how far AutoML can go. Molnar's *Interpretable Machine Learning* writes that model training (feature engineering, hyperparameter tuning, model comparison and stacking included) is increasingly automated, but the actual interpretation still needs people; just as websites can be built without knowing HTML yet web developers are still needed, machine learning experts will still be needed. Chollet's *Deep Learning with Python* draws the line more sharply: hyperparameter tuning is a simple search problem and automates easily, but preparing data needs domain knowledge and a clear idea of what you want, so it is hard to automate; engineers' jobs don't vanish, they shift toward crafting loss functions that truly reflect business goals and understanding the model's impact.

> **In real life:** an insurer's analytics team, before starting a new policy renewal model, gives the data to an AutoML tool for 30 minutes. The leaderboard gives a quick sense of the achievable level: best ensemble AUC 0.81, best single model 0.80, regularized logistic regression 0.79. The team decides the gap isn't worth an ensemble that is hard to maintain in production and picks the interpretable logistic model; the AutoML result becomes the basis for that decision.

**In short:** AutoML automates preprocessing, model selection, hyperparameter tuning and ensembling; it can't automate defining the problem or choosing the right data and the right validation scheme.

## What does AutoML automate, and what not?

We can split the steps of a machine learning project into two groups.

| Step | Does AutoML do it? | Note |
|---|---|---|
| Missing-value imputation, categorical encoding | Yes | Varies by tool; most use tree models' native support |
| Choosing the model type | Yes | Linear models, tree ensembles, boosting, sometimes neural networks |
| Hyperparameter tuning | Yes | Random search, Bayesian search or ready-made good settings |
| Building an ensemble | Yes | Stacking or a weighted average |
| Defining the problem and the target | No | "Who will churn?" or "whom should we target?" ([uplift](#uplift)) |
| The right data and features | Partly | It can't create features that need domain knowledge |
| Noticing leakage | No | It uses a leaking column as its strongest feature |
| Validation scheme | Partly | The default is a random split; it doesn't know time or group structure |
| Business metric and decision threshold | No | It doesn't know what an error costs ([cost-sensitive learning](#cost-sensitive)) |

In short, AutoML is very good at searching for the model that does best on a given metric in a given table. It doesn't tell you whether the table is right, whether the metric is right, or whether the result will work the same way in production.

**In short:** we can safely give AutoML the task "find the model with the smallest log loss on this table"; the question "are this table, this target and this metric right?" stays with us.

## How the three tools work

Three popular open-source tools do the same job with different ideas.

**H2O AutoML** (LeDell and Poirier, 2020). It runs on the H2O platform written in Java and is used from Python and R through a client. It tries several model families in a predetermined order: the generalized linear model (GLM), random forest (DRF), extremely randomized trees (XRT), gradient boosting (GBM), XGBoost and deep learning. It starts with well-known default settings, then spends the remaining time on random grid search for these families. Finally it builds two kinds of **Stacked Ensemble**: "AllModels", using every model, and "BestOfFamily", using only the best of each family. By default all models are evaluated with 5-fold cross-validation, and these folds' out-of-fold predictions feed the stacking meta-model. In my experiment it trained 26 models in 60 seconds: 10 GBM, 7 XGBoost, 5 stacked ensembles and one each of GLM, deep learning, XRT and DRF.

A practical note: H2O's newest version on PyPI (3.48.0.1) asked for a license file at startup when I tried it and didn't run. The Apache 2.0 licensed version 3.46.0.12 worked without problems; the H2O results on this page come from that version. Check the license terms of the installed version before using H2O.

**FLAML** (Fast and Lightweight AutoML, Microsoft, Wang et al., 2021). Its core idea is **cost-aware** search. The cost of training a model varies hugely with its settings: 10 trees with 4 leaves train in under a second, 5,000 trees with 1,000 leaves take minutes. FLAML starts the search from cheap settings and moves toward more expensive (bigger, more trees) ones only as the cheap ones show promise; it also picks which model type to spend time on by each type's "estimated cost of the next improvement". The result is reaching a good model fast even on short budgets. By default it returns a single best model and builds no ensemble (it can with `ensemble=True`). In the experiment it tried 8 model types for classification: LightGBM, random forest, CatBoost, XGBoost, extremely randomized trees, depth-limited XGBoost, a linear model trained with SGD and L1-penalized logistic regression.

**AutoGluon-Tabular** (Amazon, Erickson et al., 2020). Its philosophy differs from the other two: instead of spending time on hyperparameter search, it trains many model types with pre-chosen good settings and gets its strength from **multi-layer stacking** and **bagging**. With `best_quality`, every model is trained with k-fold bagging (one copy per fold, out-of-fold predictions, and the average of the k copies at test time). The out-of-fold predictions of the first layer (L1), together with the original features, become inputs to the second-layer (L2) models; this can repeat. At the top, a model called **WeightedEnsemble** combines models with Caruana's greedy ensemble selection.

**In short:** H2O uses a fixed list of models, random search and two stacked ensembles; FLAML finds a single good model with a cost-aware search from cheap to expensive settings; AutoGluon uses good defaults, bagging and multi-layer stacking instead of search.

## Greedy ensemble selection (Caruana's method)

AutoGluon's WeightedEnsemble and many AutoML tools (auto-sklearn, for instance) combine models with a simple method by Caruana et al. (2004). Instead of training a meta-model, a "bag" is filled step by step from the models' out-of-fold predictions:

1. Start with an empty bag.
2. At each step, add the model that, once added, most reduces the validation error of the average of the predictions in the bag. The same model may be added more than once.
3. Stop after a set number of steps and keep the bag with the lowest error. A model's weight is the number of times it appears in the bag divided by the total number of steps.

**Hand example: a bakery's daily bread sales.** Actual sales over five days (hundreds of loaves) are 10, 14, 9, 20 and 16. Three models' out-of-fold predictions: A: 12, 13, 10, 17, 15 (MSE 3.2); B: 9, 16, 8, 22, 18 (MSE 2.8); C: 11, 11, 12, 19, 13 (MSE 5.8).

- **Step 1:** the best model alone is B; bag {B}, MSE 2.8.
- **Step 2:** adding A next to B gives an average of 10.5, 14.5, 9, 19.5, 16.5 and the MSE falls to 0.2. B's over-predictions and A's under-predictions offset each other. Bag {B, A}.
- **Step 3:** every addition raises the error; B raises it least (MSE 0.444). Bag {B, A, B}.
- **Step 4:** adding C gives an average of 10.25, 14, 9.5, 20, 16 and the MSE drops to 0.0625. Bag {B, A, B, C}.

The best of the four steps is the fourth: weights 2/4 for B, 1/4 each for A and C. C, the worst model alone (MSE 5.8), joined the ensemble because its errors run opposite to the others'. This is the same correlation lesson as on the [stacking page](#stacking). The method's advantage over training a meta-model is that the weights are always positive and sum to 1, which makes it stable.

$$\hat y_{\text{ensemble}}(x) = \sum_{m=1}^{M} \frac{c_m}{S}\, \hat f_m(x)$$

**Terms:**
- $M$: number of candidate models; 3 in the example.
- $c_m$: how many times model $m$ is in the bag; 2 for B, 1 each for A and C in the example.
- $S$: total number of items in the bag, i.e. the chosen number of steps; 4 in the example.
- $c_m/S$: model $m$'s weight; between 0 and 1, and the weights sum to 1.
- $\hat f_m(x)$: model $m$'s prediction; out-of-fold predictions are used during selection.

**In short:** greedy ensemble selection adds models one at a time, searching for the average that lowers the validation error most; models that are weak alone but err differently can be selected too.

## Experiment: AutoML tools versus hand-built models

I generated synthetic data for an online course platform: predict whether a user who signed up for a free trial switches to the paid plan within 14 days. There are 20,000 users and a conversion rate of 22.7%. Four categorical features: country (8 values), device, signup source and course category (60 values). Five numeric features: lessons watched, minutes watched, quiz score (20% missing), age (10% missing) and number of active days. 75% of the data is training and 25% (5,000 users) a test set never used in any search. Since I generated the data, I know every user's true purchase probability; the "oracle" prediction using these probabilities shows the ceiling any model can reach. All AutoML tools were set to minimize log loss.

| Model | Test AUC | Test log loss | Time |
|---|---|---|---|
| Oracle (true probabilities, ceiling) | 0.7999 | 0.4260 | |
| Logistic regression (one-hot, imputation, scaling) | 0.7885 | 0.4358 | 0.1 s |
| LightGBM, default settings | 0.7735 | 0.4494 | 0.2 s |
| FLAML (60 s budget) | 0.7875 | 0.4356 | 62 s |
| H2O AutoML (60 s budget, three runs) | 0.7895 to 0.7902 | 0.4335 to 0.4345 | 61 to 62 s |
| AutoGluon `medium_quality` (60 s budget) | 0.7882 | 0.4348 | 10 s |
| AutoGluon `best_quality` (120 s budget) | 0.7897 | 0.4335 | 122 s |

How to read the table: higher AUC and lower log loss are better; the oracle row shows the best achievable value. Time is the tool's total running time and varies by machine.

Four lessons follow. **First**, every AutoML tool came very close to the ceiling: the oracle's log loss is 0.4260, the best AutoML result 0.4335. But a carefully built logistic regression also reached 0.4358. On this data the relationships are fairly smooth, so powerful ensembles have only a small edge over a simple model. In H2O's leaderboard too, the GLM was sixth, right behind five stacked ensembles (CV log loss 0.4344 versus 0.4331).

**Second**, LightGBM with default settings gave the worst result (0.4494). The 60-value course category and the default 31-leaf trees overfit small groups. This is one of AutoML's biggest benefits: it protects us from a bad default choice. The best model FLAML found was CatBoost (learning rate 0.026); LightGBM's best validation log loss stayed at 0.4517.

**Third**, the tools' approaches showed in their running times. AutoGluon `medium_quality` used only 10 of its 60 seconds, trained 10 models and finished; `best_quality` used all 120 seconds and built 18 models in three layers, but the gain was only 0.0013 log loss. H2O, which works against a time budget, gave slightly different results in three runs: time-based budgets aren't exactly reproducible.

**Fourth**, the differences between the tools (0.4335 to 0.4356) are the same size as the luck factor we'll see in the next section. On this data the answer to "which AutoML tool is best?" is "it doesn't matter".

**In short:** in this experiment all three AutoML tools came close to the true ceiling and avoided bad default settings, but a well-built simple model got almost to the same place; here AutoML's value is less "finding the best model" than "quickly showing the achievable level".

## Simulation: the leaderboard's leader

<!-- sim -->

**How to read the chart:** each dot is a model. The horizontal axis is the model's true accuracy, its success on new data; in real life this is unknown. The vertical axis is the model's accuracy on the validation data, the score shown on the leaderboard. The dashed grey line is "validation score equals true value": models above it were lucky, below it unlucky. The orange dot is the leaderboard's leader, and the orange vertical line is the part of its score inflated by luck; the green ring is the truly best model. The tiles show the leader's leaderboard and true accuracy, the inflation between them, the leaderboard rank of the truly best model, and its true gap to the leader.

With the defaults (40 models, 1,000 validation observations, a true spread of 3 points between models), the leader's score is inflated by 1 to 3.4 points (seeds 1 to 6); the truly best model is sometimes first and sometimes 12th. But the leader's true accuracy is usually less than 1 point behind the best model: the leaderboard lifts good models up, it only exaggerates the leader's score. Raising the validation data to 20,000 cuts the inflation to 0.2 points. Raising the number of models to 200 pushes it to 3 points. This is AutoML's version of the "best of equal students" lesson on the [hyperparameter page](#hiperparametre).

## AutoML doesn't notice leakage

AutoML's most dangerous trait is that it uses anything that gives the best score. I added a column to the experiment data: the user's "number of billing page visits". This number is recorded **during and after** the purchase, so it reflects the target: buyers visited 3 times on average, non-buyers 0.4. At prediction time (the start of the trial) this information doesn't exist yet.

With this column AutoGluon raised the test AUC from 0.7882 to 0.9585 and lowered the log loss from 0.4348 to 0.1970: a result far above the ceiling (0.7999), impossible in reality. The tool gave no warning. But it left a trace: by permutation importance this single column scored 0.6957, while the second, lessons watched, scored 0.0194. When one column is 35 times more important than the rest, leakage is the first suspect.

*What to do?* Check whether each feature is truly known at prediction time before giving it to AutoML ([leakage](#leakage)); look at the top few features after AutoML; treat a score that is too good against the ceiling (or clearly better than previous work) as a sign of an error, not a success.

**In short:** AutoML treats every column in the table as legitimate; only we can catch leakage, by looking at feature importance and unrealistic scores.

## How to check AutoML's output

When AutoML gives a result, these are the questions to ask before using it.

1. **How much better is it than a simple model?** Compare it with a regularized logistic or linear regression and with a default boosting model. If the gain is small, the simple model is usually the better choice.
2. **Where does the score come from?** The leaderboard score is on data used for selection and is optimistic; measure on a test set never used in the search.
3. **Is the validation scheme right?** For time series, or data with several rows per customer, use the tool's option to split by time or group (`fold_column` in H2O, `groups` in AutoGluon, `split_type="time"` or `"group"` in FLAML).
4. **Is there leakage?** Look at the most important features; investigate if one feature dominates or the score is unrealistic.
5. **Are the probabilities calibrated?** If decisions rest on probabilities, look at the [calibration](#kalibrasyon) curve; stacked ensembles are sometimes overconfident.
6. **Can it run in production?** Are the model's size, prediction time and dependencies (Java for H2O) suitable for production? AutoGluon's `refit_full` and `distill`, and H2O's single-model leaders, help here.
7. **Can it be explained?** As Molnar stresses, model-agnostic interpretation methods ([permutation importance, PDP and ICE](#feature-importance), [SHAP](#shap-lime)) apply to any model AutoML produces; don't use an ensemble without looking at what it learned.

**In short:** don't use AutoML's result without comparing it with a simple model, measuring it on an untouched test set, checking it for leakage and calibration, and weighing it against production constraints.

## In Python

First the function that generates the experiment's data and the shared preparation. The code also returns every user's true probability, so every model can be compared with the ceiling.

```python
import time, numpy as np, pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.metrics import roc_auc_score, log_loss

def make(n=20000, seed=0):
    """Online course platform: will a trial user switch to the paid plan within 14 days?"""
    r = np.random.default_rng(seed)
    country = r.choice(["TR", "DE", "US", "GB", "IN", "BR", "FR", "NL"], n, p=[.30, .12, .15, .08, .15, .08, .07, .05])
    device = r.choice(["mobile", "desktop", "tablet"], n, p=[.55, .38, .07])
    source = r.choice(["organic", "ads", "referral", "email"], n, p=[.40, .30, .15, .15])
    course = r.choice([f"c{i:02d}" for i in range(60)], n)                 # 60 course categories
    lessons = r.poisson(np.where(device == "desktop", 6, 4)).astype(float)
    minutes = np.round(r.gamma(2.0, 12.0, n) * (1 + 0.15 * lessons), 1)
    quiz = np.clip(r.normal(65, 15, n), 0, 100)
    age = np.clip(r.normal(31, 9, n), 16, 70).round()
    days_active = np.minimum(14, r.poisson(1 + 0.6 * lessons))
    course_eff = dict(zip([f"c{i:02d}" for i in range(60)], r.normal(0, 0.5, 60)))
    logit = (-4.4 + 0.28 * np.log1p(minutes) * np.sqrt(lessons) + 0.02 * (quiz - 65)
             + 0.25 * days_active - 0.012 * days_active ** 2
             + np.select([country == "US", country == "DE", country == "IN"], [0.5, 0.35, -0.6], 0)
             + np.select([source == "referral", source == "ads"], [0.6, -0.3], 0)
             + 0.4 * ((device == "desktop") & (lessons > 5))
             - 0.0006 * (age - 38) ** 2 + np.vectorize(course_eff.get)(course))
    p = 1 / (1 + np.exp(-logit))
    y = r.binomial(1, p)
    df = pd.DataFrame(dict(country=country, device=device, source=source, course=course, lessons=lessons,
                           minutes=minutes, quiz=quiz.round(1), age=age, days_active=days_active))
    df.loc[r.random(n) < 0.20, "quiz"] = np.nan                             # 20% never took a quiz
    df.loc[r.random(n) < 0.10, "age"] = np.nan                              # 10% left age empty
    df["bought"] = y
    return df, p

df, p_true = make()
train, test = train_test_split(df, test_size=0.25, random_state=0, stratify=df.bought)
cat = ["country", "device", "source", "course"]
def report(name, p, sec):
    print(f"{name:28s} AUC {roc_auc_score(test.bought, p):.4f}  log loss {log_loss(test.bought, p):.4f}  time {sec:6.1f} s")
report("oracle (true probabilities)", p_true[test.index], 0)
```

**FLAML.** Categorical columns are converted to the pandas `category` type; FLAML handles them itself according to the model type it uses.

```python
from flaml import AutoML
X, Xt = train.drop(columns="bought"), test.drop(columns="bought")
X[cat], Xt[cat] = X[cat].astype("category"), Xt[cat].astype("category")
automl = AutoML()
t = time.perf_counter()
automl.fit(X, train.bought, task="classification", metric="log_loss", time_budget=60, seed=0, verbose=0)
report("FLAML (60 s)", automl.predict_proba(Xt)[:, 1], time.perf_counter() - t)
print("best learner:", automl.best_estimator, "| val log loss", round(automl.best_loss, 4))
print("best loss per learner:", {k: round(v, 4) for k, v in automl.best_loss_per_estimator.items()})
```

**H2O AutoML.** H2O starts its own Java server and converts the data into its own table format (`H2OFrame`). If the target column isn't converted to a category with `asfactor()`, H2O treats the problem as regression.

```python
import h2o                                    # this page used 3.46.0.12 (Apache 2.0)
from h2o.automl import H2OAutoML
h2o.init(nthreads=-1, max_mem_size="4G")
tr, te = h2o.H2OFrame(train), h2o.H2OFrame(test)
for f in (tr, te):
    f["bought"] = f["bought"].asfactor()      # required for classification
    for c in cat:
        f[c] = f[c].asfactor()
t = time.perf_counter()
aml = H2OAutoML(max_runtime_secs=60, seed=1, sort_metric="logloss", nfolds=5)
aml.train(x=[c for c in train.columns if c != "bought"], y="bought", training_frame=tr)
report("H2O AutoML (60 s)", aml.leader.predict(te).as_data_frame()["p1"].values, time.perf_counter() - t)
lb = aml.leaderboard.as_data_frame()
print("models trained:", len(lb), "| by type:", lb.model_id.str.split("_").str[0].value_counts().to_dict())
print(lb[["model_id", "logloss", "auc"]].head(6).to_string(index=False))
h2o.cluster().shutdown()
```

**AutoGluon.** It takes the raw pandas table as is and recognizes the types itself.

```python
from autogluon.tabular import TabularPredictor
for preset, limit in [("medium_quality", 60), ("best_quality", 120)]:
    t = time.perf_counter()
    pred = TabularPredictor(label="bought", eval_metric="log_loss", path=f"ag_{preset}", verbosity=0).fit(
        train, presets=preset, time_limit=limit)
    report(f"AutoGluon {preset} ({limit} s)", pred.predict_proba(test.drop(columns="bought"))[1].values,
           time.perf_counter() - t)
    lb = pred.leaderboard(test, silent=True)  # score_test: on test; score_val: on the validation used for selection
    print(lb[["model", "score_test", "score_val", "stack_level"]].head(5).round(4).to_string(index=False))
```

The important lines of the output (leaderboards shortened, and the date suffix removed from H2O model names):

```
oracle (true probabilities)  AUC 0.7999  log loss 0.4260  time    0.0 s
FLAML (60 s)                 AUC 0.7875  log loss 0.4356  time   62.8 s
best learner: catboost | val log loss 0.4369
best loss per learner: {'lgbm': 0.4517, 'rf': 0.4641, 'xgboost': 0.4401, 'extra_tree': 0.4637,
                        'xgb_limitdepth': 0.4453, 'sgd': 0.4828, 'catboost': 0.4369, 'lrl1': 0.4847}
H2O AutoML (60 s)            AUC 0.7902  log loss 0.4335  time   62.1 s
models trained: 26 | by type: {'GBM': 10, 'XGBoost': 7, 'StackedEnsemble': 5, 'GLM': 1,
                               'DeepLearning': 1, 'XRT': 1, 'DRF': 1}
                     model_id  logloss      auc
   StackedEnsemble_AllModels_2  0.433146 0.790141
   StackedEnsemble_AllModels_1  0.433283 0.789822
StackedEnsemble_BestOfFamily_3  0.433768 0.789477
StackedEnsemble_BestOfFamily_1  0.433929 0.788924
StackedEnsemble_BestOfFamily_2  0.434001 0.788798
                        GLM_1  0.434447 0.788599
AutoGluon medium_quality (60 s) AUC 0.7882  log loss 0.4348  time   10.2 s
              model  score_test  score_val  stack_level
WeightedEnsemble_L2     -0.4348    -0.4342            2
           CatBoost     -0.4353    -0.4349            1
         LightGBMXT     -0.4365    -0.4401            1
           LightGBM     -0.4410    -0.4426            1
            XGBoost     -0.4437    -0.4400            1
AutoGluon best_quality (120 s) AUC 0.7897  log loss 0.4335  time  122.1 s
               model  score_test  score_val  stack_level
 WeightedEnsemble_L2     -0.4334    -0.4346            2
 WeightedEnsemble_L3     -0.4335    -0.4344            3
   LightGBMXT_BAG_L1     -0.4341    -0.4374            1
CatBoost_r177_BAG_L1     -0.4342    -0.4366            1
     CatBoost_BAG_L2     -0.4343    -0.4360            2
```

Points to notice in the output. AutoGluon reported that it skipped its neural network models (NeuralNetFastAI and NeuralNetTorch) because PyTorch wasn't installed in this environment, so the ensemble consisted of tree models only. AutoGluon writes log loss with a minus sign to fit its "bigger is better" rule; −0.4334 means a log loss of 0.4334. `score_val` is the validation score used for selection, `score_test` the score on the test set never used in the search; their rankings don't always agree. The scores in H2O's leaderboard are 5-fold cross-validation out-of-fold scores, not test scores. FLAML's L1-penalized logistic model (0.4847) did much worse than our logistic regression with one-hot encoding and scaling (0.4358): the same model type can give very different results depending on preprocessing.

## Common problems and how to fix them

**Leaking columns.** AutoML uses a column that mirrors the target as its strongest feature; in the experiment the AUC jumped from 0.79 to 0.96. *Fix:* check features against prediction time, look at feature importance after AutoML, treat unrealistic scores as a sign of error.

**Wrong validation scheme.** The default random split puts the future, or the same customer, on both sides. *Fix:* pass your own folds with `fold_column` in H2O, the `groups` parameter or a time-separated `tuning_data` in AutoGluon, `split_type="time"` or `"group"` in FLAML.

**An optimistic leaderboard.** The leader chosen among many models has an inflated score (1 to 3 points in the simulation). *Fix:* a test set never used in the search; don't treat small differences between tools as meaningful.

**Heavy, slow ensembles.** Settings like `best_quality` produce dozens of bagged copies and several stacking layers; prediction time and memory can be too much for production. *Fix:* collapse bagged copies into a single model with `refit_full()` in AutoGluon or teach the ensemble to a small model with `distill()`; pick the best single model in H2O; use FLAML's single-model default.

**Results that can't be reproduced.** A time budget trains a different number of models depending on the machine's speed at that moment; H2O gave slightly different results in three runs. *Fix:* set a seed, limit by number of models instead of time (`max_models` in H2O), pin library versions, and save the trained model and ship that file to production.

**Dependency and license issues.** H2O needs a Java server, and its newest PyPI version asked for a license when I tried it; installing AutoGluon can change other libraries' versions (while preparing this page it downgraded scikit-learn from 1.10 to 1.9.1). *Fix:* install AutoML in a separate virtual environment, pin versions, and read the license terms of the version you use.

**The wrong metric.** The tool optimizes whatever it is told; optimizing accuracy on imbalanced data, or AUC where probabilities matter, can pick the wrong model. *Fix:* choose the metric by the business decision (log loss for probabilities, AUC or PR-AUC for ranking) and tune the decision threshold separately ([cost-sensitive learning](#cost-sensitive)).

**In short:** AutoML's common problems are leakage, wrong validation, optimistic scores, heavy ensembles, irreproducibility, dependencies and the wrong metric; feature checks, the right split, an untouched test set, shrinking the ensemble, pinned versions and a metric that fits the business decision fix them.

## Test yourself

<details><summary>1. AutoML was given a churn table and the test AUC came out at 0.99; in earlier work the best model reached 0.78. What should be done first?</summary>

Suspect leakage: look at AutoML's feature importance for a dominant column and check whether that column is really known at prediction time. An unrealistic jump is a sign of an error, not a success.
</details>

<details><summary>2. Why does FLAML start its search with small models with few trees?</summary>

Because they are cheap: many settings can be tried in seconds and the promising regions are learned fast. Expensive (big, many-tree) settings are reached only as the cheap ones do well, so no time is wasted even on a short budget.
</details>

<details><summary>3. In greedy ensemble selection the bag ended as {A, B, A, C, A}. What are the models' weights?</summary>

3 of the 5 items are A, 1 is B, 1 is C: weights A 0.6, B 0.2, C 0.2.
</details>

<details><summary>4. The top model in an H2O leaderboard has log loss 0.433. Can this number be reported as the model's log loss on new data?</summary>

No. It is an out-of-fold cross-validation score that was used to pick the best of 26 models; it is optimistic. The number to report is the score on a test set never used in the search.
</details>

<details><summary>5. Data for a monthly sales forecast is to be given to AutoGluon. What can go wrong with default settings, and how is it fixed?</summary>

AutoGluon splits rows at random by default; models predict the past using information from future months and the validation score is optimistic. Provide a time-separated validation set (`tuning_data`), compute lagged features only from the past, and measure the result with a [time series backtest](#ts-backtest).
</details>

<details><summary>6. In the experiment, logistic regression came very close to the AutoML tools. Which should go to production?</summary>

There is no single right answer, but if the gap is around 0.002 log loss (the same size as the luck factor), logistic regression is usually the better choice: fast, small, interpretable, easy to maintain and with few dependencies. AutoML's result shows that a more complex model gains almost nothing on this data.
</details>

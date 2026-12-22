# Reproducibility, versioning and experiment tracking (MLflow)

**Reproducibility** means being able to get the same model and the same result again from the same data, code and settings. It sounds simple, but in practice it is what gets lost most often: most teams cannot answer "last month we got 0.86 AUC, now the same notebook gives 0.83, what changed?".

> **In real life:** Think of a cake recipe. A recipe that says "some flour, sugar by eye, bake until done" cannot produce the same cake twice. Written as "250 g flour, 120 g sugar, 35 minutes at 180 degrees, this oven model", anyone bakes the same cake. Reproducibility is writing down the model's recipe gram by gram.

## 1. Why does it matter so much?

The most important reason: **if you can't reproduce the old model, you can't tell whether the new model is better.** The new model may look 1% better; but does that gap come from the model, from the data being updated, from a different library version, or from luck? If you can't rerun the old model under the same conditions, you can't answer any of these questions.

Other reasons:
- **Audit:** being able to answer "which model and which data made this decision?" when a loan is rejected (see [Governance](#governance)).
- **Debugging:** reproducing the same model locally to investigate a problem in production.
- **Teamwork:** being able to get a colleague's result on your own machine.

## 2. What changes the result?

| stage | problem | fix |
|---|---|---|
| data collection | tables get updated; SQL returns rows in a different order each time | a snapshot or a time-stamped query; `ORDER BY` |
| feature computation | random filling; parameters learned from data (e.g. a median) | version the code, store learned parameters, seeds |
| training | random initialization; column order; non-deterministic GPU operations | seeds, a stored column list and hyperparameters |
| environment | different library versions, a different operating system | pinned versions (`requirements.txt` / lock file), Docker |
| deployment | a different language or version; a variable missing in production | containers, the same language, saving the feature list with the model |

**Worked example (order effect):** A table has 10 rows and the training set is taken with `LIMIT 8`. Without `ORDER BY`, the database may return rows in a different order each time; sometimes rows 1–8 end up in training, sometimes rows 3–10. On a small dataset this easily moves AUC by a few points. The fix is one line: `ORDER BY customer_id`.

**Recording the stack:** not only library versions but the whole setup should be recorded: Python version, operating system image, GPU driver, database version, the feature list and its order. The easiest way is to keep the model together with a Docker image (see [Docker](#docker)).

## 3. Data versioning: snapshots and their limits

To reproduce a model you need exactly the data it was trained on. The options:

| method | how | pro | con |
|---|---|---|---|
| full copy (snapshot) | write the training data to a separate file | simple | expensive for big data |
| time-stamped query | query "data as of 2026-12-01 00:00" | no copy | the source table must keep history |
| table time travel | a Delta / Iceberg version number | no copy, fast | old versions are kept only for a while |
| DVC / lakeFS | keep file hashes in Git | integrates with Git | an extra tool |

There are two important limits:

- **Big data:** copying a 50 TB table for every training run isn't possible. Then a version number or a timestamp is recorded instead of a copy.
- **KVKK / GDPR:** if a customer asks for their data to be deleted, it must also be deleted from old snapshots that contain it. So "keep everything forever" clashes with "the right to erasure". The practical fix: keep snapshots for a limited time, tokenize personal data, and accept that after an erasure request the model can no longer be reproduced exactly (see [Governance](#governance)).

<!-- fig:runcard -->

## 4. Experiment tracking and MLflow

A data scientist runs dozens of experiments a week. Writing them into a spreadsheet by hand is error-prone and always incomplete. **Experiment tracking** tools record every run's parameters, metrics and outputs automatically.

**MLflow** has four parts:

| part | what it does |
|---|---|
| Tracking | records parameters, metrics, artifacts and code version for every run; you compare them in the UI |
| Models | packages the model in a standard format (which library, which input schema) |
| Model Registry | gives models versions and stages: `staging`, `production`, `archived` |
| Projects | describes code and its environment as a rerunnable package |

```python
import mlflow, mlflow.sklearn
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score

mlflow.set_experiment("churn")
params = {"max_depth": 6, "learning_rate": 0.05, "random_state": 42}

with mlflow.start_run(run_name="hgb-depth6"):
    mlflow.log_params(params)
    mlflow.log_param("data_snapshot", "2026-12-01")         # the data version
    mlflow.log_param("features", ",".join(FEATURES))          # column list and order
    model = HistGradientBoostingClassifier(**params).fit(X_tr[FEATURES], y_tr)
    auc = roc_auc_score(y_va, model.predict_proba(X_va[FEATURES])[:, 1])
    mlflow.log_metric("val_auc", auc)
    mlflow.sklearn.log_model(model, "model",
                             registered_model_name="churn-model")   # a new version in the registry
```

MLflow also records the git commit and library versions (`conda.yaml` / `requirements.txt`) automatically.

## 5. Is the difference real? Comparing runs

The most common mistake when comparing two models is looking at the result of a single run. The same model gives a different AUC just by changing the seed, because the train/validation split and the model's starting point are random.

**Worked example:** Model A is run with 5 different seeds: AUCs 0.852 / 0.846 / 0.858 / 0.849 / 0.855. The mean is 0.852 and the gap between the smallest and largest is 0.012. Now model B scores 0.856 in a single run. Is B better than A by 0.004? No, we can't say: A's own wobble is already 0.012.

The right way:
1. Run both models with **the same seeds**, that is, the same train/validation splits (a **paired comparison**).
2. Compute the difference for each seed: B − A.
3. Look at the mean of the differences and its confidence interval (see [Confidence intervals](#guven-araligi)).

Let the differences over 5 seeds be +0.003, +0.005, +0.002, +0.006, +0.004. Mean +0.004, standard deviation ≈ 0.0016, standard error 0.0016 / √5 ≈ 0.0007. 95% confidence interval: 0.004 ± 2.78 × 0.0007 ≈ **[+0.002, +0.006]**. The whole interval is above zero: B really is better, by a small margin. Whether that margin matters for the business is a separate question.

Why does a paired comparison work? A hard validation split pulls both models down together, and an easy split lifts both up. Looking at the difference cancels this shared noise and shows the model's real effect.

<!-- sim:seedlab -->

See [Model comparison](#model-karsilastirma) and [Multiple testing](#coklu-test): if you try a hundred different models, some will come out "significant" purely by luck.

## 6. Model registry

The registry is the single correct answer to "which model is live?". Each version sits next to the run it came from, its metrics, its data and its code.

| version | stage | val AUC | data | note |
|---|---|---|---|---|
| 7 | archived | 0.846 | 2026-09-01 | |
| 8 | production | 0.852 | 2026-11-01 | live |
| 9 | staging | 0.856 | 2026-12-01 | +0.004 [+0.002, +0.006] over 5 seeds, waiting for canary |

Going live happens from the registry; if the new version causes trouble, moving the `production` label back to 8 is a single step.

## 7. Problems: how to detect and fix them

**1. An old result can't be reproduced.**
- *Detect:* the same notebook gives a different result.
- *Fix:* record the run's identity card (code, data, environment, parameters, seed).
- *Example:* the source table had been updated with new rows; with a time-stamped query the old result was reproduced exactly.

**2. An "improvement" that is just luck.**
- *Detect:* the new model is no better than the old one in production.
- *Fix:* several seeds, a paired comparison, a confidence interval; confirm live with canary.
- *Example:* a model that looked +0.006 in one run came out +0.001 [−0.002, +0.004] over 10 seeds and wasn't put live.

**3. Environment differences.**
- *Detect:* a version warning when loading the model; predictions differ slightly.
- *Fix:* a lock file, a Docker image, saving the model with the environment it was trained in.
- *Example:* a pandas upgrade had changed the order in which a category was encoded; pinning the image made the problem go away.

**4. Mixed-up feature order.**
- *Detect:* the model raises no error but the predictions make no sense.
- *Fix:* save the feature list with the model and order inputs by it at prediction time; use a pipeline.
- *Example:* in production the `age` and `income` columns had swapped places; the model was reading income as age.

## 8. Common mistakes

- **Fixing the seed and calling it reproducible.** If data and environment change, the seed alone isn't enough.
- **Choosing a model from a single run.** Differences smaller than the seed noise mean nothing.
- **Writing experiments down later from memory.** Logging has to be automatic and happen at run time.
- **Keeping everything forever.** Snapshots with personal data clash with the right to erasure; set a retention period.
- **Putting model files in Git.** Large binary files belong in a registry or an artifact store.

## Test yourself

<details><summary>1. Across seeds, model A's AUC moves between 0.846 and 0.858. Model B scored 0.005 above A's mean in a single run. Should you switch to B?</summary>

Not yet. The 0.005 gap from one run is smaller than A's own seed wobble (0.012). Both models must be run several times with the same seeds, and you look at the confidence interval of the differences.
</details>

<details><summary>2. Over 4 paired seeds the B − A differences are +0.002, +0.004, +0.003, +0.003. What are the mean and the approximate 95% confidence interval? (For n − 1 = 3, t ≈ 3.18)</summary>

Mean 0.003. Standard deviation ≈ 0.00082, standard error 0.00082 / 2 ≈ 0.00041. Interval 0.003 ± 3.18 × 0.00041 ≈ [+0.0017, +0.0043]. It doesn't contain zero, so B is consistently better.
</details>

<details><summary>3. To make a model trained on a 50 TB table reproducible, do you have to copy the table?</summary>

No. Recording a "data address" such as a Delta/Iceberg version number or a time-stamped query is enough. The source table must keep that version for a while. If there is personal data, the retention period is limited by KVKK/GDPR rules.
</details>

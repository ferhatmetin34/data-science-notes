# What MLOps is, the ML lifecycle

Training a model in a notebook is the easy part. The hard part is putting that model live, making sure it works correctly for months, noticing when it breaks, and replacing it safely with a new one. **MLOps** (Machine Learning Operations) is the set of practices, tools and roles needed to put ML models into production reliably, ship them and keep them running.

> **In real life:** Think of a restaurant developing a new recipe. The chef making one great plate in the kitchen (the notebook) is not enough. The recipe has to be written down (versioning), every cook has to hit the same taste (reproducibility), the taste has to be checked when the supplier changes (monitoring), and if customers complain you must be able to go back to the old recipe (rollback). MLOps is ML's kitchen discipline.

## 1. Why classic software practices aren't enough

In classic software, if the code doesn't change, the program behaves the same. In ML it's different: behaviour is set by **code + data + model** together.

| | classic software (DevOps) | ML (MLOps) |
|---|---|---|
| what you version | code | code + data + model + parameters |
| when it breaks | when the code changes | even with the same code, when the world changes |
| how it breaks | throws errors, crashes | **silently** makes wrong predictions |
| testing | unit, integration | these + data tests + a model quality threshold |
| what goes live | the application | the application + the whole feature pipeline |

The last row matters: not just the model file goes live. Raw data arrives in production and has to pass through **all the transformations** from training (filling missing values, encoding, scaling) in exactly the same way. See [ML system architecture](#ml-sistem).

In an ML system the model code is a small box; the data collection, feature computation, configuration, monitoring and serving infrastructure around it is much bigger. If that surrounding is messy, the system piles up **technical debt**: scripts taped together, pipelines nobody dares to touch, not knowing which data went into which model.

## 2. The ML lifecycle

<!-- fig:mlstages -->

Each step's question and output:

| step | question | output |
|---|---|---|
| problem | Which decision are we improving, how will we measure success? | business metric, success threshold |
| data | Which data, how much, what quality? | a versioned dataset |
| experiment | Which features and model work? | logged experiments ([Reproducibility](#reproducibility)) |
| validation | Is it good and fair enough to go live? | a quality gate report |
| deployment | How, and to whom, is it safely released? | a version in the registry, canary ([Deployment](#deployment)) |
| monitoring | Is it still working correctly? | drift and performance alerts ([Monitoring](#izleme)) |

## 3. Roles

| role | what they do |
|---|---|
| data scientist | frames the problem, develops features and models, evaluates experiments |
| ML engineer | turns the model into production code, pipelines and services |
| data engineer | collects and cleans data, feeds feature tables |
| MLOps / platform engineer | builds the training, registry, deployment and monitoring infrastructure |
| business owner (product owner) | sets the goal, the metric and the "good enough" threshold |

In small teams one person covers many of these roles; what matters isn't the head count but that each of these jobs is somebody's responsibility.

## 4. Maturity levels

Teams usually pass through three levels of MLOps:

| level | how it works | when it is enough |
|---|---|---|
| **0: manual** | train in a notebook, put the file live by email or by copying it by hand | the first model, the trial phase |
| **1: automated training pipeline** | training is a pipeline; it runs on a schedule, and a model that passes the quality gate goes to the registry | when models are refreshed regularly |
| **2: CI/CD + monitoring-triggered** | code changes run tests and the pipeline automatically; monitoring triggers training when it sees drift | many models, a fast-changing world |

**Worked example:** A churn model goes live at 90% accuracy, and as customer behaviour changes it loses 0.3 points a week. The business floor is 85%.

- Dropping from 90% to 85%: 5 / 0.3 ≈ **17 weeks**.
- At level 0 the team retrains in week 20 and putting it live takes 4 weeks: between weeks 17 and 24 the model runs below the floor for about **7 weeks**. In week 24 it is back at 90%, but with no further retrain planned it ends the year at 90 − 0.3 × 28 = **81.6%**.
- At level 1 the model is refreshed every 4 weeks, so it loses at most 4 × 0.3 = 1.2 points and never drops below 88.8%.

Setting up levels 1 and 2 takes effort, but it turns each retrain from 60 hours of manual work into a 1–2 hour check.

<!-- sim:mlloop -->

The lesson from the simulation: in a fast-changing world a level 0 model spends much of the year below the acceptable floor, and nobody notices. But if the world changes slowly and there is a single model, building level 2 infrastructure may be a needless investment. The right level depends on how many models there are and how fast the world changes.

## 5. MLOps tools

| need | example tools |
|---|---|
| experiment tracking, registry | MLflow, Weights & Biases, Neptune |
| data versioning | DVC, lakeFS, Delta / Iceberg time travel |
| pipelines / orchestration | Airflow, Kubeflow Pipelines, Prefect, Dagster |
| feature store | Feast, Tecton |
| model serving | FastAPI, BentoML, KServe, Seldon, SageMaker, Vertex AI |
| monitoring | Evidently, WhyLabs, Arize, Prometheus + Grafana |
| all-in-one (cloud) | SageMaker, Vertex AI, Azure ML, Databricks |

Tool choice comes second. The process has to settle first: "every model goes out through the registry, every experiment is logged, every live model is monitored." Once these rules are clear, tools can be swapped later.

## 6. Problems: how to detect and fix them

**1. "It worked on my machine."**
- *Detect:* the same code gives different results on another machine or in production.
- *Fix:* pinned library versions, Docker, seeds; see [Reproducibility](#reproducibility).
- *Example:* the scikit-learn version in production was different, and the saved model loaded with a warning and produced different predictions. The versions were pinned in the requirements file.

**2. Silent decay.**
- *Detect:* no errors at all, but the business metric (e.g. campaign conversion) has been falling for months.
- *Fix:* monitor model performance and the input distribution; see [Monitoring](#izleme).
- *Example:* a credit model hadn't been retrained for 8 months; when interest rates changed, the applicant profile shifted and the quality of approval decisions dropped.

**3. Not knowing which model is live.**
- *Detect:* nobody can answer "which data was the live model trained on?".
- *Fix:* a model registry; data, code and parameter details for every live model.
- *Example:* in an audit, someone asked which model version made a credit decision; thanks to the registry it was answered in 5 minutes.

**4. Copying from notebook to production by hand.**
- *Detect:* production code and the notebook differ; feature calculations don't match.
- *Fix:* turn feature and training code into a package/module and use the same one in experiments and production.
- *Example:* missing age was filled with the median in the notebook and with 0 in production; predictions had drifted towards young customers.

**5. Unable to roll back.**
- *Detect:* when the new model causes trouble, the old model's file or environment is gone.
- *Fix:* keep previous versions in the registry, one-command rollback, gradual release with canary.
- *Example:* a new recommendation model cut clicks by 12%; it was caught in canary and rolled back to the old version in 10 minutes.

## 7. In Python: a small training pipeline and a quality gate

Keeping feature preparation and the model inside one scikit-learn `Pipeline` guarantees that the same transformations go live. The quality gate accepts the new model only if it is no worse than the current one.

```python
import json, joblib
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score

NUM, CAT = ["age", "tenure_months", "monthly_spend"], ["city", "plan"]

def build_pipeline():
    pre = ColumnTransformer([
        ("num", Pipeline([("imp", SimpleImputer(strategy="median")),
                          ("sc", StandardScaler())]), NUM),
        ("cat", OneHotEncoder(handle_unknown="ignore"), CAT),
    ])
    return Pipeline([("pre", pre),
                     ("model", HistGradientBoostingClassifier(random_state=42))])

def train_and_gate(train, valid, current_auc, min_gain=0.0):
    pipe = build_pipeline().fit(train[NUM + CAT], train["churn"])
    auc = roc_auc_score(valid["churn"], pipe.predict_proba(valid[NUM + CAT])[:, 1])
    passed = auc >= current_auc + min_gain
    report = {"new_auc": round(auc, 4), "current_auc": current_auc, "passed": passed}
    if passed:
        joblib.dump(pipe, "model.joblib")        # transformations + model in one file
    print(json.dumps(report))
    return passed
```

## 8. Common mistakes

- **Thinking MLOps means installing tools.** If process and responsibilities aren't clear, even the best tool won't help.
- **Putting only the model file live.** Preprocessing steps must go live too; otherwise you get training-serving skew.
- **Treating the project as done once it is live.** In ML the real work starts after going live.
- **Moving everything to level 2 from day one.** Heavy infrastructure for a single trial model eats time without creating value.
- **Forgetting the business metric.** If AUC goes up while campaign revenue goes down, the model is optimizing the wrong thing.

## Test yourself

<details><summary>1. A model went live at 92% accuracy and loses 0.4 points a week. The floor is 86%. After how many weeks does it drop below the floor?</summary>

The margin is 92 − 86 = 6 points. 6 / 0.4 = **15 weeks**. So retraining must happen at least every 15 weeks; more often once the time to go live is taken into account.
</details>

<details><summary>2. What is the most important difference between DevOps and MLOps?</summary>

In classic software only the code sets the behaviour; if the code doesn't change, behaviour stays the same. In ML, code + data + model set it together, and as the world changes the model gets worse even if the code stays the same. That is why MLOps also versions data and models, monitors continuously and turns retraining into a process.
</details>

<details><summary>3. A team has a single model that produces batch scores once a month, and the world changes slowly. Should it build level 2 infrastructure?</summary>

Most likely not. Level 1 (an automated, scheduled training pipeline, a quality gate and a registry) is enough. The setup cost of level 2 pays off when there are many models or a fast-changing environment. Still, simple performance monitoring belongs at every level.
</details>

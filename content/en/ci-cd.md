## Why does this topic matter?

Picture a data team: someone makes a small change to a dbt model, tries it on their own machine and pushes it straight to production. The next morning the revenue report is empty. Or an ML engineer copies a new model to a server by hand; nobody realises the wrong file was copied until customer complaints come in.

**CI/CD** is the process that automatically tests code changes and releases them safely:

- **CI (Continuous Integration):** every change is automatically built and tested before it's merged into the main code.
- **CD (Continuous Delivery / Deployment):** code that passes the tests is automatically released to environments (staging, production). With *delivery*, the last step happens with a human approval; with *deployment*, that step is automatic too.

**DataOps** applies the same ideas to data pipelines: SQL and dbt models, data quality tests, Airflow DAGs and infrastructure code are also tested, reviewed and released automatically.

> **In real life:** Before take-off, a pilot goes through a long checklist: fuel, flaps, engines, cabin pressure. The check is done the same way on every flight, every time, because relying on human memory is dangerous. CI is the code's "pre-flight checklist". Canary is like a new aircraft model flying test flights without passengers first, then a few flights with a small number of passengers, and joining the whole fleet only if nothing goes wrong.

## 1. CI: automatic checks on every change

A developer writes code on a branch and opens a **pull request**. The CI system runs automatically:

| check | what it catches |
|---|---|
| **lint and format** (ruff, black, sqlfluff) | typos, inconsistent style, unused variables |
| **unit tests** (pytest) | functions returning wrong results |
| **dbt build** (on small sample data) | SQL errors, broken model dependencies, failing data tests |
| **terraform plan** | unexpected deletions in infrastructure (see [Terraform](#terraform)) |
| **building the Docker image** | dependency and installation errors (see [Docker](#docker)) |
| **model tests** | a new model's metric falling below the threshold, prediction time growing |

If every check passes and a teammate approves the code, the change is merged into the main branch.

**By hand: when should a bug be caught?** The cost of fixing a bug grows with the stage where it's caught. A rough estimate: a bug caught in CI is fixed in 10 minutes. One caught in staging takes 1 hour (investigating the environment, redeploying). One caught in production takes 1 day (noticing the incident, the root cause, the fix, reprocessing broken data, explaining to users). For a team with 20 bugs a month, catching all of them in CI costs 20 × 10 min ≈ **3.3 hours**; catching all of them in production costs 20 working days.

## 2. A CI pipeline with GitHub Actions

**GitHub Actions** is a CI/CD system defined by a YAML file inside the repository. Similar tools: GitLab CI, Jenkins, CircleCI, Azure DevOps.

```yaml
# .github/workflows/ci.yml
name: ci
on:
  pull_request:                  # run on every pull request
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.12" }
      - run: pip install -r requirements.txt
      - run: ruff check .                                   # lint
      - run: pytest -q                                      # unit tests
      - run: dbt build --target ci --select state:modified+ # only changed models and those that depend on them
        env:
          DBT_PASSWORD: ${{ secrets.CI_DB_PASSWORD }}       # the password is a secret, not in code

  deploy-staging:
    needs: test                   # run if test succeeded
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: staging
    steps:
      - uses: actions/checkout@v4
      - run: ./deploy.sh staging
```

- `on`: which events trigger it (pull request, push to main, a schedule).
- `jobs`: jobs that run in parallel or in sequence (`needs`).
- `secrets`: passwords and keys are stored encrypted, not in the repository.
- `environment`: environment-specific rules, such as requiring approval to deploy to production.

`dbt build --select state:modified+` is an important DataOps technique: instead of all 500 models, it tests only **the changed models and those that depend on them** (see [dbt](#dbt)). CI then finishes in a few minutes instead of 40.

## 3. Environments: dev, staging, prod

| environment | for whom | data |
|---|---|---|
| **dev** | developers' experiments | small, sample or masked data |
| **staging** | the final rehearsal before production | as close to production as possible; often a masked copy |
| **prod** | real users and reports | real data |

Rules:

- Environments are built with **the same code** and the same infrastructure definitions (see [Terraform](#terraform) modules); only the variables differ.
- No **manual** changes in production; everything goes through the CI/CD pipeline.
- Real personal data isn't copied to dev; it's masked, or synthetic data is used (see [Governance](#governance)).
- To test data pipelines on a copy of production data, you can use **zero-copy clones** (Snowflake, Databricks) or lakehouse branches: the copy appears instantly with almost no extra storage cost.

<!-- fig:cicdflow -->

## 4. Release strategies

Tests can't catch everything. Some problems only show up with real traffic. So **how** a new version is released matters too.

| strategy | how | rolling back | cost |
|---|---|---|---|
| **all at once (in-place / recreate)** | the old version is stopped, the new one installed | reinstalling the old version: minutes | a short outage; a bug hits everyone |
| **rolling** | machines are updated one after another | undoing them one by one | two versions run side by side briefly |
| **blue-green** | a new (green) environment is built next to the old (blue) one; traffic switches to green in one move | switching traffic back to blue: seconds | the cost of two full environments for a while |
| **canary** | the new version first gets a small slice of traffic (say 5%); if all is well, the share grows step by step | turning the canary off: seconds | more complex traffic management and monitoring |
| **shadow** | the new version gets a copy of real traffic, but its answers don't reach users | not needed | double compute cost; a great fit for ML models |

**Worked example:** 1,000 requests arrive a minute, and the old version's error rate is 0.5%. The new version has a bug and 20% of its requests fail. An automatic check looks every 5 minutes. The number of extra failed requests caused by the new version (the extra failure chance per request is 0.20 − 0.005 = 0.195):

- **All at once:** the problem is noticed at minute 5, and reinstalling the old version takes 15 more minutes: 20 minutes × 1,000 × 0.195 = **3,900 requests**.
- **Blue-green:** noticed at minute 5, and traffic switches back instantly: 5 × 1,000 × 0.195 = **975 requests**.
- **Canary (5%):** for 5 minutes only 5% of traffic is on the new version: 5 × 50 × 0.195 ≈ **49 requests**.

The same bug affects anywhere from 49 to 3,900 users depending on the strategy.

<!-- sim:canarylab -->

## 5. CI/CD for ML models

In ML systems, code isn't the only thing to test; **data** and **models** change too.

- **Data tests:** the training data's schema, empty shares, distribution (see [Data quality](#data-quality)).
- **Model validation:** the new model must not be worse than the current one on a **fixed test set**. For example, "AUC may drop by at most 0.005, and p95 prediction time must stay under 50 ms".
- **Behavioural tests:** expected directional relationships, like "a customer's credit score shouldn't fall when their salary rises"; correct predictions on specific critical examples.
- **Shadow and canary:** the new model first runs in the shadow on a copy of real traffic, its predictions compared with the old one's; then it's released through a small canary.
- **Continuous training (CT):** the model is automatically retrained on new data and passes through the same CI/CD gates. More on the [MLOps](#mlops) page.

## Where does this show up in ML and data engineering?

| topic | where it is used |
|---|---|
| dbt tests in CI | testing changed SQL models before production |
| model validation in CI | not releasing a new model until it passes metric thresholds |
| staging environment | trying a new feature pipeline on realistic data |
| canary | offering a new model to 5% of users first |
| shadow deployment | comparing a new model's predictions with the old one's without affecting users |
| automatic rollback | going back to the old model when live error rates or latency rise |
| secret management | keeping database and API passwords in CI secrets, not in code |

## Problems: how to detect them and how to fix them

**1. Slow CI.**
- *Detect:* every pull request's tests take 45 minutes; developers start skipping them.
- *Fix:* test only what changed (`state:modified+`); cache dependencies; run jobs in parallel; run heavy tests nightly.
- *Example:* all 600 dbt models ran every time (40 minutes). Selecting only the changed models and their dependents brought it down to 4 minutes on average.

**2. Tests that fail now and then (flaky tests).**
- *Detect:* the same code passes once and fails the next time; the team gets used to pressing "re-run".
- *Fix:* fix randomness (seeds); isolate tests that depend on time and external services; flag flaky tests and fix them rather than ignoring them.
- *Example:* a test depended on "today's date" and failed at the end of each month. It was fixed by giving it a fixed date.

**3. Differences between environments.**
- *Detect:* "it worked in staging, it broke in prod".
- *Fix:* build environments with the same Terraform modules and the same Docker images; reduce configuration differences to variables and list them.
- *Example:* staging had Python 3.11 and prod had 3.9; a library version wouldn't install in prod. Both environments switched to the same Docker image.

**4. Manual interventions in production.**
- *Detect:* the code or a table in production doesn't match what's in Git.
- *Fix:* give production write access only to the CI/CD service account; make urgent fixes (hotfixes) through a fast pull request too.
- *Example:* an analyst had changed a view directly in production; the next dbt run wiped the change and the report broke.

**5. Rollback that doesn't work.**
- *Detect:* when a rollback is attempted, the old version won't install, or the database schema no longer fits the old code.
- *Fix:* rehearse rollbacks regularly; make database changes backwards compatible (add the new column first, have the code support both versions, delete the old column last); keep old models and images.
- *Example:* the new version had deleted a column; after rolling back, the old code couldn't find it. From then on, schema changes were done in two steps.

## In Python

**A model validation test that runs in CI (pytest):**

```python
# tests/test_model.py
import joblib, json
from sklearn.metrics import roc_auc_score
import pandas as pd

def test_new_model_not_worse_than_old():
    test = pd.read_parquet("data/fixed_test_set.parquet")        # the same test set every time
    X, y = test.drop(columns="churn"), test["churn"]
    new = joblib.load("artifacts/model.pkl")
    old_auc = json.load(open("artifacts/prod_metrics.json"))["auc"]

    new_auc = roc_auc_score(y, new.predict_proba(X)[:, 1])
    assert new_auc >= old_auc - 0.005, f"AUC dropped: {old_auc:.3f} -> {new_auc:.3f}"

def test_directional_behaviour():
    new = joblib.load("artifacts/model.pkl")
    customer = pd.DataFrame([{"tenure_months": 12, "monthly_spend": 300, "support_calls": 1}])
    more_complaints = customer.assign(support_calls=8)
    # more support calls shouldn't lower the churn probability
    assert new.predict_proba(more_complaints)[0, 1] >= new.predict_proba(customer)[0, 1]
```

**A simple automatic canary decision:**

```python
def canary_decision(old_req, old_err, new_req, new_err, tolerance=0.01, min_err=5):
    old_rate = old_err / old_req
    new_rate = new_err / new_req
    if new_err >= min_err and new_rate > old_rate + tolerance:
        return "rollback"
    return "continue"

print(canary_decision(4750, 24, 250, 49))     # rollback: 19.6% > 0.5% + 1%
```

## Common mistakes

- **Running tests only on the developer's machine.** A test that doesn't run in CI might as well not exist.
- **Writing passwords into the CI file or the code.** Use CI's secret management.
- **Keeping staging very different from production.** Then staging proves nothing.
- **Releasing without a rollback plan.**
- **Testing only code in ML.** Data and models need gates too.
- **Running a canary without monitoring.** Without metrics and an automatic decision, a canary is just a slow deploy.

## Test yourself

<details><summary><b>1. 2,000 requests arrive per minute. The new version fails on 10% of requests (the old one on 0%). The canary starts at 5%, and the problem is noticed after 10 minutes. How many requests are affected? How many would be affected with blue-green over the same time?</b></summary>

Canary: 10 min × 2,000 × 0.05 × 0.10 = **100 requests**. Blue-green: 10 × 2,000 × 0.10 = **2,000 requests**. The canary affects 20 times fewer users.
</details>

<details><summary><b>2. What's the difference between continuous delivery and continuous deployment?</b></summary>

In both, code that passes the tests is automatically made **ready** for release. In **continuous delivery**, the final step into production is taken with a human approval. In **continuous deployment**, that step is automatic too: every change that passes the tests goes straight to production.
</details>

<details><summary><b>3. You want to try a new version of an ML model on real traffic without affecting any users. Which strategy do you choose?</b></summary>

**Shadow deployment.** The new model receives a copy of real requests and produces predictions, but users get the old model's answer. The two models' predictions, latency and error rates are compared; if all is well, the release moves on to a canary.
</details>

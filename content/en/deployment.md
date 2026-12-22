# Deployment architectures, Docker and the cloud

**Deployment** means making a trained model usable by real users and systems. A model in a notebook only makes predictions on your machine; a deployed model becomes part of an application, a website or a report.

This page answers three questions: **where** will the model run (architecture)? **How** will it be packaged (format, Docker)? How does it go live **safely** (rollout)?

> **In real life:** A cook's dish can reach the customer in three ways: served hot in the restaurant (online API), packed and frozen and sent to the supermarket (batch), or the recipe handed to the customer to cook at home (a model embedded in the app). The dish is the same, but speed, cost and how easily it can be updated are very different.

## 1. The four layers of a live model

It isn't just the model file that goes live. A prediction request passes through four layers:

<!-- fig:deploylayers -->

The most important rule: **the same feature code must run in training and in production.** If a feature written in Python for training is rewritten in Java by another team for production, small differences are unavoidable and the model silently makes wrong predictions (training-serving skew, see [ML system architecture](#ml-sistem)).

## 2. Architecture options

| architecture | when the prediction happens | pro | con |
|---|---|---|---|
| **embedded in the app** | instantly, on the device | very fast, works offline, data stays on the device | the app must be redeployed when the model changes |
| **separate model API** | when a request arrives | scales and updates independently | network latency, running a separate service |
| **streaming** (Kafka, Flink) | as events flow | reacts instantly to continuous data | the most complex option |
| **offline batch** | ahead of time, in bulk | simple, cheap, fault-tolerant | predictions are not current |

**Worked example (a model embedded in a mobile app):** The model sits inside the phone app. A bug is found in the model and fixed. The new model can only ship with a new app version: store review takes a few days, and users update slowly. Say 40% of users update in the first week and 70% in the first month. With 1 million users, a month after the fix **300,000 people** are still using the buggy model. With a separate model API the same fix reaches everyone within minutes. That is why an embedded model is chosen only when speed, offline use or privacy really require it.

A middle way: the app downloads the model from a server at startup (remote model download). The model can then be updated independently of the app version.

<!-- sim:archpick -->

## 3. Packaging the model: formats

| format | what | watch out |
|---|---|---|
| pickle / joblib | saves the Python object as it is | Python only; needs the same library versions; **never open a pickle file you don't trust**, it can run code while loading |
| ONNX | a language-independent, standard model format | runs fast in C++, C#, Java, JavaScript and on mobile |
| PMML, PFA | older language-independent standards (XML / JSON) | for classic models; still common in banks |
| MLeap | runs Spark ML pipelines without Spark | to train in Spark and serve from a lightweight service |
| MLflow model | a package of model + environment + input schema | used together with the registry |
| TorchScript, TF SavedModel, GGUF | deep learning and LLM formats | with GPUs / specialized servers |

A simple rule for choosing a format: if the live system is Python, joblib or MLflow is enough. If the model will run in another language or on a device, pick a language-independent format such as ONNX, PMML/PFA or MLeap.

## 4. Docker and the cloud

The model, its libraries and the serving code are put into a **Docker image**. This removes the "it worked on my machine" problem: the same image runs identically in the test environment and in production. Docker details are on the [Docker](#docker) page. One note: containers aren't persistent; when a container is removed, files written inside it go too. Logs and prediction records should be written to **volumes** or an external store.

Where will the image run?

| option | what you manage | example | when |
|---|---|---|---|
| IaaS (virtual machine) | operating system, Docker, scaling | EC2, Compute Engine | when you need full control |
| container platform | just the image and settings | [Kubernetes](#kubernetes), ECS, Cloud Run | most model APIs |
| serverless | just a function | Lambda, Cloud Functions | infrequent, small requests |
| managed ML service | just the model | SageMaker, Vertex AI, Azure ML | starting fast, with a small platform team |

Details and a cost comparison: [Cloud](#cloud), [FinOps](#finops).

**Worked example (how many machines?):** At peak, the model API receives 2,000 requests a second. In a load test, one pod handles 250 requests a second while keeping p99 latency under 50 ms. 2,000 / 250 = 8 pods. Add 25% headroom in case a pod dies or traffic spikes: 8 × 1.25 = **10 pods**. The HPA is set to a minimum of 10 and a maximum of 20 pods.

## 5. A simple model API

```python
# app.py
import joblib, time, logging
import pandas as pd
from fastapi import FastAPI
from pydantic import BaseModel, Field

MODEL_VERSION = "churn-model:9"
pipe = joblib.load("model.joblib")          # feature transformations + model in one file
app = FastAPI()

class Customer(BaseModel):                  # layer 1: input validation
    age: int = Field(ge=18, le=110)
    tenure_months: int = Field(ge=0)
    monthly_spend: float = Field(ge=0)
    city: str
    plan: str

@app.get("/health")
def health():
    return {"status": "ok", "model": MODEL_VERSION}

@app.post("/predict")
def predict(c: Customer):
    t0 = time.perf_counter()
    X = pd.DataFrame([c.model_dump()])
    score = float(pipe.predict_proba(X)[0, 1])   # layers 2 and 3: the same pipeline
    logging.info({"model": MODEL_VERSION, "input": c.model_dump(), "score": score,
                  "ms": round((time.perf_counter() - t0) * 1000, 1)})   # layer 4: logging
    return {"churn_probability": round(score, 4), "model": MODEL_VERSION}
```

```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt     # pinned versions
COPY app.py model.joblib ./
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8080"]
```

## 6. Going live safely

Opening a new model to all users at once is risky. Gradual methods:

| method | how | when |
|---|---|---|
| **shadow** | the new model makes predictions on live traffic but they aren't used for decisions; they are only compared with the old model | high-risk decisions (credit, fraud) |
| **canary** | the new model first gets 1–5% of traffic, and more if nothing goes wrong | most cases |
| **blue-green** | two full environments; traffic switches to the new one at once and back if there is trouble | when fast rollback is needed |
| **A/B test** | two models go to random groups and a business metric is compared | to measure business impact ([A/B testing](#ab-testi)) |

A simulation of canary and blue-green is on the [CI/CD](#ci-cd) page. With every method, **rollback** must be a single step: the previous model version waits ready in the registry.

**Worked example (shadow):** A new fraud model ran in shadow mode for 1 week: over 2 million transactions the old model flagged 1,200 and the new model 1,450. As labels arrived, the team checked: of the 250 extra transactions the new model flagged, 180 really were fraud. The new model was shown to be better without affecting any customer, and moved on to canary.

## 7. Problems: how to detect and fix them

**1. Different feature code in training and production.**
- *Detect:* features logged in production don't match those computed offline for the same customer.
- *Fix:* package feature transformations in the same pipeline as the model, or use a feature store.
- *Example:* the production Java code computed `tenure` in days and the training code in months; every customer looked "very old".

**2. A variable that doesn't exist in production.**
- *Detect:* the model is great in training, but deployment fails with "this field is missing from the request".
- *Fix:* when choosing features, ask "is this information available at prediction time?"; save the input schema with the model.
- *Example:* the feature "call centre agent's note" was only written after the call ended; it didn't exist for a live prediction.

**3. Library version differences.**
- *Detect:* a warning while loading the model; predictions slightly different from training.
- *Fix:* pinned versions and a Docker image; before going live, test that predictions are identical on the same 100 examples.
- *Example:* the test found different predictions on 3 of 100 examples, and the deployment was stopped.

**4. Unable to update an embedded model.**
- *Detect:* a fixed bug lives on for weeks for part of the users.
- *Fix:* separate the model from the app (remote download), or embed it only when really needed.
- *Example:* in the example above, a month later 300,000 users were still on the old model.

**5. Slowing down under load.**
- *Detect:* average latency is fine, p99 is bad; timeouts at peak hours.
- *Fix:* load testing, autoscaling, simplifying the model, batching prediction requests.
- *Example:* on a campaign evening traffic tripled; because the HPA's maximum pod count was set too low, latency rose to 400 ms.

## 8. Common mistakes

- **Choosing the architecture first.** First answer "when is the prediction needed, and when are the inputs known?".
- **Deploying only the model file.** Feature transformations have to go with it.
- **Loading an untrusted pickle file.** A malicious pickle can run code on the server while it loads.
- **Not logging.** If input, score and model version aren't logged, performance can't be measured later.
- **Going live without a rollback plan.** Hunting for the old model when something goes wrong wastes time.

## Test yourself

<details><summary>1. On a loan application form, you want to give a pre-approval within 2 seconds when the user presses "submit". Which architecture?</summary>

A separate model API. Inputs are only known when the form is submitted, so batch won't work; embedding in the phone app is unnecessary and makes it hard to update the credit model often. 2 seconds is a comfortable time for an API.
</details>

<details><summary>2. 1,500 requests a second are expected, one pod handles 200 a second, and 25% headroom is wanted. How many pods?</summary>

1,500 / 200 = 7.5 → 8 pods. With 25% headroom, 8 × 1.25 = 10 pods.
</details>

<details><summary>3. What is the difference between a shadow deployment and a canary?</summary>

In shadow mode the new model makes predictions on real traffic but no decision uses them; they are only compared with the old model, and customers aren't affected at all. In a canary the new model really makes decisions for a small part of the traffic; the risk is small but not zero.
</details>

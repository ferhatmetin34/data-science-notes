## Why this topic?

Every code example on this site is in Python. Python is the shared language of data science, not because it is the fastest language, but because it is easy to read and has a huge ecosystem of libraries behind it. This topic maps that ecosystem, explains how to set up a clean working environment, and walks you through your first small project from start to finish.

> **In real life:** Python is a kitchen and the libraries are its tools. You use the knife (NumPy) for every dish. The cutting board and containers (pandas) organise the ingredients. The oven (scikit-learn) does the cooking. The plating (matplotlib) presents the dish. You do not need to make any of them from scratch; a good cook knows what each tool is for.

## A map of the ecosystem

| Library | What it does | A one-line example |
|---|---|---|
| **NumPy** | Fast arrays of numbers and matrix operations | The mean of 1 million numbers in one line |
| **pandas** | Tabular data: read, clean, group, join | Read a CSV and total sales by city |
| **matplotlib, seaborn** | Charts | Histograms, scatter plots, heatmaps |
| **SciPy, statsmodels** | Statistical tests, classic statistical models | t-test, ARIMA, a regression summary table |
| **scikit-learn** | Classic ML: preprocessing, models, evaluation | Logistic regression, random forest, cross-validation |
| **XGBoost, LightGBM, CatBoost** | Powerful gradient boosting | The models that win competitions on tabular data |
| **PyTorch** (or TensorFlow, JAX) | Deep learning | Image and text models |
| **Jupyter** | A notebook holding code, charts and explanations together | Exploratory analysis |

### NumPy and vectorization

Looping over each element of a list in Python is slow. NumPy applies the same operation to a whole array **at once**, running fast code written in C underneath. This is called **vectorization** and usually gives a 10 to 100 times speed-up.

```python
import numpy as np
prices = np.array([120, 80, 250, 60])
prices * 1.2            # a 20% price rise for all, no loop
prices[prices > 100]    # the ones over 100
prices.mean(), prices.std()
```

### pandas: working with tables

pandas' main structure is the **DataFrame**: a table with columns, a programmable spreadsheet. You can try the most common operations on a small table below.

<!-- sim:pandasplay -->

## Setting up a working environment

Every project should have its own **virtual environment**. Otherwise a library you upgrade for one project breaks another.

> **In real life:** You use a separate pot for each dish. Cook fish and then rice pudding in the same pot and the pudding tastes odd. A virtual environment is each project's own pot.

Three common ways:

```bash
# 1) Python's own venv
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install numpy pandas scikit-learn matplotlib jupyter
pip freeze > requirements.txt      # record the versions

# 2) conda (handy especially for compiled scientific packages)
conda create -n ds python=3.12
conda activate ds
conda install numpy pandas scikit-learn

# 3) uv (a very fast, modern tool)
uv init myproject && cd myproject
uv add numpy pandas scikit-learn
uv run python train.py
```

## Jupyter or a script: which when?

| Jupyter notebook | Python script (.py) |
|---|---|
| Exploration, experiments, charts, presentation | Code that runs again: pipelines, training, serving |
| Cells run in any order you like | Top to bottom, the same every time |
| Hard to read diffs in Git | Easy version control with Git; can have tests |

A good habit: explore in a notebook, then turn the code that works into functions and move it into `.py` files.

### Notebook hygiene

- **Restart & Run All:** run the notebook from top to bottom before handing it over. When cells run in mixed order, a deleted variable may still be in memory, and the notebook will not run for someone else.
- **Fix the random seed:** for example `random_state=42`. The same code should give the same result.
- **No absolute paths:** use paths relative to the project instead of `C:\Users\ali\Desktop\data.csv`.
- **Do not bake data into the notebook:** do not push large outputs or personal data to Git.

## Your first end-to-end mini project

A real dataset: 30 measurements of breast tissue samples from 569 patients, and whether the tumour is benign or malignant. Task: predict the diagnosis from the measurements (binary classification).

```python
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import train_test_split
from sklearn.dummy import DummyClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, recall_score, confusion_matrix

# 1) Load the data and look at it
X, y = load_breast_cancer(return_X_y=True, as_frame=True)
print(X.shape)              # (569, 30)
print(y.mean())             # 0.63: 63% benign (1), 37% malignant (0)

# 2) Split train / test (we will not touch test again)
X_tr, X_te, y_tr, y_te = train_test_split(
    X, y, test_size=0.25, random_state=42, stratify=y)

# 3) Baseline: always predict the most frequent class
base = DummyClassifier(strategy="most_frequent").fit(X_tr, y_tr)
print(accuracy_score(y_te, base.predict(X_te)))      # 0.63

# 4) A real model: scaling + logistic regression, one pipeline
model = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000))
model.fit(X_tr, y_tr)
pred = model.predict(X_te)

# 5) Evaluate
print(accuracy_score(y_te, pred))                    # 0.986
print(recall_score(y_te, pred, pos_label=0))         # 0.98: 98% of malignant cases caught
print(confusion_matrix(y_te, pred))
```

This little project is the skeleton of the whole site: define the problem, look at the data, split train/test, build a baseline, build a model, evaluate with the right metric. Baseline 63%, model 98.6%. Accuracy is not the only metric that matters here: missing a malignant tumour (FN) is far more costly, so the recall of the malignant class is reported separately.

## Problems: how to detect them, how to fix them

**1. "It worked on my machine."**
- *Detect:* `ModuleNotFoundError` or different results on another machine; library versions are unknown.
- *Fix:* a virtual environment per project; `requirements.txt` or `pyproject.toml` + a lock file; Docker at a more advanced level (the MLOps part).

**2. A broken notebook order.**
- *Detect:* cell numbers are out of order (5, 2, 9…); Restart & Run All fails.
- *Fix:* Restart & Run All regularly; move reused code into functions.

**3. Slow code with loops.**
- *Detect:* looping over a DataFrame with `for` or `iterrows` takes minutes.
- *Fix:* vectorized pandas/NumPy operations (`df["a"] * 2`, `np.where`, `groupby`); faster tools if really needed (Polars, DuckDB).

**4. pandas' "SettingWithCopyWarning" and silent changes.**
- *Detect:* when you change a sub-table, the main table sometimes changes and sometimes does not.
- *Fix:* `.copy()` a filtered sub-table before changing it; assign with `df.loc[condition, "column"] = value`.

**5. Preprocessing before the train/test split (leakage).**
- *Detect:* `StandardScaler().fit(X)` was applied to all the data, then the split was made.
- *Fix:* put preprocessing inside a **Pipeline**; the pipeline is fitted on training data only (as in the example above).

## Common mistakes

- **Trying to memorise libraries.** Make reading the documentation and trying small examples a habit.
- **Doing everything in one giant notebook.** Split it into sections, write functions.
- **Building a model without a baseline.** 95% accuracy looks impressive, until you see the baseline is 95% too.

## Test yourself

<details><summary><b>1. You want to add 18% VAT to every product price in a table. Why write df["price"] * 1.18 instead of a for loop?</b></summary>

Vectorization: the operation is applied to the whole column at once, with fast C code. It is both shorter and usually tens of times faster.
</details>

<details><summary><b>2. A friend runs your notebook and gets "NameError: name 'df_clean' is not defined". It worked for you. What is the likely cause?</b></summary>

You deleted or changed the cell that created df_clean, but the variable stayed in memory in your session. Restart & Run All catches this before handover.
</details>

<details><summary><b>3. In the mini project the baseline's accuracy is 0.63. Why does this number matter?</b></summary>

Without learning anything, a model can get 63% by always saying "benign". The model's value is measured by how far it beats that number (98.6%). Also, the baseline catches none of the malignant cases (recall = 0): accuracy alone is misleading.
</details>

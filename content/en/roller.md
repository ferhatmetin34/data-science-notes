## Why this topic?

"Data science" is not one job; it is a team sport. Job ads list many titles: data analyst, data scientist, ML engineer, data engineer, analytics engineer, MLOps engineer, research scientist. They all work with data, but they answer different questions. Knowing what each role does helps in two ways: you see which topics on this site matter most for whom, and you can choose your career on purpose.

> **In real life:** Think of a restaurant kitchen. Someone makes sure ingredients arrive from suppliers on time and clean (data engineer). Someone chops them and puts them in ready-to-use containers (analytics engineer). A chef tries new recipes and tastes them (data scientist). Someone sets up the kitchen so the recipe comes out at the same quality on 500 plates a day (ML engineer). Someone explains the menu to customers and tracks what sells (data analyst). In a small diner one person does all of it; in a big hotel each is a separate specialist.

## The roles one by one

| Role | The question it answers | Typical tools | Output |
|---|---|---|---|
| **Data analyst** | What happened, and why? | SQL, Excel, Power BI / Tableau, some Python | Dashboards, reports, presentations |
| **Analytics engineer** | Does everyone see the same number? | SQL, dbt, Git, the data warehouse | Clean, tested tables |
| **Data scientist** | What will happen? Is this effect real? | Python, statistics, scikit-learn, experiment design | Models, analyses, A/B test results |
| **ML engineer** | How does this model run reliably? | Python, Docker, APIs, cloud, PyTorch | A model service running in production |
| **MLOps engineer** | How are models monitored, updated, rolled back? | CI/CD, MLflow, Kubernetes, monitoring | The infrastructure of the model lifecycle |
| **Data engineer** | Is data flowing correctly and on time? | SQL, Python/Scala, Spark, Airflow, Kafka | Pipelines, the data warehouse/lakehouse |
| **Research scientist** | Can an unknown method be found? | Maths, PyTorch/JAX, papers | New methods, papers, prototypes |

Pick roles below to compare their skills, then try the "Who does this task?" quiz.

<!-- sim:roles -->

## One project, six roles: a churn example

A telecom company wants to reduce customer churn. The project passes through the roles like this:

1. The **data analyst** notices that the share of customers leaving rose from 2% to 3% over the last three months, and shows on a dashboard which plans and cities drove it.
2. The **data engineer** builds the pipeline that moves billing, call-centre and app-usage data into one place every night.
3. The **analytics engineer** turns the definitions of "active customer", "churned customer" and "monthly usage" into tested tables everyone uses. Now marketing and finance see the same number.
4. The **data scientist** builds a model that predicts who is at risk of leaving next month. Then they design an A/B test: half of the at-risk customers get a discount offer, half do not. Does the discount really work?
5. The **ML engineer** turns the model into a service that scores 10 million customers every morning and writes the results into the CRM.
6. The **MLOps engineer** monitors the model's performance. Six months later a new plan launches and the model starts to degrade (data drift). An alert fires and the model is retrained.

No role reaches the result alone. In a good team everyone **understands** the neighbouring roles' work, but goes deep in their own.

## T-shaped skills: broad, but deep in one place

The most sought-after profile looks like a "T": the horizontal bar is basic knowledge of everything (SQL, basic statistics, Git, communication), the vertical bar is depth in one area.

> **In real life:** In a hospital a cardiologist is the heart specialist, but they can read a patient's kidney results and know when to call a nephrologist. A data scientist does not have to write pipelines as well as a data engineer; but if they do not understand where data comes from and when, they will build the wrong model.

## Which role should prioritise what on this site?

| Role | First | Then |
|---|---|---|
| Data analyst | Descriptive statistics, data visualization, SQL, A/B testing basics | Regression, time series |
| Data scientist | Probability, inferential statistics, hypothesis testing, ML basics, model evaluation | Causal inference, deep learning |
| ML engineer | ML basics, deep learning, ML system architecture, MLOps | Optimization, LLMs and RAG |
| Data engineer | Databases and data modeling, the data engineering parts, SQL | ML basics (to know what you are feeding) |
| Research scientist | Linear algebra, calculus and optimization, probability, deep learning | Advanced ML |

## Problems: how to detect them, how to fix them

**1. The "unicorn" job ad that wants everything.**
The ad wants dashboards, Spark pipelines, deep learning and Kubernetes.
- *Detect:* more than 15 tools, all "required"; the role's output is unclear.
- *Fix:* ask in the interview "what share of time goes to what, and how will success be measured in the first 6 months?" The answer shows which role the ad really is.

**2. Nobody in the team owns the model in production.**
The data scientist hands the model over, the ML engineer says "it's not my model", and the model silently degrades.
- *Detect:* no one can answer "when was this model last checked?"; performance is not monitored.
- *Fix:* name a clear owner for every model; write the monitoring, alerting and retraining plan before handover.

**3. Most of the data scientist's time goes to cleaning data.**
- *Detect:* every project gets stuck for weeks at "finding and understanding the data"; the same cleaning code is rewritten in every project.
- *Fix:* invest in data engineering and analytics engineering: shared, tested tables and a data catalog.

**4. Titles mean different things at different companies.**
One company's "data scientist" is another company's "data analyst".
- *Detect:* two ads with the same title list completely different tasks.
- *Fix:* look at the work, not the title: "what do they produce, who do they hand it to, which decisions does it affect?"

## Common mistakes

- **Thinking data science is only building models.** In real projects most of the time goes to framing the problem, understanding the data and explaining the result.
- **Treating communication as a "soft" skill.** An analysis nobody understands or uses is an analysis that was never done.
- **Seeing one role as "more valuable" than another.** If the pipeline breaks, the best model breaks with it.

## Test yourself

<details><summary><b>1. "Which product category's profit margin fell most last quarter?" Which role's job is this most?</b></summary>

The data analyst's. It describes and explains something that has happened (descriptive analysis). It can be answered with SQL and a chart.
</details>

<details><summary><b>2. A model gets 92% accuracy on a laptop but each request takes 3 seconds in production. Who fixes this?</b></summary>

First the ML engineer: optimizing the model (a smaller model, batching, caching, faster hardware). If needed, they revisit the accuracy-speed trade-off together with the data scientist.
</details>

<details><summary><b>3. Marketing says "120,000 active customers this month", finance says "95,000". Whose problem is this, and what is the fix?</b></summary>

The analytics engineer's (possibly with the data engineer). Build one definition of "active customer" in a single tested, documented table, and have everyone use that table.
</details>

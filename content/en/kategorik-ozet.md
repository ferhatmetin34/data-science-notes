## Why this topic?

Means and standard deviations don't work for **categorical** data. What's the "average city" or the "standard deviation of payment method"? For categories the basic tool is **counting**: how many in each category, and how many in each **combination** of two categories.

That sounds trivial, but one table of counts can be turned into percentages in **three different ways**, and each answers a completely different question. Mixing them up is one of the most common mistakes in reports and dashboards.

> **In real life:** A news headline: "70% of drivers in accidents had not been drinking, so sober drivers are more dangerous!" The headline answers "what share of drivers in accidents were sober?" but reads it as "what share of sober drivers have accidents?". Those are two different questions. Since most drivers on the road are sober, most accidents naturally involve sober drivers. The real question is the accident **rate** within each group.

## Frequency table and bar chart: one variable

For one categorical variable, count each category:

| Payment method | Count | Share |
|---|---|---|
| Credit card | 412 | 51.5% |
| Bank transfer | 180 | 22.5% |
| Cash on delivery | 128 | 16.0% |
| Digital wallet | 80 | 10.0% |
| **Total** | **800** | **100%** |

How to draw it well:
- **Bar chart, sorted** by count (largest first), unless the categories have a natural order (e.g. education level, satisfaction 1–5, months). Then keep that order.
- **Horizontal bars** when the category names are long: they stay readable.
- **Many categories?** Show the top 8–10 and group the rest as "Other".
- **The mode** (most frequent category) is the only "average" that makes sense for nominal data.

### Why not a pie chart?

<!-- fig:piebar -->

The eye compares **lengths from a common baseline** very precisely, but **angles and areas** badly. A pie chart is fine only for 2–3 slices with very different sizes ("about a quarter vs three quarters"). For anything else, a sorted bar chart wins.

> **In real life:** A product manager puts a 9-slice pie chart of "traffic source" in a slide. Nobody can tell whether "Instagram" or "Google Ads" is bigger. A sorted horizontal bar chart answers that instantly, and the "Other" bar shows how much traffic the small sources bring together.

## Contingency table (crosstab): two variables

A **contingency table** (**crosstab**) counts every combination of two categorical variables. Example: 1,000 customers of a telecom company, by contract type and whether they left (**churn**):

| Contract \ Churn | Stayed | Left | Total |
|---|---|---|---|
| Monthly | 420 | 180 | 600 |
| Yearly | 380 | 20 | 400 |
| **Total** | 800 | 200 | 1000 |

The **Total** row and column are the **margins** (marginal totals): the distribution of each variable on its own.

### Three ways to turn it into percentages

**Row %** (each row sums to 100%): *within each contract type, what share churned?*

| | Stayed | Left |
|---|---|---|
| Monthly | 70% | **30%** |
| Yearly | 95% | **5%** |

→ Monthly customers churn **6 times** as often as yearly ones (30% vs 5%). This is the fair comparison of the two groups.

**Column %** (each column sums to 100%): *among those who left, what share had which contract?*

| | Stayed | Left |
|---|---|---|
| Monthly | 52.5% | **90%** |
| Yearly | 47.5% | **10%** |

→ 90% of churners were on monthly contracts. Useful for "who are my churners?" (e.g. targeting a retention campaign), but it doesn't say monthly customers are risky by itself: it also depends on how many monthly customers there are.

**Total %** (all cells sum to 100%): *what share of all customers are in each combination?*

| | Stayed | Left |
|---|---|---|
| Monthly | 42% | **18%** |
| Yearly | 38% | 2% |

→ 18% of all customers are "monthly and left". This is the **joint probability** table from the probability part.

In the language of probability: row % = $P(\text{churn} \mid \text{contract})$, column % = $P(\text{contract} \mid \text{churn})$, total % = $P(\text{contract}, \text{churn})$. They are connected by Bayes' theorem, but they're **not the same number**.

**Rule of thumb:** put the **explanatory** variable (the one you think affects the other: contract, treatment, group) in the rows and compute **row %**. Then you compare the outcome rate across groups.

> **In real life:** A hospital reports "65% of COVID patients in the ICU were vaccinated". Sounds alarming, but it's a column %. If 90% of the population is vaccinated, the vaccinated group is huge. The row % tells the real story: the ICU rate per 100,000 is several times lower among the vaccinated.

## Try it: build your own crosstab

<!-- sim:crosstab -->

The 500 customers in the simulation are a separate example, so their percentages differ from the 1,000-customer table above.

Things to try:
- Rows = Contract, columns = Churn. Switch between row % and column %: the same cell changes meaning.
- Rows = Region, columns = Plan: Cramér's V is close to 0. Cramér's V says how related two categories are, from 0 (not at all) to 1 (fully); the next topic computes it. The two are almost independent, so all rows look alike in row %.
- Chart = mosaic plot: the column widths show group sizes, the colour heights show row %. If all columns have the same colour heights, the variables are independent.

## Stacked bars and the mosaic plot

- **Stacked bar (counts):** shows group sizes and composition, but comparing the upper segments is hard because they don't share a baseline.
- **100% stacked bar:** every bar has the same height, so it shows row % directly. You lose the group sizes. (Write n under each bar.)
- **Mosaic plot:** a 100% stacked bar whose **widths** are proportional to group size. Area = count. It shows both pieces of information at once.
- **Grouped (side-by-side) bars:** best when you want to compare one specific category across groups precisely.
- **Heatmap of the table:** useful when both variables have many levels (e.g. 12 months × 20 product categories).

## groupby and pivot tables

In practice you rarely stop at counts. You want a **number per group**: the churn rate per plan, the average bill per region, the total revenue per month × product. That's **split → apply → combine**:

1. **Split** the rows into groups (by one or more categorical columns).
2. **Apply** a summary to each group (count, mean, sum, median, rate).
3. **Combine** the results into a table.

A **pivot table** is the same thing laid out with one grouping variable in the rows and another in the columns, exactly like Excel's pivot table.

| Plan \ Region | İstanbul | Ankara | İzmir |
|---|---|---|---|
| Basic | 24% (n=180) | 21% (n=110) | 26% (n=90) |
| Standard | 15% (n=140) | 14% (n=85) | 17% (n=70) |
| Premium | 7% (n=80) | 9% (n=45) | 5% (n=40) |

*Churn rate per plan × region. Always show n next to a rate: a 50% rate from 4 customers means nothing.*

> **In real life:** A retail chain's weekly report is one pivot table: stores in the rows, product categories in the columns, revenue in the cells, with totals on the margins. The regional manager sees in one glance which store sells less of which category than the others.

## Where it shows up in ML

This table is a bridge to later topics. If you don't know these model names yet, you can skip it for now.

| Place | What you do |
|---|---|
| EDA | Frequency table of every categorical feature: rare levels, typos ("istanbul", "Istanbul", "İST"), missing as its own category |
| Target analysis | Crosstab of each feature with the target (row %): which categories have a high positive rate? |
| Class imbalance | The frequency table of the target itself: 98% / 2% → accuracy is useless, use other metrics |
| Feature engineering | Group rare categories into "Other"; target encoding = the row % of the target, computed carefully (inside CV) |
| Error analysis | Crosstab of predicted vs actual class = the **confusion matrix**; error rate per segment (pivot) to find where the model fails |
| Fairness | Positive-prediction rate and error rate per group (gender, age band, region) |

## Problems and how to fix them

**1. Comparing counts of groups with different sizes.**
- *Detect:* the groups' totals (margins) are very different, and the conclusion is based on counts.
- *Fix:* compare row % (rates), and show n.
- *Example:* "İstanbul had 120 complaints, İzmir only 40, so İstanbul's service is worse." But İstanbul has 4,000 customers (3%) and İzmir 800 (5%). İzmir's complaint rate is higher.

**2. Rates from tiny groups.**
- *Detect:* a category with a 0% or 100% rate, or a rate far from all others, with small n.
- *Fix:* show n and a confidence interval (e.g. Wilson), merge rare categories, or shrink toward the overall rate (**smoothing**, as in a Bayesian average).
- *Example:* "Branch X has a 100% conversion rate!" It had 3 visitors and 3 bought. Smoothing adds 10 imaginary visitors who behave at the overall rate. If that rate is 12%, 10 × 0.12 = 1.2 of them count as buyers. The new rate is (3 + 1.2) / (3 + 10) = 4.2 / 13 = 32%. Still high, but no longer absurd.

**3. Too many categories (high cardinality).**
- *Detect:* the frequency table has hundreds of rows, most with a count of 1–5.
- *Fix:* top-N + "Other", group into a higher level (district → city), or move to methods built for it (target encoding, embeddings).

**4. Reading a column % as a row % (the confusion of the inverse).**
- *Detect:* a sentence of the form "X% of [outcome] were [group]" used to claim "[group] causes [outcome]".
- *Fix:* ask "of which group is this a percentage?" and compute the rate within each group.

**5. The overall table says the opposite of every subgroup (Simpson's paradox).**
- *Detect:* add a third variable (e.g. region, severity) and the direction of the comparison flips.
- *Fix:* compare within subgroups (stratify). We see this in detail in "Data traps".

## Python

```python
import pandas as pd

df = pd.DataFrame({
    "contract": ["Monthly"] * 600 + ["Yearly"] * 400,
    "churn":    ["Left"] * 180 + ["Stayed"] * 420 + ["Left"] * 20 + ["Stayed"] * 380,
})

# One variable
print(df["contract"].value_counts())
print(df["contract"].value_counts(normalize=True))     # shares

# Crosstab: counts with margins
print(pd.crosstab(df.contract, df.churn, margins=True))

# Row %, column %, total %
print(pd.crosstab(df.contract, df.churn, normalize="index"))     # row %
print(pd.crosstab(df.contract, df.churn, normalize="columns"))   # column %
print(pd.crosstab(df.contract, df.churn, normalize="all"))       # total %

# groupby: a rate per group, always with n
df["left"] = (df.churn == "Left").astype(int)
print(df.groupby("contract")["left"].agg(rate="mean", n="size"))

# pivot table: two grouping variables, one value
# sales.pivot_table(index="store", columns="category", values="revenue", aggfunc="sum", margins=True)

# Rare categories -> "Other"
# top = s.value_counts().nlargest(8).index
# s = s.where(s.isin(top), "Other")

# Charts
ct = pd.crosstab(df.contract, df.churn, normalize="index")
ct.plot(kind="barh", stacked=True)                     # 100% stacked bar
# from statsmodels.graphics.mosaicplot import mosaic; mosaic(df, ["contract", "churn"])
```

## Common mistakes

- **Computing the percentage in the wrong direction.** Before writing any %, say the sentence "X% **of** ___". The word after "of" is the 100%.
- **Leaving out n.** A rate without its group size can't be trusted or compared.
- **Using a pie chart with many similar slices.** Use a sorted bar chart.
- **Sorting ordinal categories alphabetically.** "High, Low, Medium" is wrong; keep the natural order "Low, Medium, High".
- **Treating "missing" as nothing.** Make missing its own category in the frequency table; it's often informative (e.g. people who skip the income question behave differently).
- **Calling two variables related because their counts differ.** Look at row % and at Cramér's V or a χ² test (next topics), not at raw counts.

## Test yourself

<details><summary><b>1. In a store, 1,200 of 4,000 visitors on mobile bought something, and 900 of 2,000 on desktop. A report says "mobile brings more sales". Is it the better channel?</b></summary>

In counts, mobile has more buyers (1,200 vs 900). But the conversion **rate** (row %) is: mobile 1,200 / 4,000 = 30%, desktop 900 / 2,000 = 45%. Desktop converts much better; mobile just has more traffic. "More sales" is true, "better channel" is not. A good next step: find out why mobile converts less (slow page? hard checkout?).
</details>

<details><summary><b>2. In a crosstab of "smoker" × "lung disease", 80% of the people with the disease are smokers. Can you say "80% of smokers get lung disease"?</b></summary>

No. "80% of the people with the disease are smokers" is a column %: $P(\text{smoker} \mid \text{disease})$. "X% of smokers get the disease" is a row %: $P(\text{disease} \mid \text{smoker})$. To get it you need the row totals. E.g. if there are 2,000 smokers and 80 of the 100 sick people smoke, then $P(\text{disease} \mid \text{smoker}) = 80/2000 = 4\%$, far from 80%.
</details>

<details><summary><b>3. You want to show a model's error rate across 25 cities. Some cities have 5,000 test rows, some only 12. How would you build and present the table?</b></summary>

A groupby by city: error rate and n for each. Then:
- Sort by error rate, but show n in a column (and preferably a confidence interval, e.g. Wilson).
- Merge very small cities into "Other (n < 50)" or shrink their rates toward the overall error rate, so a city with 3 errors in 12 rows doesn't top the list by chance.
- A dot plot with error bars (city on the y-axis, rate with CI on the x-axis) presents this better than a bar chart.
</details>

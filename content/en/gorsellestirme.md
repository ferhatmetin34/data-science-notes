## Why this topic?

A good chart answers a question in two seconds. A bad chart takes two minutes to read, or worse, answers the question **wrongly** in two seconds. Data scientists draw charts all day: to explore data, to debug models, and to convince people. This page is about choosing the right chart for the question and drawing it honestly.

> **In real life:** A team presents "customer satisfaction rose from 71% to 74%" with a bar chart whose y-axis starts at 70. The second bar is four times as tall as the first. The board approves a large budget for the "huge success". Nobody lied with the numbers; the chart did.

## The question comes first

Before picking a chart, write the question in one sentence. Almost every chart answers one of five kinds of question:

<!-- fig:chartpick -->

| Question | Typical charts | Avoid |
|---|---|---|
| **Comparison:** which category is bigger? | Sorted bar chart, dot plot | Pie chart with many slices, 3D bars |
| **Distribution:** how are the values spread? | Histogram, KDE, boxplot, violin, ECDF | Bar chart of the mean only ("dynamite plot") |
| **Relationship:** do two variables move together? | Scatter plot (+ trend line), heatmap, hexbin for large n | Two line charts with a dual axis |
| **Composition:** what parts make up the whole? | 100% stacked bar, stacked area (over time), treemap | Pie chart with more than 3 slices |
| **Trend:** how does it change over time? | Line chart, area chart, small multiples | Bar charts with 200 bars, unequal time steps |

The less familiar names in the table:
- **Treemap:** the whole is split into boxes whose areas match the shares.
- **Hexbin:** points are counted in small hexagons instead of drawn one by one; a darker hexagon means more points.
- **Dual axis:** a chart with two separate y-axes, left and right.
- **Dynamite plot:** a bar that shows only the mean, with an error line on top.
- **Small multiples:** small charts side by side with the same axes.

> **In real life:** A marketing analyst is asked "did the new campaign change how people pay?" That's a composition question over time: a 100% stacked bar for each week (card, transfer, wallet, cash) shows the shift. A line chart of total sales, which the analyst first drew, answers a different question.

## What the eye reads well

A chart encodes numbers in visual **channels**. People decode some channels much more accurately than others. From most to least accurate:

1. **Position on a common scale** (scatter, dot plot, the ends of bars on the same baseline)
2. **Length** (bars)
3. **Angle and slope** (pie slices, line slopes)
4. **Area** (bubbles, treemaps)
5. **Colour intensity / saturation** (heatmaps)

So: put the most important comparison on **position**. Use colour for grouping or for a second, less precise dimension. That's why bar and dot charts beat pie charts and bubble charts for comparisons.

A few more principles:
- **Title = the takeaway.** Not "Sales by region" but "The south sold 30% less than the other regions".
- **Label directly.** Write the series name at the end of the line, instead of a legend the eye has to go back and forth to.
- **Remove clutter.** Heavy gridlines, borders, 3D effects, shadows and background images add ink but no information.
- **Same scale for things you compare.** Two panels with different y-axes invite wrong comparisons; use shared axes (`sharey=True`).
- **Small multiples:** instead of 8 lines in one tangled chart, 8 small charts side by side with the same axes.

## Misleading charts: try the tricks yourself

<!-- sim:honestchart -->

The most common tricks, how to spot them and what to do instead:

| Trick | How to spot it | Honest alternative |
|---|---|---|
| **Truncated y-axis on a bar chart** | The axis doesn't start at 0; bar lengths aren't proportional to values | Start bars at 0. To show small differences, use a dot plot or plot the difference itself |
| **Stretching or squashing the chart** | The same growth looks like a rocket or a flat line | Pick a range that fits the data and an aspect ratio where key slopes are near 45° |
| **Dual y-axes** | Two series with independent scales; "crossings" mean nothing | Two panels with a shared x-axis, or index both series (first value = 100) |
| **3D pies and bars** | Front slices look bigger; bars hide each other | Flat 2D bar chart |
| **Cherry-picked time window** | The chart starts right after a dip or ends right before one | Show the full history, or say why the window was chosen |
| **Area that scales with width and height** | A 2× bigger icon is drawn 2× wider and 2× taller = 4× the area | Scale area (or just length) with the value |
| **Cumulative chart for a falling quantity** | "Total users ever" always goes up, even if monthly signups fall | Show the monthly (non-cumulative) values too |
| **Uneven time steps** | Bars for 2010, 2015, 2020, 2021, 2022 at equal spacing | Use a real time axis, or mark the gaps |

The **lie factor** measures how much a chart exaggerates: (percentage change shown in the chart) ÷ (percentage change in the data). A lie factor of 1 is honest; above 1.05 or below 0.95 is a distortion.

> **In real life:** A news channel shows unemployment "rising sharply" from 5.0% to 5.3% with a y-axis from 4.9 to 5.4: the line shoots from the bottom to the top of the screen. With an axis from 0 to 10, the same change is a small bump. Both charts are "correct"; only one gives an honest impression. (For line charts, starting at 0 isn't mandatory, but the range should be chosen deliberately and shown clearly.)

## Colour, labels and accessibility

Three kinds of palette, for three kinds of data:

- **Sequential** (light → dark, one hue): ordered values with no natural midpoint. Counts, prices, densities. E.g. `viridis`, `Blues`.
- **Diverging** (colour A ← neutral → colour B): values with a meaningful midpoint, like 0, a target, or the average. Correlations (−1 to +1), profit/loss, change vs last year. E.g. `RdBu`, `coolwarm`, centred at the midpoint.
- **Qualitative / categorical** (distinct hues): unordered categories. At most ~7 colours; beyond that, group into "Other" or use facets.

<!-- fig:colorblind -->

Accessibility rules:
- About **8% of men** and 0.5% of women have some form of colour-vision deficiency, most often red-green. Avoid red-vs-green as the only distinction. Use colour-blind-safe palettes (`viridis`, `cividis`, the Okabe-Ito palette, seaborn's `colorblind`).
- **Don't rely on colour alone:** add labels, line styles (solid/dashed), or marker shapes.
- **Avoid rainbow colormaps** (`jet`): they have bright bands that create false boundaries, and they don't print well in grey.
- **Contrast and size:** axis labels readable when the slide is projected; at least 10–12 pt.
- **Alt text / caption** for reports and web pages: one sentence saying what the chart shows.

> **In real life:** A bank's risk dashboard colours customers green (low risk), yellow and red (high risk). One of the analysts is colour-blind and can't tell green from red; they've been reading the risk column instead of the chart for months. Switching to a blue-to-orange scale with "Low / Medium / High" labels fixed it for everyone.

## matplotlib, seaborn and plotly

| Library | Strength | When |
|---|---|---|
| **matplotlib** | Full control over every element; the base of the others | Publication-quality static charts, custom layouts |
| **seaborn** | Statistical charts in one line from a DataFrame (`hue`, `col`, `row`) | EDA, distributions, relationships, group comparisons |
| **plotly** | Interactive (hover, zoom, filter); works in notebooks and web apps | Dashboards, exploring large or many-dimensional data |

The mental model of matplotlib: a **Figure** (the whole canvas) holds one or more **Axes** (individual plots). Always work with the axes object (`fig, ax = plt.subplots()`, then `ax.plot(...)`), not with the global `plt.` state, once you have more than one plot.

## Charts you'll draw for ML

| Chart | What it shows |
|---|---|
| Learning curve (train and validation loss vs epochs or data size) | Overfitting, underfitting, whether more data helps |
| Confusion matrix as a heatmap | Which classes the model mixes up |
| ROC and precision-recall curves | Trade-off across thresholds |
| Residual plot (residual vs prediction) | Patterns the model missed; heteroscedasticity |
| Predicted vs actual (scatter + diagonal) | Bias in parts of the range (e.g. underpredicting expensive houses) |
| Feature importance (sorted horizontal bar) | Which features the model leans on |
| Calibration curve | Whether "70% probability" really means 70% |

Each of these has its own topic later; the principles on this page apply to all of them.

## Problems and how to fix them

**1. The chart answers a different question than the one asked.**
- *Detect:* write the question as a sentence; ask "can someone answer it from the chart in 5 seconds?"
- *Fix:* choose the chart family from the question (comparison, distribution, relationship, composition, trend).
- *Example:* Question: "which regions are below target?" A pie chart of sales share doesn't show the target. A horizontal bar chart of sales with a vertical target line does.

**2. Exaggerated or hidden differences (axis tricks).**
- *Detect:* compute the lie factor: (percentage difference in the chart) ÷ (percentage difference in the data). Check where the y-axis starts.
- *Fix:* bars start at 0; for lines, choose and label the range deliberately.
- *Example:* bars for 52% vs 48% with a baseline of 45: the bars have a ratio of (52−45)/(48−45) = 2.33, so the difference looks like 133%. The real ratio is 52/48 = 1.083, a difference of 8.3%. The lie factor is 133 / 8.3 ≈ 16. With baseline 0: lie factor 1.

**3. Spaghetti chart: too many lines or categories.**
- *Detect:* more than ~5 lines or ~7 colours; you need the legend to tell them apart.
- *Fix:* highlight 1–2 series and grey out the rest; small multiples; group the small ones into "Other".

**4. Overplotting in a scatter plot.**
- *Detect:* a solid blob of points; you can't see where the density is.
- *Fix:* transparency (`alpha`), smaller points, hexbin or 2D density, or a random sample.

**5. Colour that confuses.**
- *Detect:* view the chart in greyscale or through a colour-blindness simulator; check whether a rainbow or red/green palette is used.
- *Fix:* palette type to match the data (sequential, diverging, categorical); colour-blind-safe palette; redundant encoding (labels, shapes).

## Python

```python
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
import plotly.express as px

df = pd.DataFrame({"region": ["North", "South", "East", "West"],
                   "sales": [340, 220, 280, 310]}).sort_values("sales")

# matplotlib: figure + axes, sorted horizontal bar, takeaway title, direct labels
fig, ax = plt.subplots(figsize=(6, 3))
colors = ["#E69F00" if r == "South" else "#999999" for r in df.region]
ax.barh(df.region, df.sales, color=colors)
for y, v in enumerate(df.sales):
    ax.text(v + 5, y, f"{v}", va="center")
ax.set_title("The South sold the least this quarter", loc="left")
ax.spines[["top", "right"]].set_visible(False)
ax.set_xlabel("Sales (thousand TL)")
plt.tight_layout()

# seaborn: statistical charts from a DataFrame, small multiples with col=
tips = sns.load_dataset("tips")
sns.set_theme(style="whitegrid", palette="colorblind")
sns.histplot(data=tips, x="total_bill", hue="time", element="step", stat="density", common_norm=False)
sns.relplot(data=tips, x="total_bill", y="tip", col="day", col_wrap=2, alpha=0.6)
sns.heatmap(tips.select_dtypes("number").corr(), annot=True, cmap="RdBu_r", vmin=-1, vmax=1, center=0)

# Two series with different units: index them instead of using a dual axis
s = pd.DataFrame({"temp": [6, 8, 12, 16, 21, 26], "cases": [210, 190, 150, 110, 70, 40]})
(s / s.iloc[0] * 100).plot(title="Index (first month = 100)")

# plotly: interactive
fig = px.scatter(tips, x="total_bill", y="tip", color="time", hover_data=["day", "size"])
# fig.show()
```

## Common mistakes

- **Drawing first, thinking later.** Start from the question.
- **Bar charts that don't start at 0.**
- **Pie charts for comparisons** with many similar slices.
- **Default rainbow colormaps** and red/green as the only distinction.
- **Missing units and sources of numbers** on axes ("sales" in what? per what?).
- **A legend with 12 entries** instead of direct labels or small multiples.
- **The mean as a bar with an error bar** ("dynamite plot") for skewed or small data: it hides the distribution. Show the points or a boxplot.

## Test yourself

<details><summary><b>1. You want to show how the share of mobile, desktop and tablet traffic changed over 24 months. Which chart? Which would you avoid?</b></summary>

It's a **composition over time** question. Good: a 100% stacked area chart, or a line chart of the three shares (each line is the share in %). Small multiples work too. Avoid: 24 pie charts (comparing angles across 24 pies is impossible), and a stacked area of raw counts if the question is about shares (total traffic growth would hide the shift).
</details>

<details><summary><b>2. A bar chart shows conversion rates of 3.1% (old page) and 3.4% (new page), with a y-axis from 3.0 to 3.5. What's the lie factor and how would you redraw it?</b></summary>

Ratio of the bars: (3.4 − 3.0) / (3.1 − 3.0) = 4, so the second bar is 300% taller. Ratio in the data: 3.4 / 3.1 = 1.097, a real increase of 9.7%. Lie factor ≈ 300 / 9.7 ≈ 31: the chart exaggerates the difference about 31 times.

Redraw: bars starting at 0 (the difference will look small, which is honest), or a dot plot with confidence intervals for both rates, or a chart of the **difference** (+0.3 percentage points, +9.7% relative) with its confidence interval. The interval also answers whether the difference is more than noise.
</details>

<details><summary><b>3. A heatmap of a correlation matrix uses the `jet` (rainbow) colormap from −1 to 1. What's wrong and what would you use?</b></summary>

Correlation has a meaningful midpoint (0) and a sign: a **diverging** palette is needed, centred at 0 (e.g. `RdBu_r` with `vmin=-1, vmax=1, center=0`). `jet` has no neutral midpoint, its bright yellow/cyan bands create false boundaries (0.3 and 0.4 can look like different worlds), it's hard for colour-blind readers, and it's unreadable in greyscale. Adding the numbers in the cells (`annot=True`) helps too.
</details>

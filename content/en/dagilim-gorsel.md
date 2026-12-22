## Why this topic?

A mean, a median and a standard deviation squeeze a whole column into three numbers. That's useful, but it throws away the **shape**: is there one peak or two, is there a long tail, are there gaps? To see the shape you need a picture of the **distribution**: where the values sit and how crowded each region is.

There are many ways to draw that picture, and each answers a different question. This page covers the five you will use every day: **histogram**, **KDE**, **ECDF**, **QQ plot**, and the group-comparison family **violin / strip / swarm**. Each also has its own way of misleading you, so we look at those traps too.

> **In real life:** A café owner looks at "average arrival time: 10:36" and decides to put the most staff on shift around 10:30. But customers actually come in two waves: 8:30 (morning coffee) and 13:00 (lunch break). At 10:30 the café is almost empty. A single histogram would have shown that in a second.

## Histogram: counting values in buckets

The idea is the simplest of all: cut the number line into equal **bins**, count how many observations fall into each bin, and draw a bar for each count.

- The **height** of a bar is the count (or the proportion, or the **density**).
- **Density** = proportion ÷ bin width. With the density scale, the total area of the bars is 1. That lets you draw a curve (KDE, normal) on top and compare histograms with different bin widths. Example: 60 of 300 customers fall in a bin 2 hours wide. The proportion is 60/300 = 0.2, the density 0.2/2 = 0.1.

### The bin width trap

The histogram has one knob, the number of bins (or the bin width), and that knob changes the story:

- **Too few bins** (oversmoothing): everything ends up in 3–4 wide bars. Two peaks merge into one, and a gap disappears.
- **Too many bins** (undersmoothing): every bar holds 0, 1 or 2 points. You see dozens of "peaks", and they're all noise.

Rules of thumb for a starting point:

| Rule | Formula | When |
|---|---|---|
| Sturges | $k = \lceil \log_2 n \rceil + 1$ | Small, roughly normal data. Too few bins for large n |
| Square root | $k = \lceil \sqrt{n} \rceil$ | Quick default |
| Freedman-Diaconis | bin width $= 2 \cdot \text{IQR} \cdot n^{-1/3}$ | Skewed data or data with outliers (uses IQR, so it's robust) |

$k$: number of bins; $n$: number of observations; $\lceil\;\rceil$: round up; $\log_2 n$: the power of 2 that gives $n$; IQR: the width of the middle 50%. Example: for $n = 300$, $\log_2 300 \approx 8.2$, round up to 9, add 1: Sturges suggests 10 bins. The square root rule gives $\sqrt{300} \approx 17.3$, so 18 bins.

These are starting points, not answers. **Always try 2–3 different bin counts.** If the shape you see survives across them, it's real.

> **In real life:** A data analyst plots delivery times with the default 10 bins and reports "most deliveries take 20–40 minutes". A colleague tries 50 bins and sees a second peak at 55 minutes: those are orders from one district across the bridge. The default bin count hid an operational problem.

## KDE: a small hill on every point

**KDE (Kernel Density Estimation)** draws a smooth curve instead of bars. The intuition:

1. Put a small bell-shaped hill (the **kernel**, usually a Gaussian) on top of every observation.
2. Add up all the hills.
3. Scale the sum so the area under it is 1.

Where points are crowded, the hills pile up and the curve rises. Where points are rare, the curve stays low.

$$\hat{f}(x) = \frac{1}{n h} \sum_{i=1}^{n} K\!\left(\frac{x - x_i}{h}\right)$$

- $x_i$: the data points; $n$: the number of points; $x$: where the density is computed.
- $K$: the kernel, the shape of the small bump placed on each point (usually a normal curve); $h$: the bandwidth, the width of the bump.

**By hand.** Data 1, 2, 4 and $h = 1$. At $x = 2$ the three hills have heights 0.242 (from 1), 0.399 (from 2) and 0.054 (from 4). The sum is 0.695; divide by three: 0.23. At $x = 6$ only the hill of 4 reaches a little: 0.054/3 ≈ 0.02. The curve is high near the points and low far away.

The width of each hill is the **bandwidth** $h$. It plays exactly the role the bin width plays in a histogram:

- **Small h:** every point gets its own spike. Noisy.
- **Large h:** everything melts into one smooth hill. Real peaks disappear.
- Default (Silverman's rule): $h = 0.9 \cdot \min(s, \text{IQR}/1.34) \cdot n^{-1/5}$. Here $s$ is the standard deviation, IQR the width of the middle 50%, $n$ the number of points, and $\min$ means take the smaller one. Dividing the IQR by 1.34 puts it on the same scale as the standard deviation for normal data.

KDE has one more trap: the curve "leaks" past the edges of the data. A KDE of delivery times can show density below 0 minutes, and a KDE of exam scores can show density above 100. The data can't be there, the hills just spill over. (Fix: `cut=0` in seaborn, or a boundary-corrected KDE, or simply knowing to ignore that region.)

> **In real life:** A real-estate site shows a smooth KDE of flat prices per neighbourhood. In one neighbourhood the curve has two humps: older flats and new luxury builds. A KDE draws this more cleanly than a histogram, and it's easier to overlay 5 neighbourhoods as 5 curves than as 5 histograms.

## ECDF: the curve of "how many are at most x?"

The **ECDF (Empirical Cumulative Distribution Function)** answers one question for every x: **what fraction of the data is ≤ x?**

$$\hat{F}(x) = \frac{\#\{x_i \le x\}}{n}$$

- $\#\{x_i \le x\}$: the number of data points less than or equal to $x$; $n$: the total number of points.

Draw it by sorting the data and climbing by $1/n$ at each point. The result is a staircase from 0 to 1.

**By hand.** Five deliveries: 12, 15, 15, 20, 30 minutes. Three took 15 minutes or less: $\hat{F}(15) = 3/5 = 0.6$. At 20 minutes it is 4/5 = 0.8.

How to read it:
- **Percentiles straight off the curve:** go across from 0.5 on the y-axis to the curve, then down: that's the median. From 0.9: the 90th percentile (P90).
- **Steep part** = many points in that range (where a histogram would have a peak).
- **Flat part** = a gap, no data there.
- **Comparing groups:** when two ECDFs are drawn together, the curve further to the **right** belongs to the group with larger values. If they cross, the comparison depends on the part of the distribution you care about.

Why use it? There's **no bin or bandwidth** choice: every point is drawn as it is. You lose no information, even with very little data.

> **In real life:** A web team measures page load times. Management asks "what share of users wait less than 2 seconds?" Find 2 s on the x-axis of the ECDF and read the y-value: 0.83. That's the answer, 83%. The SLA "P95 < 3 s" is checked the same way: go across from 0.95 and see where you land.

The ECDF is also the basis of the **Kolmogorov-Smirnov test**: the test statistic is the largest vertical gap between two ECDFs (or between an ECDF and a theoretical CDF). We'll see it in the hypothesis testing part.

## QQ plot: does my data fit a normal?

Many methods (the t-test, the confidence intervals of linear regression, some anomaly rules) assume normality. Squinting at a histogram is a poor test. A **QQ plot (quantile-quantile plot)** makes the comparison precise.

How it's built:
1. Sort the data: $x_{(1)} \le x_{(2)} \le \dots \le x_{(n)}$.
2. For each position $i$, compute where a standard normal would put the $i$-th of $n$ points: $z_i = \Phi^{-1}\!\left(\frac{i - 0.5}{n}\right)$. $\Phi^{-1}$ answers "below which z value does this share of the data lie?". Example: for the smallest of 10 points, $(1 - 0.5)/10 = 0.05$ and $\Phi^{-1}(0.05) = -1.64$.
3. Plot the pairs $(z_i, x_{(i)})$.

If the data are normal, the points fall on a **straight line** (the slope is the SD, the intercept is the mean). Every deviation from the line has a meaning:

<!-- fig:qqzoo -->

| Shape on the QQ plot | Meaning |
|---|---|
| Straight line | Close to normal |
| Bends upward (convex, "banana") | Right-skewed: the right tail is too long |
| Bends downward (concave) | Left-skewed |
| S shape: right end up, left end down | Heavy tails (high kurtosis): extremes are more frequent than normal |
| Reverse S: ends curl in toward the line | Light tails (e.g. uniform) |
| A step / plateau in the middle | Bimodal, or gaps in the data |
| A few points far off at one end | Outliers |

Wiggling at the very ends is normal for small samples (the extremes are noisy). Look at the **overall pattern**, not at 2–3 points.

> **In real life:** A risk team checks whether daily returns are normal before using a normal distribution to answer "how much could we lose on a bad day?". The histogram looks bell-shaped, but in the QQ plot the bottom-left points plunge far below the line. The bad days are worse than the normal predicts, so the model underestimates the risk. They switch to a distribution that leaves more room for extreme days.

QQ plots aren't only for the normal: you can compare against any distribution (e.g. exponential for waiting times), or compare two samples to each other (quantiles of group A vs group B).

## Try it: the same data, four views

<!-- sim:distview -->

Things to try:
- "Café arrival time", bins = 3: one wide hump. Bins = 20: two peaks. Bins = 80 with n = 30: random teeth.
- Set the bandwidth to 0.2×, then to 3×. Same data, three different stories.
- "Daily stock return": the histogram looks like a fairly normal bell, but the QQ plot shows both ends flying off the line.
- ECDF and QQ plot have no smoothing knob. That's why they are the "honest" views.

## Violin, strip and swarm: comparing groups

The boxplot is great for comparing many groups side by side, but it shows only 5 numbers. It's **blind to bimodality**:

<!-- fig:violin -->

- **Violin plot:** a KDE mirrored on both sides, one violin per group. It shows the shape (two bellies = two peaks). It inherits KDE's bandwidth and edge-leak traps.
- **Strip plot:** every observation is a dot, with a little random vertical **jitter** so dots don't sit on top of each other. Honest, but crowded when n is large.
- **Swarm plot (beeswarm):** like a strip plot, but the dots are pushed aside so none overlap. The width of the swarm shows the density. Ideal for n up to a few hundred per group; unreadable with thousands.
- **Combined:** a common, very good choice is **box + strip** (or violin + strip) on top of each other: the summary and the raw data together.

| Number of points per group | Good choice |
|---|---|
| < 30 | Strip or swarm (show every point; a summary is unreliable) |
| 30 – 500 | Box + strip, swarm, or violin |
| > 500 | Violin, boxplot, or histogram/KDE per group |

> **In real life:** Two call-centre teams have the same median satisfaction (50) and the same box. The violin shows Team A has two bellies: customers are either delighted or furious. Digging in, the team turns out to have two shifts: the night shift answers in 30 seconds, the day shift makes people wait 15 minutes. The boxplot alone would have said "the teams are the same".

## Which chart for which question?

| Question | Chart |
|---|---|
| What does one column look like? | Histogram (try several bin counts) + KDE |
| What % are below x? What is P90? | ECDF |
| Is it normal? Are the tails heavy? | QQ plot |
| Compare 2–5 groups' shape | Overlaid KDEs, or ECDFs |
| Compare many groups | Boxplot / violin side by side |
| Very little data | Strip / swarm, or ECDF |

## Where it shows up in ML

This table is a bridge to later topics. If you don't know these model names yet, you can skip it for now.

| Place | Why look at the distribution |
|---|---|
| EDA | Every numeric feature gets a histogram/KDE: skew, outliers, impossible values (age = 250), spikes at 0 or −999 (missing codes) |
| Feature engineering | Long right tail → log transform; bimodal → maybe a hidden category |
| Train vs test / drift | Overlaid KDEs or ECDFs of a feature in training and in production; the KS statistic measures the gap |
| Regression diagnostics | QQ plot of the residuals: heavy tails → outliers dominate the loss |
| Classification | KDE of the predicted probabilities for each class: how well are they separated? |
| Anomaly detection | A KDE is itself a density model: low density = unusual point |

## Problems and how to fix them

**1. Bin width hides or invents a shape.**
- *Detect:* draw the histogram with 3 different bin counts (e.g. Sturges, √n, Freedman-Diaconis). If the story changes, the shape isn't settled.
- *Fix:* report the shape that survives across bin counts; add an ECDF next to it as a check.
- *Example:* 300 arrival times, 4 bins → one hump around 10–12. 20 bins → clear peaks at 8:30 and 13:00. ECDF: two steep sections. Conclusion: bimodal, the 4-bin chart was wrong.

**2. KDE leaks past impossible boundaries.**
- *Detect:* the curve shows density below 0 (times, prices, counts) or above 100 (percentages).
- *Fix:* `sns.kdeplot(x, cut=0)` (cuts the curve at the data range), or KDE on log(x) and transform back, or use a histogram.

**3. Heavy tails hidden by a "normal-looking" histogram.**
- *Detect:* QQ plot shows an S shape; excess kurtosis > 1.
- *Fix:* don't use methods that assume normal tails; use robust statistics (median, IQR), a heavy-tailed distribution (Student t), or a robust loss (Huber).

**4. Overplotting: thousands of points turn into one blob.**
- *Detect:* the strip/scatter plot is a solid block of colour.
- *Fix:* transparency (`alpha=0.1`), a sample of points, or switch to violin/KDE/hexbin.

**5. A spike in the histogram that's really a missing-value code.**
- *Detect:* a tall single bar at 0, −1, 999 or 9999.
- *Fix:* check the data dictionary, replace the code with NaN, then redraw.
- *Example:* "income" has 12% of rows at exactly 0. They're customers who left the field empty; after replacing with NaN, the median rises from 14,000 to 18,500.

## Python

```python
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from scipy import stats

rng = np.random.default_rng(0)
arrive = np.where(rng.random(300) < 0.55, rng.normal(8.6, 0.7, 300), rng.normal(13, 0.9, 300))

# Histogram: compare bin rules
fig, ax = plt.subplots(1, 3, figsize=(12, 3))
for a, b in zip(ax, [4, "sturges", "fd"]):
    a.hist(arrive, bins=b, density=True)
    a.set_title(f"bins={b}")

# KDE with different bandwidths (bw_adjust multiplies the default)
for bw in [0.2, 1, 3]:
    sns.kdeplot(arrive, bw_adjust=bw, label=f"bw x{bw}", cut=0)
plt.legend()

# ECDF and reading percentiles
sns.ecdfplot(arrive)
print(np.percentile(arrive, [50, 90]))
print((arrive <= 10).mean())          # share of customers before 10:00

# QQ plot against the normal
stats.probplot(arrive, dist="norm", plot=plt)

# Comparing groups
df = pd.DataFrame({"team": np.repeat(["A", "B"], 70),
                   "score": np.r_[np.where(np.arange(70) % 2, 30, 70) + rng.normal(0, 5.5, 70),
                                  rng.uniform(10, 90, 70)]})
sns.violinplot(data=df, x="score", y="team", inner="quartile")
sns.stripplot(data=df, x="score", y="team", color="k", alpha=0.4, jitter=0.2)
# sns.swarmplot(data=df, x="score", y="team")

# Two-sample KS test: largest gap between the two ECDFs
print(stats.ks_2samp(df.score[df.team == "A"], df.score[df.team == "B"]))
```

## Common mistakes

- **Trusting the library's default bins.** The default (often 10 bins) is a guess. Try several.
- **Comparing count histograms of groups with different sizes.** A group with 10,000 rows will always look "taller" than one with 500. Use `density=True` (or `stat="density"`, `common_norm=False` in seaborn).
- **Reading the KDE's y-value as a probability.** It's a density: it can be greater than 1 (e.g. data between 0 and 0.1). Probability is the **area** under the curve.
- **Calling data "normal" because the histogram looks like a bell.** Heavy tails hide in the edges of a histogram. Look at the QQ plot.
- **Panicking over the last 2–3 points of a QQ plot in a small sample.** The extremes always wobble. Judge the overall pattern.
- **Using a violin plot with 8 points per group.** The KDE invents a smooth shape out of almost nothing. With small n, show the points.

## Test yourself

<details><summary><b>1. With 10 bins a histogram has one peak. With 40 bins it has two clear peaks. With 200 bins (n = 500) it's jagged. Which do you believe, and how would you check?</b></summary>

The 200-bin version is noise (≈ 2.5 points per bin). The real question is 1 peak vs 2. 10 bins may be oversmoothing and merging two peaks. Check it with a bin-free view: in the ECDF, two steep sections separated by a flatter one mean two peaks; in the QQ plot, a step in the middle means the same. Also try a KDE at the default bandwidth. If the two peaks survive at 25, 40 and 60 bins and in the ECDF, they're real.
</details>

<details><summary><b>2. In an ECDF of delivery times, the curve reaches 0.5 at 28 minutes and 0.95 at 61 minutes. The point at 45 minutes has y = 0.8. What do these mean?</b></summary>

- Median delivery time = 28 minutes (half the orders arrive in 28 minutes or less).
- P95 = 61 minutes (95% arrive within 61 minutes; 5% take longer).
- 80% of orders arrive within 45 minutes, so 20% take longer than 45 minutes.

The gap between the median (28) and P95 (61) shows a long right tail: the distribution is right-skewed.
</details>

<details><summary><b>3. A regression's residuals give a QQ plot that is straight in the middle but whose right end climbs well above the line and left end drops well below it. What does that mean for the model and what would you do?</b></summary>

That's the **S shape**: heavy tails. There are more large errors (in both directions) than a normal would predict. Consequences: OLS's MSE loss is dominated by a handful of large residuals, and normal-based confidence and prediction intervals are too narrow.

What to do: look at the rows with the largest residuals (data errors? a missing feature? a separate segment?); try a robust loss (Huber, quantile regression); consider transforming the target (e.g. log); report intervals with bootstrap or with a heavy-tailed distribution.
</details>

## Why this topic?

A **time series** is data obtained by measuring the same quantity repeatedly at equal intervals, where the order of the measurements carries meaning. A shop's daily sales, a city's hourly electricity consumption, a hospital's weekly emergency visits and a sensor's minute-by-minute temperature readings are all time series. In an ordinary table, shuffling the rows breaks nothing; in a time series today's value depends on yesterday's, and mixing up the order destroys most of the information.

Someone looking at a time series for the first time usually sees several movements tangled together: a slow long-run rise or fall, ups and downs that repeat in the same months every year, and small irregular wiggles on top. **Decomposition** is the process of splitting a time series into components that show each of these movements separately. Decomposition is not a forecasting method by itself; it is the first step for understanding the series, interpreting seasonally adjusted figures, finding outliers and building correctly the models we will meet on later pages ([stationarity](#duraganlik), [exponential smoothing](#smoothing), [ARIMA](#arima)).

The questions decomposition answers come up all the time in everyday work. "Our December sales rose 40% over last month; is this real growth or something that happens every December?" can only be answered once the seasonal effect has been separated. The "seasonally and calendar adjusted" unemployment or industrial production figures that statistical offices publish are exactly the product of this process.

**In short:** a time series is a set of measurements whose order matters; decomposition splits the series into a long-run direction, a regular repetition and an irregular remainder, and it is the first step of both interpretation and modelling.

## Components: trend, seasonality, cycle and remainder

In the classical view a time series is thought of as a combination of four parts.

**Trend** is the general direction the series follows in the long run; it is the slowly changing level left after month-to-month or year-to-year fluctuations are removed. A trend need not be a straight line; slowing growth, a saturation curve or a break are also trends.

**Seasonality** is a regular pattern that repeats with a fixed and known period. The calendar sets the period: 12 for monthly data, 4 for quarterly data, 24 for the daily pattern in hourly data and 168 for the weekly pattern. Ice cream sales rising every summer and electricity use peaking every evening around 7 pm are seasonality. On this page we call the seasonal period $m$.

**Cycle** refers to rises and falls whose period is not fixed and that usually stretch over several years. Expansions and contractions of the economy are an example: nobody knows how many years away the next contraction is. What separates a cycle from seasonality is that its period is neither fixed nor known in advance. In practice the cycle is not estimated as a separate component; it stays together with the trend in a **trend-cycle** component.

**Remainder (residual, irregular)** is the irregular part left after the trend and seasonality are removed. In a good decomposition the remainder consists of small wiggles with no clear pattern. If the remainder still shows some regularity (for example a deviation that repeats in the same month every year), the decomposition has missed something.

![Decomposition](gorseller/19_ayristirma.png)

In the figure above the observed series is at the top, followed by the trend, the seasonal component and the remainder. The observed series is the sum of the three components; it is worth watching the scales, because the waves of the seasonal component are as large as the waves in the observed series, while the remainder moves within a much smaller range.

**In short:** the trend is the slowly changing level, seasonality is a repetition with a fixed period, a cycle is a long fluctuation with no fixed period, and the remainder is the irregular part left over; in practice the cycle is left inside the trend.

### Seeing seasonality: the seasonal subseries plot

The simplest way to see seasonality is the **seasonal subseries plot**. The values of each season (month or quarter) are drawn **in a separate small chart**, in order of year, and the mean of each is shown with a horizontal line.

Example: an ice cream shop's quarterly sales over 3 years (thousand units).

| Quarter | Year 1 | Year 2 | Year 3 | Mean |
|---|---|---|---|---|
| Q1 | 20 | 22 | 24 | 22.0 |
| Q2 | 40 | 43 | 46 | 43.0 |
| Q3 | 70 | 72 | 75 | 72.3 |
| Q4 | 30 | 31 | 33 | 31.3 |

In the chart, four small lines sit side by side. Two things can be read at once:

- **The mean lines sit at different heights:** Q3 (summer) 72, Q1 (winter) 22. This is the seasonality itself.
- **Each small line rises on its own:** every quarter is a little better than the year before. That is the trend. If one quarter's line behaves differently from the others (say only Q3 falls), the seasonal pattern is changing over time.

In Python, `statsmodels.graphics.tsaplots.month_plot` (monthly data) and `quarter_plot` (quarterly data) draw this chart.

## Additive and multiplicative models

How the components combine is expressed by two basic models. The **additive model** assumes that the seasonal effect and the remainder have a constant size, independent of the level of the series. The **multiplicative model** assumes that the seasonal effect grows in proportion to the level, that is, it stays constant as a percentage.

| Model | Formula | When |
|---|---|---|
| Additive | $O_t = T_t+S_t+R_t$ | The seasonal wave has a constant size |
| Multiplicative | $O_t = T_t\cdot S_t\cdot R_t$ | The wave grows with the trend |
| Pseudoadditive | $O_t = T_t\,(S_t+R_t-1)$ | Multiplicative is needed but the series has values close to zero |

**Terms:**
- $O_t$: the value observed at time $t$. Some sources write $y_t$; it is the same thing.
- $T_t$: the trend (trend-cycle) value at time $t$; it has the same unit as the observed value.
- $S_t$: the seasonal effect at time $t$. In the additive model it has the same unit as the observed value (for example "20 thousand lira above average in December"); in the multiplicative model it is a unitless ratio (for example "1.25 times the average in December").
- $R_t$: the remainder. In the additive model it moves around zero, in the multiplicative model around 1.
- $t$: the time index (1, 2, 3, …); a sequence number, not an actual date.

In the additive model the seasonal effects over one year are taken to sum to zero: $\sum_{j=1}^{m} S_j = 0$. This is a normalisation rule; because the seasonal effect is defined as a "deviation from the average level", the deviations must sum to zero. In the multiplicative model the same rule is that the ratios average to 1: $\frac{1}{m}\sum_j S_j = 1$.

An important property of the multiplicative model is that it becomes additive once logarithms are taken:

$$\log O_t = \log T_t + \log S_t + \log R_t$$

Because the logarithm turns a product into a sum ($\log(ab) = \log a + \log b$), a multiplicative series can be decomposed with additive methods on the log scale, and the results are transformed back with the exponential function. The transformation has a side effect too: in a multiplicative series the noise also grows with the level, while on the log scale it shrinks to a constant size. The more general form of the log is the **Box-Cox transformation**: $w_t = (O_t^{\lambda} - 1)/\lambda$ for $\lambda \ne 0$, and $w_t = \log O_t$ for $\lambda = 0$. Here $\lambda$ sets the strength of the transformation: $\lambda = 1$ leaves the series unchanged (it only subtracts 1), $\lambda = 0.5$ is a mild square-root-like compression and $\lambda = 0$ is the log. $\lambda$ is usually chosen as the value that makes the size of the seasonal wave independent of the level.

The **pseudoadditive** model was developed for cases where a multiplicative structure is needed but the series comes very close to zero in some periods (for example a product that hardly sells in winter). In the multiplicative model a value near zero pushes the seasonal ratio towards zero and makes taking logs impossible; the pseudoadditive model keeps the seasonal and remainder effects as ratios but adds them, which softens the problem.

The simplest way to see which model fits is to plot the series: if the height of the waves stays the same over the years the additive model fits, if it grows with the level the multiplicative model fits. A more objective check is to plot, for each year, the amplitude of the seasonal wave (the difference between the highest and lowest month) against that year's average: if the amplitude grows in proportion to the average, the structure is multiplicative.

**In short:** in the additive model the seasonal effect is a constant amount, in the multiplicative model a constant ratio; the multiplicative model is turned into an additive one by taking logs, and the pseudoadditive model is used when values are close to zero.

## Finding the trend with a moving average

A **moving average** is a smoothing operation that, at each point in time, takes the average of a fixed number of values around that point. The $k$-point centred moving average of a series at time $t$ is the average of the values on both sides of $t$:

$$\hat T_t = \frac{1}{k}\sum_{j=-(k-1)/2}^{(k-1)/2} y_{t+j}$$

**Terms:**
- $\hat T_t$: the trend estimate for time $t$; the hat shows that it is an estimate.
- $k$: the number of observations in the average (the window width); here it is odd, so the window sits exactly in the middle of $t$.
- $y_{t+j}$: the observation $j$ steps away from $t$; a past value if $j$ is negative, a future value if $j$ is positive.

The logic of using a moving average for the trend is this: if a window covers exactly one seasonal period, every season (every month or every quarter) appears exactly once in the window. Because the seasonal effects sum to zero in the additive model, they cancel out in the average, leaving the trend and reduced noise.

There is a catch: the period is 12 for monthly data and 4 for quarterly data, that is, an even number. The middle of an even-width window falls between two observations; a four-quarter average produces a value for "between the second and third quarter". The solution is to average two consecutive four-point averages once more. This is called a **2×4 moving average** (2×12 for monthly data), and its weights can be written out explicitly:

$$\hat T_t = \frac{1}{2}\left[\frac{y_{t-2}+y_{t-1}+y_t+y_{t+1}}{4} + \frac{y_{t-1}+y_t+y_{t+1}+y_{t+2}}{4}\right] = \frac{1}{8}y_{t-2} + \frac{1}{4}y_{t-1} + \frac{1}{4}y_t + \frac{1}{4}y_{t+1} + \frac{1}{8}y_{t+2}$$

**Terms:**
- The two fractions inside the brackets: two separate four-point averages, one from $t-2$ to $t+1$ and one from $t-1$ to $t+2$.
- The $1/8$ weights: the two observations at the ends of the window fall in the same quarter (a year apart); each gets half weight, giving that quarter a full quarter's weight in total.
- The $1/4$ weights: the three observations in the middle; each is a different quarter.

Written this way, it is clear why the seasonal effect disappears. In the window $t-2$ and $t+2$ are the same quarter and their weights sum to $1/8 + 1/8 = 1/4$; each of the other three quarters also gets $1/4$. Since all four quarters receive the same total weight ($1/4$), the seasonal effects, which sum to zero, vanish completely from the average. The same reasoning holds for the 2×12 average in monthly data: the two end observations get $1/24$ and the eleven in the middle get $1/12$.

A moving average also reduces noise. If the noise terms are independent with variance $\sigma^2$, the noise variance of a weighted average is proportional to the sum of the squared weights: $\text{Var}(\sum_j w_j \varepsilon_{t+j}) = \sigma^2 \sum_j w_j^2$. For the 2×4 average this sum is $2 \cdot (1/8)^2 + 3 \cdot (1/4)^2 = 0.219$; the noise variance falls to about one fifth. There are two prices to pay. First, the trend cannot be computed for half a window of observations at the start and end of the series (two at each end for 2×4, six for 2×12). Second, if the trend has a sudden break, the average smears it over several periods.

**In short:** a centred moving average as long as the period gives every season equal weight, so it cancels the seasonal effect and leaves the trend; when the period is even a 2×m average is used and the end observations get half weight.

## Classical decomposition

**Classical decomposition** is the simplest decomposition method, in use since the 1920s; it finds the trend with a 2×m moving average, computes the seasonal effect as each season's average deviation from the trend, and treats what is left as the remainder. The steps of the additive version are:

1. Estimate the trend with a 2×m centred moving average: $\hat T_t$.
2. Subtract the trend from the series: $D_t = y_t - \hat T_t$. This is called the **detrended series**; it contains only the seasonal effect and the remainder.
3. For each season (for example all the Januaries), average the $D_t$ values. These averages are called the **raw seasonal indices**.
4. The raw indices may not sum to exactly zero; subtract the mean of the indices from each so that they sum to zero. These are the seasonal indices $\hat S_j$, and they repeat unchanged every year.
5. Compute the remainder: $\hat R_t = y_t - \hat T_t - \hat S_t$.

In the multiplicative version step 2 divides instead of subtracting ($D_t = y_t / \hat T_t$), step 4 scales the indices so that their average is 1, and step 5 becomes $\hat R_t = y_t / (\hat T_t \hat S_t)$.

### Worked example: a seaside hotel's overnight stays

Suppose a seaside hotel's quarterly overnight stays (in thousands of nights) over three years are:

| Year | Q1 (Jan–Mar) | Q2 (Apr–Jun) | Q3 (Jul–Sep) | Q4 (Oct–Dec) |
|---|---|---|---|---|
| 2023 | 30 | 52 | 70 | 40 |
| 2024 | 34 | 58 | 78 | 44 |
| 2025 | 38 | 62 | 84 | 48 |

Two things are visible at a glance: every year the summer quarter is the busiest and the winter quarter the quietest, and each quarter is a little higher than the same quarter a year before. Decomposition turns these two impressions into numbers.

**Step 1, the trend.** The first point where we can compute the 2×4 average is 2023 Q3, because we need the two previous and the two next observations:

$$\hat T_{2023Q3} = \tfrac{1}{8}\cdot 30 + \tfrac{1}{4}(52 + 70 + 40) + \tfrac{1}{8}\cdot 34 = 3.75 + 40.5 + 4.25 = 48.5$$

The same calculation continues, shifted by one quarter each time. From 2023 Q3 to 2025 Q2 the trend values are 48.5, 49.75, 51.5, 53, 54, 55, 56.25 and 57.5. The first two and the last two quarters have no trend. The trend rises by about 1.3 thousand nights per quarter.

**Step 2, detrending.** We subtract the trend from each observation. For example, for 2023 Q3 $70 - 48.5 = 21.5$, for 2023 Q4 $40 - 49.75 = -9.75$. All the values: 21.5, −9.75, −17.5, 5, 24, −11, −18.25, 4.5.

**Step 3, raw indices.** We average the values that fall in the same quarter. Q1 has two values (−17.5 and −18.25) with mean −17.875; Q2 (5 and 4.5) gives 4.75; Q3 (21.5 and 24) gives 22.75; Q4 (−9.75 and −11) gives −10.375.

**Step 4, normalisation.** These four numbers sum to −0.75; their mean is −0.1875. Subtracting this mean from each gives the seasonal indices Q1 = −17.69, Q2 = 4.94, Q3 = 22.94, Q4 = −10.19, which sum to exactly zero. The interpretation is clear: relative to the trend level, there are about 23 thousand more nights in the summer quarter and about 18 thousand fewer in the winter quarter.

**Step 5, the remainder.** For 2023 Q3 $70 - 48.5 - 22.94 = -1.44$; for 2024 Q3 $78 - 54 - 22.94 = 1.06$. All the remainders lie between −1.44 and 1.06. Given that the observations range from 30 to 84, this is a very small leftover: a trend and a fixed seasonal pattern explain the series almost completely.

If we decompose the same data with the multiplicative model, the seasonal ratios come out as Q1 = 0.668, Q2 = 1.086, Q3 = 1.444, Q4 = 0.802. So the summer quarter is 44% above the trend level and the winter quarter 33% below. We checked these numbers with the `seasonal_decompose` function in Python; the trend, indices and remainders found by hand are exactly the same.

The **seasonally adjusted series** is obtained by removing the seasonal component from the observed series: $y_t - \hat S_t$. In the hotel example the 84 thousand nights of 2025 Q3 become $84 - 22.94 = 61.06$ after seasonal adjustment, while the 62 thousand nights of 2025 Q2 become $62 - 4.94 = 57.06$. Someone looking at the raw figures sees a jump of 22 thousand nights in summer; the adjusted figure says that almost all of it happens every summer and the real increase is about 4 thousand nights.

**In short:** classical decomposition finds the trend with a moving average and the seasonal effect with each season's average deviation; in the hotel example the summer quarter is 23 thousand nights above the trend, while the leftover stays below ±1.5 thousand nights.

### Assumptions and limitations of the classical method, and their fixes

Classical decomposition is simple, but it carries strict assumptions. It is worth knowing how each one causes problems in practice and how it is fixed.

**The seasonal pattern is the same every year.** The method computes a single index per quarter and applies it to all years. Yet consumer habits change: a discount day that did not exist in November ten years ago may now raise November sales noticeably. The fix is a method that lets the seasonal pattern change slowly: STL, X-11 or SEATS.

**There is no trend at the start and end of the series.** In monthly data the trend cannot be computed for the first and last six months. This is especially annoying because the most recent period is usually what people care about most. The fix is a method that uses shorter or asymmetric windows at the ends; STL's loess smoothing produces values at the ends too, and X-13ARIMA-SEATS extends the end of the series with an ARIMA forecast before smoothing.

**It is sensitive to outliers.** A single unusual value enters both the moving average and that season's average deviation, shifting the seasonal index of every year in the same month. In the experiment in the Python section, a single jump of +60 pushed the seasonal value of the other five Junes up by 10.6 units on average. The fix is a robust method whose weights shrink for outliers: robust STL cut this leakage to −0.25.

**It smears sudden breaks in the trend.** If a price change or a competitor's opening causes a sudden drop in the level, the moving average spreads it over 13 months and creates artificial remainders around the break. The fix is to model the break as a known event with a separate variable (as in [ARIMAX](#arima) or the changepoints of [Prophet](#prophet)), or to decompose the periods before and after the break separately.

**It assumes a single seasonal period.** Hourly electricity consumption has both a daily (24 hours) and a weekly (168 hours) pattern. The classical method can separate only one of them. The fix is MSTL, which separates several periods in turn.

**In short:** classical decomposition treats the seasonal pattern as fixed, loses the ends of the series, is sensitive to outliers and works with one period; the fixes for these problems are methods such as STL, robust weights, X-13ARIMA-SEATS and MSTL.

## STL: seasonal and trend decomposition with loess

**STL (Seasonal and Trend decomposition using Loess)** is an additive decomposition method proposed by Cleveland and colleagues in 1990 that estimates the trend and the seasonal component iteratively with locally weighted regression (loess). It differs from the classical method in three important ways: the seasonal pattern can change slowly from year to year, trend values are produced at the start and end of the series too, and optional robust weights suppress the influence of outliers.

### Building block: loess

**Loess (locally estimated scatterplot smoothing)** is a method that, for each point, uses only the observations near that point, gives more weight to the closer ones, fits a small weighted linear regression and takes the value of that regression at the point as the smoothed value. It is like estimating a village's altitude on a map by using only the measurements around the village, not the faraway mountains, and trusting the nearest ones most.

The loess estimate at point $x_0$ is $\hat f(x_0) = a$, where $a$ and $b$ minimise the following weighted sum of squares:

$$\min_{a, b} \sum_{i \in N_q(x_0)} w_i(x_0)\,\big(y_i - a - b\,(x_i - x_0)\big)^2, \qquad w_i(x_0) = \left(1 - \left|\frac{x_i - x_0}{h}\right|^3\right)^3$$

**Terms:**
- $N_q(x_0)$: the set of the $q$ observations nearest to $x_0$; $q$ sets the width of the smoothing. As $q$ grows, more observations enter the average and the curve flattens.
- $w_i(x_0)$: the weight of the $i$-th observation. This function is called the **tricube weight**: the observation at $x_0$ gets weight 1, an observation at the edge of the window gets 0, and the transition in between is smooth.
- $h$: the distance between $x_0$ and the farthest of the $q$ neighbours; the boundary where the weights reach zero.
- $a$, $b$: the level and slope of the local line at $x_0$. Because $x_i - x_0$ is used, $a$ is directly the value of the line at $x_0$.

The benefit of using a local line rather than a local average shows up at the ends of the series. A simple moving average at the last point of the series averages only past observations and systematically underestimates a rising trend; a local line also estimates the slope and so largely removes this bias at the end. This is the theoretical reason why STL can produce a trend all the way to the end of the series.

### Inner loop: alternating estimation of season and trend

STL's inner loop rests on the idea that the season is easy to find once the trend is known and the trend is easy to find once the season is known, and it improves the two in turn over a few rounds. In the first round the trend is taken as zero. Each round consists of these steps:

1. **Detrending:** compute $y_t - T_t$.
2. **Cycle-subseries smoothing:** the detrended series is split into a separate **cycle-subseries** for each season; for monthly data this means 12 subseries (all Januaries, all Februaries, …). Each subseries is smoothed on its own with loess. The ability of the seasonal pattern to change from year to year comes from this step: if January values rise slowly over the years, loess follows that rise. The larger the window $n_s$ in this step (`seasonal` in statsmodels), the more constant the seasonal pattern stays.
3. **Low-pass filter:** when the smoothed subseries are placed side by side, a slow movement leaked from the trend may remain in them. This slow part is found with two successive $m$-point moving averages and one 3-point moving average followed by a loess, and it is subtracted. What remains is the pure seasonal component $S_t$.
4. **Seasonal adjustment:** compute $y_t - S_t$.
5. **Trend smoothing:** the seasonally adjusted series is smoothed with loess to get the new trend $T_t$. The window in this step, $n_t$ (`trend` in statsmodels), sets how flexible the trend is; the default suggested by Cleveland and colleagues is $n_t = \lceil 1.5\,m / (1 - 1.5/n_s) \rceil$, which for monthly data with $n_s = 7$ corresponds to 23 months.

### Outer loop: robust weights

When the inner loop is done, the remainder $R_t = y_t - T_t - S_t$ is computed. Robust STL treats observations with a large remainder as outliers and reduces their weight in the next round. The weights are computed with the **bisquare function**:

$$\rho_t = B\!\left(\frac{|R_t|}{6\,\text{median}(|R|)}\right), \qquad B(u) = \begin{cases} (1 - u^2)^2 & |u| < 1 \\ 0 & |u| \ge 1 \end{cases}$$

**Terms:**
- $\rho_t$: the robust weight of observation $t$; it lies between 0 and 1 and multiplies the loess weights in the next inner loop.
- $\text{median}(|R|)$: the median of the absolute remainders; a measure of the "typical" size of the remainders that outliers do not affect.
- $6\,\text{median}(|R|)$: the cut-off. An observation whose remainder is above this threshold gets zero weight, so it is ignored entirely in the next round. Because the median absolute deviation is about $0.67\sigma$ for a normal distribution, the cut-off is about $4\sigma$.
- $B(u)$: the bisquare function; close to 1 for small remainders and falling smoothly to zero as the threshold approaches.

This idea is an instance of the general approach known in statistics as **iteratively reweighted least squares (IRLS)**: first an ordinary estimate is made, the weights of observations with large remainders are reduced, and the estimate is repeated. As a result an outlier does not leak into the seasonal and trend components; it stays entirely in the remainder, where it is easy to find.

### Several seasons: MSTL

**MSTL (Multiple STL)** is a generalisation that decomposes series with several seasonal periods by separating each period with STL in turn, from short to long, and repeating this a few rounds. In hourly electricity load, first the 24-hour daily pattern and then the 168-hour weekly pattern is separated; in each round, while one pattern is estimated, the others are used with the series already removed of them. In the Python experiment, on a series with a true daily amplitude of 160 and a weekday–weekend difference of 40, MSTL found 161.5 and 41.0.

**In short:** STL finds the trend and the season alternately by smoothing each seasonal subseries and the seasonally adjusted series with loess; the robust version lowers the weight of observations with large remainders using the bisquare function, and MSTL separates several periods in turn.

## Strength of trend and seasonality

After decomposition, the question "how clear is the trend in this series and how strong is the seasonality?" can be answered numerically. The measures proposed by Wang, Smith and Hyndman (2006) express how dominant a component is relative to the remainder through variance ratios:

$$F_T = \max\!\left(0,\; 1 - \frac{\text{Var}(R_t)}{\text{Var}(T_t + R_t)}\right), \qquad F_S = \max\!\left(0,\; 1 - \frac{\text{Var}(R_t)}{\text{Var}(S_t + R_t)}\right)$$

**Terms:**
- $F_T$: trend strength, between 0 and 1. Close to 1 means almost all the movement in the seasonally adjusted series comes from the trend.
- $F_S$: seasonal strength; close to 1 means almost all the movement in the detrended series comes from the regular seasonal pattern.
- $\text{Var}(T_t + R_t)$: the variance of the seasonally adjusted series.
- $\text{Var}(S_t + R_t)$: the variance of the detrended series.
- $\max(0, \cdot)$: if the remainder's variance exceeds the component's, the ratio could be negative; in that case the strength is taken as zero.

The logic is this: if the trend is strong, $T_t + R_t$ varies over a wide range and the remainder's variance is small beside it. If there is no trend, $T_t + R_t$ consists almost only of the remainder, the ratio approaches 1 and the strength falls to zero.

In the hotel example, over the eight quarters where the trend was computed, the variance of the remainders is 0.62, the variance of the seasonally adjusted series is 10.61 and that of the detrended series is 276.9. This gives $F_T = 1 - 0.62/10.61 = 0.94$ and $F_S = 1 - 0.62/276.9 = 0.998$. The seasonality is almost perfect; the trend is also strong but not as dominant as the season, because over three years the trend rose by 9 thousand nights in total, while the seasonal wave swings over a range of 40 thousand nights.

These measures are useful in practice when working with many series. Ranking a retailer's 5000 product sales series by seasonal strength quickly shows which products need a seasonal model and for which a simple average is enough.

**In short:** trend and seasonal strength measure, as a number between 0 and 1, how dominant the component is relative to the remainder; in the hotel series the seasonal strength is 0.998 and the trend strength 0.94.

## Deterministic and stochastic trend

So far we have defined the trend as "what remains after smoothing". In time series theory the trend has two different meanings, and which one holds decides which model to choose.

A **deterministic trend** is a fixed function of time, such as $y_t = \beta_0 + \beta_1 t + \varepsilon_t$. The series moves around this line and deviations are not permanent; a shock dies out after a while and the series returns to the line. This viewpoint expresses seasonality with deterministic models from the same viewpoint: a separate constant for each month (the seasonal means model) or sine and cosine terms (the cosine trend) are estimated with a regression. In this approach, decomposition is really the estimation of a regression's coefficients.

A **stochastic trend** is a trend formed by the accumulation of random shocks. Its simplest example is the **random walk**: $y_t = y_{t-1} + \varepsilon_t$. Here each shock is added to the series permanently and there is no line for the series to return to. Stock indices and many macroeconomic series behave this way. Fitting a straight line to a series with a stochastic trend is misleading; the series wanders not around a line but around its own past.

The two kinds of trend can look very similar on a short plot. Testing the difference between them (unit root tests) and removing a stochastic trend by differencing is the subject of the next page, [stationarity](#duraganlik). For decomposition the consequence is this: STL and the classical method show both kinds of trend as "a smooth curve" and do not distinguish them; at the forecasting stage the distinction matters a great deal, because a deterministic trend can be extended into the future, while the future of a stochastic trend is uncertain and the forecast interval widens over time.

**In short:** a deterministic trend is a fixed function of time and shocks die out; a stochastic trend is the accumulation of shocks and shocks are permanent; decomposition does not distinguish them, this is done with stationarity tests.

## Where do the sources differ?

| Topic | Difference | What to do |
|---|---|---|
| Modelling seasonality | Classical time series books handle seasonality with deterministic regression terms (monthly constants, cosines) or seasonal ARIMA and treat decomposition as a preliminary analysis tool; Forecasting textbooks cover decomposition in detail with STL and seasonal strength measures | Use decomposition to understand the series and to adjust it seasonally; for forecasting, put seasonality inside the model (SARIMA, ETS, Fourier terms) |
| The cycle component | Some textbooks count four components (trend, cycle, season, irregular); STL and most software leave the cycle inside the trend | Do not look for waves without a fixed period as a separate component; interpret them as trend-cycle |
| The place of classical decomposition | Modern forecasting books present the classical method as a historical method that is no longer recommended; many trainings still build on it | Use the classical method to learn the logic, and STL or X-13ARIMA-SEATS for real analysis |
| The remainder in the multiplicative model | Some sources give the multiplicative remainder as $y/(T\cdot S)$, some software as a difference on the log scale | Check which scale is used when comparing; a remainder of $0.05$ on the log scale is about a 5% deviation |
| Normalising seasonal indices | Sum zero for the additive model and mean 1 for the multiplicative are common; some older sources write that the multiplicative indices sum to $m$ | These are the same thing ($\sum S_j = m \Leftrightarrow$ mean 1); do not be thrown by formulas that look different |

**In short:** the sources differ on whether seasonality is handled with regression or decomposition, on whether the cycle is a separate component, and on whether the classical method is still recommended.

## Simulation: try decomposition yourself

The simulation generates an eight-year monthly series. You choose the shape of the trend, the size of the seasonal wave, the noise and the number of outliers. Because we know the true components, you can compare the trend and seasonal pattern found by the method you choose with the true ones (grey dashed lines). The tiles below show the trend and seasonal strength, the average deviation (RMSE) of the seasonal component found from the true one, and the correlation of the remainder with the seasonal component. In a good decomposition this correlation should be close to zero; if the remainder moves with the season, the seasonal pattern has been captured wrongly.

<!-- sim -->

A few things worth trying:

- **Default settings (classical method):** the seasonal error is about 0.4 and the method finds the true pattern very well. But notice in the top chart that the orange trend is missing in the first and last six months.
- **Set the number of outliers to 3:** the seasonal error rises to 1.7 with the classical method and to 3.1 with STL; the green line drifts from the truth in the months where the outliers fall, in every year. When you switch the method to "robust STL", the error falls to 0.9 and the outliers stay in the remainder as red, lonely long bars. Over different noise seeds the classical method's error stays between 1.5 and 2.1 and robust STL's between 1.0 and 1.5.
- **Make the model multiplicative, raise the amplitude to 20, classical method:** the correlation between the remainder and the season becomes −0.90 in the early years and +0.90 in the late years. A fixed seasonal pattern is too large for the small wave of the early years and too small for the large wave of the late years, and the error moves with the season. When you set the transform to log, the correlations fall to +0.33 and −0.19.
- **Decompose the same multiplicative series with STL:** the correlation stays near zero even without logs, because STL smooths each month's values across the years separately with loess and can follow the growing amplitude. Even if you raise the seasonal window to 15 years, the result changes little, because on an eight-year series loess can still follow a linear growth.
- **Set the trend shape to "break in the middle":** the sudden drop in the trend is spread over several months by both the classical method and STL, and the remainders grow around the break. Decomposition cannot know about a break; it has to be modelled with a separate variable.
- **Set the seasonal amplitude to 0:** the seasonal strength falls to about 0.3. Even when there is no season in the data, the method extracts a small "seasonal pattern" from the noise; this is why a pattern found in a series with low seasonal strength should not be interpreted.

**In short:** the classical method works well on clean data but is fragile against outliers and a growing seasonal wave; robust STL keeps outliers in the remainder, and the log transform and STL's flexible seasonal pattern capture the growing wave.

## In Python

We ran four experiments: trend and seasonal strength with STL on the Mauna Loa CO₂ measurements; how much a single outlier leaks into the seasonal component under the classical method, STL and robust STL; the effect of the log transform on a multiplicative series; and separating two seasons in hourly electricity load with MSTL. First we check the hand calculation of the hotel example.

```python
import numpy as np, pandas as pd, warnings
warnings.filterwarnings("ignore")
import statsmodels.api as sm
from statsmodels.tsa.seasonal import seasonal_decompose, STL, MSTL

# 0) Hotel example: checking the values found by hand
hotel = pd.Series([30, 52, 70, 40, 34, 58, 78, 44, 38, 62, 84, 48], dtype=float,
                  index=pd.period_range("2023Q1", periods=12, freq="Q").to_timestamp())
r = seasonal_decompose(hotel, model="additive", period=4)
print("0) Hotel: trend", r.trend.dropna().round(2).tolist())
print("   seasonal indices", r.seasonal.iloc[:4].round(2).tolist())
print("   multiplicative ratios", seasonal_decompose(hotel, model="multiplicative", period=4).seasonal.iloc[:4].round(3).tolist())

def strength(trend, seas, resid):
    r = resid.dropna(); i = r.index
    Ft = max(0, 1 - r.var() / (trend[i] + r).var())
    Fs = max(0, 1 - r.var() / (seas[i] + r).var())
    return round(float(Ft), 3), round(float(Fs), 3)

# 1) CO2
co2 = sm.datasets.co2.load_pandas().data["co2"].resample("MS").mean().interpolate()
co2 = co2["1960":"2000"]
st = STL(co2, period=12, robust=True).fit()
print("\n1) CO2 (1960-2000) STL")
print("   trend strength, seasonal strength:", *strength(st.trend, st.seasonal, st.resid))
amp = st.seasonal.groupby(st.seasonal.index.year).agg(lambda x: x.max() - x.min())
print("   seasonal amplitude 1960, 1980, 2000:", round(amp[1960], 2), round(amp[1980], 2), round(amp[2000], 2))
print("   trend rise 1960->2000 (ppm):", round(st.trend.iloc[-1] - st.trend.iloc[0], 1))

# 2) outlier: monthly shop sales, a one-off campaign in June 2022
rng = np.random.default_rng(1)
idx = pd.date_range("2018-01-01", periods=72, freq="MS")
t = np.arange(72)
true_s = 10 * np.sin(2 * np.pi * t / 12)
y = 100 + 0.5 * t + true_s + rng.normal(0, 2, 72)
y[53] += 60  # 2022-06
y = pd.Series(y, idx)
rows = []
for name, res in [("Classical", seasonal_decompose(y, period=12)),
                  ("STL", STL(y, period=12).fit()),
                  ("Robust STL", STL(y, period=12, robust=True).fit())]:
    S = res.seasonal.values
    err = np.sqrt(np.mean((S - true_s) ** 2))
    jun = S[[5, 17, 29, 41, 65]].mean() - true_s[5]
    rows.append([name, round(err, 2), round(jun, 2), round(res.resid.values[53], 1)])
print("\n2) How much does a single outlier (+60) leak into the seasonal component?")
print(pd.DataFrame(rows, columns=["method", "seasonal RMSE", "leak into other Junes", "remainder in outlier month"]).to_string(index=False))

# 3) multiplicative series: additive vs log
yy = (50 + 2 * t) * (1 + 0.3 * np.sin(2 * np.pi * t / 12)) * np.exp(rng.normal(0, .03, 72))
yy = pd.Series(yy, idx)
ra = STL(yy, period=12).fit(); rl = STL(np.log(yy), period=12).fit()
sd = lambda r: [round(float(r.resid[str(yr)].std()), 3) for yr in (2018, 2023)]
print("\n3) Growing seasonality: yearly sd of the remainder (2018, 2023)")
print("   additive STL:", *sd(ra), "  log + STL:", *sd(rl))

# 4) MSTL: hourly electricity load with daily and weekly cycles
h = pd.date_range("2025-01-01", periods=24 * 7 * 8, freq="h")
th = np.arange(len(h))
load = 500 + 0.05 * th + 80 * np.sin(2 * np.pi * th / 24 - 1.5) + 40 * (h.dayofweek < 5) + rng.normal(0, 15, len(h))
load = pd.Series(load, h)
m = MSTL(load, periods=(24, 24 * 7)).fit()
print("\n4) MSTL: hourly load (remainder sd:", round(m.resid.std(), 1), ")")
w = m.seasonal["seasonal_168"]; d = m.seasonal["seasonal_24"]
print("   weekday - weekend difference (weekly component):", round(w[h.dayofweek < 5].mean() - w[h.dayofweek >= 5].mean(), 1), "(true 40)")
print("   amplitude of the daily component's hourly profile:", round(d.groupby(h.hour).mean().max() - d.groupby(h.hour).mean().min(), 1), "(true 160)")
```

Output:

```
0) Hotel: trend [48.5, 49.75, 51.5, 53.0, 54.0, 55.0, 56.25, 57.5]
   seasonal indices [-17.69, 4.94, 22.94, -10.19]
   multiplicative ratios [0.668, 1.086, 1.444, 0.802]

1) CO2 (1960-2000) STL
   trend strength, seasonal strength: 1.0 0.986
   seasonal amplitude 1960, 1980, 2000: 6.29 6.18 5.64
   trend rise 1960->2000 (ppm): 53.4

2) How much does a single outlier (+60) leak into the seasonal component?
    method  seasonal RMSE  leak into other Junes  remainder in outlier month
 Classical           3.26                  10.57                        43.4
       STL           3.81                   7.23                        37.7
Robust STL           1.09                  -0.25                        59.4

3) Growing seasonality: yearly sd of the remainder (2018, 2023)
   additive STL: 1.084 3.312   log + STL: 0.014 0.019

4) MSTL: hourly load (remainder sd: 11.7 )
   weekday - weekend difference (weekly component): 41.0 (true 40)
   amplitude of the daily component's hourly profile: 161.5 (true 160)
```

What the results show:

- **Hotel example:** the trend found by hand (from 48.5 to 57.5), the seasonal indices (−17.69, 4.94, 22.94, −10.19) and the multiplicative ratios (0.668, 1.086, 1.444, 0.802) match the library's results exactly.
- **CO₂:** trend strength 1.00, seasonal strength 0.986. Atmospheric CO₂ rose by 53.4 ppm in 40 years; the yearly seasonal wave (plants in the northern hemisphere taking up CO₂ in the summer months) repeats every year with an amplitude of about 6 ppm, and the amplitude fell slightly from 6.29 to 5.64. STL's ability to let the seasonal pattern change is what lets us see this small change; the classical method would give the same amplitude every year.
- **Outlier:** a single +60 campaign month pushes the seasonal value of every other June up by 10.6 units with the classical method and by 7.2 with non-robust STL. With robust STL the leak is −0.25; the remainder in the outlier month is 59.4, so almost all of the added 60 stays in the remainder. With the non-robust methods the remainder stays at 38–43, because part of the jump was spread into the season and the trend.
- **Growing seasonality:** with additive STL the remainder's standard deviation is 1.08 in 2018 and 3.31 in 2023; the remainder triples together with the level. Part of this comes from the seasonal pattern not being followed perfectly, but most of it comes from the noise growing with the level too. On the log scale both years are around 0.014–0.019, that is, a constant deviation of about 1.5–2%.
- **MSTL:** the amplitude of the daily pattern was found as 161.5 (true 160) and the weekday–weekend difference as 41.0 (true 40). Two different periods in a single series were separated without mixing.

**In short:** our hand-made classical decomposition matches the library exactly; on real data STL captures a changing seasonal amplitude, robust STL keeps the outlier in the remainder, the log transform stabilises growing noise and MSTL separates two nested seasons.

## Common problems and how to fix them

**The period was chosen wrongly.** In weekly data the period may be 52 (for the yearly pattern), in daily data 7 (weekly pattern) or 365 (yearly pattern); a wrong period produces a meaningless seasonal component. Fix: set the period from the calendar that generates the data, and if unsure look at the lag where the [ACF plot](#acf-pacf) or the [periodogram](#sinyal) peaks. In weekly data a year is 52.18 weeks, so running STL with 52 can drift over the years; in that case a regression with Fourier terms is more suitable.

**The seasonal component is noisy and different every year.** STL's seasonal window may be too small; the pattern starts to follow the noise. Fix: increase the `seasonal` parameter (it must be odd, for example 13 or 21). If you know the pattern should not change, a very large value gives a fixed pattern similar to the classical method.

**The trend swallows part of the season.** If the trend window is too small, the trend follows the seasonal waves too and the seasonal component weakens. Fix: choose the `trend` parameter at least 1.5 times the period; the default is usually good.

**The series has zero or negative values but the wave grows with the level.** Logs cannot be taken. Fix: use a shifted log such as $\log(y + c)$, a Box-Cox transformation with $\lambda > 0$, or the pseudoadditive model; for count data the square root transform is also a good option.

**There are missing values.** The classical method and STL need an equally spaced series without gaps. Fix: fill short gaps with linear or seasonal interpolation (using the same month in neighbouring years), mark long gaps with a separate variable and do not interpret the decomposition in that region.

**Holidays and calendar effects mix with the season.** Ramadan and Eid move forward by about 11 days each year; a fixed monthly seasonal pattern cannot capture them, and their effects spread into the remainder or into the wrong months. Likewise the number of working days in a month affects sales. Fix: remove calendar variables such as holidays and working-day counts with a regression before decomposing (X-13ARIMA-SEATS does this built in), or use a method that models holiday effects separately, such as [Prophet](#prophet).

**The last few values of the decomposition change when new data arrives.** The trend and seasonal values at the end of the series rely only on the past; they are recomputed and change when new observations come in. This is called **revision**, and it is why the seasonally adjusted figures of official statistics are corrected later. Fix: do not treat the decomposition of the latest period as certain; when training a model, decompose at each past moment using only the data known up to that moment, otherwise there is [data leakage](#leakage).

**In short:** set the period from the calendar, tune the STL windows to the data, use Box-Cox or a square root instead of the log on data with zeros, remove calendar effects beforehand and remember that the values at the end of the series will be revised.

## Test yourself

<details><summary>1. A café's daily sales rise clearly every Saturday. What is the period, and is this pattern seasonality or a cycle?</summary>

The period is 7 days. Because the period is fixed and known from the calendar, this pattern is seasonality; a cycle is a long fluctuation without a fixed period.
</details>

<details><summary>2. In a 2×12 moving average on monthly data, what is the weight of the two end observations, and why do they get half weight?</summary>

Each gets $1/24$ and the eleven observations in the middle get $1/12$. The two end observations fall in the same month a year apart; their half weights add up to $1/12$, giving that month the same weight as the others. So every month gets equal weight and the seasonal effects, which sum to zero, vanish from the average.
</details>

<details><summary>3. In a quarterly series the raw seasonal indices are 6, −2, −8 and 3. What are the normalised additive indices?</summary>

The sum is −1 and the mean −0.25. Subtract −0.25 from each (that is, add 0.25): 6.25, −1.75, −7.75, 3.25. They sum to zero.
</details>

<details><summary>4. A shop's December sales are 1.3 times the trend level. If the trend is 200 thousand lira, what are the expected December sales? If actual sales are 280 thousand lira, what is the multiplicative remainder and what does it mean?</summary>

Expected sales are $200 \cdot 1.3 = 260$ thousand lira. The remainder is $280 / 260 \approx 1.077$; sales came in about 7.7% above what the trend and the season would suggest.
</details>

<details><summary>5. In a series the remainder variance is 4, the variance of the seasonally adjusted series is 5 and that of the detrended series is 100. What are the trend and seasonal strengths? How do you interpret the series?</summary>

$F_T = 1 - 4/5 = 0.2$ and $F_S = 1 - 4/100 = 0.96$. The series has strong seasonality but a weak trend; most of the movement in the seasonally adjusted series comes from the remainder. A seasonal model without a trend, or with a weak one, may be enough for forecasting.
</details>

<details><summary>6. In robust STL the median of the absolute remainders is 2. What are the weights of two observations with remainders 6 and 15?</summary>

The cut-off is $6 \cdot 2 = 12$. For the observation with remainder 6, $u = 0.5$ and the weight is $(1 - 0.25)^2 = 0.5625$. The observation with remainder 15 lies above the cut-off, so its weight is zero; it does not enter the trend and seasonal estimate at all in the next round.
</details>

<details><summary>7. Two series both seem to have risen steadily over the past five years. One has a deterministic trend, the other is a random walk. How do they behave differently after a large negative shock?</summary>

The series with a deterministic trend stays below the line for a while after the shock but returns to it over time; the effect of the shock dies out. In the random walk the shock is permanent: the series continues from a new, lower level and shows no tendency to return to the old line. The difference matters for forecasting too; the forecast interval of a deterministic trend stays the same width, while that of a random walk widens over time.
</details>

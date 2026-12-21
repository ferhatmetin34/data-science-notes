## Why this topic exists

In a time series, observations are not independent of each other: today's sales resemble yesterday's, and this hour's sensor reading resembles the previous hour's. Most methods on the earlier pages assume that observations are independent and that their order does not matter. **Anomaly detection in time series** is the task of deciding whether a value is anomalous while taking into account its time, past values and the seasonal pattern. The same value can be ordinary at one time and highly anomalous at another: 600 visits an hour at 3 a.m. is normal for a site, but at 12 noon it may show that the site has gone down.

Three kinds of anomaly are distinguished in time series. A **point anomaly** is a sudden spike that appears at a single time and disappears at once. A **contextual anomaly** is an observation whose value is ordinary on its own but unexpected for its time. A **collective anomaly or change point** is a run of observations that are unusual together rather than one by one; its most common form is a lasting shift in the level of the series. Fox (1972) also splits point anomalies into two: an **additive outlier** corrupts only that observation, while an **innovational outlier** enters the process noise and its effect spreads to later values.

**In short:** in a time series, outlyingness is defined relative to time; sudden spikes, values that do not fit their time and lasting shifts call for different methods.

## Why the raw z-score is not enough

The simplest approach is to compute the mean and standard deviation of the series and look at each value's z-score. Autocorrelation breaks this approach in two ways. First, an autocorrelated series makes long swings on its own and its **variance grows**. In an AR(1) process of the form $y_t = \phi\,y_{t-1} + \varepsilon_t$ ([ARIMA](#arima)):

$$\operatorname{Var}(y_t) = \frac{\sigma^2}{1 - \phi^2}$$

**Terms:**
- $\phi$: the autocorrelation coefficient; how much today's value depends on yesterday's ($|\phi| < 1$).
- $\varepsilon_t$: the new noise (innovation) at each step; its variance is $\sigma^2$.

With $\phi = 0.8$ the standard deviation of the series is $1/\sqrt{0.36} = 1.67$ times that of the noise. The limits widen, and real spikes get lost inside them. Second, the natural swings of the series can wander far from the mean, and the raw z-score mistakes these swings for outliers. In the experiment below the raw z-score exceeds 3 five times, but none of these are the two injected spikes; the spikes' z-scores are only 1.82 and 2.76.

**In short:** autocorrelation inflates the variance of the series and creates natural swings; the raw z-score both misses real spikes and mistakes the swings for outliers.

## Detection based on forecast residuals

The fix is to compare each value with the value expected from the past. A time series model forecasts the next value at each step, and the **forecast residual** $e_t = y_t - \hat y_{t \mid t-1}$ is the part of the value the past cannot explain. If the model is right, the residuals are independent noise with variance $\sigma^2$, and all methods developed for independent data can be applied to them. The model can be ARIMA, [Prophet](#prophet), a state space model ([Kalman filter](#kalman)) or a neural network; the logic is the same.

### Worked example

In an AR(1) process with $\phi = 0.8$ and $\sigma = 1$, let the previous value be $-2$. The forecast is $0.8 \times (-2) = -1.6$. If the observed value is $4$, the residual is $4 - (-1.6) = 5.6$, that is, 5.6 standard deviations: a clear anomaly. The raw z-score of the same value is $4/1.67 = 2.4$ and stays below the threshold of 3. The value is not very large on its own; what is anomalous is such a large jump after the previous value.

### A spike leaking into the next residual

Residual-based detection has a side effect. Let there be an additive outlier of size $a$ at time $t$. Since the next forecast is made from this corrupted value:

$$e_t = \varepsilon_t + a, \qquad e_{t+1} = \varepsilon_{t+1} - \phi\,a$$

**Terms:**
- $a$: the size of the additive outlier; it corrupts only the observation at time $t$.
- $e_{t+1}$: the residual of the next step; since the forecast $\phi y_t$ is made from the corrupted $y_t$, it shifts by $-\phi a$.

With $a = 4$ and $\phi = 0.8$, the residual after the spike is $-3.2$ on average and can raise a second (opposite-sign) alarm. In the experiment below the residual of the spike at 250 is 4.20 and that of the next step $-3.24$. The fix is to replace a flagged value with its forecast before using it in the next forecast; this is the basis of robust filtering.

### Seasonality and contextual anomalies

In seasonal series, the residual is computed as the deviation from the seasonal pattern. The series is split into [trend, seasonality and remainder](#ts-bilesenler) (for example with STL), or a profile of the typical past value for each hour, day or month is built; the residual is the value's deviation from this profile. The S-H-ESD method developed at Twitter (Hochenbaum and colleagues, 2017) applies the generalised ESD test to this remainder using the median and MAD instead of the mean and standard deviation, so that outliers do not corrupt the seasonal component and the scale. Contextual anomalies only become visible this way: a night-level value at noon is ordinary on the global z-score because it is close to the mean of the whole series, but highly anomalous relative to the seasonal profile.

**In short:** compare each value with the value expected from the past and the seasonal pattern; since residuals are independent, familiar methods can be applied to them, but spikes leak into the next residual.

## Statistical process control: Shewhart, CUSUM and EWMA

**Statistical process control (SPC)** is the general name for methods that monitor a process statistic over time and raise an alarm when it leaves the range of ordinary fluctuation. They were developed for independent observations; in time series they are applied to residuals (Alwan and Roberts, 1988).

The **Shewhart control chart** judges each observation on its own: it raises an alarm if $|e_t| > 3\sigma$. For independent normal observations the probability of a false alarm at each step is 0.0027, so a false alarm comes on average every 370 steps. It catches large, sudden changes at once but is very slow on small shifts: a 1σ shift crosses the 3σ limit at each step with a probability of only about 2.3%.

**CUSUM** (Page, 1954) accumulates small deviations:

$$S_t^{+} = \max\{0,\ S_{t-1}^{+} + z_t - k\}, \qquad S_t^{-} = \max\{0,\ S_{t-1}^{-} - z_t - k\}, \qquad \text{alarm: } S_t^{\pm} > h$$

**Terms:**
- $z_t$: the standardised residual.
- $k$: the allowance; chosen as half the shift to be caught ($k = 0.5$ for a 1σ shift).
- $h$: the alarm threshold; as it grows false alarms become rarer but detection is delayed. $k = 0.5$, $h = 5$ is a common choice.
- $S_t^{+}$, $S_t^{-}$: sums that accumulate upward and downward shifts separately; they do not go below zero.

The theoretical basis of CUSUM is the likelihood ratio: the cumulative sum of the log-likelihood ratio between the hypotheses "mean 0" and "mean $\delta$" is the same as the CUSUM statistic when $k = \delta/2$. That is why it is one of the fastest methods to notice a given shift.

The **EWMA chart** (Roberts, 1959) monitors an exponentially weighted average of the residuals: $Z_t = \lambda z_t + (1 - \lambda) Z_{t-1}$. The control limit is $\pm L\sqrt{\lambda/(2 - \lambda)}$. A small $\lambda$ averages a long history and is sensitive to small shifts; with $\lambda = 1$ EWMA becomes the Shewhart chart.

These methods are compared by **average run length (ARL)**. While the process is unchanged, ARL₀ is the average time until a false alarm and should be large; after the process changes, ARL₁ is the average time until the change is noticed and should be small. In the experiment below, with the three methods tuned to roughly the same ARL₀ (350–470), Shewhart notices a 1σ shift in 45 steps on average, CUSUM and EWMA in 10.

### A lasting shift shrinking in the residual of autocorrelated data

Applying SPC to residuals has a price. If the series shifts permanently by $\delta$ after time $\tau$, the AR(1) residual shifts by $\delta$ at the first step, but afterwards only by

$$e_t = \varepsilon_t + (1 - \phi)\,\delta, \qquad t > \tau$$

because the forecast is also made from shifted values and "learns" most of the shift. With $\phi = 0.8$ a 1σ shift shrinks to 0.2σ in the residual, and even CUSUM notices it very late. In this case the shift is either monitored on the series itself, with limits widened to account for autocorrelation, or searched for separately with change point methods.

**In short:** Shewhart catches large sudden changes quickly, CUSUM and EWMA small lasting shifts; but with high autocorrelation a lasting shift shrinks to $(1 - \phi)\delta$ in the residual.

## Detection on streams and change points

On streaming data the model must be updated with each new observation. The mean and variance are updated with Welford's incremental formulas or with an exponential forgetting factor; AR coefficients are re-estimated at each step with **recursive least squares** with a forgetting factor; the Kalman filter does the same job in state space models. The forgetting factor strikes a balance: if it is large the model adapts slowly and treats real changes as anomalies for a long time; if it is small the model adapts quickly but accepts a slowly developing anomaly as the "new normal".

This is the distinction between anomaly and **concept drift**. A lasting level shift should be reported as an anomaly, but after it is reported the model should adapt to the new level; otherwise every value after the shift raises an alarm. In practice, after an alarm the model is restarted with new data or the change point is logged as a separate event. Offline **change point detection** (for example the PELT algorithm) finds the points where the statistical properties of the series change by looking at the whole series; CUSUM is its online counterpart.

**In short:** on streams the model is updated with a forgetting factor; the forgetting rate is a trade-off between adapting to real change and missing slow anomalies.

## Where do sources differ?

| Topic | Difference | What to do |
|---|---|---|
| Residual or series? | Alwan and Roberts recommend monitoring residuals; other sources stress that residuals shrink shifts under high autocorrelation | Use the residual for sudden spikes, and for lasting shifts the series with autocorrelation-adjusted limits or change point methods |
| CUSUM parameters | $k = 0.5$ with $h = 4$, $4.77$ or $5$ appears in different sources; ARL₀ varies accordingly between 170 and 470 | Choose $k$ as half the shift to catch and tune $h$ to the desired ARL₀ |
| EWMA | 0.05–0.3 is suggested for $\lambda$ and 2.7–3 for $L$; some sources use the narrower limit of the first steps | Small $\lambda$ for small shifts; tune the limits to the desired ARL₀ by simulation |
| Seasonality | Some methods use STL, others a seasonal profile or seasonal terms inside the model | Extract components with methods robust to outliers (robust STL, median) |
| Types of point anomaly | Only some sources make Fox's distinction between additive and innovational outliers | If a spike spreads to later values, think of an innovational outlier; if not, an additive one |

**In short:** monitoring residuals vs the series, CUSUM and EWMA parameters and the way seasonality is removed vary across sources.

## Simulation: a spike and a lasting shift

The simulation adds a sudden spike at $t = 60$ and a lasting shift after $t = 120$ to an AR(1) series. Four methods can be compared on the same series.

<!-- sim -->

A few things worth trying:

- **φ = 0.8, raw z-score:** in one of four trials the 5σ spike is missed, and there are 1–5 false alarms before $t = 120$; the natural swings of the series raise alarms.
- **φ = 0.8, forecast residual:** the spike is caught in every trial and false alarms are 0–1. But because the 1σ shift shrinks to 0.2σ in the residual, in two of four trials it is never noticed over 80 steps.
- **φ = 0.8, CUSUM:** because of the shrinking in the residual, the shift goes unnoticed in three of four trials. Lowering φ to 0.3 and raising the shift to 1.5σ, CUSUM notices it in 4–11 steps without false alarms.
- **Raise λ to 1 in EWMA:** EWMA looks only at the latest residual at each step and the results become the same as the forecast residual method; this shows EWMA is a generalisation of the Shewhart chart.

**In short:** on an autocorrelated series the raw z-score is unreliable, the residual catches sudden spikes well, and CUSUM is sensitive to small shifts at low autocorrelation, but at high autocorrelation the shrinking in the residual slows it down too.

## In Python

We ran three experiments: comparing the raw z-score with the forecast residual on an AR(1) series with two injected spikes; the average run lengths of Shewhart, CUSUM and EWMA for different shift sizes on independent residuals; and finding a night-level value falling at noon (a contextual anomaly) in hourly web traffic.

```python
import numpy as np, pandas as pd

# 1) AR(1) process (φ = 0.8): raw z-score vs forecast residual
r = np.random.default_rng(0); phi, n = 0.8, 400
e = r.normal(size=n); y = np.zeros(n)
for t in range(1, n): y[t] = phi * y[t - 1] + e[t]
events = [100, 250]; y[100] += 4.0; y[250] += 4.0                   # two sudden spikes (additive outliers)
z_raw = (y - y.mean()) / y.std()
resid = y[1:] - phi * y[:-1]; resid = np.r_[0, resid]                 # one-step-ahead forecast residual with known φ
print("1) AR(1), φ = 0.8: raw series and residual")
print(pd.DataFrame([["std of the series", f"{y.std():.2f}", f"theory 1/√(1−φ²) = {1 / np.sqrt(1 - phi**2):.2f}"],
                    ["std of the residual", f"{resid.std():.2f}", "theory 1"]], columns=["", "measured", "expected"]).to_string(index=False))
print(pd.DataFrame({"t": [99, 100, 101, 249, 250, 251], "y": y[[99, 100, 101, 249, 250, 251]].round(2),
                    "raw z": z_raw[[99, 100, 101, 249, 250, 251]].round(2), "residual": resid[[99, 100, 101, 249, 250, 251]].round(2)}).to_string(index=False))
print(f"times with |raw z| > 3: {np.flatnonzero(abs(z_raw) > 3).tolist()}")
print(f"times with |residual| > 3: {np.flatnonzero(abs(resid) > 3).tolist()}")

# 2) Small lasting shift: Shewhart, CUSUM and EWMA (on independent residuals, 1000 runs)
def shewhart(x): return np.abs(x) > 3
def cusum(x, k=0.5, h=5):
    sp = sn = 0; a = np.zeros(len(x), bool)
    for i, v in enumerate(x):
        sp = max(0, sp + v - k); sn = max(0, sn - v - k); a[i] = sp > h or sn > h
        if a[i]: sp = sn = 0
    return a
def ewma(x, lam=0.2, L=2.86):
    zt = 0; a = np.zeros(len(x), bool); lim = L * np.sqrt(lam / (2 - lam))
    for i, v in enumerate(x):
        zt = lam * v + (1 - lam) * zt; a[i] = abs(zt) > lim
        if a[i]: zt = 0
    return a
def first_alarm(f, delta, r, length=3000):
    x = r.normal(size=length) + delta; a = np.flatnonzero(f(x)); return a[0] + 1 if len(a) else length
r = np.random.default_rng(1); rows = []
for delta in [0, 0.5, 1, 2, 3]:
    rows.append([delta] + [f"{np.mean([first_alarm(f, delta, r) for _ in range(1000)]):.1f}" for f in (shewhart, cusum, ewma)])
print("\n2) Average run length (ARL): shift size in σ; 0 = time until a false alarm")
print(pd.DataFrame(rows, columns=["shift δ", "Shewhart 3σ", "CUSUM k=0.5 h=5", "EWMA λ=0.2 L=2.86"]).to_string(index=False))

# 3) Contextual outlier: hourly web traffic, a night-level value at noon
r = np.random.default_rng(2); hour = np.arange(24 * 28)
traffic = 1000 + 600 * np.sin(2 * np.pi * (hour % 24 - 6) / 24) + 40 * r.normal(size=len(hour))
event = 24 * 20 + 12; traffic[event] = 420                             # night level at 12 noon: the checkout page went down
zg = (traffic - traffic.mean()) / traffic.std()
profile = np.array([np.median(traffic[h::24]) for h in range(24)])   # median of each hour over 28 days
res = traffic - profile[hour % 24]                                      # deviation from the seasonal profile
mad = np.median(np.abs(res - np.median(res))) * 1.4826; zs = (res - np.median(res)) / mad
print("\n3) Contextual outlier (day 20, 12:00, value 420)")
print(pd.DataFrame([["global z-score", f"{zg[event]:.2f}", int((abs(zg) > 3).sum())],
                    ["deviation from hourly median profile, robust z", f"{zs[event]:.2f}", int((abs(zs) > 3.5).sum())]],
                   columns=["method", "score at the event", "hours over threshold (global 3, robust 3.5)"]).to_string(index=False))
print(f"value at 03:00 the same day: {traffic[24 * 20 + 3]:.0f}, mean at 12:00: {traffic[12::24].mean():.0f}")
```

Output:

```
1) AR(1), φ = 0.8: raw series and residual
                    measured                expected
  std of the series     1.63 theory 1/√(1−φ²) = 1.67
std of the residual     1.06                theory 1
  t     y  raw z  residual
 99 -2.12  -1.19     -1.40
100  2.81   1.82      4.50
101  0.04   0.13     -2.21
249  0.16   0.20     -1.22
250  4.33   2.76      4.20
251  0.23   0.24     -3.24
times with |raw z| > 3: [48, 49, 50, 238, 239]
times with |residual| > 3: [100, 219, 238, 250, 251, 303]

2) Average run length (ARL): shift size in σ; 0 = time until a false alarm
 shift δ Shewhart 3σ CUSUM k=0.5 h=5 EWMA λ=0.2 L=2.86
     0.0       362.3           467.4             349.4
     0.5       151.9            38.0              35.5
     1.0        45.3            10.1              10.0
     2.0         6.3             4.0               3.6
     3.0         2.0             2.6               2.3

3) Contextual outlier (day 20, 12:00, value 420)
                                        method score at the event  hours over threshold (global 3, robust 3.5)
                                global z-score              -1.35                                            0
deviation from hourly median profile, robust z             -30.83                                            1
value at 03:00 the same day: 617, mean at 12:00: 1563
```

What the results show:

- **Variance:** the standard deviation of the series is 1.63 (theory 1.67) and that of the residual 1.06 (theory 1). The raw z-score exceeds 3 five times (48–50 and 238–239), but these are natural swings of the series; the raw z-scores of the spikes at 100 and 250 are only 1.82 and 2.76. In the residual the spikes show clearly at 4.50 and 4.20.
- **Leakage:** the residual after the spike at 250 is $-3.24$, in line with the expected $-\phi a = -3.2$, and raises a second alarm. After the spike at 100 this effect is $-2.21$ and stays below the threshold.
- **ARL:** with no shift, the three methods' average time to a false alarm is 349–467 steps. For a 0.5σ shift Shewhart alarms in 152 steps, CUSUM in 38 and EWMA in 36; for 1σ Shewhart in 45, CUSUM and EWMA in 10. For a 3σ shift Shewhart is fastest (2.0 steps).
- **Contextual anomaly:** the global z-score of the value 420 at noon is $-1.35$ and no hour exceeds the threshold of 3. The robust z-score of the deviation from the hourly median profile is $-30.8$, and only this hour exceeds 3.5. The value at 3 a.m. the same day is 617, and the mean at noon is 1563.

**In short:** residuals that model the autocorrelation show spikes far better than the raw series, CUSUM and EWMA are several times faster than Shewhart for small shifts, and contextual anomalies only show up relative to the seasonal profile.

## Common problems and how to solve them

**The raw z-score keeps raising false alarms or misses real spikes.** The series is autocorrelated. Build a time series model and monitor the residuals.

**A second, opposite-sign alarm comes right after a spike.** The spike has leaked into the next forecast. Replace the flagged value with its forecast before using it in the next forecast, or judge the step after a spike separately.

**Small lasting shifts are noticed very late.** The Shewhart chart reacts slowly to small shifts. Use CUSUM or EWMA; with high autocorrelation remember that the shift shrinks in the residual, and also monitor the series with change point methods.

**An alarm comes every Monday morning.** Weekly seasonality is missing from the model. Add the seasonal component (day, hour, holidays) to the model or compute the residual against the seasonal profile.

**After a lasting change the alarm never stops.** The model does not adapt to the new level. Restart the model after the alarm or use updating with a forgetting factor; log the change as a separate event.

**The seasonal component is affected by outliers.** Mean-based decomposition folds outliers into the seasonal profile. Use robust statistics such as robust STL, a median profile and MAD.

**In short:** model the autocorrelation and seasonality, monitor the residuals, use cumulative methods for small shifts, and deal separately with spike leakage and adapting to lasting changes.

## Test yourself

<details><summary>1. In an AR(1) process with φ = 0.6, the noise has standard deviation 1. What is the standard deviation of the series?</summary>

$1/\sqrt{1 - 0.36} = 1/0.8 = 1.25$.
</details>

<details><summary>2. With φ = 0.8, a previous value of 3 and an observed value of 1, what is the forecast residual? Is the value anomalous?</summary>

The forecast is $0.8 \times 3 = 2.4$ and the residual $1 - 2.4 = -1.4$. It is below the 3σ threshold, so it is not anomalous.
</details>

<details><summary>3. In a series with φ = 0.9, how much do the residuals shift after the first step if there is a lasting 2σ shift?</summary>

$(1 - 0.9) \times 2 = 0.2\sigma$. Since the forecast is also made from shifted values, most of the shift passes into the forecast; a method monitoring the residuals notices this shift very late.
</details>

<details><summary>4. Why choose k = 0.5 in CUSUM if you want to catch 1σ shifts?</summary>

$k$ is half the target shift. The log-likelihood ratio between "no shift" and "a shift of δ" for a standardised observation is proportional to $\delta(z_t - \delta/2)$; for $\delta = 1$ the cumulative sum becomes the sum of $z_t - 0.5$ terms.
</details>

<details><summary>5. Why is 420 visits at noon anomalous for a site, even though it is close to the overall mean of the series?</summary>

The value is unexpected for its time: while the typical value at noon is above 1500, 420 is a night level. This is a contextual anomaly and only shows up in the residual computed against the seasonal profile.
</details>

<details><summary>6. What happens if λ = 1 is chosen in an EWMA chart?</summary>

$Z_t = z_t$, so EWMA looks only at the latest observation; the limit becomes $\pm L$ and the chart turns into a Shewhart chart.
</details>

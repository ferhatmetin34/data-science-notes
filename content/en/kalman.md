## Why does this topic exist?

In many problems we cannot see the quantity we really care about; we see only noisy measurements of it. A phone's GPS gives the position with an error of a few metres, a thermometer shows a slightly different value at each reading, and a store's daily sales are a reflection of the "true" level of demand distorted by chance. Moreover, the unobservable quantity changes over time: the courier moves, the room warms up, demand grows.

The **Kalman filter** is a method that updates the best estimate in this situation with each new measurement. Rudolf Kalman developed the method for control theory in a paper published in 1960; shortly afterwards it was used in the Apollo programme to estimate the position of the spacecraft. Today it appears everywhere from navigation to econometrics. In time series analysis it matters for two separate reasons: it is the natural way to estimate unobservable components (level, slope, season), and it is the algorithm statistical packages use behind the scenes to compute the likelihood of ARIMA and exponential smoothing models.

On this page we first derive how two noisy pieces of information are best combined, then the state space model and the equations of the filter. After that we explain the filter's connection to [exponential smoothing](#smoothing) and [ARIMA](#arima), how it handles missing data naturally, and the smoother.

**In short:** the Kalman filter is an algorithm that estimates an unobservable, time-varying state from noisy measurements and is updated with each measurement; the likelihood of time series models is also computed with this algorithm.

## Intuition: combining two noisy pieces of information

Suppose we are estimating the temperature of a room. Our prior information is of the form "the temperature is about $m$ degrees, my uncertainty is $P$ (variance)". Now the thermometer shows the value $z$; the variance of the thermometer's error is $R$. How should we combine the two pieces of information?

Let us treat both as normal distributions: prior $x \sim \mathcal N(m, P)$, measurement $z \mid x \sim \mathcal N(x, R)$. By Bayes' rule the posterior is again normal, and its mean is the average of the two pieces of information weighted by their **precisions** (inverse variances):

$$\hat x = \frac{\tfrac{1}{P}\,m + \tfrac{1}{R}\,z}{\tfrac{1}{P} + \tfrac{1}{R}} = m + K\,(z - m), \qquad K = \frac{P}{P + R}$$

**Terms:**
- $m$: the estimate before the measurement; $P$ its variance.
- $z$: the measurement; $R$ the variance of the measurement error.
- $K$: the **Kalman gain**; how much weight the measurement gets in the estimate. $0 \le K \le 1$.
- $z - m$: the **innovation**; how far the measurement deviates from the previous estimate, i.e. the new information the measurement brings.

The posterior variance is

$$P^{+} = \left(\frac{1}{P} + \frac{1}{R}\right)^{-1} = (1 - K)\,P$$

**Terms:**
- $P^{+}$: the variance of the updated estimate; it is always smaller than both $P$ and $R$.
- $1 - K$: how much of the previous uncertainty remains.

These two formulas are the essence of the Kalman filter. The behaviour of the gain matches intuition: if the previous estimate is very uncertain ($P \gg R$), $K$ approaches 1 and we trust the measurement almost completely; if the measurement is very noisy ($R \gg P$), $K$ approaches 0 and we almost ignore it. Combining two pieces of information always reduces uncertainty; precisions add up.

**In short:** two normally distributed pieces of information are combined by weighting with their precisions; the estimate is corrected by $K = P/(P+R)$ times the innovation, and the uncertainty shrinks by the factor $(1 - K)$.

## The state space model

If the unobservable quantity changes over time, two things must be modelled: how the state changes from one period to the next, and how the measurement relates to the state. The **linear Gaussian state space model** writes these two relationships as two equations:

$$\mathbf x_t = F\,\mathbf x_{t-1} + \mathbf w_t, \qquad \mathbf w_t \sim \mathcal N(\mathbf 0, Q)$$

$$\mathbf y_t = H\,\mathbf x_t + \mathbf v_t, \qquad \mathbf v_t \sim \mathcal N(\mathbf 0, R)$$

**Terms:**
- $\mathbf x_t$: the **state vector**; the unobservable quantities (for example position and velocity, or level and slope).
- $F$: the **transition matrix**; says how the state changes in one step.
- $\mathbf w_t$: the **process noise** (state noise); the change the model cannot predict. Its covariance is $Q$.
- $\mathbf y_t$: the measurement (observation) vector.
- $H$: the **measurement matrix**; says which part of the state is measured, and how.
- $\mathbf v_t$: the **measurement noise**; its covariance is $R$. $\mathbf w_t$ and $\mathbf v_t$ are independent of each other and over time.

The first equation is called the **state (transition) equation** and the second the **measurement equation**. The model assumes the state behaves like a Markov chain: once today's state is known, the past adds nothing to forecasting the future.

Many well-known models fit this pattern:

- **Local level model:** $x_t = x_{t-1} + w_t$, $y_t = x_t + v_t$. The level changes as a random walk and is measured with noise. It is one-dimensional: $F = H = 1$.
- **Constant-velocity motion:** state $(\text{position}, \text{velocity})$, $F = \begin{pmatrix} 1 & \Delta t \\ 0 & 1 \end{pmatrix}$, $H = (1 \;\; 0)$. Only the position is measured; the velocity is never observed, but the filter estimates it too.
- **Local linear trend:** state (level, slope); the probabilistic counterpart of Holt's method.
- **ARMA models:** as Cryer and Chan show, every ARMA(p, q) process can be written as a state space model of dimension $\max(p, q+1)$ whose state consists of future forecasts (Akaike's Markovian representation).

**In short:** the state space model writes separately how the unobservable state changes (transition equation) and how the measurements relate to the state (measurement equation); the local level model, motion tracking and ARMA are special cases of this pattern.

## The Kalman filter equations

At each time step the filter does two things: first it **predicts** the state one step ahead using the model, then it **updates** this prediction with the new measurement. Let $\hat{\mathbf x}_{t|s}$ denote the estimate of the state at time $t$ using measurements up to time $s$, and $P_{t|s}$ the covariance of this estimate.

**Prediction step:**

$$\hat{\mathbf x}_{t|t-1} = F\,\hat{\mathbf x}_{t-1|t-1}, \qquad P_{t|t-1} = F\,P_{t-1|t-1}\,F^\top + Q$$

**Terms:**
- $\hat{\mathbf x}_{t|t-1}$: the estimate before seeing today's measurement.
- $F P F^\top$: the previous uncertainty carried forward by the transition; $Q$ is the new uncertainty added in this step. Without a measurement, uncertainty grows at every step.

**Update step:**

$$\mathbf e_t = \mathbf y_t - H\hat{\mathbf x}_{t|t-1}, \qquad S_t = H P_{t|t-1} H^\top + R, \qquad K_t = P_{t|t-1} H^\top S_t^{-1}$$

$$\hat{\mathbf x}_{t|t} = \hat{\mathbf x}_{t|t-1} + K_t\,\mathbf e_t, \qquad P_{t|t} = (I - K_t H)\,P_{t|t-1}$$

**Terms:**
- $\mathbf e_t$: the innovation; the difference between the measurement and its prediction.
- $S_t$: the covariance of the innovation; the part of the state uncertainty reflected in the measurement ($HPH^\top$) plus the measurement noise ($R$).
- $K_t$: the Kalman gain matrix; decides how much of the innovation is distributed to each component of the state.
- $P_{t|t}$: the covariance of the updated estimate.

These equations are the matrix version of the one-dimensional formula in the previous section. The derivation rests on the conditional distribution formula of the multivariate normal. Before the measurement, the state and the measurement are jointly normal:

$$\begin{pmatrix} \mathbf x_t \\ \mathbf y_t \end{pmatrix} \sim \mathcal N\!\left(\begin{pmatrix} \hat{\mathbf x}_{t|t-1} \\ H\hat{\mathbf x}_{t|t-1} \end{pmatrix},\; \begin{pmatrix} P_{t|t-1} & P_{t|t-1}H^\top \\ H P_{t|t-1} & S_t \end{pmatrix}\right)$$

**Terms:**
- Diagonal blocks: the variances of the state and the measurement.
- Off-diagonal blocks: the covariance of the state and the measurement; since $\mathbf y_t = H\mathbf x_t + \mathbf v_t$, $\operatorname{Cov}(\mathbf x_t, \mathbf y_t) = P_{t|t-1}H^\top$.

For a normal distribution, the conditional mean of $\mathbf x$ given $\mathbf y$ is $\boldsymbol\mu_x + \Sigma_{xy}\Sigma_{yy}^{-1}(\mathbf y - \boldsymbol\mu_y)$ and the conditional covariance is $\Sigma_{xx} - \Sigma_{xy}\Sigma_{yy}^{-1}\Sigma_{yx}$. Substituting the blocks gives the update equations directly. This derivation gives an important result: if the noises are normal, the Kalman filter computes the posterior distribution of the state **exactly** and is the estimate that minimizes the mean squared error. If the noises are not normal, the filter is still the **best linear unbiased estimator** (BLUE); something better can only be obtained with non-linear methods.

**In short:** in the prediction step the Kalman filter carries the state and its uncertainty forward with the model; in the update step it adds the innovation weighted by the gain; the equations come from the conditional distribution of the multivariate normal and give the exact posterior under normal noise.

### Worked example: a thermometer

Suppose the temperature of a room changes a little at random every hour ($Q = 0.5$) and the thermometer's error variance is $R = 1$. Our initial estimate is $m_0 = 20$ degrees with uncertainty $P_0 = 4$. The thermometer shows 21.0, 21.6 and 20.8 in turn.

| Hour | Measurement | $P_{t\mid t-1} = P + Q$ | $K = P_{t\mid t-1}/(P_{t\mid t-1} + R)$ | Updated estimate $m$ | $P_{t\mid t} = (1-K)P_{t\mid t-1}$ |
|---|---|---|---|---|---|
| 1 | 21.0 | 4.5 | 0.818 | $20 + 0.818 \times 1.0 = 20.82$ | 0.818 |
| 2 | 21.6 | 1.318 | 0.569 | $20.82 + 0.569 \times 0.78 = 21.26$ | 0.569 |
| 3 | 20.8 | 1.069 | 0.517 | $21.26 + 0.517 \times (-0.46) = 21.02$ | 0.517 |

In the first hour, because we trust the initial estimate little, the gain is large (0.818) and the estimate moves close to the measurement. In later hours, as the uncertainty decreases, the gain shrinks and approaches a constant. In this example, because $R = 1$, the updated variance equals the gain every hour: $P_{t|t} = P_{t|t-1}R/(P_{t|t-1} + R) = K_t R$.

**In short:** the gain is large in the first steps and approaches a steady-state value as uncertainty decreases; at each step the estimate is corrected by the gain times the innovation.

## The local level model and exponential smoothing

In the local level model the gain settles to a constant value within a few steps. To find this **steady-state gain**, we look for the point where the variance in the prediction step no longer changes. Writing $\bar P = P_{t|t-1}$, one full cycle (update and prediction) gives:

$$\bar P = \frac{\bar P\,R}{\bar P + R} + Q \quad\Longrightarrow\quad \bar P^{\,2} - Q\,\bar P - QR = 0$$

**Terms:**
- $\bar P R/(\bar P + R)$: the variance after the update, $(1 - K)\bar P$.
- $+Q$: the process noise added to the next step's prediction.

The positive root of this quadratic is $\bar P = \bigl(Q + \sqrt{Q^2 + 4QR}\bigr)/2$. Defining the **signal-to-noise ratio** as $q = Q/R$, the steady-state gain simplifies:

$$K^* = \frac{\bar P}{\bar P + R} = \frac{-q + \sqrt{q^2 + 4q}}{2}$$

**Terms:**
- $q = Q/R$: the ratio of the variance of the level's daily change to the variance of the measurement noise.
- $K^*$: the steady-state Kalman gain; it depends only on $q$.

In the thermometer example $q = 0.5$ and $K^* = (-0.5 + \sqrt{0.25 + 2})/2 = 0.5$; the gains in the table, 0.818, 0.569, 0.517, approach this value. For $q = 1$, $K^* = (\sqrt 5 - 1)/2 \approx 0.618$, the inverse of the golden ratio.

The update equation of the filter running at the steady-state gain is:

$$\hat x_{t|t} = \hat x_{t-1|t-1} + K^*\bigl(y_t - \hat x_{t-1|t-1}\bigr) = K^*\,y_t + (1 - K^*)\,\hat x_{t-1|t-1}$$

**Terms:**
- $\hat x_{t|t}$: today's level estimate; in the local level model it is also tomorrow's forecast.
- $K^*$: the weight; today's measurement gets weight $K^*$, the previous estimate $1 - K^*$.

This is the same formula as [simple exponential smoothing](#smoothing) with $\alpha = K^*$. So SES is the steady-state Kalman filter of the local level model. This connection gives SES's heuristic weight a meaning: $\alpha$ is a function of the ratio of how volatile the level is to the measurement noise ($q$). If the level is very volatile, $\alpha$ should be large; if the measurements are very noisy, it should be small. On the exponential smoothing page we saw that SES is equivalent to ARIMA(0,1,1) ($\alpha = 1 + \theta$); the three models write the same forecasting equation from different angles.

For the annual flow of the Nile from 1871 to 1970, the variances estimated by maximum likelihood are $\sigma^2_\varepsilon = 15078$ and $\sigma^2_\eta = 1479$; this gives $q = 0.098$ and $K^* = 0.268$. An ARIMA(0,1,1) fitted directly to the same series gives $1 + \theta = 0.267$; the $\alpha$ estimated by SES is 0.246 (the difference comes from estimating the initial value differently).

**In short:** the steady-state Kalman gain of the local level model depends only on the signal-to-noise ratio, $K^* = (-q + \sqrt{q^2+4q})/2$; the steady-state filter is the same as simple exponential smoothing with $\alpha = K^*$.

## Likelihood: the prediction error decomposition

If the parameters of the model, such as $Q$, $R$ or ARMA coefficients, are unknown, they are estimated by maximum likelihood. In a time series the observations are not independent, so the likelihood is not the product of the observations' probabilities. But it can be written with conditional probabilities: $p(y_1, \dots, y_T) = \prod_t p(y_t \mid y_1, \dots, y_{t-1})$. The Kalman filter gives exactly this conditional distribution at each step: $y_t \mid y_{1:t-1} \sim \mathcal N(H\hat{\mathbf x}_{t|t-1}, S_t)$. So the log-likelihood is written in terms of the innovations:

$$\ln L(\boldsymbol\theta) = -\frac12\sum_{t=1}^{T}\Bigl(k\ln 2\pi + \ln\det S_t + \mathbf e_t^\top S_t^{-1}\mathbf e_t\Bigr)$$

**Terms:**
- $\boldsymbol\theta$: the unknown parameters ($Q$, $R$, ARMA coefficients, etc.).
- $\mathbf e_t$, $S_t$: the innovation and its covariance produced by the filter; they change when $\boldsymbol\theta$ changes.
- $k$: the dimension of the measurement vector.

This is called the **prediction error decomposition**. At each parameter trial the optimization algorithm runs the filter once and computes this sum. statsmodels' `ARIMA` and `SARIMAX` classes also convert the model to state space form and compute the likelihood this way. In the Python experiment we computed this sum for the Nile data with our own loop and compared it with statsmodels' result: $-632.546$ against $-632.538$; the small difference comes from the two calculations handling the initial uncertainty at the first observation differently.

**In short:** because the Kalman filter gives the distribution of each observation conditional on the past, the likelihood of time series models is computed as the sum of the normal densities of the innovations; ARIMA estimation is done this way too.

## Missing data and smoothing

Missing observations are not a problem for the Kalman filter: if there is no measurement, the update step is skipped and only the prediction step is applied. The estimate moves as the model predicts (it stays constant in the local level model) and the uncertainty grows by $Q$ at each step. When measurements return, the gain is large and the estimate recovers quickly. When we open a 15-year gap in the Nile data, the filter's standard deviation of the level rises from 64 at the last measurement to 179 at the end of the gap.

The filter uses, at each moment, only the measurements up to that moment. If we want to estimate the state at a past moment using all the data (for example the true demand level of a month after the data of later months have also arrived), we use a **smoother**. Its most common form is the Rauch-Tung-Striebel (RTS) smoother: after the filter runs forward, it goes backwards in time:

$$G_t = P_{t|t}\,F^\top P_{t+1|t}^{-1}, \qquad \hat{\mathbf x}_{t|T} = \hat{\mathbf x}_{t|t} + G_t\bigl(\hat{\mathbf x}_{t+1|T} - \hat{\mathbf x}_{t+1|t}\bigr)$$

$$P_{t|T} = P_{t|t} + G_t\bigl(P_{t+1|T} - P_{t+1|t}\bigr)G_t^\top$$

**Terms:**
- $\hat{\mathbf x}_{t|T}$: the (smoothed) estimate using all $T$ measurements.
- $G_t$: the smoother gain; decides how much of the correction coming from the future is passed back to the present.
- $\hat{\mathbf x}_{t+1|T} - \hat{\mathbf x}_{t+1|t}$: the difference between the smoothed estimate of the next moment and its prediction; the new information brought by future measurements.

The variance of the smoothed estimate is never larger than the filtered one. In the middle of the Nile gap the filter's standard deviation is 124 while the smoother's is 96; at the end of the gap the difference is larger (179 against 71), because the smoother also uses the measurements right after the gap.

**In short:** at a missing observation the filter applies only the prediction step and uncertainty grows; the RTS smoother, in a backward pass, produces more precise estimates that use all the data for each moment.

## Non-linear systems

If the state or measurement equation is not linear (for example a radar measures angle and distance, but the state is in Cartesian coordinates), the standard Kalman filter cannot be applied directly. There are three common generalizations. The **extended Kalman filter** (EKF) linearizes the non-linear functions at each step with a first-order Taylor expansion around the current estimate; it is simple but can diverge under strong non-linearity. The **unscented Kalman filter** (UKF) passes a few carefully chosen points of the distribution (sigma points) through the non-linear function and computes the mean and covariance from these points; it needs no derivatives and is usually more accurate than the EKF. The **particle filter** represents the distribution with many weighted samples; it can track non-normal and multimodal distributions, but its computational cost is high. The special case where the state is discrete is the [hidden Markov model](#hmm): there the same prediction-update cycle works with probability vectors instead of normal distributions.

**In short:** in non-linear systems the EKF linearizes, the UKF uses sigma points, and the particle filter represents the distribution with samples; the discrete-state counterpart is the hidden Markov model.

## Limitations and how to fix them

- **$Q$ and $R$ are unknown.** The filter's performance depends on these two covariances, and in practice they are rarely known. *How to fix it:* estimate them by maximum likelihood through the prediction error decomposition, or with the EM algorithm; use knowledge about $R$ from the specifications of the measuring device.
- **The model may be misspecified.** If $Q$ is chosen too small, the filter is overconfident, lags behind changes and its bands are too narrow; if too large, it follows the noise. *How to fix it:* monitor the mean squared standardized innovation (NIS); for the correct model it is about 1. In the courier experiment we found 1.008 for the correct model and 2.375 when $Q$ was chosen a hundred times too small. The innovations should also be checked for autocorrelation.
- **Outlying measurements.** Under the normal noise assumption a single faulty measurement can strongly distort the estimate. *How to fix it:* divide the innovation by $\sqrt{S_t}$ and skip the measurement or reduce its weight if a threshold is exceeded; use robust filters with Student-t noise.
- **Numerical instability.** The formula $P_{t|t} = (I - KH)P$ can lose symmetry or positive definiteness through rounding errors. *How to fix it:* use the Joseph form, $P = (I - KH)P(I - KH)^\top + KRK^\top$, or square-root (Cholesky) filters.
- **Non-linearity.** *How to fix it:* EKF, UKF or the particle filter.

## Where do the sources differ?

| Topic | Kalman (1960) and the engineering tradition | Murphy | Cryer and Chan | Durbin and Koopman; Hyndman et al. |
|---|---|---|---|---|
| Justification of the filter | The linear estimator minimizing mean squared error (BLUE); no normality assumption needed | Bayesian inference: exact computation of the posterior with a normal prior and likelihood | A tool for computing the ARMA likelihood | A class of statistical models; forecasting, likelihood and smoothing together |
| Meaning of the state | Physical quantities (position, velocity) | A latent variable; the continuous counterpart of the HMM | An artificial vector of future forecasts (Akaike's representation) | Interpretable components: level, slope, season |
| Noise sources | Separate process and measurement noise | Separate | A single shock in ARMA, measurement error optional | Durbin-Koopman use multiple-source structural models; Hyndman et al. build exponential smoothing as a single-source "innovations" state space model |
| Non-linearity | EKF | Treats EKF, UKF and the particle filter in detail | Not covered | Approximate filters and simulation-based methods |

The difference between the single-source (Hyndman) and multiple-source (Durbin-Koopman) approaches can be seen in the local level example: in the multiple-source model $q = Q/R$ comes from two separate variances and SES's $\alpha$ is derived as $K^*$; in the single-source model $\alpha$ is directly a parameter. In the steady state the two models produce the same forecasts.

## Simulation: the local level model

<!-- sim -->

A few things worth trying:

- With the default settings ($q = 0.1$, and the filter also assumes $q = 0.1$) the steady-state gain is 0.270. The error (RMSE) of the measurements is 1.03, the filter's is 0.56 and the smoother's is 0.49. 93.3% of the true level stays inside the filter's 95% band and the mean squared innovation is 0.95.
- Lower the $q$ assumed by the filter to 0.001: the gain drops to 0.031, the filter lags behind the true level (RMSE 0.85), the band becomes very narrow and only 35% of the true level stays inside it. The mean squared innovation rises to 1.45; this value shows the filter is overconfident.
- Raise the assumed $q$ to 10: the gain becomes 0.916 and the filter almost copies the measurements (RMSE 0.95); the mean squared innovation falls to 0.17.
- Raise both the true and the assumed $q$ to 1: the gain becomes 0.618, the inverse of the golden ratio.
- Turn on the missing data: in the yellow region the filter keeps its estimate constant and widens the band every day; the smoother combines the measurements on both sides of the gap, so it stays much closer to the true level inside the gap too.

## In Python

We ran four experiments: verifying the thermometer example and the steady-state gain formula; estimating the local level model on the Nile data, comparing the gain with SES and ARIMA(0,1,1), and computing the likelihood by hand from the innovations; the effect of missing data with a 15-year gap in the same data; and finally a tracking problem in which a courier's position and velocity are both estimated from GPS position alone, where the effect of choosing the process noise wrongly is measured over 200 repetitions.

```python
import warnings
import numpy as np, pandas as pd
import statsmodels.api as sm
from statsmodels.tsa.holtwinters import SimpleExpSmoothing
warnings.filterwarnings("ignore")
pd.set_option("display.width", 120)

# 1) Hand-worked example: room temperature, m0 = 20, P0 = 4, Q = 0.5, R = 1
m, P, Q, R = 20.0, 4.0, 0.5, 1.0
rows = []
for z in [21.0, 21.6, 20.8]:
    Pp = P + Q; K = Pp / (Pp + R); m = m + K * (z - m); P = (1 - K) * Pp
    rows.append([z, Pp, K, m, P])
print("1) Thermometer example")
print(pd.DataFrame(rows, columns=["measurement", "P predicted", "K", "m updated", "P updated"]).round(4).to_string(index=False))
kss = lambda q: (-q + np.sqrt(q * q + 4 * q)) / 2          # steady-state gain, q = Q / R
print("   steady-state gain: for q = 0.5", round(kss(0.5), 4), "  for q = 1", round(kss(1.0), 4), " (√5 − 1)/2 =", round((5 ** 0.5 - 1) / 2, 4))

# 2) Annual flow volume of the Nile (1871-1970): local level model
y = sm.datasets.nile.load_pandas().data.volume.values
uc = sm.tsa.UnobservedComponents(y, "llevel").fit(disp=False)
s2e, s2n = uc.params
q = s2n / s2e
print("\n2) Nile: σ²ε =", round(s2e, 1), " σ²η =", round(s2n, 1), " q =", round(q, 4), " steady-state K* =", round(kss(q), 4))
kg = uc.filter_results.kalman_gain[0, 0, :]
print("   Kalman gain, first 6 years:", kg[:6].round(3), " last year:", round(kg[-1], 4))
ses = SimpleExpSmoothing(y, initialization_method="estimated").fit()
ar = sm.tsa.ARIMA(y, order=(0, 1, 1)).fit()
print("   SES α =", round(ses.params["smoothing_level"], 4), "  ARIMA(0,1,1): 1 + θ =", round(1 + ar.params[0], 4))
# Likelihood by prediction error decomposition: computed by hand from the innovations
mm, PP, ll = y[0], s2e, 0.0
for t in range(1, len(y)):
    Pp = PP + s2n; S = Pp + s2e; e = y[t] - mm
    ll += -0.5 * (np.log(2 * np.pi) + np.log(S) + e * e / S)
    K = Pp / S; mm += K * e; PP = (1 - K) * Pp
print("   log-likelihood: by hand (from innovations)", round(ll, 3), "  statsmodels", round(uc.llf, 3))
lev = uc.smoother_results.smoothed_state[0]
print("   smoothed level 1890, 1898, 1900, 1910:", lev[[19, 27, 29, 39]].round(0))

# 3) Missing data: measurements for 1911-1925 removed
y2 = y.copy(); y2[40:55] = np.nan
uc2 = sm.tsa.UnobservedComponents(y2, "llevel").fit(disp=False)
fsd = np.sqrt(uc2.filter_results.filtered_state_cov[0, 0, :]); ssd = np.sqrt(uc2.smoother_results.smoothed_state_cov[0, 0, :])
print("\n3) Standard deviation of the level   1910 (last obs.)  1916 (mid-gap)  1925 (end of gap)  1927")
print("   filter      ", fsd[[39, 45, 54, 56]].round(1), "   smoother", ssd[[39, 45, 54, 56]].round(1))

# 4) Courier tracking: state is position and velocity, only position is measured (GPS error 15 m), 200 repetitions
F = np.array([[1.0, 1.0], [0.0, 1.0]]); H = np.array([[1.0, 0.0]]); Qd = 0.25 * np.array([[0.25, 0.5], [0.5, 1.0]]); Rd = 225.0
def kalman(z, Qf):
    m = np.array([z[0], 0.0]); P = np.diag([Rd, 100.0]); ms, Ps, mp, Pp, nis = [], [], [], [], []
    for t in range(len(z)):
        if t: m = F @ m; P = F @ P @ F.T + Qf
        mp.append(m.copy()); Pp.append(P.copy())
        S = (H @ P @ H.T)[0, 0] + Rd; K = (P @ H.T).ravel() / S; e = z[t] - m[0]; nis.append(e * e / S)
        m = m + K * e; P = P - np.outer(K, H @ P); ms.append(m.copy()); Ps.append(P.copy())
    ms, Ps, mp, Pp = map(np.array, (ms, Ps, mp, Pp)); sm_ = ms.copy()
    for t in range(len(z) - 2, -1, -1):                       # Rauch-Tung-Striebel smoother
        G = Ps[t] @ F.T @ np.linalg.inv(Pp[t + 1]); sm_[t] = ms[t] + G @ (sm_[t + 1] - mp[t + 1])
    return ms, Ps, sm_, np.array(nis)
res = {k: [] for k in ["true Q", "Q × 0.01", "Q × 100"]}
rng = np.random.default_rng(8)
for rep in range(200):
    x = np.zeros((120, 2)); x[0] = [0, 8]
    for t in range(1, 120): x[t] = F @ x[t - 1] + rng.multivariate_normal([0, 0], Qd)
    z = x[:, 0] + rng.normal(0, 15, 120)
    for name, k in zip(res, [1, 0.01, 100]):
        ms, Ps, sm_, nis = kalman(z, Qd * k); s = slice(10, None)
        res[name].append([np.sqrt(np.mean((z[s] - x[s, 0]) ** 2)), np.sqrt(np.mean((ms[s, 0] - x[s, 0]) ** 2)),
                          np.sqrt(np.mean((sm_[s, 0] - x[s, 0]) ** 2)), np.sqrt(np.mean((ms[s, 1] - x[s, 1]) ** 2)),
                          np.mean(np.abs(ms[s, 0] - x[s, 0]) <= 1.96 * np.sqrt(Ps[s, 0, 0])), nis[s].mean()])
tab = pd.DataFrame({name: np.mean(v, axis=0) for name, v in res.items()},
                   index=["position RMSE: GPS", "position RMSE: filter", "position RMSE: smoother", "velocity RMSE: filter (m/s)",
                          "95% band coverage", "mean NIS (1 for the true model)"]).round(3)
print("\n4) Courier tracking, average of 200 repetitions (true speed around 8 m/s)")
print(tab.to_string())
```

Output:

```
1) Thermometer example
 measurement  P predicted      K  m updated  P updated
        21.0       4.5000 0.8182    20.8182     0.8182
        21.6       1.3182 0.5686    21.2627     0.5686
        20.8       1.0686 0.5166    21.0237     0.5166
   steady-state gain: for q = 0.5 0.5   for q = 1 0.618  (√5 − 1)/2 = 0.618

2) Nile: σ²ε = 15078.0  σ²η = 1478.8  q = 0.0981  steady-state K* = 0.268
   Kalman gain, first 6 years: [0.985 0.52  0.382 0.324 0.297 0.283]  last year: 0.268
   SES α = 0.2457   ARIMA(0,1,1): 1 + θ = 0.2666
   log-likelihood: by hand (from innovations) -632.546   statsmodels -632.538
   smoothed level 1890, 1898, 1900, 1910: [1073. 1000.  919.  863.]

3) Standard deviation of the level   1910 (last obs.)  1916 (mid-gap)  1925 (end of gap)  1927
   filter       [ 63.6 123.6 179.1  77.3]    smoother [60.1 95.6 70.7 54.5]

4) Courier tracking, average of 200 repetitions (true speed around 8 m/s)
                                 true Q  Q × 0.01  Q × 100
position RMSE: GPS               14.968    14.968   14.968
position RMSE: filter             7.084    16.231   10.210
position RMSE: smoother           3.860    10.557    5.872
velocity RMSE: filter (m/s)       1.361     1.953    3.901
95% band coverage                 0.952     0.464    0.966
mean NIS (1 for the true model)   1.008     2.375    0.803
```

What the results show:

- **The hand calculation and the steady-state gain are confirmed.** The gains of the thermometer example are 0.818, 0.569 and 0.517; the steady-state gain is 0.5 for $q = 0.5$ and 0.618 for $q = 1$.
- **The Kalman filter, SES and ARIMA(0,1,1) estimate the same model.** On the Nile data the filter's gain starts at 0.985 in the first year, drops to 0.283 within six years and to the formula's 0.268 in the last year. ARIMA(0,1,1)'s $1 + \theta$ is 0.267. Computing the likelihood by hand from the innovations reproduces statsmodels' result (to the third decimal).
- **The smoother shows the break.** The smoothed level is 1073 in 1890, 1000 in 1898, 919 in 1900 and 863 in 1910. In the literature this drop is attributed to 1899 and the construction of the Aswan dam.
- **With missing data uncertainty grows, and the smoother largely undoes it.** During the gap the filter's standard deviation rises from 64 to 179; the smoother gives 71 at the end of the gap.
- **The unobserved velocity is estimated too.** In the courier example the GPS position error is 15.0 m, the filter's is 7.1 m and the smoother's 3.9 m. The velocity, which is never measured, is estimated with an error of 1.36 m/s.
- **A wrong $Q$ is caught by the diagnostics.** For the correct model the 95% band coverage is 0.952 and the mean NIS is 1.008. When $Q$ is chosen a hundred times too small, the filter's position error exceeds even the GPS error (16.2 m), the coverage drops to 46% and the NIS rises to 2.375. When $Q$ is chosen a hundred times too large, the velocity estimate suffers most (3.9 m/s) and the NIS falls to 0.803.

## Common problems and how to fix them

**The filter lags behind changes.** If the assumed process noise $Q$ is smaller than the real one, the filter thinks the state is constant and gives little weight to new measurements. *How to fix it:* estimate $Q$ by likelihood; if the mean NIS is clearly above 1, increase $Q$.

**The estimate follows the measurement noise.** $Q$ has been chosen too large or $R$ too small; the gain is close to 1. *How to fix it:* estimate $R$ from the known error of the device or from the variance of measurements during stable periods, and reduce $Q$.

**The estimates are very poor at the start.** The initial state and covariance were chosen arbitrarily. *How to fix it:* choose a large (diffuse) initial covariance; the filter recovers quickly with the first measurements. statsmodels does this by default and does not add the uncertainty of the first observations to the likelihood.

**The covariance matrix gives negative eigenvalues.** In long series rounding errors accumulate. *How to fix it:* use the Joseph form or a square-root filter; symmetrize $P$ at each step.

**A single outlying measurement distorts the estimate.** *How to fix it:* compare the standardized innovation with a threshold (for example 3) and skip the outlying measurement; it is then treated like missing data.

**Filter output is used for past periods.** When reporting the state of a past period, the filter output, which uses only data up to that day, is unnecessarily uncertain. *How to fix it:* use the smoother for retrospective analysis; for real-time decisions use the filter, because the smoother uses future data and leaks information in a backtest.

## Test yourself

<details><summary>1. The variance of the previous estimate is 3 and the variance of the measurement error is 1. What is the Kalman gain and what is the variance of the updated estimate?</summary>

$K = 3/(3 + 1) = 0.75$; the updated variance is $(1 - 0.75) \times 3 = 0.75$. Precisions give the same result: $1/(1/3 + 1/1) = 0.75$. Because the measurement is more precise than the previous estimate, three quarters of the innovation is added to the estimate.
</details>

<details><summary>2. In courier tracking only the position is measured. How can the filter estimate the velocity?</summary>

The transition equation links position and velocity ($\text{position}_t = \text{position}_{t-1} + \text{velocity}_{t-1}\Delta t$). As a result, a correlation between position and velocity appears in the prediction covariance and the velocity component of the gain matrix is not zero. If the position measurement comes out ahead of what was expected, the filter attributes part of this innovation to the velocity being higher than expected and raises the velocity estimate.
</details>

<details><summary>3. Under what condition should the α parameter of simple exponential smoothing be large? Explain from the Kalman filter's point of view.</summary>

SES is the steady-state Kalman filter of the local level model, and $\alpha = K^* = (-q + \sqrt{q^2+4q})/2$ with $q = Q/R$. $K^*$ increases with $q$. So $\alpha$ should be large if the variance of the period-to-period change of the level ($Q$) is large relative to the variance of the measurement noise ($R$); if the measurements are very noisy, it should be small.
</details>

<details><summary>4. How does the Kalman filter handle a missing observation, and what happens to the uncertainty?</summary>

It skips the update step and applies only the prediction step: the state moves with $F\hat{\mathbf x}$ and the covariance becomes $FPF^\top + Q$. At each step without a measurement the uncertainty grows by $Q$; when measurements return, the gain is large and the estimate corrects quickly.
</details>

<details><summary>5. The filter's mean NIS comes out as 2.4. What does this mean?</summary>

NIS is the ratio of the squared innovation to its own predicted variance ($S_t$), and its mean is about 1 for the correct model. A value of 2.4 shows that the innovations are much larger than the filter expects, i.e. the filter is overconfident. Usually the process noise $Q$ (or the measurement noise $R$) has been chosen smaller than it is; in our experiment, choosing $Q$ a hundred times too small gave a mean NIS of 2.375.
</details>
